import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as Q from "../queue.mjs";
import * as A from "../agents.mjs";
import * as M from "../metrics.mjs";
import { failureSignature, runCheck, diagnose } from "../checks.mjs";
import { readJson, writeJsonAtomic } from "../store.mjs";

const MIN = 60 * 1000;

test("queue hands out tasks oldest first and counts attempts", () => {
  const q = Q.emptyQueue();
  Q.addTask(q, "first", 1);
  Q.addTask(q, "second", 2);
  const claimed = Q.claimNext(q, "alpha", 3);
  assert.equal(claimed.title, "first");
  assert.equal(claimed.owner, "alpha");
  assert.equal(claimed.attempts, 1);
  assert.equal(Q.countByStatus(q).queued, 1);
});

test("queue rejects an empty title and an unknown status", () => {
  const q = Q.emptyQueue();
  assert.throws(() => Q.addTask(q, "   "), /title/);
  Q.addTask(q, "task");
  assert.throws(() => Q.setStatus(q, 1, "paused"), /Unknown status/);
});

test("a requeued task loses its owner", () => {
  const q = Q.emptyQueue();
  Q.addTask(q, "task");
  Q.claimNext(q, "alpha");
  const task = Q.setStatus(q, 1, "queued", "", 5);
  assert.equal(task.owner, null);
});

test("orphaned tasks are running tasks whose owner is stalled", () => {
  const q = Q.emptyQueue();
  Q.addTask(q, "a");
  Q.addTask(q, "b");
  Q.claimNext(q, "stuck");
  Q.claimNext(q, "fine");
  const orphans = Q.orphanedTasks(q, (name) => name === "stuck");
  assert.deepEqual(orphans.map((t) => t.title), ["a"]);
});

test("an agent with a task and an old heartbeat is stalled; an idle one is not", () => {
  const agents = A.emptyAgents();
  const now = 100 * MIN;
  A.beat(agents, "busy", { task: "#1 build", now: now - 30 * MIN });
  A.beat(agents, "idle", { now: now - 90 * MIN });
  A.beat(agents, "fresh", { task: "#2 test", now: now - 2 * MIN });
  assert.deepEqual(A.stalledAgents(agents, now, 15 * MIN), ["busy"]);
});

test("finishing an agent clears its task so it is no longer stalled", () => {
  const agents = A.emptyAgents();
  A.beat(agents, "busy", { task: "#1", now: 0 });
  A.finish(agents, "busy", 1);
  assert.equal(A.isStalled(agents, "busy", 1000 * MIN, 15 * MIN), false);
});

test("orchestrator is dead when its beat is old or its pid is gone", () => {
  const now = 50 * MIN;
  assert.equal(A.orchestratorStatus(undefined, now).alive, false);
  assert.equal(A.orchestratorStatus({ lastBeat: 0 }, now, 10 * MIN).alive, false);
  const gone = A.orchestratorStatus({ lastBeat: now - MIN, pid: 4242 }, now, 10 * MIN, () => false);
  assert.equal(gone.alive, false);
  assert.match(gone.reason, /4242/);
  assert.equal(A.orchestratorStatus({ lastBeat: now - MIN, pid: 4242 }, now, 10 * MIN, () => true).alive, true);
});

test("recurring signatures are counted and listed above the threshold", () => {
  const m = M.emptyMetrics();
  for (let i = 0; i < 3; i++) M.recordSignature(m, "error TS2322: type mismatch");
  M.recordSignature(m, "one-off failure");
  const rows = M.recurring(m, 3);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].count, 3);
});

test("timing summary averages per label", () => {
  const m = M.emptyMetrics();
  M.recordTiming(m, "check:test", 100);
  M.recordTiming(m, "check:test", 300);
  const [row] = M.timingSummary(m);
  assert.deepEqual({ runs: row.runs, avgMs: row.avgMs, maxMs: row.maxMs }, { runs: 2, avgMs: 200, maxMs: 300 });
});

test("memory keys must be safe slugs and can be forgotten", () => {
  const m = M.emptyMetrics();
  M.setNote(m, "deploy.notes", "use npm run check");
  assert.equal(m.memory["deploy.notes"].value, "use npm run check");
  assert.throws(() => M.setNote(m, "../etc", "x"), /lowercase/);
  M.forgetNote(m, "deploy.notes");
  assert.equal("deploy.notes" in m.memory, false);
});

test("failure signature picks the real error line, not the trailing noise", () => {
  const output = "building...\nsrc/a.ts(3,1): error TS2322: Type 'x' is not assignable.\n\nFound 1 error.\n";
  assert.equal(failureSignature(output), "src/a.ts(3,1): error TS2322: Type 'x' is not assignable.");
});

test("runCheck reports pass and fail from the runner's exit code, without spawning anything", () => {
  const pass = runCheck({ name: "t", command: "x", args: [], cwd: ".", runner: () => ({ status: 0, stdout: "ok", stderr: "" }) });
  assert.equal(pass.ok, true);
  assert.equal(pass.signature, null);
  const fail = runCheck({
    name: "t",
    command: "x",
    args: ["a"],
    cwd: ".",
    runner: () => ({ status: 1, stdout: "", stderr: "AssertionError: expected 2 to equal 3" }),
  });
  assert.equal(fail.ok, false);
  assert.match(fail.signature, /AssertionError/);
  assert.equal(fail.command, "x a");
});

test("diagnose flags an old Node and a missing package.json", () => {
  const empty = mkdtempSync(join(tmpdir(), "ov-diag-"));
  const rows = diagnose(empty, { nodeVersion: "v18.19.0", minFreeMb: 1 });
  assert.equal(rows.find((r) => r.check === "node >= 20").ok, false);
  assert.equal(rows.find((r) => r.check === "package.json present").ok, false);
});

test("atomic JSON writes round-trip and corrupt files are reported, not silently reset", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-store-"));
  const file = join(dir, "queue.json");
  writeJsonAtomic(file, { a: 1 });
  assert.deepEqual(readJson(file, {}), { a: 1 });
  assert.equal(existsSync(`${file}.${process.pid}.tmp`), false);
  writeFileSync(file, "{not json");
  assert.throws(() => readJson(file, {}), /not valid JSON/);
  assert.equal(readFileSync(file, "utf8"), "{not json");
});
