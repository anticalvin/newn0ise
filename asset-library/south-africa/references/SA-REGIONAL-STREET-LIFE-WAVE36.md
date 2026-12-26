# Regional street life — Wave 36

A modular library of locally informed original game-art candidates, not exact copies of sites or live gameplay. The visual language extends the creator's [street reference guide](SA-STREET-REFERENCE-WAVE35.md) using original signs, depth, stocked retail, walkable public-space studies and region-specific materials. Local municipal/tourism/heritage sources and rights ledgers are in each pack README; no creator photos or outside images are included.

| Family | GLBs | Local visual motifs |
|---|---:|---|
| 282 Garden Route / Forest Edge | 29 | Knysna timber craft, stocked nursery, community market and George botanical rest-stop studies |
| 283 Oudtshoorn / Klein Karoo | 26 | Sandstone ashlar, filigree broekielace, deep artisan shops, feather/eggshell display and courtyard |
| 284 Graaff-Reinet / Karoo Heritage | 28 | Whitewashed heritage stoep, original mohair storefront, leiwater crossing, Sundays River promenade |
| 285 Rustenburg / Civic Streets | 30 | Brick and timber civic/library shop frontage, staffed-stall art, book exchange, civic chess and public plaza |
| 286 Highveld / Study and Civic | 26 | Bult student print/books/coffee/mending shops and Matlosana reading square, stock, civic signage, tree shade |
| 287 Upington / River & Red Earth | 28 | Arid river walk, date palm/quiver tree art, grape retail, pottery, shade and waterside recreation |
| Total | 167 | 155 modules plus 12 coherent composed static art studies |

Extract all transport parts of family 283 and 286 together. Exact per-output archive paths and hashes are in [the model index](SA-WAVE36-MODEL-INDEX.csv). Each individual model retains editable native script/project source and actual preview. Agent reports validate exact native re-exports for all 167; final ZIP independent finite/index/degenerate checks pass; decorative/thin/contact notices remain documented where applicable. Several studies contain sampled static support/clearance checks (not a full navmesh, collision or gameplay test).

## Implementation handoff

- Host the art in region-appropriate street/parcel categories. Reuse existing world, furniture, inventory, shop, resident and place systems rather than creating parallel IDs.
- Actual storefront apertures, road and path seams must align with the current building/terrain volumes and slope; avoid stacking a whole scene and its constituent modules or baking extra floating ground slabs.
- Preserve street width, kerb crossings, pedestrian routes, door access and park paths. Place market furniture to the side of these paths. Attach shaded queues and stock to existing interaction points; don't imply a purchase point or real service exists unless implemented.
- Style by actual local land-use/architecture, not prevailing stereotypes. Sample the route on foot and by car through a chunk seam; assert real openings, visual collision, LOD consistency and persistent NPCs. Keep performance budgets on individual candidate meshes; assemblies are visual placement recipes. Integrate only selected modules after gameplay-agent review.
- These are static model files and geometry studies; no game code, runtime asset registration, physics, real-world operations, or new public build are included.
