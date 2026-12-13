# CORE authoring roadmap

Phase order follows the PROJECT CORE brief (section 21). One PR per slice, each shippable, each ending with an automated test and a real-browser check. Nothing here replaces working tech; the Rust renderer track in [CORE_OVERHAUL.md](CORE_OVERHAUL.md) and [ENGINE_ROADMAP.md](ENGINE_ROADMAP.md) continues independently and `engine/` and `src/core/rsrender.js` are not touched by this programme. Evidence behind the order is in [CORE_ARCHITECTURE.md](CORE_ARCHITECTURE.md) and [CORE_CAPABILITY_LEDGER.md](CORE_CAPABILITY_LEDGER.md). Status words are literal: **Done**, **Partial**, **Planned**.

Target: the Cape Town acceptance test (brief section 19), then the secondary tests (section 20).

## Phase 1: audit and contracts. Done (this PR series)

Five documents (architecture, ledger, resource model, this roadmap, technology assessment). Method: source read, not docs. Highest-leverage bottlenecks named in CORE_ARCHITECTURE.md.

## Phase 2: project filesystem, registry, content browser, persistence

| Slice | What | Status |
|---|---|---|
| 2a | Resource registry with GUIDs, dependencies, rename/move/replace/delete safety, manifest v3, Content workspace in Blank, `.n0project` round trip | **Done** (milestone 1). Node tests (14) and browser smoke group `resources:` (5). |
| 2b | OPFS content-addressed blob store for model files (IndexedDB fallback per blob), asset records hold `{meta, hash}`, old inline records migrate on restore, `storage.status` / `storage.prune` | **Done** (this slice). Chrome smoke `storage:`. Limit: Safari writes OPFS from the main thread through `createWritable`, which can fail; the store then falls back to IndexedDB for that blob. A sync-access-handle worker is the next hardening step. |
| 2c | Folder projects: save to / open from a directory (the exact layout of an unzipped `.n0project`), content-addressed assets so unchanged files are skipped, handle remembered per project | **Done** for Chromium (`showDirectoryPicker`; Content panel buttons appear only where supported) and tested against OPFS directory handles. Other browsers keep `.n0project` zip export. No auto-save to the folder yet. |
| 2d | Revision snapshots (named checkpoints in the project, restore) | Planned. |
| 2e | Resource thumbnails and previews in the browser (models render a turntable still) | Planned. |

## Phase 3: universal authoring, prefabs, inspectors

