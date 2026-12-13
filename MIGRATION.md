# Rust engine migration

## Decision (2026-12-09): Core goes all-in on Rust
The Rust workspace in `engine/` becomes the engine: renderer, scene, physics, animation, navigation, streaming and audio DSP. JavaScript becomes a thin host: boot, DOM/UI, editor panels, gameplay scripting through `n0.exec`, and the entity JSON (entities stay plain JSON).
- **North star:** a dense, living open world whose lighting, animation, physics feel and sound read as current-gen (benchmark shot: a city street at dusk in the rain). Every phase must show a screenshot-provable improvement and keep every template booting (open-world, first-light, horde, mma, arcade, platformer, topdown, sandbox, voxel).
- **Strangler pattern:** each system gets a Rust path behind `?rs=render,phys,anim,...` and a Settings toggle. The JS path stays until the Rust path passes a same-camera screenshot comparison, every template's gameplay test, and equal or better p95 frame time (`npm run bench`); then the default flips and the JS path is marked *Legacy fallback*.
- **Boundary:** no per-object JS↔WASM calls in hot loops. Shared typed-array views over WASM memory (n0-scene transforms SoA, instance buffers, input state) plus the batched command/event buffers in n0-engine: JS writes commands once per frame, Rust returns events once per frame.
- **Fallback tier:** three.js WebGL is **frozen** (bug fixes only) and used only when WebGPU is missing (Low preset, older phones). New visual features go in Rust/WGSL only.
- **Native target:** every crate keeps building natively (`cargo test`, and a small winit viewer `n0-view`, Planned) so rendering and physics can be debugged and benchmarked outside the browser.
- **Order:** Phase 0 baseline/hygiene → 1 threads + thin host → 2 n0-render (full-scene renderer) → 3 assets/streaming → 4 n0-physics (rapier3d) → 5 n0-anim → 6 n0-nav + living world → 7 audio → 8 weather/time/editor. One PR per phase step, with bench numbers and same-camera screenshots before/after.
- The phase table below is the earlier migration track (Rust kernels under three.js); its finished work is kept and becomes the base of the new phases.

## All-in phase status
| Phase | Status |
|---|---|
| 0 Baseline, tooling, hygiene | **Partial**: `?bench=1` + `npm run bench` (baseline in `docs/bench/baseline/`), seeded RNG streams (`src/core/rng.js`, 0 `Math.random()` left in src/core and templates), ocean height test fixed, `npm run lint:engine` (fmt + clippy -D warnings, native and wasm32) clean, `npm run size:engine` budget. Not done: Playwright runner, prettier pass over src/core, CI wiring, lazy wasm splits (not needed: 120 KB / 167 KB gz) |
| 1 Threads + host spine | **Partial**: step A1a landed (COOP/COEP from `sw.js`, `crossOriginIsolated` in `n0.telemetry().engine`); the worker sim and the WASM thread pool are Planned (wasm atomics need nightly `build-std`, which the stable-only CI does not have) |
| 2 n0-render | **Partial, opt-in `?rs=render`**: step 1 landed (see below) |
| 3-8 | Planned |

