import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handleMessage, callTool, runCli } from "../mcp.mjs";

const server = resolve(dirname(fileURLToPath(import.meta.url)), "..", "mcp.mjs");

// Drives the real stdio server with a batch of JSON-RPC lines and returns the parsed replies.
function talk(lines, env = {}) {
  const input = lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
  const res = spawnSync(process.execPath, [server], { input, encoding: "utf8", env: { ...process.env, ...env } });
  return res.stdout.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

test("initialize advertises the tools capability and a server name", () => {
  const r = handleMessage({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(r.id, 1);
  assert.ok(r.result.capabilities.tools);
  assert.equal(r.result.serverInfo.name, "overnight");
});

test("notifications get no reply", () => {
  assert.equal(handleMessage({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
});

test("tools/list exposes the command center tools with schemas", () => {
  const r = handleMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  const names = r.result.tools.map((t) => t.name);
  for (const n of ["overnight_status", "overnight_dash", "overnight_queue_add", "overnight_queue_next", "overnight_queue_done", "overnight_queue_fail", "overnight_check", "overnight_propose", "overnight_watch_once"]) {
    assert.ok(names.includes(n), `missing ${n}`);
  }
  const check = r.result.tools.find((t) => t.name === "overnight_check");
  assert.deepEqual(check.inputSchema.properties.kind.enum, ["typecheck", "test"]);
});

test("an unknown method returns a method-not-found error", () => {
  const r = handleMessage({ jsonrpc: "2.0", id: 3, method: "resources/list" });
  assert.equal(r.error.code, -32601);
});

test("bad arguments come back as a tool error, not a crash", () => {
  const r = callTool("overnight_queue_add", { title: "   " }, { runner: () => { throw new Error("should not run"); } });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /"title" must be a non-empty string/);
});

test("queue_fail requires a positive integer id", () => {
  const r = callTool("overnight_queue_fail", { id: 0, note: "x" }, { runner: () => { throw new Error("should not run"); } });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /positive integer/);
});

test("a tool call builds the right CLI argv without a shell", () => {
  const seen = [];
  const runner = (cmd, args) => {
    seen.push({ cmd, args });
    return { status: 0, stdout: "Added #1", stderr: "" };
  };
  const r = callTool("overnight_queue_add", { title: "fix; rm -rf /" }, { runner });
  assert.equal(r.isError, false);
  assert.equal(seen[0].args.at(-3), "queue");
  assert.equal(seen[0].args.at(-1), "fix; rm -rf /");
});

test("check passes files only for the test kind", () => {
  const seen = [];
  const runner = (c, args) => {
    seen.push(args);
    return { status: 0, stdout: "PASS", stderr: "" };
  };
  callTool("overnight_check", { kind: "typecheck", files: ["x.ts"] }, { runner });
  callTool("overnight_check", { kind: "test", files: ["a.test.mjs"] }, { runner });
  assert.deepEqual(seen[0].slice(-2), ["check", "typecheck"]);
  assert.deepEqual(seen[1].slice(-3), ["check", "test", "a.test.mjs"]);
});

test("a failing CLI exit code is reported as isError with its output", () => {
  const { code, text } = runCli(["nope"], { runner: () => ({ status: 1, stdout: "", stderr: "Unknown command" }) });
  assert.equal(code, 1);
  assert.match(text, /Unknown command/);
});

test("end to end over stdio: initialize, list, and a queue round trip in an isolated state dir", () => {
  const dir = mkdtempSync(join(tmpdir(), "ov-mcp-"));
  const replies = talk(
    [
      { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "tools/list" },
      { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "overnight_queue_add", arguments: { title: "ship the wrapper" } } },
      { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "overnight_queue_next", arguments: { agent: "mcp-test" } } },
      { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "overnight_queue_done", arguments: { id: 1, note: "verified" } } },
      { jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "overnight_queue_list", arguments: { status: "done" } } },
    ],
    { OVERNIGHT_DIR: dir },
  );
  assert.equal(replies.length, 6, "one reply per request, none for the notification");
  assert.equal(replies[0].result.protocolVersion, "2024-11-05");
  assert.equal(replies[1].result.tools.length, 11);
  assert.match(replies[2].result.content[0].text, /Added #1/);
  assert.match(replies[3].result.content[0].text, /Claimed #1 running/);
  assert.equal(replies[3].result.isError, false);
  assert.match(replies[4].result.content[0].text, /Updated #1 done.*verified/);
  assert.match(replies[5].result.content[0].text, /#1 done.*verified/);
});
