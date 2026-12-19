/**
 * Google sign-in gate for a Worker on alderoberge.com. Same design as the Assembly Point Worker: the Google ID token is
 * verified server-side, only addresses in ALLOWED_EMAILS get a signed, HttpOnly session cookie, and nothing behind the gate
 * is served without it. It fails closed: with no client id, secret or allow list, nobody gets in.
 *
 * Shared by /chess and /cards: both Workers use the same SESSION_SECRET and a cookie scoped to the whole domain, so one
 * sign-in covers both. Keep the two copies of this file identical.
 */
export interface GateEnv {
  GOOGLE_CLIENT_ID?: string;
  /** Comma-separated Google account emails that may sign in. */
  ALLOWED_EMAILS?: string;
  /** Secret used to sign the session cookie (at least 32 random characters). */
  SESSION_SECRET?: string;
}
export interface GateOptions {
  /** URL prefix of the app, e.g. "/chess": the sign-in endpoints live under `${base}/_gate/`. */
  base: string;
  /** Name shown on the sign-in page. */
  app: string;
  /** Paths that stay reachable without a session because they have their own protection. */
  open?: (pathname: string) => boolean;
  /** Inline SVG of the app's logo mark, shown above the name. Trusted markup from the app's own code. */
  logo?: string;
  /** data:image/... URI of a tiny screenshot of the app (about 128 px wide), blurred behind the panel. */
  backdrop?: string;
  /** CSS colour of the glow under the logo, usually the logo's main colour at about 45% opacity. */
  accentShadow?: string;
}
interface Session {
  sub: string;
  email: string;
  name: string;
  exp: number;
}

const COOKIE = 'ap_gate';
const TTL_MS = 14 * 24 * 3600 * 1000;
const enc = new TextEncoder();

