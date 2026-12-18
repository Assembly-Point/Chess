import { afterEach, describe, expect, it } from "vitest";
import { T, fr } from "./infoNav";

describe("public page language", () => {
  afterEach(() => localStorage.clear());

  it("shows French when the visitor picked French", () => {
    localStorage.setItem("chess-xp.lang", "fr");
    expect(fr()).toBe(true);
    expect(T("Settings", "Réglages")).toBe("Réglages");
  });

  it("shows English when the visitor picked English, even on a French browser", () => {
    localStorage.setItem("chess-xp.lang", "en");
    expect(fr()).toBe(false);
    expect(T("Settings", "Réglages")).toBe("Settings");
  });
});
