import { notify } from "./recovery";
import { recordAction } from "./errorReport";

const messageOf = (e: unknown) => (e instanceof Error ? e.message : typeof e === "string" ? e : "Unknown error");

/** Shows an uncaught error to the user (never only in the console) with Copy for AI. The newest error replaces an open notice, so none is dropped silently. */
export function reportError(error: unknown, doing = "Using the app", where?: string) {
  console.error(error);
  document.querySelectorAll(".notice").forEach((n) => n.remove());
  notify(messageOf(error), [], "warn", { title: "Something went wrong", error: { doing, happened: messageOf(error), error, where } });
}

/** Catches uncaught errors and rejected promises, and records clicks as the "last actions" trail. Call once at startup. */
export function installErrorSurface() {
  addEventListener("error", (e) => { if (e.target === window || !(e.target instanceof HTMLElement)) reportError(e.error ?? e.message, "Using the app", e.filename ? `${e.filename}:${e.lineno}` : undefined); }, true);
  addEventListener("unhandledrejection", (e) => reportError(e.reason));
  addEventListener("click", (e) => {
    const t = (e.target as HTMLElement | null)?.closest?.("button,a,[role=button],[role=menuitem],summary"); if (!t) return;
    recordAction(`Clicked "${t.getAttribute("aria-label") || t.textContent || t.id || t.tagName}"`);
  }, true);
  addEventListener("hashchange", () => recordAction(`Went to ${location.hash || "#/"}`));
}
