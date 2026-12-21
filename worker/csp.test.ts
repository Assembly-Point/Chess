// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CDN_SCRIPTS, CSP, INLINE_SCRIPT_HASHES } from "./csp";
import worker, { type Env } from "./index";

/** Inline, executable scripts only (no src, no type such as JSON-LD), hashed the way a browser does (LF line ends). */
const inlineHashes = (html: string) =>
  [...html.replace(/\r\n/g, "\n").matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `sha256-${createHash("sha256").update(m[1]!).digest("base64")}`);
const version = (name: string) => (JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8")) as { version: string }).version;
const env: Env = {
  KEYS: { get: async () => null, put: async () => {}, delete: async () => {} },
  ASSETS: { fetch: async () => new Response("asset") },
  GOOGLE_CLIENT_ID: "cid", ALLOWED_EMAILS: "me@example.test", SESSION_SECRET: "x".repeat(32),
};

describe("content security policy", () => {
  it("allows exactly the inline scripts that are served", async () => {
    const signIn = await (await worker.fetch(new Request("https://alderoberge.com/chess/tools", { headers: { accept: "text/html" } }), env)).text();
    const pages = ["index.html", "brand/index.html", "changelog/index.html", "settings/index.html", "status/index.html"].map((p) => readFileSync(p, "utf8"));
    expect([...pages, signIn].flatMap(inlineHashes)).toEqual(INLINE_SCRIPT_HASHES);
  });

  it("pins the CDN packages to the installed versions", () => {
    expect(CDN_SCRIPTS).toEqual([
      `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${version("@mediapipe/tasks-vision")}/`,
      `https://cdn.jsdelivr.net/npm/tesseract.js@v${version("tesseract.js")}/`,
      `https://cdn.jsdelivr.net/npm/tesseract.js-core@v${version("tesseract.js-core")}/`,
    ]);
  });

  it("is sent with responses and never allows inline or eval scripts", async () => {
    const res = await worker.fetch(new Request("https://alderoberge.com/chess/api/health"), env);
    expect(res.headers.get("content-security-policy")).toBe(CSP);
    const script = CSP.split("; ").find((d) => d.startsWith("script-src"))!.split(" ");
    for (const bad of ["'unsafe-inline'", "'unsafe-eval'", "https:", "*", "data:", "blob:"]) expect(script).not.toContain(bad);
  });
});
