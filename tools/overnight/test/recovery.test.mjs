import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as Q from "../queue.mjs";
import * as A from "../agents.mjs";
import { buildResume } from "../resume.mjs";
import { recordCheckResult, escalationFor } from "../escalation.mjs";
import { rotateFile, rotateLogs } from "../rotate.mjs";

const MIN = 60 * 1000;
const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

test("resume lists only unfinished items, with owner and a next step for each", () => {
  const now = 100 * MIN;
  const queue = Q.emptyQueue();
  Q.addTask(queue, "port narrator", now);
  Q.addTask(queue, "write docs", now);
  Q.addTask(queue, "old job", now);
  Q.claimNext(queue, "stuck", now);
  Q.setStatus(queue, 3, "done", "", now);
  const agents = A.emptyAgents();
  A.beat(agents, "stuck", { task: "#1 port narrator", now: now - 40 * MIN });
  const text = buildResume({ queue, agents, now });
  assert.match(text, /#1 \[running\] port narrator \(owner stuck\)/);
  assert.match(text, /#2 \[queued\] write docs/);
  assert.doesNotMatch(text, /old job/);
  assert.match(text, /#1: owner stuck has stopped heartbeating/);
  assert.match(text, /#2: claim it with/);
  assert.match(text, /stuck: #1 port narrator \(last heartbeat 40 min ago\)/);
});

test("resume says so when nothing is left", () => {
  const text = buildResume({ queue: Q.emptyQueue(), agents: A.emptyAgents(), now: 0 });
  assert.match(text, /## Unfinished queue items\n- none/);
  assert.match(text, /Nothing to resume/);
});

test("the same check failing twice with the same error escalates", () => {
  let h = {};
  h = recordCheckResult(h, "typecheck", { ok: false, signature: "error TS2322", at: 1 });
  assert.equal(escalationFor(h, "typecheck"), null, "one failure is not enough");
  h = recordCheckResult(h, "typecheck", { ok: false, signature: "error TS2322", at: 2 });
  const esc = escalationFor(h, "typecheck");
  assert.ok(esc);
  assert.match(esc.text, /twice in a row/);
  assert.match(esc.text, /never Opus/);
});

test("different errors, or a pass in between, do not escalate", () => {
  let h = {};
  h = recordCheckResult(h, "test", { ok: false, signature: "A", at: 1 });
  h = recordCheckResult(h, "test", { ok: false, signature: "B", at: 2 });
  assert.equal(escalationFor(h, "test"), null);
  h = recordCheckResult(h, "test", { ok: true, at: 3 });
  h = recordCheckResult(h, "test", { ok: false, signature: "B", at: 4 });
  assert.equal(escalationFor(h, "test"), null);
});

test("check history is capped so the state file stays small", () => {
  let h = {};
  for (let i = 0; i < 50; i++) h = recordCheckResult(h, "test", { ok: true, at: i });
  assert.equal(h.test.length, 10);
});

test("rotateFile leaves small logs alone and shifts large ones with a cap on kept copies", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-rot-"));
  const log = join(dir, "alerts.log");
  writeFileSync(log, "tiny\n");
  assert.equal(rotateFile(log, { maxBytes: 100, keep: 2 }), false);

  for (let round = 1; round <= 3; round++) {
    writeFileSync(log, "x".repeat(200) + `round${round}\n`);
    assert.equal(rotateFile(log, { maxBytes: 100, keep: 2 }), true);
  }
  assert.equal(existsSync(log), false, "the live file moved away");
  assert.match(readFileSync(`${log}.1`, "utf8"), /round3/);
  assert.match(readFileSync(`${log}.2`, "utf8"), /round2/);
  assert.equal(existsSync(`${log}.3`), false, "only keep copies survive");
});

test("rotateLogs touches only *.log files in the state dir", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-rot-"));
  writeFileSync(join(dir, "big.log"), "y".repeat(2000));
  writeFileSync(join(dir, "big.json"), "y".repeat(2000));
  const rotated = rotateLogs(dir, { maxBytes: 1000, keep: 3 });
  assert.deepEqual(rotated, ["big.log"]);
  assert.equal(statSync(join(dir, "big.json")).size, 2000);
});

test("resume command writes RESUME.md from the state dir", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-res-"));
  spawnSync(process.execPath, [cli, "queue", "add", "continue", "the", "work"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  const res = spawnSync(process.execPath, [cli, "resume"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(res.status, 0);
  assert.match(readFileSync(join(dir, "RESUME.md"), "utf8"), /#1 \[queued\] continue the work/);
});
