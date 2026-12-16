# Brand page logotype downloads
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-16 17:20 (local)
- **Finished at:** 2026-12-16 17:35

## Asked
On /brand, offer the logotype (the name "Chess XP" in the project font) for download, not only the icon: SVG, PNG transparent, PNG on a background.

## Plan
- [x] public/logotype.svg, Logotype section, PNG buttons
- [x] changelog line
- [x] checks pass; committed; on `main`

## Decisions
- PNGs are drawn in the browser on a canvas with Chakra Petch 700 (an SVG loaded as an image cannot use page fonts), so no binary is stored.
- The SVG keeps live text (font-family Chakra Petch), so it needs the font installed outside the site.

## Files touched
- `brand/index.html`, `src/brandDownload.ts`, `src/brandPage.ts`, `public/logotype.svg`, `CHANGELOG.md`, `handoffs/LOG.md`

## Changelog line
"The /brand page now has a Logotype section..." (2026-12-16)

## Retro
- **Duration:** 15
- **Verified how:** one render (tmp/brand-logotype.png); both PNG buttons produced blobs.
- **Wasted time on:** nothing
- **Faster next time:** n/a
- **Perfect?** No: SVG text is not outlined, and the on-light logotype variant is not offered.
- **Follow-up:** none
