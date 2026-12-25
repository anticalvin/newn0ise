# SOUTH AFRICA / Wave 19 — A house with a personality

**Design-time art and source-aware handoff, not runtime changes.** Expand the existing household plan, physical possessions and home identity rather than replacing them. The user wants each house recognizably different: varied kitchen appliances, gaming and hobbies, open wardrobes with visible contents, better seating, distinct decor styles and everything from carefully maintained homes to genuinely untidy spaces. Preserve seamless first-person entry and realistic darker interior lighting. The feature should enrich ordinary life and home furnishing, not communicate real-world access or targeting advice.

## What the current code actually does

Inspected main e853edd: in projects/templates/open-world/insides.js, lines 30–43 fit an interior rectangle to the footprint and define generic furniture sizes; lines 77–97 furnish rooms with mostly fixed furniture choices. A living room tends to get a TV, sofa and optionally chair/table; a kitchen gets counter/fridge and maybe a washer; bedrooms get bed, wardrobe and night table. Only a few optional choices vary. roomstyle.js already has deterministic palettes, wall finishes, rugs, frames, clocks, hooks, shelves and decoration placement with useful door/window exclusion. It draws a small count of decor by room type and independent random room paint, not a coherent home-level style or explicit room/surface arrangements; small objects are primitive boxes or missing. belongings.js goodMesh(def) and goods.js already establish physical prop/inventory representations. Preserve these seams; use the existing registry and stable room/parcel IDs rather than inventing a competing economy, furniture registry, or loot system. Check newest open gameplay branch before integrating.

## A profile per building, not a single color seed

Choose independently:
- **space and architecture**: footprint, floor/room type, usable surface and door clearances; a compact house can have excellent design and a large one can be sparse.
- **aesthetic**: coherent palette/material language and decor. Candidate families below can appear in multiple building sizes. Regional details are grounded in local references, not an ethnic, socioeconomic or danger classifier.
- **activities**: kitchen routine, study/creative work, gaming/music, sport, reading, family care, indoor gardening, home business, hospitality. Choose a few plausible interests; do not put every object in every house.
- **care/condition**: pristine, comfortable/recent-use, crowded, untidy, repaired/worn. This is independent of affordability or aesthetic; clean modest homes and untidy premium homes both exist. Avoid a stereotyped “poor=dirty” classifier. Use visible condition variants and optional clutter without turning the entire floor into debris.
- **persistent instance state**: already owned/displayed/moved objects remain where they belong across save/reload or streaming. No duplicated possessions, no resampling on each visit. Household identity, generated general scenery and actual gameplay item IDs are distinct data.

### Example composition recipes (not rigid templates)

| Style | Kitchen | Living/hobby | Bedroom / small detail |
|---|---|---|---|
| Clean compact | Two-burner or compact appliances if available; kettle and mugs; one high-use counter cluster | Small couch, neat media shelf, small art or woven mat | Sparse wardrobe and clearly supported folded fabric, one or two personal objects |
| Family comfortable | Microwave, toaster, utensils and everyday storage; counter has free working area | Comfortable couches, side table, television/media, books, family decor | Open or closed wardrobe variant, shoes tucked in shelf, textiles and meaningful decor |
| Creative eclectic | Repaired or mixed materials, a few food/tea objects, original art | Vintage silhouette, skate display, prints, speakers or hobby corner; visible personal interests | Mixed desk objects, clothing and small collections, coherent material palette |
| Contemporary gaming | Minimal kitchen appliances plus personal cooking items | Clear desk/monitor/console/headphone setup, seat, managed cables visual, optionally skateboard | Media/hobby pieces repeat subtly; bedding and personal items normal rather than thematic overload |
| Traditional warm/formal | Muted warm palette, practical kettle and serving objects | Wood, richer fabric, accent chairs, ceramics and original textile/decor | Wardrobe storage and dresser grouped, muted accents |
| Contemporary elegant | Strong counter and cabinetry materials, selected appliances, limited visible clutter | Spacious seating cluster, clean display shelves, original art, lighting | Proper wardrobe storage, coordinated bedding, shoes/garments visible only where open/supported |
| Worn/recent-use variant | A towel, packaging or partly cleared counter; visible work surfaces clear enough to use | A couple of takeout boxes/used cups, loosely placed cushions, or recent activity cluster | Folded/unfolded fabric, personal objects, worn surfaces or orderly repairs — condition, not class |

## Integration passes

1. Generate the existing navigable room and furniture plan. Adopt a compatible style profile once per household and derive each room via stable IDs. Prefer physically plausible furniture scale and category, choose measured GLB bounds before replacing existing proxy. No sofa intersects wall/window/door swing or walkway. Keep core entrances, room geometry, exterior/internal linking and actual terrain unchanged.
2. Choose **anchor surfaces** from actual visible geometry: countertop, tabletop, shelf, inside open cabinet, wall, floor edge; each has dimensional bounds, face normal, occupancy and clearance. Make slot/anchor stable across LOD or stream. Preserve real inventory item identity, state and interactions for supported objects; decorative props should not create false affordances.
3. Fill a small number of themed clusters per room, then vary material/object combination: kettle plus cup or toaster and bread, console near monitor/TV plus headphones, clothing rail with hanging garments and shoes low, decor next to seating. Do not spawn arbitrary isolated meshes everywhere. Reserve kitchen working space and paths; choose fewer props in compact rooms but use small visible evidence of activity.
4. Open wardrobes need actual hollow geometry and hinges/open states, separate supported clothing and shoe objects, occupancy/reach checks, and no clipping through doors. Reuse previous Touchable Furniture's parts and the new art candidates, with stable inventory and display semantics.
5. Reuse earlier 42-ID visual map and new per-pack mapping. Physical item definitions are not the same thing as art variants or independent prop geometry. Add new definitions only when the implementation agent deliberately implements corresponding safe fictional gameplay/ordinary activities; no duplicate transactions. 
6. Stream only physically visible relevant room props; avoid loading thousands of objects for inaccessible interiors. Reuse geometry, instance repeat props, select visual detail by camera/room. Profile cold entry and existing first-person lighting; do not add artificial delays or undo working seamless entry.

## Prove it in the game

Select twelve contrasting representative homes, including small modest clean, spacious untidy, two similar building footprints with distinct style, hobby/media space, mixed kitchen, open and closed wardrobe. Walk every room without collision anomalies; inspect at player eye. Compare two visits and after stream/reload: household visual profile remains stable, moved or displayed object maintains state, no duplicate IDs or visual assets. Compare multiple homes without HUD; at least six clearly distinguishable design personalities with natural variation, no systematic association of care with price/ethnicity/area. Verify controller/keyboard and item wheel, existing home/economy and lighting, performance at entry, correct placements and no new object blocking path. Publish real gameplay evidence separately from art preview and static checks.
