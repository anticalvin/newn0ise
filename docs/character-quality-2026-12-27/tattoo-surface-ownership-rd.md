# Character R&D: tattoos need anatomical surface ownership

**Verified against main `521700445da533c2bff6f9670da21d3e31a4478a` (2026-12-28).** This is a fresh diagnostic for the implementation agent, not a runtime change or a claim about the live game. It builds on the existing [skin and mark interaction roadmap](character-interaction-customization-roadmap.md) without duplicating its tattoo UI, image-cache, opacity/color/offset or skin-performance work. The user likes the working tattoos and wants them to stay realistic and editable. Protect that baseline.

## What looks wrong and why it matters

A tattoo placed on the arm should not print a second fragment onto the ribs just because they pass close to the arm, and a **Full torso** mark should not continue onto the thighs by default. The current placement labels express a target body part, but the shader only knows a spatial projector. This means the same ink stencil can be stamped at full contrast onto a different body part. Outfit/body masking can conceal the unwanted copy rather than fix it; when a differently cut outfit exposes that region, the copy remains in the skin atlas. It is not a texture-resolution problem and should not be addressed by lowering opacity globally.

### Reproduction from the exact current source

- `src/figure.js:553–557` — ordinary Tattoo place / Design / Add creates `{place, design, color:'#15171c', opacity:.9, scale:1, rot:0, dx:0, dy:0}`. The probe uses these exact values (one layer), not an extreme imported scale.
- `src/skinlayers.js:40–66` — placement IDs carry bone axes or a plane/face definition, but no anatomical membership. At 139–149 the shader creates distance, angular and size parameters. The full torso plane is a 62 cm design centered from `spine03`; upper-arm placements are 20 cm wrapped designs.
- `src/skinlayers.js:229–246` — plane placement checks enclosing sphere and surface-facing normal; cylinder placement tests distance to the bone axis (`.008–.16` m), then angle and along-axis offsets. These tests cannot tell a nearby torso from the arm. The comment suggesting hand-only filtering at 233 has an empty body. The final ink calculation at 243–246 multiplies only stencil alpha, chosen opacity and stencil edge fade; it has no body-region factor.
- `src/skinlayers.js:111–119,293–300` — the bake intentionally uses the full mesh's correct UV triangle and already computes barycentric weights, world-in-character positions and blended normals. Region ownership can be interpolated at that exact existing step, rather than building a second texture system or masking whichever garment happens to be visible. `src/human.js:181` exposes skinIndex/skinWeight; `269–288` reconstructs shared-base normals, ground offset and rest bone positions.

The source also gives a strong cause for **left/right placement inconsistency**: the wrapped projector builds `u = cross(axis, +Z)` at 146, then a side correction at 147 is multiplied by zero, so `dx=0` selects different anatomical sides. On the symmetric packed rest mesh the upper-arm axis X values are +.63802 and −.63802, but zero-angle U is `[-.77001,-.63804,0]` (L) versus `[-.77001,+.63804,0]` (R). Projected onto the horizontal direction toward the torso, the dot is +.77001 on L and −.77001 on R: default left ink starts toward the torso while default right ink starts away. Full-arm similarly +.72754/−.72754. Thigh and full-leg pairs also have opposite sign. That is an orientation problem in addition to ownership, not evidence that skin shapes themselves are asymmetric.

## Actual measured evidence

