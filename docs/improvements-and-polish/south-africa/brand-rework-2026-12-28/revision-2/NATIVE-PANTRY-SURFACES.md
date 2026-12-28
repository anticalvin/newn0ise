# Native pantry surfaces — source-matched implementation (post #673)
Baseline: current root-owned `brand-world-release` (28-cell atlas, corrected packed packet orientation). Apply `native-pantry-surfaces.patch` from repository root; patch is display-only and includes `tools/native-package-surfaces-test.mjs`. No source changes outside isolated candidate, no Git push or CLI execution.

## Actual runtime coverage
| Existing surface | Implemented | Preserved |
|---|---|---|
| Procedural walk-in spaza rear shelf, 5 × 26 slots with deterministic gaps | Every existing eligible cylinder side and front box face, including raised legacy generic strips mapped to identical continuous product UV; 27 original label identities across six existing variants | Exact existing h1 slot condition, dimensions, seed, shelf geometry and decorative strip geometry, color/lighting fallback; no stock, pricing, SKU or game save changes |
| Existing side shelf, 2 × 9 small decorative boxes | Visible inward -X face uses matching box-label pool | Unchanged placements/geometry |
| Three existing counter bread-display blocks | Bread & Better top label, fills 28th label family | Existing counter bread dressing only; edible held/bite bread unchanged |
| StreetLife generated café/seating table, two complete cold drinks | Fizzy Taxi bottle art on 28 existing side triangles, original bottle necks/caps/table/cup/little tray untouched | Existing instanced table, tone, placement, furniture/collision |
| Prior #673 grocery-window rooms and foreground | Unchanged | Shared exact same atlas texture/uniform |
| Prior #673 packed upright cold-drink can / discarded chip packet | Unchanged | No modifications to pack geometry/material |
| Held Water, Maas, Filter coffee, Biltong, edible bread | Not modified | No assumption package shape equals existing consumable mesh |
| Counter jars of sweets, hanging unidentified packets, collectible stone ginger beer vessel, unlabeled other scenery | Not modified | Unclear material identity/shape retained; no arbitrary branding or geometry rewrite |
| 28 authored pack GLBs | Remain library-only | No per-product asset instantiation, price/inventory or LOD changes |
| Other game locations and indoor shelves outside known exact spaza/StreetLife shapes | Not claimed | Separate surface audit needed |

All six spaza variants have identical pre/post SHA-256 of exact actual runtime merged position, normal and color arrays. All four StreetLife shared furniture geometries also match exactly. Six spaza variants total 125,352 existing vertices: 10,940 actual existing tagged triangles, not added geometry. The packed normalized signed Int16 UV attribute is 4 bytes/vertex (501,408 bytes across six cached spaza variants), plus 3,792 bytes for the 948-vertex cached table. All instances share these caches; no extra meshes, draw calls, texture downloads, or glTF loading. One extra material/shader for spaza and one for table only, both using the existing `foregroundAtlas()` texture/uniform and existing mountain-lighting wrapper. Shader changes diffuse albedo only on valid UV triangles once the atlas loads; old vertex-color path remains if loading fails/unavailable. All other faces remain untagged (-1 sentinel). Atlas sample coordinates use exact cell rectangles and half-pixel inset. Cylinders select a seam behind products aligned with a real legacy circumferential vertex, and keep caps untagged.

## Verification
`node --test tools/native-package-surfaces-test.mjs`: 7/7 passed in isolated candidate. Includes:
- actual pre-change geometry hashes for all 6 shop variants and 4 furniture types
- actual native mesh triangle UV atlas-cell containment and coverage of all 28 cells
- six exact top-facing counter bread triangles per spaza, excludes till/jars/floor/walls
- deterministic existing slot selection and exact atlas rectangles
- verifies table 28 labeled side triangles, other furniture has no UV attribute
- actual THREE standard shader injection with shared uniforms, mountain shadow and ready guard
- actual Stalls.meshFor geometry/material identity and unaffected jeweller path with canvas fixture.

No GPU raster proof claimed. Parent should extend known #673 real browser probe to compile a spaza material with `spaza(v)`, a table instanced material with `shapes().table`, check branded readback when atlas-ready vs original fallback, inspect front and back of a round package, inspect shelf-facing rectangle and top bread; confirm no GL errors and no altered non-product surfaces. Browser screenshot validation recommended before live announcement. Source hash fixtures are intentional geometry regression gates; if another genuine unrelated geometry change lands, remeasure instead of silently altering expected hashes.
