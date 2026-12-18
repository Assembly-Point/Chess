// Shared language switch and header links for the public pages: /settings, /status and /changelog.
// French is the default unless the visitor picked English (stored under chess-xp.lang), or the browser asks for English.

export const fr = () => (localStorage.getItem("chess-xp.lang") ?? navigator.language).toLowerCase().startsWith("fr");

/** Picks the English or the French text for the current language. */
export const T = (en: string, f: string) => (fr() ? f : en);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The header links (App, Status, Changelog) and the EN/FR switch. Works from any page one level under the app root. */
export function infoNav(): HTMLElement {
  const base = new URL("../", location.href).href; // the app root, whatever the base path
  const n = el("nav");
  const app = el("a", "", T("App", "Application")); app.href = base;
  const st = el("a", "", T("Status", "État")); st.href = `${base}status/`;
  const cl = el("a", "", T("Changelog", "Journal des changements")); cl.href = `${base}changelog/`;
  const lang = el("button", "lang", fr() ? "EN" : "FR");
  lang.type = "button";
  lang.onclick = () => { localStorage.setItem("chess-xp.lang", fr() ? "en" : "fr"); location.reload(); };
  n.append(app, st, cl, lang);
  return n;
}

/** Styles for infoNav(), for pages whose own stylesheet does not have them. */
export const INFO_NAV_CSS = `nav{display:flex;gap:16px;margin-bottom:24px;align-items:center}.lang{margin-left:auto;background:none;border:1px solid currentColor;color:inherit;border-radius:8px;padding:2px 10px;font:inherit;cursor:pointer;opacity:.85}`;
