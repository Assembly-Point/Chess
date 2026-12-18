import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as Q from "../queue.mjs";
import * as A from "../agents.mjs";
import * as M from "../metrics.mjs";
import { scanOnce, watchLoop } from "../watch.mjs";
import { proposeFrom, formatProposals } from "../proposals.mjs";

const MIN = 60 * 1000;
const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

function world(now) {
  const queue = Q.emptyQueue();
  Q.addTask(queue, "train the model", now);
  Q.claimNext(queue, "ghost", now);
  const agents = A.emptyAgents();
  A.beat(agents, "ghost", { task: "#1 train the model", now: now - 40 * MIN });
  return { queue, agents, orchestrator: { lastBeat: now - MIN, pid: process.pid } };
}

test("scanOnce reports a stalled agent and the orphaned task it owns", () => {
  const now = 100 * MIN;
  const alerts = scanOnce(world(now), { now, pidAlive: () => true });
  assert.deepEqual(alerts.map((a) => a.kind).sort(), ["orphaned-task", "stalled-agent"]);
});

test("scanOnce reports a dead orchestrator and stays quiet when everything is fresh", () => {
  const now = 100 * MIN;
  const dead = scanOnce({ queue: Q.emptyQueue(), agents: A.emptyAgents(), orchestrator: { lastBeat: now - 60 * MIN } }, { now });
  assert.deepEqual(dead.map((a) => a.kind), ["orchestrator-down"]);

  const quiet = scanOnce({ queue: Q.emptyQueue(), agents: A.emptyAgents(), orchestrator: { lastBeat: now, pid: 1 } }, { now, pidAlive: () => true });
  assert.deepEqual(quiet, []);
});

test("watchLoop reports each alert once, not on every interval", async () => {
  const now = Date.now();
  const seen = [];
  await watchLoop({
    load: () => world(now),
    save: (alerts) => seen.push(...alerts.map((a) => a.kind)),
    intervalMs: 0,
    iterations: 3,
    sleep: async () => {},
    scanOptions: { now, pidAlive: () => true },
  });
  assert.equal(seen.filter((k) => k === "stalled-agent").length, 1);
});

test("proposals name recurring failures and slow checks, most frequent first", () => {
  const m = M.emptyMetrics();
  for (let i = 0; i < 5; i++) M.recordSignature(m, "error TS2322: type mismatch");
  M.recordSignature(m, "once only");
  M.recordSignature(m, "twice only");
  M.recordSignature(m, "twice only");
  M.recordTiming(m, "check:test", 90 * 1000);
  M.recordTiming(m, "check:test", 70 * 1000);
  M.recordTiming(m, "check:typecheck", 2000);
  M.recordTiming(m, "check:typecheck", 2000);
  const list = proposeFrom(m);
  assert.equal(list[0].kind, "recurring-failure");
  assert.equal(list[0].priority, "high");
  assert.match(list[0].text, /TS2322/);
  assert.equal(list.filter((p) => p.kind === "recurring-failure").length, 2);
  assert.equal(list.filter((p) => p.kind === "slow-check").length, 1);
});

test("proposals for an empty history say nothing has recurred", () => {
  assert.match(formatProposals(proposeFrom(M.emptyMetrics())), /No proposals/);
});

test("watch --once exits 1 when an agent is stalled and writes the alert log", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-watch-"));
  writeFileSync(join(dir, "agents.json"), JSON.stringify({ agents: { ghost: { lastBeat: Date.now() - 60 * MIN, task: "#1 x", beats: 1 } } }));
  writeFileSync(join(dir, "orchestrator.json"), JSON.stringify({ lastBeat: Date.now(), pid: process.pid }));
  const res = spawnSync(process.execPath, [cli, "watch", "--once"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(res.status, 1);
  assert.match(res.stdout, /no heartbeat/);
  assert.match(readFileSync(join(dir, "alerts.log"), "utf8"), /stalled-agent/);
});

test("propose writes the proposals file", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-prop-"));
  writeFileSync(join(dir, "metrics.json"), JSON.stringify({ signatures: { "boom": { count: 4, firstSeen: 0, lastSeen: 0 } }, timings: [], memory: {} }));
  const res = spawnSync(process.execPath, [cli, "propose"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Failed 4 times: "boom"/);
  assert.match(readFileSync(join(dir, "proposals.md"), "utf8"), /boom/);
});
