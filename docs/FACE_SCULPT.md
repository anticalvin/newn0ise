# Face Sculpt (slice 1 of Character Builder × Material Creator)

Audited against main at `53241a9` (after PRs #68 lights, #69 garments, #70 cloth). Everything below was read in code or measured in headless Chromium with software GL. **None of it is real-device testing.**

## Section 0: Keep / Fix / Build

| Area | State on main | Call |
|---|---|---|
| Rig, ~560 shape targets, expressions, fitted hair/clothes/lashes, GLB export, `.n0character`, Core hand-off (`src/human.js`) | Shipped, rig fixes in place, `H.apply()` already coalesces calls and re-runs on the latest state | **Keep**, untouched |
| Face tab (`src/figure.js`) | A flat list of ~40 sliders plus a searchable "all morphs" list. No pointing at the model, no region framing, no before/after, no per-region reset beyond the all-morphs list | **Build** Face Sculpt (this PR) |
| Undo (`touch()`) | Snapshots at most once per 700 ms, so a long drag becomes several steps and two quick edits merge into one | **Fix** for sculpt edits (`edit.begin/end`: a gesture is exactly one step). Other tabs unchanged |
| Portrait look | One generic studio rig, flat skin colour or CC0 skin texture, procedural eyeball with no catchlight work | **Build** (not in this PR, see below) |
| Hair | Fitted cards + experimental CPU strand ponytail | **Build** (later slice) |
| Materials (`matstudio.js`, `matpaint.js`, `nodemat.js`) | Physical shader, paint, graph; Poly Haven loader requests diffuse/normal/roughness/metal, no authored height | **Build** in slice 2 |
| Garments, cloth, fabric, 3D lights (PRs #69, #70, #68) | Shipped and tested | **Keep**; Wear Garment from Character Builder and shared fabric are slice 3 |
| 3D → Studio hand-off | Single material per layer; "Update from 3D" not explicit | **Fix** in slice 3 |

Baseline screenshots (same two characters and the same imported `assets/models/human.glb`, fixed cameras) are in `docs/face-sculpt/baseline/`, produced by `studio-app/test/face-baseline.cjs`.

## What shipped in this slice

Face tab → **Sculpt face**. Pure client, no new assets, no dependency.

- **Tap a region** (jaw and chin, nose, eyes, brows) on the model, or pick it in the panel. The camera frames the region and remembers the view you had; **Done** or leaving the tab puts it back.
- **Two drag gestures per region**, locked to one axis after 8 px: ↔ and ↕. Drags only start on the selected region; a drag anywhere else still orbits; a tap elsewhere selects.

  | Region | ↔ | ↕ | Extra sliders |
  |---|---|---|---|
  | Jaw and chin | Jaw width | Chin height | Chin projection, Jaw drop, Chin cleft |
  | Nose | Nose width | Nose length | Projection, Bridge hump, Tip height, Nostril width |
  | Eyes | Eye spacing | Eye opening | Eye size, Outer corner, Eye bags |
  | Brows | Brow angle | Brow height | Brow ridge, Brow depth |

- Every gesture is a visible slider with an exact value (percent) for the **same** `H.S.detail` parameter the old Face tab uses, so saved looks, files, Core and GLB export are unchanged.
- **One undo step per gesture**: a drag, a slider drag, a key press, a typed value, and Reset region are each one step.
- **Keyboard**: focus the model, arrow keys move the region's two gesture parameters (5 points, Shift = 1); Escape leaves the region. Sliders and number boxes are native inputs.
- **Before / After** at a fixed camera (Before = the face as it was on entering the mode).
- **Front / three-quarter / profile** and **Neutral / Blink / Smile** previews.
- Sculpting borrows a neutral A-pose and neutral expression so the landmarks are stable. What is **saved and undone** while in the mode is still your own pose and expression; leaving restores both.
- Shape work is coalesced by the existing `H.apply()`; the last edit is committed once on release, and stale results are ignored by a token check before saving.

### Symmetry
All morphs used here are single symmetric morphs (one value moves both sides). The data has no independent left/right face shapes, so none are offered, and the panel says so rather than calling a mirrored edit asymmetry.

## Tests

`node studio-app/test/serve.cjs 8831 &` then
`PLAYWRIGHT_MODULE=… BASE=http://127.0.0.1:8831/ OUT=docs/face-sculpt node studio-app/test/face-sculpt.cjs`
(desktop 1280×800 and phone-sized 390×844 emulated viewports, plus an extremes/shots run). Also run `node tools/core-smoke.mjs` (character rig checks).

## Not in this PR (honest list)

- **Portrait benchmark rig, grazing-light setup, skin detail/roughness maps, scattering approximation, eye catchlights, long/curly groom**: not started. Skin maps need a licence and cost check before any asset is added.
- Body-proportion sculpting, art-directed starting identities, pose/outfit compatibility warnings.
- Real-device and frame-time budgets: only a headless software-GL rebuild timing is recorded.
- Face Sculpt does not add morphs; "independent sides" need new targets.

## Portrait look (second PR)

`src/portrait.js`, hooked in from `human.js` and `figure.js`. View tab → **Portrait look On/Off** switches back to the previous look for comparison; lighting presets **Portrait** (default) and **Grazing**.

- Skin: procedural, tileable pore / grain normal map and roughness variation, licence-free (generated in code). The tile is kept at 4.5 cm on every body by measuring metres-per-UV around the face on the live mesh.
- Subsurface: a restrained wrapped-diffuse term tinted toward red, scaled by the skin's own colour (less visible on dark skin), specular untouched. One uniform turns it off.
- Eyes: painted iris fibres, limbal ring, veined sclera, upper-lid shadow, no baked highlight. A wet cornea shell (additive, glossy) makes the catchlight from the real lights, so it stays put in the world as the eye turns. The shell is hidden during GLB export.
- Lights: Portrait = area-light soft key + small shadow key + cool kicker + fill, neutral tone mapping, dark backdrop. Grazing = one low hard side light. Both follow the eye position.
- Hair cards: alpha-to-coverage for cleaner edges. **No new groom** yet.

Compare: `docs/face-sculpt/portrait-compare.png` (3 skin tones; old | Portrait | Grazing; same camera). Test: `studio-app/test/portrait-compare.cjs` (switch off/on, tile scale, GLB without cornea, no page errors). Headless software GL only.

Known limits: hair is still the original cards; tee is the library's skin-tight tee; the scattering is an approximation tuned by eye on three tones, not measured; no real-device timing; `face-sculpt.cjs` camera-settle checks were flaky under heavier shading once (waits lengthened).
