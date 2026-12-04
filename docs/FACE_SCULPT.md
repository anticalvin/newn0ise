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

## Portrait look and realism, phase 1 (this PR)

`src/portrait.js` (skin, zones, eyes), `src/wear.js` (cloth tee), hooks in `human.js` / `figure.js`. View tab: **Quality** Low / High / Cinematic, light presets **Portrait** (default) and **Grazing**. Outfit tab: **Cloth tee**.
Assumptions from the brief: desktop-first Cinematic with lighter mobile (phones default to High); procedural / CC0 only, no scan data. Everything below was checked in **headless Chromium with software GL only, not a real device**.

| | Status | What it is |
|---|---|---|
| Pore layers (irregular placement, grain, skin lines, cavity, per-layer distance fade) | **Working** | Dart-throwing pores with clustering, one RGBA tile, sampled in head-local metres (planar front + side), not UVs, so size is uniform |
| Zone masks (lips, lids, nose, cheeks, forehead, neck) and redness (nose tip, cheeks, ears, eye bags) | **Working** | Per-vertex, recomputed after every shape change; tested numerically |
| Pore size | **Approximated** | Spacing is 1.2 mm (real is about .5 to 1 mm) so pores read at portrait distance |
| Subsurface | **Approximated** | Wrapped diffuse tinted toward red, scaled by skin colour; tuned by eye on three tones, not measured |
| Eyes: refracted iris with parallax, limbal ring, veined warm sclera, upper-lid shadow, tear line, light-reactive pupil, catchlight from real lights | **Working** (tear line and parallax are shader approximations; no tear-film geometry, no caruncle) | Cornea shell is viewport-only and left out of GLB export |
| Scalp tint under hair | **Working** | Skin under the hair takes the hair colour so gaps show a dark scalp |
| Strand hair for every library hairstyle, strand eyebrows | **Working** (new) | Each hair is its own ribbon pair (about 16,000 hair + 2,300 brow strands in Cinematic, half that on High, none on Low), grown from the real scalp along the style's card shell, skinned to the rig, Kajiya-Kay style highlight, root-to-tip colour, per-strand tone, waves/coils/lock clumping per style. View tab: **Hair** Strands / Cards. Source: `src/strands.js` |
| Strand hair limits | **Approximated** | The card shell only guides silhouette and flow; strands are 0.8 to 1.1 mm ribbons (real hair is about 0.07 mm), so density is a look, not a count. No simulation, collision or swing; brow strands follow bones but not expression morphs until the next rebuild; GLB export and `.n0character` keep the cards; fringe ends are cut straight; braids are straight strands, not a weave |
| Soft hairline, baby hairs, peach fuzz | **Planned** |
| Studio HDRI + area lights | **Working** in Cinematic | Poly Haven `studio_small_09` (CC0), fetched on demand, falls back to the room environment offline; soft area key, strip light for rectangular catchlights |
| Cloth tee (replaces the skin-tight body-cut top) | **Working** | Same engine as the 3D Garments tab (`garment.js`, `cloth.js`, `fabric.js`): measured tee fitted to the body, cloth-draped, re-drapes on body or pose change, 8 fabrics, 3 fits. State in `H.S.wear` |
| Cloth tee | **Updated** | Hem length is now .37 x stature (hip), crew neckline 15 cm wide, 7 cm deep, with a sewn rib collar: a closed skinned tube that follows the cloth's neck edge and is rebuilt on every drape |
| Cloth tee limits | **Approximated** | One tee only, no self-collision, tuned not calibrated, no prints in the editor, not in `.n0character` files or Studio hand-off yet. Tank, long-sleeve and trousers are still body-cut |
| Melanin + blood skin model, pre-integrated curvature SSS, dual-lobe specular, thickness transmission, head subdivision | **Planned** (phase 2) | |
| Marschner hair shading, hair simulation, braid weave, peach fuzz | **Planned** (phase 3, rest) | |
| Cinematic render mode (accumulation, AO, DoF, bloom, grade); `three-gpu-pathtracer` (MIT) is an opt-in research item, not added | **Planned** (phase 4) | |
| 4K KTX2 head textures, wrinkle maps, blink / saccades / breathing, freckles, stubble, makeup, body skin | **Planned** (phase 5) | |

Quality tiers: **Low** = previous plain look, **High** = 512 px pore tile, scattering, parallax eyes, soft area light, 1024 shadows, **Cinematic** = 1024 px tile, HDRI, strip light, 2048 shadows. There is no automatic fallback from a measured frame budget yet (only a manual tier), and no real-device timing.

Compare images: `docs/face-sculpt/portrait-compare.png`, per-person shots `p-*.png` (old = Low, new = Cinematic, same Portrait light; Grazing; cheek and eye macros), cloth `wear-*.png`. Tests: `portrait-compare.cjs`, `wear-cloth.cjs`, `strand-hair.cjs`, `face-sculpt.cjs`, `face-baseline.cjs`.
Known limits: the library tee/tank/trousers are still skin-tight; `face-sculpt.cjs` camera-settle checks were flaky once under heavier shading (waits lengthened).
