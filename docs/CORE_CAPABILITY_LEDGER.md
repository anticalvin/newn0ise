# CORE capability ledger

## Skyline Run and bounded local preview clock

In an empty native Blank level, Build → Game → Build Skyline Run builds the peer-authored freight rooftop course as ordinary editable entities: 98 objects, 21 coins, checkpoint/recovery staircase, goal requiring 12 coins in 75 seconds. Play, use sprint and jump, and move across the roofs; falling to the service lane is recoverable using the second staircase. One undo restores the previous game title, settings, movement and entities; redo restores the course. This is a creator start, not a replacement runtime.

The original Skyline design comes from peer PR #738 head `c5016c6b0855629f5889496e0dd27c76525a4e3c`. The shipped profile lives in the existing validated version-1 `movement` scene field (19 locomotion and camera values), not a parallel `session.movement` dialect. Parkour retains the peer's jog 4.6, sprint 8.4, accel 46, decel 52, air control 19, jump 8.6, coyote .16 and buffer .18 exactly; camera and other fields use current authored defaults. Balanced/Legacy already exist. Tactical is not imported as a separate controller (its dodge-specific setting is outside the ordinary unarmed profile); Arcade acceleration/deceleration/air control and Lunar gravity are outside current safe profile ranges and are deliberately not silently clamped. No independent peer profile loader or control panel is imported.

`tools/core-clock-test.mjs` verifies 600 fixed ticks over 10 seconds at 15–144 render FPS with a four-tick maximum on a 0.5s stall, while unsupported/legacy owners keep their previous 0.05s/two-tick budget. Presentation stays capped. Pause and single-step consume only the requested fixed tick. `n0.app.clockStats()` exposes total ticks, simulated seconds and drops within the elapsed cap. This is simulation progression, not a promise of real-device rendering performance.

Native `tools/core-skyline-browser.mjs` exercises actual Blank, course creation, undo/redo, editable project pack/reopen, live SOMA, sustained physical walking and seven jumps, recovery checkpoint, coin pickups, goal and Stop. A native test on this candidate traversed all 21 coins and completed in 28.0 simulated seconds; a separate unchanged 75-second attempt with no coins failed at its actual deadline. The widened clock is scoped to supported local preview; the legacy budget remains in standalone and specialized hosts. Standalone archive/offline publishing is covered by separate existing workflow, not claimed specifically for Skyline.

PROJECT CORE, phase 1 audit, taken from source on `main` at a0f4385 (2026-12-13). One row per significant system. Every cell is a judgement from reading the file named in the Source column, not from a doc. Where a smoke group or node test exists the Verified column names it; where it says "none", nothing automated drives that system from the editor.

Legend. **Impl**: runs today. **Reuse**: a second project or module can use it without copying code. **Edit**: a creator can change it from the editor UI with no console (command palette, panel, gizmo). **Save**: it round-trips through a scene, project or its own store. **Port**: it travels in a `.n0project` to a clean browser. **Y** yes, **P** partly (note says what), **N** no, **-** not applicable.

Smoke groups run with `node tools/core-smoke.mjs <group>:` (real headless Chrome). `node --test` files are node-only. Known failing on main before this work: `character:` rest-world axes, crate `interact:`, `peaks:` in Cape Town.

## Foundation

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| Command gateway, undo (80 steps) | `core.js` `Core.exec`, `COMMANDS` | Y | Y | - | - | - | every smoke group | One entry per command. Whole-scene `pushScene` snapshots for big ops. |
| Entity registry | `entities.js` | Y | Y | P | Y | Y | `entities:`, `level:`, `components:` | Limit 2000. Parent-child works (`parent`). No instance-of-prefab link. |
| Prefab schema and validation | `schema.js`, `entities.js` `register` | Y | Y | P | - | - | `components:` | Field types: number, int, bool, color, vec3, enum, string. No asset-reference, object-reference, list or struct type (added in this milestone for references). |
| Data components (health, trigger, pickup, spawner, character, weapon, ai) | `components.js` | Y | Y | N (buttons add/remove only; fields not editable in UI) | Y | Y | `components:` | `vehicle, audio, emitter, script, light` are declared but have no system. Module components register through `ComponentRegistry`. |
| Module API and Session | `engine/module.js`, `session.js`, `index.js` | Y | Y | - | - | - | `modules:`, `engine:` | Games are `defineModule`. The one place where "no demo dependency" is real. |
| Edit and Play (level creator) | `level.js`, `ui.js` mode switch | Y | P | Y | Y | Y | `level:` | Play builds a runtime from records, Stop restores. Route-specific for other games. No apply-back. |
| Game saves and slots | `gamesave.js`, `projectstore.js` slots | Y | Y | P | Y | Y (slots in zip) | `save:`, `files:` | Separate from project data by design. |
| Seeded RNG | `rng.js` | Y | Y | - | Y | - | `rng:` | Named streams, snapshot/restore. |

