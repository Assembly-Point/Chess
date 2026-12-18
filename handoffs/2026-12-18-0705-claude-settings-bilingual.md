# Settings page in French with the shared header

- **Agent:** claude (Haiku 5.5), overnight loop thread
- **Asked at:** 2026-12-18 06:59 (UTC, container clock)
- **Finished at:** 2026-12-18 07:08

## Asked
Coordinator relay of Alex's standing rule (French first) and the backlog item: the settings page was English only with its own nav. Sensible default: French first, shared header, EN/FR switch. Alex can change wording later.

## Plan
- [x] Shared language and nav module (src/infoNav.ts); info page uses it
- [x] Settings page: French strings, shared header, language switch
- [x] Language test (src/infoNav.test.ts)
- [x] Smoke test 20/20 clean; typecheck pass
- [x] Changelog line (EN + FR); pushed to main and the thread branch

## Decisions
- Theme names (Classic, Nodes, Engine, Studio, Glass) left as they are: they are names.
- Smoke test ignores api.github.com responses: the home page's CI badge gets rate-limited (403) anonymously; not our bug.

## Files touched
- src/infoNav.ts (new), src/infoNav.test.ts (new), src/infoPage.ts, src/settingsPage.ts, settings/index.html, scripts/smoke-pages.cjs, CHANGELOG.md, handoffs/

## Changelog line
The settings page is in French by default, with the same header as Status and Changelog (App, Status, Changelog, and an EN/FR switch).

## Retro
- **Duration:** about 10 minutes.
- **Verified how:** tests (language test passes), typecheck, smoke test 20/20, screenshots fr and en at 390 px (/tmp; copies to be attached).
- **Wasted time on:** flaky tool (GitHub API rate limit broke the smoke run first time).
- **Faster next time:** check which third-party calls the page makes before writing the smoke test.
- **Perfect?** no. French wording is my draft; Alex should check it. The French nav wraps "Journal des changements" onto two lines at 390 px.
- **Follow-up:** Alex to check French wording. Nothing else open.
