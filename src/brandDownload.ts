import { T } from "./infoNav";
// Brand page downloads: PNG versions of the logotype, made in the browser (nothing binary is stored).
// The text is drawn with the page's own typeface (Chakra Petch 700, loaded by brandPage.ts), as in public/logotype.svg.
const TEXT = "Chess XP";
const FONT_PX = 60; // matches font-size in logotype.svg
const SPACING = 4.8; // letter-spacing in logotype.svg (.08em)
const BOX_H = 90;
const OUT = 1024; // long side of the PNG, in pixels
const INK = "#f2f8ff";

async function render(mode: string, bg: string): Promise<Blob> {
  await document.fonts.load(`700 ${FONT_PX}px "Chakra Petch"`);
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `700 ${FONT_PX}px "Chakra Petch", system-ui, sans-serif`;
  let textW = 0;
  for (const ch of TEXT) textW += probe.measureText(ch).width + SPACING;
  const boxW = Math.round(textW - SPACING + 12); // 6 units of margin each side, as in the SVG
  const s = OUT / Math.max(boxW, BOX_H);
  const pad = mode === "background" ? Math.round(OUT * 0.08) : 0;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(boxW * s) + pad * 2;
  canvas.height = Math.round(BOX_H * s) + pad * 2;
  const ctx = canvas.getContext("2d")!;
  if (mode === "background") { ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.translate(pad, pad);
  ctx.scale(s, s);
  ctx.fillStyle = mode === "background" && bg.toLowerCase() === "#f4f7fb" ? "#0a1827" : INK;
  ctx.font = `700 ${FONT_PX}px "Chakra Petch", system-ui, sans-serif`;
  ctx.textBaseline = "alphabetic";
  let x = 6;
  for (const ch of TEXT) { ctx.fillText(ch, x, 66); x += ctx.measureText(ch).width + SPACING; } // letter-spacing drawn by hand
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

/** Wires the PNG buttons. Call after the page has translated its labels, so each button remembers the label the visitor sees. */
export function bindLogotypeDownloads() {
document.querySelectorAll<HTMLButtonElement>("button.dl[data-logotype]").forEach((btn) => {
  // Read the label once, before any failure changes it, so a second failure cannot make the restored label "Download failed".
  const label = btn.textContent ?? "";
  btn.addEventListener("click", async () => {
    const mode = btn.dataset.logotype ?? "transparent";
    btn.disabled = true;
    try {
      const url = URL.createObjectURL(await render(mode, btn.dataset.bg ?? "#02060d"));
      const a = Object.assign(document.createElement("a"), { href: url, download: `chess-xp-logotype-${mode}.png` });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      console.error("Logotype PNG download failed", e);
      btn.textContent = T("Download failed", "Téléchargement échoué");
      // Put the label back after a moment, so the button does not stay broken.
      setTimeout(() => { btn.textContent = label; }, 3000);
    } finally { btn.disabled = false; }
  });
});
}
