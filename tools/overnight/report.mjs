// Morning report: one markdown page summarising the night from the state files and git history.
// Pure rendering here; the CLI gathers the inputs.
export function buildReport({ startedAt, endedAt, open = false, now = Date.now(), commits = [], queue, metrics, ci = null, alertLines = [], proposals = [] }) {
  const tasks = queue.tasks ?? [];
  const by = (s) => tasks.filter((t) => t.status === s);
  const end = endedAt ?? now;
  const lines = [];
  lines.push("# Morning report", "");
  lines.push(`Window: ${startedAt ? new Date(startedAt).toISOString() : "unknown start"} to ${new Date(end).toISOString()}${open ? " (run still open)" : ""}.`, "");

  lines.push(`## Commits (${commits.length})`);
  lines.push(...(commits.length ? commits.map((c) => `- ${c}`) : ["- none in this window"]), "");

  lines.push("## Queue");
  lines.push(`- Done: ${by("done").length}, failed: ${by("failed").length}, still queued: ${by("queued").length}, still running: ${by("running").length}`);
  for (const t of by("failed")) lines.push(`- Failed #${t.id} ${t.title}${t.note ? `: ${t.note}` : ""}`);
  for (const t of by("running")) lines.push(`- Unfinished #${t.id} ${t.title} (owner ${t.owner ?? "none"})`);
  lines.push("");

  lines.push("## Failures");
  const repeats = Object.entries(metrics.signatures ?? {}).sort((a, b) => b[1].count - a[1].count);
  if (!repeats.length) lines.push("- No recorded check failures.");
  for (const [sig, v] of repeats.slice(0, 10)) lines.push(`- ${v.count}x ${sig}`);
  if (ci) lines.push(`- CI: ${ci.failing?.length ?? 0} of ${ci.total ?? 0} recent runs failed${ci.fetchedAt ? ` (saved ${new Date(ci.fetchedAt).toISOString()})` : ""}`);
  lines.push("");

  lines.push("## Alerts");
  if (!alertLines.length) lines.push("- None.");
  for (const a of alertLines.slice(-10)) lines.push(`- ${a}`);
  lines.push("");

  lines.push("## Proposals");
  if (!proposals.length) lines.push("- None yet. Proposals need recurring failures or slow checks.");
  proposals.forEach((p, i) => lines.push(`${i + 1}. [${p.priority}] ${p.text}`));
  lines.push("");
  return `${lines.join("\n")}\n`;
}
