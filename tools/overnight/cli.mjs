#!/usr/bin/env node
// Overnight command center. Run from the repo root with `npm run overnight -- <command>`.
//
//   status                        queue counts, stalled agents, orchestrator liveness, recurring failures
//   dash                          one-screen dashboard: queue, agents, orchestrator, CI, recent alerts
//   queue add <title>             add a task
//   queue list [status]           list tasks (optionally only queued|running|done|failed)
//   queue next <agent>            claim the oldest queued task for an agent
//   queue done <id> [note]        mark a task done
//   queue fail <id> <note>        mark a task failed (the note is kept)
//   queue orphans                 running tasks whose agent stopped heartbeating
//   agent beat <name> [task]      heartbeat for an agent
//   agent finish <name>           the agent has no task left
//   agent list                    agents and their last heartbeat
//   agent stalled [--stale-min N] agents with a task and no heartbeat for N minutes (default 15)
//   orchestrator beat [pid]       the orchestrator reports it is alive (pass its own pid)
//   orchestrator check [--max-min N] exit 1 when the orchestrator has not beaten recently
//   check typecheck|test [files]  run a check, record timing, record failure signatures
//   ci <file.json | ->            summarise gh api workflow runs (exit 1 if any failed)
//   watch [--once] [--interval-s N] [--stale-min N]  alert on stalled agents, orphaned tasks, dead orchestrator
//   propose                       proposals from recurring failures and slow checks (saved to .overnight/proposals.md)
//   resume                        continuation file: unfinished items, owners, next steps (.overnight/RESUME.md)
//   run start | end | status      open and close the window the morning report covers
//   report                        morning summary: commits, queue, failures, alerts, proposals (.overnight/morning-report.md)
//   final-report                  latest bundle, load and check numbers vs the first recorded ones (.overnight/final-report.md)
//   (check escalates to .overnight/escalations.md when the same check fails twice with the same error)
//   (every command first rotates .overnight/*.log files over 1 MB, keeping three)
//   diag                          environment diagnostics
//   selftest                      run the command center's own tests
//   perf                          timing summary per command and check
//   perf size [--build]           bundle sizes of dist/ vs the first recorded build (.overnight/perf.json)
//   perf load <url>               page load timing in a headless browser (needs Playwright)
//   inefficiency                  failure signatures that recur (candidates for a fix)
//   memory set <key> <value>      persistent note for later sessions
//   memory get <key> | list | forget <key>
//
// State lives in .overnight/ (gitignored). Set OVERNIGHT_DIR to point elsewhere, e.g. in tests.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { renderDashboard } from "./dash.mjs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stateDir, readJson, writeJsonAtomic } from "./store.mjs";
import * as Q from "./queue.mjs";
import * as A from "./agents.mjs";
import * as M from "./metrics.mjs";
import { runCheck, diagnose, vitestArgs } from "./checks.mjs";
import { summarizeRuns, formatCi } from "./ci.mjs";
import { scanOnce, watchLoop } from "./watch.mjs";
import { proposeFrom, formatProposals } from "./proposals.mjs";
import { buildResume } from "./resume.mjs";
import { recordCheckResult, escalationFor, escalationLine } from "./escalation.mjs";
import { rotateLogs } from "./rotate.mjs";
import { buildReport } from "./report.mjs";
import { finalReport } from "./final-report.mjs";
import { startRun, endRun, reportWindow } from "./run.mjs";
import { collectSizes, totals, appendHistory, formatSize } from "./perf-measure.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(process.env.OVERNIGHT_ROOT || join(here, "..", ".."));
const dir = stateDir(root);
const file = (name) => join(dir, name);

const load = (name, fallback) => readJson(file(name), fallback);
const save = (name, data) => writeJsonAtomic(file(name), data);

function flag(args, name, fallback) {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  const value = Number(args[i + 1]);
  args.splice(i, 2);
  return Number.isFinite(value) ? value : fallback;
}

