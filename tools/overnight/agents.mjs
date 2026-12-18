// Agent heartbeats, stall detection and orchestrator liveness.
// An agent is "stalled" when its last heartbeat is older than the threshold while it still reports work.
export const DEFAULT_STALE_MS = 15 * 60 * 1000;

export function emptyAgents() {
  return { agents: {} };
}

export function beat(agents, name, { task = null, now = Date.now() } = {}) {
  const key = String(name ?? "").trim();
  if (!key) throw new Error("An agent needs a name.");
  const prev = agents.agents[key] ?? {};
  agents.agents[key] = { lastBeat: now, task: task ?? prev.task ?? null, beats: (prev.beats ?? 0) + 1 };
  return agents.agents[key];
}

export function finish(agents, name, now = Date.now()) {
  const entry = agents.agents[name];
  if (!entry) throw new Error(`No agent named ${name}.`);
  entry.lastBeat = now;
  entry.task = null;
  return entry;
}

export function isStalled(agents, name, now = Date.now(), staleMs = DEFAULT_STALE_MS) {
  const entry = agents.agents[name];
  if (!entry) return true;
  return entry.task !== null && now - entry.lastBeat > staleMs;
}

export function stalledAgents(agents, now = Date.now(), staleMs = DEFAULT_STALE_MS) {
  return Object.keys(agents.agents).filter((name) => isStalled(agents, name, now, staleMs));
}

// The orchestrator writes a beat with its pid. It is alive when the beat is fresh.
export function orchestratorStatus(beatRecord, now = Date.now(), maxAgeMs = DEFAULT_STALE_MS, pidAlive = () => true) {
  if (!beatRecord || !beatRecord.lastBeat) return { alive: false, reason: "never beat" };
  const ageMs = now - beatRecord.lastBeat;
  if (ageMs > maxAgeMs) return { alive: false, reason: `last beat ${Math.round(ageMs / 60000)} min ago`, ageMs };
  if (beatRecord.pid && !pidAlive(beatRecord.pid)) return { alive: false, reason: `pid ${beatRecord.pid} is gone`, ageMs };
  return { alive: true, reason: "fresh beat", ageMs };
}

export function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
}
