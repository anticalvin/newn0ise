# MZANZI: places to stay and travel / Wave 42

106 original editable static game-art candidates across six locally inspired, fictional hospitality and mobility families. The aim is to make overnight stays, recovery after journeys, food stops, public arrivals and ordinary work worth discovering. These are original representative designs, not actual private premises, actual accommodation layouts, secure areas or operational installations. Each archive includes source ledger, editable models, placement guidance and sampled static checks.

| Family | Models | Visual intent |
|---|---:|---|
| 320 | 16 | Cape city boutique hotel exterior, courtyard and public lobby art |
| 321 | 18 | Johannesburg business hotel exterior, reception and café arrival art |
| 322 | 19 | Durban coastal guesthouse, shaded entrance and ordinary public hospitality art |
| 323 | 18 | Regional affordable guest accommodation, visitor arrival and courtyard art |
| 324 | 18 | Original public parking architecture, modular vehicle bays and pedestrian arrival visual studies |
| 325 | 17 | Regional roadside travel stop, convenience food and public forecourt visual art |

## Validation and limitations

- 106 SHA-256 distinct GLBs: 4,097,320 independently inspected indexed triangle references, zero nonfinite positions or degenerate geometry. All 106 candidates report exact native CLI re-exports.
- 24,036 sampled support/clearance locations reported across the six packs (the Highveld hotel independently checked both headroom and floor support at 4,148 of the same locations). Static checks are not full runtime walk-through certification.
- 14 composed visual studies (exterior, arrival, public lobby, patio, guest-room and travel-stop scenes). Upper floors generally provide façade art rather than fully furnished navigable spaces. Advisory decorative contact and visual surface layering are recorded in individual source reports.

## Integration handoff

- Use existing location and building classification, not new parallel economy or venue simulations. Relevant paths checked on the current gameplay code: `projects/templates/open-world/hotel.js` (Hotels and room assignment), `motels.js` (existing lodging scene), `places.js` (Places and frontage selection), `parking.js` (existing parking and bay assumptions), `stage.js` (paved/terrain surface class), and `manager.js` (world/interior transitions).
- Attach exterior shell, public door anchor, lobby and representative room modules to the same stable property/location ID. Preserve established registration, opening hours, map labels, save slots and vehicle identity. Avoid stacking a complete cutaway over component GLBs or interpreting multiple scene studies as duplicate buildings.
- An exterior model is not a walkable interior. If a shell has upper floors or a decorative door, connect it to existing validated room/corridor layouts only after testing each transition, floor elevation, visible door, collider and navigation. Provide straightforward ordinary check-in and exit actions on keyboard, mouse and controller using existing interfaces.
- Integrate parking scene study as art/placement guidance, preserving real terrain and existing vehicle/bay persistence. Separate parked cars from scene batches, ensure clearance and accessible ordinary public approach, no vehicle teleportation or duplicates. Retain correct visible and collision LOD, avoid floating slabs or walls intersecting paths. No operational security system or real facility plan is included.
- For travel stops, reuse the existing food/convenience shop inventory and opening-hour systems. Use the public storefront, sheltered seating, takeaway goods and parking visual modules to distinguish places across regions. All forecourt visual art is nonfunctional.
- Keep lodging and legitimate jobs valuable in free roam independently of the fictional campaign. Do not tie safety/threat or socioeconomic status to real destinations or local people.
- Treat the supplied assemblies as design-time examples. Check grade, footprint and route continuity before adding to actual world tiles; validate the player and NPC navigation, accessible interaction, actual supported collision and frame budget with the implementation agent.
- Multipart archives extract together. Native project JSON and original .pipe recipes support re-authoring. See each pack for geometry checks, actual renders and decorative contact advisories. No executable gameplay or deployment changes.

[Model index](SA-WAVE42-HOSPITALITY-AND-MOBILITY-INDEX.csv) supplies archive paths, members and exact hashes.
