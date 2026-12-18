# Backlog (ranked)

1. Playwright smoke test across pages, phone and desktop, fail on console errors (OPEN.md). Effort: medium. Risk: low.
2. Decide: should DMX offline show a notice? (scene/dmx.ts `catch { /* offline */ }`). Needs Alex's product call.
3. chess/analysis.ts: worker failures already reported; check the PV `catch { break; }` is fine as-is.
4. Fix GLTFLoader ineffective dynamic import warning in the build (src/ui/panels.ts vs src/hand/rig.ts). Effort: low.
5. Add `tmp/` to .gitignore (AGENTS.md rule 9), missing today.
6. Storage-failure toasts (viewSettings.ts console.warn on save). Low value; leave silent unless users lose settings.
