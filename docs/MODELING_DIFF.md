# Measurable before/after model iterations

The old CLI diff only compared part names, rounded bounding box dimensions, centre moves and triangle counts. A changed vertex inside the same envelope, altered winding, changed colour, roughness or procedural surface settings, and swapped face materials could therefore appear unchanged. The updated diff compares evaluated payloads directly.

```sh
# Human-readable lines (and compatible JSON line array):
node tools/n0.mjs model diff baseline.pipe revised.pipe
node tools/n0.mjs model diff baseline.pipe revised.pipe --json

# Detailed machine-readable audit. Old --json remains an array unless --details is supplied.
node tools/n0.mjs model diff baseline.pipe revised.pipe --details --json > change-report.json

# Inspect one set of parts and their materials only:
node tools/n0.mjs model diff baseline.pipe revised.pipe --only cage,front_door --details --json

# Real, matched camera frames: before | after | absolute RGB-difference heatmap.
node tools/n0.mjs model diff baseline.pipe revised.pipe --out compare.png \
  --view hero,front --size 1800x1000 --mode albedo --details --json
# For tight geometry comparison, use clay, an explicit macro target/span, or a focus group.
node tools/n0.mjs model diff baseline.pipe revised.pipe --focus door \
  --out seam-compare.png --view hero,front --size 1800x960 --mode clay

node tools/n0.mjs model diff baseline.pipe revised.pipe --target 0.2,1.1,-0.5 --span 0.12 \
  --out material-compare.png --view front --mode roughness --details --json
```

## Exact report semantics

- Parts are compared by their evaluated full names (including dotted assembly paths). Added and removed parts remain distinct. A possible rename is suggested only for a unique removed/added pair with identical ordered geometry **and named material** payloads; this is not a source-identity migration.
- Ordered position SHA-256, index SHA-256 and per-face resolved material hashes use stable byte encoding. Positions are normalized to metres with exact floating-point values, including negative zero normalization; there is no lossy coordinate rounding or minimum-motion filter. A mathematically equivalent expression that differs by tiny numerical rounding can therefore be reported as changed. Bounds/metrics in the report are rounded for readability, separately from the exact comparison.
- When raw mesh order differs, canonicalize oriented triangle records (cyclic order ignored, reversed winding retained), sort by physical coordinates and tie-break coincident faces by material. A pure reindex or triangle-order change reports **mesh encoding changed; identical oriented triangles**, not a surface edit. Retessellation can change the triangle set without changing the overall silhouette; this is an oriented triangle-set comparison, not Hausdorff/surface-distance equivalence.
- Canonical sorting is bounded (up to 500,000 triangles per compared part, and two million total triangles from both sides per run). If a changed ordered mesh exceeds the budget, report exact ordered changes but explicitly leave canonical equivalence unknown. Never treat the skipped case as proof of identical surface.
- If index topology/order is identical, paired vertex displacement metrics report max/RMS metres, count and whether displacement is uniform. They are ordered-slot comparisons, not guaranteed semantic vertex correspondences.
- Material definitions compare canonical appearance fields independently of registry index order. Report changed named properties (including nested weather/material fields), used appearance/identity changes, and per-face resolved appearance and identity. Assignment comparison uses identical ordered faces or matching canonical triangles; if neither provides correspondence, assignment is reported unknown while used material definitions/counts are still reported. A property edit can change resolved face appearance without changing which named slot is assigned.
- Unused material definitions or script comments that do not alter the evaluated payload are not flagged. Source format, imported image UV layout, scene animation and GPU shader output are outside this static model-script audit.

## Matched visual evidence

The optional comparison PNG is a **real CPU render**, not an image mockup, independently auto-framed thumbnails, or upscaling. Both sides use the same orthographic centre and vertical span in physical metres, derived from the union of both models' selected bounds. The user-supplied `--target`, `--span` and section coordinates are interpreted in the **before** script's units and converted for each input scene. `--only`/`--hide` filter both structural and visual comparisons; `--focus` only changes the camera fit.

The third column shows amplified absolute RGB differences (dark = identical; brighter = more difference), with exact per-view changed-pixel count, count with at least eight levels of channel difference, maximum channel difference and mean absolute RGB channel difference in the detailed JSON. Metrics include the frame background and lighting changes; they are **not** proofs of geometric equivalence. A crop may hide changed geometry, and surfaces can have identical visible front pixels but different back-side topology. Inspect the structural report too, and compare multiple angles.

Up to six views per sheet, maximum six million composite output pixels. Labels, transparent frames and independently normalized depth mode are deliberately rejected for comparison sheets. If a part is absent on one side, show the remaining side and a labelled placeholder; omit RGB metrics instead of treating the placeholder grey background as changed geometry. Parts-color mode is an order-dependent diagnostic; use clay for geometry or albedo/roughness/metallic for material channels. For 4K/8K native captures, use `view --tiled` separately with identical target/span/camera parameters rather than expanding a contact sheet.
