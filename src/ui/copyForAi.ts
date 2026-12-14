import { BUILD } from "../setup/buildInfo";
import { withIcon } from "./icons";
import { buildErrorPrompt, recentActions, redact, type ErrorInfo } from "./errorReport";

const APP = "Chess Experience";

/** Builds the prompt for an error using this page's build, URL and browser. */
export function promptFor(info: ErrorInfo): string {
  return buildErrorPrompt(info, { app: APP, version: BUILD.version, build: BUILD.commit ? BUILD.commit.slice(0, 7) : undefined, time: new Date(), screen: redact(location.href), agent: navigator.userAgent, actions: recentActions() });
}

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back to a hidden textarea (non-secure origins) */ }
  const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
  try { return document.execCommand("copy"); } catch { return false; } finally { t.remove(); }
}

/** The shared "Copy for AI" button: copies a ready-to-paste prompt and shows "Copied" for two seconds. */
export function copyForAiButton(info: ErrorInfo | (() => ErrorInfo)): HTMLButtonElement {
  const b = document.createElement("button"); b.type = "button"; b.className = "copy-ai"; b.textContent = "Copy for AI"; withIcon(b, "copy");
  const label = () => b.querySelector(".lbl")!;
  b.onclick = async () => {
    const ok = await copyText(promptFor(typeof info === "function" ? info() : info));
    label().textContent = ok ? "Copied" : "Copy failed"; b.setAttribute("aria-live", "polite");
    setTimeout(() => { label().textContent = "Copy for AI"; }, 2000);
  };
  return b;
}
