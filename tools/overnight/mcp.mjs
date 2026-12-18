#!/usr/bin/env node
// MCP server (stdio, JSON-RPC 2.0) that exposes the overnight CLI as tools for agents.
// Each tool call runs the CLI as a child process with an argument array (no shell), so the tools
// behave exactly like the CLI and share its .overnight/ state. No SDK dependency.
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const CLI = join(here, "cli.mjs");
const PROTOCOL_VERSION = "2024-11-05";

const str = (description) => ({ type: "string", description });
const TOOLS = [
  { name: "overnight_status", description: "Queue counts, stalled agents, orchestrator liveness and recurring failures.", inputSchema: { type: "object", properties: {} }, argv: () => ["status"] },
  { name: "overnight_dash", description: "One-screen dashboard: queue, agents, orchestrator, CI and recent alerts.", inputSchema: { type: "object", properties: {} }, argv: () => ["dash"] },
  {
    name: "overnight_queue_add",
    description: "Add a task to the persistent execution queue.",
    inputSchema: { type: "object", properties: { title: str("Task title") }, required: ["title"] },
    argv: ({ title }) => requireText({ title }, "title") && ["queue", "add", title],
  },
  {
    name: "overnight_queue_list",
    description: "List queued tasks, optionally filtered by status.",
    inputSchema: { type: "object", properties: { status: { type: "string", enum: ["queued", "running", "done", "failed"] } } },
    argv: ({ status }) => (status ? ["queue", "list", status] : ["queue", "list"]),
  },
  {
    name: "overnight_queue_next",
    description: "Claim the oldest queued task for an agent.",
    inputSchema: { type: "object", properties: { agent: str("Agent name") }, required: ["agent"] },
    argv: ({ agent }) => requireText({ agent }, "agent") && ["queue", "next", agent],
  },
  {
    name: "overnight_queue_done",
    description: "Mark a queued or running task as done.",
    inputSchema: { type: "object", properties: { id: { type: "integer" }, note: str("Optional note") }, required: ["id"] },
    argv: ({ id, note }) => ["queue", "done", String(requireId(id)), ...(note ? [note] : [])],
  },
  {
    name: "overnight_queue_fail",
    description: "Mark a task as failed and keep the reason.",
    inputSchema: { type: "object", properties: { id: { type: "integer" }, note: str("Why it failed") }, required: ["id", "note"] },
    argv: ({ id, note }) => requireText({ note }, "note") && ["queue", "fail", String(requireId(id)), note],
  },
  {
    name: "overnight_agent_beat",
    description: "Send a heartbeat for an agent, optionally naming the task it works on.",
    inputSchema: { type: "object", properties: { name: str("Agent name"), task: str("Current task") }, required: ["name"] },
    argv: ({ name, task }) => requireText({ name }, "name") && ["agent", "beat", name, ...(task ? [task] : [])],
  },
  {
    name: "overnight_check",
    description: "Run the typecheck, or the tests for given files, record timing and failure signatures. Returns PASS or FAIL with the output tail.",
    inputSchema: {
      type: "object",
      properties: { kind: { type: "string", enum: ["typecheck", "test"] }, files: { type: "array", items: { type: "string" }, description: "Test files, for kind test" } },
      required: ["kind"],
    },
    argv: ({ kind, files }) => ["check", kind, ...(kind === "test" && Array.isArray(files) ? files.map(String) : [])],
  },
  { name: "overnight_propose", description: "Ranked improvement proposals from recurring failures and slow checks.", inputSchema: { type: "object", properties: {} }, argv: () => ["propose"] },
  { name: "overnight_watch_once", description: "One scan for stalled agents, orphaned tasks and a dead orchestrator. isError is true when there are alerts.", inputSchema: { type: "object", properties: {} }, argv: () => ["watch", "--once"] },
];

function requireText(values, label) {
  for (const [k, v] of Object.entries(values)) {
    if (typeof v !== "string" || !v.trim()) throw new Error(`"${k}" must be a non-empty string.`);
  }
  return true;
}

function requireId(id) {
  if (!Number.isInteger(id) || id < 1) throw new Error('"id" must be a positive integer.');
  return id;
}

// Runs the CLI with an argv array. `runner` is injectable so the protocol can be tested without spawning.
export function runCli(argv, { env = process.env, runner = spawnSync } = {}) {
  const res = runner(process.execPath, [CLI, ...argv], { encoding: "utf8", env, timeout: 15 * 60 * 1000, maxBuffer: 16 * 1024 * 1024 });
  const text = `${res.stdout ?? ""}${res.stderr ?? ""}`.trim();
  return { code: res.status ?? 1, text: text || "(no output)" };
}

export function callTool(name, args = {}, options = {}) {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw Object.assign(new Error(`Unknown tool ${name}.`), { code: -32602 });
  let argv;
  try {
    argv = tool.argv(args ?? {});
  } catch (err) {
    return { content: [{ type: "text", text: err.message }], isError: true };
  }
  const { code, text } = runCli(argv, options);
  // watch and check report problems through their exit code; treat non-zero as an error result.
  return { content: [{ type: "text", text }], isError: code !== 0 };
}

// Handles one JSON-RPC message. Returns the response object, or null for notifications.
export function handleMessage(msg, options = {}) {
  if (!msg || typeof msg !== "object") return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request." } };
  const isNotification = msg.id === undefined;
  if (isNotification) return null;
  const reply = (result) => ({ jsonrpc: "2.0", id: msg.id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id: msg.id, error: { code, message } });
  switch (msg.method) {
    case "initialize":
      return reply({ protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: { name: "overnight", version: "0.1.0" } });
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": {
      try {
        return reply(callTool(msg.params?.name, msg.params?.arguments ?? {}, options));
      } catch (err) {
        return fail(err.code ?? -32603, err.message);
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export function serve(input = process.stdin, output = process.stdout, options = {}) {
  const rl = createInterface({ input });
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      output.write(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error." } })}\n`);
      return;
    }
    const res = handleMessage(msg, options);
    if (res) output.write(`${JSON.stringify(res)}\n`);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  serve();
}
