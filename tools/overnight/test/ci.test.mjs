import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { summarizeRuns, formatCi } from "../ci.mjs";

const cli = resolve(dirname(fileURLToPath(import.meta.url)), "..", "cli.mjs");

const sample = {
  workflow_runs: [
    { name: "ci", status: "completed", conclusion: "success", head_sha: "aaaaaaa1111", html_url: "https://example.test/1" },
    { name: "ci", status: "completed", conclusion: "failure", head_sha: "bbbbbbb2222", html_url: "https://example.test/2" },
    { name: "deploy", status: "completed", conclusion: "timed_out", head_sha: "ccccccc3333", html_url: "" },
  ],
};

test("summarizeRuns lists failing runs and the latest run", () => {
  const s = summarizeRuns(sample);
  assert.equal(s.total, 3);
  assert.deepEqual(s.failing.map((f) => f.name), ["ci", "deploy"]);
  assert.equal(s.failing[0].sha, "bbbbbbb");
  assert.equal(s.latest.conclusion, "success");
});

test("summarizeRuns treats missing or odd input as no runs", () => {
  assert.equal(summarizeRuns({}).total, 0);
  assert.equal(summarizeRuns(null).failing.length, 0);
});

test("formatCi says how many recent runs failed", () => {
  const text = formatCi(summarizeRuns(sample));
  assert.match(text, /^CI: 2 of 3 recent runs failed/);
  assert.match(text, /failure ci @ bbbbbbb/);
});

test("the ci command exits 1 when a run failed and 0 when all passed", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-ci-"));
  const failFile = join(dir, "fail.json");
  writeFileSync(failFile, JSON.stringify(sample));
  const bad = spawnSync(process.execPath, [cli, "ci", failFile], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /2 of 3/);

  const okFile = join(dir, "ok.json");
  writeFileSync(okFile, JSON.stringify({ workflow_runs: [sample.workflow_runs[0]] }));
  const good = spawnSync(process.execPath, [cli, "ci", okFile], { encoding: "utf8", env: { ...process.env, OVERNIGHT_DIR: dir } });
  assert.equal(good.status, 0);
  assert.match(good.stdout, /all 1 recent runs passed/);
});
