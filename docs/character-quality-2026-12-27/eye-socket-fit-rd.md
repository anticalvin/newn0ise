# Character R&D: independent eye fitting and shape-aware eyelid closure

**Exact baseline:** `anticalvin/newn0ise` main `767f9ce798312a8f63ea5f608aeed1d1ce79eb45`, verified against the current repository ref, source blobs and all 63 packed morph-target blobs. This is new geometry/expression evidence, not another eye-material/catchlight audit. Read the earlier [eyes and skin lighting notes](eyes-skin-lighting-rd.md) for material behavior; keep that work separate.

## The two connected quality defects

1. **A changed socket silently changes the other eyeball.** The current fit averages both sockets and applies one scale to both eyeballs and their corneas. The unchanged side can grow or shrink by nearly 1 mm in radius and shift in depth even if that side's actual socket vertices, its eye bone and its inter-eye distance have not changed. This works against believable individual face proportions and natural asymmetry.
2. **Widened eyelids don't finish closing.** The normal, unedited adults' Blink and Wink geometry is good in this test. But changing the existing **Eye height / Eye opening** control to +0.8 (within its actual −1…1 range) leaves part of the globe exposed at a full Blink. This can read as an unnatural eye slit or unwanted bright eye surface even though the expression is supposed to close the eye. It is independent of the already documented glossy-eye materials.

Do not solve either by making the eyes uniformly smaller, changing the iris/skin/hair shader, or hiding the eye object for the last frame of a blink. This should be an anatomical fitting and expression problem.

## Exact source mechanism and the current entry point

- `src/human.js:651–667` — `ringOf` chooses actual rest-socket references; `eyeRatio()` measures each, then **sums the sides and divides by n**. `eyeScale()` combines that pooled ratio with interocular distance. `alignAttachments()` applies the same `k` to BOTH eyes and also changes their Z seating (`.0023*k - max(0,k-1)*.0135`), including each cornea child. `718–719` constructs the actual 13.5 mm radius globe and 13.75 mm radius shell (64 × 48 subdivisions).
- `human.js:107–109` creates hidden native `@L` and `@R` detail bindings from actual side-specific packed data. `src/identity.js:21–29` intentionally adds independent side values, including eye scale/eyelid features, to ordinary natural asymmetry. The controlled one-sided ±0.8 eye-scale cases below exercise these real native bindings to isolate the defect. **Current Face Sculpt explicitly presents linked sliders** (`src/facesculpt.js:120`); this is not a claim that it currently exposes a one-sided Eye size slider. Natural asymmetry already uses the real side-specific data.
- A normal user **can** reproduce the opening/closure problem: Character's Face section has **Eye height** (`src/figure.js:507`, `dslider` at 193) and Expression tiles including Blink at 505. Face Sculpt's Eyes region exposes **Eye opening** (`src/facesculpt.js:21–23`) and the actual Blink test expression at 128. Both route to the existing `eyes/eye-height1-decr-incr` detail and the real expression API. Test a high opening setting, not eye texture brightness.
- `src/human.js:722–744` — actual expression deltas are decoded from the packed canonical targets and expanded via the shared base-vertex map into relative display-mesh morph attributes. `expr()` sets those same weights on a shaped body and on barycentrically bound brows/lashes. `EXPRESSIONS.Blink` at 85 uses both closures at 1. There is no closure corrective relative to the newly widened shape. `874–882` composes the body/face targets before rebuilding; the globe seating uses those shaped positions, not the expression-deformed lid surface.

## Measured evidence from actual adult packed geometry

The accompanying `eye-socket-fit-probe.mjs` uses the exact current source `weights()`, `compose()`, rest-ring and eye-scale functions, `alignAttachments()`, `identityBase()`, real 63 packed target deltas, the production expression dictionaries and the actual Three.js sphere geometry. It reconstructs controlled male/female **age-25** body macro states at ordinary neutral average build (measured 1.7304 m and 1.5898 m), and tests natural seed-7 asymmetry, linked and isolated size/height changes. No personal avatar or claimed full Sienna/Jules render: height-lock and unrelated anatomy sculpt effects are intentionally off to isolate the eye mechanism.

