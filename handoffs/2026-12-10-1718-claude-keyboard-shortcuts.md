# Keyboard shortcuts in the Game tab
- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-10 17:18

## Asked
One-key shortcuts for the common game actions, with a cheatsheet on first visit and on `?`.

## Plan
- [x] `useKeyboardShortcuts` listener and cheatsheet dialog
- [x] public handlers on TablePanel, narrator helpers
- [x] changelog line, tests

## Decisions
- The app had no "skip move": `s` finishes the move animation in progress (`virtualTable.skip()`).
- Off while a dialog, menu or the splash covers the game. The first-visit cheatsheet waits for them and is not shown on touch-only devices.
- `r` starts over at once, like the New game button.

## Files touched
- `src/ui/keyboardShortcuts.ts`, `src/ui/panels.ts`, `src/ui/narratorControl.ts`, `src/sim/virtualTable.ts`, `src/app.ts`, `src/style.css`, `src/test/setup.ts` (modal dialogs in jsdom), tests

## Changelog line
Game tab: keyboard shortcuts to undo, reset, skip a move's animation, copy or download the game, and mute or adjust the narrator.
