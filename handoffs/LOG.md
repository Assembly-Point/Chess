# One-line changes

Fixes too small for a handoff file. One line each, newest at the bottom: `YYYY-MM-DD HH:MM <agent>: what (files)`.

- 2026-12-16 claude: login origin_mismatch fixed: https://alderoberge.com is now an authorized origin on the Assembly Point OAuth client (used by /chess and /cards). No code change.
- 2026-12-16 17:35 claude: /brand logotype section with SVG and PNG downloads (see handoffs/2026-12-16-1730-claude-brand-logotype.md)
- 2026-12-18 06:41 claude: overnight command center added (tools/overnight/, npm run overnight) (tools/overnight, package.json, .gitignore)
2026-12-18 claude: brand page download button restores its label after a failure. Files: src/brandDownload.ts
2026-12-18 claude: added scripts/smoke-pages.cjs (page load smoke test, phone + desktop). Files: scripts/smoke-pages.cjs, handoffs/OPEN.md
- 2026-12-18 06:50 claude: `overnight ci <file|->` summarises gh API workflow runs (tools/overnight/ci.mjs); live CI fetch blocked by the repo path proxy
- 2026-12-18 06:55 claude: overnight watch (alerts on stalled agents, orphaned tasks, dead orchestrator) and propose (improvement proposals from recurring failures and slow checks) (tools/overnight)
- 2026-12-18 07:05 claude: overnight dash (one-screen dashboard) and ci saves its summary; 37 self-tests (tools/overnight)
- 2026-12-18 07:30 claude: overnight MCP server (tools/overnight/mcp.mjs, registered in .mcp.json) exposes the CLI as tools; 47 self-tests
2026-12-18 claude: status and changelog pages set the page language (fr/en) so screen readers read French correctly. Files: src/infoPage.ts
2026-12-18 claude: brand page bilingual (French default, EN/FR switch, shared header). Files: brand/index.html, src/brandPage.ts, src/brandDownload.ts, CHANGELOG.md
- 2026-12-18 07:50 claude: overnight resume (RESUME.md), escalation after two identical check failures, and log rotation for .overnight/*.log; 55 self-tests (tools/overnight)
2026-12-18 claude: splash audio resume() rejection is caught; first-load error traced to the missing Stockfish file (npm run setup:stockfish). Files: src/ui/splash.ts
2026-12-18 claude: analysis checks for the Stockfish files first and says how to install them, instead of a raw load error. Files: src/chess/analysis.ts, src/chess/stockfishFiles.ts, src/chess/analysis.test.ts
2026-12-18 claude: phone webcam picker (simple-input-cam) fits its panel. Files: src/style.css, CHANGELOG.md
2026-12-18 claude: review fixes: one cached Stockfish check, notices replace instead of dropping errors, network failures no longer read as missing engine, brand label read once. Files: src/chess/stockfishFiles.ts, src/chess/engine.ts, src/chess/analysis.ts, src/ui/errorSurface.ts, src/brandDownload.ts, tests
- 2026-12-18 08:05 claude: overnight report (morning-report.md), run start; review of product changes since session start, four findings queued and in OPEN.md; 59 self-tests (tools/overnight, handoffs)
- 2026-12-18 08:30 claude: propose also groups failed queue tasks that share a reason (tools/overnight/proposals.mjs); 63 self-tests
2026-12-18 claude: phone 3D view default camera backs off so the whole table and score panel fit. Files: src/world/view.ts, src/world/fov.ts, CHANGELOG.md
2026-12-18 claude: brand PNG buttons bind after translation (French label restored); stockfish answer race fixed. Files: src/brandDownload.ts, src/brandDownload.test.ts, src/brandPage.ts, src/chess/stockfishFiles.ts
- 2026-12-18 08:50 claude: perf size [--build] and perf load <url> (tools/overnight/perf-measure.mjs), history in .overnight/perf.json; 71 self-tests
2026-12-18 claude: view-reader weights load from one shared file (app and netWorker both fetch it). Build: 8696.6 KB -> 5981 KB gzipped (-2715 KB). Files: src/vision/viewModel.ts, src/plugins/pipeline.test.ts
2026-12-18 claude: active clock text is dark on green (contrast 2.4:1 to 7.4:1). Files: src/style.css
2026-12-18 claude: no-camera card says play with the mouse now. Files: src/ui/inputCamera.ts, src/ui/inputCamera.test.ts, CHANGELOG.md
- 2026-12-18 09:15 claude: overnight run start/end/status (run.mjs): report covers the whole window; README.md (fr) and README.en.md for tools/overnight; 78 self-tests
- 2026-12-18 09:40 claude: workflows declare contents: read (ci.yml, deploy.yml); neither writes to GitHub; YAML validated
2026-12-18 claude: phone Takeback, Resign and Draw stay off until the computer's game is live. Files: src/remote/client.ts, src/remote/client.test.ts
2026-12-18 claude: join dialog: Tab stays inside, Escape closes once a code is known. Files: src/remote/client.ts, src/remote/client.test.ts
- 2026-12-18 10:00 claude: final-report (tools/overnight/final-report.mjs) compares bundle, load and check numbers with the first recorded ones; check records a test summary; 83 self-tests
- 2026-12-18 10:20 claude: CLI coverage for inefficiency, diag and selftest (recursion guard); resume punctuation; queue reconciled with product fixes; 87 self-tests
2026-12-18 claude: closing the join dialog returns focus to Join another game. Files: src/remote/client.ts, src/remote/client.test.ts
