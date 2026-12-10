import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { introduceShortcuts, useKeyboardShortcuts, type ShortcutActions } from "./keyboardShortcuts";

const NAMES = ["undo", "reset", "skip", "copyPgn", "downloadPgn", "copyFen", "mute", "louder", "quieter"] as const;
let fired: string[], enabled: boolean, stop: () => void;
const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document.body) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
const sheet = () => document.querySelector("dialog.keys-dialog");

beforeEach(() => {
  document.body.replaceChildren(); localStorage.clear(); fired = []; enabled = true;
  stop = useKeyboardShortcuts(Object.fromEntries(NAMES.map((n) => [n, () => fired.push(n)])) as unknown as ShortcutActions, () => enabled);
});
afterEach(() => { stop(); vi.useRealTimers(); });

describe("useKeyboardShortcuts", () => {
  it("runs the action behind each key, with or without Caps Lock", () => {
    for (const k of ["u", "z", "r", "s", "c", "d", "f", "m", "+", "=", "-", "U"]) press(k);
    expect(fired).toEqual(["undo", "undo", "reset", "skip", "copyPgn", "downloadPgn", "copyFen", "mute", "louder", "louder", "quieter", "undo"]);
  });

  it("leaves typing, browser shortcuts, handled keys and other tabs alone", () => {
    for (const tag of ["input", "textarea", "select"]) { const t = document.createElement(tag); document.body.append(t); press("r", {}, t); }
    press("r", { ctrlKey: true }); press("c", { metaKey: true }); press("f", { altKey: true });
    const board = document.createElement("div"); document.body.append(board); board.onkeydown = (e) => e.preventDefault(); press("r", {}, board); // choosing a rook promotion
    enabled = false; press("u");
    stop(); enabled = true; press("u");
    expect(fired).toEqual([]);
  });

  it("holding a key repeats the volume only", () => {
    press("u", { repeat: true }); press("+", { repeat: true });
    expect(fired).toEqual(["louder"]);
  });

  it("? opens the cheatsheet, which holds back the shortcuts until it closes", () => {
    press("?"); expect(sheet()!.querySelectorAll("dt")).toHaveLength(10);
    press("r"); press("?"); expect(fired).toEqual([]); expect(document.querySelectorAll("dialog")).toHaveLength(1);
    sheet()!.querySelector("button")!.click(); expect(sheet()).toBeNull();
    press("r"); expect(fired).toEqual(["reset"]);
  });
});

describe("introduceShortcuts", () => {
  it("shows the cheatsheet on the first visit only, once the splash is gone", () => {
    vi.useFakeTimers();
    const splash = document.createElement("div"); splash.className = "splash"; document.body.append(splash);
    introduceShortcuts(() => true); vi.advanceTimersByTime(1000); expect(sheet()).toBeNull();
    splash.remove(); vi.advanceTimersByTime(1000); expect(sheet()).not.toBeNull();
    sheet()!.remove(); introduceShortcuts(() => true); vi.advanceTimersByTime(1000); expect(sheet()).toBeNull();
  });

  it("keeps the first showing for the Game tab", () => {
    vi.useFakeTimers();
    introduceShortcuts(() => false); vi.advanceTimersByTime(1000); expect(sheet()).toBeNull();
    introduceShortcuts(() => true); vi.advanceTimersByTime(1000); expect(sheet()).not.toBeNull();
  });
});
