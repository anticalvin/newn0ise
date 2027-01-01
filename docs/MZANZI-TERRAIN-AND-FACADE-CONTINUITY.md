# MZANZI: facade lighting and ground continuity

## Verified causes, not a new map

- **Near and mid building lighting:** `pushWalls` supplied outward normals based on the signed XZ footprint but always emitted the same triangle winding. On positive rings, Three.js's double-sided material flipped the authored normals again, so the outer face received the wrong lighting direction. Index winding now agrees with the outward normal; positions, materials, triangle counts and roof heights are retained. There were 24,270 reversed ordinary wall triangles out of 54,758 tested across five actual mapped tiles before correction; zero afterward.
- **Transparent/overlapping building transitions:** detailed shells were dithered in while opaque skyline boxes still covered the tile. The skyline could disappear at 90% fade before details were opaque. Packed proxy ownership now changes in the same tick only once the detailed tile is complete and opaque. Roads and terrain keep their existing fade and collision behavior.
- **Floating skyline foundations:** packed 16-byte boxes used a fixed 16 m skirt even where the actual fine or coarse distant terrain sat much lower underneath a footprint. The existing GPU tint alpha now stores a conservatively calculated foundation depth in whole metres. No packed map bytes, roof placement or extra building triangles/draw passes change. The entire extended base is within the culling bounds. All 114,815 packed records in Cape Town (39,957), Johannesburg (32,817) and Durban (42,041) reached their tested fine/coarse terrain lower bound. Macro surface detail has derivative-filtered weathering instead of adding distant noise or geometry.
- **Mapped near/mid foundations:** the building shell was placed using the high-resolution heightfield although mid-LOD terrain is deliberately lowered. The foundation now uses a conservative lower bound across the ordinary terrain LODs, without moving floors, roofs, footprints or collision geometry. The fixture tests exclude explicitly elevated structures such as mapped roofs/carports and parts rather than fill intended openings.

## Native GPU verification

Run from repository root, with Chromium available:

```sh
CHROME=/path/to/chromium node tools/mz-wall-light-browser.mjs /tmp/mz-wall-light
```

Actual source fixture: `data/world/za/capetown/t_1_5.json`, industrial building **738374392**, Salt River Road. The old fixed-winding defect is reconstructed by reversing just the ordinary triangles of the verified positive-area ring. A real production `tileMaterial` double-sided PBR material and a fixed camera/point light are rendered in Chromium. The only geometry difference is the wall index winding. The four screenshots and JSON measurement file are emitted to the caller's output directory.

Measured center crop mean RGB intensity (0–255, same camera and exposure):

| Wall winding | Point light off | Point light on |
| --- | ---: | ---: |
| Reconstructed prior winding | 6.3995 | 6.3995 |
| Correct outward winding | 6.9780 | 152.2132 |

No WebGL errors in any render. This shows the precise loss of local lighting, not a new exposure preset, and verifies that actual point lights illuminate the corrected outward-facing wall. Separate matched packed skyline native renders retained 2,774 visible boxes and 38,836 triangles, day/night and floating-origin rebase, with no shader errors.

## Mapped terrain, walls and paths

`node --test tools/mz-building-continuity-test.mjs tools/mz-terrain-foundation-test.mjs tools/mz-street-ground-contact-test.mjs tools/terrain-road-test.mjs tools/mz-wall-clearance-test.mjs tools/lots-test.mjs`

Ordinary buildings tested with actual pressed near terrain and mid geometry; *floating* means a wall-bottom vertex more than 5 cm above either surface:

| Tile | Tested | Before | After |
| --- | ---: | ---: | ---: |
| Cape Town -2_4 | 762 | 281 | 0 |
| Cape Town 1_5 | 2,143 | 1,069 | 0 |
| Johannesburg -3_-6 | 766 | 479 | 0 |
| Durban 0_0 | 373 | 36 | 0 |

Named Strand Street records 425009065 (1.360 m) and 425029534 (0.089 m) had measurable gaps eliminated. Adderley Street addresses 131399672, 609231262, 609234092 and 610611441 already passed sampled foundation checks; retain that grounding. The precise brick building reported on Adderley Street was not identifiable from its description.

Actual central Cape tile -2_4 with its surface raster, road floor, pressed near terrain and kit bounds required 181 solid wall-footing extensions, including 88 facebrick walls (maximum 0.393 m). Only the lower geometry extends, not wall tops or gate alignment. Open fences are untouched. For 535 generated paths, adaptive conforming triangles and correct upward winding lower the area-weighted floating centroid area (>10 cm) from 117.86 to 18.13 m²; maximum overshoot falls from 0.337 to 0.196 m. Total XY coverage remains 6,658.75 m²; path-specific triangles increase from 38,516 to 44,838. Planar paths do not gain triangles. The remaining discrepancy occurs near sharp surface or curb transitions and is not represented as completely solved.

These tests exercise actual mapped regional fixtures and a native GPU material proof, not an end-to-end full-country gameplay session or a user-hardware performance certification. Preserve existing regional assets, map scaling, road support, and owner-created features when extending these fixes.
