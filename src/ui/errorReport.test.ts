import { beforeEach, describe, expect, it } from "vitest";
import { buildErrorPrompt, clearActions, recordAction, redact } from "./errorReport";

const ctx = { app: "Chess Experience", version: "0.1.42", build: "abc1234", time: new Date("2026-12-11T10:00:00Z"), screen: "http://localhost:5187/#/game", agent: "TestAgent/1.0", actions: ["10:00:00 Clicked \"Start\""] };

describe("redact", () => {
  it("removes secrets and personal data", () => {
    const s = redact("Authorization: Bearer abcdef1234567890 apiKey=sk-live-123456 mail me@x.com C:\\Users\\Bob\\proj ip 192.168.1.20 https://a.io/p?token=zzz");
    for (const w of ["abcdef1234567890","123456","me@x.com","Bob","192.168","zzz"]) expect(s, w).not.toContain(w);
    expect(s).toContain("https://a.io/p?[query removed]");
  });
});

describe("buildErrorPrompt", () => {
  beforeEach(clearActions);
  it("has the opening line, details, context and the likely place", () => {
    const e = new Error("boom"); e.stack = "Error: boom\n    at f (src/app.ts:1:1)";
    const p = buildErrorPrompt({ doing: "importing", happened: "Import failed", error: e, http: { status: 500, url: "https://x.io/api?key=1", body: "oops" }, where: "src/app.ts" }, ctx);
    expect(p.startsWith("This error happened in Chess Experience 0.1.42. Find the cause and fix it.")).toBe(true);
    for (const t of ["What I was doing: importing", "Error: boom", "at f (src/app.ts:1:1)", "HTTP status: 500", "Response body: oops", "App version: 0.1.42 (build abc1234)", "TestAgent/1.0", "1. 10:00:00 Clicked", "Likely place: src/app.ts"]) expect(p).toContain(t);
    expect(p).not.toContain("key=1");
  });
  it("keeps only the last 10 actions", () => {
    for (let n = 0; n < 15; n++) recordAction(`a${n}`);
    const p = buildErrorPrompt({ happened: "x" }, { ...ctx, actions: Array.from({ length: 15 }, (_, n) => `a${n}`) });
    expect(p).toContain("10. a14"); expect(p).not.toContain("a4\n");
  });
});
