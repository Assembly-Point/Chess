// Turns recurring failures and slow checks into concrete, reviewable improvement proposals.
// Proposals are text for a person to accept; nothing here edits code or config.
export const SLOW_MS = 60 * 1000;

export function proposeFrom(metrics, { minRepeats = 2, slowMs = SLOW_MS } = {}) {
  const proposals = [];
  const repeats = Object.entries(metrics.signatures ?? {})
    .filter(([, v]) => v.count >= minRepeats)
    .sort((a, b) => b[1].count - a[1].count);
  for (const [signature, v] of repeats) {
    proposals.push({
      kind: "recurring-failure",
      priority: v.count >= 5 ? "high" : "medium",
      text: `Failed ${v.count} times: "${signature}". Fix the root cause, then add a test that would have caught it.`,
    });
  }
  const byLabel = new Map();
  for (const { label, ms } of metrics.timings ?? []) {
    const s = byLabel.get(label) ?? { runs: 0, total: 0 };
    s.runs += 1;
    s.total += ms;
    byLabel.set(label, s);
  }
  for (const [label, s] of byLabel) {
    const avg = s.total / s.runs;
    if (avg >= slowMs && s.runs >= 2) {
      proposals.push({
        kind: "slow-check",
        priority: "low",
        text: `${label} averages ${Math.round(avg / 1000)} s over ${s.runs} runs. Run only the files you touched while iterating, and leave the full run to CI.`,
      });
    }
  }
  return proposals;
}

export function formatProposals(proposals, now = Date.now()) {
  if (!proposals.length) return "No proposals. Nothing has recurred or run slowly yet.";
  const rank = { high: 0, medium: 1, low: 2 };
  const sorted = [...proposals].sort((a, b) => rank[a.priority] - rank[b.priority]);
  return [`Proposals as of ${new Date(now).toISOString()}:`, ...sorted.map((p, i) => `${i + 1}. [${p.priority}] ${p.text}`)].join("\n");
}
