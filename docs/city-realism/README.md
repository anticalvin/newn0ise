# City realism: seeded generator with building kinds

- `biome.build {biome:"city", seed?}` picks a random seed unless one is given, returns it, saves it with the project (`worldGen`), and the Build > World tab shows it with a Re-roll button. `biome.reroll` rebuilds with a new seed. The same seed rebuilds the same city (checked by `tools/shots-city-kinds.mjs`: two builds of seed 4242 give identical entity signatures).
- Building kinds (`src/core/buildingkinds.js`): shop, hair salon, restaurant, cafe, home, flats, office, warehouse. Each has its own sign fascia and icon (comb, fork and knife, cup, bags), awning or barber pole, facade rhythm (window size, spacing, pilasters, bands, arcade, balconies, shutters), roof (flat, tanks, units, garden, pitched, stepped) and, when enterable, a fitted interior: salon chairs, basins and mirrors; restaurant tables with cloth, chairs and a pass; cafe counter and display; shop shelves and counter; homes split into rooms by partitions with doorways (kitchen, living, bedroom, bathroom).
- Not every building is enterable: ~half of the commercial and a third of homes are; the rest are closed with honest facades (rolled shutters or display windows, no door drawn). Every city contains at least one enterable shop, salon, restaurant, cafe and home.
- Layout: each block is two rows of frontage lots with random widths, depths and heights by zone (core, mid, outer), with planting in the courtyard strip; street furniture (lamp posts, benches, bins, hydrants, bollards, planters, bike racks, post boxes, bus shelters) is generated per road segment and kept clear of doorways.
- Stairs: `urban:` tests walk every enterable building in a seeded city (all kinds, plus a `front:'-z'` building) and a size matrix (8x11 up to 26x18 and a 34 m tower): open the door, climb every storey, step off the top step and STAND on the upper floor, then reach the roof.

Frames (software GL, evening light, not a GPU capture): `aerial`, `front-*`/`street-*` per kind, `inside-*`, `stairwell-*`.

## Limits
- Signage is iconography built from boxes, not lettering.
- A 3x3 city is the largest that fits the 256 m terrain (the land ends about 96 m out); the `size` option is clamped.
- The owner's "floor covers the stairwell" report was NOT reproduced: the stairwell is cut through every upper slab and the roof, and the tests above stand on each upper floor. If it still happens, send the building's size and kind.
