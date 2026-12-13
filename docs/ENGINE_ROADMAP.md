# Core engine roadmap

The [Unified Simulation migration report](UNIFIED_SIMULATION.md) tracks the current runtime rollout, browser evidence, and remaining release gates.

Source: CORE_ENGINE_PLAN and the master prompt. One PR per phase step. Status words are literal: **Done**, **Partial**, **Planned**.

| Phase | Outcome | Status |
|---|---|---|
| 0 Stabilise | Vendor three + Rapier (offline), delete `.bak`/junk, docs truth pass, cycle check, test runner | **Partial** (see ledger) |
| 1 Spine | Session, InputStack, Systems, component schemas, merge duplicate weapons/vehicle/terrain/UI | **Partial** (step 1: Session, InputStack, Systems landed; see ledger) |
| 2 Projects, storage, export | Project manifest, IndexedDB/OPFS, `.n0project`, export player | Planned |
| 3 Gameplay as data | Rules, triggers, spawners, HUD widgets, templates | Planned |
| 4 Characters and AI | AnimationMixer, skinned characters, ragdoll, navmesh | Planned |
| 5 Assets and scale | KTX2/meshopt, auto colliders, LOD, scatter, streaming | Planned |
| 6 Presentation | three.quarks VFX, audio mixer, quality presets | Partial: quality presets (Low/Med/High/Ultra from Settings) cap render scale and set the shadow filter; no bloom, SSAO or grading in the presets yet. VFX and audio mixer Planned |
| 7 Connect Studio | Studio models, avatar, Effects looks, Nodes materials in Core | Planned |
| 8 Optional | Multiplayer, collaboration, sandboxed scripts | Planned |

## Phase 0 ledger
| Item | Status |
|---|---|
| three 0.187.0 and Rapier 0.14.0 bundled, import map and Rapier CDN import removed from `core.html` / `physics.html` | Done |
| `vehicle.js.bak` and tracked `tmp/oldshots` removed | Done |
| Circular-import check (`tools/check-cycles.mjs`) | Done, wired into CI (`.github/workflows/checks.yml`, with `check:projects` and `check:bundles`) |
| `docs/ENGINE_MAP.md`, this file, `THIRD_PARTY.md` entries, `CORE_EDITOR.md` "Blank island" fixed | Done |
| Rust all-in Phase 0 (MIGRATION.md): `?bench=1` + `npm run bench` baseline, seeded RNG streams (`rng.js`, `rng.seed` command), ocean height window rebuilt when streamed terrain changes (test fixed), `npm run lint:engine` clean, `npm run size:engine` | **Done** |
| Playwright runner replacing the custom Chrome-path CDP runner | **Planned** (still `tools/core-smoke*.mjs` with a local Chrome) |
| Remove `sim.js` / `simlite.js` fallback | **Planned**: `simlite.js` still provides `Boulders`; removal needs a parity port first |
| Archive prototypes to `archive/`, tag `pre-core2` | **Planned** |
| Unused-export scan and dead-code removal | **Planned** |

## Architecture programme (M1 to M5)
| Milestone | Status |
|---|---|
| M1 Spine: `n0/engine` package, Module API, templates out of Core | **Done** for the package, API and the seven templates (see below); public import surface for templates, moving the remaining `app.geo.active` readers onto events and a Rust-backed ECS store are **Planned** |
| M2 World (hybrid terrain, SDF voxel chunks, destruction, streaming) | **Partial**: voxel chunks, brushes, meshing (in a worker), colliders, undo, sparse saves, the far-field rings, the wheeled-car tunnel gate and Voronoi prefracture (tier b) are Done; structural collapse (tier c), navmesh, joining the old island terrain are Planned. See [WORLD_VOXEL.md](WORLD_VOXEL.md) |
| M3 Buildings (kits, generator, interiors, navmesh) | Planned |
| M4 One toolset (shell, workspaces, play-in-editor, split `studio3d.js`, one vendored three) | Planned |
| M5 Presentation (WebGPU path, quality budgets) | Planned |

