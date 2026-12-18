import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { startRun, endRun, reportWindow } from "../run.mjs";
import { buildReport } from "../report.mjs";
import * as Q from "../queue.mjs";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");
const HOUR = 60 * 60 * 1000;

test("start opens a run and end closes it", () => {
  const open = startRun(null, { now: 1000, head: "abc" });
  assert.equal(open.startedAt, 1000);
  assert.equal(open.endedAt, null);
  const closed = endRun(open, { now: 5000, head: "def" });
  assert.equal(closed.endedAt, 5000);
  assert.equal(closed.endHead, "def");
});

test("a second start while a run is open is refused", () => {
  const open = startRun(null, { now: 1000 });
  assert.throws(() => startRun(open, { now: 2000 }), /already open/);
});

test("end without an open run is refused, and ending twice is refused", () => {
  assert.throws(() => endRun(null, { now: 1 }), /No run is open/);
  const closed = endRun(startRun(null, { now: 1 }), { now: 2 });
  assert.throws(() => endRun(closed, { now: 3 }), /already closed/);
});

test("a new run can start after the previous one closed", () => {
  const closed = endRun(startRun(null, { now: 1 }), { now: 2 });
  assert.equal(startRun(closed, { now: 3 }).startedAt, 3);
});

test("the report window is the run, or the last 12 hours without one", () => {
  const now = 100 * HOUR;
  assert.deepEqual(reportWindow(null, now), { startedAt: now - 12 * HOUR, endedAt: now, open: false });
  const open = reportWindow({ startedAt: 10 * HOUR, endedAt: null }, now);
  assert.equal(open.endedAt, now);
  assert.equal(open.open, true);
  const closed = reportWindow({ startedAt: 10 * HOUR, endedAt: 20 * HOUR }, now);
  assert.equal(closed.endedAt, 20 * HOUR);
  assert.equal(closed.open, false);
});

test("the report header states the window and flags an open run", () => {
  const text = buildReport({ startedAt: 0, endedAt: 3600000, open: true, queue: Q.emptyQueue(), metrics: { signatures: {}, timings: [], memory: {} } });
  assert.match(text, /to 1970-01-01T01:00:00\.000Z \(run still open\)/);
});

test("run start, run end and report run through the CLI in an isolated folder", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-run-"));
  const env = { ...process.env, OVERNIGHT_DIR: dir };
  assert.equal(spawnSync(process.execPath, [cli, "run", "start"], { encoding: "utf8", env }).status, 0);
  assert.match(spawnSync(process.execPath, [cli, "run", "status"], { encoding: "utf8", env }).stdout, /Run open since/);
  assert.equal(spawnSync(process.execPath, [cli, "run", "end"], { encoding: "utf8", env }).status, 0);
  assert.match(spawnSync(process.execPath, [cli, "run", "status"], { encoding: "utf8", env }).stdout, /Last run:/);
  const run = JSON.parse(readFileSync(join(dir, "run.json"), "utf8"));
  assert.equal(typeof run.endedAt, "number");
  const report = spawnSync(process.execPath, [cli, "report"], { encoding: "utf8", env });
  assert.equal(report.status, 0);
  assert.doesNotMatch(report.stdout, /still open/);
});
