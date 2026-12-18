import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bindLogotypeDownloads } from "./brandDownload";

describe("brand PNG buttons", () => {
  beforeEach(() => { localStorage.setItem("chess-xp.lang", "fr"); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); localStorage.clear(); document.body.innerHTML = ""; });

  it("restores the French label, not the English one, after a failed download", async () => {
    document.body.innerHTML = '<button class="dl" data-logotype="background" data-bg="#02060d">PNG sur nuit</button>';
    const btn = document.querySelector("button")!;
    bindLogotypeDownloads(); // bound after the page translated the label, as brandPage does
    btn.click();
    await vi.advanceTimersByTimeAsync(10);
    expect(btn.textContent).toBe("Téléchargement échoué");
    await vi.advanceTimersByTimeAsync(3000);
    expect(btn.textContent).toBe("PNG sur nuit");
    expect(btn.disabled).toBe(false);
  });
});
