# LOVE IS NOT A DOWNLOAD — owner visual acceptance reference

Four owner-supplied visual references, 2026-12-30. Source identity was not independently verified. The private four-page annotated PDF includes the figure images; this companion contains the transferable art direction and acceptance criteria. The target is a lived-in spatial internet, not photorealism or an increase in primitive counts.

## 01 — IMG_4743, city as painted theatre

- **Type as architecture:** enormous near-side signage and increasingly small distant signs establish intentional visual hierarchy. Assign each establishment its own font, letter scale, border, color family, fascia and blade sign. Model thin extruded signage and actual door recesses; use original hand-painted atlases.
- **Spatial layering:** horizontal fascia, vertical blade signs, cables and suspended fixtures occupy genuinely distinct positions. Preserve a clear foreground-middle-background street composition.
- **Controlled values:** pale pavement opens the composition; blue-grey façades recede into darkness. Reserve saturated colors for meaningful establishments. Avoid global neon or reflective bloom that wipes out the composition.
- **People:** human scale and grouped silhouettes matter. Lit entrances are usable places where people can meet, rather than flat emissive walls.
- **Prototype evidence:** earlier actual Sulphur Street capture (`neuralnet-audit/02-sulphur-street.png`), newer actual Coil doorway (`neuralnet-interiors-work/v3-coil-door.png`). Door depth is a promising step; repetitive color and overbright street surfaces remain.
- **Acceptance:** eye-level far-approach and doorway screenshots at 640×360 show at least three independently legible establishments, a clear non-glowing walking path, meaningful entrances and compact readable prompts.

## 02 — IMG_4744, pawnshop corridor

- **A locally illuminating sign:** a distinct green lightbox with bordered typography and local cast light. Thin sign geometry, subdued material emission, bounded light range, no whole-wall wash.
- **Ceiling construction:** timber/structure rhythm, actual shallow ribs and texture variation; cost-effective localized shadows.
- **Materials at human scale:** e.g. plaster grain, worn corners, tile and projecting wall details. Measured map repeat sizes, not arbitrary magnified noise.
- **Stock and interaction hierarchy:** foreground fixtures, near stock, background racks. Compact context-only prompts during social/quiet visits; no always-on event slab over the scene unless relevant.
- **Prototype evidence:** recent actual captures `neuralnet-interiors-work/v3-coil-inside.png`, `v3-afterprint-inside.png`, `v3-repair-inside.png`. Different layouts, seating, kettle/counter and stocked items now establish different businesses. Flat surfaces, hard light and repetitive forms are still early.
- **Acceptance:** both shops walkable with different recognizable product silhouettes and construction at 640×360. Verify door/window visibility, browsing and seat clearances, human and nonhuman bodies, phone controls. Test interactions individually; a screenshot alone does not establish functionality.

## 03 — IMG_4741, domestic CRT and shelving

- **Furnishing as architecture:** multipart open shelving and low storage cabinets partition sightlines while retaining an overlapping view. Unevenly arranged lamps, plants, stored objects and personal artifacts tell a story.
- **Chairs have different uses:** desk and guest chairs create believable two-person occupations. Preserve chair structure, leg clearance, interaction anchors and occupancy.
- **Different materials at different scales:** floorboards, cabinet wood, steel, wall finish. Small atlases include direction, seams, subtle edge wear and appropriate roughness.
- **Lived-in object story:** work desk, CRT, framed pictures, paper and personal objects, not random crates. Create original functional household objects.
- **Prototype evidence:** actual Ridge refined/desk/object captures (`nn-residence-ridge-refined.jpg`, `nn-residence-ridge-desk.jpg`, `nn-residence-ridge-objects.jpg`). Real view, mugs, desk, work surfaces, local fixtures and warm material identity are visible. Next: layered divider, richer storage silhouettes, precise material variety and purposeful clutter.
- **Acceptance:** doorway and desk captures read as a specific inhabited home; two occupants can sit or approach furniture, change a permitted prop, save and reopen. Validate persistence and permissions separately from rendering.

## 04 — IMG_4742, circular timber opening and social room

- **Sculpted threshold:** curved timber frame is actual modeled volume. Lattice describes openings and depth rather than a flat image on a wall.
- **Readable geometric screen:** repeated modules with real apertures and bounded collision. Use instancing where useful. Through-view composition needs a visible deeper room.
- **Conversation furniture:** red upholstery and low central table establish a conversation group. Foreground warm light, a deeper cooler/warm contrasting room, meaningful anchors for seats.
- **A second room with its own light:** window frames, furniture and pendant define a purposeful space. Restrained local light, baked contact/soft shadows and varied material response.
- **Prototype evidence:** actual Ridge lounge and Tide reading captures (`nn-residence-ridge-lounge.jpg`, `nn-residence-tide-reading.jpg`). Distinct environmental views and furnishings are visible. These are early authored interiors, not proof of complete synchronized social life.
- **Acceptance:** eye-level image shows warm foreground, open curved threshold, and distinct second lit room beyond. Independently connected users can enter, sit together, converse, leave, reconnect and return, with no lost state or occlusion/clipping.

## Next-agent build contract

Use Core/SOMA/Neural-Net's existing scene, collision, interaction, persistence, publishing and identity systems. Implement original versions of these forms using swept shapes, inset frames, precise trim and instancing rather than boxes/images masquerading as forms. Build seasonal/artistic contrasts (cel/low-poly, painted theatre, highly detailed worlds) without changing the shared identity and interaction contract. Render matched approach/close-up/walkthrough views at desktop and low resolution; capture actual frame times and device memory; test navigation, object/seat/door affordances, network and persistence with independent clients. Separate screenshots, offline renders, planned features and tested behavior in release evidence.
