# Login fails with "Error 400: origin_mismatch"

## Asked
Fix the /chess Google login. Phone screenshot: "Access blocked: Authorization Error", "Error 400: origin_mismatch".

## Findings
- `worker/gate.ts` is correct. It loads Google Identity Services (`accounts.google.com/gsi/client`) and calls `google.accounts.id.initialize({ client_id })`, with the client id served from `/chess/_gate/config`.
- `origin_mismatch` is raised by Google before the page gets any callback: the page origin (scheme + host, no path) is not listed under "Authorized JavaScript origins" on the OAuth client whose id is in the `GOOGLE_CLIENT_ID` secret. No code change can fix that.

## Pending (owner, Google Cloud Console)
1. APIs & Services > Credentials > the OAuth 2.0 Web client used by `GOOGLE_CLIENT_ID`.
2. Authorized JavaScript origins: add `https://alderoberge.com` (and `https://www.alderoberge.com` if the site is opened with www). Origins have no path, no trailing slash.
3. Save, wait a few minutes, reload `https://alderoberge.com/chess/`.
4. Check that the `GOOGLE_CLIENT_ID` GitHub secret on this repo is the same client id as the Cards app (same console client, same origin list).

## Changelog line
None (no product change).
