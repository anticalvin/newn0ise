# Direct native decorative perforated panels

`open_grid` makes a real rectangular lattice. `drill` and `cut` remain useful for arbitrary placed Boolean holes. The new **`perforated_panel`** constructor covers repeated circular, oval, rounded-slot or other centered decorative openings in one planar sheet, without applying hundreds of separate Boolean operations. Every opening is true geometry through the full sheet depth.

```pipe
face = perforated_panel(.30,.18,18,11,circle(.005,24),.003,border=.010,stagger=true) | mat("brushed steel")
slots = perforated_panel(.24,.15,12,9,rrect(.010,.005,.002,segs=5),.002,border=.008,stagger=true) | mat("painted clay","#b77955",roughness=.45)
```

The positional parameters are `width`, `height`, `cols`, `rows`, `holeProfile`, and `depth`, in the usual model units. The sheet is centered in the **X/Y plane**, thickness along Z. An opening is authored at its real size: `circle(.005,24)` specifies a .005-unit radius, and `rrect(.010,.005,.002)` specifies actual width, height and corner radius. `border` reserves an additional solid rim around the opening field. The hole profile must still fit inside each nominal cell with a nonzero solid web, even on a staggered row; the rounded edge of a hole does not touch its neighbor.

With `stagger=false`, there are `cols × rows` openings. `stagger=true` shifts every alternate row by half the horizontal pitch and uses one fewer opening in each shifted row. For example 18×11 produces 193 openings. The rows, centers and edge border remain symmetric. Profiles may be round, rounded rectangular, elliptical or star-shaped about their origin; arbitrary self-crossing or off-origin holes are refused. `cols/rows` are bounded from 1 to 256, stagger requires at least two columns, and hole profiles contain 3–256 authored points. Total triangle/precision limits are enforced before assembling large meshes.

## Why the topology is compact

Each opening cell contributes four directly triangulated planar sectors around its exact polygonal outline. The sectors share actual inner-wall vertices and adjacent outer corners. Where staggered rows introduce unequal horizontal cell boundaries, the touching outer triangle is split to share the neighbor's exact boundary vertex, avoiding T-junction gaps. Nearby visible authored hole corners can replace a near-coincident sector intersection, reducing tiny edges without changing the original opening polygon. The face and rear skins, real individual hole walls and sheet's outside perimeter form a single indexed shell. No repeated hidden overlapping rods, fake transparency masks or Boolean approximations are required.

The profile's actual polygon area is preserved, so a circle's polygon remains exactly the requested `segs` approximation, not a mathematically perfect analytic circle. Increase from 24 to 48/64 segments for close-up lettering-scale visibility; more vertices mean more triangles. Aperture walls are straight through the supplied depth, not automatically chamfered, curved, UV-unwrapped or simulated for real strength. Surface texture mapping is the existing material projection. Very narrow cells, closely touching openings, unresolved triangulations and float32 collapse fail explicitly rather than partially filling a hole.

## Measured proof

A 24-opening aligned test sheet built from identical 24-segment circles and dimensions with the existing strict `drill` implementation and with `perforated_panel` produced the same measured closed volume (0.000056749692 m³) and genus 24. In one matched local benchmark:

| Measure | Direct panel | Existing strict drill |
|---|---:|---:|
| Triangles | 2,616 | 7,396 |
| Slivers (inspection quality < .01) | 64 | 449 |
| Minimum edge | 0.321 mm | 0.008 mm |
| Evaluation wall time | 29 ms | 2,039 ms |

This is a measured fixture, not a guaranteed speedup for every shape; direct panels are suited to repeated planar openings and existing Booleans still handle arbitrary shapes. Some narrow elongated apertures or heavily subdivided profiles naturally create slender surface-sector triangles; zero-sliver topology is not promised.

* `round-perforation-panel.pipe` uses 193 staggered actual holes, 21,200 face triangles, genus 193, no boundary/non-manifold edges, a separate supporting rim and recessed textile backing. Whole decorative assembly: 23,964 triangles; lint has two intended joins and zero unexpected findings. Independent tests check every center and additional off-center through rays, full polygon-area volume, solid inter-hole webs and borders, opposite-directed edge pairing, plus 3,000 sampled front/back rays compared to independent point-in-polygon coverage (exactly two crossings over solid and none over openings). A backing test proves rays through the actual face land on a separate recessed mesh.
* `rounded-slot-panel.pipe` uses 104 true rounded-slot apertures in a one-piece terracotta-colored art insert: 12,900 triangles, genus 104, zero unexpected lint. Independent profile volume tests also cover ellipses and stars, 100 seeded valid parameter combinations, long narrow sheets and a 948-hole fixture.
* Changing the round fixture's `circle(.005,24)` to `circle(.005,64)` yields 54,640 face triangles and the same 193 actual openings for a smoother hero macro. Native GLB tests independently inspect indexed float32 geometry with nonzero triangle areas, finite unit normals, texture images and finite projected UVs. No UV seam or printing/engineering claim is made.

```sh
node tools/n0.mjs model view tools/model-fixtures/round-perforation-panel.pipe --view hero --size 1300x1000 --aa 2 --out round.png
node tools/n0.mjs model view tools/model-fixtures/round-perforation-panel.pipe --view hero --az 35 --el 12 --target .007,.005,0 --span .052 --ortho --size 1000x800 --aa 2 --out macro.png
node tools/n0.mjs model view tools/model-fixtures/round-perforation-panel.pipe --only face --view front --target 0,0,0 --span .04 --ortho --size 1000x800 --aa 1 --mode wire --out wire.png
node tools/n0.mjs model view tools/model-fixtures/rounded-slot-panel.pipe --view hero --size 1300x1000 --aa 2 --out slots.png
node --test tools/model-perforated-panel-test.mjs
```

These are static visual modeling fixtures, not a functioning electronic device or an engineered panel. Existing `open_grid`, `drill` and other sources are unchanged, and archived default `open_grid` GLBs were compared byte-for-byte.
