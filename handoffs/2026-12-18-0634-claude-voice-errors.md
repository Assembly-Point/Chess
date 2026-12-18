# Show narrator voice failures on screen

- **Agent:** claude (Haiku 5.5), overnight product loop thread
- **Asked at:** 2026-12-18 06:32 (UTC, container clock)
- **Finished at:** 2026-12-18 06:40

## Asked
Overnight improvement loop. Took the top open follow-up in `handoffs/OPEN.md`: failures that only reach the console must notify the user with Copy for AI. First iteration covers the narrator voice paths.

## Plan
- [x] Route ElevenLabs and VoiceStudio speech failures through `reportError`
- [x] Test: a failing VoiceStudio line shows a notice with the server message
- [x] Changelog line (EN + FR)
- [x] Typecheck and narrator tests pass; committed on `claude/project-thread-7syu4a`

## Decisions
- Used the existing `reportError` (one notice at a time, skips if one is open), so a run of failing lines does not stack notices.
- Left `dmx.ts` alone: DMX being offline is an expected state, so it stays silent for now.

## Files touched
- `src/narrator/voice.ts`
- `src/narrator/voice.test.ts`
- `CHANGELOG.md`
- `handoffs/OPEN.md`
- `handoffs/2026-12-18-0634-claude-voice-errors.md`

## Changelog line
If a narrator voice fails to play, the app now shows why on screen, with a "Copy for AI" button, instead of staying silent.

## Retro
- **Duration:** about 8 minutes.
- **Verified how:** tests (`src/narrator`, 44 passing, including a new notice test) and `tsc --noEmit`. Not run in a browser; no visual change.
- **Wasted time on:** missing deps (`npm ci` needed in fresh container).
- **Faster next time:** install deps once at start.
- **Perfect?** no. Not run against real ElevenLabs/VoiceStudio; the notice has not been seen on a device.
- **Follow-up:** see `handoffs/OPEN.md` (chess/analysis.ts, scene/dmx.ts).
