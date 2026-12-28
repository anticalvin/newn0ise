# Raised decorative seam and thread relief

`stitch_line()` adds actual rounded thread dashes to an authored 3D curve. Use this for leather seat tops, decorative upholstery, canvas bags, cushions or clothing art. It is built in the shared model evaluator, so native editor/model recipes and the headless CLI use the same implementation. It is opt-in; existing `sweep()`, `along()`, sculpt strokes and soft props are unchanged.

## Quick start

```pipe
thread = stitch_line(path([-.18,.14,-.09],[0,.14,-.055],[.18,.14,-.09],bend=.03),.014,.008,.00105,rise=.0011,lift=.0017,rows=2,row_gap=.009) | mat("cream thread","#e1c7a0",roughness=.75,sheen=.35)
```

- `curve`: native `path()` or an explicit list of 3D coordinates. Supply a smooth/rounded curve rather than a path that reverses or takes a sharp turn within a single stitch. An explicit sampled closed boundary is particularly useful for panels; pass `closed=true` to wrap it. A duplicate closing coordinate is accepted if its normal also agrees with the starting normal.
- `pitch`, `length`, `radius`: centre-to-centre distance along the base curve, length of the central part of the stitch, and thread radius. Rounded caps extend the strand by up to a radius at each end. Size the dash shorter than the pitch to leave actual gaps.
- `rise` controls the arched centre height, `lift` sets the baseline offset along the projected surface normal. Both are scene lengths. Defaults are 1.5 and 1 radius respectively. Use `rise=0` for nearly straight relief.
- `normal` defaults to `[0,1,0]`; specify a common outward normal for a plane, or provide `normals` with one outward direction per actual sampled point. Normals must not be tangent to the path. The projected tangent/normal frame controls the lift and the lateral row placement. A closed circle can use outward radial normals for stitching around a curved face.
- `rows` (1–4), `row_gap` (default 5 radii), and `lateral` allow double or parallel seams. Spacing is measured on the base centreline, not the individually offset rows, so especially tight turns should be split or use wider bend radii. Assign thread colour/material separately with `mat()` to avoid baking it into the leather or textile surface.
- `arc_steps` (4–32, default 8), `radial` (6–24, default 10), `cap_steps` (2–6, default 3) control geometry density. Curve knots in a dash are considered alongside these regular arc samples. Input is limited to 2,048 points, 80 sampled centres per strand, 1,800 total strands and the evaluator triangle budget (default 400,000). Invalid gaps, opposing normals, collapsing corners, excessive density or invalid local geometry are explicit errors rather than silent corruption.

Every strand has indexed triangle rings and rounded closed caps; no line rendering, painted decals, or shader-only illusion. Open seams are centred inside endpoints at the requested pitch. Closed seams use equal spacing around the whole curve, with no duplicate end. Each strand is checked for collapsed triangles and positive signed volume during construction.

**Limits:** this is decorative, separate relief geometry, not a real stitch construction procedure, cloth solver, or garment-to-body conformation algorithm. It does not automatically query a garment, follow subsequent deformation, guarantee clearance on arbitrary external bodies, or guarantee that wildly curved neighboring rows do not collide. Author the path and outward normals on the target surface; inspect geometry clearance and angles for each final asset. Use lower geometry settings for far-view assets or baked material normal maps when true relief is not justified. No realtime performance claim.

## Tested leather-seat fixture

`tools/model-fixtures/stitch-seat.pipe` is an original padded upholstery study. It combines a rounded leather pad, two deterministic pressed sculpt channels, 2 parallel thread rows on the outer contour and 2 rows on each curved inner channel. Thread paths are actual coordinates and rounded native paths. `mat()` gives the thread its distinct light colour and the pad its leather texture.

```sh
node tools/n0.mjs model build tools/model-fixtures/stitch-seat.pipe --out seat.glb --out seat.stl --textures 128
node tools/n0.mjs model view tools/model-fixtures/stitch-seat.pipe --view hero,top --size 1400x1000 --out seat.png
node tools/n0.mjs model view tools/model-fixtures/stitch-seat.pipe --focus front_thread --az 25 --el 48 --zoom 1.5 --size 1400x900 --out seat-detail.png
node --test tools/model-stitch-line-test.mjs
```

The fixture has 43,312 body triangles and 99,280 thread triangles (378 individual closed strands), 142,592 total. It has no boundary/nonmanifold edges in any of the four meshes; fixture-specific BVH thread/body crossing checks pass, and the actual GLB and binary STL preserve the geometry. The separate hero, top and close-up CPU renders show the two-row spacing and material contrast. This is a geometry quality fixture, not an assertion that any automatically generated garment fits all avatars.