function out(value) {
  console.log(typeof value === "string" ? value : JSON.stringify(value, null, 2));
}

function fmtTask(t) {
  const owner = t.owner ? ` [${t.owner}]` : "";
  return `#${t.id} ${t.status.padEnd(7)} ${t.title}${owner}${t.note ? `  (${t.note})` : ""}`;
}

function cmdQueue([sub, ...rest]) {
  const queue = load("queue.json", Q.emptyQueue());
  const now = Date.now();
  switch (sub) {
    case "add": {
      const task = Q.addTask(queue, rest.join(" "), now);
      save("queue.json", queue);
      return `Added ${fmtTask(task)}`;
    }
    case "list": {
      const tasks = rest[0] ? queue.tasks.filter((t) => t.status === rest[0]) : queue.tasks;
      return tasks.length ? tasks.map(fmtTask).join("\n") : "No tasks.";
    }
    case "next": {
      const agent = rest[0] || "unnamed";
      const task = Q.claimNext(queue, agent, now);
      if (!task) return "Nothing queued.";
      save("queue.json", queue);
      const agents = load("agents.json", A.emptyAgents());
      A.beat(agents, agent, { task: `#${task.id} ${task.title}`, now });
      save("agents.json", agents);
      return `Claimed ${fmtTask(task)}`;
    }
    case "done":
    case "fail": {
      const [id, ...note] = rest;
      const task = Q.setStatus(queue, id, sub === "done" ? "done" : "failed", note.join(" "), now);
      save("queue.json", queue);
      return `Updated ${fmtTask(task)}`;
    }
    case "orphans": {
      const agents = load("agents.json", A.emptyAgents());
      const orphans = Q.orphanedTasks(queue, (name) => A.isStalled(agents, name, now));
      return orphans.length ? orphans.map(fmtTask).join("\n") : "No orphaned tasks.";
    }
    default:
      throw new Error("Usage: queue add|list|next|done|fail|orphans");
  }
}

function cmdAgent([sub, ...rest]) {
  const agents = load("agents.json", A.emptyAgents());
  const now = Date.now();
  switch (sub) {
    case "beat": {
      const [name, ...task] = rest;
      A.beat(agents, name, { task: task.length ? task.join(" ") : null, now });
      save("agents.json", agents);
      return `Heartbeat from ${name}.`;
    }
    case "finish":
      A.finish(agents, rest[0], now);
      save("agents.json", agents);
      return `${rest[0]} finished.`;
    case "list": {
      const names = Object.keys(agents.agents);
      if (!names.length) return "No agents have beaten yet.";
      return names
        .map((n) => {
          const a = agents.agents[n];
          const mins = Math.round((now - a.lastBeat) / 60000);
          return `${n.padEnd(16)} ${mins} min ago  ${a.task ?? "idle"}`;
        })
        .join("\n");
    }
    case "stalled": {
      const staleMs = flag(rest, "--stale-min", 15) * 60 * 1000;
      const stalled = A.stalledAgents(agents, now, staleMs);
      return stalled.length ? `Stalled: ${stalled.join(", ")}` : "No stalled agents.";
    }
    default:
      throw new Error("Usage: agent beat|finish|list|stalled");
  }
}

function cmdOrchestrator([sub, ...rest]) {
  const record = load("orchestrator.json", {});
  if (sub === "beat") {
    // The CLI exits at once, so the orchestrator passes its own pid; without one, only the beat age is checked.
    const pid = rest[0] ? Number(rest[0]) : null;
    if (rest[0] && !Number.isInteger(pid)) throw new Error("Usage: orchestrator beat [pid]");
    save("orchestrator.json", { lastBeat: Date.now(), pid });
    return `Orchestrator beat recorded${pid ? ` (pid ${pid})` : ""}.`;
  }
  if (sub === "check") {
    const maxMs = flag(rest, "--max-min", 10) * 60 * 1000;
    const status = A.orchestratorStatus(record, Date.now(), maxMs, A.pidAlive);
    if (!status.alive) {
      process.exitCode = 1;
      return `Orchestrator NOT alive: ${status.reason}.`;
    }
    return `Orchestrator alive: ${status.reason}.`;
  }
  throw new Error("Usage: orchestrator beat|check");
}

