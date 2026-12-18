// A session window: `run start` opens it, `run end` closes it. The morning report covers exactly that window.
export function startRun(prev, { now = Date.now(), head = "" } = {}) {
  if (prev?.startedAt && !prev.endedAt) throw new Error(`A run is already open since ${new Date(prev.startedAt).toISOString()}. Run \`run end\` first.`);
  return { startedAt: now, head, endedAt: null, endHead: null };
}

export function endRun(prev, { now = Date.now(), head = "" } = {}) {
  if (!prev?.startedAt) throw new Error("No run is open. Run `run start` first.");
  if (prev.endedAt) throw new Error(`The run was already closed at ${new Date(prev.endedAt).toISOString()}.`);
  return { ...prev, endedAt: now, endHead: head };
}

// The window the report covers: the open or closed run, or the last 12 hours when no run was started.
export function reportWindow(run, now = Date.now()) {
  if (run?.startedAt) return { startedAt: run.startedAt, endedAt: run.endedAt ?? now, open: !run.endedAt };
  return { startedAt: now - 12 * 60 * 60 * 1000, endedAt: now, open: false };
}
