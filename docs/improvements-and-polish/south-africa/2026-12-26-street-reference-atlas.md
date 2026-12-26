# South Africa | reference-led street life and visual character

**26 December 2026 — agent handoff, art and integration priorities (not a gameplay change).**

The creator supplied 24 image uploads. Four are exact duplicates (two copies of the apartment mural, one duplicate night corner-shop image, one duplicate snack kiosk). There are 20 distinct photographs/illustrations, collected in the private *South Africa - Street Reference Atlas.pdf* and the two *SA-Reference-Originals* ZIPs delivered to the creator. The public repo contains this descriptive reference index and original model production, not the original third-party images. If you need the photos, ask the creator to attach the atlas from their chat/Library. Do not download unknown photo sources, copy recognisable artwork or logos, use real people as characters, or assert unverified images depict South Africa. The references are design direction, not a claim of location, building measurements, or ownership.

## What makes these images work

- **Activity attached to place:** street trade, storefronts that spill onto the pavement, balcony furniture, people using ordinary space. Render props as clues to routine, not random noise.
- **Legible street-level identity:** signage at multiple heights, wide fascia, suspended signs, hand-painted local businesses, numbered transit bays, plausible visual density. Keep fictional product brands consistent with the existing game registry.
- **Material character:** chipped plaster, corrugated metal, facebrick, painted walls, commercial tile, dirty glass, weathered sign supports. Wear varies by surface, location and age. Avoid global dirt or poverty-as-danger classifiers.
- **Human-scale objects:** small individual food packets, jars, bottles, tins, boxes and stools. Stocked shops should read as functional game locations, not a flat facade.
- **Public art:** new original mural compositions on facades and concrete piers; no source mural or portrait traced. Distinct artwork can tie a neighborhood to its arts scene without covering all walls.
- **Density with clearance:** all decor conforms to terrain and must not block doors, walkways, lanes or shop interactions. Treat screenshots as reproduction/style anchors, not fixed scatter templates.

## Asset production tracks (parallel)

| Track | Reference IDs | Expansion opportunity |
|---|---|---|
| Corner shops and food retail | R05 R13 | Wraparound corner fascia, deep display, merchandise at different heights, trolley, tile apron, exposed lighting. |
| Sidewalk retail and container businesses | R01 R14 R15 R23 | Tables cloth/stock, stools, roadside container, canopy and open service hatch, colorful frontage, optional closing-state props. |
| Original mural and sign art | R02 R03 R08 R10 R11 R16 | Art-covered pillars, large painted wall areas, weathered paste-ups, storefront hairstyle-inspired illustrations, original landmark motif. |
| Taxi rank and city signage | R04 R06 R09 | Steel bay structures, realistic parked minibus modules, trailer, readable route and welcome signs, fictional ad panels and projecting commercial signs. |
| Pantry packaging and goods | R12 R17 R18 | Distinct cans, jars, cartons, bags, paper boxes, snacks and product strips; original brands, matching item IDs only where already present. |
| Apartment and public-space life | R19 R20 | Repeated balcony modules with curtains/chairs, street waste individual objects and clusters, not uniformly scattered. |

Existing library coverage is extensive (8,529 unique catalog GLBs at 68f1efb1a575ad13963bc762950d34935fc00232). Reuse packs 21/28 (spaza fixtures), 39/40/130/151/153 (waste), 84 (service shops), 124 (Soweto destinations), 129 (graffiti), 164 (signcraft), 201 (home businesses), 236 (Hillbrow). The new tracks deepen distinctive silhouette, display density, combinations and original graphic content rather than erasing existing variants. Do not count authored source candidates as automatically integrated live.

## Integration tests for the coding agent

