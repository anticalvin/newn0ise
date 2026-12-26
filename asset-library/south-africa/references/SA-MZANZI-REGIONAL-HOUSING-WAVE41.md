# MZANZI: regional housing and everyday street life / Wave 41

105 distinct original static game-art candidates across six regional families. These are editable fictional representative studies, not replicas of actual private homes or businesses. Reference links, original sources and clearance/geometry reports are in the respective archive families.

| Family | Models | Scene intent |
|---|---:|---|
| 314 | 18 | Retreat-inspired Cape Flats family housing, resident-owned service additions and street-to-yard details |
| 315 | 17 | Yeoville-inspired residential and street retail mixed-use buildings, stoep and apartment entrances |
| 316 | 16 | Chatsworth-inspired stepped Durban family homes, residential shop edges and terrain-aware thresholds |
| 317 | 17 | Orlando-inspired Soweto family residences, varied parcels and shared domestic yard edges |
| 318 | 18 | Northern Cape and Karoo residential vernacular, shading and terrain-sensitive plot transitions |
| 319 | 19 | Eastern Cape coastal village ordinary housing, working-life edges and public approaches |

## Verification and limits

- 105 original GLBs, independently inspected: 4,795,696 indexed triangle references, zero degenerate or nonfinite positions; all six packs report 105 byte-exact CLI re-exports.
- 14,442 sampled support and clearance probes reported across independent route/door/threshold checks. These are sample-based static layout checks, not dynamic physics or proof of full walkthroughs.
- 12 composed studies; selected façades are closed decorative shells or exterior upper-floor plates, not complete traversable interiors. Door models are visual anchors. Decorative contact advisories remain in source reports.

## Integrate into the existing world

Source-aware entry points checked around the current main release (reconcile against the implementation branch before editing):

- `projects/templates/open-world/yards.js` exports `frontages`, `ways` and `yards`: infer street-facing edges and door anchors from source footprint geometry, not from an arbitrary model origin.
- `lots.js`, `yardkit.js` (`wallKind`, `furnish`, `paths`) and `stage.js` already assign plot ownership and material/prop/path layouts. Add the candidate family selection to these shared decisions; do not introduce independent walls or scene spawners.
- `buildings.js` (`facadeStyle`, `buildGeometry`, `BuildingIndex`) and `manager.js` handle near and distant building batches and the existing shop path. Preserve building IDs and exterior shell visibility across distance tiers. Test a walking approach followed by entry and exit rather than just one screenshot.

- Choose compatible assemblies and modules from the existing parcel/terrain and building-layout system; reuse existing homes and interiors where compatible. Each family should change building profile, material, roof, window and door composition, street threshold, yard relationships and local terrain rather than applying the same suburban building to the whole country.
- Use one shared property footprint and a coherent boundary plan. Keep all valid doors and public routes open; use terrain-aware foundations, graded landings and steps, avoid floating slabs, clipping walls, duplicate walls and inaccessible door openings. Do not discard entire populated yards to solve a local overlap; reposition compatible scenery inside the plot.
- Preserve existing stable building/actor IDs, interior transitions, property inventories, legitimate local business and home interactions when replacing art. Runtime integration, traversable colliders, navigation, LOD, performance and commerce are separate tasks for the implementation agent; authored scenes are visual and placement references only.
- Use locally differentiated housing without equating wealth, housing type or neighborhood with danger. The game’s authored fictional encounters remain separate from ordinary residents and real places.
- Unpack numbered archives together; canonical editable project JSON, CLI sources and media previews are retained. Re-export and validate material/render compatibility before using in runtime. Treat a composite scene as a study rather than a single solid blocking collider. Verify actual playable walk-through, support on grade, collision and load budgets.
- No game code, executable gameplay or deployment configuration changes.

[Model index](SA-WAVE41-REGIONAL-HOUSING-INDEX.csv) provides archive paths, members and hashes.
