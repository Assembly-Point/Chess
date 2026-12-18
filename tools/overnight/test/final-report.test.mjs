import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { finalReport } from "../final-report.mjs";
import { summarizeOutput } from "../checks.mjs";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");
const KB = 1024;

const size = (at, gz, js) => ({ at, totals: { files: 3, bytes: gz * 3, gzipBytes: gz, jsGzipBytes: js, cssGzipBytes: 0 }, files: [] });

test("bundle and load numbers are compared with the first recorded value", () => {
  const text = finalReport({
    perf: {
      size: [size("t1", 100 * KB, 90 * KB), size("t2", 80 * KB, 70 * KB)],
      loads: [
        { at: "t1", url: "https://x/", loadMs: 2000 },
        { at: "t2", url: "https://x/", loadMs: 1500 },
      ],
    },
    checkRuns: [],
  });
  assert.match(text, /Latest: 80\.0 KB \(t2\), -20 KB, -20\.0%/);
  assert.match(text, /load 1500 ms at t2 \(https:\/\/x\/\), -500 ms/);
});

test("missing data is said to be missing, never estimated", () => {
  const text = finalReport({ perf: { size: [], loads: [] }, checkRuns: [] });
  assert.match(text, /No build recorded yet/);
  assert.match(text, /No page load recorded/);
  assert.match(text, /No checks recorded yet/);
});

test("checks show the first and latest result with their test summary", () => {
  const text = finalReport({
    checkRuns: [
      { kind: "test", ok: false, ms: 90000, summary: "1 failed | 378 passed (379)", at: "t1" },
      { kind: "test", ok: true, ms: 85000, summary: "379 passed (379)", at: "t2" },
      { kind: "typecheck", ok: true, ms: 2000, summary: "typecheck clean", at: "t2" },
    ],
  });
  assert.match(text, /test: first FAIL · 1 failed \| 378 passed \(379\), 90 s; latest PASS · 379 passed \(379\), 85 s \(2 runs\)/);
  assert.match(text, /typecheck: first PASS · typecheck clean, 2 s; latest PASS · typecheck clean, 2 s \(1 runs\)/);
});

test("summarizeOutput reads vitest's Tests line and nothing else", () => {
  assert.equal(summarizeOutput(" Test Files  12 passed (12)\n      Tests  379 passed (379)\n"), "Tests 379 passed (379)");
  assert.equal(summarizeOutput("src/a.ts(1,1): error TS2322: nope"), null);
});

test("final-report command writes the file from the state folder", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-final-"));
  writeFileSync(join(dir, "metrics.json"), JSON.stringify({ signatures: {}, timings: [], memory: {}, checkRuns: [{ kind: "typecheck", ok: true, ms: 1000, summary: "typecheck clean", at: 1 }] }));
  writeFileSync(join(dir, "perf.json"), JSON.stringify({ size: [size("t1", 10 * KB, 9 * KB)], loads: [] }));
  const res = spawnSync(process.execPath, [cli, "final-report"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(res.status, 0);
  const saved = readFileSync(join(dir, "final-report.md"), "utf8");
  assert.match(saved, /First: 10\.0 KB/);
  assert.match(saved, /typecheck: first PASS/);
});
