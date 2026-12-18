// One-screen dashboard: queue, agents, orchestrator, CI and recent alerts. Pure rendering over loaded state.
import * as Q from "./queue.mjs";
import * as A from "./agents.mjs";
import * as M from "./metrics.mjs";

export function renderDashboard({ queue, agents, orchestrator, metrics, ci = null, alertLines = [], now = Date.now() }) {
  const counts = Q.countByStatus(queue);
  const orch = A.orchestratorStatus(orchestrator, now, A.DEFAULT_STALE_MS, A.pidAlive);
  const stalled = A.stalledAgents(agents, now);
  const running = queue.tasks.filter((t) => t.status === "running");
  const names = Object.keys(agents.agents);
  const rows = [];
  rows.push("OVERNIGHT COMMAND CENTER");
  rows.push("");
  rows.push(`Orchestrator  ${orch.alive ? "alive" : "DOWN"}  (${orch.reason})`);
  rows.push(`Queue         ${counts.queued} queued · ${counts.running} running · ${counts.done} done · ${counts.failed} failed`);
  for (const t of running.slice(0, 5)) rows.push(`  #${t.id} ${t.title}  [${t.owner ?? "no owner"}]`);
  rows.push(`Agents        ${names.length} seen · ${stalled.length ? `${stalled.length} stalled: ${stalled.join(", ")}` : "none stalled"}`);
  for (const n of names.slice(0, 5)) {
    const mins = Math.round((now - agents.agents[n].lastBeat) / 60000);
    rows.push(`  ${n}  ${mins} min ago  ${agents.agents[n].task ?? "idle"}`);
  }
  if (ci) {
    const head = ci.failing.length ? `${ci.failing.length} of ${ci.total} failed` : `all ${ci.total} passed`;
    rows.push(`CI            ${head}${ci.fetchedAt ? `  (saved ${new Date(ci.fetchedAt).toISOString()})` : ""}`);
  } else {
    rows.push("CI            no data yet (run: npm run overnight -- ci <file|->)");
  }
  const repeats = M.recurring(metrics, 3);
  rows.push(`Recurring     ${repeats.length ? repeats.map((r) => `${r.count}x ${r.signature}`).slice(0, 3).join(" | ") : "none"}`);
  rows.push("");
  rows.push(alertLines.length ? "Recent alerts:" : "Recent alerts: none");
  for (const line of alertLines.slice(-5)) rows.push(`  ${line}`);
  return rows.join("\n");
}
