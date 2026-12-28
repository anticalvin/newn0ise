# Model LOD review: budget the real simplified mesh, not the requested percentage

Use the new read-only CLI audit before placing a hero model in a large world. The existing export's `--lods` independently calls the quadric decimator for each flattened named part, with a minimum requested target of eight triangles. Its requested percentage is **not** a guaranteed result or a geometric quality guarantee. The new command runs that exact candidate reduction, without editing the authored source, replacing the hero mesh, introducing a new simplifier, or changing GLB export defaults.

~~~bash
node tools/n0.mjs model lod-review model.pipe --lods .5,.2 --budget 35000 --deviation .001 --json
node tools/n0.mjs model lod-review model.pipe --lods .5,.2 --out NEW_FOLDER
node tools/n0.mjs model lod-review model.pipe --only object.grille --lods .5,.2 --samples 700 --mask-size 128 --view front --out grille-audit
~~~

The report includes:

- Triangle references, actual achieved percentage, per-part requested target vs actual triangles, original and sanitized LOD node names, and collisions between names after sanitization.
- Render-vertex references and material primitive count, using the current textured export converter. Instanced originals can share buffers, so these are references, not unique GPU bytes or measured draw calls. Reducing triangles does not automatically reduce materials/draw submissions.
- Named material slots, actual surface area and area fractions, material-boundary edge counts/lengths and lost or added seam pairs. A retained material slot is not proof that its visible boundary is unchanged.
- Watertightness, component count, genus for closed meshes, boundary/nonmanifold edges, orientation and loss of authored normal-policy metadata across the legacy reduction.
- Extents and the two-way vertex/face-centroid sampled surface distance (metres; mean, p95, observed max, and worst point target). This is not a Hausdorff bound, a collision test or a certificate of all thin features.
- Matched fixed-grid XYZ orthographic coverage tests, with actual cell dimensions, newly covered and newly clear cells, union-relative difference, and coverage delta. These are projected aperture/silhouette samples only, not guaranteed counts of holes. A low resolution may alias thin decoration; isolate the part and raise the grid to verify. The cyan/red diagnostic reveals changed apertures even when the genus value is unchanged.

The optional integer `--budget` applies separately to every requested LOD's **selected triangle references**. The optional positive `--deviation` in metres marks part samples beyond the chosen limit. A completed audit returns a report even if targets or budgets are missed; it does not silently change the export, pass/fail CI, or adjust the authored mesh. A budget for a selection is not a budget for the whole model. A topology change, missing material slot, lost normal policy, material seam drift (pair loss/addition or >3% total length change), material area fraction change (>3 percentage points), projected coverage drift (>1% of occupied union), or exceeded user-selected distance is a review signal, not a renderer-independent verdict.

`--out` must be a **new folder**. It writes report.json, native matching-camera before/after/absolute RGB difference sheets for up to three requested `--view` angles, plus projection masks for up to `--limit` parts per LOD (default 6, maximum 12). Mask image selection prioritizes actual changed cell counts, not percentages on very narrow silhouettes; every axis's results remain in JSON. Each mask image shows the principal projected axis and every changed axis. Use `--only` or `--hide` with names/prefixes for a targeted audit; the images compare the selected native and flattened candidate meshes. CPU lighting and chart projection approximate export visuals: the report does not independently certify transformed atlas texture placement, skinning, device performance, shadow cost or material transparency sorting.

Bounds: 1–4 descending LOD shares; no more than 256 selected parts / 600,000 source triangle references; 32–2,048 vertex/centroid samples per direction; longest projection axis 16–128 cells; a five-million projected-cell-pair work cap. Use a smaller selection for high-detail aperture inspection.

## Actual KASI WAVE KW-88 static radio case

The existing radio is a useful stress test: 68 named parts, 162,172 source triangles, 138,348 render-vertex references, 72 material primitives. Exact default decimation gave:

| | Source | Requested 50% | Requested 20% |
|---|---:|---:|---:|
| Triangle references | 162,172 | 81,088 | 37,326 |
| Actual share | 100% | 50.001% | 23.016% |
| Material primitives | 72 | 72 | 72 |
| Named parts | 68 | 68 | 68 |
| Part targets missed | — | 0 | 4 |
| Topology changes | — | 0 | 0 |
| Lost material slots | — | 0 | 0 |

The 20% level fails a 35,000-triangle budget (the summed rounded target with eight-triangle minima is 32,448). The two grilles each account for 1,938 triangles above their requested 1,564 target. The game export also places LOD nodes as **additional visible root nodes**; a generic GLB viewer may show the complete 280,586 triangle references simultaneously. Switching/culling is a separate runtime feature.

More importantly, every topology and material-slot check passed, but the 360 real-perforation left grille was visibly distorted. At 119×128 frontal sample cells, 50% reduction changed 53.95% of the occupied union; 6,181 cells newly hit metal, while 89 became clear. At the attempted 20% reduction, actual grille count is 3,502 (44.78% of source 7,820), projected union changed 59.92%, 8,065 cells newly hit metal, 27 became clear, and the observed bidirectional worst sample was 2.92 mm. Genus remained 360 in both reductions: the holes were not necessarily topologically sealed, but their usable frontal openings were substantially compromised. A ray image shows the new triangular apertures and debris-like appearance. This is why genus alone is inadequate as the quality test.

The legacy quadric solver considers local plane error, edge links, winding and boundary/material penalties. Closed planar lattices can still collapse across their thin bars and preserve topological connectivity while destroying the regular hole silhouettes. Avoid attempting to fix this by scaling the part, filling all holes or counting texture-painted holes as actual geometry. Preserve hole-critical near-view parts, author a lower-complexity grid geometry separately when acceptable, and consider a distinct far-view baked material representation with real measured placement/LOD switching. Re-audit that candidate and explicitly balance its cost; no runtime integration is included here.

The measured report was cross-checked against the existing GLB generator for every named LOD node: actual primitive index totals, exported position counts, material primitive totals and root presence. All matched. No new export/decimation algorithm is being shipped in this review tool.
