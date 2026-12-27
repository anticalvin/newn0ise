# Hair visual R&D — keep the clumps, fix the ends

**Priority:** after the current save/P0 reliability gate; independent, reversible Character/MZANZI appearance pass. **Do not implement this as a new hair system.** The creator specifically likes the new fuller hair and cohesive, naturally grouped curls. The defect is the flickery, angular or glitching bottom of some locks as Clumping increases. Preserve that look. Verify the report on the current game/editor first; the user's exact hairstyle, slider combination, camera and movement were not captured.

## 1. Read the existing implementation, not an old mockup

- [Pre-coverage midnight source, 27 Dec 2026 00:08 SAST, #544](https://github.com/anticalvin/newn0ise/blob/0a4ec5b9364eb68bdb0ce9e4a5325366c307dac8/src/hx/hair-gpu.js): `strand`, Catmull-Rom guide interpolation, ribbon projection, `build`, `sim`, `colours`.
- [Pre-fix source at 19:57 SAST, #567](https://github.com/anticalvin/newn0ise/blob/0a55d1c1f84bc549d293d1e5379ca411e646c5ce/src/hx/hair-gpu.js); [slider wiring](https://github.com/anticalvin/newn0ise/blob/0a55d1c1f84bc549d293d1e5379ca411e646c5ce/src/figure.js#L395-L407). The shader position/tangent/projection templates and original subdivision rule are identical at both points and in the tested combined build.
- [Merged appearance correction #579](https://github.com/anticalvin/newn0ise/pull/579): thicker strands, stronger dye-matched matte undercoat and face/ear protection. Read the latest main version of `src/hx/hair-gpu.js`, `src/hx/hairline.js`, `src/hairgen.js`, `src/human.js`, and the existing `tools/hair-geometry-preservation-test.mjs` and `tools/hair-root-coverage-test.mjs` before extending it. Preserve the new coverage and the original seeded guide geometry.

The Clumping slider changes a uniform that blends three neighbouring guides toward the primary guide and compresses offsets. It does not regrow the guides or change their simulation. Curl also changes the frequency/amplitude of the rendered wave, but the strip subdivision count is selected when the groom is built from nominal preset lengths. It is **not** recomputed for the current actual arc length and shortened wavelength as Curl increases. The implementation itself comments that roughly eight pieces per turn are needed to avoid zig-zag static. The ceiling currently leaves several styles materially below that threshold.

This sampling limitation is proven to predate the fuller coverage change (at least midnight, not an exact introduction date). The fuller ribbons can reveal aliasing that was less obvious previously; there is no evidence that #579 invented a new clump math or guide-physics defect.

## 2. Actual geometry and native shader evidence

R&D extracted the production `createGpuHair()` guide and instance buffers from the real mapped human mesh, neutral pose, seed 42, six preset styles (approximately 15–18k instanced followers per style). Native GLES3 transform feedback on Mesa/llvmpipe ran the actual `strand` shader for 490–597 sampled followers per style at original and dense draw resolutions. Same geometry, dye, roots, guide dynamics and clump/curl values; compared linear strip interpolation to an 8× sampled reference of the **same** shader. These are real geometry/graphics-stage measurements, not an in-game screenshot or a physical-GPU performance claim.

| Style | At high Clumping, default Curl: lower-tip p95 deviation | At high Clumping, max Curl (2.5): p95 / max | At max Curl: doubled lower-tip sampling p95 |
|---|---:|---:|---:|
| Long Curls | 1.51 mm | 8.39 / 13.96 mm | 2.20 mm |
| Afro | 0.70 mm | 4.00 / 5.96 mm | 1.02 mm |
| Twist Out | 0.79 mm | 4.48 / 7.26 mm | 1.15 mm |
| Curly Top (short) | 0.13 mm | 0.71 / 1.79 mm | 0.18 mm |
| High Curly Ponytail | 2.85 mm | 15.09 / 21.66 mm | 4.21 mm |

Deviation measured on the last 45% of each strand. For Long Curls, the longest actual guide has about 5.65 pieces/turn at default Curl and only 3.70 at max Curl; Afro about 5.45 → 3.57; Twist Out 5.38 → 3.53. Lower-half tessellation is therefore a well-supported fix for angular tip sampling. Coherent clumps can make the approximation visible at similar places on many fibres, but measured deviations are almost identical between low and high clumping for the same Curl. **Do not claim that clumping itself causes the reported temporal glitch.**

Potential separate defects, not covered by this repair:

- Screen-facing ribbons occasionally reverse their orientation in tight turns at all Clumping settings; check from front, back and side rather than changing a normal sign blindly. Genuine projected strip crossings exist, including on short curly presets.
- A fixed reference axis can become nearly parallel to a strand tangent on a gathered curly ponytail (163–169 near-tip inversions in the neutral fixture, also present at low clump). None were observed in the five other static scanned styles. Treat tightly tied hair separately; increasing resolution does not fix a frame singularity.
- Physics/contacts under head motion remain a separate real-world visual check. No proof yet that the user's exact moving ends problem is one of these other cases.

## 3. Recommended implementation contract — one narrow local change

The R&D prototype alters only the ribbon template and draw selection in `src/hx/hair-gpu.js`. It intentionally does not change `VERT`, `VMAIN`, `VPROJ`, groom generation, guide textures, root masks, clump uniforms or simulation.

1. Build two index ranges once on eligible long, free **curly/coily/afro** desktop strands. Range A is identical to the existing complete ribbon. B uses every original sample, keeps the upper half triangles exactly, and inserts one midpoint per existing segment in the lower half. Never re-sample the scalp or rebuild the hairstyle at a slider input. Keep the same vertex/instance attributes and guide texture; switch `setDrawRange` only.
2. Scope it to actual longest guide arc ≥10 cm, nontrivial curl amplitude (>2 mm) and under-eight pieces/turn using the measured guide arc and current period, allowing a conservative 18% frequency variation. Activate only when current Curl ≥1.25 or effective shader Clumping ≥0.72. These thresholds are prototype starting points, not immutable artistic policy. At ordinary Curl/default Clumping the original draw range stays active. Short/straight/wavy, tied/special styles, beard, brows, classic cards/Low and mobile retain the exact original route for this first pass. Do not overclaim that mobile or ponytails are fixed.
3. Keep the existing world/camera/quality visible-follower budgets. For desktop High the existing cap is about 850k **strand-segments** per color pass (two triangles per segment), Cinematic 1.15m; mobile 320k stays untouched. Dense range increases only the longitudinal segment count by up to approximately 50%, not all geometry or screen width. Clamp main and shadow instance counts to their existing segment budgets. Existing shadow fraction is about 30% desktop/22% mobile; verify the dense main and depth paths use the same selected index range. Preserve follower order and use existing LOD width compensation only when cap actually limits the count. **Never** globally increase minimum pixel width or strand thickness to hide missing samples.
4. Example High Long Curls: baseline 56-segment strips ×15,179 capped followers. Dense mode is 84 segments; at normal 50% portrait LOD it can keep the requested 7,590 follicles within budget. Extreme close-up caps at 10,119 followers ×84 ≤850,000 strand-segments; the established adaptive width policy can compensate for fewer visible followers. This is a workload cap, not verified frame rate. Measure before choosing to ship.
5. Do not change save state, hair styles, hairline, existing intentional parts, fades, bald options, or export representation. This is a renderer-quality option using existing state.

The original prototype passed three direct tests, including actual generated guide/follower buffer identity across changes, indexed original triangle preservation, seven hairstyle/mobile route checks, and main/shadow count bounds. It is a candidate for the coding agent to adapt against current main, not a deployed fix.

## 4. Visual review and release gates

Use matched A/B captures of the existing approved hair at locked lighting, seed, camera range, length, fullness and color; do not choose a different prettier hairstyle. Start with Long Curls, Afro and Twist Out, plus Curly Top (negative control), a tied ponytail, straight/wavy and Sienna/Jules (no changes expected). Test **both** basic and advanced Clumping controls only where appropriate; the older strand-builder path is different.

- Rotate front, rear, left/right profile, both 3/4 views, top and look from below at ends. Inspect at face close-up, chest-up and full-body distances. Record a short low-to-high Clumping sweep at default and maximum Curl, then reverse the sweep. Check for popping, stair-stepped ends, pinched loops, noisy/bright blocks, black teeth-like wedges, abruptly cut blunt tip bands, isolated overlong ribbons and background peeking through.
- Hold camera still during idle, then orbit slowly at a fixed radius. Then separately walk, run, turn, perform a hair flip and apply/release wind with fixed camera; inspect pose transitions with no camera movement. Repeat with a shorter and longer length. Distinguish dependence on camera orientation (ribbon), curl slider (tessellation), motion (solver/contact), lighting/shadows (render path), quality tier or rapid state change (lifecycle). A stable still frame is not sufficient for a temporal report.
- Inspect hair silhouette/coverage and clump shape at crown, temples, ears and nape. Roots, undercoat, follicle count/guide shape and selected color must remain as approved. No clipped ears/neck, no curls passing through head, shoulders or clothing, no new flying angular tails. If more sampling looks thicker simply because strips dominate pixels, reduce only the quality compromise in the capped draw path; do not over-widen physical strands. Default controls, hats, cards/Low, mobile and noneligible styles must match current baseline.
- Recreate exact native proof for eligible styles (same actual guide buffers and dense shader reference). Target ≥50% reduction in eligible long-style p95 tip deviation at strong Curl/Clumping, without a change in world-space guide centerline or original samples. Validate index counts and total active instance×segments independently for main and shadow. Profile identical camera movement, worst frame and GPU/CPU frame costs on a real desktop device; no budgeting claim substitutes for real-device QA. Explicitly report mobile as unchanged and tied curly as a separate issue.
- Run existing geometry preservation, root coverage, hair dynamics and Character boot tests. Especially retain Sienna's actual Low HairGroom geometry that was verified byte-for-byte after #579. Capture a single actual UI test saving/reopening the same look and checking no hair/clump settings are lost. Publish matched evidence rather than claiming every possible glitch is fixed.

### Transferable investigation artifacts

The optional source-only patch and focused probe are in [prototypes/](prototypes/), not active runtime files. Reconcile them with your current source, use a complete repo checkout for tests, and compare actual renders; do not blindly apply a historical patch. The local implementation agent owns development, test and publication.
