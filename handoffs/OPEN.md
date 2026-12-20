# Open follow-ups

One line each: `YYYY-MM-DD <agent>: what is left, and the exact command or decision that finishes it.`
Delete a line when it is done. Ideas outside a task's scope go here too, with their evidence.

- Chess: add Playwright smoke test across pages (phone+desktop, light+dark); fail on console errors. Command: npx playwright test
- 2026-12-11 claude: wire `error:` into remaining catch blocks that swallow failures (narrator/voice.ts, chess/analysis.ts, scene/dmx.ts) so they notify with Copy for AI. Grep: catch \{ *\}
- 2026-12-18 claude: overnight command center: wire an orchestrator to call `npm run overnight -- orchestrator beat <pid>` each loop and `queue next`/`agent beat` so stall detection has data (tools/overnight/).
- Chess: smoke test exists (scripts/smoke-pages.cjs, 5 pages x phone+desktop). Still missing: light+dark modes, and the flows (play a move, open settings). Command: node scripts/smoke-pages.cjs (after vite preview --port 5555)
- 2026-12-11 claude: wire `error:` into remaining catch blocks that swallow failures (chess/analysis.ts, scene/dmx.ts) so they notify with Copy for AI. narrator/voice.ts done 2026-12-18. dmx.ts `catch { /* offline */ }` is intentional: decide whether DMX offline should show a notice.

- 2026-12-18 overnight review of main (product changes since 1f69433): (a) src/chess/analysis.ts adds a per-call Stockfish HEAD fetch, duplicating engine.ts:98 and setup/system.ts:106; cache one check. (b) src/ui/errorSurface.ts reportError drops errors while any .notice is on screen; queue them instead. (c) src/chess/stockfishFiles.ts reports network errors as not installed. (d) src/brandDownload.ts captures the label on every click, so a fast second failure sticks on "Download failed".
- 2026-12-18 08:30 claude: review of f75b113: brandDownload.ts captures its label before brandPage.ts translates it, so the French "PNG sur nuit" button restores to English after a failed download (src/brandDownload.ts, src/brandPage.ts). Stockfish check .then() can clear a newer in-flight answer (src/chess/stockfishFiles.ts, low).
- 2026-12-18 08:50 claude: perf size --build measured dist: 7.5 MB gzipped, with viewCnn.weights bundled twice (app and netWorker), about 2.35 MB gzipped each. Fix: serve weights once as a static asset (src/vision/viewModel.ts, netWorker).
- 2026-12-18 claude: DONE c3eaa04: wrangler 4.176 (no v5 on npm), audit 0 vulnerabilities, dry-run deploy green. Deploy the Worker once to confirm live.
- 2026-12-18 claude: OPEN: translate the whole game screen to French with an EN switch (game tab, camera card, setup, menus). Not started: only 4 source files switch language today. Needs its own thread and a native French review.
- 2026-12-18 claude: analysis perf MEASURED (headless Chromium, real stockfish-19-lite, movetime 300 ms, 4 runs each): fresh worker per call 401-586 ms; reused worker 301-413 ms. Overhead is about 100 ms per analysis plus a one-time ~250 ms WASM start. Not shipped: a shared worker needs abort and stale-message handling, and 100 ms is not worth that risk tonight. Decide with Alex if the morning review wants it. Bench script: /tmp/engine-bench.cjs (not committed).
- 2026-12-18 claude: wrong-code join error ("That code is not right") not verified: the phone page makes no HTTP poll in preview. It connects by WebSocket relay, so the stub must be a socket, not a route. Not done tonight.
- 2026-12-18 claude: narrator notice screenshot still needs a live voice failure (provider error on a real ElevenLabs or VoiceStudio line).
- 2026-12-18 claude: DONE c3eaa04: Performance is hidden from the phone More menu unless `?developer=1` was opened once (pref `developer`).

- 2026-12-18 claude: the larger notification text (a93792f on claude/notification-text-size-oygwxy) was not carried over: it conflicts with main mobile CSS. Re-apply by hand if wanted.- 2026-12-19 claude: enforce a full script CSP in worker/index.ts SECURITY_HEADERS (script-src, connect-src for Google Analytics, MediaPipe, Stockfish, Tesseract hosts). Needs a browser smoke run first: node scripts/smoke-pages.cjs with the candidate header.
