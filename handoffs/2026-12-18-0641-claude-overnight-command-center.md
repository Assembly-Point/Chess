# Overnight command center CLI

- **Agent:** claude (Haiku 5.5)
- **Asked at:** 2026-12-18 06:41 (UTC; local time not given)
- **Finished at:** 2026-12-18 (see commit)

## Asked
Alex asked for a personal command center CLI for overnight runs: task queue, agent heartbeats and stall detection, orchestrator liveness, build and typecheck runs, diagnostics, persistent memory, self-tests, performance timings, and recurring-inefficiency tracking. Reading taken: a small Node CLI in `tools/overnight/` with state in `.overnight/`, no new dependencies.

## Plan
- [x] Read AGENTS.md, handoffs MEMORY/OPEN, repo state
- [x] Queue, agents, metrics, checks, store modules
- [x] CLI with subcommands (see header of `tools/overnight/cli.mjs`)
- [x] Self-tests (`node --test`, 20 passing) through `npm run overnight -- selftest`
- [x] Typecheck run through the CLI (PASS)
- [ ] Commit, push to `claude/project-thread-p4rut1`, open PR to `main`

## Decisions
- Node built-ins only, no dependencies. Tests use `node:test`, so vitest's include list (`src/`, `worker/`) is untouched.
- `.overnight/` is gitignored; `OVERNIGHT_DIR` overrides it for tests.
- The orchestrator passes its own pid to `orchestrator beat`. The CLI exits immediately, so its own pid would always look dead (caught by a test).
- Pushed to the branch named by the session, not directly to `main`, because the session instructions name that branch.

## Files touched
- `tools/overnight/*.mjs`, `tools/overnight/test/*.test.mjs`
- `package.json` (script `overnight`), `.gitignore` (`.overnight/`)
- `handoffs/2026-12-18-0641-claude-overnight-command-center.md`

## Changelog line
none: not user-visible (developer tooling).

## Retro
- **Duration:** in progress.
- **Verified how:** tests (`node tools/overnight/cli.mjs selftest`, 20 pass), `check typecheck` via CLI (PASS).
- **Wasted time on:** nothing yet.
- **Faster next time:** nothing yet.
- **Perfect?** no. Not yet run against a real overnight orchestrator; the CI/build check runs `tsc` only, not the vitest suite (run `check test <files>` for touched tests).
- **Follow-up:** see `handoffs/OPEN.md`.
