# Region-preserving surface polish

High-detail modeling needs a way to remove small lumps, noisy triangulation
and uneven sculpt marks **without moving the rest of the model**. The
existing `relax()` is useful global Taubin smoothing, but can move every
vertex including mount points, hard edges, color seams, the back of a thin
panel and independent mesh components. `sculpt_stroke()` deliberately adds
detail via an ordinary 3D-distance brush. Neither is a connected, pinned
local fairing operation.

The opt-in native `polish_region()` operation uses the same pure mesh
evaluator in Model scripts and the headless CLI. It changes actual vertex
positions, not a shading or texture setting.

```pipe
# A static curved enamel surface; choose real XYZ surface points.
base = box(.42,.25,.018) | refine(.009,even=false)
raised = base | sculpt_stroke([[0,0,.009]], .06,.006,facing=[0,0,1])
panel = raised | polish_region([[0,0,.015]], .08, rounds=18, max_move=.003, direction=[0,0,1]) | mat("enamel","#3c7176",metallic=.55,roughness=.28)
```

`polish_region(points, radius, rounds=12, strength=.8, max_move=none,
crease=45, material_seams=true, direction=none, preserve=true)`:

- Place one to 64 actual XYZ brush anchors on the mesh. Each projects to the
  nearest eligible finite triangle using the existing BVH; it must be within
  a quarter of the brush radius (also bounded by model size). Multiple
  explicit anchors can select multiple neighborhoods. This is a *surface*
  selection, not projection through all world-space geometry.
- A Dijkstra distance from the projected anchors traverses the original
  shared mesh-edge graph. `radius` is approximate **graph-geodesic length**
  (not exact continuous geodesic distance), with a soft falloff. A nearby
  face on the folded-back side or a separate overlapping component is not
  selected just because it is within the brush's spherical radius.
- Vertices on open boundaries, non-single face fans, hard edges sharper
  than `crease` degrees and (by default) material boundaries stay fixed
  exactly. No path propagates through those pinned vertices. Set
  `material_seams=false` only when the color distinction is not a geometric
  feature. Increase `crease` deliberately if unwanted noise has very
  steep facets; actual fold/rim geometry still needs protection.
- Positive, normalized cotangent neighborhood weights (with a bounded
  fallback) guide local fairing. Each vertex moves along its original
  normal, not across neighboring tangent coordinates. `direction=[0,0,1]`
  chooses a shared explicit motion axis and restricts the seed and eligible
  neighboring vertices by their facing direction. This is particularly
  useful for painted panels and curved sheets: side and back vertices
  remain untouched.
- `preserve=true` adds a compensating Taubin-like pass after each smoothing
  step, reducing unwanted broad-curvature shrinkage; `preserve=false`
  gives stronger direct diffusion when actively removing a small bump.
  The controls are art direction, not a guaranteed reconstruction of an
  arbitrary intended shape. `max_move` bounds every affected vertex's
  displacement from the original (default 12% of radius, at most half).
- The original indices, materials, protected vertices and vertices outside
  the mask stay bit-exact. No new triangles, UV charts, or topology changes.
  Refine an undersampled region first; the tool refuses if no movable
  vertex is reached. Older `relax`, `sculpt_stroke`, `refine` and other
  operations are unchanged.

## Safety / quality checks

The tool refuses nonmanifold or inconsistent edge winding, collapsed input
triangles, invalid precision, empty or unreachable brush selections,
excessive radius-relative travel, and a result that turns or collapses a
triangle in local float32 coordinates. A bounded set of rays probes every
moved vertex, affected triangle centre and each affected edge midpoint's
motion against the original surface; these checks include stationary,
separate components. This catches many opposing-surface defects even
between original vertices. It is a **conservative, sampled** collision
guard, not arbitrary continuous triangle-triangle collision, automatic
thickness preservation, simulation of actual material strength, or CAD
surface reconstruction. If a ray or fold check rejects an aggressive brush,
use a smaller cap, lower strength, fewer rounds, or a smaller brush.
Previously overlapping geometry still requires its own repair and visual
inspection. The operation keeps deliberate game-art geometry editable; no
physical surface repair is implied.

