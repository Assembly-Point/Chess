// Escalation: when the same check fails twice in a row with the same signature, stop retrying and say so.
// The note tells the next agent what to do instead of running the same check a third time.
const KEEP = 10;

export function recordCheckResult(history, kind, { ok, signature = null, at = Date.now() }) {
  const list = [...(history[kind] ?? []), { ok, signature: ok ? null : signature, at }];
  return { ...history, [kind]: list.slice(-KEEP) };
}

export function escalationFor(history, kind) {
  const [a, b] = (history[kind] ?? []).slice(-2);
  if (!a || !b || a.ok || b.ok || a.signature !== b.signature) return null;
  return {
    kind,
    signature: b.signature,
    text: `${kind} failed twice in a row with the same error: "${b.signature}". Stop retrying the same command. Read the output, fix the root cause, or hand the fix to a Sonnet agent (code writing); never Opus.`,
  };
}

export function escalationLine(esc, now = Date.now()) {
  return `- ${new Date(now).toISOString()} ${esc.kind}: ${esc.text}`;
}