function cmdCheck([kind, ...files]) {
  const plans = {
    typecheck: { name: "typecheck", command: "npx", args: ["tsc", "--noEmit"] },
    test: { name: "test", command: "npx", args: vitestArgs(files) },
  };
  const plan = plans[kind];
  if (!plan) throw new Error("Usage: check typecheck | check test [files...]");
  const result = runCheck({ ...plan, cwd: root });
  const metrics = load("metrics.json", M.emptyMetrics());
  M.recordTiming(metrics, `check:${kind}`, result.ms);
  if (!result.ok) M.recordSignature(metrics, result.signature);
  // Keeps each run's result so the final report can compare the first run with the latest.
  metrics.checkRuns = [...(metrics.checkRuns ?? []), { kind, ok: result.ok, ms: result.ms, summary: result.summary ?? (result.ok && kind === "typecheck" ? "typecheck clean" : null), at: result.at }].slice(-40);
  const history = recordCheckResult(metrics.checkHistory ?? {}, kind, { ok: result.ok, signature: result.signature, at: result.at });
  metrics.checkHistory = history;
  save("metrics.json", metrics);
  let text = `${result.ok ? "PASS" : "FAIL"} ${result.name} in ${Math.round(result.ms / 1000)}s\n${result.ok ? "" : result.tail}`;
  const esc = escalationFor(history, kind);
  if (esc) {
    appendFileSync(file("escalations.md"), `${escalationLine(esc)}\n`);
    text += `\n\nESCALATION: ${esc.text}`;
  }
  return text;
}

// Continuation file for the next session: unfinished queue items, owners and next steps.
// Morning summary. The window starts at .overnight/run.json (written by `run start`) or 12 hours ago.
// Written as morning-report.md: OVERNIGHT_REPORT.md in this folder belongs to the overnight product loop.
function cmdReport() {
  const win = reportWindow(load("run.json", null));
  const git = spawnSync("git", ["log", `--since=@${Math.floor(win.startedAt / 1000)}`, `--until=@${Math.floor(win.endedAt / 1000)}`, "--format=%h %s", "--no-merges"], { cwd: root, encoding: "utf8" });
  const commits = git.status === 0 ? git.stdout.split("\n").filter(Boolean) : [];
  const text = buildReport({
    startedAt: win.startedAt,
    endedAt: win.endedAt,
    open: win.open,
    commits,
    queue: load("queue.json", Q.emptyQueue()),
    metrics: load("metrics.json", M.emptyMetrics()),
    ci: existsSync(file("ci.json")) ? load("ci.json", null) : null,
    alertLines: existsSync(file("alerts.log")) ? readFileSync(file("alerts.log"), "utf8").split("\n").filter(Boolean) : [],
    proposals: proposeFrom(load("metrics.json", M.emptyMetrics()), { queue: load("queue.json", Q.emptyQueue()) }),
  });
  writeFileSync(file("morning-report.md"), text);
  return `${text}(saved to .overnight/morning-report.md)`;
}

function cmdRun([sub]) {
  const head = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).stdout.trim();
  const prev = load("run.json", null);
  if (sub === "start") {
    save("run.json", startRun(prev, { head }));
    return "Run started. The morning report covers commits from now until `run end`.";
  }
  if (sub === "end") {
    save("run.json", endRun(prev, { head }));
    return "Run ended. The morning report now covers the whole window.";
  }
  if (sub === "status") {
    if (!prev?.startedAt) return "No run recorded.";
    return prev.endedAt ? `Last run: ${new Date(prev.startedAt).toISOString()} to ${new Date(prev.endedAt).toISOString()}.` : `Run open since ${new Date(prev.startedAt).toISOString()}.`;
  }
  throw new Error("Usage: run start | run end | run status");
}

