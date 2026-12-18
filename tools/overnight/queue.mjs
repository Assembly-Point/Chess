// Persistent execution queue. Pure functions over a { tasks: [] } object; the CLI loads and saves it.
export const STATUSES = ["queued", "running", "done", "failed"];

export function emptyQueue() {
  return { nextId: 1, tasks: [] };
}

export function addTask(queue, title, now = Date.now()) {
  const text = String(title ?? "").trim();
  if (!text) throw new Error("A task needs a title.");
  const task = { id: queue.nextId, title: text, status: "queued", owner: null, attempts: 0, note: "", createdAt: now, updatedAt: now };
  queue.nextId += 1;
  queue.tasks.push(task);
  return task;
}

// Hands the oldest queued task to an agent and marks it running.
export function claimNext(queue, agent, now = Date.now()) {
  const task = queue.tasks.find((t) => t.status === "queued");
  if (!task) return null;
  Object.assign(task, { status: "running", owner: agent, attempts: task.attempts + 1, updatedAt: now });
  return task;
}

export function setStatus(queue, id, status, note = "", now = Date.now()) {
  if (!STATUSES.includes(status)) throw new Error(`Unknown status "${status}".`);
  const task = queue.tasks.find((t) => t.id === Number(id));
  if (!task) throw new Error(`No task with id ${id}.`);
  Object.assign(task, { status, note: note || task.note, updatedAt: now });
  if (status === "queued") task.owner = null;
  return task;
}

// Tasks that are running but whose owner has not sent a heartbeat recently.
export function orphanedTasks(queue, isStalled) {
  return queue.tasks.filter((t) => t.status === "running" && (!t.owner || isStalled(t.owner)));
}

export function countByStatus(queue) {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const t of queue.tasks) counts[t.status] += 1;
  return counts;
}
