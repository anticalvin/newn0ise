# South Africa / Wave 18 — The backyard is a room too

**Supplement to Wave17's parcel rules:** these are design-time assets, not implemented gameplay. A South African backyard should feel inhabited and used, not filled with random clutter. Use the actual local lot shape and terrain, one common boundary, and coherent use zones. Prioritize small lived-in outdoor objects because they give scale to streets and houses.

Six asset lanes focus on missing everyday ground-level detail: gardening and cleaning tools; pet and care spaces; pool and larger garden features; cultivated plants and garden beds; residential accessory structures; threshold, service and maintenance details. They complement rather than replace the previous major rear-yard/boundary models.

## Compose by activity, not by density slider alone

- At a compact doorway, a broom leaning on a supported authored surface, a mat, a potted plant and a small practical item tell a whole story. Choose shapes and colors consistent with the household. Keep doors and circulation clear. Use a ground or wall anchor as appropriate, not visual placement; confirm the visible mesh/support is present.
- A garden work area can group visually compatible ordinary implements, containers, potting objects and plants. Pick one set of meaningful objects; avoid repeated copies of every variant. Small yards may use hanging or compact storage; a large yard can have more separated use zones.
- Pet care is an ordinary household activity, never a threat or household-income classifier. Choose a plausible shade/sleep/play/water arrangement with adequate visible space; avoid blocking household paths. Treat these as static visual props unless separate gameplay ownership/animation is added. Preserve existing animal behavior.
- A pool visual is a specific parcel feature, not a mesh dropped on a lawn. Select terrain suited to its footprint, keep the edge and approach at ground level, or adapt the planned site locally. Reuse already implemented water/swimming systems where appropriate and test visual water surface, collision and approach separately; no blanket flattening or duplication of water state.
- Use living edible gardens/fruit trees/planters as region-sensitive visual art, not agronomy. Retain existing mature vegetation where suitable; fit canopy size and plant bed to real available land. Use stable seed, age/activity/maintenance variation and regional climate.
- Outbuildings require a coherent relationship to the house, decorative wall/roof, door and approach; no disconnected floating building shell. Distinguish accessory studio, domestic storage, utility stoep and carport by visual purpose, not identical blank rectangles.
- Apply maintenance wear in contextual states, not moral or socioeconomic assumptions. Debris and patching can coexist with well-cared-for gardens, repairs and maintained details. Do not let assets duplicate the real map or imply a private person's property.

## Integration contract

1. Layer on top of the shared parcel solver from SA-BACKYARDS-COUNTRYWIDE.md. Generate all surfaces, walls, grade transitions, doors, shared edges and passage reserves first. Place service and accessory structures next, then vegetation, use clusters, then supported small items.
2. Stable IDs and references to the same canonical asset/physical-item registry; separate authored decorations from player-owned interactable instances. Save changed state exactly once. Don't make every decoration interactable as a forced gameplay expansion; select meaningful items and verify their collisions and interactions.
3. Select bounded prop density per use zone, actual measured bounds and camera distance. Prefer instancing repeated small props, reduced LODs for visible tree silhouettes far away, selective streaming of invisible rear yards. No entire catalog loaded at once.
4. Match the existing region and building architecture without stereotypes. Never overwrite terrain, building footprints, movement, NPC systems or established saves in an art-only release.

## Test scenarios for the implementation agent

- Walk and inspect a compact side-yard, sloping Woodstock rear yard, larger Gauteng garden and west/east coastal yard. No floating accessories, overlaid ground blocks, double walls, blocked entrances, assets clipping through fencing or cars.
- Distinct seed neighbors differ meaningfully (materials, care/use/planting clusters), even when the building type is the same. Stream away and return to the same identifiable yard.
- Ground and wall supported small props align with both their visible geometry and intended collision. An actual user interaction and item selection must use same ID/instance. Preserve noninteractive scenery semantics.
- Larger features have a real path and compatible geometry, and water/terrain transitions are tested in-engine. Consider performance and available space when choosing dense hero assets.
- Use previous Wave 17 tests for slope, boundaries, stable state and visibility. See docs/improvements-and-polish/south-africa/ for player feedback and source audits.