// Compares the latest bundle, load and check numbers with the first recorded ones (.overnight/final-report.md).
function cmdFinalReport() {
  const text = finalReport({ perf: load("perf.json", { size: [], loads: [] }), checkRuns: load("metrics.json", M.emptyMetrics()).checkRuns ?? [] });
  writeFileSync(file("final-report.md"), text);
  return `${text}(saved to .overnight/final-report.md)`;
}

function cmdResume() {
  const text = buildResume({ queue: load("queue.json", Q.emptyQueue()), agents: load("agents.json", A.emptyAgents()) });
  writeFileSync(file("RESUME.md"), text);
  return `${text}(saved to .overnight/RESUME.md)`;
}

function cmdDiag() {
  const rows = diagnose(root);
  process.exitCode = rows.every((r) => r.ok) ? 0 : 1;
  return rows.map((r) => `${r.ok ? "ok  " : "FAIL"} ${r.check}  (${r.detail})`).join("\n");
}

function cmdSelftest() {
  // One of the tests calls selftest itself; the guard stops that from starting another full run.
  if (process.env.OVERNIGHT_IN_SELFTEST) return "selftest is already running; not starting a nested run.";
  const testDir = join(here, "test");
  const files = readdirSync(testDir).filter((f) => f.endsWith(".test.mjs")).map((f) => join(testDir, f));
  const res = spawnSync(process.execPath, ["--test", ...files], { cwd: root, encoding: "utf8", env: { ...process.env, OVERNIGHT_IN_SELFTEST: "1" } });
  process.exitCode = res.status ?? 1;
  return `${res.stdout ?? ""}${res.stderr ?? ""}`.trim();
}

function cmdDash() {
  const alertLines = existsSync(file("alerts.log")) ? readFileSync(file("alerts.log"), "utf8").split("\n").filter(Boolean) : [];
  return renderDashboard({
    queue: load("queue.json", Q.emptyQueue()),
    agents: load("agents.json", A.emptyAgents()),
    orchestrator: load("orchestrator.json", {}),
    metrics: load("metrics.json", M.emptyMetrics()),
    ci: existsSync(file("ci.json")) ? load("ci.json", null) : null,
    alertLines,
  });
}

function cmdStatus() {
  const now = Date.now();
  const queue = load("queue.json", Q.emptyQueue());
  const agents = load("agents.json", A.emptyAgents());
  const metrics = load("metrics.json", M.emptyMetrics());
  const orch = A.orchestratorStatus(load("orchestrator.json", {}), now, A.DEFAULT_STALE_MS, A.pidAlive);
  const counts = Q.countByStatus(queue);
  const stalled = A.stalledAgents(agents, now);
  const lines = [
    `Queue: ${counts.queued} queued, ${counts.running} running, ${counts.done} done, ${counts.failed} failed`,
    `Orchestrator: ${orch.alive ? "alive" : "NOT alive"} (${orch.reason})`,
    `Stalled agents: ${stalled.length ? stalled.join(", ") : "none"}`,
    `Orphaned tasks: ${Q.orphanedTasks(queue, (n) => A.isStalled(agents, n, now)).length}`,
  ];
  const repeats = M.recurring(metrics, 3);
  lines.push(repeats.length ? `Recurring failures: ${repeats.map((r) => `${r.count}x ${r.signature}`).join(" | ")}` : "Recurring failures: none");
  return lines.join("\n");
}

// `ci` reads gh API runs JSON from a file or stdin: gh api repos/OWNER/REPO/actions/runs | npm run overnight -- ci -
function cmdCi([source]) {
  if (!source) throw new Error("Usage: ci <file.json | ->  (pipe in: gh api repos/OWNER/REPO/actions/runs)");
  const text = source === "-" ? readFileSync(0, "utf8") : readFileSync(source, "utf8");
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("CI input is not JSON. Check the gh api call and its auth.");
  }
  const summary = summarizeRuns(json);
  save("ci.json", { ...summary, total: summary.total, fetchedAt: Date.now() });
  const metrics = load("metrics.json", M.emptyMetrics());
  if (summary.failing.length) M.recordSignature(metrics, `ci:${summary.failing[0].name} ${summary.failing[0].conclusion}`);
  save("metrics.json", metrics);
  process.exitCode = summary.failing.length ? 1 : 0;
  return formatCi(summary);
}