### M1 ledger
| Item | Status |
|---|---|
| `src/core/engine/`: Engine, `defineModule`, ComponentRegistry, Store, World, Session/InputStack/Systems, `createStandalone` | **Done** |
| first-light, horde, geo (as `open-world`), `game.js` (as `arcade`) moved to `projects/templates/*` and registered with `engine.use` | **Done**, behaviour unchanged (smoke groups `horde:`, `world:`, `level:`, `first` pass) |
| Mode flags removed from `main.js` | **Done** for frame branches, start routing, commands, input capture; readers elsewhere remain (see ENGINE_MAP) |
| New templates on the same API: platformer, top-down, sandbox builder | **Done**, each one file; smoke group `modules:` |
| Core character walk: knee folds only on the swinging leg and the foot stays level; unarmed arms are damped springs that lag and sway, rigid only when carrying a gun, aiming, blocking or in a fight stance (`character.js`, test `modules: walk cycle`) | **Done** for the block figure used by Core and the open world; the MakeHuman rigs (First Light hero, Horde heroes) have their own pose code and are **Planned** |
| Per-system fixed-step registration from a module (`session.systems.add` is available, the shipped templates still run their own loops) | Partial |
| Perf numbers | Not measured in M1 (no runtime change to the hot path); none recorded |

## Phase 1 ledger
| Item | Status |
|---|---|
| `session.js`: Session (state boot/menu/edit/play/pause/result), InputStack, Systems | Done |
| `inputOwner()` deleted; every caller uses `app.session.owner()` | Done |
| Input ownership pushed/popped at the activation sites: modal sheets (DOM watcher), first-light host, geo world, first-person shooter, car (vehicle) | Done |
| Fixed step is an ordered system list (control, grab, weapons, combat, rules, physics, aim, vehicle) with enable flags and `?debug=1` per-system timing | Done |
| Remaining systems from the plan (character, pickups, ai, camera, audio, vfx, ui) as separate fixed-step systems | Planned: character, pickups and ai still run inside `combat`/`rules`; camera, audio, vfx and ui run per frame, not in the list |
| Mode flags removed (`shooter.active`, `firstLight.active`, `geo.active`, `lv`, arena) | **Partial**: `shooter.active`, `geo.active` and `firstLight.active` are now read-only views of the Session input stack (`session.has('fps'|'geo'|'firstlight')`); nothing stores them, so they cannot go stale. About 30 readers still say `x.active` (they read the session through the accessor). `app.lv` is the level runtime object, not a flag, and stays. `arena` and each module's private bookkeeping (e.g. `geo.loading`, `geo.ready`) remain. Smoke test `session:` |
| One shared rebindable binding table (keyboard, mouse, touch, gamepad) | Planned: bindings are still in `input.js` |
| `schema.js`: prefab schemas ({name, type, min, max, step, default, label, group}) and component declarations; validation derived from the schema | Done for prim.*, the level kit (blocks, ramp, props, pickups, fighters, car, light, spawn). `build.*`, `asset` and `model.online` keep their own validators and declare components and labels only |
| Details panel generated from the schema (the hand-written car, light, size, colour and boulder blocks were deleted) | Done for schema prefabs; `build.*` and assets keep their custom rows |
| `describe` lists every prefab with components and parameters; console `prefab` and `prefab <name>` | Done |
| Components (model, collider, rigidbody, character, health, weapon, pickup, vehicle, ai, trigger, spawner, light, audio, emitter, script) | **Partial**: `health`, `trigger`, `pickup`, `spawner`, `character` (team, speed, contact damage), `weapon` (an Arsenal, `entity.fire`, `entity.reload`) and `ai` (idle, follow, flee, patrol) are real (`components.js`). Any entity can gain or lose them (`component.add` / `component.remove`, undoable, Components buttons in the Scene details panel) and a `components` step in the Play runtime reads them (events `health.damaged`, `entity.died`, `trigger.enter/exit`, `pickup.collected`, `spawner.spawned`; command `entity.damage`). Runtime state (hp, timers, spawned entities) dies on Stop and records are never written in Play. `ai` moves the entity's object, not its collider, and steers straight at the target (no navmesh, no obstacle avoidance). The other declared names (vehicle, audio, emitter, script, light) still only describe prefabs. Not yet: prefab-level defaults for these four, the step running outside Play, `entity.set` undo removing a component added later, rules reading hp. Smoke group `components:` |
| Weapons: one shared stats table `weapondata.js`, one definition record per weapon (`weapondef.js`), and now ONE state machine, `arsenal.js` (inventory, magazine, reserve, cooldown, reload, events `weapon.fired/empty/reload.start/reloaded/given`, snapshot/restore). `guns.js` and `weapons.js` are views over it (`guns.inv`, `shooter.ammo`, `reloading`, `fireCd` are accessors of it) | **Done for state and rules**. The two views still keep their own pose, recoil, tracer and impulse code, and the shooter's Blaster/Repeater mini-game weapons stay outside `weapondata.js`. Entities can own an Arsenal through the `weapon` component (below), so a horde mode needs no view. `gamesave` does not yet store the arsenal (`snapshot()` exists, not wired) |
| Vehicles: the streamed world's car now uses the same `carMesh` as the level car (the hand-built box car in `geo/vehicle.js` was deleted) | Done for the model. The two cars still have different dynamics (arcade kinematic car on streamed terrain vs Rapier raycast vehicle) because the world has no Rapier world; one dynamics model is **Planned** and depends on putting world tiles into Rapier |
| Terrain: `terrainservice.js` gives one interface (`app.ground.heightAt / normalAt / materialAt`) over Core terrain and the streamed world; footsteps use it | Partial: new code should use `app.ground`; existing callers still use `terrain.hAt` and `geo.heightAt` directly |
| `workspace-ui.js` folded into `ui.js`; the six `patch(ui, ...)` monkey-patches became `before:`/`after:` UI hooks (`ui.on`) | Done. The three `patch(a, ...)` wrappers on `start`, `importScene` and `exportScene` are still there |
| CharacterRig interface | Planned |
| Existing modes run through Session with parity tests | Partial: Blank level, Coast, island and first-person checked by the level and living test groups; World, First Light and the shooter games were not re-run |

