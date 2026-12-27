# MZANZI: Daily places / Wave 44

108 unique original editable visual model candidates. This wave extends the previous street-life release with metropolitan shopping, Durban market commerce, Soweto residences, street weathering, original retail identities, and detailed public sport spaces. Native sources and actual renders are included; static scenery only.

| Family | Models | Visual intent |
|---|---:|---|
| 335 | 16 | Original multilevel metropolitan mall exterior, atrium and public shopping floor art |
| 336 | 16 | Durban-inspired covered market architecture, textiles and food shop modules |
| 337 | 16 | Diverse Soweto residential street, furnished interiors, gardens and roof modules |
| 338 | 24 | Street edge microclutter and worn detail, original inert scenic props |
| 339 | 18 | New fictional business brands, fully furnished storefront and interior studies |
| 340 | 18 | Community boxing and indoor basketball public recreation venue art |

## Notable new candidates
- Glass Court is a fictional 34 × 22 m, two-level Gauteng mall with six stocked brands (Bag of Wind, Soft Launch, Read Receipt, Gold Digger, Doughub, Bloom Room), public coffee island and food hall. Lower plate Y=0, upper at Y=4.8; cutaway and standalone upper studies are alternatives, not overlays. Preserve entrances and guard edges when adapting the invented art.
- Salt & Thread is a Durban-inspired roofed/cutaway covered market with three stocked original stores: Fold & Bolt textiles, Pinch Please spice shop and Bread Evidence takeaway. The modular 19 × 12.6 m study is distinct from large formal malls.
- Stoep & Side Yard includes the Pimville-style wide stoep, an independent backyard studio and a modern Protea Glen-inspired house, four parcel/room studies and familiar furnishings, roofing, laundry, raised beds.
- Rainline's 22 reusable original waste, pavement and furniture details plus two edge studies include crushed PET, folded pulp tray, curb paint and closed scenic cover. Treat all as inert nonfunctional props.
- High Street supplies Crumb Again bakery, Specs Appeal eyewear, Go Where travel and Pot Luck homewares, four cutaways, fasciae and stocked furniture. Use the existing brand registry, not duplicate purchase systems.
- Stoep Sport and City Hoops include two exterior buildings, two furnished sport cutaways, 14 separate scenery pieces, ring and bag visuals, court with separate goals and spectator bleachers.

## Verification
108 unique GLB candidates, 108 exact native CLI reexports, 5,183,448 individually indexed triangle references with zero nonfinite or degenerate geometry, and 31,724 reported sampled static support/clearance checks (not full runtime nav/physics certification). 22 primary composed studies. The native sources, material and placement notes, and actual renders are supplied in the packs. No gameplay files changed.

## Integration handoff

- Use the existing location registry and runtime building systems, not a parallel simulation. Inspect places.js, shopdepth.js, shopfolk.js, market.js, brands.js, parking.js, household.js, streetlife.js, graffiti.js, terrain.js, stage.js and manager.js in projects/templates/open-world. Register a place once, with one assembly or its constituent modules, and resolve each anchor against the actual parcel. Assets are visual studies, not runtime layouts or working shops.
- Multilevel mall: preserve physically plausible entrances, street frontage, clear public floor circulation, upper/lower plates and separate connectors. An exterior and cutaway composition may not be geometrically aligned as one building; check source notes and adapt to the authored tile. Do not claim animated escalators, elevator operation or playable upper floors before integration and tests. Use existing floor/interior, door and shop purchase systems. 
- Covered markets: preserve vendor-specific display, local style and shade, pedestrian widths and tactile storefront variation. Add vendor state, stock and hours through existing runtime registries; never spawn stalls across the only walk route.
- Soweto models: select coherent architectural/household styles from the full library. Vary maintenance independently of household income and don't associate geography or housing type with threat. Connect paths and yard to terrain, preserve usable doors and coherent shared boundaries; don't duplicate shells, block walk paths or flatten real slope.
- Street clutter: scatter inert small props in bounded seeded clusters by appropriate land use, not universal grime. Keep road and walkway clearance, material legibility and LOD; avoid flicker or floating decals. Broken glass is decorative only. 
- Fictional brand signage should map consistently to existing registries, physical store, products, working interaction and hours. Original art only; don't recreate real company marks. 
- Community recreation: use existing boxing and basketball state and interactions, keep props as scenery until tested; ensure clear floor support, bag height and visible boundaries, accessible public path. No real combat instruction, safety certification or functional devices.
- Agent acceptance: representative site per city and one adjacent case, correct door/exterior/interior selection and grade, no blocked traversal or collision, save/restore, controller and mouse, no duplicate assets or frame regressions. Native/GLB exports and sampled static validation are not proof of runtime interaction. Multipart archives extract together. Source/rights notes are in each archive. Public runtime unchanged.

[Model index](SA-WAVE44-PLACES-INDEX.csv) contains archive paths, model members and SHA256 fingerprints.
