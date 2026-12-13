# Core engine map

Where things live in `src/core/` today, and where they are going (see `ENGINE_ROADMAP.md`). Honest status: this describes **Core as it is** after Phase 0. The Session / InputStack / Systems spine is **Planned** (Phase 1), not built.

## Layers (current)

```
main.js            boot, mode flags (mode, shooter.active, firstLight.active, geo.active, lv, arena), frame loop, fixed 60 Hz step
core.js            Core: one command gateway (Core.exec), undo/redo, serialize/load, console words, describe
entities.js        entity registry: records {id, prefab, transform, parameters, components, tags}; meshes/colliders are derived
prefabs/ levelkit.js buildkit.js   prefab packs (build kit, level kit, props)
phys.js dynents.js simlite.js      Rapier world, entity-to-body bridge, fallback physics (to be removed, Phase 0 follow-up)
actor.js character.js combat.js interact.js rules.js grab.js guns.js weapons.js vehicle.js   living-world gameplay
rng.js             seeded named random streams (reseed from the world seed; snapshot/restore for saves and replays)
rsrender.js        ?rs=render: mirrors three's scene into the Rust renderer (n0-render::frame) once per frame; three stays the fallback
bench.js           ?bench=1 fixed flythrough + frame/GPU/memory numbers (tools/bench.mjs writes docs/bench/)
camera.js input.js fx.js hud.js tune.js lab.js                          presentation and tuning
editor3d.js ui.js  editor, panels, start sheet and workspace shell (workspace-ui.js was folded into ui.js)
projectstore.js projects.js  project manifest, IndexedDB store, .n0project zip, export player
level.js           level creator Play runtime (.n0level.json)
world.js world-modes.js geo/       streamed world
engine/            n0/engine: Engine (use, start, exec, frame, tick), Module API, ECS (ComponentRegistry, Store, World), Session/InputStack/Systems, createStandalone
```
Games are not in `src/core` any more. They are Modules in `projects/templates/` (M1): `open-world` (was `geo/`), `first-light`, `horde`, `arcade` (was `game.js`), `platformer`, `topdown`, `sandbox`. `main.js` registers them with `app.engine.use()`; the mode flags in `main.js` (`firstLight.active`, `horde.active`, `geo.active` frame branches, `start()` if-chain, `game.update`) are gone, replaced by `engine.start / frame / tick`. Honest leftovers: other files still read `app.geo.active` (camera, ui, input, lab, terrainservice) and `app.game.onShot` (weapons); they are now reads of a module host, not flags in `main.js`, and move onto module events in a later step. Template code still imports Core pieces by relative path (`../../../src/core/...`); a public `n0/engine` import surface for them is Planned.

## Runtime
- three 0.187.0 and Rapier 0.14.0 are **vendored**: `tools/build.mjs` bundles them (wasm embedded) into `assets/core.js`. `core.html` has no import map and loads nothing from a CDN for the engine. Optional online features (Poly Haven browser, Sketchfab) still need a network and say so.
- `node tools/check-cycles.mjs` fails the build on circular imports in `src/core`.

## Spine (Phase 1, partly built)
`engine/session.js`: `app.session` holds the state, the `InputStack` (modal, firstlight, fps, geo, vehicle over a base of edit or play; the top owns input, `session.owner()`) and the ordered fixed-step `Systems` list (`control, grab, weapons, combat, rules, physics, aim, vehicle`). `?debug=1` shows state, stack and per-system ms. `schema.js`: prefabs declare `components` and a parameter `schema`; validation, the details panel, `describe` and console `prefab <name>` derive from it. `weapondata.js`: shared weapon stats. `terrainservice.js`: `app.ground` interface over both terrains.

## Rust engine (engine/, Phase 1 of the Rust migration; see ../MIGRATION.md)
```
engine/crates/n0-math     Mulberry32 + gradient noise (bit-compatible with util.js), scalar helpers
              n0-assets   generational handles (Slots), content-addressed ByteStore, height-delta codec
              n0-scene    terrain generation / paint / queries / thermal erosion, grass scatter, entity transform store (SoA, hierarchy, frustum cull, JSON)
              n0-engine   Clock (fixed step), FrameStats (p50/p95/p99 ring), batched command + event buffers, errors, the Engine that owns the reusable buffers
              (n0-scene also holds voxel.rs, the sparse SDF world: see WORLD_VOXEL.md, and ambient.rs: room dust motes and ray-vs-box picking)
              n0-render   wgpu: frame.rs, the full-scene renderer (sky LUT, shadows, PBR, wet surfaces, fog, water, bloom, auto exposure, ACES); device init, capability report, WGSL thermal-erosion compute (ping-pong, one submit, one readback), View (terrain + sea + grass on a canvas)
              n0-wasm     wasm-bindgen facade: N0Engine (CPU module) and N0Gpu (gpu feature)
src/core/rustcore.js      loader and typed-array bridge; `rust.ok` false means every caller keeps its JS path
src/room/rust.js          the same idea for the home room: loads the engine by URL (not bundled), `N0Ambient` (dust + hit-test broad phase), WebGPU feature test, opt-in `N0Frame` renderer; see LAUNCH_PERF.md
```
Wired into Core: `Terrain.generate` (all presets and biome paint), `Grass.scatter`, `Terrain.pack/unpack`, `terrain.erode` (new command), `main.js` frame loop (`rust.frame`), `?debug=1` telemetry. Everything else in Core is unchanged. Build: `npm run build:engine` (needs Rust; outputs are committed). Off switches: `?rust=0`, `?gpu=0`.

