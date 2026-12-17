# Settings page

Status: done.

- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-10 12:00 (local)
- **Finished at:** 2026-12-10 12:30

## Asked
Add a settings page (status and OpenAPI already landed upstream).

## Plan
- [x] settings/index.html + src/settingsPage.ts (theme, mode, reset)
- [x] vite inputs, changelog line
- [x] typecheck and build pass; committed; on `main`

## Decisions
- Pages reuse src/ui/appTheme.ts, src/setup/prefs.ts and src/setup/buildInfo.ts, so no value is copied.
- Same multi-page pattern as /brand.

## Files touched

## Changelog line
Added at the top of CHANGELOG.md under 2026-12-10.

## Retro
- **Duration:** 30 min
- **Verified how:** typecheck, build, one render (see reply)
- **Wasted time on:** nothing
- **Faster next time:** nothing
- **Perfect?** yes
- **Follow-up:** none
