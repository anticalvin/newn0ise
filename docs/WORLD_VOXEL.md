# Voxel world (M2 slice)

The near, editable part of the hybrid terrain: a sparse signed-distance grid owned by Rust (`engine/crates/n0-scene/src/voxel.rs`), meshed on demand, with Rapier trimesh colliders and undoable brushes. Template: `projects/templates/voxel/` (route `voxel`, `?start=voxel`).

## How it works
- **Data.** Distance (negative = solid) and a material byte on a lattice of 0.5 m. 16 x 16 x 16 samples per chunk (8 m). Chunks are created lazily from a deterministic base field (`level + amp * fbm`, material by depth); an untouched chunk costs nothing.
- **Brushes.** `brush(op, shape, ...)`: add, dig, paint; sphere, box, capsule (tunnels); `k` is a smooth-union band. Every changed sample marks its own chunk and any neighbour that reads it as a border sample.
- **Meshing.** Naive surface nets per chunk, one sample of border on every side, quad ownership by the edge's low corner, so neighbouring chunks meet exactly with no cracks (tested: a sphere across several chunks welds into a closed, outward-facing surface). Vertex normals come from the corner gradient, material from the nearest corner.
- **Page glue (`voxel/world.js`).** Dirty chunks are remeshed first, then a ring around the rover is filled nearest-first, within a per-frame budget. Each chunk gets one Rapier trimesh collider, swapped when the chunk is remeshed.
- **Undo.** A brush snapshots the chunks it can touch before and after (`brush_keys`, `snapshot`, `restore`) and pushes one entry on Core's history stack, so `undo` and `redo` work the same as in the editor.
- **Saves.** `voxel.save` writes only edited chunks as differences from the base field (run-length coded); `voxel.load` restores them. This is a new small format, not the height-delta codec in n0-assets (that one is for height fields).

## Commands
`voxel.dig`, `voxel.add`, `voxel.paint` (`{at:[x,y,z], r?, to?, k?, mat?}`), `voxel.tunnel {from, to, r?}`, `voxel.state`, `voxel.save`, `voxel.load {data}`, `voxel.step {n}`, `voxel.rover {at?, vel?}`, `voxel.flush`, `voxel.height {x, z}`. Run `{"cmd":"describe"}`.

## Status
| Item | Status |
|---|---|
| Sparse SDF chunks, lazy base field, CSG brushes with smoothing and paint | **Done** (Rust, 6 unit tests) |
| Surface-nets meshing, seamless chunk borders | **Done** (own implementation, no new dependency) |
| Dirty-chunk remesh, Rapier trimesh swap | **Done** |
| Sparse delta saves, undo/redo of brushes | **Done** |
| Gate: dig a tunnel in the template and the rover rolls into it | **Done** (`node tools/core-smoke.mjs voxel:`, a rolling ball, not a wheeled car) |
| Far-field heightfield clipmap, chunked and streamed | Planned (the existing Rust terrain is untouched and not connected to this world) |
| LOD and Transvoxel seams | Planned (one level of detail only) |
| Meshing in workers | Planned (runs on the main thread inside a frame budget) |
| Navmesh tile rebuild | Planned (M3) |
| Voronoi prefracture, structural collapse | Planned |
| KTX2, meshopt, three-mesh-bvh raycasts | Planned (raycasts use sphere tracing in Rust) |
| Visual check in a browser | Not done: tests are numeric (heights, counts, positions); nobody has looked at a screenshot |

## Measured
Wasm module size 194 KB to 244 KB (CPU build, after wasm-opt). No frame-time numbers were taken: the native release bench could not be built in this environment, and the smoke run's software GL is not a useful baseline. Record real numbers on a device before quoting any.
