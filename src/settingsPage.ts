// The /settings page: the same look preferences the app reads (theme and mode), plus a reset for saved data.
import { APP_THEMES, MODES, appMode, appTheme, applyAppTheme, setAppMode, setAppTheme, watchSystemScheme } from "./ui/appTheme";
import { clearPrefs } from "./setup/prefs";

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

applyAppTheme();
watchSystemScheme();
choices(document.getElementById("mode")!, MODES.map((m) => ({ id: m, name: m[0].toUpperCase() + m.slice(1) })), appMode, (id) => setAppMode(id as typeof MODES[number]));
choices(document.getElementById("theme")!, APP_THEMES, () => appTheme().id, setAppTheme);

document.getElementById("reset")!.onclick = () => {
  clearPrefs();
  document.getElementById("reset-msg")!.textContent = "Saved settings cleared.";
};
