// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "./index";
import { signSession } from "./gate";

const env = (over: Partial<Env> = {}): Env => ({
  KEYS: { get: async () => null, put: async () => {}, delete: async () => {} },
  ASSETS: { fetch: async () => new Response("asset", { headers: { "content-type": "text/plain" } }) },
  GOOGLE_CLIENT_ID: "cid", ALLOWED_EMAILS: "me@example.test", SESSION_SECRET: "x".repeat(32),
  ...over,
});
const get = (path: string, headers: Record<string, string> = {}, e = env()) =>
  worker.fetch(new Request(`https://alderoberge.com${path}`, { headers }), e);

describe("CORS", () => {
  it("echoes an allow-listed Origin and never a foreign one, and never uses *", async () => {
    const ok = await get("/chess/api/health", { Origin: "https://alderoberge.com" });
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://alderoberge.com");
    for (const origin of ["https://evil.example", "https://alderoberge.com.evil.example", "null", "not a url"]) {
      const res = await get("/chess/api/health", { Origin: origin });
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
    }
    expect((await get("/chess/api/health")).headers.get("access-control-allow-origin")).toBeNull();
  });

  it("answers a preflight from a foreign Origin with 403 and no CORS grant", async () => {
    const res = await worker.fetch(new Request("https://alderoberge.com/chess/api/openai/models", { method: "OPTIONS", headers: { Origin: "https://evil.example" } }), env());
    // Signed out the gate answers first (401); either way the foreign Origin is refused and granted nothing.
    expect([401, 403]).toContain(res.status);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});

describe("security headers", () => {
  it("are on the sign-in page, JSON errors and served assets", async () => {
    const responses = [
      await get("/chess/settings", { accept: "text/html" }),
      await get("/chess/api/openai/models"),
      await get("/chess/api/health"),
      await get("/chess/remote/api/state?code=no"),
    ];
    for (const res of responses) {
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
      expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
      expect(res.headers.get("strict-transport-security")).toContain("max-age=");
    }
  });
});

describe("join-code guessing", () => {
  it("is throttled per IP, so a 6-digit code cannot be brute-forced by polling", async () => {
    const e = env({ BRIDGE: { idFromName: (n: string) => n, get: () => ({ fetch: async () => new Response('{"error":"Wrong join code"}', { status: 401 }) }) } });
    const guess = (code: number, ip: string) => get(`/chess/remote/api/state?code=${String(code).padStart(6, "0")}`, { "CF-Connecting-IP": ip }, e);
    const statuses: number[] = [];
    for (let i = 0; i < 25; i++) statuses.push((await guess(100000 + i, "9.9.9.9")).status);
    expect(statuses).toEqual([...Array(20).fill(401), ...Array(5).fill(429)]);
    expect((await guess(100099, "8.8.8.8")).status).toBe(401); // another IP is not affected
  });
});

describe("Google sign-in", () => {
  const login = (e: Env, body: unknown, headers: Record<string, string> = { "x-ap": "1" }) =>
    worker.fetch(new Request("https://alderoberge.com/chess/_gate/login", { method: "POST", headers, body: JSON.stringify(body) }), e);
  const google = (claims: Record<string, unknown>) => vi.stubGlobal("fetch", async () => new Response(JSON.stringify(claims)));
  const good = { aud: "cid", iss: "https://accounts.google.com", email_verified: "true", exp: String(Math.floor(Date.now() / 1000) + 600), sub: "1", email: "Me@Example.test", name: "Me" };
  afterEach(() => vi.unstubAllGlobals());

  it("issues an HttpOnly Secure session only for a verified token for this client and an allow-listed address", async () => {
    google(good);
    const res = await login(env(), { credential: "token" });
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^ap_gate=.+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=\d+$/);
    // The cookie it issued opens the app.
    const page = await worker.fetch(new Request("https://alderoberge.com/chess/settings", { headers: { cookie: cookie.split(";")[0] } }), env());
    expect(page.status).toBe(200);
  });

  it("refuses another client id, an unverified email, an expired token, an unlisted address, and a missing x-ap header", async () => {
    for (const bad of [{ aud: "other" }, { email_verified: "false" }, { exp: String(Math.floor(Date.now() / 1000) - 5) }, { iss: "https://evil.example" }]) {
      google({ ...good, ...bad });
      const res = await login(env(), { credential: "token" });
      expect(res.status, JSON.stringify(bad)).toBe(401);
      expect(res.headers.get("set-cookie")).toBeNull();
    }
    google({ ...good, email: "stranger@example.test" });
    expect((await login(env(), { credential: "token" })).status).toBe(403);
    expect((await login(env(), { credential: "token" }, {})).status).toBe(400);
  });

  it("stays closed when the allow-list or the session secret is missing, and rejects tampered or expired sessions", async () => {
    google(good);
    expect((await login(env({ ALLOWED_EMAILS: "" }), { credential: "token" })).status).toBe(503);
    expect((await login(env({ SESSION_SECRET: "short" }), { credential: "token" })).status).toBe(503);
    const e = env();
    const cookie = `ap_gate=${await signSession(e, { sub: "1", email: "me@example.test", name: "Me" })}`;
    expect((await get("/chess/settings", { cookie }, e)).status).toBe(200);
    expect((await get("/chess/settings", { cookie: cookie.slice(0, -2) + "xx" }, e)).status).toBe(401);
    const old = `ap_gate=${await signSession(e, { sub: "1", email: "me@example.test", name: "Me" }, Date.now() - 15 * 24 * 3600 * 1000)}`;
    expect((await get("/chess/settings", { cookie: old }, e)).status).toBe(401);
    expect((await get("/chess/settings", { cookie }, env({ ALLOWED_EMAILS: "someone-else@example.test" }))).status).toBe(401);
  });
});
