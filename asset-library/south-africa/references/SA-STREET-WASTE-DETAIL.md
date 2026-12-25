# Street Waste & the City's Edges — Wave 25A
## Why this pack exists

The user explicitly asked for another substantial wave of street trash assets, particularly to give streets enough fine-grained, lived-in character across the country. These are original, separately reusable static art models. They complement existing Wave08 waste works and litter, Wave10 patina and damaged assets, Wave23 posters, graffiti and litter, and Wave24 working-street regional art. They are not a gameplay patch.

## Local context, not a national dirt filter

- **Cape Town / Woodstock / Salt River:** paper fragments around active commercial doors; gutter drift along the actual road-edge grade; wind-caught lightweight packaging; repairs and cleaned thresholds alongside worn industrial edges. Separate post-trading, active, scheduled collection and recently-cleaned states.
- **Johannesburg CBD / Jeppestown / Soweto:** public bin stations, folded takeaway cartons, bulk packaging at back-of-shop service interfaces, community and municipal street-sweeping details. Give active shops and pavements orderly as well as worn states.
- **Durban / Warwick / coastal corridors:** closing-time market packaging, public bins, swept trading areas, wind-driven coastal drift where appropriate, ordinary recycling and collection props. Keep food-service and pedestrian zones traversable.
- **Other towns:** select from the same art by actual host context (station access, retail frontages, industrial service yard, recreation, bus stop, residential collection), terrain, season, wind and simulated occupancy rather than assuming an entire suburb shares the same condition.

## Art families
1. Individual fictional takeaway packaging fragments and disposable containers.
2. Gutter and drain-edge micro-litter/weathered details.
3. Waste bins, dumpster and recycling variants, including separable visual components.
4. Bulky discard and worn ordinary household/warehouse items.
5. Reusable micro-clusters for context-specific settings.
6. Cleanup, collection and recovery objects.

## Implementation contract for the coding agent

The existing source-aware guidance `docs/improvements-and-polish/south-africa/2026-12-25-woodstock-grit.md` and `references/SA-THREE-CITY-STREET-EDGES.md` remains applicable; audit the latest code before applying it. Avoid a new disconnected scatter pass. Use shared parcel/frontage/road geometry, actual host surfaces, spatial queries and stable IDs. Reserve doorway, sidewalk through-route, roadway, ramps, driveways, crossings, taxi boarding and bin approach. Full scaled footprint testing must include offset and rotation; do not rely on center-only placement or fixed pre-scale radius (see the rock-clearance regression). Conform lightweight art to local ground normal and grade; align paper meshes/decals with surface rather than inserting raised slabs or z-fighting. Physically substantial props may receive bounded colliders; micro-litter generally should not stop cars or walkers. Avoid any real brand or sensitive address association.

Use coherent clusters with local seeded variation; avoid exact repeated bundles. For initial placement, select suitable families by actual activity, then use independently adjustable wear, maintenance and collection state. Give every area a chance of maintained/clean/repair transitions. Never infer threat or criminality from litter or community identity. Existing authored art, saved player graffiti and persistent physical items must not be silently replaced. Test density and street readability using representative routes and the same camera/time before and after, with daytime/night/rain variants. Profile frame pacing and streaming; instance repeated small meshes, atlas decals and disable distant detail conservatively. No universal import, no claim these assets are already implemented in the live game.

## Public references
- [Cape Town public cleaning](https://www.capetown.gov.za/local-and-communities/community-building-and-upliftment/keep-your-community-clean/keep-our-public-places-clean/): service contexts and drainage/cleaning relationship.
- [Cape Town waste services](https://www.capetown.gov.za/departments/waste-services-department/): separation, ordinary collection, drop-off, coastal/environmental upkeep.
- [Cape Town illegal dumping prevention](https://www.capetown.gov.za/local-and-communities/community-health-and-safety/healthy-environment/prevent-illegal-dumping/): distinctions between public bins, collection and bulky waste.
- [Johannesburg municipal refuse services](https://www.joburg.org.za/your-bill-explained/refuse-pikitup/): street sweeping, public bins and regular curbside collection.
- [Johannesburg Hillbrow clean-up](https://joburg.org.za/media_/Newsroom/Pages/2023%20News%20Articles/April/City-commemorates-World-Earth-Day-by-sprucing-up-Hillbrow.aspx): community cleanup, reuse and civic participation.
- Individual archives supply additional public reference links and original design provenance; source images are not bundled.

## Source audit checkpoint (main 7e1b8c0109, 26 Dec)
The existing `projects/templates/open-world/scenes.js` already has `skips`, `rollbins`, `recycling`, `buyback`, `trolleyman`, `streetbin`, `leftovers`, and a rear `servicecourt`. Reuse these rather than inventing a parallel trash system. In particular `leftovers` currently selects a fixed six-part composition across centre, industrial, rail and underpass zones. Expand its candidate variations and independent adjacent edge dressing, not the number of identical six-piece scenes. Add distinct surface-only recipes, cleanup-state visual variants, and eligible host anchors from the existing destination/venue system. The published model indices are design-time mappings, not necessarily current runtime kit IDs.

`stage.js` already performs seeded tile layout, surface/clearance queries and 100m mesh batching with near/far 62m/330m. Its legacy SOFT and FIRM pattern lists distinguish lightweight art from substantial objects; new asset IDs need explicit reviewed classification, not name-based accidents. Preserve the near/far batching and avoid treating tiny packaging as solid car stops. A useful regression is the same 100m segment before/after: count contextual visible unique waste models and cluster hosts, compare travel corridor clearance, draw calls, and slowest frame times. Measure actual runtime rather than merely counting archive outputs.
