// Bundle-size and load-time measurements, kept as a history so later runs can compare against the first one.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, relative } from "node:path";

export const MAX_HISTORY = 50;

// Walks a build output folder and returns each file with its raw and gzipped size, sorted biggest first.
export function collectSizes(distDir) {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        walk(full);
        continue;
      }
      const buf = readFileSync(full);
      files.push({ path: relative(distDir, full).split("\\").join("/"), bytes: buf.length, gzipBytes: gzipSync(buf).length });
    }
  };
  walk(distDir);
  return files.sort((a, b) => b.bytes - a.bytes);
}

export function totals(files) {
  const sum = (key) => files.reduce((n, f) => n + f[key], 0);
  const js = files.filter((f) => f.path.endsWith(".js"));
  const css = files.filter((f) => f.path.endsWith(".css"));
  return {
    files: files.length,
    bytes: sum("bytes"),
    gzipBytes: sum("gzipBytes"),
    jsGzipBytes: js.reduce((n, f) => n + f.gzipBytes, 0),
    cssGzipBytes: css.reduce((n, f) => n + f.gzipBytes, 0),
  };
}

// Differences between two totals snapshots; positive means the newer build is bigger.
export function compareTotals(current, baseline) {
  if (!baseline) return null;
  const keys = ["bytes", "gzipBytes", "jsGzipBytes", "cssGzipBytes"];
  return Object.fromEntries(keys.map((k) => [k, current[k] - baseline[k]]));
}

export function appendHistory(history, entry) {
  const list = [...history, entry];
  return list.slice(-MAX_HISTORY);
}

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

export function formatSize(entry, baseline) {
  const t = entry.totals;
  const lines = [`Build ${entry.at}: ${t.files} files, ${kb(t.bytes)} raw, ${kb(t.gzipBytes)} gzipped (JS ${kb(t.jsGzipBytes)}, CSS ${kb(t.cssGzipBytes)} gzipped)`];
  const delta = compareTotals(t, baseline?.totals);
  if (delta) {
    const sign = (n) => (n > 0 ? "+" : "") + kb(n);
    lines.push(`vs first recorded build (${baseline.at}): ${sign(delta.gzipBytes)} gzipped, ${sign(delta.jsGzipBytes)} JS gzipped`);
  } else {
    lines.push("This is the first recorded build, so there is nothing to compare against yet.");
  }
  lines.push("Largest files (gzipped):");
  for (const f of entry.files.slice(0, 5)) lines.push(`  ${kb(f.gzipBytes).padStart(10)}  ${f.path}`);
  return lines.join("\n");
}