## Phase 2 ledger
| Item | Status |
|---|---|
| Project manifest `{format, version, name, template, startScene, scenes[], assets[], rules, tests}` with a versioned `migrateManifest` | Done. `rules` and `tests` are stored but nothing executes them yet |
| `projects/index.json` registry and 10 seed manifests, generated by `tools/projects-index.mjs` (checked by `npm run check:projects`) | Done for: blank-level, coast-demo, physics-sandbox, proving-ground, shooting-range, drone-arena, coin-run, first-light, combat-lab, vehicle-yard. Seed manifests point at the existing start routes; they do not hold scene files |
| `ai-arena`, `animation-test`, `perf-stress` seed projects | Planned: they need the Phase 4 and 5 systems (navmesh, skinned characters, instancing) |
| Project browser is the XMB Projects category (replaces the start sheet): Recent row, saved projects with thumbnails, Open / Save / Save as / Duplicate / Rename / Export / Delete (confirmed) / Info, storage usage, `navigator.storage.persist()` | Done. "Duplicate as template", "Run tests" and "New project from template" are not built. Gamepad and touch paths are tested with synthetic events only, not on hardware |
| IndexedDB store (`projectstore.js`): named projects and autosave; localStorage is tried first, IndexedDB takes over when it is full; quota and write failures are shown | Done. OPFS is not used |
| `.n0project` zip (fflate 0.8.2, manifest v2): manifest, every scene, all used assets under hashed names (`assets/<sha256-prefix>.ext` plus `assets/index.json`), `saves/N.n0save`, `thumb.jpg`; streamed with progress and final size; imports are validated and refused with a message, never a crash; v1 files migrate | Done. Round trip (imported model, save mid-play, export, wipe storage, reopen, continue from the slot) is the `files:` smoke group. The test wipes the kv keys and localStorage, not a real "clear site data" |
| Export player: one self-contained HTML (runtime, wasm, scene, bundled models and sounds, and imported assets) that runs offline with no editor; the Tune panel is locked unless `debug` is set or `?debug=1` | Done and covered by a `files:` test |
| Save slots stored with the project (`save:<pid>:<n>`), shown in Play; export alone as `.n0save`, included in `.n0project` | Done. A slot stores the scene doc, player position, yaw and health, progress, inventory count, mode and camera. Moving physics props are not snapshotted and mission state is stored but not re-injected |
| Open file, drag-and-drop, PWA `file_handlers` (`.n0project`, `.n0save`), File System Access write-back, Web Share, download fallback | Done in code. Only the download and open paths are exercised in headless Chrome; File System Access and Share were not run on real browsers or iOS |
| Autosave (150 s and on page leave), "Restore unsaved work?" after a crash, export offered when storage is full | Done; crash recovery has a `files:` test |
| XMB shell for Core (category bar, spring item lists, context menu, WebGL wave, synthesised sounds, boot, pause and editor panels) | Done. Wave seen only under software GL, 60 fps on mobile not measured, editor and HUD re-skinned through tokens and overrides rather than rewritten |
| Test projects declare checks and `npm run test:project -- <id>` runs them | Planned: manifests list a `boots` check only |
| 20 MB scene round trip | Not measured: the IndexedDB path is tested with a small scene and a forced localStorage quota failure |