## Project, assets, files

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| Project manifest, IndexedDB store | `projectstore.js`, `projects.js` | Y | Y | P (Projects sheet) | Y | Y | `files:` | Manifest v2 before this work. Migration by `migrateManifest`. One blob per project. |
| `.n0project` zip | `projectstore.js` `exportZip/importZip` | Y | Y | Y | Y | Y | `files:` (clean-browser round trip) | Content-hashed asset names. Limit 512 MB. |
| File access (open, save back, share, drop) | `files.js` | Y | Y | Y | Y | Y | `files:` | File System Access save picker for one file where supported, share sheet on iOS, download elsewhere. No directory projects. |
| Asset catalog and GLB importer | `assets.js`, `assetlib.js`, `glbimport.js`, `assets/core/catalog.json` | Y | Y | P (palette, import button) | Y | Y | `models:` | Needs `source`, `license`, `licenseEvidence`. Ids are strings, no GUID. |
| Model library and imports | `modellib.js`, `modelfiles.js`, `meshcol.js`, `scalekit.js` | Y | Y | Y (Models tab) | Y | Y | `models:` | Colliders from real geometry (voxelised boxes). Draco and KTX2 not supported (no decoder). |
| Shared assets from the 3D app | `assetlink.js`, `docs/SHARED_ASSETS.md` | Y | Y | Y | Y | Y | `studio:` | Link record (id, rev, pin) plus snapshot. Closest thing to asset provenance. |
| Resource registry, GUIDs, dependencies | `resources.js` (new, this milestone) | Y | Y | Y (Content panel) | Y | Y | `resources:` + `tools/resources-test.mjs` | See CORE_RESOURCE_MODEL.md. |
| Seed projects | `projects/*`, `tools/projects-index.mjs` | Y | P | N | Y | P | none | Command lists replayed at open. After Hours is 5,900 commands. Not authored assets. |

## Authoring tools

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| Editor: place, gizmo, outliner, snap | `editor3d.js` | Y | - | Y | Y | Y | `level:`, `workspace:` | Single-selection gizmo only; no multi-edit transform. |
| Workspace shell and inspector | `ui.js` `mountWorkspace` | Y | - | Y | - | - | `workspace:` | Scene inspector: position and component buttons. Generic form added this milestone. |
| Build kit (wall, floor, roof, stairs, room tool) | `buildkit.js`, `prefabs/room.js` | Y | Y | Y | Y | Y | `level:` | Rooms are boxes with door and window openings. No floor-plan drawing, no multi-storey, no portals. |
| Level kit | `levelkit.js` | Y | Y | Y | Y | Y | `level:` | Schema-driven parameters. |
| Direction (sequences, cameras) | `direction.js`, `directui.js`, `sequence.js`, `directdraft.js` | Y | Y | Y | Y | Y | `direction:`, `npm run test:direct` | Authored in `doc.direction`; manifest lists sequences. The best existing "authoring that is data" example. |
| Mechanics panel (handling profiles, versions, pins) | `handling.js`, `mechpanel.js` | Y | Y | Y | Y | Y | `mechanics:` | Four-layer resolve (engine, profile, project, object). Template for layered overrides. |
| DefSets (encounters, people, activities, reactions) | `defset.js` | Y | Y | P (panels) | Y | Y | `encounters:`, `people:` | Versioned, validate-whole-set, retire ids. A model for a definition resource. |
| Rules and missions | `rules.js`, `prefabs/logic.js` | Y | Y | N (JSON in a `logic.mission` entity) | Y | Y | `interact:`, `level:` | Event-condition-action interpreter works. No visual editor. |
| SDF modelling | `prefabs/sdf.js`, `docs/SDF.md` | Y | Y | P | Y | Y | `sdf:` | Recipe stays editable. |

