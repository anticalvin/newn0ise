# Road/building clearance: Nelson Mandela Boulevard is a regression fixture, not a one-off exception

**Player report:** a Cape Town highway goes into a building on Nelson Mandela Boulevard. Fix this everywhere without deleting that specific building. Read-only audit, no gameplay changes. Repository main source fetched via GitHub; local checkout at `745cbb3` has matching `roads.js` and `crossings.js` Git blobs. The synthetic defect is reproduced; the exact player camera position still needs a playtest.

## Confirmed failure and real-data lead

The runtime already has a building/road repair pass, `projects/templates/open-world/crossings.js:35–64`, but its broad phase discovers a hit only when a **road centreline sample is inside a building polygon** (39–46). Only then does it apply the road's width to a cut or deck height cap (47–60). Consequently, a wall that intersects a lane but not the centreline is never processed. The 3 m centreline-length threshold adds another potential miss near corners and short road segments.

Executed actual `clearRoads` with a synthetic flat motorway: 14 m total carriage width, straight segment 40 m long, building starts 5.5 m from the centre and extends over 20 m along it. Its wall intrudes 1.5 m into the carriageway. The function returns the **original unmodified building**, confirming the failure independently of the current playtest.

Executed a second read-only sampling probe against all 76 named Nelson Mandela Boulevard fragments in eight shipped Cape Town tiles. Used real `HeightField`, `meetDecks/carveRoads`, and `clearRoads`, then sampled the lateral carriage envelope against remaining building parts at approximately 1 m along and 0.5 m across the road. Checked overlapping approximate vertical spans.

| Strong candidate | Recorded evidence |
|---|---|
| Tile `data/world/za/capetown/t_-1_4.json` | 1000 m tile; grid 96 |
| Road `55729464` | Nelson Mandela Boulevard, N2, motorway, bridge=yes, layer 2, baked deck |
| Building `428947714` | original estimated height 9.2 m; extents continue beyond tile boundary |
| Remaining overlap | 28 lateral sample hits; zero centreline sample hits |
| Example | Tile-local x 883.96, z 498.26; offset −6 m from road centre; road y 12.88 m; approximate building span y 3.70–16.15 m |

This identifies a specific, credible candidate to inspect in-engine, not a proven match to the user's exact view. The road/building overlap probe is deliberately conservative: it uses mapped part polygons and approximate height from their vertices, not the final mesh, collider, or all late-stage assets, so it is not an exhaustive clearance certificate. The building extends past the tile edge; neighbouring tiles matter. Verify a screenshot, actual mesh and collider at this route before declaring the report resolved.

## Why this persists despite existing cleanup

- `crossings.js:37–48` indexes building outer polygons, but queries only the road centre cell at each sample. Uses `data.roads` and not `data.near`; other road tooling includes both. Bridge without baked deck is treated as overpass yet no cap/cut computed (47). Service/track and several special cases are excluded. Correct classification must distinguish legitimate tunnels, arches and roofed passages from false overlaps.
- `roads.js:170–173, 195–230` already provides carriage width, segment index, neighboring fragments, elevation-aware road comparisons and deck profiles. Reuse those shared facts. Do not independently estimate lanes, alter physical widths just to hide defects, or globally reduce building density.
- `manager.js:695–724` applies `clearRoads` before `fillSteps`, station assembly, final surface, landmark height overrides and final collider index. Some country tiles skip the clearance pass altogether. Authored landmarks/fuel and special buildings are explicitly skipped. Even a perfect early pass cannot certify geometry added or modified afterwards.
- `manager.js:737–744` emits building and shop meshes separately; `buildings.js:233–278` can create foundations, roofs, crowns, balconies and verandas beyond the raw footprint. The final rendered/colliding envelope is not identical to the original footprint.
- `surface.js:51–65` makes road cells win against building raster cells, but a 2 m raster class does not clip real triangles or guarantee elevation clearance. `buildings.js:372–407` indexes `b.solids || [b.p]`, with `top` defaulting to Infinity. Collision and appearance must use the same resolved geometry/level span. `manager.js:1568–1571` rebuilds roads/decks without rebuilding building geometry or the index.
- `tools/crossings-test.mjs:13–16` currently checks centreline crossings only for *changed* buildings with solids and skips bridges; buildings the repair pass never noticed are never tested. Existing tests for arches and decks (9–12) remain valuable.

