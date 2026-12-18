# Merge remaining branches into main

- **Agent:** claude (Haiku 5.5)
- **Asked at:** 2026-12-18 14:24 (local, container clock)
- **Finished at:** see the last commit on main

## Asked
Merge the unmerged remote branches into `main`, keep main's newer behaviour where they overlap, skip what is stale, and finish the pending decisions with the defaults the coordinator gave (French game screen, hide Performance from non-developers on phone, wrangler bump).

## Plan
- [x] fast-forward local main to origin/main, install deps, typecheck clean
- [x] merge branches with real unique value (keep main's side for overlapping hunks, typecheck and touched tests)
- [x] skip branches already in main or superseded (see Decisions)
- [x] hide Performance from the phone More menu unless developer mode is on
- [x] wrangler bump: 4.165.0 to 4.176.0 (no v5 exists); audit 0 vulnerabilities; build and dry-run deploy green
- [ ] full French game screen: not started (see Decisions)
- [x] changelog lines
- [ ] push main (see final reply)

## Decisions
- Merged: project-thread-lapq0l, project-thread-2ect69, funny-rubin-vc5co4, keen-bohr-sh9pfj, page-titles, funny-ramanujan-ilzzbh (CI trim, wrangler devDependency), project-thread-c4wu70 (almost all already on main), autobots/d8561e4b (keyboard shortcuts, narrator toggle exports), google-sign-in-gate (setup wizard UI pass).
- Already on main, nothing to merge: project-thread-hlhsg8, claude/tracker-yacht-sync, claude/zealous-cannon-8dx8q7.
- Skipped as superseded by main: project-thread-qpz8pw (board redraw and pin cache, main has a newer version), project-thread-jk21cl (tracker, Game/World rename, board reader worker, phone bar all on main), camera-tabs (its live sim was removed on main by the dead-code cleanup), ci-fix (deletes files main still uses), autobots/1957c8b0, 580be22b, 9c6ac1be, cd27150a (one-line CI auto-fixes from 2026-12-03 that no longer apply).
- Skipped with one loss: claude/notification-text-size-oygwxy and claude/wizardly-keller-ujtx53. Their chain is mostly absorbed by main. The one user-visible piece not carried over is the larger notification text (commit a93792f): it conflicts with main's new mobile CSS and its perf toast styles have no users on main.
- Phone Performance: developer flag is a pref (`developer`), set by `?developer=1`.
- Wrangler: npm has no wrangler 5, so "major bump" became 4.176.0, the latest 4.x, which clears the 3 high audit findings.
- French game screen: not done here. It is a large string-by-string change across the game, camera, setup and menu code, and main has only 4 translated files. Shipping a partial translation by default would be worse than none.

## Files touched
- `src/setup/prefs.ts`, `src/setup/prefs.test.ts`, `src/app.ts` (developer gate)
- `package.json`, `package-lock.json` (wrangler 4.176.0)
- merged branches listed above (conflict hunks resolved in favour of main)
- `CHANGELOG.md`

## Changelog line
- Keyboard shortcuts in the Game tab (U, Z, R, S, C, D, F, M, +, -, ?).
- Performance hidden from the phone More menu unless developer mode is on.

## Retro
- **Duration:** about 15 minutes of wall time on the early triage, most of the session on merges.
- **Verified how:** typecheck and vite build on main; vitest on each touched area (groups, app, e2e, keyboard shortcuts, panels, inputCamera, narratorControl, route, outputPage, viewSettings, prefs, worker); wrangler dry-run deploy. Full suite not run locally (CI runs it).
- **Wasted time on:** wide search (per-branch conflict triage).
- **Faster next time:** triage every branch with `git cherry` and a feature check on main before resolving conflicts.
- **Perfect?** no. The French translation is not done, the full suite is unrun here, and the CI status of main could not be read (the GitHub API proxy refused the repo path).
