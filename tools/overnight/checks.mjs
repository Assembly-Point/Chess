// Build, typecheck and test runs, plus environment diagnostics.
import { spawnSync } from "node:child_process";
import { existsSync, statfsSync } from "node:fs";
import { join } from "node:path";

// The first line that looks like the real failure, so repeated failures share one signature.
export function failureSignature(output) {
  const lines = String(output).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const hit = lines.find((l) => /error TS\d+|AssertionError|FAIL |Error:|ERR!/.test(l));
  return (hit ?? lines.at(-1) ?? "unknown failure").replace(/\s+/g, " ").slice(0, 200);
}

// One line that states the result in the tool's own words, e.g. "Tests 379 passed (379)" from vitest.
// Returns null when the output has no recognisable summary, so reports never invent a number.
export function summarizeOutput(output) {
  const tests = String(output).match(/^\s*Tests\s+(.+)$/m);
  return tests ? `Tests ${tests[1].trim()}` : null;
}

// Runs one check command. `runner` is injectable so tests never spawn real builds.
export function runCheck({ name, command, args, cwd, runner = spawnSync, now = Date.now() }) {
  const started = Date.now();
  const result = runner(command, args, { cwd, encoding: "utf8", shell: process.platform === "win32", maxBuffer: 64 * 1024 * 1024 });
  const ms = Date.now() - started;
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  const ok = result.status === 0;
  return {
    name,
    command: [command, ...args].join(" "),
    ok,
    code: result.status,
    ms,
    at: now,
    signature: ok ? null : failureSignature(output),
    summary: summarizeOutput(output),
    tail: output.trim().split(/\r?\n/).slice(-15).join("\n"),
  };
}

export function vitestArgs(files = []) {
  return ["vitest", "run", ...files];
}

// Environment checks an overnight run depends on. Each returns { check, ok, detail }.
export function diagnose(root, { nodeVersion = process.version, minFreeMb = 500 } = {}) {
  const results = [];
  const major = Number(nodeVersion.replace(/^v/, "").split(".")[0]);
  results.push({ check: "node >= 20", ok: major >= 20, detail: nodeVersion });
  results.push({ check: "package.json present", ok: existsSync(join(root, "package.json")), detail: root });
  results.push({ check: "node_modules installed", ok: existsSync(join(root, "node_modules")), detail: "run npm install if missing" });
  results.push({ check: "git available", ok: spawnSync("git", ["--version"], { encoding: "utf8" }).status === 0, detail: "git --version" });
  try {
    const s = statfsSync(root);
    const freeMb = Math.floor((s.bavail * s.bsize) / (1024 * 1024));
    results.push({ check: `free disk >= ${minFreeMb} MB`, ok: freeMb >= minFreeMb, detail: `${freeMb} MB free` });
  } catch (err) {
    results.push({ check: "free disk", ok: false, detail: err.message });
  }
  return results;
}
