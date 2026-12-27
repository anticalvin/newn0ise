# MZANZI: Street life / Wave 43

167 unique original editable visual model candidates. This wave directly responds to the user request for shopping malls, open parking, Soweto homes in contrasting eras, corrugated-metal housing, roof details, street clutter, satirical advertisements, newspaper headlines and fictional recreational venues. Native sources and actual renders are included; static scenery only.

| Family | Models | Visual intent |
|---|---:|---|
| 326 | 17 | Original fictional shopping centre, retail concourse and detailed public shopfronts |
| 327 | 18 | Open parking lot, street bays and roof parking visual modules |
| 328 | 14 | Soweto old and new homes, house interiors, roof variants and street studies |
| 329 | 16 | Mixed-material corrugated residential homes, lived-in interiors and ordinary yards |
| 330 | 26 | South African street clutter, litter, worn packaging and pavement composition |
| 331 | 27 | Original tabloid headline boards, fictional satirical adverts and newsagent scenes |
| 332 | 17 | Cape heritage rooflines and Johannesburg domestic rooftop fixtures and visual studies |
| 333 | 14 | Fictional recreational target-sport storefront and public arcade-themed interior art |
| 334 | 18 | Original fictional everyday service company branding with furnished public shop interiors |

## Integration handoff

- Register coherent locations and props through existing building and place systems (inspect `places.js`, `shopdepth.js`, `shopfolk.js`, `market.js`, `brands.js`, `parking.js`, `household.js`, `streetlife.js`, `graffiti.js`, `terrain.js`, `stage.js`, and `manager.js` in `projects/templates/open-world` before implementing). Apply one authored assembly OR its individual modules; never both. Preserve actual road/pedestrian geography, grade, building setbacks and parcel IDs. Malls need physical open entry and an actual interior rather than a decal on a wall; connect each shop to existing inventory, register and hours where appropriate. Ubuntu Square exterior and cutaway are alternative scene studies, not aligned shell halves: fit their anchors to the actual tile and runtime independently. Do not assume illustrated upper floors are playable. 
- Parking: reuse existing bay and vehicle systems, place open parking surfaces at the road/parcel grade, reserve clear driving and pedestrian paths, and spawn vehicles separately. Maintain ground/vehicle contact, avoid overlapping fences and parking over roads. Validate each route with both controller and mouse/keyboard.
- Housing: use diverse material and older/modern architecture without coupling income or house type to crime or danger. Generate coherent real-looking house, front/rear yard and roof shape; give modular props unique support surfaces. Validate doorway clearance and route interiors, terrain, one shared parcel boundary and visible entrances. Do not flatten hillside properties or place entire decorative cutaways over runtime houses.
- Street grime: vary by sidewalk/land use, use local density and seeded clusters with footprints tested against paths and traffic; avoid indiscriminate trash across lawns or affluent/maintained areas. All glass fragments and other litter are inert visual props. Never add harmful behavior for decorative items. Do not use a real advertisement or company logo.
- Headlines: use the original editable graphic variants (bold light text on black panel with red border) as signs/flyers through the existing decal and frontage system; ensure correct visible range and no flickering, reasonable variety, fictional news, no real personal accusations or active medical advertising. The Daily Maybe’s 12 fictitious headlines and six ads come with editable SVGs. Original parody identities should map to consistent shop sign, brand art, product display and functional public shop inventory using existing registries. Shop Talk (SPINISTER, TREAD AGAIN, TONERMORROW, FADE ENOUGH) gives the agent a practical laundromat, tyre reception, printshop, and barber library with matching signs and use-specific fixtures. Existing fictional brand IDs remain the source of truth; register new IDs once, rather than forking the economy.
- Rooflines: use the actual roof plane not flat Y; preserve regional style, silhouette, roof supports and slope. Avoid placing solar/water scenery on inaccessible non-architectural surfaces. Complete studies are not structural plans and not indications of real access; use the existing floors/doors system if a fictional rooftop is playable.
- Fictional target-sport art is a storefront/public interior and visual arcade atmosphere only, not a real shooting range plan, weapon model/operation or safety design. Any interaction belongs to the game agent’s existing fictional leisure systems. Treat all devices/scoring visuals as nonfunctional scenery; do not infer ballistic or real-world training features.
- Test static and baked art in runtime before claiming completion: street placement, occlusion/LOD, object collision, frames and save/reopen. All assets are original representative art, not exact private houses or real criminal/security infrastructure. Multipart archives extract together. Individual source and validation ledgers are within the archives. No gameplay or deployment changes.

[Model index](SA-WAVE43-STREET-LIFE-INDEX.csv) contains archive paths, model members and SHA256 fingerprints.