## Gameplay and simulation

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| Player character, locomotion, clips | `actor.js`, `character.js`, `locomotion.js`, `charmotion.js`, `rigimport.js` | Y | P | P (`character.import`) | P | P | `character:` (rest-world axes fails), `clips:`, `motion:` | Three character paths exist: block figure, imported rig, MakeHuman hero (Horde). No shared definition. |
| Combat, weapons, aim | `combat.js`, `weapons.js`, `weapondef.js`, `arsenal.js`, `gunstate.js` | Y | Y | P (`weapon.create` command) | Y | Y | `weapons:`, `aim:` | Weapon definitions are data. Weapon editor UI absent. |
| Vehicles (Rapier raycast, handling, damage) | `vehicle.js`, `handling.js`, `vdamage.js`, `vehclasses.js`, `carmodel.js` | Y | P | N | P | P | `vehicles:` | Open-world has a separate kinematic car (`open-world/vehicle.js`). Handling profile is shared; the car definition is not. |
| NPCs, people, crowds, activities | `npc.js`, `people.js`, `crowd.js`, `activities.js`, `city/pedestrians.js` | Y | P | P | P | P | `people:`, `living:` | Several implementations (block people, crowd instancing, city pedestrians, geo actors). |
| Traffic and AI driving | `traffic.js`, `city/traffic.js`, `aidriver.js`, open-world `sim.js` | Y | N | N | N | N | `urban:`, `world:` | Separate city and geo traffic. |
| Navigation | `navmesh.js`, `navgrid.js`, `navcmd.js` | Y | Y | P (`nav.*` commands, `nav.link` entities) | Y | Y | `nav:`, `tools/nav-test.mjs` | Recast via recast-navigation-js (MIT), built from real colliders. |
| Interaction (doors, sit, carry, use) | `interact.js`, `interactx.js` | Y | Y | P (`components.interaction`) | Y | Y | `interact:` (crate test fails) | Affordances by entity. |
| Physics | `phys.js`, `dynents.js`, `physmaterials.js`, `fracture.js`, `breakables.js` | Y | Y | P | Y | Y | `level:`, `entities:` | Rapier 0.14 vendored. `simlite.js` fallback still imported (ENGINE_MAP). |
| Sand and granular | `sand*.js` | Y | Y | Y (tools) | P | P | `sand:` | Approximated. |
| Environment, weather, time | `env.js`, `weather.js`, `nightlook.js` | Y | Y | Y (Sky panel) | Y | Y | `entities:` | One state object is planned (CORE_OVERHAUL phase H). |
| HUD configuration | `gameplay-hud.js`, `hud.js` | Y | Y | P (`hud.configure`) | Y | Y | `firstlight:` | |

