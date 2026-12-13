# Core architecture (as built)

```
core.html / src/core/ui.js            dock, Place panel, Use button, keyboard, pad
        ↓ semantic actions
Core.exec({cmd,...})  (core.js)       one gateway for UI, console, pad, MCP (api.js), tests
        ↓ validated, one undo entry per command
Scene state   terrain · env · palms · boulders · worlds · ENTITIES (entities.js)
        ↓ derived, never saved
three.js objects · Rapier colliders (phys.js) · instanced batches
```

## Authoritative data

`Entities` holds plain records `{id, prefab, parent, transform{position, rotation(radians), scale}, parameters, components, state, tags}`. Meshes and colliders are rebuilt from records on load. Records are saved in `n0ise.core.scene` **version 4** as `entities` (plus `assetsUsed`); version 2 and 3 files still load (no entities). A prefab registers `validate(params)`, optional `initState/validateState`, and `build(rec, ctx)` returning `{object, colliders(), instanceCount?, tick?, dispose?}`.

Built-in prefabs: `prim.box|sphere|cylinder`, `asset` (catalog asset by `assetId`), `retail.convenience`.

Invariants: ids are unique and stable; transforms are metres, Y up, radians (`rotationDeg` is converted at the edge); every command returns `{ok}` or `{ok:false, code, msg, path}`; a failed command changes nothing and adds no undo entry (tested); one command = one undo entry.

## Assets (`assets.js`, `assetlib.js`, `assets/core/catalog.json`)

Searchable catalog (`asset.catalog`, `asset.inspect`, `asset.place`) with size, triangle count, tags, source, licence and licence evidence for each entry. The 10 shipped entries are generated in code. The GLB importer (`Assets.register` + `ensure`) is size-limited (8 MB), cached, normalised to metres with the pivot on the floor, and refuses a file without `source`, `license` and `licenseEvidence`. See [CORE_ASSETS.md](CORE_ASSETS.md).

## Store compiler (`prefabs/room.js`, `prefabs/retail.js`)

`room.js` is pure geometry: walls with real door and window openings (sill, lintel), floor, ceiling, as local boxes used for both drawing and colliders. `retail.convenience` lays out shelves in rows with a clear central walkway and a clear zone inside the entrance, a counter, a door on a hinge, and fills every shelf tier with products. A product slot exists if `hash(seed, key) < stock`, so the same record always gives the same store; keys look like `store001/s03/t2/c11d1` and are saved as a sparse `removed` list in the entity's `state`. Draw calls: shell 1, roof 1, shelves 1, products 3 (one `InstancedMesh` per product type), plus the door, counter and glass.

## Commands added

`entity.create|set|remove|inspect|list`, `asset.catalog|inspect|place`, `prefab.build`, `store.door`, `product.take|return`, `interact.use`. All are in `describe` and reachable through `n0_core`.

## Tests

`npm test` = bundle check, parity, UI budgets (now including Core), and `tools/core-smoke.mjs` (+ `core-smoke-extra.mjs`) which drives the real page in headless Chrome. `node tools/core-smoke.mjs --shots` also writes store screenshots to `ui-shots/`. `core.html?debug=1` shows live telemetry; `n0.telemetry()` returns it.

---

# Architecture 01: the universal authoring environment (target and gap analysis)

Added by PROJECT CORE phase 1. Everything above is **as built** and stays true. Everything below is split into **what the audit found on `main` (a0f4385)** and **the target that evolves it**. Nothing here replaces working tech. Companion files: [CORE_CAPABILITY_LEDGER.md](CORE_CAPABILITY_LEDGER.md), [CORE_RESOURCE_MODEL.md](CORE_RESOURCE_MODEL.md), [CORE_AUTHORING_ROADMAP.md](CORE_AUTHORING_ROADMAP.md), [CORE_TECHNOLOGY_ASSESSMENT.md](CORE_TECHNOLOGY_ASSESSMENT.md). Older docs it builds on and does not contradict: [CORE.md](CORE.md), [CORE_EDITOR.md](CORE_EDITOR.md), [CORE_OVERHAUL.md](CORE_OVERHAUL.md), [ENGINE_MAP.md](ENGINE_MAP.md), [ENGINE_ROADMAP.md](ENGINE_ROADMAP.md), [WORLD.md](WORLD.md), [../MIGRATION.md](../MIGRATION.md).