### Phase 2 step 1: the Rust renderer draws the whole page (`?rs=render`)
`engine/crates/n0-render/src/frame.rs` + `frame.wgsl` + `post.wgsl`, wasm `N0Frame`, host bridge `src/core/rsrender.js`. three.js stays the scene graph and the frozen fallback (no WebGPU, or the flag off).
- **Working:** one mesh arena (one vertex + one index buffer, geometry copied once, updated in place when its vertices change), one instance buffer, a light list; the host sends instances, draws and lights in ONE call per frame, then one `render` call. HDR (rgba16float) with 4x MSAA, reversed infinite Z (no z-fighting at 140 km far planes), physical sky (single-scattering Rayleigh + Mie into a 256x128 sky-view LUT every frame, so time of day just works; sun disk, moon, stars), sun shadow map (2048, texel-snapped, 3x3 PCF; the moon casts at night), GGX metal/rough PBR, image-based light from the live sky LUT, point + spot light list (up to 256, windowed inverse square), exponential height fog with sun in-scatter, wet surfaces (darkening, lower roughness) with puddles and animated rain ripples on flat ground, Gerstner-style water with Fresnel sky reflection and sun glint, 5-mip physically based bloom (13-tap down, tent up), GPU auto exposure (log-average luminance), Hill ACES, night tint, vignette, grain. Core terrain (shader-displaced) is displaced on the CPU for the arena.
- **Measured** (same Mac, headless Chrome 158, real GPU, 1280x720, GPU timestamps for the whole frame): island 3.3 ms, open world (Cape Town, 4.3k instances, 780k triangles) 5.7-6.5 ms, horde 3.3 ms. The three.js baseline in the same open-world scene is 6.4 ms GPU without MSAA, bloom, sky or auto exposure. Screenshots: `docs/bench/rs-render/*-three.png` vs `*-rust.png` (`node tools/engine/rs-shots.mjs`).
- **Approximated / not yet:** textures are Partial (see the B1 slice below: mipped albedo/normal/ORM/emissive atlases, world-space tiling, procedural building windows; no KTX2, no decals, no triplanar terrain splat), custom three ShaderMaterials are skipped (Rust draws its own sky and water), grass cards not drawn, skinned meshes skinned on the GPU (B2 slice), transparent glass alpha-blended (B7 slice), the first-person weapon overlay not drawn, three nested shadow cascades (radii 0.3x, 1x, 3.5x of the 90 m base range, 2048 each, texel-snapped, blended at the borders; PCSS and contact shadows Planned), unclustered light loop, no GTAO/SSR/TAA/volumetric froxels/DOF/motion blur yet, one draw per mesh (GPU culling + multi-draw-indirect Planned), the arena never compacts. JS still builds the instance list by traversing three's scene each frame. **Not the default** until it passes every template's gameplay test and the screenshot comparison.

### Street-following bench (Long Street, Cape Town) and the north-star camera
`npm run bench street-three -- --street` and `... street-rust --street --rs render` walk the OSM "Long Street" ways stitched into one 1.2 km polyline (`tools/world/bench_route.mjs` -> `data/world/za/capetown/bench-route.json`, 153 points, constant speed, facing along the street; `?bench=N&route=long-street`). The old straight-line run is still the default for `open-world`. Same Mac, headless Chrome 158, 1280x720, 20 s, vsync-bound (so CPU percentiles hide headroom; GPU ms is the useful number), machine load average about 4.5 during the runs:
| Renderer | p50 / p95 / p99 / max ms | draw calls p50 | triangles p50 | GPU ms p50 / p95 |
|---|---|---|---|---|
| three.js | 16.7 / 17.5 / 19.6 / 230 | 228 | 1.08 M | 7.14 / 10.92 |
| `?rs=render` | 16.7 / 17.6 / 21.1 / 137 | 458 | 1.29 M | 7.84 / 11.80 |
On the street route the Rust path is **not** faster: a first run measured 7.84 GPU ms p50 and a second run after the far-terrain fix 8.96 (machine load varied, so treat the spread as noise of about 1 ms), against three.js 7.14. The dense street has twice the draw calls (one per mesh, no batching yet). Honest consequence for the default flip: gate 3 does not pass on this route until batching and culling land (Phase B8).
North-star camera: `node tools/engine/rs-shots.mjs north-star longstreet` (route point 40, camera behind the walker, dusk 18.6 h, rain) writes `docs/bench/north-star/longstreet-{three,rust}.png`; `docs/bench/north-star-dry/` is the same without rain.
**Defect found and fixed in this PR:** the streamed world's 192 km far-terrain mesh is cut by a fragment-shader hole (`uHole`, discard) where detailed tiles exist. The Rust renderer has no such discard, so it painted one flat ground plane over the whole street and hid the buildings. `rsrender.js` now drops the far-mesh triangles whose centre lies inside the hole (`farGeometry`, rebuilt only when the hole moves 200 m; border triangles still draw). After the fix the street, car and character render in the Rust path.
**Still wrong at this camera (Approximated / Planned):** no neon or shop light spill (building windows are lit now, see B1), no puddle reflections of lights, no traffic lights or street lamps as real lights (`lights: 0`). The "overlit by a yellow sun term" noted in the first version of this section was a bug in the host, fixed in the B1 slice. Clustered lights and SSR are the targets.