function cmdPropose() {
  const text = formatProposals(proposeFrom(load("metrics.json", M.emptyMetrics()), { queue: load("queue.json", Q.emptyQueue()) }), Date.now());
  writeFileSync(file("proposals.md"), `${text}\n`);
  return `${text}\n(saved to .overnight/proposals.md)`;
}

// `watch --once` scans once and exits 1 on alerts (good for cron). Without --once it loops every --interval-s seconds.
async function cmdWatch(args) {
  const once = args.includes("--once");
  const rest = args.filter((a) => a !== "--once");
  const interval = flag(rest, "--interval-s", 60);
  const staleMs = flag(rest, "--stale-min", 15) * 60 * 1000;
  const load3 = () => ({
    queue: load("queue.json", Q.emptyQueue()),
    agents: load("agents.json", A.emptyAgents()),
    orchestrator: load("orchestrator.json", {}),
  });
  const log = (alerts) => {
    const stamp = new Date().toISOString();
    appendFileSync(file("alerts.log"), alerts.map((a) => `${stamp} ${a.kind} ${a.message}`).join("\n") + "\n");
    for (const a of alerts) console.log(`${stamp} ALERT ${a.message}`);
  };
  if (once) {
    const alerts = scanOnce(load3(), { staleMs });
    if (alerts.length) log(alerts);
    process.exitCode = alerts.length ? 1 : 0;
    return alerts.length ? `${alerts.length} alert(s).` : "Watch: nothing stalled.";
  }
  console.log(`Watching every ${interval} s. Ctrl+C to stop.`);
  await watchLoop({ load: load3, save: log, intervalMs: interval * 1000, onAlerts: () => {}, scanOptions: { staleMs } });
  return "";
}

// perf            command timings and check timings so far
// perf size [--build]  bundle sizes of dist/ (with --build, runs vite build first), compared with the first recorded build
// perf load <url>      page load timing in a headless browser (needs Playwright)
async function cmdPerf([sub, ...rest]) {
  if (!sub) {
    const rows = M.timingSummary(load("metrics.json", M.emptyMetrics()));
    if (!rows.length) return "No timings recorded yet.";
    return rows.map((r) => `${r.label.padEnd(20)} runs ${r.runs}  avg ${r.avgMs} ms  max ${r.maxMs} ms`).join("\n");
  }
  if (sub === "size") return cmdPerfSize(rest);
  if (sub === "load") return cmdPerfLoad(rest);
  throw new Error("Usage: perf | perf size [--build] | perf load <url>");
}

function cmdPerfSize(args) {
  if (args.includes("--build")) {
    const started = Date.now();
    const res = spawnSync("npx", ["vite", "build"], { cwd: root, encoding: "utf8", shell: process.platform === "win32", maxBuffer: 64 * 1024 * 1024 });
    if (res.status !== 0) throw new Error(`vite build failed:\n${`${res.stdout}${res.stderr}`.trim().split("\n").slice(-15).join("\n")}`);
    const metrics = load("metrics.json", M.emptyMetrics());
    M.recordTiming(metrics, "build:vite", Date.now() - started);
    save("metrics.json", metrics);
  }
  const distDir = join(root, "dist");
  if (!existsSync(distDir)) throw new Error("No dist/ folder. Run: perf size --build");
  const files = collectSizes(distDir);
  const entry = { at: new Date().toISOString(), totals: totals(files), files: files.slice(0, 40) };
  const perf = load("perf.json", { size: [], loads: [] });
  const baseline = perf.size[0];
  perf.size = appendHistory(perf.size, entry);
  save("perf.json", perf);
  return formatSize(entry, baseline);
}