## Rust engine ledger (Phase 1: core)
| Item | Status |
|---|---|
| Cargo workspace `engine/` (math, assets, scene, engine, render, wasm), exact pins, `Cargo.lock`, licences in `engine/licenses/` | Done |
| CPU module `assets/engine/n0engine_bg.wasm` (about 166 KB) loaded by `core.html`; JS paths kept as the fallback (`?rust=0`, or no WebAssembly) | Done |
| Terrain generation and biome paint in Rust (same seeds give the same world as the JS generator, checked for 5 presets x 3 seeds) | Done |
| Grass scatter in Rust, writing the instance matrices and colours into the InstancedMesh arrays | Done |
| Save packing (`Terrain.pack/unpack`) via the Rust delta codec | Done, performance-neutral (both are about 0.1 ms) |
| `terrain.erode` command: thermal erosion on Rust CPU or on WebGPU (WGSL compute), undoable | Done. GPU path needs a WebGPU adapter; otherwise CPU |
| Frame loop and statistics: one `rust.frame()` call per frame, p50/p95/p99 ring, shown in `?debug=1` and `n0.telemetry().engine` | Done |
| Scene store (generational entities, hierarchy, batched world matrices, frustum culling, JSON), batched command buffer and events | Working in the engine and tested through the page; **not yet driving Core entities** (Core entities are still `entities.js` records and three meshes). Phase 2 attaches it to the renderer |
| Rapier in Rust, Rayon / threads | Planned. Rapier 0.14.0 stays in JS. Threads need SharedArrayBuffer, which needs COOP/COEP headers GitHub Pages cannot send |
| SIMD build (`+simd128`) | Not built; the kernels are scalar noise, not vectorisable without a rewrite |
| WebGPU view of terrain, sea and grass (`renderer.preview`, 3 draw calls, 0.22 ms GPU on a Mac) | **Approximated**, opt-in corner canvas; not the renderer |
| Studio SDF boolean grid (mesh to signed distance) in Rust, 2.4-2.8x over the three-mesh-bvh path, identical output | Done; JS paths kept as fallback |
| WebGPU renderer for the full scene (entities, shadows, post, PBR) | Planned. three.js WebGL stays the renderer and the fallback |