### B3 slice: cascaded sun shadows (`claude/rs-csm`)
`frame.rs` renders three depth layers (one pass each, its own uniform copy) and `frame.wgsl` picks the cascade per pixel with border blending (later cascades are only sampled inside the blend band). Radii 27 / 90 / 315 m with the default range. Single-frame GPU timestamps, same loaded Mac and camera, before vs after (noisy, one sample each, so read as about +1 to +2 ms): island 5.1 -> 4.6 ms (noise), open world 3.4 -> 4.9 ms, Long Street 3.8 -> 5.7 ms; draw calls rise by the two extra shadow passes (world 390 -> 634). Screenshots `docs/bench/csm-{before,after}/`. At the dusk camera the sun is low and the visible change is small (shadow distance goes from 90 m to 315 m); the win shows with a high sun. Not measured on a phone; a Low tier should use one cascade (not wired yet). Stacked on PR 180 (needs its camera).

### Phase 0 baseline (Apple Silicon Mac, headless Chrome 158 with the real GPU, 1280x720, `npm run bench baseline -- --seconds 15`)
| Scene | p50 / p95 / p99 / max ms | draw calls p50 | triangles p50 | GPU ms p50 / p95 (WebGL timer) | JS heap | WASM mem |
|---|---|---|---|---|---|---|
| open-world (Cape Town, 600 m walker run) | 16.7 / 17.6 / 20.6 / 39.2 | 255 | 808k | 6.37 / 7.12 | 149 MB | 4.9 MB |
| horde (q=med) | 16.7 / 17.4 / 17.6 / 21.8 | 23* | 368* | 2.28 / 2.35 | 43 MB | 4.9 MB |

