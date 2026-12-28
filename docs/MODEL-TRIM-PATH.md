# Continuous variable-profile trim paths

`sweep()` is ideal for applying one section to an open curve. `stitch_line()` makes a series of separate raised stitches. The new `trim_path` builder covers a different modeling task: **one continuous piece of visual molding, piping, welt or decorative ribbon, with independently varying section width, height and roll, including a truly closed loop**. It leaves both existing tools unchanged.

```pipe
welt = ellipse(.006,.003,32) | trim_path(path([0,0,0],[.22,0,0],[.30,.05,.16],bend=.06),sections=[[0,1,1,0],[.5,1.22,.78,14],[1,.84,1.12,0]],step=.012,normal=[0,1,0]) | mat("sand welt","#bc9964",roughness=.65)
```

## Controls

* Feed an existing 2D profile (for example `ellipse`, `circle`, `rrect` or an uncrossed star-shaped `poly` whose origin can see every outline edge) and a `path()` or sampled list of `[x,y,z]` points. On a closed path a repeated final point is optional; the output never duplicates the starting ring.
* `sections=[[0,sx,sy,roll],…,[1,sx,sy,roll]]` uses normalized **path length**, not the index of the original vertices. Scales are positive and independent; roll is degrees. `[fraction,scale]` is uniform-scale shorthand; `[fraction,sx,sy]` keeps zero roll. Section scales may widen, flatten or taper the original profile, but the operation does not morph between unrelated profile outlines.
* `closed=true` wraps the last strip directly to the first. The endpoint scales must match and the authored roll difference must represent a whole number of turns, including zero. For the closing corners of a rounded loop supply a continuously sampled closed shape; an existing `path(bend=…)` only rounds its open interior points.
* `steps=8` sets the variable-scale interpolation sampling (1–64); `step=.012` optionally limits spacing along the path in model units. Authored endpoints and station distances are retained to numerical precision, and further subdivisions bound axial roll increments. `smooth=false` makes scale interpolation linear; default smooth scales use bounded smoothstep easing, while roll is always linear by distance.
* `normal=[0,1,0]` sets which projected world direction is initially the profile's second (“vertical”) axis. The resulting frame moves by parallel transport of the authored path's interpolated node tangents, so extra section samples do not abruptly reset orientation near a rounded knot. It does **not** lock the profile to a body normal at every point; author roll stations where needed. If omitted, a stable starting axis is selected.
* `clearance=0.002` supplies an optional additional visual buffer for nonlocal returns of the path. The module uses conservative bounds from the profile's radius, its arc separation and spatial proximity. Sharp turns, neighboring rings that overlap their tangent planes, outward-face folds, exact centerline crossings, and close returns are rejected. It is not an arbitrary triangle/cloth/contact solver; a rejected profile may be physically viable if narrower in the direction of approach. Reduce width, smooth the corner, or split the sweep rather than disable the checks.

The closed-loop frame correction is distributed by real path distance, so a nonplanar curve cannot dump its accumulated frame twist into a visible seam. End caps are real indexed fans for open paths; closed loops have no end caps or coincident terminal strips. This is direct authorable geometry with bounded 2D section points (3–256), input curve points (2–1,024), stations (2–64), samples (up to 2,048 rings), and the shared triangle/time budget. Source positions and triangle areas are checked for finite float32 precision. It is a modeling tool, not a statement about real material strength or manufacturing.

## Actual native fixtures and results

* `variable-trim-seat.pipe`: rounded upholstered seat with a continuous varying ochre welt. The path follows the manually authored curved and subtly rising perimeter. The trim is **one welded genus-1 component, 5,312 source vertices and 10,624 triangles**, separate from the seat's 7,500 triangles. Lint reports zero unexpected findings and one intentional seat/trim attachment. This demonstrates reusable padding trim, not an automatic conforming solver.
* `nonplanar-trim-ornament.pipe`: deliberately asymmetric nonplanar decorative bronze band with a full 360° roll and changing section size, **8,384 triangles**, one welded genus-1 component. Some close-looking camera projections are genuine depth-separated surfaces; independent band crossing checks find no strict intersections between separated strips in either fixture.
* Independent reconstruction of actual section axes on a separate 96-ring asymmetric nonplanar loop measures a **−52.391°** accumulated closure correction. The per-distance incremental twist agrees around the complete loop, including the final seam, to a measured spread below `1e-9` radians per scene unit. A separate one-turn input preserves an additional 360° roll. Open-station dimension and angle tests measure the actual exported-source rings rather than just the input parameters.
* Actual macro/wire renders show the continuous curve around a cushion corner. Native GLB tests independently decode indexed float32 positions, finite unit vertex normals, material texture images and finite projected texture coordinates. The tool uses the existing material projector; that is **not** a new path-unwrapped UV algorithm and does not guarantee path-aligned fabric grain without seams. Use `surface_normals` if the chosen profile needs different edge shading.

```sh
node tools/n0.mjs model view tools/model-fixtures/variable-trim-seat.pipe --view hero --size 1300x1000 --aa 2 --out seat.png
node tools/n0.mjs model view tools/model-fixtures/variable-trim-seat.pipe --view hero --az 35 --el 12 --target .33,.004,.20 --span .065 --ortho --size 1000x800 --aa 2 --out seat-macro.png
node tools/n0.mjs model view tools/model-fixtures/variable-trim-seat.pipe --only welt --view hero --az 35 --el 18 --target .33,.004,.20 --span .065 --ortho --size 1000x800 --aa 1 --mode wire --out welt-wire.png
node tools/n0.mjs model view tools/model-fixtures/nonplanar-trim-ornament.pipe --view hero --size 1300x1000 --aa 2 --out ornament.png
node --test tools/model-trim-path-test.mjs
```

A default legacy sweep is still available and prior default exports were compared byte-for-byte. The new geometry is opt-in, and does not silently alter existing seats, vehicles, stitches, or other assets.
