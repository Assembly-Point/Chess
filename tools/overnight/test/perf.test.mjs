import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { collectSizes, totals, compareTotals, appendHistory, formatSize, MAX_HISTORY } from "../perf-measure.mjs";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

function makeDist(bundleText) {
  const root = mkdtempSync(join(tmpdir(), "ov-perf-"));
  const dist = join(root, "dist");
  mkdirSync(join(dist, "assets"), { recursive: true });
  writeFileSync(join(dist, "index.html"), "<!doctype html><p>hi</p>");
  writeFileSync(join(dist, "assets", "app.js"), bundleText);
  writeFileSync(join(dist, "assets", "app.css"), "p{color:red}");
  return root;
}

test("collectSizes lists every file with raw and gzipped sizes, biggest first", () => {
  const root = makeDist("x".repeat(5000));
  const files = collectSizes(join(root, "dist"));
  assert.equal(files[0].path, "assets/app.js");
  assert.equal(files.length, 3);
  assert.ok(files[0].gzipBytes < files[0].bytes, "repetitive text compresses");
});

test("totals split JS and CSS gzipped sizes", () => {
  const t = totals([
    { path: "a.js", bytes: 100, gzipBytes: 40 },
    { path: "b.css", bytes: 50, gzipBytes: 20 },
    { path: "c.html", bytes: 10, gzipBytes: 8 },
  ]);
  assert.deepEqual(t, { files: 3, bytes: 160, gzipBytes: 68, jsGzipBytes: 40, cssGzipBytes: 20 });
});

test("compareTotals gives signed differences and nothing without a baseline", () => {
  assert.equal(compareTotals({ bytes: 10, gzipBytes: 5, jsGzipBytes: 4, cssGzipBytes: 1 }, null), null);
  const d = compareTotals({ bytes: 10, gzipBytes: 5, jsGzipBytes: 4, cssGzipBytes: 1 }, { bytes: 4, gzipBytes: 9, jsGzipBytes: 4, cssGzipBytes: 0 });
  assert.deepEqual(d, { bytes: 6, gzipBytes: -4, jsGzipBytes: 0, cssGzipBytes: 1 });
});

test("history keeps only the newest entries", () => {
  let h = [];
  for (let i = 0; i < MAX_HISTORY + 5; i++) h = appendHistory(h, { n: i });
  assert.equal(h.length, MAX_HISTORY);
  assert.equal(h[0].n, 5);
});

test("the first build says there is nothing to compare; later ones show the change", () => {
  const first = { at: "t1", totals: { files: 1, bytes: 2048, gzipBytes: 1024, jsGzipBytes: 1024, cssGzipBytes: 0 }, files: [] };
  assert.match(formatSize(first, undefined), /first recorded build/);
  const later = { at: "t2", totals: { ...first.totals, gzipBytes: 2048, jsGzipBytes: 2048 }, files: [] };
  assert.match(formatSize(later, first), /\+1\.0 KB gzipped, \+1\.0 KB JS gzipped/);
});

test("perf size measures dist/ twice and compares the second run with the first", () => {
  const root = makeDist("y".repeat(3000));
  const env = { ...process.env, OVERNIGHT_ROOT: root, OVERNIGHT_DIR: join(root, ".overnight") };
  const first = spawnSync(process.execPath, [cli, "perf", "size"], { encoding: "utf8", env });
  assert.equal(first.status, 0);
  assert.match(first.stdout, /first recorded build/);
  const second = spawnSync(process.execPath, [cli, "perf", "size"], { encoding: "utf8", env });
  assert.equal(second.status, 0);
  assert.match(second.stdout, /vs first recorded build/);
});

test("perf size without dist/ says how to build it", () => {
  const root = mkdtempSync(join(tmpdir(), "ov-perf-"));
  const res = spawnSync(process.execPath, [cli, "perf", "size"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_ROOT: root, OVERNIGHT_DIR: join(root, ".overnight") } });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /perf size --build/);
});

test("perf load rejects a non-http address before starting a browser", () => {
  const root = mkdtempSync(join(tmpdir(), "ov-perf-"));
  const res = spawnSync(process.execPath, [cli, "perf", "load", "file:///etc/passwd"], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: root } });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /Usage: perf load/);
});
