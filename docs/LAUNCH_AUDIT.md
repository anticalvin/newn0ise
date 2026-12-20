# Launch audit

Date: 2026-12-20. Scope of this pass: the live site (n0ise.art) fetched over HTTPS, the entrance page in a desktop browser, and the repo. It is a first pass, not a full QA: nothing here was tested on a real iPhone, Safari or Firefox.

## Checked and fine
- HTTPS is enforced and the certificate is approved (GitHub Pages API: `https_enforced: true`, `cname: n0ise.art`).
- Every launcher page returns 200 on its clean URL: `/`, `/hub`, `/studio`, `/effects`, `/lab`, `/3d`, `/board`, `/core`, `/character`, `/nodes`, `/human`, `/desktop`, `/agents`, `/n0world`, `/offline`, plus `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `favicon.ico`, `icon.svg`.
- Entrance page: the room loads from "Enter", the tools links resolve, "Remember my choice" is still wired.

## Blockers
None found in this pass.

## Should fix
1. **Weight.** `assets/core.js` is 5.4 MB, `studio.js` 1.6 MB, `room.js` 1.0 MB. Core should be split or lazy-loaded so the Core landing page stays light; measure real transfer size (gzip/brotli) before choosing.
2. **Entrance is desktop-only.** `index.html` sends phones straight to `hub.html` (inline script at the top). That is fine as a product choice, but it means the room is only reachable on a phone through `?room`. Decide whether phones should get the entrance too.
3. **`index.html` is 108 KB** with inline CSS and scripts (three stacked entrance style blocks, now four). Move entrance CSS into one file and delete the superseded blocks.
4. **Meta description** on the home page described only the room. Updated in this PR.
5. **Browser coverage.** Safari, Firefox, a real iPhone and a small Android are untested for Studio, 3D and the room. Run the Playwright mobile suite from `CLAUDE.md`-style checks on WebKit before announcing.
6. **Agent plugin server** (`agent/`) is not deployed; the plugin docs describe a hosted URL that does not exist yet.

## Polish
- Studio lock and artboard fixes shipped (#265, #266); keyboard and pinch paths still need a physical device.
- Duplicate `case 'grab'` in `src/core/fx.js` (esbuild warning on every build).

## Entrance redesign (this PR)
Two inverted halves on a hairline grid, one accent (signal orange, used only for numerals, the status square, focus rings and the BETA tag), sentence-case type, outlined buttons, a real tool index with links, honest copy. Removed the lime fill, heavy uppercase display type, scanline/CRT filter on the room photo and the ink-reveal hover.
