# MZANZI city finish: authored night cadence, boundary clearance and street detail

## Walls, paths and mapped geometry
The previous garden boundary planner checked center/raster and doorway conditions, but not the actual rotated and stretched wall/fixture footprint. The new boundary index tests the actual model bounds including collision thickness against mapped building polygons, subdividing/shortening where supported instead of blanket removal. Across four authentic city tiles, 4,066 intersecting generated wall pieces (roughly 246.2 m² footprint penetration) become zero, with 58,705 pieces retained (~97.8% of baseline). Actual native welded geometry and Stage.solid collider checks pass. Ordinary path ribbon corner joins share bounded miter rows; sharp reversals retain the prior safe fallback rather than invert triangles. The diagnostic image is an exact top-down map witness, not a gameplay screenshot. Existing mapped houses and legitimate doors remain.

## Existing original street assets
The additional native planner uses ten existing packed original art IDs, including Crinkle Works chips and Fizzy Taxi can wrap via the actual Stage mesh/branding shader. No asset pack imported, no external third-party art downloaded. Four real mapped tile layouts conservatively yielded 92 new small candidate items after public/shop-lot, rail, road/apron/water, mapped surface, slope and overlap checks. Actual runtime also tests doorways, stalls, lamp anchors and occupied areas; near-only counts and geometry bounded per cell/tile. The actual stage shader witness retains the same original branded chip and newspaper native models; visual evidence is a held scene, not full-city play.

Night variation is documented in [MZANZI night occupancy](../../MZANZI-NIGHT-OCCUPANCY.md). Night seed is game-clock based, stable through midnight/dawn, persisted across Story/Roam, and does not change earlier room/architectural identities or exact daylight. It does not claim real NPCs occupy every window or synchronize an online server clock.

Proof stored with the current [native visual evidence](../../neural-net/visual-atlas/living-world-evidence/).
