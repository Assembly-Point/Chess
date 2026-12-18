import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as Q from "../queue.mjs";
import { buildReport } from "../report.mjs";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

function queueWithStates() {
  const q = Q.emptyQueue();
  Q.addTask(q, "done one", 1);
  Q.addTask(q, "broke", 1);
  Q.addTask(q, "still going", 1);
  Q.addTask(q, "waiting", 1);
  Q.claimNext(q, "a", 1);
  Q.setStatus(q, 1, "done", "", 2);
  Q.claimNext(q, "b", 1);
  Q.setStatus(q, 2, "failed", "tsc error", 2);
  Q.claimNext(q, "c", 1);
  return q;
}

test("the report lists commits, queue results, failures and proposals", () => {
  const text = buildReport({
    startedAt: 0,
    now: 3600_000,
    commits: ["abc1234 feat: thing"],
    queue: queueWithStates(),
    metrics: { signatures: { "error TS2322": { count: 3 } }, timings: [], memory: {} },
    ci: { total: 2, failing: [{ name: "ci" }], fetchedAt: 0 },
    alertLines: ["2026 stalled-agent ghost"],
    proposals: [{ priority: "high", text: "Fix TS2322" }],
  });
  assert.match(text, /## Commits \(1\)\n- abc1234 feat: thing/);
  assert.match(text, /Done: 1, failed: 1, still queued: 1, still running: 1/);
  assert.match(text, /Failed #2 broke: tsc error/);
  assert.match(text, /Unfinished #3 still going/);
  assert.match(text, /3x error TS2322/);
  assert.match(text, /1 of 2 recent runs failed/);
  assert.match(text, /stalled-agent ghost/);
  assert.match(text, /1\. \[high\] Fix TS2322/);
});

test("an empty night still produces a complete report with explicit none lines", () => {
  const text = buildReport({ queue: Q.emptyQueue(), metrics: { signatures: {}, timings: [], memory: {} } });
  assert.match(text, /in this window/);
  assert.match(text, /No recorded check failures/);
  assert.match(text, /None\./);
  assert.match(text, /None yet/);
});

test("report command writes morning-report.md and counts from run start", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-report-"));
  const env = { ...process.env, OVERNIGHT_DIR: dir };
  assert.equal(spawnSync(process.execPath, [cli, "run", "start"], { encoding: "utf8", env }).status, 0);
  assert.equal(spawnSync(process.execPath, [cli, "queue", "add", "overnight task"], { encoding: "utf8", env }).status, 0);
  const res = spawnSync(process.execPath, [cli, "report"], { encoding: "utf8", env });
  assert.equal(res.status, 0);
  const saved = readFileSync(join(dir, "morning-report.md"), "utf8");
  assert.match(saved, /# Morning report/);
  assert.match(saved, /still queued: 1/);
  assert.match(saved, /Window: /);
});

test("report reads alerts from the log file", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-report-"));
  writeFileSync(join(dir, "alerts.log"), "2026-12-18T01:00:00Z stalled-agent ghost has had no heartbeat\n");
  const res = spawnSync(process.execPath, [cli, "report"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.match(res.stdout, /stalled-agent ghost/);
});