The CPU depth probe rasterizes the actual morphed skin triangles and each fitted globe/cornea mesh, front-face culled, in a fixed 40 mm × 40 mm orthographic crop at front and ±35°. 160² samples (0.25 mm per pixel), a 0.02 mm depth lead threshold. It counts projected eye area in front of the nearest visible skin, not physical surface area, brightness, a medical fit measure, or a face screenshot. Core-eye visible area is the strongest geometric evidence; the transparent cornea shell's geometric coverage is not an assertion about its final shader opacity. The report does not infer penetration depth from a back-of-socket surface.

### A. Change LEFT size without changing RIGHT socket

Every controlled unilateral case has **zero changed opposite ring vertices, exactly unchanged IPD and zero opposite eye-bone center displacement**. Nonetheless the source moves the opposite globe.

| Actual adult state; change LEFT Eye size | RIGHT socket ring change | Current RIGHT globe radius | Radius delta | Test-only per-side radius delta |
|---|---:|---:|---:|---:|
| Male neutral | — | 13.757 mm | — | — |
| Male, left +0.8 | 0 vertices | 14.512 mm | +0.755 mm | 0 |
| Male, left −0.8 | 0 vertices | 12.965 mm | −0.791 mm | 0 |
| Female neutral | — | 13.745 mm | — | — |
| Female, left +0.8 | 0 vertices | 14.516 mm | +0.771 mm | 0 |
| Female, left −0.8 | 0 vertices | 12.931 mm | −0.814 mm | 0 |

Mirroring the isolated edit to RIGHT reproduces the same flaw on LEFT (not a one-sided model artifact). Opposite eye center also moves up to 0.640 mm due to the shared seating offset. All eight side/size combinations are asserted in the probe.

The unchanged-side visual mask is affected even in Neutral and Surprise. For example, the female right globe's frontal visible area is 143.625 mm² neutral, but 146.4375 mm² when the *left* size becomes large and 139.0 mm² when it becomes small. The corresponding cornea geometric area is 146.25 → 156.3125 / 140.125 mm². With a test-only per-side ring ratio and the otherwise unchanged existing head-scale/seat formula, **all opposite eye radius/center and projected core/cornea sample metrics exactly match the neutral control**, across both sides, both adult shapes, all tested angles and all four expressions.

The same source formula with independent ring ratios is nearly identical to the existing symmetric linked size control (no more than 0.003 mm difference in the measured radius for the linked large test). The ordinary natural-asymmetry seed 7 has genuinely unequal ring measurements; the current pooled globes remain equal. The diagnostic establishes that separating per-side influence is feasible, not that this simple formula is the final anatomical fit. In particular, raw IPD is not a reliable head-scale reference if eye-spacing itself is being edited; test those controls before choosing a final shared head calibration.

### B. Full Blink with the existing linked Eye height / Eye opening +0.8

Neutral, natural-asymmetry control and linked **Eye size** large control each close their core globe at full Blink in all three sampled angles. Do not break those working cases.

| State (actual linked eye opening) | Front visible core L / R (mm²) | Largest sampled oblique residual core (mm²) | Per-side globe fit alone |
|---|---:|---:|---|
| Male +0.8 | 5.9375 / 5.9375 | 6.8125 | Still visible |
| Female +0.8 | 14.0625 / 14.0625 | 15.75 | Still visible |
| Male natural-asym seed 7 +0.8 | 4.375 / 7.125 | 7.9375 | Still visible |
| Female natural-asym seed 7 +0.8 | 12.125 / 16.375 | 18.0625 | Still visible |

WinkL with an isolated opening leaves a similar exposed left globe and correctly leaves the right eye open. The diagnostic also tried a controlled **skin-only ablation**: at full Blink, cancel only the additional Eye opening shape contribution on vertices affected by the actual selected closure morph, preserving the fitted globe, other shape deltas and other eye. This moves at most 113 unique packed vertices bilaterally (57 for a single eye), maximum 2.4 mm. It reduces the simple linked adult front cases to zero visible core and the worst oblique case to 0.25 mm²; the natural-asym female's worst sampled residual is 1 mm². The unselected WinkL right eye's projected core remains *exactly* unchanged across all angles. This isolates a shape/closure mismatch, not a lighting illusion or a need to shrink/hide the sphere.

**The ablation is not a shippable corrective:** subtracting the opening delta at full Blink can erase intended eyelid shape or change seam continuity. The proper implementation should compute a fitted closure using current lid geometry and maintain expression quality; use the ablation as an existence proof and acceptance anchor, not a blanket revert of user morphs.

