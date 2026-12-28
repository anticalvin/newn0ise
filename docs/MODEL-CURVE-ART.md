# Curved decorative graphics: native geometry and headless inspection

The existing `svg_panel`, `text3d` and `face_art` tools make actual filled
artwork, but a single cardinal face projection cannot support a band that
wraps around the side of a cylinder, nor a sign following a nonplanar trim.
The new shared evaluator operation `curve_art` maps that same closed XY relief
along an authored 3D route. It adds no image asset, external texture or browser
state and works in both native Model scripts and the headless CLI.

```pipe
# Original decorative signage on a curved mounting route.
label = text3d("CAFE", .04, .001, quality=3) | curve_art(path([-.20,0,0],[0,0,.10],[.20,0,0],bend=.10), normal=[0,0,1], lift=-.00002, detail=.002) | mat("warm lettering","#eee2c9",roughness=.42)
```

`curve_art(curve, along=none, offset=0, lift=0, normal=none, detail=0,
sampling="auto")`:

- Input is a closed, outward, finite XY solid with positive thickness along Z.
  Use `text3d`, filled `svg_solid`, or nonintersecting colored layers from
  `svg_panel`. X follows **arc length** (not point index), Y is lateral in the
  transported frame, and the back of the art starts at the route plus lift.
- The artwork's X/Y bounds are centered for placement; `along` is the art
  centre distance from the **start** of the route, default route midpoint.
  `offset` shifts laterally; `lift` seats the back (a small negative value can
  intentionally seat relief into a known surface). Source depth is retained;
  `normal` specifies initial positive Z / outward orientation and is projected
  perpendicular to the first tangent. It defaults to [0,0,1]. Reverse the route
  deliberately if its reading direction is wrong.
- A sampled open route can be `path()` or a list of 2–1,024 finite XYZ
  positions, including nonplanar paths. Use smooth, densely sampled mounting
  contours; frame interpolation is between stations, not a magic surface
  constraint. Leave a gap for wraparound graphics; split closed-loop artwork
  into separate pieces. A straight route uses the original triangle topology.
- `detail` is the largest approximate longitudinal triangle span (default art
  width/48, not finer than width/512). It does not change the source glyph
  outline or add arbitrary microtexture. `sampling="adaptive"` conformingly
  splits long X edges by shared midpoint IDs, excellent for fine text contours.
  `sampling="slices"` conformingly clips triangles by X slabs with shared
  vertex IDs, efficient for broad sparse bands. `auto` chooses slices for
  sparse wide art, adaptive otherwise, and may retry the other sampler once
  if the first discretization fails its fold/curvature/budget checks. Any
  exported candidate still has to pass all the same checks.
- The tool retains material indices, separate glyph components, actual
  counters/holes and closed indexed topology. Ordinary `mat`, transforms,
  normal policy and GLB export still work. This is **not UV unwrapping**,
  a decal mapper, an engraving cutter, a generic body-projection solver, or a
  manufacturing/structural tool. Author the support route and inspect seating;
  a route unrelated to a support does not become magically attached to it.

## Implementation and quality gates

The new operation reuses the actual parallel-transport frames and conservative
clearance checks from `trim_path` by deriving a rectangular art envelope. The
art geometry itself is not swept as an outline or replaced by a textured plane.
Its own source triangles map into the interpolated frame strip. Rectangular
envelope corner Jacobian probes reject pinching/folds, source and transformed
triangle orientation is compared, edge midpoints and triangle interiors are
sampled for excess chord error, and the actual local float32 triangle areas and
closed topology are checked. Very thin contours, tight turns, strongly
returning paths, and near precision/budget limits may be refused even if an
artist could construct a valid arrangement using smaller individual pieces.

A bounded normalized triangle BVH/SAT review checks the wrapped float32 mesh
for intersecting interiors, including coplanar overlapping areas. Pairs sharing
ordinary edges and vertices are allowed; triangles are contracted slightly
around their centroids to avoid treating shared contacts as intersections.
This is a practical tolerance-based geometry test, not a proof of arbitrary
continuous self-collision, physical strength or tangential/infinitesimal
contact. Triangle count is capped at the evaluator budget and 65,000 per
operation, path points at 1,024, detail at 512 width steps and intersection
review at 2.5M candidate pairs per attempt. If sampling needs too much work,
split the artwork.

## Actual benchmark and acceptance

`tools/model-fixtures/curved-enamel-canister.pipe` authors the original BAY &
BASIN coffee canister in millimetres, with a 256-sided body, rolled brass
rims, raised detailed native typography, and independently colored filled SVG
geometry wrapping beyond both front-hemisphere boundaries. This is static
decorative game art. Evaluate, inspect and view the **same** native source:

```sh
node tools/n0.mjs model fn curve_art
node tools/n0.mjs model inspect tools/model-fixtures/curved-enamel-canister.pipe --json
node tools/n0.mjs model view tools/model-fixtures/curved-enamel-canister.pipe --az 12 --el 9 --ortho --span 238 --target 0,0,0 --size 1100x880 --aa 2 --out canister.png
node tools/n0.mjs model view tools/model-fixtures/curved-enamel-canister.pipe --az 38 --el 3 --ortho --span 62 --target 40,-10,65 --size 1200x860 --aa 2 --out close.png
node tools/n0.mjs model view tools/model-fixtures/curved-enamel-canister.pipe --view high --only badge --mode wire --out badge-wire.png
node tools/n0.mjs model build tools/model-fixtures/curved-enamel-canister.pipe --textures 128 --out canister.glb
node --test tools/model-curve-art-test.mjs
```

- Ten closed outward parts, 75,352 triangles overall; 13,764 brand, 15,060
  secondary text, 3,832 multi-material wrap band (one open SVG counter) and
  11,984 edition numeral triangles. In comparison, clipping all text with
  slabs as well emitted 75,512 total triangles, 40 extremely tiny
  lint-classified triangles, and a 5.8nm shortest brand edge. The
  adaptive-glyph version has no zero/duplicate-area lint reports and a
  shortest brand edge of 18.9µm. Some skinny triangles inherent to fine
  outlined fonts remain; this is not a universal retessellator.
- 16,121 actual outward artwork triangle centres independently ray-probed
  against the **existing physical cylinder mesh**, not the path; measured
  relief 0.612–0.925 mm. Four expected sub-millimetre THIN_WALL warnings
  are retained rather than suppressed; these are intentional visual relief
  features, not printability claims.
- The separate wide SVG counter test verifies genus, a ray through the
  central cut-out, two real back-of-front-hemisphere edge hits, and a clear
  ray beyond the graphic. The old cardinal `face_art` rejects the too-wide
  graphic rather than quietly projecting it; the new wrap has actual valid
  solid geometry. The nonplanar route test proves successful off-centre
  placement and deterministic export.
- Actual exported GLB positions/normalized normals and metre-space float32
  indexed triangle areas are checked. Straight paths preserve exact
  original positions under the affine transform, indices and materials.
  Rejection tests include overlapped/coplanar source art, crossing path
  returns, excessive detail and precision/budget errors.
- Legacy decorative status panel and nonplanar trim GLBs remain byte-for-byte
  identical with their existing 128px options; older code paths are not
  changed. Textures continue using the existing projection system.

Review the silhouette, front/profile view and close-up of the physical
raised edges before placement. This tool solves an authored curved baseline;
the next distinct challenge is surface-local UV charts and UV-preserving
topology changes across arbitrary models.
