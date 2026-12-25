# South Africa / RotOS phone icon refresh

**Original 16-app art pack. No game files, app handlers, runtime, interface layout, or save systems changed.** This is a visual-only handoff for the game agent.

## Reference

Audited main commit `c068f46e5d7d7f5102161f898ece4f95a0faa88e` of `anticalvin/newn0ise`. The current phone is not a set of DOM/SVG app assets: the shared RotOS canvas toolkit owns `APPS`, `DOCK`, the legacy `ICONS` navigation glyphs, and `Kit.appIcon(id, x, y, r)` in `src/core/phone/kit.js`. `src/core/phone/os.js` draws the 360 × 720 logical canvas and registers pointer/controller focus in that same pass. Open gameplay PR #439 was checked: its head `e56bb82d24dfd6680215b97064c82ac3c0d75c73` changed no phone-specific paths. Check latest source again when integrating.

The current identity is genuinely appealing—circular colour gradients, soft top-left highlight and glass shelf. Rather than replacing it with a generic app grid, we kept brand names, colour families, circle silhouette and positions, then redesigned the small line marks into heavier, bespoke, two-tone shapes with meaningful negative space. Each remains recognisable at the phone's 24–58 logical-pixel placements. Photos becomes stacked colour photo prints, Pulse gets its own waveform, Reminders becomes a literal checklist, Motör and Lift use distinct hatchback and minibus fronts, and the wayfinding/map symbols differ.

## Files

- `icons/*.svg`: all 16 independent editable 64 × 64 artboards, original vectors with transparent corners, no external imagery, text/font dependencies, or remote requests.
- `manifest.json`: precise ID/name/original and refreshed palette/path data, source reference, and geometry contract. IDs are unchanged.
- `rotos-icon-art.mjs`: a self-contained **candidate** drawing function using cached Path2D objects. A coding agent may use this instead of image fetch/decode; it is not applied anywhere.
- `previews/rotos-phone-comparison.png`: simulated home screen at the exact canvas dimensions, original marks reconstructed from their actual Path2D data versus the new art on unchanged Tidal and Ink wallpapers. Illustrative widget values, not runtime screenshots.
- `previews/rotos-icon-contact.png`: every app's before/after plus 24px on both dark and light rows.
- `previews/rotos-scale-proof.png`: 24/32/58 logical pixel scale proof. Editable SVG counterparts included.
- `make-icons.py`, `VALIDATION.json`: repeatable authoring/rendering checks and scoped numeric results.
- `canvas-structure-test.mjs`, `canvas-proof.html`: standalone mocked-context test and unexecuted browser fixture; neither touches game files.

## Integration

1. Keep existing `APPS` IDs, names, order, the four dock IDs, `Kit.glyph()`, and existing `ICONS` navigation/actions. Do not replace `glyph()`: these are separate line icons used by buttons, weather, controls and interaction rows.
2. Only route `Kit.appIcon(id,x,y,r)` through `drawAppIconArt(this.g,id,x,y,r)` from the candidate module. The art must retain unknown-ID Settings fallback, 64-unit geometry scale (`2r/64`), caller's press bounce and the existing badge drawn by PhoneOS. All actual app registry and handlers remain exactly as they are. The camera full-screen route must still work.
3. Preserve home/dock r=29, row r=16, lock notification r=13, banner r=15, widget and switcher r=12, and larger snapshot fallback r=30. No per-frame image decoding or network fetch. The candidate caches path geometry lazily and saves/restores context state; the inherited drop shadow applies only to the circular plate.
4. Keep labels, focus ordering, hit boxes (78 × 84 on home), badges, page stack, accessibility text/settings, lock-screen/switcher input and game action isolation. Do not add new apps or rearrange the existing grid.
5. Run the existing `node tools/core-smoke.mjs phone:` suite after any integration. It already verifies all 16 app IDs on home, app navigation, lock/gestures and controller/pointer interaction. Compare actual runtime screenshots in both themes, wallpapers and access modes, widgets/switcher/notifications, pressed and badged states. Check all 16 on a controller/keyboard and touch. Do not claim runtime verification from this art-only pack.

## Quality gates completed

16 SVGs — 48/48 independent SVG raster size/alpha checks at 24, 32 and 58 pixels; no external assets. The major ink colour measured against both gradient endpoints remains 3.64–7.58:1 (not an exhaustive WCAG assertion). Actual composite contact sheet and phone comparison visually reviewed. The most delicate accents are purposely secondary, leaving a readable main silhouette when reduced. Canvas candidate passed 51 mocked-context draw/structure cases and Node syntax check. A standalone browser fixture is included but the installed Chromium wrapper has no executable; browser/runtime Canvas execution remains for the integration agent.
