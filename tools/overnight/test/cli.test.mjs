import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

function run(stateDir, ...args) {
  const res = spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    env: { ...process.env, OVERNIGHT_DIR: stateDir },
  });
  return { code: res.status, out: `${res.stdout}${res.stderr}`.trim() };
}

test("queue add, claim, and finish through the CLI keeps state on disk", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-cli-"));
  assert.equal(run(dir, "queue", "add", "Fix", "the", "narrator").code, 0);
  const claim = run(dir, "queue", "next", "builder");
  assert.match(claim.out, /Claimed #1 running\s+Fix the narrator \[builder\]/);
  assert.equal(run(dir, "queue", "done", "1", "shipped").code, 0);
  const list = run(dir, "queue", "list", "done");
  assert.match(list.out, /#1 done\s+Fix the narrator.*shipped/);
  assert.equal(run(dir, "queue", "next", "builder").out, "Nothing queued.");
});

test("agent stalled detection reads the heartbeat file and reports the stuck agent", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-cli-"));
  const old = Date.now() - 60 * 60 * 1000;
  writeFileSync(join(dir, "agents.json"), JSON.stringify({ agents: { ghost: { lastBeat: old, task: "#9 work", beats: 4 } } }));
  assert.equal(run(dir, "agent", "stalled").out, "Stalled: ghost");
  run(dir, "agent", "beat", "ghost", "#9 work");
  assert.equal(run(dir, "agent", "stalled").out, "No stalled agents.");
});

test("orchestrator check fails with exit code 1 until it beats, then passes", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-cli-"));
  const before = run(dir, "orchestrator", "check");
  assert.equal(before.code, 1);
  assert.match(before.out, /NOT alive/);
  assert.equal(run(dir, "orchestrator", "beat", String(process.pid)).code, 0);
  assert.equal(run(dir, "orchestrator", "check").code, 0);
});

test("orchestrator check fails when the recorded pid has exited", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-cli-"));
  writeFileSync(join(dir, "orchestrator.json"), JSON.stringify({ lastBeat: Date.now(), pid: 2147483646 }));
  const res = run(dir, "orchestrator", "check");
  assert.equal(res.code, 1);
  assert.match(res.out, /is gone/);
});

test("memory notes survive between invocations", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-cli-"));
  run(dir, "memory", "set", "tests-slow", "run only touched files locally");
  assert.equal(run(dir, "memory", "get", "tests-slow").out, "run only touched files locally");
  assert.match(readFileSync(join(dir, "metrics.json"), "utf8"), /tests-slow/);
});

test("an unknown command exits with an error message", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-cli-"));
  const res = run(dir, "nope");
  assert.equal(res.code, 1);
  assert.match(res.out, /Unknown command/);
});
