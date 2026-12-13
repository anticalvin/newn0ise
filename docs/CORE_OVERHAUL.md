# Core overhaul programme: inventory and order

Source: the overhaul brief (phases A to H). This file is the inventory PR the brief asks for: what each phase changes, what exists today (checked against `main` at 3835b60, not against older docs), the risks, and the order. Status words are literal: **Done**, **Partial**, **Planned**. Nothing here changes runtime behaviour.

## Rules that apply to every step
- Rust first (`engine/` crates, wgpu/WGSL). JS is the thin host. three.js WebGL is frozen and only the fallback.
- Strangler: each system ships behind `?rs=<system>` plus a Settings toggle. The default flips only when all three gates pass: same-camera screenshots, every template's gameplay test (open-world, first-light, horde, mma, arcade, platformer, topdown, sandbox, voxel), and p95 frame time plus GPU ms equal or better in `npm run bench`.
- One PR per step, with bench numbers and same-camera before/after shots. Phone-first: every feature has a Low/Med/High/Ultra budget and Low runs on a mid-range phone.
- New dependencies: pinned version, copied LICENSE, a `THIRD_PARTY.md` line. Rebuild with `node tools/build.mjs`, commit the bundle.

## Corrections to the brief's audit (verified on main)
| Brief says | On main |
|---|---|
| No CI | Partial. `.github/workflows/direct.yml` (direction tests, Direct scenario) and `engine.yml` (`lint:engine`, `cargo test`, `size:engine`) exist. Not in CI: `check:cycles`, `check:projects`, smoke groups, bench regression. No Playwright (`tools/cdp.mjs` and `tools/engine/page.mjs` drive Chrome directly). |
| Rust renderer has no textures | Partial. `frame.rs` has a 512 px sRGB albedo atlas (2D array, layer picked per instance, `tex_set`, `mesh_set_uv`; `rsrender.js` `layer()`). No mips, no repeat/offset, no normal/ORM/emissive maps, no KTX2. `MIGRATION.md` still says "no textures": fix it in the textures PR. |
| About 30 `x.active` readers | 41 reads of `geo/shooter/firstLight/horde.active` in `src` and `projects` (12 in `input.js`, 7 in `main.js`, 4 in `ui.js`). |
| Terrain access split three ways | 111 direct `terrain.hAt` / `geo.heightAt` / `.heightAt(` call sites outside `terrainservice.js` (summit.js 19, main.js 15, manager.js 7, brawl.js 6, game.js 5, ...). Some are the service's own backing calls and legitimate; the real count is found in step A3. |
| `simlite.js` still in the tree | Yes, imported by `phys.js` and `main.js` (`Boulders`). Needs a parity port before deletion. |
| Bench path walks through buildings | Yes: `bench.js` drives a straight 600 m line with a weave. |

