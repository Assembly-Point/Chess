// Summarises GitHub Actions workflow runs so a failing CI run shows up in `overnight status`.
// Input is the JSON from `gh api repos/{owner}/{repo}/actions/runs`, read from a file or stdin,
// so the check works offline and does not depend on the API being reachable from this shell.
const FAILED = new Set(["failure", "timed_out", "startup_failure", "action_required"]);

export function summarizeRuns(json, { limit = 10 } = {}) {
  const runs = Array.isArray(json?.workflow_runs) ? json.workflow_runs.slice(0, limit) : [];
  const failing = runs.filter((r) => FAILED.has(r.conclusion));
  const latest = runs[0] ?? null;
  return {
    total: runs.length,
    failing: failing.map((r) => ({ name: r.name, sha: String(r.head_sha ?? "").slice(0, 7), url: r.html_url ?? "", conclusion: r.conclusion })),
    latest: latest ? { name: latest.name, status: latest.status, conclusion: latest.conclusion, sha: String(latest.head_sha ?? "").slice(0, 7) } : null,
  };
}

export function formatCi(summary) {
  if (!summary.total) return "CI: no runs in the data.";
  const head = summary.failing.length ? `CI: ${summary.failing.length} of ${summary.total} recent runs failed` : `CI: all ${summary.total} recent runs passed or are running`;
  const lines = summary.failing.map((f) => `  ${f.conclusion} ${f.name} @ ${f.sha}${f.url ? ` ${f.url}` : ""}`);
  return [head, ...lines].join("\n");
}
