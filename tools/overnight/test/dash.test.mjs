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
import { renderDashboard } from "../dash.mjs";

const MIN = 60 * 1000;
const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

function state(now) {
  const queue = Q.emptyQueue();
  Q.addTask(queue, "port the narrator", now);
  Q.claimNext(queue, "builder", now);
  const agents = A.emptyAgents();
  A.beat(agents, "builder", { task: "#1 port the narrator", now: now - 40 * MIN });
  return { queue, agents, orchestrator: { lastBeat: now, pid: process.pid }, metrics: M.emptyMetrics(), now };
}

test("dashboard shows queue counts, the running task and its owner", () => {
  const text = renderDashboard({ ...state(0), alertLines: [] });
  assert.match(text, /0 queued · 1 running/);
  assert.match(text, /#1 port the narrator\s+\[builder\]/);
});

test("dashboard names a stalled agent and says so", () => {
  const text = renderDashboard({ ...state(100 * MIN), alertLines: [] });
  assert.match(text, /1 stalled: builder/);
});

test("dashboard shows CI failures when data is saved, and a hint when there is none", () => {
  const withCi = renderDashboard({ ...state(0), ci: { total: 3, failing: [{ name: "ci" }], fetchedAt: 0 }, alertLines: [] });
  assert.match(withCi, /CI\s+1 of 3 failed/);
  const without = renderDashboard({ ...state(0), alertLines: [] });
  assert.match(without, /no data yet/);
});

test("dashboard shows only the five most recent alerts", () => {
  const alerts = Array.from({ length: 8 }, (_, i) => `alert ${i}`);
  const text = renderDashboard({ ...state(0), alertLines: alerts });
  assert.match(text, /alert 7/);
  assert.match(text, /alert 3/);
  assert.doesNotMatch(text, /alert 2\b/);
});

test("dash on an empty state reports the orchestrator as down", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-dash-"));
  const res = spawnSync(process.execPath, [cli, "dash"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Orchestrator\s+DOWN/);
});

test("ci saves its summary so the dashboard can show it", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-dash-"));
  const input = join(dir, "runs.json");
  writeFileSync(input, JSON.stringify({ workflow_runs: [{ name: "ci", status: "completed", conclusion: "success", head_sha: "abc1234" }] }));
  spawnSync(process.execPath, [cli, "ci", input], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  const saved = JSON.parse(readFileSync(join(dir, "ci.json"), "utf8"));
  assert.equal(saved.total, 1);
  assert.equal(saved.failing.length, 0);
  assert.equal(typeof saved.fetchedAt, "number");
});
