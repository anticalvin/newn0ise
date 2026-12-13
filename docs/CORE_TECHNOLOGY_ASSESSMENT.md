# CORE technology assessment

Research for PROJECT CORE phase 1. Rules for this file: take principles from production engines, not formats or code; no proprietary or leaked material; every library needs a licence, a maintenance judgement, browser limits and an integration cost before it is added (and the repo rule applies: pinned version, copied LICENSE, a `THIRD_PARTY.md` line).

**Evidence grades.** **[V]** verified by a public page read in this session (linked at the end). **[K]** from the author's background knowledge and not re-verified here: treat as a lead and confirm the LICENSE file and the latest release before adopting anything. A line with no mark is a conclusion drawn from this repo's own source (see the ledger).

## 1. What to take from each engine

### Rockstar RAGE, through public community work only
Public tools document the shape of the formats. CodeWalker's README describes `.ymap` (MapData: placements of archetypes, each an entity in the world), `.ytyp` (MapTypes: archetype definitions, each an object that could be placed), `.ynd` (traffic paths), trains `.dat` and scenarios `.ymt`, and says new ymaps can be created and entities added and removed **[V]**. Sollumz is a Blender add-on covering `ydd ydr yft ybn ytyp ycd` and partial `ymap` **[V]**. From community knowledge **[K]**: `ydr` drawable, `ydd` drawable dictionary, `ytd` textures, `ybn` collision bounds, `yft` fragments (vehicles, breakables), `ycd` clips, `ynv` navmesh, RPF archives, interiors as archetypes with rooms, portals and entity sets, LOD hierarchies with parent and child entities, and streaming extents on map files.

What transfers as a principle, and where it lands here:

| Principle | CORE equivalent | Slice |
|---|---|---|
| Definition (archetype) separate from placement (entity) | Prefab resource plus instance record with overrides | 3b |
| Placements grouped in spatial files with streaming extents | Streamed cell files, a cell index with bounds | 4 |
| LOD hierarchy as parent and child placements | Existing sector LOD (`stream/grid.js`, `fade.js`) driven by prefab LOD levels | 4, 8 |
| Interiors as rooms plus portals | Room graph for visibility and nav; `prefabs/room.js` is the geometry | 5 |
| Baked navigation per cell | `navmesh.js` per tile (CORE_OVERHAUL phase F) | 6 |
| Data-driven gameplay config (handling, weapons, peds) | Already the pattern: `handling.js`, `weapondef.js`, `defset.js` | 6 |

What we do not do: read or write any RAGE format, import Rockstar assets, or copy code. CodeWalker and Sollumz are open-source projects, but their licences were **not confirmed** by the searches run here; one thing is clear: they are tools for a commercial game's proprietary assets, so importing that content into a published browser game is out of scope. FiveFury (a Python reader and writer for several of these formats) is listed as CC0 and Arbolito as MIT **[V]**; neither is needed.

### Unreal
Read from Epic's documentation **[V]**: World Partition streams a large world in cells. One File Per Actor stores each actor as its own file so teams edit one level without conflicts, on by default under World Partition. Level Instances reference a shared source level and vary per instance with Actor Filters and Property Overrides. Packed Level Actors combine static meshes into one Blueprint actor optimised for rendering but cannot take filters or overrides and stream as one actor, so each should stay smaller than a streaming cell. Breaking a Level Instance replaces it with the original assets and cannot be undone. From knowledge **[K]**: Data Layers, Content Browser with asset references and redirectors, Blueprints, cooking.

Transfers: instances with overrides over a shared source (3b, 3c); the "one record per spatial feature" idea for geo cells (4b, a feature override file keyed by feature id, so a re-import cannot erase an edit); a "pack to one draw" option for static assemblies (8). Not transferred: a Blueprint graph editor (rules, 7, are the existing path).

### Unity **[K]**
Every asset has a GUID stored in a `.meta` file beside it; references use the GUID, so moving or renaming is safe. This is the model `resources.js` follows (guid in the identity, path as a label). Prefab variants and per-instance overrides stored as property modifications keyed by property path: the plan for 3b/3c. Import pipelines with per-asset import settings: slice for models in phase 8.

### Godot **[K]**
Text scene files, instancing of scenes inside scenes, inherited scenes, resources as separately saved objects, a transparent project folder, and unique ids on resources. Supports the decision that a CORE project directory (2c) should stay readable JSON, not a binary database, and that scene and prefab are the same container with a different role.

### Blender and open source tooling **[K]**
Linked libraries and the asset browser (reuse of assets across files with provenance), collections as the grouping unit, modular workspaces over one data model. Supports "one data model, many workspaces" (brief section 8) and the Content browser. Not copied: any UI.

## 2. Platform capabilities that decide the storage design

| Capability | Support **[V]** | Consequence |
|---|---|---|
| Origin private file system (OPFS) | Chrome 86, Edge 86, Firefox 111, Safari 15.2 | Usable everywhere for large binaries. No prompts. Not visible to the user. |
| `showDirectoryPicker` / File System Access | Chromium only (caniuse lists Firefox and Safari as unsupported; Firefox and Safari position against it) | Directory projects are a Chromium feature; everything else uses OPFS, IndexedDB and `.n0project`. Always feature-detect. |
| Safari OPFS writes | A WebKit bug thread reports `createWritable()` not working in Safari as of late 2025 with a worker `createSyncAccessHandle()` workaround; later status unconfirmed | Plan OPFS writes in a worker with sync access handles, test on a real iPhone before shipping 2b. |
| IndexedDB | Everywhere; used today (`projectstore.js`) | Remains the default and the fallback. |

