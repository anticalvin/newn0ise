# MZANZI — Regional street life / Wave 51

Six original n0ise CLI art families, 102 distinct editable PIPE/GLB pairs, 12 assembled design studies, 2,751,178 independently decoded triangle references, no nonfinite positions or zero-area triangles. Each native model was re-exported byte-identically by the author; authors report 118,458 total sampled static support/route/floor/bounds checks (different probe definitions by pack, not a runtime navigation test). Per-pack validation, actual renders, public local reference/rights ledgers and source files are included. See the exact model index CSV alongside this document. All are art candidates, not integrated gameplay.

| Pack | Models | Usage |
|---|---:|---|
| 379 Signal Steps, Cape | 17 | Footway slopes, stepped stoep, mosaic landing, graded retaining face, tree pocket, open frontage/passage |
| 380 Fold Court, Johannesburg | 16 | Layered mid-rise elevations, staggered window bay, vent screen, balustrades, clerestory, cafe blade and serving ledge |
| 381 Umoya Court, Durban | 16 | Fan-fold and sail shade, original mosaic/ceramic sculptures, woven seating and terraces |
| 382 Winterberg Garden Exchange, Eastern Cape | 18 | Heritage stonework, sash window, scroll rail, veranda pavilion, garden display and court |
| 383 Koker Vista, Northern Cape | 17 | Dryland rock/vegetation placement, shaded lookout, crossing deck, quiet gravel verge |
| 384 Sunday Table, Soweto | 18 | Celebration canopy, family table and chairs, paper-flower/photo arch, refreshments, creative play/work props and open yards |

All designs are fictional representative modules, not replicas of private sites or copied branding. Public source links are inside the pack README/reference files; no third-party photographs included. Models use metres/Y-up. Extract all parts of 380 (2), 382 (2) and 384 (3) into the same directory. Parts keep native model and GLB together; reference/validation README in part01 applies to the complete pack.

## Runtime placement contracts for the implementation agent

- **Cape graded paths:** use orientation and actual terrain support at both sides and ends, not a fixed world height. Route across yaw and slope variants, respect a 1.8m clear walk band wherever authored, connect ends without steps projecting into the road or collision above visible paving. Open façade must be a portal only if the building system provides a valid entrance/interior; otherwise use decorative windows, not fake interactable doors. Do not use study base slabs to flatten existing terrain.
- **Jozi façade:** attachment planes, window sills, layered brick joints, rooftop edge and balcony depth belong to compatible building envelopes. Test façade face normals, world-space window/door clearance, parapet and overhang seam, existing real road/lot setback. The assembled façades are partial exterior studies; never replace full building volumes or imply playable rooms.
- **Durban outdoor art:** use plaza and coastal public-realm classifiers, not all sidewalks. Preserve traffic and pedestrian lanes, optional placements, unobstructed accessible routes and clearance beneath canopy; simple collision hulls for solid sculptures/furniture, visual foliage/trim without per-triangle collision.
- **Eastern Cape:** gardens and public verandas are original small-town candidates, with seating/public courtyard routes. Match the actual parcel, existing street access and terrain foundation; avoid blindly attaching prefabs along all heritage streets.
- **Northern Cape:** fit optional props to actual dryland surfaces, use a bounded terrain-following footprint and correct deck approaches, no generic blanket vegetation or duplicate ground slabs. Simplify foliage and rocks for distant LODs; no implied harvesting interaction.
- **Soweto:** distinct ordinary family/social event spaces, variable invitation/staging and reusable neutral furnishings. Keep entrances and emergency exits unobstructed, ensure table and seating anchors match the collision world, do not infer occupancy/crime/litter from neighborhood identity. Art only; future optional legal events need a separately implemented interaction flow.

Exported detailed assemblies include intentional decorative intersections, material seams, thin sheet elements and small gaps (documented in per-pack validation). Not manufacturing-ready or a substitute for real collision/nav tests. Prefer modular pieces close to player-view, sensible LOD/batching for distant detailed repetition, simple collider proxies and stable asset IDs over whole hero-scene stamping. Preserve the current live co-op, Character Builder, wardrobe, gameplay, audio, and release bundles: this PR changes no runtime files.
