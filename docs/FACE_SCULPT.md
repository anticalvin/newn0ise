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
| Pore layers (irregular, evenly spread placement, grain, skin lines, cavity, per-layer distance fade) | **Working** | Dart-throwing pores at uniform density (the earlier clustering read as patches), one RGBA tile, sampled in head-local metres (planar front + side with a sharp blend, exponent 9), not UVs, so size is uniform. Cavity goes into **roughness and specular only** (albedo darkening is 6%, was 42%). Pore strength is 0 on lips and 1% on lids |
| Zone masks (lips, lids, nose, cheeks, forehead, neck) and redness (nose tip, cheeks, ears, eye bags) | **Working** | Per-vertex, recomputed after every shape change; tested numerically |
| Pore size | **Approximated** | Spacing is 1.2 mm (real is about .5 to 1 mm) so pores read at portrait distance |
| Subsurface | **Approximated** | Wrapped diffuse tinted toward red, scaled by skin colour; tuned by eye on three tones, not measured |
| Eyes: refracted iris with parallax, limbal ring, warm veined sclera (#e6dcd2, darker toward the rear and corners), 8% larger iris, upper and lower lid-contact shadow, tear line, light-reactive pupil, catchlight from real lights | **Working** (tear line and parallax are shader approximations; no tear-film geometry; the lid contact shadow is painted into the eye texture, not a lid rim) | Cornea shell is viewport-only and left out of GLB export. No lid rim, waterline or curved lashes yet (planned) |
| Scalp tint under hair | **Working** | Skin under the hair takes the hair colour so gaps show a dark scalp |
| Strand hair for every library hairstyle, strand eyebrows | **Working** (phase 0 rebuild) | Growth field (crown whorl, parting, flow outward and forward, gravity only blended in as the strand lengthens), 55,000 hairs on High and 90,000 in Cinematic on desktop (about 1.5x for very short styles, fewer for long ones), one camera-facing ribbon per hair at 0.2 mm half-width (0.4 to 0.5 mm wide), widened to a minimum pixel width in the shader with the lost width kept as coverage (alpha-to-coverage, tapered tips), about 40% of roots also grow a short dark inner strand, soft hairline with short baby hairs, **short03 is a real buzz or fade cut** grown from the whole scalp zone (2 mm at nape and temples to 14 mm on top). Brows: 500 hairs per brow (560 Cinematic), 4 points, 5 to 9 mm, 0.06 to 0.1 mm wide, three direction zones, edge falloff. Cards stay on Low and on phones (phones can still opt in with Hair: Strands). View tab: **Hair** Strands / Cards. Source: `src/strands.js` |
| Strand hair limits | **Approximated** | The card shell still sets the silhouette and length (except buzz cuts), so a style is only as good as its shell. Density is 55k to 90k hairs, a head has about 100k, so it is a look, not a count. Strand hair casts no shadows (centre lines have no width for the depth pass), so there is no hair-on-skin shadow beyond the scalp tint. No simulation, collision or swing; brow strands follow their root bone but not expression morphs until the next rebuild; building 55k strands takes about 5 to 9 s of main-thread time in headless software GL (a debounced rebuild after a hair or body change; not measured on a device); GLB export and `.n0character` keep the cards; fringe ends are cut straight; braids are straight strands, not a weave. Needs MSAA for the soft look; not run on a real phone |
| Soft hairline and baby hairs | **Working** (hairline density falloff and short fine hairs along the thin edge of the shell) | Peach fuzz is still **Planned** |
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

## Realism upgrade, phase 0 (hair, brows, pores, eyes) and the regression bench

Why: the first strand and pore passes looked wrong because of how they were generated (gravity-driven flow on a card shell, 1.7 mm ribbons, 3-point spiky brow cards, albedo-darkening pore clusters, a flat white sclera). Phase 0 fixes the generation, keeps MakeHuman and CC0 data, adds nothing downloaded. Phase 1 (breast, genitals, pelvis target groups) is a separate PR.

- Note: `character.html` loads the bundle `assets/figure.js`; rebuild with `node tools/build.mjs` after touching `src/` (the tests run the bundle).
- Phones and Low: hair cards, no strands, no pores, no cornea (heavy features off). Choosing Hair: Strands on a phone is allowed.
- Acceptance numbers (read from `window.__strands.stats` in the page): widest hair ribbon 0.48 mm at High (`stats.maxWidthMm`, limit 0.5), brows 500 per brow (`stats.browsPerSide`, 400 to 600), widest brow ribbon 0.096 mm. `strand-hair.cjs` checks these.
- **Regression bench**: `BENCH=1 PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ node studio-app/test/portrait-compare.cjs`. Four fixed characters (dark male short02, dark female bob01, light male short03, light female ponytail01), three lights (Studio, Portrait, Grazing), three views (front, three-quarter, back), one contact sheet per commit at `docs/face-sculpt/bench/<label>/sheet.jpg` (label = short git hash, or `BENCH_LABEL`). `BENCH_TIER` and `BENCH_VIEWPORT=430x900` give the phone-shaped variant. Cameras are snapped (`window.__cam.snapCam`), not sprung, so a slow software-GL frame cannot leave a view half-way. Committed sheets: `56a5b30` (before: main at the start of phase 0, old camera framing) and `phase0-after`.
- Headless Chromium with software GL (SwiftShader), 4x MSAA. This is emulation, not a phone and not a GPU: timings in it are relative only.