## Agent contract: one resolved world-plan shared across the whole country

1. Build a spatial index of swept road corridors, including actual lane widths, shoulder/kerb clearances, tapered ramps, junction patches, bridges/decks and neighboring fragments. Whole polygons or conservative swept-volume intersection, not centre-point tests. Use class-specific clearance and actual road elevations.
2. Classify each overlap by horizontal intersection **and** occupied vertical interval using the final terrain/deck profile. Keep legitimate grade-separated buildings, tunnels, portals and canopy structures. For same-level errors, keep stable mapped building identity and as much lawful geometry as possible: adjust conflicting edge/footprint, split lower masses or retain upper floors only where a valid passage exists. For decks, adapt local massing and supporting structure to leave a genuine clearance. Avoid flattening whole lots or deleting buildings as default fixes; flag geometrically impossible cases for authored repair.
3. Obtain final occupancy after procedural fill, authored asset/station insertion, foundation and façade extensions. Reject or relocate only the offending generated component when practical. Use the same resolved plan to build visible meshes, collisions, navigation, parcel/frontage, surface masks and all LODs. Preserve stable IDs and interaction data.
4. Calculate cross-tile conflicts with a shared halo and stable feature IDs; recompute deterministically regardless of load order, origin shift or rebuild. Height overrides and edits invalidate all affected dependent artifacts atomically. No road seam or temporary invisible blockage.
5. Emit diagnostic records with tile, road/building IDs, collision source, overlap extent/height, resolution action and reason. An offline scan should cover the whole shipped map, with runtime checks for generated content, not one hand-maintained Nelson Mandela exception.

## Acceptance and release gates

1. Synthetic offset case above: wall starts 5.5 m from 14 m motorway centre; no intrusion after repair, same stable building ID and preserved unobstructed mass. Repeat for a short diagonal corner overlap, curved ramp, broad junction, and neighbor-tile-only road.
2. Nelson Mandela fixture: re-run named fragments, inspect t_-1_4 / 55729464 / 428947714 and conduct a continuous drive with road centre, both lane edges and opposite direction. Verify actual collision and render, including deck-level clear height. Browser evidence with no clipping; exact report remains open until checked visually.
3. Same XY with different Z/elevation: valid underneath building and roofed passage remain, false bridge or approach intrusion resolved. Tunnel and canopy supports retain correct purpose and don't block traffic.
4. Generated infill, fuel/landmark, shopfront, awning, balcony, foundation, fences and prop edges: final occupancy may not intersect drivable volume; legitimate crossings/entrances stay traversable. A generated façade intrusion is repositioned or trimmed, not an entire house removed.
5. Neighbor arrival order, near/mid/far LOD, origin rebase, road edit and reopening saved world all produce identical stable clearance and coherent collision. Vehicle movement and route remain continuous; no falling through ramps, floating buildings, invisible walls or sudden prop disappearance.
6. Extend offline scan to all Cape Town, Johannesburg, Durban and procedural country regions. Include unchanged buildings, near fragments, decks and actual vertical clearance. Report remaining exceptions with explicit reasons. Benchmark existing route and frame-time budgets; index once per relevant revision, not all-pairs every frame.

Sources: `crossings.js` blob 33da07bf21ffeb52254f3dd5174616f0badb2726; `roads.js` blob 092fc6e107933da35d5fd3e5f474f0efcbd8c2a1; `manager.js` blob 963dcad71d5de2f40c5d629ef51432ee4e467b2e; `buildings.js` blob e243fc71fbfad954a59bd8f739b931e9e7dada2d; `surface.js` blob 5a792cfa82951a7e48ede50ab99ef1b227bb1643.
