// Final report: the latest bundle, load and check numbers set against the first recorded ones.
// Missing data is reported as missing; nothing is estimated.
const iso = (t) => new Date(t).toISOString();
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const pct = (from, to) => (from ? `${(((to - from) / from) * 100).toFixed(1)}%` : "n/a");
const sign = (n) => (n > 0 ? "+" : "") + n;

export function finalReport({ perf = { size: [], loads: [] }, checkRuns = [], now = Date.now() }) {
  const lines = [`# Final report`, "", `Written ${iso(now)}. Each number is compared with the first recorded value for it.`, ""];

  lines.push("## Bundle size (gzipped)");
  if (!perf.size.length) {
    lines.push("- No build recorded yet. Run: npm run overnight -- perf size --build");
  } else {
    const first = perf.size[0];
    const last = perf.size.at(-1);
    lines.push(`- First: ${kb(first.totals.gzipBytes)} (${first.at})`);
    lines.push(`- Latest: ${kb(last.totals.gzipBytes)} (${last.at}), ${sign(Math.round((last.totals.gzipBytes - first.totals.gzipBytes) / 1024))} KB, ${pct(first.totals.gzipBytes, last.totals.gzipBytes)}`);
    lines.push(`- JS gzipped: ${kb(first.totals.jsGzipBytes)} to ${kb(last.totals.jsGzipBytes)}`);
  }
  lines.push("");

  lines.push("## Page load");
  if (!perf.loads.length) {
    lines.push("- No page load recorded. Run: npm run overnight -- perf load <url> (needs Playwright)");
  } else {
    const first = perf.loads[0];
    const last = perf.loads.at(-1);
    lines.push(`- First: load ${first.loadMs} ms at ${first.at} (${first.url})`);
    lines.push(`- Latest: load ${last.loadMs} ms at ${last.at} (${last.url}), ${sign(last.loadMs - first.loadMs)} ms`);
  }
  lines.push("");

  lines.push("## Checks");
  const kinds = [...new Set(checkRuns.map((r) => r.kind))];
  if (!kinds.length) lines.push("- No checks recorded yet. Run: npm run overnight -- check typecheck");
  for (const kind of kinds) {
    const runs = checkRuns.filter((r) => r.kind === kind);
    const first = runs[0];
    const last = runs.at(-1);
    const describe = (r) => `${r.ok ? "PASS" : "FAIL"}${r.summary ? ` · ${r.summary}` : ""}, ${Math.round(r.ms / 1000)} s`;
    lines.push(`- ${kind}: first ${describe(first)}; latest ${describe(last)} (${runs.length} runs)`);
  }
  lines.push("");
  return `${lines.join("\n")}`;
}
