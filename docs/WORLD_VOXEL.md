# Voxel world (M2 slice)

The near, editable part of the hybrid terrain: a sparse signed-distance grid owned by Rust (`engine/crates/n0-scene/src/voxel.rs`), meshed on demand, with Rapier trimesh colliders and undoable brushes. Template: `projects/templates/voxel/` (route `voxel`, `?start=voxel`).

## How it works
- **Data.** Distance (negative = solid) and a material byte on a lattice of 0.5 m. 16 x 16 x 16 samples per chunk (8 m). Chunks are created lazily from a deterministic base field (`level + amp * fbm`, material by depth); an untouched chunk costs nothing.
- **Brushes.** `brush(op, shape, ...)`: add, dig, paint; sphere, box, capsule (tunnels); `k` is a smooth-union band. Every changed sample marks its own chunk and any neighbour that reads it as a border sample.
- **Meshing.** Naive surface nets per chunk, one sample of border on every side, quad ownership by the edge's low corner, so neighbouring chunks meet exactly with no cracks (tested: a sphere across several chunks welds into a closed, outward-facing surface). Vertex normals come from the corner gradient, material from the nearest corner.
- **Page glue (`voxel/world.js`).** Dirty chunks are remeshed first, then a ring around the rover is filled nearest-first, within a per-frame budget. Each chunk gets one Rapier trimesh collider, swapped when the chunk is remeshed.
- **Undo.** A brush snapshots the chunks it can touch before and after (`brush_keys`, `snapshot`, `restore`) and pushes one entry on Core's history stack, so `undo` and `redo` work the same as in the editor.
- **Saves.** `voxel.save` writes only edited chunks as differences from the base field (run-length coded); `voxel.load` restores them. This is a new small format, not the height-delta codec in n0-assets (that one is for height fields).

## Blank space (route `space`)
The default empty world to build anything in: the same voxel template with flat ground, no props, and a tool dock (Dig, Build, Wall, Box, Smash, Tunnel, Fly, Up/Down, Undo, Car). Tap or click with a tool to dig or raise ground, place a wall or box that shatters when hit, or smash one; Fly detaches the camera (WASD, E/Q or the arrows for height); Car puts the car in front of you. First tile on the start sheet and first item under Create; `core.html?start=space` opens it directly. Everything is a command (`voxel.*`, `fracture.*`) on the one undo stack, so scripts and the AI bridge can build in it too. The older grid-floor **Blank level** creator is unchanged. Not yet in the space: walking on foot, saving the scene to a project file (voxel edits already have `voxel.save` / `voxel.load`), and rules or game logic beyond the commands.

## Commands
`voxel.dig`, `voxel.add`, `voxel.paint` (`{at:[x,y,z], r?, to?, k?, mat?}`), `voxel.tunnel {from, to, r?, flat?}`, `voxel.state`, `voxel.save`, `voxel.load {data}`, `voxel.step {n, thr?, str?, hb?}`, `voxel.rover {at?, yaw?, vel?}`, `fracture.spawn {at, size?, kind?, yaw?, count?}`, `fracture.hit {id|at, dir?, power?}`, `fracture.state`, `voxel.flush`, `voxel.height {x, z}`. Run `{"cmd":"describe"}`.

## Status
| Item | Status |
|---|---|
| Sparse SDF chunks, lazy base field, CSG brushes with smoothing and paint | **Done** (Rust, 6 unit tests) |
| Surface-nets meshing, seamless chunk borders | **Done** (own implementation, no new dependency) |
| Dirty-chunk remesh, Rapier trimesh swap | **Done** |
| Sparse delta saves, undo/redo of brushes | **Done** |
| Gate: dig a tunnel in the template and a wheeled car drives into it | **Done** (`node tools/core-smoke.mjs voxel:`): the real `Car` (raycast wheels, gearbox, Ackermann steering) from `src/core/vehicle.js` on a small `phys` shim over the template's own Rapier world. The tunnel is three overlapping capsules so the floor is wide and nearly flat: a single round tube rolled the car onto its side in testing |
| Far field: four nested height rings (2, 4, 8, 16 m cells, 48 across, about 700 m), refilled only when a ring moves one cell, holes under the voxel ring and under the finer ring | **Done** (`far_heights` in Rust, `FarField` in `world.js`; ~14 k triangles). It shows the base ground, not edits, has no colliders, and is not the old 256 m island terrain (`terrain.rs` is still separate) |
| LOD and Transvoxel seams | Not needed yet: the voxel ring is one level of detail and the far field is a separate height mesh, so there are no mixed-resolution voxel borders. Planned if the ring ever gets coarser outer chunks |
| Meshing in a worker | **Done** for streaming and remeshing: `assets/engine/voxelworker.js` holds a replica world (replays each brush, restore and load in order), meshes on request, answers with transferable arrays; stale answers are dropped by a per-chunk version. The page keeps its own copy for picking, saves and the synchronous `voxel.flush`; if a worker cannot start it falls back to meshing on the page. Memory is doubled; the page still builds the three.js geometry and Rapier collider |
| Navmesh tile rebuild | Planned (M3) |
| Destruction tier (b): Voronoi prefracture of props | **Done**: `n0-scene/src/fracture.rs` cuts a box by the bisector planes of seeded sites (denser near the hit, so shards are small where it was struck), returns convex pieces with a collider hull and flat-shaded faces tagged outer or fresh. Tests: pieces tile the box exactly (volume within 1e-6), are convex, deterministic for a seed, smaller near the impact. Page side `voxel/fracture.js`: pieces become Rapier bodies with convex-hull colliders in `GRP_DEBRIS` (wheel rays ignore them), a pool of 140 with oldest-first trimming, sleep for 3.5 s then shrink away, bodies recycled, pieces that leave the loaded ground are dropped. A car above 5 m/s smashes any prop it reaches; tap a prop or press B. Every break is one undo entry. Only boxes today (walls, slabs, crates); other shapes and Voronoi of arbitrary meshes are Planned |
| Structural collapse (tier c) | Planned |
| KTX2, meshopt, three-mesh-bvh raycasts | Planned (raycasts use sphere tracing in Rust) |
| Visual check in a browser | Done once, in the Chrome pane on a Mac: terrain, the ramp mouth, the car and a shattered brick wall render (Voronoi shards with dark fracture faces). The Core editor toolbar showed through the overlay; fixed (`body.n0-standalone-active` hides `#ui`). No phone check yet |
| Debris and the car do not push each other much | Pieces use the debris collision group, which the car's wheels ignore, so shards never lift the car; the chassis still collides with them. No sound, no dust |

## Measured
Wasm module size 194 KB to 244 KB (CPU build, after wasm-opt). Real Chrome on a Mac (wasm on the main thread, hardware GL, so these are CPU costs of the page code, not a phone): the first 76 chunks (the ring around the start, 29k triangles) took 80 ms in total, about 1.1 ms per chunk, and that figure includes building the three.js geometry and the Rapier trimesh collider, not just the Rust meshing. The page ran at 60 FPS with the ring loaded and 14 edited chunks. Not measured: a phone, a bigger ring, remesh cost per brush. The native Rust release bench would not build in this environment.