Honest notes: both scenes are vsync-bound at 60 Hz, so CPU frame percentiles hide headroom; GPU ms is the useful number. *Horde renders through its own post pass, so `renderer.info` reports only the last pass: its draw-call and triangle counts are undercounted (fix with the Rust renderer's own counters). The open-world path drives the walker in a straight line, so the camera passes through buildings (`docs/bench/baseline/open-world.png`); a street-following path is Planned. The adaptive pixel ratio in `main.js` stayed at 1 in both runs. Not phone numbers.


Goal: a Rust / WebAssembly / WebGPU engine under NEWN0ISE, phase by phase, three.js WebGL kept as the fallback. One PR per phase against `main`. Status words are literal.

## Phase status
| Phase | Branch | Status |
|---|---|---|
| 1 Core | `claude/rust-engine-phase1` | **Done**, merged as #108 |
| 2 3D (renderer on wgpu, scene traversal, culling, instancing, shadows, post) | `claude/rust-engine-phase2` | **Partial**: see Phase 2 below (PR #109) |
| 3 Studio | `claude/rust-engine-phase3` | **Partial**: SDF boolean grid kernel; see Phase 3 |
| 4 Remaining systems | | Not started |

## Phase 1: what exists
- `engine/` Cargo workspace, 6 crates (see `docs/ENGINE_MAP.md`). Native `cargo test` for math, assets, scene, engine: 17 tests. `n0-render` compiles for wasm32 and runs in the browser; its native test (`gpu_matches_cpu_reference`) exists but was not run here (disk: wgpu's native build is about 1 GB).
- Two wasm modules, built by `node tools/engine/build.mjs` (needs rustup stable + wasm32 target, `wasm-bindgen-cli` 0.2.130, binaryen `wasm-opt`; outputs are committed, so the normal build and GitHub Pages need no Rust):
  - `assets/engine/n0engine_bg.wasm` 166 KB: CPU kernels, loaded by every Core page, fetched in parallel with boot (`initRust`, awaited before the terrain is built).
  - `assets/engine/gpu/n0engine_gpu_bg.wasm` 235 KB + glue: adds wgpu. Loaded in the background only when `navigator.gpu` exists. wgpu hands WGSL to the browser, so no shader compiler is in the module.
- Interop rules: kernels write into engine-owned buffers in wasm memory; JS copies out of a typed-array view once (`rustcore.js`). Scene edits are one batched `u32` command buffer per flush, results come back as an event buffer. One `frame()` call per rendered frame.
- Integrated in Core (real app, not a demo): terrain generation + biome paint, grass scatter, save delta codec, new `terrain.erode` command (CPU or GPU), frame statistics in `?debug=1` and `n0.telemetry().engine`.
- Fallbacks: no WebAssembly, fetch failure, `?rust=0` -> the original JS runs. No WebGPU, or `?gpu=0` -> erosion runs on the Rust CPU kernel.
- Tests: `npm run test:engine` (cargo tests + `node tools/core-smoke.mjs engine:`, 9 tests in the real page: Rust vs JS parity for all presets, grass, saves, erosion, frame stats, scene commands, `?rust=0`). Also green: `check:cycles`, `test:ui`, `docs:gamedev`. Full `core-smoke` run: 228 ok, 10 failed; 9 of the 10 fail identically on `origin/main` (world Escape, ocean height, studio shortcuts / graph / sizing, character garments / rest-world axes, home-page 3D door, GLB weapon import); the tenth (models scale.check) passes on rerun, so it is flaky under software GL.

## Benchmarks (Phase 1)
Machine: Apple Silicon Mac, Chrome (default flags, real GPU), 1280x800, localhost. Not phone numbers. Raw data: `docs/engine/bench-m-series.json`; rerun with `npm run bench:engine`. Medians. Headless software-GL runs (the `core-smoke` harness) give 3-5 fps and are only used for correctness.

| Workload | JS | Rust (WASM) | GPU (WGSL) |
|---|---|---|---|
| terrain generate, coast / blank / city / desert / highlands (ms) | 27.1 / 6.4 / 17.4 / 28.3 / 28.3 | 16.3 / 2.0 / 5.4 / 9.3 / 14.3 | n/a |
| grass scatter, 2528 instances (ms) | 3.4 | 1.1 | n/a |
| JS heap allocated per scatter call | 47 KB in one run, -4 KB (GC) in the next: too noisy to quote | 0 (kernel writes into reusable buffers) | |
| save delta pack (ms) | 0.1 | 0.1 (no gain) | |
| erosion 30 iterations (ms) | 31.0 | 6.2 | 2.4 wall, 0.23 on device |
| erosion 100 iterations | 70.8 | 19.0 | 2.9 wall, 0.89 on device |
| erosion 400 iterations | 279.5 | 75.4 | 6.1 wall, 2.08 on device |
| frame time in the running Core page, 6 s (median / p95 / p99 ms) | 16.7 / 16.7 / 16.8 | 16.7 / 16.7 / 16.8 | vsync-bound either way |
| startup | | wasm fetch + compile 42 ms (98 ms in the first run), started before the rest of boot | |
| wasm memory | | 5 MB | |

GPU vs CPU erosion max difference 3.8e-6 m (f32 rounding). The GPU number includes one upload and one readback; the readback is the only one in the whole engine and happens once per command, never per frame.

What this does and does not say: terrain generation is bound by gradient noise and gains 1.7-3.2x, not an order of magnitude. Frame time did not change because the frame is drawn by three.js and is vsync-bound; the gains are in scene-change hitches and in the new erosion capability (which was not practical in JS at 400 iterations: 300 ms). Not measured: any phone, any GPU other than this Mac's, GPU frame time of rendering (nothing renders through wgpu yet), CPU profile per frame.

## Architecture decisions
- Terrain arrays stay JS-owned (rendering, Rapier heightfield and brushes read them directly); Rust kernels take slices or write engine buffers. Moving ownership into wasm memory is deferred because a growing wasm memory detaches views and about 40 call sites read `terrain.h`.
- Brushes, `ray`, `hAt` stay in JS: measured as sub-millisecond, and a boundary call per query would cost more than it saves.
- f64 in Rust where JS used doubles, so seeds produce the same world; heights agree within 2e-4 m, paint within 0.05% of bytes (threshold ties).
- The scene store is built for Phase 2 (renderer traversal, culling, instancing) and is deliberately not wired into `entities.js` yet.

## Unresolved
- Real-phone and iOS Safari behaviour of the wasm modules and WebGPU path is untested (no device). The loader fails soft, so Safari without WebGPU runs the CPU module.
- The exported single-file player (`projects.js`) does not embed the wasm files; the player falls back to the JS paths.
- Native `n0-render` test not run on this machine (disk).
- Erosion on the GPU overwrites edits made while it is in flight (one await).

## Next actionable task (Phase 2)
Create `engine/crates/n0-render` surface path: a `Renderer` that owns a `wgpu::Surface` on the Core canvas (WebGPU), uploads `Scene` world matrices as one storage buffer, culls on the CPU with `Scene::cull_into` first and then on the GPU, and draws the terrain heightfield mesh + grass instances with the existing WGSL ports of `terrain.js` shaders. Keep three.js as the renderer when `navigator.gpu` is missing; gate with `?renderer=webgpu` until visual parity screenshots match.

## Phase 2: 3D (partial)
Implemented: `n0-render::View`, a Rust/wgpu WebGPU scene view with its own WGSL (`scene.wgsl`): terrain vertex-pulled from a height storage buffer (no vertex buffer, 131k triangles), paint-mask texturing (rock / grass / sand by slope, height and the paint mask, ACES tone map, distance fog), a sea plane, and 9000-max instanced grass (3 crossed quads per tuft, wind sway in the vertex shader). Three draw calls per frame, depth buffer, one uniform write, uploads only when the terrain heights, paint mask or grass instances changed (checked by three's texture / attribute `version`), timestamp-query GPU time every 30th frame (async, no stall). The camera is the three.js camera (one projection x view matrix per frame, clip-z remapped to 0..1).
Exposed as the command `renderer.preview {on}` (corner canvas, `?gpu=0` disables WebGPU). Test: `node tools/engine/view-test.mjs` (real Chrome, real GPU; screenshot in `docs/engine/rust-view.png`) and an `engine:` smoke test that passes (and reports why) without WebGPU.

Measured (same Mac, Chrome, real GPU, not a phone): view GPU time 0.22 ms per frame for terrain + sea + 2.5k grass tufts at about 520x330 px; frame time of the Core page with the view on 16.7 / 16.7 / 16.8 ms (median / p95 / p99), unchanged from without it (both vsync-bound).

**Status: Approximated, opt-in.** It is a preview, not the renderer: no entities, characters, models, sky, clouds, shadows, post-processing or physics debris; the look is close but not identical to the three.js terrain shader. three.js stays the renderer for every page and the fallback everywhere. The earlier terrain, scatter, erosion and frame-statistics work from Phase 1 is unchanged.
Not done in Phase 2 (honest list): mesh generation / procedural geometry in Rust, materials and lighting beyond one sun, shadows, LOD, particles, post-processing, Rapier in Rust, GPU culling, scene-store attachment to `entities.js`, PBR. Each needs the renderer to own entities first.

## Architecture programme: M1 landed, M2 is next
M1 (engine as a library, templates out of Core) is in `src/core/engine/` and `projects/templates/`; see `docs/ENGINE_ROADMAP.md` (M1 ledger) and `docs/GAMEDEV.md` (Module API). **M2: voxel chunks, far field and the meshing worker landed (docs/WORLD_VOXEL.md). The wheeled-car gate and destruction tier (b) Voronoi prefracture (pooled Rapier debris) are Done. Diggable ground and Breakable pieces are inside Core's Blank level (docs/WORLD_VOXEL.md). Exact next step: punches and shots break Breakables, voxel ground for Play-side spawn placement (entities still snap to the flat height), then M3 buildings, or the rest of M2 (structural collapse tier c, navmesh tile rebuild, joining the old island terrain, a phone check). Older note, partly done:** connect the far field: make the Rust heightfield (`terrain.rs`) chunked with a clipmap and stream it around the voxel ring, then move `VoxelTerrain.build` meshing into a Worker with its own wasm instance, then Transvoxel or skirt seams for LOD. (Original M2 note, now partly done:) grow `n0-scene/sdfgrid` into sparse SDF voxel chunks with a fast-surface-nets mesher in Rust (`engine/crates/n0-scene`, pin the crate + LICENSE + THIRD_PARTY line), expose chunk fill/mesh through the batched command buffer, and add a `world` Module in `projects/templates/` whose `sandbox` template can carve a tunnel; gate: dig a tunnel in the sandbox and drive into it. Not started: Rapier collider swap, navmesh, Voronoi prefracture, streaming.

## Next actionable task (Phase 2 follow-up)
Make the view draw entities: give `Scene` (n0-scene) an instance-batch API keyed by mesh handle, mirror `entities.js` transforms into it via the batched command buffer, add a depth-only shadow pass from the sun, and use `Scene::cull_into` for the instance list. Only after that is a `?renderer=webgpu` full-page mode worth building.

## Phase 3: Studio (partial)
Chosen by measurement, not by list: the Studio systems were checked for real cost. The Effects histogram works on 128x128 pixels (about 0.05 ms) and the XPBD hem cloth on a few hundred points, so neither was migrated (no gain to show). The heavy one is the 3D Studio boolean: `gridFromMesh` samples a closest-point query at up to 128^3 grid points per operand.

Implemented: `n0-scene::sdfgrid`, a median-split BVH over triangles with nearest-first traversal and a previous-sample hint, plus the whole grid fill in one call (`Engine::sdf_grid`, wasm `N0Engine.sdf_grid`, `rust.sdfGrid`). `src/sdf/grid.js` takes an optional `opts.rustGrid`; `src/boolean.js` passes it when the engine loaded and otherwise keeps the three-mesh-bvh path, then the built-in JS hash. Sign comes from the closest face's normal, exactly as before. `window.__studio.rust` exposes the bridge for tests.

Measured (real Chrome, Mac; icosphere closed meshes, so half the samples are interior and equidistant, a hard case for any BVH; medians): Studio's current JS + three-mesh-bvh path vs Rust: 2420 tris at 64^3 (343k samples) 1754 ms vs 650 ms (2.7x); 19220 tris at 96^3 (1.06M) 12976 vs 5334 ms (2.4x); at 128^3 (2.4M) 29007 vs 11526 ms (2.5x). Results agree to 2.4e-7 with no sign mismatches. Against the built-in JS spatial hash (the fallback when three-mesh-bvh cannot load) Rust is about 24x faster (node: 131 s vs 5.4 s at 96^3). Raw: `docs/engine/bench-sdf-browser.json`, `docs/engine/bench-sdf-node.json`; rerun `node tools/engine/bench-sdf-browser.mjs`.

Tests: Rust unit tests (cube signed distance, grid validation), `engine: Studio SDF boolean ...` in the real Studio page (Rust kernel called, same mesh as the JS path within 1% of vertices).

Not done in Phase 3: the surface-nets mesher (`src/sdf/mesh.js`, evaluates the combined field through closures, now the next cost in a boolean), picking, undo/redo, project load/save, node evaluation, import/export, viewport rendering through the Rust view. The 3D Studio viewport is still three.js; the interface is unchanged.

## Phase 4: in progress

### Piece 1: SDF bake (evaluator + surface-nets core) in Rust
**Implemented.** `engine/crates/n0-scene/src/sdfmesh.rs` evaluates the flattened SDF tree (8 primitives, union/subtract/intersect with smooth k, pos/rot/scale, mirror, twist, bend, shell, value noise, materials, far-part culling) and runs the surface-nets core (block sampling, vertex placement, QEF sharp features, Newton refine, quads). `src/sdf/rustmesh.js` flattens the visible tree and calls it; `mesh()` takes it as `opts.rustCore` and `bakeRecipe` wires it when the engine is loaded. JS stays the fallback (`over.rust === false`, engine not loaded, vertex limit hit, chunked bakes above res 128, any Rust error). Normals, creases, uvs, groups and the material lookup are still JS.
**Validated.** Parity against the JS mesher in real Chrome (`tools/engine/bench-sdfmesh.mjs`, results in `docs/engine/bench-sdfmesh.json`): same vertex and index counts on all nine cases, positions identical or within 1.6e-16 (two cases differ in hash only by sub-f32-ulp noise near zero). Smoke test `engine: SDF surface-nets core in Rust matches the JS mesher`.
**Measured** (Mac, real Chrome, median of 3, whole `bakeRecipe` time): starter 48/96/128: 109/240/398 ms JS vs 21/82/184 ms Rust (5.2x, 2.9x, 2.2x). Twist+noise+mirror+bend 48/96/128: 2.7-3.0x. Many-part union with a material (`parts`): only 1.35-1.5x, because the per-vertex material lookup (`matAt`) and the creased-normal pass still run in JS. Those two are the next measured cost, not a guess.
**Remaining.** `matAt` and the crease/normal pass in Rust; chunked bakes (res above 128); the evaluator is not yet used by picking or the GLSL path.

Remaining candidates, in order of measured need: sculpt brushes and mesh boolean triangle path (`src/sculpt.js`, `src/boolean.js`), cloth only if a profile shows it above 1 ms.

### B1 slice: materials (`claude/rs-materials`, `?rsmat=0..3`)
**What changed.** (1) *Sun bug:* `rsrender.js` took the sun direction from three's directional light, but `env.js` points that light at the **moon** after sunset (`e < 0.06`). Rust treated the moon's direction as the sun, so the dusk street was lit by a high yellow sun while three.js was correctly dark. It now reads the true sun from `env.shared.uSun`. This alone is the "overlit" dusk of the first north-star capture. (2) *Mips:* both atlases carry a full 10-level chain built in Rust (`build_mips`, 2x2 box filter averaged in linear light for sRGB, two native tests); sampler is repeat/trilinear/4x anisotropic. (3) *Repeat/offset:* baked into the uploaded UVs per geometry; world materials (`flmaterials.js`, `userData.fl`) tile in **world space** by their tile length in WGSL, the same box projection as the GLSL patch. (4) *Data atlas* (12 layers, linear): tangent-space normal maps (frame from the projection axis, or screen-space derivatives for mesh UVs), glTF ORM (occlusion, roughness, metalness) and the packed concrete/plaster/brick/asphalt sets (R albedo luminance, G roughness, B height -> grain, roughness variation and a height-derived normal). (5) *Emissive maps* use a layer of the sRGB atlas. (6) *Building windows:* the streamed city's tile material draws its windows procedurally in GLSL (`buildings.js tileMaterial`); `frame.wgsl` has the same window/door grid (kind 2, footprint base height carried in the vertex colour's w), lit at night from the true sun elevation, fading to average coverage when a window is smaller than a pixel. (7) *Wet road look:* wetness was already tied to `weather.wet`; flat dull surfaces now go glossy under it, puddles collect in the low parts of a surface's own height map, and the ripple rings fade out when finer than a pixel (they shimmered). Instance stride grew from 24 to 32 floats (two texture vec4s); `kind` is now 0 plain, 1 terrain, 2 facade, 4 + layer albedo.

**Budgets** (`?rsmat=`, default from the quality tier): 0 off, 1 (Low) albedo maps with mips and repeat/offset, 2 (Med) adds normal/ORM/emissive and the city's windows, 3 (High, Ultra) adds the packed detail sets (five samples per pixel on those walls). Memory: sRGB atlas 16 x 512 x 512 plus data atlas 12 x 512 x 512, both with mips, about 39 MB of RGBA8 whatever the tier (not yet lazily allocated, Planned together with KTX2/BC7/ASTC).

**Measured**, Long Street camera, twilight and rain, 40 samples of the GPU timestamp per level, headless Chrome on a Mac that was busy (load average above 4, p90 about 12 to 14 ms at every level, so differences under about 2 ms are noise): median GPU ms rsmat=0 8.0, 1 7.3, 2 9.6, 3 9.8; draw calls 727 at every level (textures add no draws). So Med/High cost about 1.5 to 2 ms over off on this street; not yet shown to be equal or better than three.js (7.1 on the quiet-machine run), so **gate 3 is still open** and `?rs=render` stays opt-in. Single-frame numbers from `rs-shots`: island 5.6, open world 8.5, horde 4.0 ms (before this slice: 4.6 island, 4.9 world; the machine was noisier). Raw: `docs/bench/rs-materials-after/{budget,info}.json`.

**Screenshots** (same camera, `docs/bench/rs-materials-{before,after}/`): `longstreet` (18.6 h, rain: after is correctly moonlit with lit windows), `longstreettwilight` (18.04 h, rain) and `longstreetdry`; before only has `longstreet`. Compare `longstreet-three.png`, `longstreet-rust.png`.

**Still Planned in B1:** KTX2/Basis transcoding to BC7/ASTC/ETC2 (new dependency), decals (dirt, cracks, markings, graffiti), triplanar terrain splatting, per-tier lazy atlas allocation, per-material (not per-geometry) repeat. Not verified: a phone, Safari, the template gameplay tests (nothing here flips a default).

### B2 slice: GPU skinning (`claude/rs-skinning`, stacked on B1)
Per-vertex joints and weights live in a second arena buffer (`mesh_set_skin`, 8 floats a vertex, sent once per geometry). Each frame every skinned mesh writes `bindMatrixInverse * bone.matrixWorld * boneInverse * bindMatrix` per joint into one 8192-matrix palette storage buffer (`set_palette`, one upload); the instance carries its first palette index in `tex1.w` (-1 = not skinned), so many characters share one geometry with different poses. The main and shadow vertex shaders blend with `skin_mat`; shadows follow the pose. Before/after (`docs/bench/rs-{materials,skinning}-after/island-rust.png`, same camera): the player was in a T-pose, now walks. Island scene: 6 skinned meshes, 978 joints, 5.8 ms GPU (single noisy sample; earlier 3.9 to 5.6 ms on the same scene). Limits (Approximated): palette is rebuilt on the CPU in JS each frame (J matrix products per mesh; a Rust-owned skeleton store is Planned with A2), no morph targets, normals use the skin matrix without an inverse-transpose, past 8192 joints a frame a mesh falls back to bind pose. Not run: template gameplay tests, phone.

### B7 slice: transparent glass (`claude/rs-glass`, stacked on B2)
Materials with `transparent` and opacity at or above 0.02 (it was: skipped below 0.6) now draw in a blended pass after the sky: pipeline `glass`, alpha blending, depth-tested against the opaque scene, no depth write, no shadow casting. Opacity travels in the instance colour's alpha; `fs_glass` raises it toward 1 at grazing angles (Fresnel, so sky and light reflections read on windows). The host sorts blended groups far to near by their mean instance distance. Same camera before/after: `docs/bench/rs-materials-after/longstreettwilight-rust.png` (windows blacked out or missing) vs `docs/bench/rs-glass-after/` (car cabin visible through the glass). Draw calls on Long Street unchanged (691): the street has one small glass mesh. GPU ms 5.8 (single noisy sample). **Approximated:** this is sorted blending, not weighted-blended OIT: order is per mesh group, so panes inside one instanced batch (a shopfront's boxes) can mis-order against each other; additive halos and light cones are still skipped (their blend mode is not translated); no refraction or tint-by-thickness. OIT stays Planned. Not run: template gameplay tests, phone.
