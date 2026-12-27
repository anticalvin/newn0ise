# MZANZI: Active cities / Wave 45

97 unique original editable visual model candidates. This wave extends countrywide free-roam activities with varied regional community recreation architecture. Native sources and actual renders are included; static scenery only.

| Family | Models | Visual intent |
|---|---:|---|
| 341 | 15 | Gauteng community football clubhouse, league field and spectator edge art |
| 342 | 16 | Regional cricket club pavilion, field edge and public viewing art |
| 343 | 17 | Cape outdoor multi-court park, street approaches and recreation modules |
| 344 | 17 | Modern community fitness centre and furnished recreation hall art |
| 345 | 16 | Cape urban skate and BMX park, public arrival and terrain-aware scenic obstacles |
| 346 | 16 | Indian Ocean coastal outdoor recreation and public social venue art |

## Six distinct recreation families
- Vuka FC: fictional compact league football ground with goal visuals, shade stands, sheltered benches, furnished clubhouse, trophy and kit displays, registration desk and original club branding.
- Willow End: inland KZN cricket community club, roofed pavilion, clubhouse and tea room interiors, public field-edge and separate wicket strip modules; this is not a complete oval.
- Open Court Commons: two outdoor layouts, twin basketball/netball park and neighborhood halfcourt, separated surfaces and hoop/goal models, shade structures, benches and public arrivals.
- Vital Stop: modern community fitness exterior, mixed fitness hall, reception, change-room studies and individually placeable cardio/strength visuals (nonfunctional scenery).
- Sideways Park: two urban skate/BMX plaza studies with continuous curved/stepped scenic surfaces, original mosaics, shade, planted edges and separate paths. Recognizable spot for future gameplay integration, not navigation or physics proof.
- Tideline Club: Durban-inspired coastal promenade and sand court, exterior and furnished clubhouse cutaway, shaded picnic detail, seating and coastal planting. Treat the volleyball court as a decorative location until runtime tests.

## Verification
97 original unique native GLBs and 97 exact native CLI reexports; independent geometry inspection counted 1,594,756 indexed triangle references, no degenerate/nonfinite geometry. 16,575 reported selected support/clearance probes passed and 18 primary composed scenes. Native and preview files live in archives; no runtime gameplay was modified.

## Integration handoff

- Register each recreation location once, through the existing game world location and activity systems. Use one coherent scene OR individual modules, never both. Adapt fictional asset origins, scale, approach path and ground height to actual mapped parcels; preserve existing street geometry. The source sheets describe visual studies rather than operating site plans. Existing implementation anchors in projects/templates/open-world: places.js for sites, stage.js for scene layout and ground treatment, surface.js/terrain.js/flora.js for supported surfaces, ball.js for physical basketball, gym.js/life.js for activity and NPC lifecycle. Reuse these, without inventing a second inventory.
- Outdoor court and field art should reserve the actual full surface footprint in the terrain/vegetation mask, not only one point. Clear grass and rocks from court surfaces and edges, preserve pavement-to-ground seams and playable colliders. Current stage.js PAVED already includes hoop, tennis, netball and skateplaza, and the Stage.plan pipeline refreshes grass/blades and replants flora after paving. New names and their complete transformed footprints must participate in that existing ground pipeline; keep grass outside intentional grass fields, not inside hardcourts. Verify seams on both sides of tile boundaries and after unload/reload; use actual support surface Y. Use separate scene props for targets, hoops, nets, goal frames and seating; don't claim gameplay exists merely because the asset is visible.
- Community football and cricket locations should have recognizable public arrivals, pitch edges, spectator space, ordinary club social amenities and distinct regional architecture. Register activities with existing inventory and NPC systems; don't assume static visual equipment is usable.
- Fitness, skate/BMX and coast venues: validate accessible public circulation, correct ground support, clear approaches and obstacle boundaries. Decorative fitness/skate/sport props are static fictional geometry only, not operating/safety instructions, certified sports dimensions or functional devices.
- Test by approaching at player eye, walking into a venue, remaining on correct terrain/level, using applicable existing game-item interactions, leaving and returning, and maintaining performance on representative cities. Controller and keyboard behavior need equivalent validation. Preserve diverse neighborhood contexts without stereotyping. Native reexports and sampled static checks are not proof of runtime physics or navigation. All third-party references are links only; no real logos, exact private plans, or protected media. Multipart archives extract together. No gameplay changed.

[Model index](SA-WAVE45-SPORT-INDEX.csv) contains archive paths, model members and SHA256 fingerprints.
