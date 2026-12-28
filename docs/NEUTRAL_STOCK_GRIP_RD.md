# Native stock-character neutral handset preview R&D

**Standalone technical/visual proof, no production behavior change.** This extends the optional neutral-study bench beyond its deliberately stylized capsule arm. The experiment loads the actual stock Sienna and Jules character recipes, existing rig/garments/texture bakes and ordinary existing phone grip extraction. It is not a new gameplay mechanic, authentic device UI, live camera, real person/user look, full-body first-person animation, hand IK, collision solver or visual final. No account, saved character or project, persistent storage or game state is opened.

## Reproduce on an exact checkout

The measured source baseline is `83ec05a4cee22e21800986a135acbcc976bce56b`. Use installed n0ise dependencies, the complete committed `assets/human/` tree, a local Playwright module and actual Chromium executable (not a non-working wrapper). Asset access is a local read-only HTTP endpoint. The diagnostic runs each stock recipe in a separate browser context, renders with WebGL 2 through Chromium/SwiftShader, and writes reports/screenshots to an explicit local output directory. The asset list in the JSON records the Git-blob SHA-1 (including the Git blob header, not ordinary file SHA-1) of each requested asset. In this run all 134 matched the source commit. No external HTTPS requests occurred, no missing asset requests, no console/page errors and zero local or session storage keys. No deployment or browser quality parity is claimed.

```sh
npm ci
PLAYWRIGHT_MODULE=playwright CHROME=/absolute/path/to/chromium \
  N0_STOCK_EVIDENCE=/tmp/n0-stock-grip \
  node tools/neutral-stock-grip-probe.cjs
```

`N0_STOCK_ASSETS` optionally points to a verified local copy of `assets/human/`, never an arbitrary remote service. It is useful for a pinned subset in a resource-limited environment. The source files used here were individually verified against the baseline:

| Source | Git blob |
|---|---|
| src/human.js | 9a25293986752392133f3fc04bd517c398fd5d85 |
| src/matclone.js | c3715747c1123a9a0882eb212f1284627ae211f0 |
| src/core/phone/grip.js | cc16fb39f993ed46e79cf2aa929201281d6dfb68 |
| src/neutral-study.js | f51495f07e467d88d16331257f1dcd764dfdc714 |
| ui/mzanzi-presets.js | b80db7a2775b1084dfbeb01d53b48356edfecf44 |
| src/core/device.js | a9bb21f2d899c3a72634a2c8011866d2be3c1ba2 |
| src/core/builderchars.js | 879c6d3e17c7704a93774b776966bf23199373f0 |

The experiment is consciously run at the existing **Low** renderer tier: source native geometry and baked textures, not High/Cinematic hair or skin fidelity. No sculpting or altering the underlying look. The static original display art is merely an offline graphical placeholder. The handset shell dimensions, rounding, and back-bump envelope match the existing ordinary Device geometry; live rendering/input of the Device are intentionally not included. The stock creation validates the rig, and the fixture fails if any selected garment mesh or visible map is missing. Sienna uses the stock fisherman sweater and trousers; Jules uses the stock crew T-shirt and hooded sweat jacket with trousers. The stock source does not specify shoes for Jules; the render faithfully shows that instead of substituting a look.

## What worked

| Exact measured characteristic | Sienna | Jules |
|---|---:|---:|
| Rig validation | pass, 163 bones | pass, 163 bones |
| Native stature | 1.660 m | 1.810 m |
| Source wrist-to-middle-knuckle | 95.96 mm | 116.64 mm |
| Existing grip normalization | 0.95870× | 0.78877× |
| Actual extracted skin | 2,084 vertices / 3,660 triangles | 2,084 vertices / 3,660 triangles |
| Actual extracted sleeve | 298 vertices / 497 triangles | 1,625 vertices / 1,869 triangles |
| Native mapped skin/sleeve | yes, yes | yes, yes |
| Actual front display vertex intrusion | 0 | 0 |
| Existing `covers` metric | 0 m | 0 m |
| Strict case-envelope skin vertex count | 104 | 105 |
| Closest exterior rear skin vertex | 0.0895 mm | 0.0428 mm |

This is authentic generated hand and sleeve geometry from both stock body types. The clipped sleeve root must still be kept out of camera view or extended by a truly continuous posed arm. An isolated rigid lift / hold / lower uses 6 authored keys over 1,800 ms in the versioned neutral-study clip. Since the baked grip is already static, the entire handset/hand/sleeve fixture travels together, with empty live skeleton pose/contact channels. It is **not** an arm retarget or full-rig pose study. Forward and reverse samples were identical; the first and final frame pixels matched by PNG hash for each character. The fixture checks source and cloned-rig geometry, transforms, materials and inverse binds throughout rendering to guard against edit contamination.

## Source-proven quality gaps and clone requirements

