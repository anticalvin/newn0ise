# South Africa / Places to go, Wave 22

Regional destination architecture and reusable street thresholds for the art library. These are original representative visual studies, not replicas or proposed locations of actual facilities. Refer to each pack's source ledger for locally grounded reference links and original design choices. The library is a design-time source; none of these assets have been inserted into the playable world.

## The destination system

A place needs an address in the simulation, a purpose, a recognizable exterior, a walkable arrival and a reason for visitors to come. Build from the same stable POI and parcel identities as the world. Do not spawn a sign for a library when there is no library, or an ornamental entrance that cannot connect to a path. Regional context is based on observed construction forms, climate, mapped land use and local architectural history, not demographic assumptions.

* Cape City Bowl: stone plinths, plaster and masonry facades, civic steps, accessible alternate paths, shaded foyers, restrained institutional detailing.
* Gauteng: layers of masonry, Deco geometry, modern concrete/steel, shaded colonnades, deep shopping arcades and forecourt entrances.
* Soweto: varied community and public institutions, local businesses and active shared civic spaces; robust facebrick, shade, covered gathering edges and readable public entrances.
* Durban: coastal shade, breezy covered circulation, modernist curves and stepped profiles, ventilation screens, sheltered public seating, salt-weathered materials.
* Winelands/Karoo/dorps: regional masonry, Cape Dutch-inspired gable silhouettes where appropriate, verandahs, stoeps, corrugated roofs and deeper climate-responsive shade.
* Provincial destinations: vary topography, roofline, shaded gathering and local material traditions by actual location and public use. No nationwide default architectural skin.

## Current source integration seams (main 1c7c428)

- `projects/templates/open-world/places.js` already recognizes named civic and cultural POIs (libraries, community centres, schools, universities, town halls, cinemas, theatres, museums), plus commercial and transport types. `frontageRoads()` filters ground-access roads and `shopWall()` checks actual rendered building parts, reserved faces, free ground and selected road access. Preserve existing place identity and door routing; use the full asset envelope, not merely a center-point check. Do not append a full duplicate facade over the existing host.
- `places.js` protects worship buildings from ordinary storefronts; preserve these and other public/peaceful place distinctions, rather than attaching generic criminal or hostile mechanics to each civic site.
- `scenes.js` uses weighted context zones and coherent scene recipes. It already has civic plazas and small-town library/hall/clinic/shop recipes. Expand those recipes with these assets in matching contexts, reserving approach and circulation lanes, not adding another blanket scatter pass.
- `identity.js` distinguishes regional visual look and biome. Add architecture selection as compatible data-driven region/function/material tags; do not substitute the climate model for local site data or the terrain system.
- Reuse earlier street, queue, park, taxi rank, service, facade, public interior and vegetation modules. Scene composition should be a coherent public arrival, not several packs stacked on top of each other.
- `tools/world/bake_kit.py` is the existing selected static-art path; only add the assets needed by chosen recipes, with measured geometry/LOD and separate correct glazing/articulated rendering where necessary. Never bake the complete design-time catalog indiscriminately.

## Acceptance before integration

1. Choose a representative existing POI and exact host/parcel footprint in each applicable region. Record stable identity, real road access, public approach edge, grade, required clear passage and visual fit. Reject unsuitable sites rather than clamping onto a road.
2. Match entrance floor level and terrain. A big facade cannot sit on a high slab; fit actual foundation, step/landing and route to street. If an entrance is decorative or closed, do not expose an interact prompt until a real navigable interior exists. Keep unique public place type and name truthful to map data.
3. Compare actual transformed geometry, pedestrian paths, doorway width/headroom, stairs/ramps, window/glazing and collision to the planned footprint. No invisible walls, overlap with cars, duplicate walls, duplicated buildings, road or pavement intrusion, ungrounded fixtures or grass through paving.
4. Connect public destinations to meaningful NPC jobs, visits, hours and circulation only through existing simulation: stable place ID, opening, destination path, service interaction and departure. Distinct purposes should be visually identifiable before looking at the HUD. Respect public/peaceful locations.
5. Check ground-level player views, regional daylight, distant LOD, cold tile load, frame pacing, controller/walking and persistence against the unchanged baseline. Validate complete journeys with no false prompt or loading regression. This library's static checks are art QA, not evidence of actual runtime or accessibility-code compliance.

