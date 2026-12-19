# Sign-in page with logo and blurred app backdrop

- **Agent:** claude
- **Asked at:** 2026-12-19 07:10 UTC
- **Finished at:** 2026-12-19 07:35 UTC

## Asked
Make the landing of every app with Google sign-in much nicer: the logo, and a background that shows the app, blurred.

## Plan
- [x] Same `worker/gate.ts` as Cards (the copies stay identical): logo with a glow, app name, Google pill button on a dark panel.
- [x] `worker/gateBrand.ts`: knight logo and a 128 px WebP of `docs/screenshots/table.png` as the blurred backdrop.
- [x] changelog line
- [x] typecheck and tests pass; committed; on `main`

## Decisions
- The backdrop is inlined and tiny, so nothing readable is served before sign-in and no extra route is needed.
- The "Sign in with Google to continue." line is gone: Google's button already says it (no-caption rule).

## Files touched
- `worker/gate.ts`, `worker/gateBrand.ts`, `worker/index.ts`, `worker/index.test.ts`, `CHANGELOG.md`

## Changelog line
The sign-in page shows the Chess Experience logo over a soft, blurred view of the app.

## Follow-up: favicon
- /favicon.ico is behind the gate, so the page inlines the knight SVG as a data: favicon (checked it decodes in Chromium).

## Retro
- **Duration:** about 25 minutes, shared with the Cards change.
- **Verified how:** `tsc --noEmit`, `vitest run` (1495 passed), one Playwright render at 390x844 and 1440x900.
- **Wasted time on:** nothing.
- **Faster next time:** reuse the render script that calls `gate()` and mocks `/_gate/config`.
- **Perfect?** yes.

## Insights
- A 128 px screenshot inlined as WebP is about 1 KB and unreadable, so the gate shows the app without leaking private pixels.
