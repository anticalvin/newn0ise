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
