# Overnight report, 2026-12-18 (morning summary)

All work is on `main` and on `claude/project-thread-7syu4a`. Every push passed the CLI typecheck and the 20-page smoke test (phone and desktop, light and dark).

## Shipped (verified)
- Narrator voice failures show on screen with Copy for AI (tests).
- Brand PNG buttons recover after a failure, in French and English (test, screenshots).
- Settings page in French by default, shared header, EN/FR switch (test, screenshots).
- Status and changelog declare their language (checked in browser).
- Brand page bilingual (screenshots).
- Missing Stockfish files give a clear install hint, not a raw SyntaxError (tests).
- Phone webcam picker fits its panel (before/after screenshots).
- Phone 3D view opens with the whole table in frame (before/after screenshots).
- Active clock text contrast 2.4:1 to 7.4:1 (measured).
- View-reader weights shared between app and worker: build 8,696.6 KB to 5,981 KB gzipped (measured).
- First view says play with the mouse when no camera (before/after screenshots).
- Phone Takeback, Resign and Draw off until the game is live (test, screenshot).
- Join dialog keeps Tab inside and closes on Escape (test).
- Review findings from the CLI thread fixed (tests).

## Not done or not verified
- French game screen: decision for Alex (OPEN.md).
- Wrong-code join error: not verified (no HTTP poll in preview).
- Narrator notice screenshot: needs a real voice failure.
- Analysis per-move worker reload: candidate, not measured.
- Performance item in the phone More menu: product call.

## Commit note
Commit ef8c417 has the wrong Claude-Session trailer. It was not rewritten, since force-pushing main is not allowed.