`tattoo-surface-ownership-probe.mjs` serves the exact current skinlayer module with **only** a scratch diagnostic accessor to the existing private shader. Its source and actual CC0 packed human files have verified git blob hashes. It runs in local Chromium with real Canvas-built native artwork, not a synthetic rectangle or reimplementation of ink sampling. It uses the packed 14,517 display vertices and 26,756 body triangles, reconstructs the exact source rest positions/shared normals, and samples each triangle at four barycentric points (107,024 samples). Packed skin weights determine high-confidence region membership (≥90% aggregate weight on that region's bones). Mixed-joint samples remain a deliberately separate category; no body-region classification by guessed screen-space X/Y.

This is **a bind-space color/roughness shader sampling diagnostic**, not a full morphed character browser screenshot, pose test or dressed game render. The table approximates shaded surface area in cm² by assigning 1/4 of triangle area to each sample with maximum RGB channel change ≥3; it is not exact UV-pixel coverage. The baseline color samples are constant for reproducibility, non-tattoo procedural detail is held fixed. The source base's dimensions are used, not a player's character. No user files, avatar exports or body imagery.

| Default placement / design | Strongly intended area (estimated cm²) | Strongly unintended area (estimated cm²) | Important control |
|---|---:|---:|---|
| Full torso / mandala | 506.92 torso | **170.86 both legs** (86.95 R + 83.91 L; 211 samples) | Full torso / band has no strongly unrelated samples |
| Full torso / lines | 191.61 torso | **114.42 legs**, plus 11.30 arms | Mixed joint samples separate |
| Upper arm left / mandala | 114.88 left arm | **65.02 torso** (133 samples) | Same right-arm design: 111.92 right arm, **zero** strongly unrelated samples |
| Upper arm left / band | 51.99 left arm | **19.56 torso** (38 samples) | Right-arm band: 39.22 right arm, zero strongly unrelated |
| Full arm left / mandala | 520.84 left arm | **80.97 torso** (186 samples) | Right: 485.64 right arm, zero strongly unrelated |
| Chest / mandala | 267.18 torso | 0 | Negative control |
| Upper back / mandala | 304.58 torso | 0 | Negative control |
| Forearm left/right / band | 32.98 / 25.49 respective arm | 0 / 0 | Paired negative controls |

The strongest incorrectly colored samples are not faint edge noise. On both unwanted thigh regions, and on the unrelated torso sample of the upper-arm-left design, the production shader transforms RGB `[180,140,110]` to `[49.698,43.574,42.068]` — exactly the same maximum darkening (130.302 in red) as the fully inked intended samples. On the left upper-arm band sample, the packed torso-bone confidence is 0.94353 (triangle 20587); Full torso / mandala has strong leg samples of 0.94196 L and 0.94824 R (triangles 21320, 7992). The actual **0 opacity** control produces zero color or roughness differences across all 107,024 samples.

The probe checks 24 existing placements × 7 real built-in designs = 168 cases. 38 have at least one strongly unrelated-region sample. Do not report all 38 as user-visible bugs indiscriminately: shoulder/mixed-art boundaries need author judgement. The clearly named torso-to-legs and upper-arm-to-torso projections above are actionable reproduction cases now.

## Bounded candidate diagnostic, not a production patch

Use a continuous ownership mask based on the known skin weights, not a hard side-X cutoff or a global ink-radius reduction:

1. Compute per-base/display-vertex broad region ownership (left/right arm including shoulder, left/right leg, torso, neck, head), sum skin weights per semantic bone group and interpolate those values with the same UV triangle barycentrics as position. Resolve any seam duplicates consistently from the base-vertex map. Precompute fields and only evaluate a placement's relevant field; do not loop every skeleton bone for every texel.
2. Each placement gets an explicitly authored support field: torso/ribs/chest/back → torso; arm/shoulder/forearm/hand → appropriate local regions/sides; leg → corresponding limb. Extend to finer subregions or actual mesh surface anchors where hand/forearm or calf boundaries need them. Preserve broad shoulder transitions/full-sleeve art rather than force every stencil into a tiny patch. If the user intentionally wants composition across several body parts, make that an explicit supported multi-region placement, not accidental leakage.
3. Multiply the actual stencil alpha and roughness blend by a smooth region weight. A test-only `smoothstep(.1,.9, targetWeight)` left **all** high-confidence intended ink deltas exactly unchanged across 168 one-layer tests and removed every high-confidence unintended-region sample. It preserves mixed-transition samples rather than simply deleting all of them. Because tattoo pigment is the final linear blend in this controlled one-layer case, the probe isolates the effect by multiplying the measured source delta; this is not a full baked-atlas implementation. More than one tattoo, lighting, posed/morphed bodies, texture dilation and real render acceptance remain to be tested.

| Case | Strong intended before → candidate (cm²) | Strong unrelated before → candidate (cm²) | Mixed-region area above threshold before → candidate (cm²) |
|---|---:|---:|---:|
| Full torso / mandala | 506.92 → 506.92 | 170.86 → 0 | 276.41 → 238.90 |
| Full torso / lines | 191.61 → 191.61 | 125.72 → 0 | 100.62 → 88.90 |
| Upper arm L / mandala | 114.88 → 114.88 | 65.02 → 0 | 36.59 → 25.48 |
| Upper arm R / mandala | 111.92 → 111.92 | 0 → 0 | 0 → 0 |
| Full arm L / mandala | 520.84 → 520.84 | 80.97 → 0 | 130.16 → 109.77 |
| Full arm R / mandala | 485.64 → 485.64 | 0 → 0 | 48.34 → 48.34 |
| Full torso / band (negative control) | 150.98 → 150.98 | 0 → 0 | 84.93 → 84.93 |

The mixed-zone reduction is **not proof all removed edge ink was invalid**. It indicates the authoring tradeoff: a full sleeve that intentionally crosses a shoulder/torso blend, or a torso piece designed to run onto the waist, needs an authored falloff/allowed region. Keep the proven intended core, compare exact image edge continuity on both sides, and tune the semantic bounds per preset before accepting a production mask. This is a starting point for the local visual implementation agent, not permission to blanket-crop previously valid tattoos.

4. Reconcile angular facing separately. Define a stable anatomical zero direction (e.g. user-facing front or explicitly outward, projected perpendicular to the bone axis) and a handedness-aware stencil frame. Make mirrored left/right placement comparisons at matching body parts. Do not blindly multiply existing saved `dx` by −1 or flip asymmetric text; keep their orientation/mirror contract and version/migrate existing intentional placement if needed. Do not fix this by mirroring the complete texture atlas.
5. Keep existing `S.tattoos` data, chosen color/opacity, exact design masks, UV raster, full-index source and seam dilation. No change to geometry, outfit/body hiding, hair, nails, eye/lip/skin shaders, or character saves. This is a surface-pigment fix; save/reopen and export must use the same ownership behavior as the preview. Respect existing native look and local image privacy.

## Acceptance required before release

- Start with the exact default figure Add values and the above left/right paired cases. Capture numeric region-mask and actual pixel-level atlas comparisons; **Full torso** must not color strongly leg-owned areas unless explicitly designed to do so. Default arm art should stay on that arm. Control cases (chest/back mandala, both forearm bands, opacity zero) must not regress. Preserve intended-core dye strength/geometry; inspect the continuous edges through shoulders and near wrists/waist, not merely the absence of unwanted ink.
- Render clothed adult Sienna, Jules and a second broad/narrow adult body-shape pair (normal skin tones, sleeveless tops and ordinary shorts where appropriate; no explicit anatomy screenshots). Same orbit/cameras in standalone and MZANZI, rest and motion poses, zoom/high-quality and ordinary game distance. A sleeve appears as continuous ink on skin, never a floating decal; normal garments occlude the baked skin and exposed regions do not acquire copies. Keep skin-tint/pore behavior and existing tattoos that were already correctly placed.
- Test paired front/outside facing and explicit user rotation/offset/mirror. On a symmetrical reference mesh, matching left/right paired positions should have congruent local directions; do not assert exact same artwork for naturally asymmetric body shapes. User's intentional legacy orientation can be preserved with a versioned mapping. Text remains legible and not automatically mirrored.
- Check seam continuity for duplicate UV vertices, 1024/2048 atlas output, no-ink opacity zero, multiple overlapping marks and recolor/opacity edit. No needless full-body rebuild or extra GPU object. Compare identical final bake against normal shader/export path and avoid stale atlas output. A save after direct edits, native reload, Character-to-MZANZI handoff and GLB export must preserve the selected mark.
- Keep this scoped to tattoo placement; the earlier UI/direct-position/faster-bake notes are complementary and should not be implemented again here.

## Reproduce

At the stated source version (assuming ordinary repo dependencies installed and a supported Chrome path):

```sh
CHROME=/path/to/chrome node docs/character-quality-2026-12-27/tattoo-surface-ownership-probe.mjs . > tattoo-surface-ownership-observed.json
```

If using a sparse checkout, supply a second argument for the local folder containing the authorized repository's `human.json` and `human.bin`. The committed numerical report includes actual source/asset blob hashes, measurements for every tested default combination, specific triangle probes and the feasibility mask comparison. It asserts current bad behavior so it is expected to fail after a successful implementation; invert the leak assertions into regression gates, keep negative controls, and re-measure real baked visual output. The probe uses a fresh local browser, blocks external URLs, and publishes no user data or body images.