## The rule

If CORE can do it, a creator can author, configure, save, reproduce and publish it from inside CORE with no agent, terminal, console or source edit. Blank is the canonical authoring environment. Agents change the engine (`src/core`, `engine/`); humans change projects (through commands, which the editor and agents share).

## Layers today and where the seams are

| Layer | Lives in | Notes |
|---|---|---|
| Engine runtime | `src/core/engine/` (Session, InputStack, Systems, Module API, ECS), `src/core/*.js`, Rust crates in `engine/` | Module API means a game is a `defineModule` (routes, commands, components). Games sit in `projects/templates/*`. |
| Authoring tools | `src/core/editor3d.js`, `ui.js` (`mountWorkspace`), `direction*.js`, `mechpanel.js`, `xmb/` | All of them call `Core.exec`. None owns scene state. This is the strongest property of the codebase. |
| Project data | `projectstore.js` (manifest, IndexedDB, `.n0project`), `projects.js` (save, open, export) | One manifest, N scene documents (`n0ise.core.scene` v4), assets by content hash. |
| Reusable assets | `assets.js`, `assetlib.js`, `modellib.js`, `assetlink.js`, catalog `assets/core/catalog.json` | Referenced by string id. **No stable identity, no dependency graph (this PR starts it).** |
| Gameplay definitions | `components.js`, `rules.js`, `defset.js` (encounters, people, activities), `handling.js`, `weapondef.js` | Data with schemas and versions. Rules and `logic.*` prefabs exist but have no visual editor. |
| External source data | `data/world/za/*` (OSM and DEM derived tiles), `tools/world/*` | Offline pipeline (python and node). Provenance is in `manifest.json`. |
| Generated or optimised | `assets/core.js` bundle, baked roads in tiles, navmesh, merged colliders | Not separated from authored data in the project filesystem yet. |
| Runtime state | `ComponentWorld`, `gamesave.js`, `GeoWorld.edits` | Game saves are separate from project files (verified in `save:` smoke group). |
| Published builds | `project.exportPlayer` (one inlined HTML) | Works; no dependency report, no runtime version pin. |

## Demonstrated problems (each has a source reference; speculation is excluded)

1. **No asset identity.** Entities hold `parameters.assetId` as a string. A rename breaks every reference; the only remap code is `remapAssetIds` in `projectstore.js`, used on import collisions. `assetIds()` finds dependencies by scanning fixed field names, so anything that stores a reference under another key is invisible to export.
2. **Prefabs are code, not data.** `Entities.register` takes a JS `build(rec, ctx)`. A saved record keeps `prefab` and `parameters` only. There is no prefab asset a creator can edit, no instance-to-source link, no overrides. (`entities.js` `normalize`, `docs/CORE_EDITOR.md` limits: "no prefab hierarchy editing".)
3. **The inspector reaches only part of the data.** `ui.js` Scene workspace edits position and adds or removes components; component parameters and prefab parameters have no fields there. `editor3d.js` `panelScene` has schema fields for prefab parameters only. Components have schemas (`components.js` `DATA_COMPONENTS`) so a generic form is possible.
4. **The geographic world is a parallel universe.** `GeoWorld` (`projects/templates/open-world/manager.js`) streams tiles, owns its own edits (`edits.roads`, `edits.assets`, budget 400), its own storage and its own mode switch. Its edits are keyed by OSM way id, which is a good persistent-feature-id foundation, but they are not part of `.n0project` and the world is not an entity scene.
5. **One document per scene, 2000 entities.** `entities.js` `LIMIT = 2000`. Fine for levels, not for a district. The generated city uses merged chunks and 5,900 "boxes as district clusters" outside the registry.
6. **Edit and Play separation is per-route.** `level.js` Play builds a runtime from entity records and Stop restores the editor (verified, `level:` smoke group); streamed world, First Light and Horde each own their frame branch (`engine.start/frame`). `core.js` has `level.play`/`level.stop` but no "apply this runtime change back to the project".
7. **Demos carry hard-coded content.** After Hours is a 5,900-entry `commands.json` replayed at open (`tools/projects-index.mjs`). Seed projects are command lists, not first-class assets.
8. **Persistence is IndexedDB only for projects.** `projectstore.js` stores one blob per project in a `kv` store. Fine for 20 MB, costly for a project with large binaries (each save rewrites the lot). No OPFS. File System Access link exists for one project file (`files.js`), not a directory.
9. **Known test debt on main**: smoke `character:` rest-world axes, crate `interact:`, Cape Town `peaks:` fail; the Rust renderer is opt-in (GPU ms not at parity).

