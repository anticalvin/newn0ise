# South Africa / Wave 07 — A Country of Places
## Integration handoff for Core

The catalogue has grown from individual props to place systems. Do not simply
spawn every model everywhere. First resolve the actual mapped place, reserve
space, then use the most suitable regional assembly or a subset of its pieces.

**Baseline:** inspected main e7c034a (PR #421). #422 is unrelated active
playtest work, not included in the asset library patch. Preserve its changes.
The new archive is design-time only: editable models, GLBs, previews and tests.
The models, rendered previews and static tests are not proof of runtime
performance, navigation, physics, real-world engineering or exact site geometry.

## Deliverables

Six packs, 140 distinct GLB outputs, 439,608 indexed triangles (assemblies repeat constituent geometry), 751 archive members. Every GLB header and triangle index count was independently checked, and SHA-256 hashes do not duplicate the prior 448-output library or each other. 64 strict-clean and 76 warning-bearing output reports; all 140 export successfully. Review per-pack raw lint and static clearance evidence.

- **SA-STREET-COMMERCE-WAVE-07.zip** — 25 GLBs, 61,540 indexed triangles
- **SA-PUBLIC-PARKS-CIVIC-LIFE-WAVE-07.zip** — 23 GLBs, 48,544 indexed triangles
- **SA-HARBOUR-WORKING-WATER-WAVE07.zip** — 22 GLBs, 32,784 indexed triangles
- **SA-PUBLIC-MOBILITY-WAVE-07.zip** — 24 GLBs, 89,732 indexed triangles
- **SA-SMALL-TOWNS-WAVE-07.zip** — 22 GLBs, 42,484 indexed triangles
- **SA-RESIDENTIAL-THRESHOLDS-WAVE-07.zip** — 24 GLBs, 164,524 indexed triangles

## Six lanes, one placement contract

| Place family | Authoritative evidence | Existing system to extend | Avoid |
|---|---|---|---|
| Parks/civic recreation | mapped park, pitch, active public entrance; city parks sources | stages and leisure, walkway, flora | scattering fixtures on sports fields or conservation trails |
| Working harbour | mapped harbour/pier/quay, actual fishery or waterfront business | quays, moorings, coast, streetlife | decoration in navigable water or on rail, moving the shore |
| Small towns | national settlement cells, mapped commercial frontage, civic POIs, local building typology | country/dorp, stage, places | every inland roadside becoming a Cape Town block |
| Street business | actual commercial building, mapped retail/service POI, adjacent clear frontage | scenes, stage, brands, stalls, indoors | generic vacant building signs and duplicated vendors |
| Public transport services | mapped station/stop/rank, route class and available site | stations, boarding, trains, stage, navigation | inventing a timetable or blocking a traffic lane |
| Residential edges | residential footprint, setbacks, local facade type, verified access | homeplan, homes, yards, fences, stage | random fences across driveways, racial/income proxies for threat |

## Make generation national without making it generic

Use existing `identityOf` / biome records in `identity.js` for natural and
material palettes, the settlement classifier in `country.js` and existing
`zones` in `scenes.js` for context. Do not turn province names into a single
architectural rule. Use city district Atlas for detailed metros; elsewhere
derive candidate style from mapped land use/footprints, coastal exposure,
settlement density and public evidence. A style is a weighted preference,
not a factual claim about the inhabitants.

Illustrative coverage anchors to test, not new mapped features:
- Western Cape: Woodstock and Green Point; a working harbour in Kalk Bay.
- Eastern Cape: Gqeberha coastal and railway approaches; small-town high street.
- Northern Cape: Karoo main street shade, brick and corrugated service bays.
- Free State: civic edge, public library/park and agricultural service centres.
- KwaZulu-Natal: Durban municipal bus services, coastal verandas and rain edges.
- Gauteng: Jozi commercial frontage, bus/interchange and commuter precincts.
- North West: small-town civic and sports edge; use verified map evidence.
- Mpumalanga: Lowveld service frontage, shade, vegetation and public mobility.
- Limpopo: mapped town-service nodes, shaded waiting/commerce; avoid generic
  Cape forms. Use local source research before authoring place-specific scenes.

Keep existing road/terrain samples authoritative. The earlier raw terrain
and road discontinuity defects should never be concealed under raised slabs.

## Proposed shared recipe

A manifest can record each original model family and define optional variants,
its ground pivot, frontage direction (+Z convention when documented), footprint,
entry/queue/service/through paths, collider subparts, movable details, LOD class,
semantic affordance, owner/POI ID, and the evidence/allowed contexts. Store
logical IDs independently of meshes. When a new tile loads:

1. Gather mapped roads, place polygons and entrance anchors; choose a stable
   candidate ID from source ID + recipe version, not load order.
2. Reserve real path and vehicle corridors before any scenery; treat terrain,
   adjacent buildings, water, rail, bridges and existing shop/yard reservations
   as conflicts unless the recipe is expressly for that domain.
3. Fit the group footprint against `stage.js`'s existing `fits` raster logic
   and road elevation. Reject or shrink only by choosing an authored small
   variant; no non-uniform scaling of an entire building, and no height clamp
   that creates a floating parcel. Existing `ROOM` and `POSTS` distinguish
   open spaces from walls; extend these rather than introducing whole-AABB
   blockers across entrances.
4. Resolve ownership and use: public fixtures, staffed shops, parks, docks, bus
   waiting areas, residential access. Reuse existing inventory, shopkeeper,
   crowd, streetlife and vehicles; do not duplicate agents per prop. Models
   alone do not create interactions. No local poverty, ethnicity or disability
   proxy for hostility. Fictional missions can use independently authored roles.
5. Retain canonical stable object and gameplay IDs; only near assets need full
   meshes, separate collision and interactions. Existing Stage CELL=100m,
   NEAR=62m and FAR=330m are the initial budget; reuse current batching and
   `tools/world/bake_kit.py`'s allowlists and coarse meshes. Never inject whole
   authoring ZIPs into runtime. Measure texture/geometry warm-up and eviction.
6. Choose module composition *or* assembled hero asset with same constituents,
   not both. Preserve road/sidewalk/drain geometry already integrated #419/420.

## Reusable acceptance test matrix
- Map and fixture: map IDs, actual roads/height, stable reseed and unload/reload.
- Walk: curb → legal entrance → counter/seat/boarding → exit, on both foot and
  controller; no phantom AABB walls or invisible steps.
- Drive: both directions, minivan turn/clear roadway, no props lodged in lanes;
  bridge/underpass and adjacent sidewalks clear.
- Slope: retain hills, all supporting edges follow designed terrain or authored
  foundations; no attempt to flatten real hills.
- Activity: correct owners and routine destinations, two people can pass,
  interaction still works without duplicate vendors after save/reload.
- LOD: same pivot and entrance geometry, no first-use hitch spikes introduced;
  compare p95, p99, worst frame, and counts of stalls >80 ms on same route and
  same hardware. Existing `src/core/warm.js` is already available.
- Art: photo-eye view, second side/top view; show distinctive regional materials
  and coherent context; avoid clutter on the walking corridor.
- Release: one non-destructive archive checkpoint; subsequent runtime
  integration in separate branches retaining current gameplay and fixes.
