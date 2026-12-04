# Studio: the creative desk (plan and status)

Direction: n0ise is where an idea starts before it is known to be a poster, a live visual or a 3D object. **Desk** collects and compares, **Studio** makes, **Graph** goes deeper, and it is the same project all the way through. One source of truth for artwork and effect settings. No parallel editor, second compositor or account system; reuse documents, artboards, workspace docking (`docs/STUDIO_WORKSPACES.md`), the renderer, Graph, the timeline and asset handoffs.

## Release 1: shipped in this PR

### A. Typing on a phone no longer moves the canvas
- **Cause (confirmed in emulation):** `layout()` refits whenever the artboard is "fitted" and the stage resizes. A keyboard-sized height change (and closing the inspector sheet when "Edit on canvas" starts) therefore refit and rezoomed the canvas. Measured before the fix with the iPhone 13 profile, fitted view, keyboard-sized viewport: **zoom 19% to 5%**, the board shrank from 209x371 to 52x92 px. A manually zoomed view kept its zoom but its pan jumped.
- **Fix** (`studio-app/app.js`: `layout`, `startTextEdit`, `keepCaretVisible`, `finishTextEdit`, `positionTextEdit`):
  - While the inline editor is open, `layout()` does not refit or rezoom on height changes. A width change (rotation) refits once.
  - If the caret would sit under the keyboard (`visualViewport`), the canvas pans only as far as needed (14 px margin) and zoom is never touched. It follows `visualViewport` resize and scroll.
  - Closing or cancelling puts the pre-edit pan back (a fitted view refits to the space that exists now), unless the person zoomed meanwhile.
  - The editor field keeps a real font size of at least 16 px and is shrunk with a transform, so iOS does not page-zoom on focus. Browser accessibility zoom is untouched (no viewport meta change).
- **After**, same four scenarios: zoom stays 19% (fitted) and 39% (zoomed) through open, keyboard-sized resize, typing and close; `visualViewport.scale` stays 1; the caret stays above the keyboard edge; Fit, pinch and rotation still work. Test: `studio-app/test/text-keyboard.cjs` (`MEASURE=1` prints the table without asserting).
- **Not verified: real iPhone Safari.** No device is available here. The keyboard is stood in for by shrinking the Chromium viewport (what a layout-resizing keyboard does). iOS Safari does not resize the layout viewport; it scrolls the page to reveal the field, and that path (plus `visualViewport.offsetTop` drift) is untested. `studio-app.html` still carries `maximum-scale=1,user-scalable=no`; it was left alone on purpose and should be reviewed on a device.

### B. Grain, and Clip to Layer
- **Grain** is a catalogue adjustment in `studio-app/adjust.js` (`grain`, group Stylise), so the Layers inspector and Graph read **one definition** and give the same pixels (the existing "Graph == Layers" test covers it). Controls: Amount, Size (artboard px), Colour (0 = monochrome), Blend (Normal, Overlay, Soft light), Seed. Sliders plus exact entry; one drag is one undo (the shared control path). The pattern is an integer hash of (cell, seed, channel), so it is deterministic, needs no trig, and is resolution independent: a 1x and a 2x render show the same grain. It is a new CPU adjustment, not a reuse of the GPU `Film Grain` operator in `effects.mjs`: that one belongs to the per-layer effect chain on the Effects page and has no clipping or catalogue entry.
- **Reachable from:** Inspector **Add grain** on any picture layer (adds the layer directly above it, clipped to it); Image > Adjustments > Stylise > Grain; Layer > Add grain to selected layer.
- **Clip to Layer:** an adjustment layer carries `clip: <layer id>` (`document.js`: `clipState`, `clipRefusal`). The effect is masked by the target's alpha (partial alpha gives proportional effect), drawn in `render.js` in the same pass, so preview, PNG export and SVG export (which already rasterises when an adjustment is present) agree.
  - Show the target: the layer row reads "clipped to Photo" with a marker, the target row is outlined, the target is outlined on the canvas while the grain is selected, and the Inspector names it.
  - Set it: Inspector **Clip to layer** menu and **Clip to layer below / Release clip** button (touch and desktop); desktop **Option-click** on an adjustment row toggles clip to the layer below. A drag-between-rows gesture was not built; Option-click on the row is the shortcut.
  - Stable id: reordering never retargets. Duplicating a target together with its grain re-links the copy to the copy.
  - Hidden target (or hidden group, zero opacity, outside its time range): the clipped adjustment shows nothing. Deleted target: shows nothing, the row says "clip target deleted", the Inspector says to choose another layer or release; undo restores everything.
  - Refused: an adjustment, a group, an effect layer, itself, a missing layer. An adjustment can never be a target, so no cycle can exist; a hand-edited file that points at an adjustment is treated as missing at render time.