1. **Normalizing away body variation:** `gripHand` scales each source adult hand to the same 92 mm wrist-to-middle-knuckle distance. The hand's marker exactly matches the authored nominal knuckle target at [0.012, -0.032, -0.0315] m in both recipes; normalized wrist [0.05085625,-0.1152634,-0.02687426] m also matches. This is why a generic contact test can look correct even when the physical hand size is being reduced significantly. A stock adaptive fit should preserve body scale or explicitly expose a visual normalization choice, and then solve an ordinary phone contact in that real size as a separate study.
2. **Clone ownership:** Three's plain SkeletonUtils clone shares the bone-inverse array, its matrices, and materials on both genuine native body meshes. Plain material.clone() loses the skin shader. The experiment instead follows existing `src/core/builderchars.js:79-82`: own geometries, copy each inverse matrix, and use existing `cloneMaterial` to preserve known skin and garment hooks. The optional phase6 study's generic `cloneOwned` should gain a carefully verified stock-rig adapter before accepting Character rigs, not silently share bind data. Do not dispose shared source textures. The probe verified independent inverse arrays and unchanged source/stock clone at every frame.
3. **Baked grip material mismatch:** Native stock clone keeps source `skinU` and `cloth` shader properties and loaded UV maps. But the current static grip extraction retains positions/normals/UVs/index, not `skinZone` or the shader hooks; its material is a plain clone. This is independently demonstrated on both native skin and garment meshes. In a later neutral-only pipeline, preserve all shader-required attributes and material clone contracts while remapping indices, and test exact native skin/garment appearance rather than assuming map presence is sufficient. The observed stock grips remain Low-tier mapped geometry, not High/Cinematic quality.
4. **Static collision limits:** The existing `covers()` test detects projected screen intrusion, not whether skin penetrates the actual case. The separate geometry probe tests vertices in the un-beveled rounded handset slab, excluding a 0.4 mm boundary margin, and counts points in front of the screen plane inside the display rectangle. It ignores triangle crossings, force, bevel/camera bump and self-intersection. Near rear / side points are distance candidates, not solved contact forces. Therefore 0 display-front vertices does not certify a collision-safe grip; nonzero strict interior skin vertices are a concrete fit issue.

## Bounded reversible shell-placement A/B

The probe independently tried 24 handset-shell translations from +0.25 to +6 mm along its own display normal, leaving the hand, sleeve, bones and all shader data untouched. Candidate filter: zero display-front vertices, fewer strict interior vertices, at least three skin vertices near the rear and near the side (within 1.5 mm), and the closest exterior rear point below 0.3 mm. It selects the smallest strict interior count, then greatest near-rear count, then smallest displacement. This is a deliberately bounded **geometric placement experiment**, not automatic contact authoring.

Both recipes chose +6 mm (the maximum allowed sweep, so not a proven optimum):

| Vertex / depth proxy | Sienna original → +6 mm | Jules original → +6 mm |
|---|---:|---:|
| Front display crossing vertices | 0 → 0 | 0 → 0 |
| Strict interior skin vertices | 104 → 8 | 105 → 6 |
| Max strict interior vertex depth | 4.23 → 1.83 mm | 4.22 → 1.43 mm |
| Near exterior rear vertices | 17 → 21 | 18 → 20 |
| Near exterior side vertices | 3 → 6 | 5 → 9 |
| Closest exterior rear skin vertex | 0.090 → 0.124 mm | 0.043 → 0.197 mm |

The rear, side and hero A/B images have fixed camera and lighting; a further front pair is provided. The phone remains visibly held near the hand and the rear silhouette is slightly clearer. The side views reveal that the prop still needs a better fitted palm/thumb/finger contact shape, not simply a larger gap or progressively moving the box away. The numerical reduction does **not** certify no intersection because the remaining interior vertices are nonzero and some triangle crossings can be missed. The revised candidate uses the same actual source skin/sleeve geometry and does not change the runtime grip constants. A/B renders show the visual change to handset placement only.

All 26 screenshots (13 per stock recipe) are generated by the included diagnostic; the exact observed JSON, including 24 placement candidates per character, actual source and clone material/geometry counts, screen/body metrics, per-frame hashes, asset Git hashes and browser isolation checks, is companion evidence in [neutral-stock-grip-report.json](neutral-stock-grip-report.json). The screenshots are emitted into the chosen local evidence directory; the checked-in report is small and reproducible rather than duplicating the image set.

## What is needed before integrating this into a real stock preview

- Reuse the owned stock-rig adapter; keep live Character Builder saves, game input and cameras outside the study. Render from temporary cloned data only.
- Retain full native material contract and verify skin and sleeve appearance under consistent light, then compare higher supported render tiers where available. Inspect images from every relevant angle instead of using a single flattering screenshot.
- Keep the ordinary handset rigid, vary adult hand geometry and preserved body dimensions independently, place support surfaces intentionally, and test actual triangle/solid clearance with bounded contact tolerances. Add a full-rig named-pose clip only after confirming the wrist/body/sleeve and handset can agree without interpenetration.
- Keep explicit opt-in local import/export semantics. No gameplay or existing editor changes follow from this experiment alone.
