# Iteration 3
Added: scripts/smoke-pages.cjs. Loads 5 public pages at phone (390) and desktop (1280) sizes, fails on uncaught errors, console errors, and HTTP errors.
Ignores one preview-only pair: /chess/remote/host/session 404 and its JSON parse error. That endpoint lives in the Worker (worker/bridge.ts), not in vite preview.
Verified: 10/10 page loads clean on vite preview. Negative control: a dead base URL is reported as a failure.
Screenshot: .overnight/runs/brand-phone.png (390 px, 2x), brand page renders with logotype cards.
Not verified: the script's exit code on failure was not checked (only that it prints failures).
