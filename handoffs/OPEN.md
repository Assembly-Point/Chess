# Open follow-ups

One line each: `YYYY-MM-DD <agent>: what is left, and the exact command or decision that finishes it.`
Delete a line when it is done. Ideas outside a task's scope go here too, with their evidence.

- Chess: smoke test exists (scripts/smoke-pages.cjs, 5 pages x phone+desktop). Still missing: light+dark modes, and the flows (play a move, open settings). Command: node scripts/smoke-pages.cjs (after vite preview --port 5555)
- 2026-12-11 claude: wire `error:` into remaining catch blocks that swallow failures (chess/analysis.ts, scene/dmx.ts) so they notify with Copy for AI. narrator/voice.ts done 2026-12-18. dmx.ts `catch { /* offline */ }` is intentional: decide whether DMX offline should show a notice.
