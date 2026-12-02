# Studio UX pass: selection, silhouettes, colour instrument, inspector, n0body

Scope: 2D Studio (`studio-app.html`, `studio-app/`). The 3D `studio.html` is untouched. Acceptance: `node studio-app/test/ux.cjs` (desktop) and `node studio-app/test/ux.cjs --mobile` (390x844, touch); OKLCH maths: `node --test studio-app/test/chroma.test.cjs`. Screenshots before and after: `docs/ui/after-studio/`.

Bugs reproduced first: (1) panels deselected on press, (2) every tool reset to Select after one use. Both repro'd as described. (4) Nothing rebuilds the inspector during a colour drag in the old wheel either; now covered by a test. `studio-app/test/integration.cjs` already failed before this work (it waits for a "Metallic torus" dialog button that no longer exists); it now also runs `ux.cjs` first.

| Area | Status | Notes |
|---|---|---|
| Panels never clear selection | Working | The workspace-wide capture handler is gone. Clears only on empty-stage click with Select, Esc, Cmd/Ctrl+D, delete, artboard switch. |
| Sticky tools | Working | `afterUse()`; setting "Return to Select after drawing" in the Studio menu (default off). Crop commit and leaving point-edit still return to Select (modal). Esc, V or the Select tool return. |
| Pick-through | Working | Cmd/Ctrl-click under a drawing tool; on touch a "Select" button in the HUD that arms the next tap. HUD shows tool name and lock hint. Layers list always selects. |
| Silhouette hover/selection | Working | Shapes and paths use their own SVG path (`hover-fill`, `sel-edge`); text, images, procedure, chrome use a cached alpha mask on `#hl`. Transparent corners do not hover or hit (text allows 10px, images 3px of tolerance). Group box plus corner ticks for handles. |
| Hover on effect/look chains, blurred layers | Approximated | The mask is the layer before looks/effects, so a blurred layer hovers at its sharp shape. Gradient, video, 3D scene, procgraph fall back to their box. Hover from the layers list reuses the same silhouette. |
| Colour popover | Working | Shared `popover.js` (side-anchored, bottom sheet under 700px, first outside tap swallowed, Esc). Square + hue, wheel, HEX/RGB/HSL/OKLCH (gamut-mapped), eyedropper (native `EyeDropper`, else the picker tool), before/after, recent/project/document/photo swatches, harmony, contrast chip. Follows selection changes and closes if the new layer has no such field. |
| Alpha strip | Not applicable | The document model stores colours as hex; the popover says to use layer opacity. |
| Inspector | Working | Sticky header (type icon, name, lock, visibility), sections remembered per section, 150ms height transitions (off for reduced motion), scrub labels with Shift x10 / Alt x0.1, double-click label to type, proportion link, segmented blend. Document is collapsed while a layer is selected. |
| Toolbar tooltips, tool option HUD | Approximated | Native `title` tooltips with shortcuts (already present). Options stay in the tool palette; the HUD only carries name, lock hint and Select. |
| n0body | Working | `n0body.js` engine (specimen registry, `create/setMood/poke/setOptions/pause/resume/destroy/react`), `n0body-ui.js` widget. Moods, 5 print effects, grain/flow/relief, CRT, reverse ink, match theme, calm, reacts, show in inspector, save PNG; prefs in `n0ise.n0body.v1`. Pauses when the tab is hidden or the canvas is off screen/collapsed; reduced motion and Calm draw one frame per change; mini window ~12 fps, full ~25 fps. |
| n0body frame cost | Approximated | About 1.1 ms per frame in desktop Chromium (software rendering). Not measured on a phone, so the 2 ms budget is unverified there. |
| Mood reactions | Working | layer, near, gesture, save, export, deselect, delete, undo/redo, warning, motion; at most one change per 1.2 s; sleep after 90 s idle; manual mood choice disables reactions until IDLE. "Pointer near" and sleep wake were not covered by tests. |
| Light theme / 3D Studio mount | Planned | Studio is dark only, so Match theme means reverse ink. The module is page-independent but is not mounted in `studio.html`. |

Licences and dependencies: none added. OKLab matrices are the published constants of the colour space; n0body is the project's own work. Files: new `popover.js`, `n0body.js`, `n0body-ui.js`, `test/ux.cjs`, `test/chroma.test.cjs`; changed `app.js`, `chroma.js` (rewritten), `render.js` (exports `drawLayer`), `motion.js` (play/pause event), `style.css`, `studio-app.html`.

## n0body dock (update)

n0body is a square (up to 200 px, 132 px on phones) docked directly under the inspector header, not a 36 px circle. Beside it: its mood, one line that restates what it just saw ("Looking at Path.", "Ooh, #e9e5db.", "Switching tools."), and a Settings button that opens the same popover as before (moods, Disturb, print process, grain/flow/relief, CRT, reverse ink, pause, save PNG, Reacts, Calm, Show). It watches: layer added, selection, tool, colour commit, scrubbed transform, undo/redo, delete, save, export, render warnings, motion. Moods debounce to one change per 0.7 s; the caption updates every time. Reduced motion still draws one frame per change. Tests: `ux.cjs` (dock geometry, caption follows work).

See also [studio-graph.md](studio-graph.md) for the layers + graph poster slice.
