import "vitest-canvas-mock";
import { beforeEach } from "vitest";
// A game left in storage by one test would be resumed by the next one's tracker.
beforeEach(() => { try { localStorage.removeItem("chess-xp.ongoing-game"); } catch { /* no storage here */ } });

// jsdom has no modal dialogs (the worker tests have no DOM at all)
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
}
