# CORE overhaul: increment 1, shared surface mask

Status of the overhaul (honest): **one increment landed**, the rest of the 25-part brief is NOT done. See "Not done".

## What changed
`src/core/surfacemask.js` is the first piece of the authoritative surface system for CORE's entity worlds (local terrain, city preset, imported districts).
It is built from the same entity records and generator dimensions that draw roads, pavements, junctions, slabs, promenades, buildings, towers, rooms and clusters,
so there is one source for "what is the ground here".

- Classes: asphalt, paving, concrete, building, grass, with `veg`, `friction`, `nav` flags (`SURFACES`).
- Layered: a footprint only covers ground when its underside is within 1.5 m of the terrain. An elevated highway does not erase grass below; its pillars do.
- Consumers: JS grass loop, Rust grass kernel output (compacted by `Grass.cull`, same query), random `scatter.add` palms.
- Invalidation: `Entities.changed()` -> `app.surfaceChanged()` drops the mask and rebuilds grass (debounced, deterministic seed). Covers create, edit, remove, load, undo/redo.
- `app.surface()` is the query handle: `classify(x, z, groundY)`, `vegetationOk(x, z, groundY)`.

## Evidence
- Test group `node tools/core-smoke.mjs surface:` (5 tests, all pass). The forbidden-zone check is independent of the mask: it uses each rendered entity object's `worldToLocal`
  against the real road, pavement, junction, slab and building extents and samples the live GPU instance buffer. Result: 0 unintended grass, for both the Rust and the JS scatter.
  A control run with the rule switched off hits paved ground, so zero is not vacuous.
- City preset (3x3): grass instances 5478 without the rule, 2326 with it: 3152 blades (57 %) were growing on asphalt, paving or under footprints.
- Frames (headless Chrome, SwiftShader software GL, NOT a GPU capture): `docs/core-overhaul/surface-{before,after}-{street,aerial,corner}.png`. Regenerate: `node tools/shots-core-surface.mjs`.

## Not done (from the brief), stated plainly
Everything else: real-elevation island, connected road graph and junction geometry for the Core city preset, architecture grammar and accessible interiors, production assets,
PBR/lighting rework, SOMA articulated rig, camera/combat polish, population, traffic, environment simulation, audio, performance profiles and device measurements.
No frame-time or memory numbers on named hardware were taken; software GL frame rates are meaningless as performance data.
Coordinate with PR #123 (open-world `surface.js`, a different system for the streamed Cape Town world): the two masks should converge on one interface later.
Local terrain heightfield is still 256 m; the mask does not cover free terrain paint (`terrain.paint`) beyond the existing exclusion channels.


# Increment 2: urban block, enterable buildings, Robben Island, surface-aware footsteps (stacked on increment 1)

## Connected roads
`district.junction` gains `corners` (kerbed crossroads cell: asphalt cross, paving block and kerbs in the four corners, a zebra crossing on every arm; `size` = carriageway + both pavements, 12.8 m for the default road). The city preset now builds a connected network: one cell at each intersection, segments from cell edge to cell edge, short stubs past the outer cells. Before, every road ran the full length of the city and crossed the others as overlapping asphalt with a 1.2 cm offset against z-fighting. Test `urban: road network is connected...`: 16 crossroads, every road end touches a cell edge (0.02 m), no road centre inside a cell.

## Enterable buildings
`district.building` with `enterable: true` (`genEnterable` in districtgen.js) is a hollow shell, not a solid block with painted windows: walls from wall pieces with real openings (front door, shop windows, windows on every storey, glazed), floor slabs, a dog-leg stair per storey up to a walkable roof, a roof hatch guard, and furnishings by storey use (ground floor shop with counter and shelving, upper floors flats with bed, table, chairs, sofa, rug), ceiling lamps. Collision is the drawn boxes, except stairs: each flight collides as a thin sloped slab (convex hull) because a capsule controller snags on narrow treads; the slab follows the drawn treads to within half a rise. Needs width >= 8, depth >= 11, height >= 6.5 m (validated with an actionable message). The city's shop block and the first houses block use it.

Test `urban: a person can walk in the door, climb every storey...`: drives the real player controller (Rapier) through the doorway, up all four storeys of the shop on the stairs and across the roof, and checks the player cannot walk through a plain front wall. Measured storey heights are checked against the model within 0.45 m.

Limits, stated plainly: the doorway has no door leaf in the city preset (interact.door only runs in a Level Play world; a visible leaf that cannot open would make the building inaccessible). No indoor NPC navigation, no interior lighting model beyond ceiling lamp boxes, no room/portal visibility, no interior acoustics. One enterable shop and up to four houses per city; most buildings are still solid blocks. Furniture is boxes, not assets.

## Robben Island (benchmark B, partial)
`python3 tools/world/import.py --dem-only --region robben` adds a DEM-only region to `data/world/za` (30 tiles, 840 KB): real elevation (peak about 31 m) and a coast that is the DEM's sea-level crossing; no OSM, so no roads, buildings or land use. Provenance (AWS Terrarium zoom 14, resampled from ~30 m SRTM, licence link, fetch date) is in the manifest with `source: dem-only` and an explicit note. Test `world: Robben Island is a real DEM island...` checks region, provenance fields, land fraction, peak height and water. It streams through the existing open-world engine (floating origin, LOD, ocean, Walker and Car). Not done: surveyed coastline, vegetation, beaches and cliffs, and unifying that module's own Walker/Car/camera with the main runtime.

## Surface-aware footsteps
Footsteps use the shared mask (and "standing well above terrain = built floor/stair/roof"): hard click, no sand footprints stamped into the terrain and no sand-coloured dust on asphalt, paving, slabs, building footprints and upper floors. Test `surface: footsteps are hard...`.

## Frames
`docs/core-overhaul/urban-{aerial,exterior,shop,flat,roof}.png` (software GL, not a GPU capture; `node tools/shots-core-urban.mjs`). The exterior frame shows the editor chrome because it is an Edit-mode orbit shot.

## Test status
Surface/urban/world/level/interact/vehicles/afterhours/firstlight/components/save groups: all pass except `world: Play is the default, E asks before switching to Edit, Escape stays` (fails identically on main per PR #123's notes). A full-suite run (about 150 tests passed before the process died) also showed two Studio failures (`studio: shortcut reference...` and `studio graph: ... N0I-41`) in code this branch does not touch; not confirmed on main.

## Increment 3: doors everywhere, camera through walls, feet on stairs

- `app.worldInteract()` runs the affordance system (doors, chairs, drinks, carry) in ANY entity world, not only Level Play. Enterable city buildings now have a real front door: shut until used, blocks the player, opens by interaction (test: `urban:`).
- The third-person boom collides with building walls and ceilings (min 0.6 m), so the camera cannot end up outside the room (test: `camera:` in `core-smoke-surface.mjs`).
- `phys.groundAt()` gives the character's foot/slope adaptation the real ground (stairs, floors, roofs), not just the heightfield.

### Not delivered / known limits (honest list)
- No per-foot IK or motion-capture retargeting: grounding is still pose-level lean/leg-fold, now fed by physics ground.
- No SOMA articulated prototype, no recorded third-person gameplay clips, no indoor NPC navigation, traffic or population changes, no weather/environment simulation, no audio work.
- No shared rendering/lighting/material upgrade and no new production assets.
- No performance numbers on named hardware: the smoke harness runs software GL (SwiftShader), so its frame rates are not performance data.
- Robben Island is DEM-only (no OSM coastline/buildings; osmium unavailable locally).
- `interact:` crate test failed twice under load in one session and passes in isolation and on the baseline; treated as load-sensitive, not root-caused.
