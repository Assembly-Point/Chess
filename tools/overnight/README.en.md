# Overnight command center

A personal tool for managing tasks, agents, checks and measurements during a night of work on the repository. It uses only Node.js (no dependencies).

Run it from the repository root: `npm run overnight -- <command>`.

State lives in `.overnight/` (gitignored). To use another folder, set `OVERNIGHT_DIR`.

## Commands

| Command | Purpose |
|---|---|
| `status` | Summary: queue, stalled agents, orchestrator, recurring failures |
| `dash` | One-screen dashboard: queue, agents, orchestrator, CI, alerts |
| `queue add <title>` / `list [status]` / `next <agent>` / `done <id> [note]` / `fail <id> <note>` / `orphans` | Persistent execution queue |
| `agent beat <name> [task]` / `finish <name>` / `list` / `stalled [--stale-min N]` | Heartbeats and stalled agents |
| `orchestrator beat [pid]` / `check [--max-min N]` | Orchestrator liveness (pass its own pid) |
| `check typecheck` / `check test [files]` | Run a check, time it, record failure signatures |
| `ci <file.json \| ->` | Summarise GitHub Actions runs (exit 1 when one failed) |
| `watch [--once]` | Alerts for stalled agents, orphaned tasks and a dead orchestrator |
| `propose` | Ranked proposals from recurring failures and slow checks |
| `resume` | Continuation file: unfinished tasks and next steps |
| `run start` / `run end` / `run status` | Open and close the window the report covers |
| `report` | Morning report: commits, queue, failures, alerts, proposals |
| `perf` / `perf size [--build]` / `perf load <url>` | Timings, bundle size, page load time |
| `diag` | Environment diagnostics |
| `selftest` | Runs the tool's own tests |
| `memory set\|get\|list\|forget` | Persistent notes for later sessions |

## MCP server

`mcp.mjs` exposes these commands as MCP tools (`overnight_status`, `overnight_queue_add`, `overnight_check`, and so on). The repository's `.mcp.json` registers it for Claude Code sessions in this repo.

## State files

- `queue.json`: the queue.
- `agents.json`, `orchestrator.json`: liveness.
- `metrics.json`: failure signatures, timings, check history, notes.
- `alerts.log`, `escalations.md`, `RESUME.md`, `morning-report.md`, `proposals.md`: readable outputs.
- `perf.json`, `ci.json`, `run.json`: measurements and the session window.

`.log` files over 1 MB are rotated automatically (three copies are kept).

## Tests

`npm run overnight -- selftest` runs the tests in `test/` with `node --test`. They make no network calls.
