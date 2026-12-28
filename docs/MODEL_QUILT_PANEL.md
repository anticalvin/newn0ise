# Continuous quilted padding: `quilt_panel()`

This is a native decorative soft-surface tool for upholstery pads, cushion inserts, quilted fabric panels, trim and bag panels. In contrast to the single broad bulge of `soft_panel()`, it fixes an actual square or diamond seam lattice and solves a small bounded scalar membrane relaxation inside every sewn cell. It returns a continuous closed indexed solid with a flat underside and a raised/padded top, not disconnected cushion blocks, a flat texture, or a stamped color pattern. Both the editor's model evaluator and headless CLI use the same operation.

```pipe
insert = quilt_panel(.63,.49,.034,cols=4,rows=3,res=36,pattern="diamond",base=.007,channel=.08,rounding=.10,gather=.11,seed=17,fullness=.98) | ground() | mat("caramel hide","#a36c43",look="leather",color2="#936443",scale=.10,bump=.00006,roughness=.51,sheen=.15)
```

## Controls and geometry contract

- `w,d,h`: overall projected X width, Z depth and Y thickness. The panel is initially centred; `ground()`/`move()` can place it. `base` is the actual minimum thickness at the pressed channels and outer edge (default `0.18*h`). All other top samples lie above the flat underside, preserving positive thickness.
- `cols`, `rows`: nominal repeat periods along X and Z (1–24). `pattern="square"` uses aligned cells; `pattern="diamond"` uses intersecting diagonal seam families, including natural partial diamonds at the perimeter. One nominal repeat is the projected width/depth of a whole diamond, not the number of individual diamond cells. The two pattern lines are represented by real sampled and connected mesh edges.
- `res`: even subdivisions per nominal period (12–48, default 24). The mesh uses `(cols*res+1)*(rows*res+1)` projected points per skin; input is limited to 18,000 projected points and the evaluator triangle budget (400,000 by default). Actual output triangle count is `4*nx*nz+4*(nx+nz)` with `nx=cols*res, nz=rows*res`. Increase subdivision to preserve narrow valleys and smooth normals; a fine grid is not a substitute for good proportions.
- `channel`: full pressed-band width as a fraction of the local logical seam period, not units of real fabric. The minimum is `2/res`, maximum `.44`; default `max(.14,2/res)`. This guarantees at least the minimum logical sampling. A diagonal's physical perpendicular width varies with the aspect ratio, and `rounding` gently warps the planar grid, so this is not a physical channel specification.
- `rounding` (0–.4, default .14) gently rounds/warps the planar outline. `fullness` (.75–1.6, default 1) shapes the normalized relaxed cell relief. `gather` (0–.2, default .095) and signed 32-bit `seed` produce repeatable subtle per-cell surface variation and gathers which fade out at seam boundaries. Setting `gather=0` makes the result independent of seed.
- `passes` (32–1,000, default 360) controls the deterministic iterative relaxation budget. Fixed grooves are held at zero relief; a bounded red/black relaxation solves the visual bulges and checks a residual before export. Oversized grids, overly steep cell shapes, undersampled grooves, and nonconvergent fields fail explicitly. The normal and material UV path is the existing shared renderer/exporter: no new texture projections or global shading change.

The result is watertight decorative geometry suitable for art direction. It is **not** fabric manufacture, a physically calibrated padding model, a live soft-body solver, automatic garment/body conformation or an assertion of collision-free fit in an external scene. Separate optional relief thread can be authored with `stitch_line()` by supplying actual placement paths and checking clearance. It is not automatically added here. For far-view game props, use lower sampling or baked material relief after inspection; there is no realtime performance claim.

## Native fixture and evidence

`tools/model-fixtures/quilt-upholstery.pipe` is a neutral original removable automotive upholstery insert. Camel leather is visually distinct from its darker rounded backing; the 7mm minimum thickness, 34mm peak panel height and continuous 27mm relief are geometry. An explicit 0.06mm material bump preserves the visible cell shape instead of burying it under overly coarse grain. The insert has 63,216 triangles plus 5,292 backing triangles (68,508 total). Both meshes are watertight, single-component, with no inverted/degenerate triangles; the placed base contacts but does not cross the backing in the tested BVH fixture. The exported textured geometry has finite UVs and unit normals; these are the native material projections, not automatically unwrapped garment UVs.

```sh
node tools/n0.mjs model build tools/model-fixtures/quilt-upholstery.pipe --out quilt.glb --out quilt.stl --textures 512
node tools/n0.mjs model view tools/model-fixtures/quilt-upholstery.pipe --view hero,top --size 1400x1000 --out quilt.png
node tools/n0.mjs model view tools/model-fixtures/quilt-upholstery.pipe --focus padded_insert --az 28 --el 60 --zoom 2.1 --size 1400x900 --out quilt-detail.png
node --test tools/model-quilt-test.mjs
```

The focused suite measures both pattern lattices, exact seam heights and diamond triangle edges, deterministic seeded interior geometry, no gather/seed differences when gathers are disabled, geometry/iteration limits, metre/mm equivalent shapes, shared renderer material normals and UVs, fixture backing clearance and actual GLB/STL/PNG output. Multi-angle CPU renders are the visual proof of relief; browser/physical fit and gameplay integration remain separate work.
