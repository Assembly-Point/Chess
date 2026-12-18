# Open follow-ups

One line each: `YYYY-MM-DD <agent>: what is left, and the exact command or decision that finishes it.`
Delete a line when it is done. Ideas outside a task's scope go here too, with their evidence.

- Chess: add Playwright smoke test across pages (phone+desktop, light+dark); fail on console errors. Command: npx playwright test
- 2026-12-11 claude: wire `error:` into remaining catch blocks that swallow failures (chess/analysis.ts, scene/dmx.ts) so they notify with Copy for AI. narrator/voice.ts done 2026-12-18. dmx.ts `catch { /* offline */ }` is intentional: decide whether DMX offline should show a notice.