| Slice | What | Status |
|---|---|---|
| 3a | Schema inspector (transform, prefab parameters, component fields) on `entity.set`, field type `asset` | **Done** (milestone 1). Verified in Chrome. Component add/remove buttons stay. |
| 3b | Prefab as data: a prefab resource (`kind: prefab`, `Prefabs/<name>.n0prefab`) holds a record tree; an instance is a root `prefab.instance` plus linked child entities; per-instance overrides are computed as a diff against the definition; Apply folds an instance into the prefab and updates the others, keeping their overrides; variants; Unpack; "Make prefab" in the inspector | **Done** (this slice). Commands `prefab.create/variant/place/apply/revert/unpack/list/inspect/delete/export/import`. Node tests (9) and Chrome smoke group `prefabs:` (4). Limits: the library rides in the scene document (per scene; `prefab.export/import` and `.n0project` carry it between scenes), nested prefabs are refused, a variant can change but not add parts, single selection tree only. |
| 3c | Variants and propagation: edit a prefab, instances update, overrides survive. Dependency graph already tells which scenes are affected | Planned. |
| 3d | Multi-select and multi-edit, groups, snapping presets | Planned. |
| 3e | Edit and Play separation: snapshot on Play (entities, prefab library, camera, selection, undo history), restore on Stop, explicit `play.apply` / "Keep these changes" (one undo step), autosave and project save use the snapshot while Play runs | **Done** (PR stacked on #188). Node tests (2), Chrome smoke group `play:` (2, includes an 8-cycle leak check). Limits: First Light, Horde and streamed-world routes keep their own frame branches and are not snapshotted; terrain edits during Play are not covered. |

## Phase 4: geo world integration (the Cape Town path)

| Slice | What | Status |
|---|---|---|
| 4a | Region as a project resource: `Worlds/` kind, the open-world module reads its region and edits from the project instead of its own `Storage`; `.n0project` carries the edits (roads, props) | Planned. Edits already keyed by OSM way id. |  **Partly done:** a geo set is a project resource (`Worlds/<name>.n0geo`, kind `geo`) that rides in the scene document, so it round-trips in `.n0project`. The streamed GeoWorld still reads its own storage.
| 4b | Persistent geographic feature ids and an override layer per feature that survives a re-import | **Done at the scene level** (`geo.import/reimport/inspect/override/build/delete`): OpenStreetMap ids (`osm:way/123`) or a geometry hash become the feature id, overrides (hide, rename, levels, height, move, rotate, colour, replace) are keyed by it, `geo.reimport` keeps overrides on surviving features and reports added, removed, changed and orphaned. Node tests (7), Chrome smoke `geo:` (2). Limits: GeoJSON only, buildings and roads only are built (as footprint boxes and strips, max about 400 at a time), local equirectangular frame; trees, areas and places are imported and listed but not built; the streamed GeoWorld does not read these overrides yet. |
| 4c | Replace a generated building with an authored prefab | **Done** for geo sets: override `replace:"<prefab ref>"` makes `geo.build` place that prefab instance at the footprint (tested). Not wired into the streamed GeoWorld. |
| 4d | Import workflow UI: pick a region and layers, preview coverage, use prepared tiles. The offline pipeline (`tools/world/import.py`) stays; the UI imports its output and says plainly what needs the tool | Planned. Pipeline needs the 400 MB+ PBF and python, so a "prepared dataset" import is the supported route. |
| 4e | Hierarchical, virtualised outliner for streamed cells (never millions of entities) | Planned. |

## Phase 5: buildings and interiors

Floor-plan drawing, multi-storey, openings, stairs, roofs, rooms and portals, furniture, collision and nav generation, save as prefab, place in a geo world. Starts from `buildkit.js`, `prefabs/room.js`, `furniture.js`, `navmesh.js`. Needs 3b. Planned.

## Phase 6: shared gameplay contracts

Vehicle, character and population definitions as resources with adapters over the existing simulations (`vehicle.js` and the geo car, block figure, imported rig and MakeHuman, city and geo pedestrians). `handling.js` (four-layer profiles) and `defset.js` are the patterns. Planned.

## Phase 7: visual gameplay logic and demo migrations

A visual editor over `rules.js` (triggers, conditions, actions, objectives) and `logic.*` prefabs, templates for common patterns; migrate demos (After Hours first, it is a command list) into authored projects. Planned.

## Phase 8: optimisation, packaging, publishing

Benchmarks for authored scenes and geo cells; export with dependency report, engine-version pin and asset validation; Room games catalogue publish. Mobile performance is measured on devices, not emulated viewports. Planned.

## Acceptance tracking

| Brief step | Needs | Status |
|---|---|---|
| 1 import a Cape Town neighbourhood | 4a, 4d | Planned (prepared Cape Town tiles exist; no in-editor import) |
| 2 generate terrain, roads, buildings | 4a | Works in the open-world module, not as a project |
| 3 inspect geo features | 4b | Partly: `world.road.inspect`, `world.building.inspect` commands, no UI |
| 4 modify a building | 4b, 4c | Planned |
| 5 create a building | Phase 5 | **Done for rectangular plans** (`building.create/furnish/inspect/list`, Build panel): rooms with shared walls, door/window/gate openings, floor slabs, a stairwell cut in the upper slab, stairs, gable/flat roof, furniture per room type, one undo step each, then `prefab.create` saves it. Limits: rectangular rooms only, every floor uses the same room layout, one stair stack, no per-room materials yet. |
| 6 furnish an enterable interior | Phase 5 | Planned (furniture and store interior exist) |
| 7 playable character | Phase 6 | Works in Blank |
| 8 drivable vehicle | Phase 6 | Works (vehicle.js), placeable from Spawn |
| 9 traffic and pedestrians | Phase 6 | Commands only |
| 10 lighting, weather, time | exists | Sky panel (Done) |
| 11 interactive objective | Phase 7 | Rules as JSON only |
| 12 to 14 Play, explore, Stop | 3e | Works for levels |
| 15 to 16 save, reopen in a clean browser | 2a | **Done** for registry, scenes, models |
| 17 export a working game | Phase 8 | `project.exportPlayer` works; no dependency report |

## Next after this PR

3b (prefab resources) is the highest-leverage next slice: buildings, interiors, vehicles and characters all become prefabs. 2b/2c are valuable but not blocking. A decision for the user: whether the project directory format (2c) should come before 3b.