## Proposed implementation contract for the local agent

1. **Separate physical eye fit from shape and expression.** Keep actual rest bone seating. Use a stable head-size basis, determine each globe's neutral size/seating from its own local socket and supported eye-size choice, and preserve the intentional asymmetry. The cornea child follows the same globe transform. Independent socket edits must not alter the other globe. Calibrate against working bilateral/symmetric defaults; no global eye darkening, new duplicate eyeball meshes, or changes to eye textures/iris/look.
2. **Do not conflate eye opening with globe scaling.** Separate the lid aperture controls (height, corner, fold) from actual globe-size/head-size scaling as feasible with the current model. Existing socket sampling is a useful starting point but can confuse eye spacing, aperture and volume. Fit to actual stable eye-socket/eye-bone landmarks, not screen-space heuristics. Preserve gaze direction, nose/temple shape, and chosen skin/hair.
3. **Shape-aware eyelid closure:** on a shape rebuild, derive per-side upper/lower lid rim/reference curves from stable packed topology; retain the existing canonical closure morph as baseline, then add a bounded localized correction for the actual shaped rim and globe at full closure. Ensure upper/lower lid surfaces meet smoothly on the current globe without interpenetrating, creating holes or making the lid disappear from profile. Interpolate smoothly through partial closure, support single-eye winks independently, and avoid remeshing or unconstrained vertex moves every frame. Preserve open-state eyelid proportions. The existing `proxyMorphs` path for brows/lashes needs the same corrected relative target so lashes ride the actual lid; no separate flickering decal.
4. **Same persisted look/export:** no new character save format. Compute derived eye attachment and shape-dependent morph geometry from existing saved state, shared Character/MZANZI builders and their actual export/runtime paths. Correct eye fitting first or independently; do not checkpoint user progress or touch gameplay. Earlier shader gloss/eye catchlight work is complementary, not a justification to change physical shape globally.

## Acceptance

- Negative controls: actual adult defaults and linked Eye size edits preserve their good full-Blink/Neutral/Surprise results. One-side socket edits ±0.8 retain an unchanged opposite globe/seat and no opposite-eye pixel-mask changes. Mirror test L/R, natural asymmetry, eyes spacing, lid height and other supported head morphology across Sienna/Jules and several adult bases; do not impose equal left/right eyes on intentionally asymmetric characters.
- Actual linked Eye height/Eye opening 0 and +0.8, plus asym combinations: neutral aperture remains recognizably the chosen shape, full Blink and single Wink close at front and ±35°/profile without an exposed core slit. Test partial closure, 0→1→0 quickly and in live blink animation: no abrupt shrinking, body jumps, overly white lid edges, invisible lashes, or geometry poking through the lid.
- Fixed camera/light and actual visible close-ups on adult clothed characters, mixed skin tones and normal walking scale, low/high/cinematic quality and the shared MZANZI character path. Inspect eye material/gloss separately (the current CPU geometry probe proves neither the lighting appearance nor high-tier shader fidelity). Preserve ordinary iris color/pupil controls/heterochromia and actual intentional asymmetry.
- Test export and native reopen: relative eyelid expression targets retain corrected shape, the actual eye geometry follows the same rest rig, no broken GLB or saved identity change. No appearance regression to existing hair, beard, lips, skin or accessories. Measure before/after CPU/interactive perf on the real builder, not this minimal probe.

## Reproduce

At the stated source version in an ordinary repository checkout with installed project dependencies:

```sh
node docs/character-quality-2026-12-27/eye-socket-fit-probe.mjs . assets/human --summary > eye-socket-fit-observed.json
# Remove --summary to emit the complete per-expression/angle pixel and geometry metric report.
# For a sparse checkout, pass a folder containing human.json, human.bin and the selected t/*.bin targets.
# --list-targets outputs only the exact 63 files required for this probe.
```

The numerical summary records source and asset git blob SHA-1 values, all 20 adult case metrics, both-eye before/candidate sampled areas in angle order [front, +35°, −35°], and localized closure-ablation controls. The probe uses exact extracted source fitting/composition functions and actual triangle data, not an approximate mesh or synthetic eyelid. It asserts the currently broken behavior to establish the baseline; invert those assertions into release regression gates after implementing the scoped fix. This is documentation and reproducible geometry evidence only, with no runtime changes or personal character data.
