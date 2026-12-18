// Continuation file: what is unfinished, who owns it, and the next concrete step for each item.
// Written so a fresh session can pick up the night's work without re-reading the whole history.
import * as Q from "./queue.mjs";
import * as A from "./agents.mjs";

export function buildResume({ queue, agents, now = Date.now(), staleMs = A.DEFAULT_STALE_MS }) {
  const open = queue.tasks.filter((t) => t.status === "queued" || t.status === "running");
  const names = Object.keys(agents.agents);
  const lines = [`# Resume`, "", `Written ${new Date(now).toISOString()}.`, "", "## Unfinished queue items"];
  if (!open.length) lines.push("- none");
  for (const t of open) {
    const owner = t.owner ? ` (owner ${t.owner})` : "";
    const note = t.note ? ` Note: ${t.note}` : "";
    lines.push(`- #${t.id} [${t.status}] ${t.title.replace(/\.$/, "")}${owner}.${note}`);
  }
  lines.push("", "## Next steps");
  if (!open.length) lines.push("- Nothing to resume. Add the next task with `queue add`.");
  for (const t of open) {
    if (t.status === "queued") {
      lines.push(`- #${t.id}: claim it with \`npm run overnight -- queue next <agent>\`.`);
    } else if (A.isStalled(agents, t.owner, now, staleMs)) {
      lines.push(`- #${t.id}: owner ${t.owner ?? "(none)"} has stopped heartbeating. Requeue it or mark it failed with a reason.`);
    } else {
      lines.push(`- #${t.id}: ${t.owner ?? "an agent"} is still working. Check its next heartbeat.`);
    }
  }
  lines.push("", "## Agents");
  if (!names.length) lines.push("- none have beaten yet");
  for (const n of names) {
    const a = agents.agents[n];
    const mins = Math.round((now - a.lastBeat) / 60000);
    lines.push(`- ${n}: ${a.task ?? "idle"} (last heartbeat ${mins} min ago)`);
  }
  return `${lines.join("\n")}\n`;
}

export function countOpen(queue) {
  const c = Q.countByStatus(queue);
  return c.queued + c.running;
}