## Target architecture (evolution, not rewrite)

```
 Editor panels (Content, Hierarchy, Inspector, Console, Perf)  ──┐
 Agent / MCP / console / tests                                   ├─▶ Core.exec(cmd)  (validated, one undo entry each)
 Pad / touch                                                     ──┘            │
                                                                                ▼
                         Project (manifest v3)  ── Resource registry (guid, path, kind, deps, hash, rev)
                              │                                 │
        scenes / levels ◀─────┤                                 ├── assets (glb, audio, images)     content-addressed
        prefabs (data)  ◀─────┤  references are GUIDs           ├── prefabs (records + overrides)   [phase 3]
        world layers    ◀─────┤  paths are labels               ├── definitions (rules, handling,…) [phase 6-7]
        settings        ◀─────┘                                 └── generated caches (never authoritative)
                              │
        Storage adapters:  IndexedDB (today)  ·  OPFS (large binary, phase 2b)  ·  File System Access directory (Chromium)  ·  .n0project zip (portable)
```

Principles taken from the audit and the research in [CORE_TECHNOLOGY_ASSESSMENT.md](CORE_TECHNOLOGY_ASSESSMENT.md):

- **GUID in the reference, path as a label** (Unity `.meta`, Unreal object paths with redirectors). Rename and move edit the registry only.
- **Scene = records + references.** Records stay plain JSON. A reference is `{guid}` or a string that the registry can resolve; legacy string ids keep working through an alias table.
- **Dependencies are derived**, not authored: a scanner walks a document with the schema of known reference fields, and a registry stores the result for fast "used by" queries.
- **Editor and runtime share records.** The new panels call `Core.exec` only; they add commands (`resource.*`) rather than reaching into stores.
- **Separate authored from generated.** Registry entries carry `origin: authored | imported | generated`; export drops `generated`, rebuilds on open.
- **Big worlds stay streamed.** Geographic data stays tile data with override layers keyed by persistent feature ids; the editor shows a virtualised cell tree, never millions of entities (phase 4).
- **Specialised modules stay.** Vehicles, MMA, Horde, voxel keep their kernels. They join by exposing definitions (component schemas, DefSets) through the same registry.

## Highest-leverage bottlenecks, in order

1. Asset identity and dependencies (blocks rename, move, safe delete, export correctness, prefab references). **Phase 2, this milestone.**
2. Generic inspector over schemas (blocks "no console" authoring of every existing component). **Phase 3 first slice, this milestone.**
3. Prefab as data with instances and overrides (blocks buildings, interiors, reusable vehicles and characters). Phase 3.
4. Geo world as a project layer (blocks the Cape Town acceptance test). Phase 4.
5. Runtime isolation and apply-back. Phase 3-4 (Edit/Play).

## Milestone 1 (this PR series): what was built

Resource registry with GUIDs, dependency scan, rename/move-safe references, content browser panel, schema inspector and `.n0project` manifest v3. See [CORE_RESOURCE_MODEL.md](CORE_RESOURCE_MODEL.md) for the data model and [CORE_AUTHORING_ROADMAP.md](CORE_AUTHORING_ROADMAP.md) for status and verification.