1. At day and night, walk past a fictional food shop from street to counter. Actual stock is legible, storefront is 3D, valid interaction belongs to the vendor or doorway, and no crates obstruct required paths. Keep the existing after-hours behavior.
2. Drive past multiple taxi ranks with coherent bay signs, different parked vehicle populations and pedestrian access. No vehicle overlap; no floating roof pieces or sidewalk obstructions.
3. Walk and drive past a large mural and a sequence of painted piers: stable visible art from reasonable viewing distance, no flashing, no floating art on absent facade, no decals projected through geometry. Original artwork only.
4. Enter and leave a furnished apartment building; visual balcony variety remains consistent with stable building identity, window and floor count. Do not spawn invented people in windows on top of existing simulated occupants.
5. Inspect different retail inventories. Visual product variants map to existing item definitions where applicable; do not duplicate economy or inventory logic. Generic props remain generic until registered.
6. Compare busy retail, residential and quiet public streets across regions. Litter changes with authored land use and situation; a tidy ordinary neighborhood is as valid as a worn busy street. Maintain clear pedestrian and road paths.
7. Revisit after streaming out/in at 30/60/120 Hz where feasible, different time of day and viewport quality. Keep street details stable, avoid LOD flicker, and preserve frame budget. Use authored placements with shared world constraints and collision metadata, not raw meshes as automatic physical colliders.

## Reference index (private atlas page labels)

- **R01 — Sidewalk snack seller** (IMG_4600.jpeg): Cloth-covered table, biscuit stacks, sweet packets, storage tubs, low stool, streetlight and bollards.
- **R02 — Layered paste-up artwork** (IMG_4595.jpeg): Overlapping torn paper, printed type, faded pigments and mixed poster sizes. Invent original graphics; do not reuse the artwork.
- **R03 — Painted apartment gable** (IMG_4596.jpeg): Large original mural on a brick block; street sign clutter and ordinary street activity. Location not independently verified.
- **R04 — Stacked commercial signage** (IMG_4597.jpeg): Projecting signs of varying lengths, retro colors and fascia at pedestrian height. Invent brands and content.
- **R05 — Corner food market at night** (IMG_4601.jpeg): Wraparound fascia, tiled entrance, crate stacks, illuminated windows, hand trolley, deep visible stock.
- **R06 — Taxi rank and tower backdrop** (IMG_4599.jpeg): Numbered route bays, steel canopy trusses, large advertising panels, parked minibuses, luggage trailer.
- **R08 — Small barbershop frontage** (IMG_4604.jpeg): Corrugated roof, improvised painted signage, A-frame haircut board, doorway, weathered wall.
- **R09 — Welcome to Soweto sign** (IMG_4618.jpeg): Readable black lettering, white field, rounded border and twin steel posts.
- **R10 — Painted salon wall** (IMG_4617.jpeg): Faded limewash, cell-pattern steel gate, step tiles, hand-painted hairstyle motifs and plastic seating.
- **R11 — Painted cooling towers** (IMG_4616.jpeg): Distinctive hyperboloid industrial silhouettes and public artwork; create wholly original mural graphics.
- **R12 — Everyday nostalgia illustration** (IMG_4615.jpeg): Object ideas: tea, cereal, sandwich spreads, biscuits, old telephone, radio, double-decker bus and corner cafe.
- **R13 — Dense snack kiosk** (IMG_4613.jpeg): Hanging packet strips, jars, bottle shelves, open counter, shade, small display table. Location unverified.
- **R14 — Bright neighborhood shop** (IMG_4612.jpeg): Yellow/green/red facade palette, deep bottle shelves, open doorway and stools. Location unverified.
- **R15 — Tiny painted cash store** (IMG_4608.jpeg): Compact blue-painted storefront, rooftop advert, doorway and simple product signage.
- **R16 — Underpass mural corridor** (IMG_4607.jpeg): Tall concrete piers individually painted, layered tags, overhead slab, ordinary pedestrian space.
- **R17 — Spaza cupboard illustrations** (IMG_4610.jpeg): Maize meal, salt, maas, tinned fish, sugar, cleaning liquid, matches and drink bottles. Original packaging only.
- **R18 — Pantry packaging paintings** (IMG_4609.jpeg): Tea, coffee, canned foods, condiments, syrup, spreads and spices. Original fictional labels.
- **R19 — Apartment balcony life** (IMG_4605.jpeg): Repeating balcony modules, sliding doors, curtains, steel railings, plastic chairs and social activity.
- **R20 — Mixed roadside waste** (IMG_4603.jpeg): Flattened paper, sacks, discarded containers, cardboard, bottles and irregular piles. Context-specific placement; location unverified.
- **R23 — Container roadside shop** (IMG_4611.jpeg): Corrugated container, broad canopy, service hatch, simple signs, outdoor tables and plastic chairs. Location unverified.

The actual originals are archived privately; the 20 labels map to the creator’s photo atlas. This index can be used without direct access to the source images.
