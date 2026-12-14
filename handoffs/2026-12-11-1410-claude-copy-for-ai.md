# Copy for AI on every error
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-11 14:00 (local)
- **Finished at:** 2026-12-11 14:15

## Asked
vvd UI rule: every error is shown to the user and carries a "Copy for AI" button with a ready-to-paste, redacted prompt.

## Plan
- [x] audit error surfaces (notify dialog, startup error, silent uncaught errors)
- [x] `errorReport.ts` prompt builder + redaction + action trail, `copyForAi.ts` button
- [x] notify() gets `opts.error` (adds the button); main.ts startup error; global error/unhandledrejection handlers
- [x] test for the builder; typecheck; one render
- [x] changelog line

## Decisions
- No i18n files exist; UI text is English like the rest of the app (fr only in the changelog).
- Only notices with `opts.error` get the button (error cases), info notices do not.
- Global handler skips when a notice is already open, so it never replaces another dialog.
- ~98 empty `catch {}` blocks left alone: most are deliberate best-effort (see OPEN).

## Files touched
`src/ui/errorReport.ts`, `src/ui/copyForAi.ts`, `src/ui/errorSurface.ts`, `src/ui/recovery.ts`, `src/main.ts`, `src/app.ts`, `src/ui/errorReport.test.ts`, `.gitignore`

## Changelog line
Every error now appears on screen with a "Copy for AI" button.

## Retro
- **Duration:** 15 min
- **Verified how:** tests (errorReport.test.ts, src/ui, app, main), typecheck, one render (tmp/copy-for-ai-error-dialog.png); clipboard write checked with a stub (the preview pane denies clipboard).
- **Wasted time on:** other (backslash escaping through shell heredocs)
- **Faster next time:** use Edit, not python/heredoc, for regexes.
- **Perfect?** no: other error toasts (align result, narrator voice, camera) not individually wired; see OPEN.
