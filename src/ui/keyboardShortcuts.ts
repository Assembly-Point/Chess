import { withIcon } from "./icons";

/** Game-tab shortcuts: one row per action, used both to dispatch keys and to draw the cheatsheet. */
const SHORTCUTS = [
  { id: "undo", keys: ["u", "z"], label: "Undo move" },
  { id: "reset", keys: ["r"], label: "Reset game" },
  { id: "skip", keys: ["s"], label: "Skip the move animation" },
  { id: "copyPgn", keys: ["c"], label: "Copy PGN" },
  { id: "downloadPgn", keys: ["d"], label: "Download PGN" },
  { id: "copyFen", keys: ["f"], label: "Copy FEN" },
  { id: "mute", keys: ["m"], label: "Mute or unmute the narrator" },
  { id: "louder", keys: ["+", "="], label: "Narrator louder" },
  { id: "quieter", keys: ["-"], label: "Narrator quieter" },
  { id: "help", keys: ["?"], label: "Show these shortcuts" },
] as const;

type ShortcutId = (typeof SHORTCUTS)[number]["id"];
export type ShortcutActions = Record<Exclude<ShortcutId, "help">, () => void>;

const TYPING = "input:not([type=range]):not([type=checkbox]),textarea,select,[contenteditable]";
/** Anything that covers the game and owns the keyboard while it is open. */
const OVERLAY = "dialog[open],.qe-back,.bk,.notice,.projector-calibration,.jb-modal:not([hidden]),[role=menu]:not([hidden]),.splash";
const covered = () => !!document.querySelector(OVERLAY);

/** Listens for the shortcuts until the returned function is called. `enabled` says whether the Game tab is on screen. */
export function useKeyboardShortcuts(actions: ShortcutActions, enabled: () => boolean): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !enabled()) return;
    if (e.target instanceof Element && e.target.closest(TYPING)) return;
    const id = SHORTCUTS.find((s) => (s.keys as readonly string[]).includes(e.key.toLowerCase()))?.id;
    if (!id || covered()) return;
    if (e.repeat && id !== "louder" && id !== "quieter") return; // a held key must not take back the whole game
    e.preventDefault();
    if (id === "help") openShortcutsDialog(); else actions[id]();
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

function openShortcutsDialog() {
  const dialog = document.createElement("dialog"); dialog.className = "keys-dialog"; dialog.setAttribute("aria-labelledby", "keys-title");
  const title = document.createElement("h2"); title.id = "keys-title"; title.textContent = "Keyboard shortcuts";
  const list = document.createElement("dl");
  for (const s of SHORTCUTS) {
    const keys = document.createElement("dt"), label = document.createElement("dd");
    for (const k of s.keys) { if (k === "=") continue; const kbd = document.createElement("kbd"); kbd.textContent = k === "-" ? "−" : k; keys.append(kbd); } // "=" is only "+" without Shift
    label.textContent = s.label; list.append(keys, label);
  }
  const close = document.createElement("button"); close.type = "button"; close.textContent = "Close"; withIcon(close, "x"); close.autofocus = true;
  close.onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); }; // the backdrop
  dialog.addEventListener("close", () => dialog.remove());
  const body = document.createElement("div"); body.append(title, list, close);
  dialog.append(body); document.body.append(dialog); dialog.showModal();
}

const SEEN_KEY = "cx.shortcuts.seen.v1";
let waiting = false;
/** Shows the cheatsheet once per browser, as soon as the Game tab is clear. Never on touch-only devices, which have no keys to press. */
export function introduceShortcuts(enabled: () => boolean) {
  const seen = () => { try { return localStorage.getItem(SEEN_KEY) !== null; } catch { return true; } };
  if (waiting || seen() || window.matchMedia?.("(hover: none)").matches) return;
  waiting = true;
  const attempt = () => {
    if (enabled() && covered()) { setTimeout(attempt, 300); return; } // wait for the splash or a dialog
    waiting = false;
    if (!enabled() || seen()) return;
    try { localStorage.setItem(SEEN_KEY, "1"); } catch { return; }
    openShortcutsDialog();
  };
  setTimeout(attempt);
}