- **Limits:** clipping masks by the target's own pixels, not its opacity slider or blend mode. Grain is a CPU pass at render resolution (not profiled). **"Show in Graph" was not built:** the Graph editor still edits per-layer effect chains and procedural graphs, not adjustment layers, so a bridge is its own change (see Release 2 prerequisites). Layers and Graph share the effect definition, but an adjustment layer is not yet visible as a node.

### Verification (Release 1)
| Check | Result |
|---|---|
| `npm run test:models` | 124 pass, 0 fail (adds Grain determinism, seed, scale independence, alpha, blend modes, normalisation; Clip state, refusals, reorder, load) |
| `studio-app/test/grain-clip.cjs` (desktop + iPhone 13 emulation) | pass: grain only inside the photo, background and title untouched, transparent band untouched, half-alpha gets less, same seed byte-identical, one drag one undo, exact entry, blends, reorder, hidden/deleted, save and reopen, old project unchanged |
| `studio-app/test/text-keyboard.cjs` (iPhone 13 emulation) | pass (see above), plus 16 px editor font and rotation |
| `plugins.cjs`, `workspace.cjs` | pass |
| `fundamentals.cjs` | **fails at line 76 on `main` as well** (Hold-to-compare, desktop mouse); unchanged by this work |
| `integration.cjs` | pre-existing failure at line 249, not re-run for this change |
| Real iPhone Safari | **not tested** |

Screenshots (emulated iPhone 13): `docs/ui/studio-desk/` (before, zoomed, typing with a keyboard-sized viewport, grain controls, grain clipped to the photo). Regenerate with `studio-app/test/shot-r1.cjs`.

## Release 2: not started in this PR
Order, smallest first. Build on `adjust.js` definitions, `document.js` and the workspace layout.
1. **Save Look.** A look is a named, versioned data recipe in the project (`doc.looks[]`: `{id, name, version, params}`), never in localStorage only. Applying creates an adjustment layer with `look:{id,version}` and shared settings linked to the recipe; `clip` stays local to the layer. Editing the recipe updates every linked layer in one undo step. **Make Independent** copies the recipe's params into the layer and drops the link, appearance unchanged. Start with one look (the grain setup) and one named palette (`doc.swatches` already exists).
2. **Desk v1.** A pannable, zoomable overview inside the project. Cards: reference image, note, swatch, and *artboard previews* that reference artboard ids (no duplicate layer trees). Tap focuses the real artboard and returns to the same Desk position. Previews are small cached bitmaps keyed by an artboard signature, refreshed only when that artboard changes, rendered one at a time with the single existing renderer. Desk-only content lives in its own `doc.desk` collection and is skipped by every exporter unless a card is explicitly placed. Use workspace focus, minimise and restore for panels; phones use cards and sheets, no floating windows. Sample Palette from a reference reuses `palette.js`. "Preview the same look on two images" renders the recipe on two small stills.
3. Prerequisite for "Show in Graph": expose an adjustment layer as a node in the Graph view that edits the same params object.

## Release 3: plan only
- **Keep That Move.** Record a dragged numeric control into an editable curve. Capture `(time, value)` samples while the pointer is down, simplify them, write keyframes to the existing timeline model (`motion.js`) and the Graph keyframe node so both show one curve. Trim, loop, and one undo step for the whole recording. Needs a common animatable-param address (`layerId.paramKey`), which stable layer ids already allow.
- **Keep one thing from a variation.** Variations are design API revisions (`docs/design-api.md`, revision checks). Keep = copy one layer (or one param) from variation B into the current revision by stable layer id, rejecting if the base revision moved.
- **One shape as print mark, live video mask and 3D tube.** One vector layer id feeds three consumers: export (vector), the mask port in Graph (`layermask` already rasterises a layer), and the 3D path-tube handoff (`lab-path-tube.cjs`). The video-mask and 3D uses fall back to **Freeze Frame**: a stored still of the last good render, so a document opens and exports without the live source.

## Foundations: plan only
- Typography: width, tracking, leading and overflow checks as audit rules next to `audit()` in `app.js` (`text_outside` and `text_tight` exist).
- Export preflight: missing fonts (`StudioFonts` load state), low effective resolution (image px against placed size and export size), bleed. Report before export, never block.
- Soft proof: add an ICC-profile-aware soft proof before any CMYK promise. Studio is sRGB only today and says so; keep saying so.
- Keep the existing CLI/MCP stack in `docs/design-api.md`; add a no-key fixture run through real ChatGPT Work to preview, revise the headline, open in Studio. No second backend.
