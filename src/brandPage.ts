// Fonts and language for the /brand page: the same faces the app uses (see style.css --font-ui and --font-mono).
import "@fontsource/chakra-petch/400.css";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import { INFO_NAV_CSS, fr, infoNav } from "./infoNav";
import { bindLogotypeDownloads } from "./brandDownload";

// French text lives in data-fr attributes next to the English; the page is French by default, English on request.
function translate() {
  document.documentElement.lang = fr() ? "fr" : "en";
  document.title = fr() ? "Marque · Chess XP" : "Brand · Chess XP";
  if (fr()) {
    document.querySelectorAll<HTMLElement>("[data-fr]").forEach((e) => { e.textContent = e.dataset.fr ?? e.textContent; });
    document.querySelectorAll<HTMLImageElement>("img[data-fr-alt]").forEach((img) => { img.alt = img.dataset.frAlt ?? img.alt; });
  }
  const style = document.createElement("style");
  style.textContent = INFO_NAV_CSS;
  document.head.append(style);
  document.querySelector("main")!.prepend(infoNav());
}

translate();
bindLogotypeDownloads();