## Worlds

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| Terrain (island, sculpt, erosion) | `terrain.js`, `terrainservice.js`, Rust `n0-scene` | Y | Y | Y (brush tools) | Y | Y | `engine:` | Heightfield 256 m. `TerrainService` is the one query interface (111 call sites still bypass it, CORE_OVERHAUL). |
| Generated city | `citygen.js`, `districtgen.js`, `city/*`, `stream/cityprovider.js` | Y | P | P (`biome.build`, seed) | Y (seed) | Y | `urban:`, `afterhours:` | Deterministic from a seed. Output is merged chunks, not editable per building. |
| Streaming (sectors, LOD, fade) | `stream/*` | Y | Y | N (`stream.profile`) | - | - | `urban:` | Pure grid and queue logic. |
| Geographic world (South Africa) | `projects/templates/open-world/*`, `data/world/za/*` | Y | N (module, own storage) | P (world Edit mode: roads, props) | P (own `Storage`, not in `.n0project`) | N | `world:`, `worldsvc:`, `summit:`, `surface:` | 32 MB prepared tiles for Cape Town (339 tile files), `manifest.json` with OSM and DEM attribution. Edits keyed by OSM way id. |
| World import pipeline | `tools/world/import.py`, `geo.py`, `bake_roads.mjs` | Y | Y | N (offline tooling) | Y | N | `tools/world/check_geo.mjs`, `road_quality.mjs`, `check_surface.mjs` | OSM PBF in, tiles out. Needs the 400+ MB PBF and python. No in-browser path. |
| Voxel / SDF terrain | `projects/templates/voxel`, Rust `voxel.rs` | Y | Y | Y | P | P | `voxel:` | |
| Interiors | `prefabs/retail.js`, `prefabs/home.js`, `city/interior.js` | Y | P | N | Y | Y | `urban:` | Store compiler is data-in, deterministic. No authoring UI for a room graph or furniture layout. |
| Buildings from OSM | `open-world/buildings.js` | Y | N | N | - | - | `world:` | Procedural from footprints; cannot be replaced by an authored prefab. |

## Rendering and runtime

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| three.js renderer, post | `main.js`, `post.js`, `glsl.js` | Y | Y | P (Sky, look) | Y | Y | all | Frozen fallback. |
| Rust renderer (`?rs=render`) | `engine/crates/n0-render`, `rsrender.js` | P | Y | N | - | - | `cargo test`, `engine:` | Opt-in. Another session owns it. Not touched here. |
| Performance bench | `bench.js`, `tools/bench.mjs`, `docs/bench/` | Y | Y | N | Y (json) | - | `npm run bench` | Fixed flythrough numbers; software GL in CI so floors, not targets. |

## Publishing

| System | Source | Impl | Reuse | Edit | Save | Port | Verified | Notes |
|---|---|---|---|---|---|---|---|---|
| Export player (one HTML) | `projects.js` `exportPlayer` | Y | Y | Y (`project.exportPlayer`) | - | Y | `files:` | Inlines runtime and referenced files. No dependency report, no engine-version pin. |
| Standalone engine | `engine/standalone.js` `createStandalone` | P | Y | N | - | - | `engine:` | |
| Room games catalogue | `docs/ROOM.md` | P | - | N | - | - | none | Publishing flow not unified with export. |

## Demos (evidence, not exceptions)

| Demo | Module | Authored as a project? | What a creator cannot do today |
|---|---|---|---|
| Blank level | core | Yes | Edit component fields, define prefabs. |
| Generated City / After Hours | `prefabs/district.js`, `commands.json` | Command list | Edit a building, replace a prop class. |
| Cape Town / South Africa | `open-world` | No | Import a region, edit a feature and keep it across reimports, enter any building. |
| First Light | `first-light` | Module with data | Edit missions without JSON. |
| Horde, MMA, Voxel, Arcade, Platformer, Top-down | templates | Modules | Reuse their characters, vehicles, rules in Blank. |

## Duplications to consolidate or retain deliberately

| Duplication | Where | Decision |
|---|---|---|
| Terrain access (island, geo, city) | `terrain.js`, `geo/terrain`, `terrainservice.js` | Retain; funnel through `TerrainService` (CORE_OVERHAUL A3). |
| Characters (block, imported, MakeHuman, city people) | see Gameplay | Define one `character` resource (phase 6) and adapters. |
| Cars (Rapier raycast, kinematic geo car, city AI cars) | `vehicle.js`, `open-world/vehicle.js`, `aidriver.js` | One vehicle definition resource; keep both simulations behind it (phase 6). |
| Traffic and pedestrians (city vs geo) | `city/*`, `open-world/sim.js` | Share definitions, keep two schedulers (phase 6). |
| Scene docs vs `.n0level.json` vs `.n0scene` | `core.js`, `level.js` | `.n0scene` is the document; `.n0level.json` stays as import. |
| Seed projects as command lists | `projects/index.json` | Convert to authored scenes as demos are migrated (phase 7). |