async function cmdPerfLoad([url]) {
  if (!url || !/^https?:\/\//.test(url)) throw new Error("Usage: perf load <http(s) url>");
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    throw new Error("Playwright is not available in this checkout, so load time was not measured. Build and serve with `npm run preview`, then run this where Playwright is installed.");
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    const nav = await page.evaluate(() => {
      const n = performance.getEntriesByType("navigation")[0];
      return { domContentLoadedMs: Math.round(n.domContentLoadedEventEnd), loadMs: Math.round(n.loadEventEnd), transferKb: Math.round(n.transferSize / 1024) };
    });
    const entry = { at: new Date().toISOString(), url, ...nav };
    const perf = load("perf.json", { size: [], loads: [] });
    perf.loads = appendHistory(perf.loads, entry);
    save("perf.json", perf);
    return `Loaded ${url}: DOMContentLoaded ${nav.domContentLoadedMs} ms, load ${nav.loadMs} ms, ${nav.transferKb} KB transferred (measured ${entry.at}).`;
  } finally {
    await browser.close();
  }
}

function cmdInefficiency() {
  const rows = M.recurring(load("metrics.json", M.emptyMetrics()), 2);
  if (!rows.length) return "No recurring failures.";
  return rows.map((r) => `${r.count}x  ${r.signature}\n     first ${new Date(r.firstSeen).toISOString()}  last ${new Date(r.lastSeen).toISOString()}`).join("\n");
}

function cmdMemory([sub, ...rest]) {
  const metrics = load("metrics.json", M.emptyMetrics());
  switch (sub) {
    case "set":
      M.setNote(metrics, rest[0], rest.slice(1).join(" "));
      save("metrics.json", metrics);
      return `Saved note ${rest[0]}.`;
    case "get": {
      const note = metrics.memory[rest[0]];
      if (!note) throw new Error(`No memory note named ${rest[0]}.`);
      return note.value;
    }
    case "list": {
      const keys = Object.keys(metrics.memory);
      return keys.length ? keys.map((k) => `${k}: ${metrics.memory[k].value}`).join("\n") : "No notes.";
    }
    case "forget":
      M.forgetNote(metrics, rest[0]);
      save("metrics.json", metrics);
      return `Forgot ${rest[0]}.`;
    default:
      throw new Error("Usage: memory set|get|list|forget");
  }
}

const commands = {
  status: cmdStatus,
  dash: cmdDash,
  ci: cmdCi,
  propose: cmdPropose,
  resume: cmdResume,
  report: cmdReport,
  "final-report": cmdFinalReport,
  run: cmdRun,
  watch: cmdWatch,
  queue: cmdQueue,
  agent: cmdAgent,
  orchestrator: cmdOrchestrator,
  check: cmdCheck,
  diag: cmdDiag,
  selftest: cmdSelftest,
  perf: cmdPerf,
  inefficiency: cmdInefficiency,
  memory: cmdMemory,
};

export async function main(argv) {
  const [name, ...args] = argv;
  // Keeps .overnight/*.log from growing without bound during long runs.
  rotateLogs(dir);
  if (!name || name === "help" || name === "--help") {
    out(readUsage());
    return;
  }
  const run = commands[name];
  if (!run) throw new Error(`Unknown command "${name}". Run with "help" for the list.`);
  const started = Date.now();
  const text = await run(args);
  if (name !== "perf" && name !== "status") {
    const metrics = load("metrics.json", M.emptyMetrics());
    M.recordTiming(metrics, `cmd:${name}`, Date.now() - started);
    save("metrics.json", metrics);
  }
  out(text);
}

function readUsage() {
  return "overnight <command>: status | queue | agent | orchestrator | check | diag | selftest | perf | inefficiency | memory\nSee the header of tools/overnight/cli.mjs for every subcommand.";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    await main(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
