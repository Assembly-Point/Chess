// Recurring-inefficiency tracking, failure signatures and performance timings.
// All state is plain data so the CLI can persist it in .overnight/metrics.json.
const MAX_TIMINGS = 500;

export function emptyMetrics() {
  return { signatures: {}, timings: [], memory: {} };
}

// Counts how often the same failure signature appears. Signatures that recur become follow-up candidates.
export function recordSignature(metrics, signature, now = Date.now()) {
  const key = String(signature).slice(0, 200);
  const entry = metrics.signatures[key] ?? { count: 0, firstSeen: now, lastSeen: now };
  entry.count += 1;
  entry.lastSeen = now;
  metrics.signatures[key] = entry;
  return entry;
}

export function recurring(metrics, minCount = 3) {
  return Object.entries(metrics.signatures)
    .filter(([, v]) => v.count >= minCount)
    .sort((a, b) => b[1].count - a[1].count)
    .map(([signature, v]) => ({ signature, ...v }));
}

export function recordTiming(metrics, label, ms, now = Date.now()) {
  metrics.timings.push({ label, ms: Math.round(ms), at: now });
  if (metrics.timings.length > MAX_TIMINGS) metrics.timings.splice(0, metrics.timings.length - MAX_TIMINGS);
  return metrics.timings.at(-1);
}

export function timingSummary(metrics) {
  const byLabel = new Map();
  for (const { label, ms } of metrics.timings) {
    const s = byLabel.get(label) ?? { label, runs: 0, totalMs: 0, maxMs: 0 };
    s.runs += 1;
    s.totalMs += ms;
    s.maxMs = Math.max(s.maxMs, ms);
    byLabel.set(label, s);
  }
  return [...byLabel.values()].map((s) => ({ label: s.label, runs: s.runs, avgMs: Math.round(s.totalMs / s.runs), maxMs: s.maxMs }));
}

// Persistent notes for later sessions. Keys are short slugs; values are plain text.
export function setNote(metrics, key, value, now = Date.now()) {
  const k = String(key ?? "").trim();
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(k)) throw new Error("Memory keys use lowercase letters, digits, dots, dashes and underscores.");
  metrics.memory[k] = { value: String(value), updatedAt: now };
  return metrics.memory[k];
}

export function forgetNote(metrics, key) {
  if (!(key in metrics.memory)) throw new Error(`No memory note named ${key}.`);
  delete metrics.memory[key];
}
