# Precision raised lettering and numerals

A normal building plaque, gauge face or product name must still look designed when an agent inspects it in a 4K macro. Legacy `text3d` generates editable native raised strokes from its own built-in alphabet. Its fixed quadratic sampling, relatively coarse signed-distance grid and outline thinning create occasional scallops along the edges at large magnification.

The new optional `quality` setting preserves the exact original default and built-in letter identity:

```pipe
body = rbox(.38,.29,.025,.013,segs=12) | mat("dark enamel","#2d4245")
label = text3d("BAY 28",.055,.0015,weight=.13,style="block",quality=4) | face_art(body,lift=.0002,detail=.003) | mat("ivory enamel","#e1d6b9")
```

* `quality=1` (default): original exact native mesh and GLB output, with no migration of previous sources.
* `quality=2`: finer outlines for ordinary closeups; a useful starting point if geometry budget is important.
* `quality=3` or `4`: denser true outlines for hero/macro typography. Both round and block stroke styles retain their authored path and stroke family. Use the high setting on selected visible parts rather than every distant sign.

The opt-in path adaptively flattens the existing quadratic stroke centerlines, samples their thick signed-distance outline on a finer narrow-band grid, and bisects actual field crossings to subcell precision. A center-field check resolves ambiguous cells and closed-loop simplification uses a tighter point-to-segment error. Block lettering also uses the true distance to each segment in the square-nib (L-infinity) metric instead of measuring at the Euclidean nearest point. That deliberately corrects slight edge-shape differences on diagonal and curved block strokes, rather than retaining the old sawtooth approximation. It retains the actual holes/counters and real extruded side walls; no raster text, copied external font or invisible background plate is substituted. Caches, per-glyph contour resolution, stroke count and total triangles are bounded. Larger amounts of hero text may hit the existing evaluation time budget; lower quality or split long labels rather than silently generating a degraded mesh.

The shape still follows the original authored built-in stroke font, not an external font license or a mathematically exact commercial typeface. Finer quality does not redesign letter proportions, fix negative tracking overlaps or guarantee arbitrarily tiny features survive all export/Boolean tolerances. Use `svg_panel` for custom authored closed vector glyph art. `face_art` works with raised precision lettering; full through-cuts were also tested. Dense shallow engraved Boolean cuts may still hit the existing CSG precision limits (use quality 1–2 for cutters and keep quality 3–4 for the raised/readable version). Recheck the assembled model when opting in; old placements and existing assets are unchanged.

## Measured actual polygon boundary improvement

The independent precision test samples the emitted front cap's polygon boundary, not the authoring distance grid, and compares it to the original centered capsule `I` and symmetric quadratic `0` centerlines expanded by their .48-unit stroke radius, at size 6 and weight .16:

| Original glyph | Legacy maximum error | Quality 4 maximum error | Legacy mean | Quality 4 mean |
|---|---:|---:|---:|---:|
| Straight capsule `I` | .017743 | .001196 | .004476 | .000273 |
| Quadratic `0` | .021090 | .001504 | .008175 | .000466 |

The zero's measured worst error falls 92.9%; the capsule's 93.3%. Both improve monotonically across the tested qualities 1–4. Here the numbers are authored local units, not screen pixels or a guarantee for every possible glyph/weight. At quality 4 the zero has 1,076 triangles, versus 324 at legacy. The higher triangle count is intentional geometry detail; regular distant text should remain quality 1–2. The test suite independently validates the square-nib oblique segment against interval feasibility rather than trusting the contour evaluator itself.

All 90 built-in glyphs were individually verified closed at quality 4 in both regular round (.16) and fine round (.06) styles, at quality 4 in block (.13), and quality 3 in heavy block (.26). Direct BVH probes confirm the genuine zero/O/eight counters; raw GLB decoding checks the actual indexed float32 triangles and unit normals for small, multiline text. Existing GLB bytes were compared before and after using the actual default code path.

The actual native fixture `tools/model-fixtures/precision-lettering.pipe` is an original neutral **BAY 28 / OPEN** decorative plaque. It exercises the same block style and weight .13 used by the existing scooter dashboard; with quality switched off it reproduces the rougher edges, and with quality 4 the profile reads cleanly at a matched 4K orthographic macro. The separate round style numeral comparison demonstrates the complementary stroke family. These are actual model renders, not post-processed type images.

```sh
node tools/n0.mjs model fn text3d
node tools/n0.mjs model view tools/model-fixtures/precision-lettering.pipe --view front --ortho --size 1300x1000 --aa 2 --target 0,0,.012 --span .31 --out plaque.png
node tools/n0.mjs model view tools/model-fixtures/precision-lettering.pipe --view front --ortho --size 3840x2160 --aa 1 --tiled --target 0,.002,.013 --span .15 --out macro.png
node --test tools/model-precision-lettering-test.mjs
```