## Phase A: spine, threads, data
| Step | Today | Plan and risk | Status |
|---|---|---|---|
| A1 Cross-origin isolation, worker sim, WASM threads | No `SharedArrayBuffer` use anywhere; `sw.js` adds no COOP/COEP headers | Service worker re-serves documents with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` (or `require-corp`). Risks: first load is not isolated until the worker takes control (needs one reload, so fall back to single thread); cross-origin CDN assets (fonts, jsDelivr, cdnjs) need CORS or `credentialless`; Safari lacks `credentialless` before 17.x; GitHub Pages cannot send headers itself. Threads need nightly `build-std` for wasm atomics, which conflicts with the stable-only CI toolchain. Slice 1: headers plus an `isolated` flag in telemetry, no behaviour change. Slice 2: sim in a worker. | Planned |
| A2 Rust ECS store feeding the renderer | `n0-scene` has SoA transforms, hierarchy, cull, JSON, tested; `rsrender.js` still walks three's scene every frame and repacks every instance | Dirty-list upload: hash transform and visibility per instance, send only changes. Slice 1 is JS-side (dirty tracking in `rsrender.js`, measured); the Rust-owned store comes after entities are written into it. Risk: entities are three meshes, not store rows, so two sources of truth until A2 slice 2. | Planned |
| A3 Fixed-step system list | Systems: `control, grab, weapons, combat, rules, physics, aim, vehicle`. Character, pickups, ai inside `combat`/`rules`; camera, audio, vfx, ui per frame | Split in that order, one system per commit, smoke group `session:` plus the template tests after each. Route terrain queries through `app.ground`. Risk: order changes alter combat feel; keep the order and only add boundaries first. | Partial |
| A4 Binding table | Bindings hard-coded in `input.js` (186 lines) | Data table `{action, device, input}` with defaults, localStorage overrides, a Settings rebind page. Risk: touch controls and the XMB gamepad navigation share handlers. | Planned |
| A5 Hygiene | CI partial (above); no Playwright; `simlite.js` live; no `archive/` | Wire `check:cycles`, `check:projects`, a short smoke group set and a bench regression threshold into CI; Playwright port keeps the in-page test bodies (see Open decisions in `ENGINE_ROADMAP.md`); unused-export scan; archive prototypes. Risk: CI time, software GL flakiness (known: `world:` not ready, `character:` rest-world axes, `interact:` crate, `peaks:` Cape Town). | Partial |

## Phase B: renderer to AAA (`n0-render`)
Current renderer (`frame.rs` 1332 lines + `frame.wgsl`, `post.wgsl`): one mesh arena, one instance buffer, light list, HDR rgba16f with 4x MSAA, reversed infinite Z, sky-view LUT, one sun shadow map, PBR, wet surfaces, fog, water, bloom, auto exposure, ACES. Measured on a Mac: island 3.3 ms, open world 5.7-6.5 ms, horde 3.3 ms GPU.

| Step | Today | Cheapest slice | Status |
|---|---|---|---|
| B1 Materials and textures | mipped albedo + linear data atlas (normal, ORM, packed detail), emissive, world-space tiling, city windows, wet-road look, true-sun fix (`?rsmat=0..3`, MIGRATION.md B1 slice) | decals, KTX2/Basis (new dependency, LICENSE), triplanar terrain splat, lazy atlas allocation | Partial |
| B2 GPU skinning | joint palette storage buffer + skin buffer, characters animate in `?rs=render` (MIGRATION.md B2 slice) | morph targets, Rust-owned skeletons | Partial |
| B3 Shadows | one sun map | 4-cascade CSM with texel snapping first; PCSS, contact shadows, local atlases after | Planned |
| B4 Lighting | CPU-clustered forward lights, 1024 lights, lamp posts emit (MIGRATION.md B4 slice) | GTAO, SSR/IBL, probes, lamp placement in the streamed street | Partial |
| B5 Atmosphere | sky LUT, fog | froxel fog, lit rain streaks, clouds, wetness tied to weather | Planned |
| B6 Temporal | none | TAA with jitter and motion vectors first; upscale, motion blur, DOF after | Planned |
| B7 Transparency | sorted alpha blending per mesh group, Fresnel alpha (MIGRATION.md B7 slice) | weighted blended OIT, particles, water edges | Partial |
| B8 Scale | one draw per mesh, arena never compacts | GPU culling, indirect draws, LOD, arena compaction | Planned |
| B9 Weapon overlay, custom materials | skipped | first-person overlay pass; sky/water/grass ported | Planned |
| B10 Default flip | opt-in `?rs=render` | only when all three gates pass | Planned |

Risks: every effect adds GPU ms on a phone, so each ships with a quality tier and Low keeps the old cost; WebGPU is missing on many phones, so the three.js path must keep booting; WGSL has no hot reload, so shaders get a native test where possible.

## Phase C: Cape Town and South Africa
Order inside the phase: street-following bench route and the Long Street dusk-rain camera first (it measures everything after it), then roads and terrain, buildings, nature, streaming budgets, Rapier tile colliders, then porting systems into the streamed world and lifting the AGENTS.md limits. The bench route is a waypoint list sampled from the baked road network (`tools/world/bake_roads.mjs` output), not hand-placed points. Risks: tile data in `data/world/za/*` is large and already modified on some branches; collider counts per tile need a budget before Phase D depends on them. All Planned except what Leviathan (#168-174) already shipped.

## Phases D to H
| Phase | Depends on | First slice | Status |
|---|---|---|---|
| D Physics and destruction (`n0-physics`) | C7 tile colliders | one raycast vehicle model replacing the kinematic streamed car | Planned |
| E Characters and animation (`n0-anim`) | B2 skinning | `CharacterRig` interface over block figure, MakeHuman, GLB | Planned |
| F Living world (`n0-nav`) | C7, D | navmesh per tile, then ORCA crowds, then traffic | Planned |
| G Audio | A1 (worklet threads) | one mixer bus graph in JS, DSP moves to Rust after | Planned |
| H Weather, time, tools | B5 | one weather/time state object read by renderer, audio, NPCs | Planned |

## Order of work
1. This inventory.
2. A5 slice: wire `check:cycles` and `check:projects` into CI (cheap, protects every later PR).
3. C1: street-following bench route and the Long Street north-star camera in `tools/engine/rs-shots.mjs` and `bench.js`.
4. B1 slice: mips and repeat/offset in the atlas, then B3 CSM, B6 TAA, B4 GTAO and clustered lights.
5. A1 headers slice, A2 dirty list, A3 system split, A4 bindings.
6. Phase C content, then D to H.

## Not verified in this PR
No code ran. All counts above come from `grep` on main at 3835b60.
