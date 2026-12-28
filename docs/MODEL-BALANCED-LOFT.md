# Balanced, tolerance-bounded section lofts

For close-up molded housings, vehicle panels and other authored hard surfaces, `loft_sections` now accepts `tolerance=` (a positive distance in scene units). Existing sources with no tolerance, or `tolerance=0`, retain the original exact-corner sampler and triangle/index order. No existing assets are automatically remeshed.

```pipe
units("mm")
body = loft_sections([[0,rrect(180,95,13,segs=20)],[12,rrect(188,102,17,segs=20)],[42,rrect(183,98,15,segs=20)]],samples=64,steps=8,tolerance=0.1)
 | mat("fleet paint", "#527969",roughness=.32)
```

Use `units("m")` and `tolerance=0.0001` for an equivalent 0.1 mm error allowance. Choose zero for exact-fit connectors, mating surfaces or any case where even small contour movement is unacceptable.

## Why this improves curved pieces

The original sampler includes every authored corner ray from every station. Near-coincident directions can create tiny strips along the side or long, needle-like cap triangles, especially when all stations contain dense but slightly different rounded rectangles. Balanced mode initially spaces shared rays by the **mean normalized perimeter** of every station, not by angular distance. It adaptively restores any omitted authored contour point that would exceed tolerance, then removes redundant short intervals only if the combined boundary still meets tolerance. Limits protect the shared rays and final triangle budget; the builder fails rather than silently weakening the tolerance. Side quads use the shorter of the two diagonals rather than always choosing the same one.

The source outline between adjacent shared rays is a polygonal chain. Checking every original vertex against the corresponding chord bounds its entire distance to that chord because each edge is a segment; continuity of its projection onto the chord bounds the reverse distance. Independent tests sample *both* whole contours, including shifted concave star profiles. The bound applies to each **authored station's** outline in the local source coordinates; it does not prove the interpolated surface lies within that distance of an external reference or that downstream scaling, rounding, Boolean cuts, UV projection or export precision preserves that tolerance. Existing interpolation, authored profiles, and end cap convention remain separate controls.

Increasing `rrect(...,segs=...)` or circle/ellipse segments improves the authored contour itself; balanced sampling does not magically turn a coarse polygon into a true CAD spline. Use more intermediate steps for additional depth-axis detail. Extremely stretched or sharply cornered profiles can still require slender triangles; use `inspect --json` and matching-angle renders instead of demanding a universally zero sliver count. Recheck attached parts, cutouts and clearances whenever changing the sampler on an assembled asset.

## Measured native-model fixture

`tools/model-fixtures/balanced-loft.pipe` uses the actual KW-88 radio's five housing sections, each a rounded rectangle with 14 corner subdivisions. The fixture reproduces the work using the shared evaluator, with no imported meshes. A controlled comparison uses the exact same source and camera, changing only `tolerance` from 0 to 0.1 mm:

| Measure | Exact-corner default | Balanced .1 mm |
|---|---:|---:|
| Triangles | 18,200 | 6,200 |
| Sliver triangles (inspection quality < .01) | 766 | 0 |
| Minimum edge | .0115 mm | 1.853 mm |
| Worst triangle quality | .0000658 | .01052 |
| Closed volume | .015033691 m³ | .015033257 m³ |
| Watertight / nonmanifold / inverted | yes / 0 / no | yes / 0 / no |

Actual matched orthographic macros show that the formerly banded curved-corner specular highlight becomes markedly smoother on the balanced housing. Matching wire renders reveal the difference in sample spacing rather than a lighting substitution. That appearance improvement is a result of the geometry and existing renderer, not a new normal shader. A separate raw glTF test proves indexed nondegenerate float32 triangles, finite positions and unit normals for representative panels; no authored UV guarantee is made.

Run the fixture and inspect details:

```sh
node tools/n0.mjs model inspect tools/model-fixtures/balanced-loft.pipe --json
node tools/n0.mjs model view tools/model-fixtures/balanced-loft.pipe --view hero --target 202,258,22 --span 104 --size 1000x750 --aa 2 --ortho --out corner.png
node tools/n0.mjs model view tools/model-fixtures/balanced-loft.pipe --view hero --target 202,258,22 --span 104 --size 1000x750 --aa 1 --ortho --mode wire --out wire.png
node --test tools/model-balanced-loft-test.mjs tools/model-section-detail-test.mjs
```

Independent comparison of the existing Karoo Link minibus front sculpted cowl (isolated from the rest of the assembly) also shows that 0.5 mm tolerance lowers its triangles, 11,656 to 8,618, and slivers, 246 to 56; its smallest edge grows from 0.232 mm to 1.850 mm. The sampled closed volume difference is less than 0.01%. The roof crown's corresponding count is 4,096 to 3,584 triangles and 72 to 56 slivers. This is promising for future vehicle revisions, not approval to replace the current integrated minibus without renewed assembly validation.
