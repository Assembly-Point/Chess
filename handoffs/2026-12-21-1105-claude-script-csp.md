# Script content security policy

- **Agent:** claude (Sonnet 5.5)

## Asked
Close the last open security check (headers): the Worker had no script-src policy.

## Plan
- [x] Policy in worker/csp.ts, sent on every response, with tests
- [x] Browser run against wrangler dev (headless Edge, signed out and signed in)
- [x] Deploy and probe the live site

## Decisions
- Inline scripts by hash; jsDelivr limited to the three pinned package paths; no 'unsafe-inline' or 'unsafe-eval' for scripts.
- connect-src allows any https and wss host: the VoiceStudio, YACHT and DMX addresses are chosen by the user.
- No changelog line: nothing a player would notice.

## Files touched
worker/csp.ts, worker/csp.test.ts, worker/index.ts, SECURITY.md

## Retro
- **Verified how:** vitest worker/, tsc; Stockfish, MediaPipe, Tesseract, neural worker, sign-in page, pages and projector window under the policy with no violation; injected inline, handler, data: and foreign CDN scripts blocked.
- **Perfect?** yes.
- **Follow-up:** phone crop noted in OPEN.md.
