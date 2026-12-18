// Watch mode: one scan of agents, queue and orchestrator that returns alerts, plus the loop that repeats it.
// Pure scanOnce() is what the tests exercise; the loop only calls it on an interval.
import * as Q from "./queue.mjs";
import * as A from "./agents.mjs";

export function scanOnce({ queue, agents, orchestrator }, { now = Date.now(), staleMs = A.DEFAULT_STALE_MS, orchestratorMaxMs = A.DEFAULT_STALE_MS, pidAlive = A.pidAlive } = {}) {
  const alerts = [];
  for (const name of A.stalledAgents(agents, now, staleMs)) {
    const age = Math.round((now - agents.agents[name].lastBeat) / 60000);
    alerts.push({ kind: "stalled-agent", subject: name, message: `${name} has had no heartbeat for ${age} min while working on ${agents.agents[name].task}` });
  }
  for (const task of Q.orphanedTasks(queue, (name) => A.isStalled(agents, name, now, staleMs))) {
    alerts.push({ kind: "orphaned-task", subject: `#${task.id}`, message: `#${task.id} "${task.title}" is running but its owner ${task.owner ?? "(none)"} is not heartbeating` });
  }
  const orch = A.orchestratorStatus(orchestrator, now, orchestratorMaxMs, pidAlive);
  if (!orch.alive) alerts.push({ kind: "orchestrator-down", subject: "orchestrator", message: `Orchestrator is not alive: ${orch.reason}` });
  return alerts;
}

// Runs scanOnce on an interval. `sleep` and `onAlerts` are injectable so the loop can be stopped cleanly.
export async function watchLoop({ load, save, intervalMs, iterations = Infinity, onAlerts = () => {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), scanOptions = {} }) {
  let previous = new Set();
  for (let i = 0; i < iterations; i++) {
    const alerts = scanOnce(load(), scanOptions);
    const keys = new Set(alerts.map((a) => `${a.kind}:${a.subject}`));
    // Only report alerts that are new since the last scan, so the log does not repeat every interval.
    const fresh = alerts.filter((a) => !previous.has(`${a.kind}:${a.subject}`));
    if (fresh.length) {
      save(fresh);
      onAlerts(fresh);
    }
    previous = keys;
    if (i < iterations - 1) await sleep(intervalMs);
  }
}
