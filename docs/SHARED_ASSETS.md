# Shared assets: one stone panel from 3D to Core and Studio

One asset kind (a stone panel with a height map) travels 3D -> Core and Studio with an explicit link. Proof: `node tools/assetlink-proof.cjs` (37 checks, screenshots and `metrics.json` in `tools/out/assetlink/`).

## How to try it
1. 3D (`studio.html`): empty state, **Stone panel** (or open `studio.html#asset=new`). Drag **Height**; orbit stays live. **Publish update** writes revision N.
2. Core: in the 3D panel choose **Use in Core** (opens `core.html?start=blank` and places it), or in Core's Scene workspace use **Shared from 3D**, or `n0.exec({cmd:'assetlink.use', id})`.
3. Studio: **Send to Studio** in the 3D panel. The layer arrives with its link and three type layers.
4. Edit height in 3D, publish again. Core and Studio show **Update available** with **Refresh**, **Pin this revision** and **Open source** (opens the source in 3D by id).

## What is stored
- Source: the existing cross-page store (`src/handoff.js`, key `asset:<id>`): `{id, rev, params, snapshot, notes}`. The snapshot is a normal `studio-mesh` asset.
- Core use: an imported model (the GLB is the snapshot, already packed in `.n0project`) with `meta.link = {id, rev, pinned, mesh, notes}`. Entities keep id, transform and their own collider; refresh swaps the asset bytes and rebuilds them. Undoable (`undo`/`redo`).
- Studio use: the layer's `asset` is the snapshot and `layer.link = {id, rev, pinned, notes}`. Refresh replaces mesh and material only; layer id, orbit camera, rotation, layout, opacity, looks and type layers stay. Undoable.
- Source missing: both keep the last snapshot, render, and say why they cannot update.
- Not carried over (shown in both UIs): the height map and any normal/displacement map. Height is baked into the mesh; it can only be changed in 3D.

## The Rust job
`displace_mesh` (`engine/crates/n0-scene/src/displace.rs`, exported from `n0-wasm`) moves each vertex along its direction by `amount * sample(uv)` and rebuilds normals: one call, full buffers in and out, bounded (1M vertices, 2M triangles, 4M samples). `assets/engine/displaceworker.js` runs it off the main thread; `src/assetlink/displace.js` holds the identical JS fallback, drops stale results, and falls back if the worker cannot start or answers late. Rust computes geometry only; links, UI and saves are JS. The default Core renderer is unchanged (`?rs=render` is not involved).

## Measured (Apple M2, 8 GB, macOS, Chrome 158 headless, SwiftShader; 24 jobs each, medians)
| Mesh | Path | Time to result | Longest main-thread stall | Max difference vs JS |
|---|---|---|---|---|
| 10,189 vertices (the panel) | Rust worker | 0.5 ms (0.2 ms compute) | 1.3 ms | positions 2e-7 m, normals 1e-5 |
| | JavaScript | 4.6 ms | 2.1 ms | |
| 151,309 vertices | Rust worker | 6.9 ms (3.5 ms compute) | 3.7 ms | positions 2e-7 m, normals 3e-5 |
| | JavaScript | 12.9 ms | 11.3 ms | |

Both are fast at panel size; the worker's win is the stall on dense meshes (3.7 vs 11.3 ms). Stall = longest gap between message-loop ticks while 24 jobs ran. Not measured: phones, other GPUs/CPUs.

## Not supported / follow-ups
Other asset kinds; editing height in Core or Studio; textures other than the colour map; skinned meshes; a 3D project save for the panel (the 3D object is not written to a 3D project file, the registry holds the source); a registry shared across browsers or devices. The proof runs headless on software GL, so frame rates are not quoted. Studio logs an existing `OrbitControls.dispose` null error from its vendored three when a project is opened into the spatial runtime (seen in the proof, not caused by this change, not checked on `main`).

## Test results on this branch (2026-12-09)
- `node tools/assetlink-proof.cjs`: 37 of 37.
- `npm run test:ui`: ok. `npm run check:cycles`, `npm run docs:gamedev`: clean.
- Full `node tools/core-smoke.mjs`: 287 ok, 9 failed. Seven are the known failures that also fail on `origin/main` (world Escape, Studio shortcuts, graph and sizing, character rest-world axes, home-page 3D door, GLB weapon import). Two (`living: grab lifts a crate`, `mmaloop: home ... car stays`) failed only while test:ui ran at the same time; each passes on its own on this branch (`mmaloop: home` twice) and on `origin/main`.
