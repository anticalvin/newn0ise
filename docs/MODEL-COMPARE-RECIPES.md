# Compare two native Model recipes in 3D

A geometry edit can leave the same part count, triangle count and outer size while changing a small notch, surface or material assignment. The Model tab now gives artists a read-only before/after workflow using the existing [semantic diff](MODELING_DIFF.md) and matched physical-camera renderer that the headless CLI uses.

1. Open the 3D page's **Model** tab, make or load a native recipe and Build successfully.
2. Open **Compare recipes** and tap **Pin baseline**. One snapshot of the evaluated recipe's named parts and materials lives temporarily in this browser tab's memory. It is not a saved object, a new project version, an Undo step or a published asset.
3. Edit the same recipe by typing, using Recipe parameters or the normal model tools. Build. Select **Compare current**. The baseline survives builds, script Undo/Redo and invalid intermediate source; an invalid source cannot be compared to the old preview.
4. Search/pick a changed named part. The panel shows added/removed/modified/unchanged counts; before/after physical dimensions, vertices and triangles; ordered versus canonical oriented-triangle changes; vertex delta where the index buffer provides correspondence; named material property/face assignment differences. A rename hint is conservative, never an automatic match. A fixed-size box with a notch edit still appears as modified.
5. Select an angle and channel, then **Render matched view**. The same orthographic target and physical span come from the union of before/after bounds of that exact named part. Flip between full-resolution Baseline, Current and Difference cells (384 × 384 each) to see details without squeezing three thumbnails into a phone sidebar. The third cell visualizes absolute RGB differences and is not a displacement map or a geometry-equality claim. Removed/added parts show an absent side and no made-up RGB metric.
6. **Replace baseline** pins the new successful recipe deliberately; **Clear baseline** releases the snapshot. Refreshing/closing the tab also loses this temporary baseline; use the ordinary native Bundle/source exports or git for permanent versions.

The compare workflow never touches the scene object list, authored visibility, selected object, viewport camera, source text, Model history, current evaluated result, native project authored item state or full-scene/model GLB output. Adding or updating a scene object remains explicit and separate.

## Local bounds

Comparison is explicit, never run automatically on each keystroke. The browser CPU limit is 1,500 parts, 500,000 triangles, and 1,500,000 stored vertices per evaluated revision; selected visual render is limited to 50,000 triangles per side. Rows page in groups of 24; the material detail display lists a bounded set of changed fields. Larger native recipes or source-level production audits use the full existing headless commands rather than silently simplifying geometry.

```sh
node tools/n0.mjs model diff before.pipe after.pipe --details --json
node tools/n0.mjs model diff before.pipe after.pipe --out comparison.png --focus panel --view hero,front --size 1800x960
```

The shared comparison core (`src/model/model-diff-core.js`) retains the CLI's exact ordered and canonical triangle/mapped-material fingerprint semantics, meter normalization, budgets, and matched-frame RGB metrics. The CLI uses native Node SHA-256 and its existing PNG writer; the browser uses a bounded, streaming portable SHA-256 with identical digest outputs. Comparing **raw mesh payload** changes is distinct from assessing render appearance, correspondence, normal maps or physical behavior. No independent camera auto-framing, no normalized depth comparisons, no mesh repair, and no engine correctness claim based on RGB alone.

## Verification

- Existing headless diff regressions remain unchanged. A before/after geometry-and-material test verified previous CLI report and PNG output bytes exactly before moving the shared logic.
- New tests verify portable/native SHA and full report parity, same-size/triangle-count geometry change, material-only/face-slot changes, unit-normalized equality, exact part selection, absence, unchanged RGB cells, read-only result snapshots, and refusal of oversized work.
- Actual desktop and emulated touch browser fixtures pin/build real Model recipes, edit the source textarea, compare exact populated reports against the source evaluator/headless comparator, render actual pixels, flip all three views, invalidate bad source and Undo back through only actual script edits. They verify the existing native scene, viewport camera and GLB hashes remain exactly unchanged during the comparison. This is not a physical iPhone or GPU quality claim.
