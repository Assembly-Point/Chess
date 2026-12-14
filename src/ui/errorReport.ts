/** Builds the "Copy for AI" prompt for an error, and keeps the short action trail it quotes. Pure apart from the trail, so it is testable. */

export interface ErrorInfo {
  /** What the user was doing, in plain words. */
  doing?: string;
  /** What they expected. */
  expected?: string;
  /** What happened instead (the message shown). */
  happened: string;
  /** The error object, if any (message, name, stack). */
  error?: unknown;
  /** HTTP failure details, if any. */
  http?: { status?: number; url?: string; body?: string };
  /** Likely file or endpoint, when known. */
  where?: string;
}

export interface ReportContext { app: string; version: string; build?: string; time: Date; screen: string; agent: string; actions: string[] }

const TRAIL_MAX = 10;
const trail: string[] = [];
/** Remembers one user action (a click label, a route) for the "last 10 actions" line. */
export function recordAction(text: string, at = new Date()) {
  const t = text.replace(/\s+/g, " ").trim().slice(0, 80); if (!t) return;
  trail.push(`${at.toTimeString().slice(0, 8)} ${redact(t)}`); if (trail.length > TRAIL_MAX) trail.shift();
}
export const recentActions = () => trail.slice();
export const clearActions = () => { trail.length = 0; };

const SECRET_KEYS = "api[_-]?key|apikey|token|secret|password|passwd|pwd|authorization|auth|session|cookie|code|key";
/** Strips secrets and personal data: bearer tokens, key=value secrets, long key-like strings, emails, user folders, IPs, and the query string of URLs. */
export function redact(s: string): string {
  return s
    .replace(/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/gi, "$1 [redacted]")
    .replace(new RegExp(String.raw`(["']?(?:${SECRET_KEYS})["']?\s*[:=]\s*)["']?[^\s"',&;}]+["']?`, "gi"), "$1[redacted]")
    .replace(/\b(sk|pk|ghp|gho|xox[bap]|AIza|AKIA)[\w-]{12,}/g, "[redacted]")
    .replace(/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{4,}/g, "[redacted]")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\b(\d{1,3}\.){3}\d{1,3}\b/g, "[ip]")
    .replace(/([A-Za-z]:[\\/]+Users[\\/]+)[^\\/\s]+/gi, "$1[user]")
    .replace(/(\/(?:home|Users)\/)[^/\s]+/g, "$1[user]")
    .replace(/(https?:\/\/[^\s?#"')]+)\?[^\s#"')]*/g, "$1?[query removed]");
}

const errorText = (e: unknown): { head: string; stack: string } => {
  if (e instanceof Error) return { head: `${e.name}: ${e.message}`, stack: e.stack ?? "" };
  if (e == null) return { head: "", stack: "" };
  return { head: typeof e === "string" ? e : (() => { try { return JSON.stringify(e); } catch { return String(e); } })(), stack: "" };
};

export function buildErrorPrompt(i: ErrorInfo, c: ReportContext): string {
  const { head, stack } = errorText(i.error);
  const L: string[] = [`This error happened in ${c.app} ${c.version}. Find the cause and fix it.`, ""];
  L.push("What I was doing: " + (i.doing || "not recorded"));
  L.push("What I expected: " + (i.expected || "it to work without an error"));
  L.push("What happened instead: " + i.happened, "");
  L.push("Error details:");
  if (head && head !== i.happened) L.push(`Error: ${head}`.replace("Error: Error:", "Error:"));
  if (i.http) {
    if (i.http.status != null) L.push(`HTTP status: ${i.http.status}`);
    if (i.http.url) L.push(`Request URL: ${i.http.url}`);
    if (i.http.body) L.push(`Response body: ${i.http.body.slice(0, 1000)}`);
  }
  if (stack) L.push("Stack trace:", stack.split("\n").slice(0, 15).join("\n"));
  L.push("", "Context:", `Time: ${c.time.toISOString()}`, `Screen: ${c.screen}`, `App version: ${c.version}${c.build ? ` (build ${c.build})` : ""}`, `Browser/OS: ${c.agent}`);
  L.push("Last actions: " + (c.actions.length ? "" : "none recorded"), ...c.actions.slice(-TRAIL_MAX).map((a, n) => `${n + 1}. ${a}`));
  if (i.where) L.push("", `Likely place: ${i.where}`);
  return redact(L.join("\n"));
}
