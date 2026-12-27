# MZANZI: Daily journeys / Wave 49

98 original editable visual candidates for everyday journeys, transport, food, lived-in rooms and public activity across six regional families. These are original fictional static game art, not operating industrial or public facility plans.

| Family | Models | Visual intent |
|---|---:|---|
| 367 | 16 | Cape urban cycling and bicycle service |
| 368 | 17 | Cape food stalls and local meal goods |
| 369 | 16 | Johannesburg everyday travel goods and storefront |
| 370 | 16 | Durban coastal recreation and rental goods |
| 371 | 17 | Soweto lived-in room and household personality |
| 372 | 16 | Provincial public learning and craft spaces |

## Actual deliverables and validation
98 original GLBs across six packs: 2,784,760 independently decoded triangle references, zero nonfinite positions or degenerate triangles, 98 author-verified byte-exact native CLI reexports; 12 composed studies and 280,397 author-reported sampled static support, clearance and footprint checks (including exported mesh AABB route checks where specified in the source pack). Decorative seams, lettering, layered geometry and parts may have CLI advisories; these are not printable engineering designs or proof of runtime collision.

- 367 **Pedal Again** — Five commuter, step-through, folding, junior and courier bicycle variants, accessories, service stand/bench and two workshop studies; BEN and Woodstock/Observatory community cycle-workshop reference links in pack. Visual candidate for the bicycle carrier lifecycle, not a physics implementation.
- 368 **A Bite Later** — Two market/counter studies, six vendor fixtures, and nine individual Cape food/drink objects including potato wara, chilli bites, salomi cross-section, Denningvleis-inspired bowl, falooda and boeber; Cape Town municipality and tourism reference links. Original branding; map only genuinely matched food IDs, propose new IDs where missing.
- 369 **Journey Junction** — Fictional Jozi travel office/waiting scene, fourteen modular luggage, counter, seat and pickup fixtures; Joburg JITI and Gautrain public passenger references. Preserve a stable passenger/bag/vehicle ID.
- 370 **Salt Sprint** — Durban original rental hub and gear return studies, distinct boards, beach cart and storage/display modules. Durban Tourism public beaches and outdoor recreation references. Static visual props only; no assumption of working rental gameplay.
- 371 **After School / Soweto** — Two cutaway home studies; fifteen furnishing and household identity kits, schoolbags, workbooks, sideboards, abstract frames, rug, sofa, toy crate and handwork. Soweto family-room and furniture context links. Do not tie taste or conditions to income.
- 372 **Ink & Acre** — Makhanda-inspired fictional arts learning workshop/gallery, press, rack, print display, everyday tools and storage, two studies. Rhodes Fine Art and National Arts Festival/ECDC public references. Visual-only craft scenes.

## Agent integration

- Build on current projects/templates/open-world buildings.js (facadeStyle, buildGeometry, openShops and BuildingIndex), places.js (shopWall, frontageRoads and Places), stage.js, life.js and goods.js; public destinations should be discoverable and connected to existing jobs, commerce, transport and actor continuity when implemented. Do not start parallel economy or inventory systems. Begin with the Living Campaign #563 fix-first gates; tie each physical object to a persistent ID and validated transfers, avoid pretending static props are functional.
- Use one complete composed scene OR its modular pieces, not both. Adapt site footprints and orientations to actual mapped geometry and terrain; avoid blocking road, sidewalk, entrance, service lanes and adjacent parcels. Ground props with their full transformed footprint. Respect region and street type.
- Preserve distinct building identities and public walking corridors; seam and approach geometry must be reconciled with the actual terrain and source parcel. Static props, notices and signage are original fictional art and do not establish player interactions. Use the already integrated systems for placement and collision. 
- Test approach, entry, interior traversal, leaving/re-entering, correct surface height and unload/reload. Confirm runtime identity, interaction, collisions and frame time separately. Static geometry checks do not certify gameplay.
- Keep the distinction between authored fictional art and real local institutional/community references. Do not reproduce real logos, exact private plans or copyrighted media. No runtime edits in this wave.

[Model index](SA-WAVE49-DAILY-JOURNEYS-INDEX.csv) lists archive paths, GLB members and SHA256 fingerprints.