## 3. Libraries

Already in this repo (verified from `THIRD_PARTY.md`, `package.json` and source): three 0.187.0 (MIT), Rapier 0.14 (vendored), fflate (zip), recast-navigation-js (MIT, wasm, lazy), esbuild (build only), wgpu and the Rust crates under `engine/`. No change proposed.

Candidates. "Cost" is integration effort in this codebase.

| Library | Use | Licence | Maintenance | Browser | Cost | Decision |
|---|---|---|---|---|---|---|
| glTF Transform (`@gltf-transform/*`) | Offline or in-worker GLB optimise: dedup, texture resize, meshopt, prune; asset pipeline step | MIT **[V]** | Active; site shows copyright 2026 **[V]**. Search showed core at 4.1.3 to 4.3.0, confirm the exact latest | Node and browser (pure JS core) | Low; `CORE_ASSETS.md` already names it as the offline tool | Adopt in phase 8 as a build and import step. Pin when added. |
| meshoptimizer | Mesh simplification (LOD generation), vertex cache and compression | MIT **[K]** | Active **[K]** | WASM, runs in browsers **[K]** | Medium | Candidate for generated LODs (8). Confirm licence file. |
| KTX2 / Basis Universal | GPU-compressed textures | Apache-2.0 **[K]** | Active **[K]** | WASM transcoder; needs decoder files shipped, which `modelfiles.js` says Core does not have today | Medium to high | Defer until texture memory is measured as a limit. |
| three-mesh-bvh | Fast raycasts and spatial queries for picking in dense scenes | MIT **[K]** | Active **[K]** | Yes | Low | Candidate when picking in large cells becomes slow; measure first. |
| manifold-3d or three-bvh-csg | Boolean ops for wall openings, roofs | Apache-2.0 / MIT **[K]** | Active **[K]** | WASM / JS | Medium | Candidate for phase 5. `room.js` cuts openings analytically; use CSG only if irregular plans need it. |
| earcut / clipper2 | Polygon triangulation and offsetting for floor plans and OSM footprints | ISC / Boost **[K]** | Stable **[K]** | JS / WASM | Low | Candidate for phase 5. Check what `open-world/buildings.js` already triangulates before adding. |
| proj4js | Coordinate reference systems for imports | MIT **[K]** | Stable **[K]** | Yes | Low | Not needed: `georef.js` does WGS84 to UTM and `check_geo.mjs` compares it with the Python reference. Revisit only for non-UTM sources. |
| geotiff.js, flatgeobuf, PMTiles | Reading rasters and vector tiles for new datasets | MIT / BSD-3 **[K]** | Active **[K]** | Yes | Medium | Candidates for 4d when users bring their own data. Overture Maps and OSM have ODbL-style attribution duties; keep provenance in the registry. |
| idb (IndexedDB wrapper) | Smaller storage code | ISC **[K]** | Stable **[K]** | Yes | Low | Skip: `projectstore.js` already has a 10-line wrapper. |
| OpenUSD | Scene interchange | Open licence **[K]** | Active **[K]** | No practical browser build | High | Reject. glTF is the interchange. |

Data sources in use: OpenStreetMap (ODbL, attribution recorded in `data/world/za/manifest.json`) and AWS Terrain Tiles (Terrarium) with their attribution page. Both stay in the registry as provenance when region resources arrive (4a).

## 4. What the research changes in the plan

1. Resource identity follows Unity and Godot (guid in the reference, path as a label): done in `resources.js`.
2. Prefab instances follow Unity's property-path overrides and Unreal's Level Instance overrides: record format settled in slice 3b.
3. Geo edits follow Unreal's one-file-per-actor idea, keyed by persistent OSM ids: slice 4b.
4. Storage is OPFS plus IndexedDB with an optional Chromium directory; Safari writes need a device test: slice 2b/2c.
5. No RAGE interoperability. The principles are used; the formats and assets are not.
6. New dependencies are deferred until a measurement or a phase needs them; glTF Transform is first.

## Sources

- CodeWalker repository README: https://github.com/dexyfex/CodeWalker
- Sollumz repository: https://github.com/Sollumz/Sollumz/
- FiveFury (CC0) and Arbolito (MIT) as listed in search results: https://github.com/Hancapo/fivefury and https://github.com/Hancapo/Arbolito
- glTF Transform: https://gltf-transform.dev/
- Unreal Level Instancing: https://dev.epicgames.com/documentation/unreal-engine/level-instancing-in-unreal-engine
- Unreal One File Per Actor: https://dev.epicgames.com/documentation/unreal-engine/one-file-per-actor-in-unreal-engine
- Unreal World Partition: https://dev.epicgames.com/documentation/unreal-engine/world-partition-in-unreal-engine
- OPFS: https://web.dev/opfs
- File System Access support: https://caniuse.com/native-filesystem
- WebKit OPFS write bug thread: https://bugs.webkit.org/show_bug.cgi?id=231706