## Engineering ledger (directive: unified living world engine)
| Date | Decision | Why | Compatibility |
|---|---|---|---|
| 2026-11-28 | Interaction foundation: `interact.js` + `prefabs/interactive.js`; affordances declared per prefab, one runtime, runtime state kept out of records. See `INTERACTION.md` | Audit found no shared interaction system: the retail door is private code and writes `doorOpen` into the saved record, so Play changes the authored project | Additive. New prefabs `interact.*`, new commands `interact.discover/perform`, new component name `interaction`. Old `store.door` untouched until it is migrated |
| 2026-11-28 | Baseline: `test:core` first 91 tests passed, 1 failed (the known ocean height test); the run was stopped before finishing, so there is no full-suite number for this revision | time | none |
| 2026-11-29 | Missions + triggers: `rules.js` (event-condition-action), `logic.zone`, `logic.mission`, lock/unlock; the delivery mission is data in `level.sample`. See `INTERACTION.md` | The acceptance scenario needed gameplay as data, not code | Additive. New prefabs, commands `mission.*` / `rules.*`, records never written in Play |
| 2026-11-29 | NPC social layer: `npc.js` (needs, rude manner, mood, greet/insult), `InteractWorld.discover(actor, wide)`; level fighters only, arena and living fighters keep the old aggro-on-proximity brain | Directive: NPCs choose interactions; user asked for rude, hostile on bump, greet and insult | Additive; `Brain` aggro now defers to `a.social` when present |
| 2026-11-29 | First Light walking uses the editor's locomotion (`locomotion.js`, constants shared with `TUNE`): constant acceleration, coyote, jump buffer, variable jump, auto-step 0.38 m, eased turning; ledges are walked onto; cars, traffic and pedestrians are solid; shut doors push you out | User asked to take the blank editor's movement to First Light; the old damped-velocity walk and flat ground let the character stand inside things | Kernel stays pure and deterministic; `tools/first-light-test.mjs` has 5 new tests |
| 2026-11-29 | Streamed world: roads are carved into each tile's height grid (`carveRoads`), ribbons drape on the carved ground; border samples never carved so seams stay exact | Roads were laid on top of the ground with banks | Walking, driving, buildings and props all read the carved heights |
| 2026-11-29 | Sit, carry1 and carry2 held poses; seated actors have their feet on the floor | A seated character stood upright inside a lowered chair | Additive |
| 2026-11-30 | Editor camera like the regular 3D page: left-drag on empty space orbits, right-drag or shift-drag pans, a click deselects; the user asked for it | Left-drag on empty space used to deselect and do nothing, so orbiting needed the right button | Terrain editing keeps the old mapping (right-drag orbit) |
| 2026-11-30 | Physics props (crate, barrel) are carryable: `liveBody`, held body becomes a kinematic sensor, put down or thrown as a dynamic body (click throws) | Characters could not pick up props, only drag them with the grab ray | Additive; carry affordance on `prop.crate` and `prop.barrel` |
| 2026-11-30 | After Hours: `drivefx.js`, `nightlook.js`, `intro.js`, `lift.js`, `prefabs/home.js`, `prefabs/race.js`, `race.js`, `aidriver.js`, `minimap.js`, `gamesave.js`, `device.js`, `phone.js`; commands `look.set`, `weather.set`, `intro.*`, `race.*`, `save.*`, `phone.*`. See `AFTER_HOURS.md` | Showpiece demo that exercises the shared runtime; every piece is a reusable capability | Additive. Play now refreshes entity colliders; Stop resets sliding parts, toggles and the lift; vehicle drag no longer accumulates |
| open | Next consolidation: move `retail` door/products onto affordances; sit-down and pick-up transition animations; carried items on hand bones | | |

## Known failing tests
- `level: the player walks up a ramp and up stairs`: fixed. It was a test bug, not an engine bug: three of the four approaches walked into the tall end or the flanks (walls), and the one real approach needed about 270 fixed steps at walking speed, more than the 300-step budget allowed from 6 m away. I tried a stair-assist in `phys.js` (hand back unspent travel after a step-up); it made climbing slower, so it was reverted.
- (flaky, passes alone: `world:` tests sometimes report "not ready" when the streamed world is slow to load under software GL.)
- `world: ocean reuses Core water ...`: ocean height window disagrees with `GeoWorld.heightAt`.
- Not re-run after this PR: the full suite (only `level:`, `world:`, `assets:` groups were run; `character:` was run and its one failure was a test edit of mine, reverted).

## Open decisions
- Rapier 0.14.0 vs 0.21.0: kept 0.14.0 so behaviour is unchanged; upgrade separately with the physics tests.
- Whether the Playwright port keeps the in-page test bodies (recommended: yes, only swap the driver).

## Horde ledger
| Item | Status |
|---|---|
| Round director, flow-field nav, gun state machine, instanced crowd, synth audio, pooled combat FX, film grade pass as engine modules | Done in code, covered by 15 `horde:` smoke tests |
| Horde (first and third person) and a three-round third-person variant as registry projects, opened from the XMB | Done |
| Hero rig (skinned MakeHuman) for the nearest zombies and the third-person player | Approximated: bone mapping tuned by eye, clothes render dark, skipped on low quality, not covered by smoke (tests run with `hero=0`) |
| 60 fps on a mid-range phone | Not measured. Headless software GL only (see HORDE.md) |
| Rapier ragdoll, ray gun, more maps, rebinding, weapon/vehicle unification | Planned |