const b64u = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64u = (s: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hmacKey = (secret: string) =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
const allowed = (env: GateEnv): string[] =>
  (env.ALLOWED_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
const configured = (env: GateEnv): boolean =>
  !!(
    env.GOOGLE_CLIENT_ID &&
    env.SESSION_SECRET &&
    env.SESSION_SECRET.length >= 16 &&
    allowed(env).length
  );
const json = (data: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });
const cookieHeader = (value: string, maxAge: number): string =>
  `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

export async function signSession(
  env: GateEnv,
  user: { sub: string; email: string; name: string },
  now = Date.now(),
): Promise<string> {
  const body = b64u(enc.encode(JSON.stringify({ ...user, exp: now + TTL_MS })));
  const sig = await crypto.subtle.sign(
    'HMAC',
    await hmacKey(env.SESSION_SECRET || ''),
    enc.encode(body),
  );
  return `${body}.${b64u(sig)}`;
}

export async function readSession(env: GateEnv, request: Request): Promise<Session | null> {
  if (!configured(env)) return null;
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(request.headers.get('cookie') || '');
  if (!m) return null;
  const [body, sig] = m[1].split('.');
  if (!body || !sig) return null;
  try {
    if (
      !(await crypto.subtle.verify(
        'HMAC',
        await hmacKey(env.SESSION_SECRET as string),
        unb64u(sig),
        enc.encode(body),
      ))
    )
      return null;
    const s = JSON.parse(new TextDecoder().decode(unb64u(body))) as Session;
    // The allow list is checked on every request too, so removing an address locks it out at once.
    return s.exp > Date.now() && allowed(env).includes(s.email) ? s : null;
  } catch {
    return null;
  }
}

async function verifyGoogle(
  env: GateEnv,
  credential: string,
): Promise<{ sub: string; email: string; name: string } | null> {
  const r = await fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential),
  );
  if (!r.ok) return null;
  const t = (await r.json()) as Record<string, string>;
  const issOk = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (
    t.aud !== env.GOOGLE_CLIENT_ID ||
    !issOk ||
    String(t.email_verified) !== 'true' ||
    +t.exp * 1000 < Date.now()
  )
    return null;
  return { sub: t.sub, email: String(t.email).toLowerCase(), name: t.name || t.email };
}

/**
 * Styles of the sign-in page. Layers, back to front:
 * 1. `.backdrop`: a tiny screenshot of the app (opts.backdrop, about 128 px wide), stretched to the viewport and blurred.
 *    It is so small that no text or data survives, so it is safe to serve before sign-in, and it costs under 1 KB.
 *    It is scaled up 10% so the blur never shows a soft edge at the borders of the screen.
 * 2. `.shade`: a radial vignette that darkens the edges and keeps the centre readable.
 * 3. `main`: the panel with the logo, the app name and the Google button. Solid, not frosted: the backdrop is already blurred.
 */
const SIGN_IN_CSS = `
html, body { height: 100%; margin: 0; }
body {
  display: grid;
  place-items: center;
  background: #05060d;
  color: #eef1ff;
  font: 16px/1.5 Inter, "Segoe UI", system-ui, -apple-system, sans-serif;
  text-align: center;
  overflow: hidden;
}
.backdrop {
  position: fixed;
  inset: 0;
  background: #05060d center / cover no-repeat;
  filter: blur(14px) saturate(1.35) brightness(1.05);
  transform: scale(1.1);
}
.shade {
  position: fixed;
  inset: 0;
  background:
    radial-gradient(ellipse at center, rgba(5, 6, 13, 0.05) 0%, rgba(5, 6, 13, 0.45) 65%, rgba(5, 6, 13, 0.8) 100%);
}
main {
  position: relative;
  width: min(360px, calc(100vw - 40px));
  box-sizing: border-box;
  padding: 36px 28px 32px;
  border-radius: 24px;
  background: rgba(12, 14, 24, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.4);
  animation: rise 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.logo {
  width: 76px;
  height: 76px;
  margin: 0 auto 18px;
  border-radius: 20px;
  box-shadow: 0 12px 32px var(--accent-shadow, rgba(79, 70, 229, 0.45));
}
.logo svg { display: block; width: 100%; height: 100%; }
h1 {
  margin: 0 0 26px;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
#btn { display: flex; justify-content: center; min-height: 44px; }
#msg { margin-top: 14px; color: #ff9b9b; font-size: 14px; }
#msg:empty { display: none; }
@keyframes rise {
  from { opacity: 0; transform: translateY(12px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) { main { animation: none; } }
`;

/** Escapes text for HTML: the app name is set by our own code, but it is cheap to be safe. */
const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

function signInPage(opts: GateOptions, method: string): Response {
  const base = JSON.stringify(opts.base);
  const app = escapeHtml(opts.app);
  // Only a data: URI is accepted for the backdrop, so a stray value can never break out of the style attribute.
  const backdropStyle = opts.backdrop?.startsWith('data:image/')
    ? ` style="background-image:url('${opts.backdrop}')"`
    : '';
  const accentStyle = opts.accentShadow
    ? ` style="--accent-shadow:${escapeHtml(opts.accentShadow)}"`
    : '';
  const logo = opts.logo ? `<div class="logo"${accentStyle}>${opts.logo}</div>` : '';
  // The favicon is the same logo, inlined: /favicon.ico sits behind the gate, so a signed-out tab would show none.
  const favicon = opts.logo
    ? `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(opts.logo)}">`
    : '';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#05060d">
${favicon}
<title>${app} · Sign in</title>
<style>${SIGN_IN_CSS}</style>
</head>
<body>
<div class="backdrop"${backdropStyle}></div>
<div class="shade"></div>
<main>
  ${logo}
  <h1>${app}</h1>
  <div id="btn"></div>
  <div id="msg" role="alert"></div>
</main>
<script>
const base = ${base};
const fr = /^fr/i.test(navigator.language || '');
const $ = (id) => document.getElementById(id);
if (fr) {
  document.documentElement.lang = 'fr';
  document.title = ${JSON.stringify(opts.app)} + ' · Connexion';
}
const say = (en, f) => { $('msg').textContent = fr ? f : en; };
(async () => {
  let cfg;
  try {
    cfg = await (await fetch(base + '/_gate/config')).json();
  } catch {
    say('Could not reach the server.', 'Serveur injoignable.');
    return;
  }
  if (!cfg.clientId) {
    say('Sign-in is not configured yet.', "La connexion n'est pas encore configurée.");
    return;
  }
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.onerror = () => say('Google sign-in could not load.', 'Google Sign-In ne se charge pas.');
  script.onload = () => {
    google.accounts.id.initialize({
      client_id: cfg.clientId,
      callback: async ({ credential }) => {
        const r = await fetch(base + '/_gate/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-ap': '1' },
          body: JSON.stringify({ credential }),
        });
        if (r.ok) location.reload();
        else if (r.status === 403) say('This Google account is not allowed.', "Ce compte Google n'est pas autorisé.");
        else say('Sign-in failed.', 'La connexion a échoué.');
      },
    });
    // The button follows the browser language; "pill" and "filled_black" match the dark panel.
    google.accounts.id.renderButton($('btn'), {
      theme: 'filled_black',
      size: 'large',
      shape: 'pill',
      text: 'signin_with',
      width: 260,
      locale: fr ? 'fr' : 'en',
    });
  };
  document.head.append(script);
})();
</script>
</body>
</html>`;
  return new Response(method === 'HEAD' ? null : html, {
    status: 401,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

/**
 * Call first in the Worker's fetch. Returns a Response to send (sign-in page, 401, or a sign-in/out endpoint), or null when
 * the request may continue (signed in, or an `open` path). Sets nothing on the continuing request: pass it on unchanged.
 */
export async function gate(
  request: Request,
  env: GateEnv,
  opts: GateOptions,
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === `${opts.base}/_gate/config`)
    return json({ clientId: configured(env) ? env.GOOGLE_CLIENT_ID : '' });
  if (path === `${opts.base}/_gate/login` && request.method === 'POST') {
    if (!configured(env)) return json({ error: 'sign-in is not configured' }, 503);
    if (request.headers.get('x-ap') !== '1') return json({ error: 'bad request' }, 400); // browsers cannot send this cross-site without a preflight
    const { credential } = (await request.json().catch(() => ({}))) as { credential?: string };
    const user = credential ? await verifyGoogle(env, credential) : null;
    if (!user) return json({ error: 'invalid Google credential' }, 401);
    if (!allowed(env).includes(user.email))
      return json({ error: 'this account is not allowed' }, 403);
    return json({ ok: true }, 200, {
      'set-cookie': cookieHeader(await signSession(env, user), TTL_MS / 1000),
    });
  }
  if (path === `${opts.base}/_gate/logout` && request.method === 'POST')
    return json({ ok: true }, 200, { 'set-cookie': cookieHeader('', 0) });
  if (opts.open?.(path)) return null;
  if (await readSession(env, request)) return null;
  const wantsPage =
    (request.method === 'GET' || request.method === 'HEAD') &&
    (request.headers.get('accept') || '').includes('text/html');
  return wantsPage ? signInPage(opts, request.method) : json({ error: 'unauthorized' }, 401);
}
