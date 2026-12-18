import { afterEach, describe, expect, it, vi } from "vitest";
import { resetStockfishCheck, stockfishInstalled } from "./stockfishFiles";

describe("stockfishInstalled", () => {
  afterEach(() => { resetStockfishCheck(); vi.unstubAllGlobals(); });

  it("says yes when the engine file is served as a binary", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 200, headers: { "content-type": "application/wasm" } })));
    expect(await stockfishInstalled("/chess/")).toBe(true);
  });

  it("says no when the server answers with the app's HTML page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } })));
    expect(await stockfishInstalled("/chess/")).toBe(false);
  });

  it("does not claim the engine is missing when the request itself fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    expect(await stockfishInstalled("/chess/")).toBeNull();
  });

  it("asks the server once for a definite answer, and again after a network failure", async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 200, headers: { "content-type": "application/wasm" } }));
    vi.stubGlobal("fetch", fetch);
    await stockfishInstalled("/chess/"); await stockfishInstalled("/chess/");
    expect(fetch).toHaveBeenCalledTimes(1);
    resetStockfishCheck();
    fetch.mockImplementationOnce(async () => { throw new TypeError("offline"); });
    expect(await stockfishInstalled("/chess/")).toBeNull();
    expect(await stockfishInstalled("/chess/")).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
