# Open follow-ups

One line each: `YYYY-MM-DD <agent>: what is left, and the exact command or decision that finishes it.`
Delete a line when it is done. Ideas outside a task's scope go here too, with their evidence.

- Chess: add Playwright smoke test across pages (phone+desktop, light+dark); fail on console errors. Command: npx playwright test
- 2026-12-11 claude: wire `error:` into remaining catch blocks that swallow failures (narrator/voice.ts, chess/analysis.ts, scene/dmx.ts) so they notify with Copy for AI. Grep: catch \{ *\}
- 2026-12-18 claude: overnight command center: wire an orchestrator to call `npm run overnight -- orchestrator beat <pid>` each loop and `queue next`/`agent beat` so stall detection has data (tools/overnight/).
- Chess: smoke test exists (scripts/smoke-pages.cjs, 5 pages x phone+desktop). Still missing: light+dark modes, and the flows (play a move, open settings). Command: node scripts/smoke-pages.cjs (after vite preview --port 5555)
- 2026-12-11 claude: wire `error:` into remaining catch blocks that swallow failures (chess/analysis.ts, scene/dmx.ts) so they notify with Copy for AI. narrator/voice.ts done 2026-12-18. dmx.ts `catch { /* offline */ }` is intentional: decide whether DMX offline should show a notice.
