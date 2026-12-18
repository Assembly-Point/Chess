// The /settings page: the same look preferences the app reads (theme and mode), plus a reset for saved data.
// Bilingual like the other public pages: French first, English when the visitor picked it (see infoNav.ts).
import { APP_THEMES, MODES, appMode, appTheme, applyAppTheme, setAppMode, setAppTheme, watchSystemScheme } from "./ui/appTheme";
import { clearPrefs } from "./setup/prefs";
import { INFO_NAV_CSS, T, fr, infoNav } from "./infoNav";

const MODE_LABELS: Record<string, [string, string]> = {
  dark: ["Dark", "Sombre"],
  light: ["Light", "Clair"],
  system: ["System", "Système"],
};

function choices(host: HTMLElement, items: { id: string; name: string }[], current: () => string, pick: (id: string) => void) {
  const render = () => {
    host.replaceChildren(...items.map((it) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = it.name;
      b.setAttribute("aria-pressed", String(current() === it.id));
      b.onclick = () => { pick(it.id); render(); };
      return b;
    }));
  };
  render();
}

function translate() {
  document.documentElement.lang = fr() ? "fr" : "en";
  document.title = `${T("Settings", "Réglages")} · Chess XP`;
  const style = document.createElement("style");
  style.textContent = INFO_NAV_CSS;
  document.head.append(style);
  document.getElementById("title")!.textContent = T("Settings", "Réglages");
  document.getElementById("mode-h")!.textContent = T("Mode", "Mode");
  document.getElementById("theme-h")!.textContent = T("Theme", "Thème");
  document.getElementById("data-h")!.textContent = T("Saved on this device", "Enregistré sur cet appareil");
  document.getElementById("reset")!.textContent = T("Reset saved settings", "Réinitialiser les réglages enregistrés");
  const main = document.getElementById("main")!;
  // Same header as the status and changelog pages: links and language switch first, then the title.
  main.prepend(infoNav());
}

applyAppTheme();
watchSystemScheme();
translate();
choices(document.getElementById("mode")!, MODES.map((m) => ({ id: m, name: MODE_LABELS[m] ? T(...MODE_LABELS[m]) : m })), appMode, (id) => setAppMode(id as typeof MODES[number]));
choices(document.getElementById("theme")!, APP_THEMES, () => appTheme().id, setAppTheme);

document.getElementById("reset")!.onclick = () => {
  clearPrefs();
  document.getElementById("reset-msg")!.textContent = T("Saved settings cleared.", "Réglages enregistrés effacés.");
};