Work is bounded by 120,000 input triangles (or the lower evaluator
budget), 64 anchor points, 48 rounds, 24M active neighbor iterations and
finite local displacement. Iteration checkpoints respect the evaluator's
normal budget. An open input remains open; a closed input retains its
indexed topology. Neighbor graph distance and directional masks are
derived from the **original** mesh, not silently reselected each round.

## Actual benchmark / reproduction

The original pressed enamel sign backplate `local-polish-enamel-panel.pipe`
has a smoothly bulging 360×240 mm front, intentionally noisy local left
patch, distinct intended raised area on the right, solid backing, frame,
brass studs and number badge. The control uses the identically authored
source except for omission of the polish operation. No materials, geometry
indices or camera parameters are changed between before and after.

```sh
node tools/n0.mjs model fn polish_region
node tools/n0.mjs model inspect tools/model-fixtures/local-polish-enamel-panel.pipe --json
node tools/n0.mjs model view tools/model-fixtures/local-polish-enamel-panel.pipe --az 12 --el 3 --target 0,0,0 --span 290 --ortho --size 1100x780 --aa 2 --out polished.png
node tools/n0.mjs model view tools/model-fixtures/local-polish-enamel-panel.pipe --az 40 --el 14 --target -54,-5,10 --span 125 --ortho --size 1080x860 --aa 2 --out macro.png
node tools/n0.mjs model view tools/model-fixtures/local-polish-enamel-panel.pipe --only panel --mode normal --az 12 --el 5 --target -36,-5,10 --span 160 --ortho --size 900x720 --aa 2 --out normal.png
node tools/n0.mjs model build tools/model-fixtures/local-polish-enamel-panel.pipe --textures 128 --out enamel.glb
node --test tools/model-polish-region-test.mjs
```

Measured on the same actual pressed panel vertex IDs:

- 11,700 panel triangles before and after; 28,040 total assembly triangles
  in four closed outward parts; no panel slivers or degenerate triangles.
- Independently compare 760 original defect-region vertices to the known
  intended smooth bulge function. RMSE drops from **0.24047 mm to
  0.00493 mm (97.95% reduction)**. This controlled reference fixture is
  intentional; the algorithm is not given its intended smooth function.
- 1,877 affected vertices, maximum movement 1.04749 mm against the 2.1 mm
  cap. Zero changed back vertices, beyond-mask vertices or right ridge
  vertices. Exact mesh indices and material IDs. The matched actual CPU
  lit and normal channel images visibly remove the central faceted noise
  rather than paint over it.
- Ten automated cases include a genuine continuous U-shaped folded sheet
  with opposing arm only 12 mm away, thin separate meshes, open rim and
  material boundaries, sharp folded-away face, controlled curved shape
  and compensated versus uncompensated motion, and actual opposing-surface
  rejection including a tiny opposing patch placed between all original
  vertex trajectories. None of these tests assumes world-space brush
  distance is sufficient.
- The compensated synthetic curvature test reduces noisy-region RMS error
  from 0.1934 mm to 0.00917 mm; broad outer curvature error is 0.000973 mm
  versus 0.01617 mm with uncompensated diffusion. Values are fixture-specific,
  not guaranteed results for any arbitrary surface.
- Actual metre-scaled float32 GLB triangles and normals are validated.
  Existing sub-millimetre detail warnings on the decorative number badge
  remain reported; do not interpret that as print certification.
- Legacy surface detail, curved enamel canister and normal-policy glaze
  GLBs at the same 128px options retain exact phase9 byte hashes.

The strongest next improvement would be a native paired brush-mask
preview and a surface-aware adaptive refinement operation that reuses the
connected region barrier graph instead of refining by Euclidean brush
capsules. This operation's topology is deliberately unchanged.
