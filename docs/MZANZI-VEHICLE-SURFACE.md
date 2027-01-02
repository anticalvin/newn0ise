# Original vehicle material and model refinement

This is a native stock-fleet improvement, not an imported vehicle pack or an AAA asset claim. All 25 existing Core vehicle profiles and 22 streamed exterior types retain their existing original shapes, handling tables, wheel/seat/door anchors, damage skin, panels, cargo and collision. No external model, texture, logo or license dependency is introduced.

## Why cars looked toy-like

The old instance shader inferred glazing from dark blue-tinted linear RGB; tyres and grille trim could therefore become shiny window-like surfaces. It also replaced up to 96% of the actual physically shaded body with a synthetic skyline reflection at grazing angles, even though the engine already generates an HDR sky PMREM. Fleet geometry used a single roughness and metalness for all regions. The occupied models had rectangular foam seats and dashboard edges; the shared detailed and near-traffic wing mirrors were hard boxes.

Changes:
- Explicit authored linear-RGB palette classification at the vertex, preserving one instanced geometry/draw per fleet type. Paint, glazing, alloy and dark rubber/trim now have separate roughness/metalness; no arbitrary blue-tint heuristic.
- The physically shaded PMREM/sun response remains primary. Implied street reflections contribute a restrained Fresnel term, preserving paint hue and face shading. Transparent occupied glass still uses its existing opacity/depth path; distant fleet glass remains intentionally opaque.
- Original rounded seat cushioning, dashboard and two mirror housings with unchanged dimensions and hinges; same material grouping/shadow flags. Every modern near fleet mesh adds only 192 triangles; all distant meshes remain exactly unchanged (810–990 triangles). No added draw calls in the matched fleet witness. The extra close cabin triangles are not replicated in high-volume fleet geometry.
- The road and render pipeline, physics and distribution of cars are untouched.

## Verification

`node --test tools/saloon-test.mjs tools/carjoin-test.mjs tools/mz-occupied-car-boundary-test.mjs tools/mz-traffic-continuity-test.mjs` verifies the existing stock lamp, rim, door, anchor, articulation, batching, occupied-car collision and 22 fleet LOD constraints. Historical minibus/courier arch assertions in `vehicle-door-test.mjs` fail on the unchanged base as well.

`BASE_REF=8d2b706 CHROME=/path/to/chromium node tools/mz-car-surface-browser.mjs` uses actual stock models, actual MZANZI material shader, environment and HDR sky PMREM in a matched neutral staging scene (not full-world gameplay). Five matched saloon, minibus, passenger cabin, instanced saloon and night instanced taxi views rendered in Chromium with zero GL and console errors. Matched draw totals remained 279/393/253/4/5; submitted triangles went 43,634→45,650 / 33,466→40,666 / 39,422→41,438 / 11,550→11,934 / 17,024→17,600. These are native staging draw totals, not gameplay frame-rate measurements. Output defaults to `/tmp/mz-car-surface`. Baseline source is loaded only when explicitly provided; otherwise the script renders current source.

The next visual step is authored body surfacing (model-specific pressed panels, separate reflector optics, bumper fascia, interior dashboards and matched LOD) and real street reflection probes. A licensed downloadable model would still need verified author/source, redistribution-compatible terms, collision/rig/door/rim/seat fitting, texture budgets and a matching reduced LOD; no unverified Sketchfab or Fab asset is imported by this change.
