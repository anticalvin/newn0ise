# Near architectural relief for streamed MZANZI

## What already existed
The mapped building generator already derives OSM-backed footprints, sourced/inferred heights, roof forms, per-region palette, cornices/parapets, verandas, balconies, solar, water tanks and rooftop equipment. Most windows were still shader-only with sophisticated simulated reveals; mechanical plant often had the shape of a plain box. The task is not to replace building id/mass/region or pretend to have measured every real facade. The strongest scoped leap is dimensional edges and equipment surface articulation on those existing buildings.

## What changes
- Independent near geometry builder aligns actual stepped frame, jamb/head, recessed-glass-relative-to-frame opening and sill nose to the native wall bay/floor coordinates. Uses actual facade style and existing wall colors; raised window trim doesn't cover the original glass layout. Continuous-glazing towers get thin bars/mullions and raised spandrel edges. No new authored door or collision geometry; ground-level shop/door apertures excluded. Existing wall/roof geometry and original surfaces stay exactly unchanged.
- For residential stochastic width/opening choices and balcony-style window presence, CPU and near/far shader now share one small exactly representable integer aperture hash. Opening pattern remains seeded and statistically similar; original window tint/room/lighting random source remains unchanged. Some inferred window arrangements change (not measured source opening positions).
- Existing flat-roof mechanical bodies receive real cap edging/access panel and handle, raised vent/louver blades, 12-segment fan ring and grille bars where dimensions permit. Details share existing unit reservation; no new building mass or substantial silhouette change. Heritage/church styles and mapped parts/landmarks kept on existing pipeline; specialized shop shell stays separate to protect authored interaction. Pitched solar/roof gear, existing parapets and balcony/veranda models remain unchanged.
- Independent geometry max 20,000 triangles per building chunk (roughly 4 extra draws per typical 837-building tile). Only visible at existing near LOD; no additional mid/far triangles. Same tile material and clipping uniforms; disposal joins existing tile meshes. No additional texture files or global shader/post stack change. Material shading remains on the actual existing structures, not a poster.

## Verification
Eight tests passed: opening alignment and no ground door frame; base mesh positions/normals/colors/facade/style/indices exactly unchanged, source building records, shop positions and mid/far LOD unchanged for three regional synthetic fixtures; actual packed Long Street deterministic detail cap; all existing roof-gear bounds/determinism/reservation tests. Actual region pack checks retrieved exact t_0_0 from Johannesburg & Durban, base mesh SHA equality verified.

| Actual packed data | original base tris | detail tris | window frames | bands | roof plant |
| --- | ---:| ---:| ---:| ---:| ---:|
| Cape Town Long Street first 220, 12k diagnostic budget | 90,998 | 11,994 | 243 | 11 | 20 |
| Johannesburg t_0_0, 106 buildings | 49,436 | 19,984 | 394 | 11 | 36 |
| Durban t_0_0 first 220 of 384 | 75,432 | 20,000 | 408 | 19 | 35 |
| Cape Town visual 59 actual buildings, actual runtime 20k cap | 34,811 | 19,980 | 412 | 44 | 40 |

Native WebGL authentic `t_-2_4` Long Street witness, tracked Cape Town surface-color/relief/city atlases, real `HeightField`, `SurfaceMap`, road geometry, facade and rooftop geometry, camera held. `previews/facade-before.jpg` / `facade-after.jpg` compare only new near mesh off/on on same stabilized candidate base; `roof-before.jpg` / `roof-after.jpg` show wide actual aerial view (subtle at distance). Captures inspected: near geometry frame aligns around original glazed bay, real projecting ledge and shadow, no shop geometry replacement. The intentionally discarded initial screenshot used the far shader (uDetail=0), which showed false mismatch; final witness explicitly uses runtime near uDetail=1. Full MZANZI gameplay, renderer post pipeline and physical hardware not verified by this witness.

## Integration
Add `projects/templates/open-world/architecture-detail.js`, `tools/architecture-detail-test.mjs`; apply `architecture-wiring.patch` against night-lighting source baseline. If manager overlaps current root patches, merge localized changes only. Diagnostic files `long-street-tile.json`, `johannesburg-tile.json`, `durban-tile.json` and material atlases are original tracked world inputs fetched for local tests, not new asset output. Browser harness uses actual source and original packed inputs. No pushes/bundles/production writes from this lane.
