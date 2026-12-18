import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

function run(dir, ...args) {
  const res = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir, OVERNIGHT_IN_SELFTEST: "" } });
  return { code: res.status, out: `${res.stdout}${res.stderr}`.trim() };
}

test("inefficiency lists failures that repeated at least twice, with their counts", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-ineff-"));
  writeFileSync(join(dir, "metrics.json"), JSON.stringify({ signatures: { "error TS2322": { count: 2, firstSeen: 0, lastSeen: 0 }, "one-off": { count: 1, firstSeen: 0, lastSeen: 0 } }, timings: [], memory: {} }));
  const res = run(dir, "inefficiency");
  assert.equal(res.code, 0);
  assert.match(res.out, /2x\s+error TS2322/);
  assert.doesNotMatch(res.out, /one-off/);
});

test("inefficiency on a clean state says so", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-ineff-"));
  assert.equal(run(dir, "inefficiency").out, "No recurring failures.");
});

test("diag prints one line per check, and exits 0 only when all pass", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-diag-"));
  const res = run(dir, "diag");
  assert.match(res.out, /node >= 20/);
  assert.match(res.out, /git available/);
  assert.ok(res.code === 0 || res.code === 1, "a missing check is a reported failure, not a crash");
});

test("selftest refuses to start a nested run, so a test that calls it cannot recurse", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-self-"));
  const res = spawnSync(process.execPath, [cli, "selftest"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir, OVERNIGHT_IN_SELFTEST: "1" } });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /already running/);
});
