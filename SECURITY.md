# Security Policy

## Supported versions

Only the latest version on the `main` branch is supported. Fixes are not backported.

## Reporting a vulnerability

Please report security issues privately, not in public issues or pull requests.

Use GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**.

Include, where possible:

- A description of the issue and its impact.
- Steps to reproduce, or a proof of concept.
- The affected file, version, or commit.

You can expect an acknowledgement within a few days. We will keep you informed while the issue is investigated and fixed, and will credit you in the release notes if you wish.

## Scope and notes

- Chess runs in the browser and, with the optional Cloudflare Worker, on your own Cloudflare account. Keys and tokens belong in Cloudflare secrets or the ignored `.dev.vars` file, never in the repository.
- Do not include real API keys, tokens, or personal data in a report.

## Content security policy

The Worker sends the policy in `worker/csp.ts` with every response: scripts only from this site, the pinned MediaPipe and Tesseract packages, Google Analytics and Google sign-in, and two inline scripts allowed by hash. `worker/csp.test.ts` fails when a package version or an inline script changes without the policy.

## Recovery and logs

- **Logs:** the Worker has Cloudflare Workers Logs turned on (`observability` in `wrangler.jsonc`): Cloudflare dashboard, Workers, `chess-experience`, Logs. Each request shows its status, so a burst of 401, 403 or 429 answers is visible there.
- **Code and config:** everything is in this repository. A bad release is undone with `npx wrangler rollback` (previous version) or by reverting the commit on `main`, which redeploys through CI.
- **What is stored:** the OpenAI and ElevenLabs keys (Worker secrets, or the `KEYS` KV namespace when saved from the setup page) and the phone-bridge rooms (Durable Objects, short-lived game state). There is no user database. The Worker holds no copy that is not reproducible: lose the KV namespace and re-enter the keys.
- **A leaked key:** revoke it at the provider, run `npx wrangler secret put OPENAI_API_KEY` (or `ELEVENLABS_API_KEY`) with the new one, and clear any saved copy with a `PUT /chess/api/keys` that sends an empty value. The sign-in session secret is `SESSION_SECRET`: changing it signs everyone out.
- **Locked out or abuse:** remove an address from `ALLOWED_EMAILS` (checked on every request, so it takes effect at once), or lower `RATE_PER_MIN` and `DAILY_LIMIT` in `wrangler.jsonc` and deploy.