## Module sizes and fan-in (generated 2026-11-28)
| module | size | imported by |
|---|---|---|
| actor.js | 20 KB | 2 |
| api.js | 3 KB | 1 |
| assetlib.js | 5 KB | 1 |
| assets.js | 6 KB | 1 |
| buildkit.js | 12 KB | 2 |
| camera.js | 6 KB | 1 |
| character.js | 20 KB | 2 |
| combat.js | 11 KB | 1 |
| core.js | 34 KB | 1 |
| debug.js | 2 KB | 1 |
| dynents.js | 5 KB | 1 |
| editor3d.js | 34 KB | 1 |
| entities.js | 14 KB | 3 |
| env.js | 4 KB | 2 |
| first-light/audio.js | 4 KB | 1 |
| first-light/district.js | 14 KB | 1 |
| first-light/game.js | 22 KB | 1 |
| first-light/host.js | 2 KB | 1 |
| first-light/menu.js | 11 KB | 1 |
| first-light/simulation.js | 15 KB | 4 |
| first-light/visuals.js | 27 KB | 1 |
| fx.js | 8 KB | 1 |
| game.js | 14 KB | 1 |
| geo/buildings.js | 19 KB | 1 |
| geo/data.js | 3 KB | 1 |
| geo/georef.js | 2 KB | 1 |
| geo/manager.js | 73 KB | 2 |
| geo/map.js | 9 KB | 1 |
| geo/ocean.js | 3 KB | 1 |
| geo/roads.js | 11 KB | 2 |
| geo/sim.js | 12 KB | 1 |
| geo/terrain.js | 6 KB | 2 |
| geo/vehicle.js | 6 KB | 1 |
| geo/wilds.js | 12 KB | 1 |
| glsl.js | 6 KB | 13 |
| grab.js | 6 KB | 1 |
| guns.js | 7 KB | 2 |
| hud.js | 3 KB | 1 |
| input.js | 13 KB | 1 |
| lab.js | 9 KB | 1 |
| level.js | 12 KB | 2 |
| levelkit.js | 13 KB | 3 |
| main.js | 33 KB | 0 |
| nature.js | 13 KB | 3 |
| photowalk.js | 11 KB | 1 |
| phys.js | 12 KB | 1 |
| post.js | 2 KB | 1 |
| prefabs/retail.js | 12 KB | 1 |
| prefabs/room.js | 3 KB | 2 |
| props.js | 5 KB | 1 |
| sand.js | 7 KB | 1 |
| simlite.js | 8 KB | 1 |
| terrain.js | 15 KB | 3 |
| tune.js | 2 KB | 6 |
| ui.js | 23 KB | 1 |
| util.js | 2 KB | 18 |
| vehicle.js | 7 KB | 2 |
| water.js | 9 KB | 3 |
| weapons.js | 26 KB | 1 |
| workspace-ui.js | 30 KB | 1 |
| world-modes.js | 6 KB | 1 |
| world.js | 9 KB | 1 |

## After Hours additions
`drivefx.js` (skid marks, spray, tyre audio, driver HUD) · `nightlook.js` (reflection map, bloom, headlights, beams) · `intro.js` (camera fly-through) · `lift.js` + `prefabs/home.js` (residence) · `prefabs/race.js` + `race.js` + `aidriver.js` + `minimap.js` (racing) · `gamesave.js` (player progress, separate from the project) · `device.js` + `phone.js` (held handheld screen and its apps).

## Horde additions
Reusable engine pieces (all in `src/core/`, plain data in, events out):
`waves.js` (round director: counts, health, speed mix, break, events) · `navgrid.js` (flow-field nav with openable gates) · `gunstate.js` (magazine/reserve, reload incl. per-shell, spread bloom, recoil, ADS, swap) · `crowd.js` (instanced rigid-part humanoids, 14 draw calls for all) · `synthaudio.js` (procedural sounds, panned with distance falloff) · `gamefx.js` (pooled shells, tracers, particles, decals) · `post.js` (retargetable scene/camera, film grade pass) · `weapondata.js` (`EXTRA_WEAPON_STATS`: revolver, smg).
Game layer, `projects/templates/horde/`: `map` · `zombies` · `gunmodel` · `props` · `data` · `input` · `hud` · `viewmodel` · `humanrig` (MakeHuman hero pool) · `game` · `host`.
Commands: `horde.start/state/view/quality/restart/pause/exit/describe`. Start routes: `horde`, `horde-tps`. See `HORDE.md`.
