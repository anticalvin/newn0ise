# Character R&D: finish the dormant nail-colour layer before exposing it

Audited main `4eaa800f4ed978a1f494e2fe2407241a130f7042`. **Feature gap, not a user-visible slider regression:** the existing native skin baker contains a nail-polish layer, but the current Figure source has no nail control. Do not expose or advertise it until it changes the correct anatomical surface.

## Reproduction

`src/skinlayers.js:227–228` mixes colour and roughness only when `nailMask` is positive. At line 249 the mask requires a surface normal dot product above .2 with a cached tip normal. The terminal-finger entries in `computeTips` at 267–272 initially get +Y and then are ALL reset to zero. Thus the dot product is identically zero for every normalized surface normal. Although the nearby comment promises toes, only terminal finger bones are actually added. The empty regex branch has no effect.

`nail-layer-probe.mjs` imports the actual skinlayer source with read-only instrumentation to expose the internal shader and computed tips. It uses the native packed morph weights, position composition, rest frame/inverse bind matrices, and shared body normals for six controlled synthetic adult fixtures (two base morph families, ages 25/45/65, neutral parameters). Four actual body-triangle barycentric points per triangle, common starting colour, exact before/after floating-point values. No user look, nude renders, browser/GPU, atlas bake/export performance or runtime mutation. The diagnostic uses separate instances, so its positive-control tip cache cannot contaminate the native comparison.

| Fixture | Within 10 mm of a finger tip | Pink changed | Cyan changed | Arbitrary +Y positive control |
|---|---:|---:|---:|---:|
| Male 25 | 3,722 | 0 | 0 | 1,764 |
| Male 45 | 4,082 | 0 | 0 | 1,910 |
| Male 65 | 4,604 | 0 | 0 | 2,022 |
| Female 25 | 5,194 | 0 | 0 | 1,956 |
| Female 45 | 5,164 | 0 | 0 | 2,014 |
| Female 65 | 5,154 | 0 | 0 | 2,056 |

All 642,144 actual body-surface samples: hot pink and cyan each **zero colour or roughness change**, including nearby samples; zero-opacity also exact. Each rig has ten finger and ten toe terminal bones; all ten cached normal vectors are zero and no toes are cached. An arbitrary +Y normal restores some colour to 11,722 samples across these fixtures, but **is only a positive control**, not a nail-bed fit. Its up-to-113.4/255 colour change and .62 roughness change confirm the existing blend is reachable. A zero vector, arbitrary global Y, a fixed 16 mm extension or accepting every adjacent surface are not anatomical solutions.

Re-run: `node nail-layer-probe.mjs /repo /repo/assets/human > observed.json`. Report includes SHA-1 Git blob identities; all 21 source/packed inputs were independently matched to main. Repeated output byte-identical SHA256 `e25e555436574947ceb97e533304f87d6d983bccdbd69370a3a960adc21ca5ee`.

## Implementation handoff

1. Identify/adapt authored actual nail-bed triangles or UV/material support using a curated, stable digit/side region map on the native base. Transfer that region through morphology rather than paint the whole fingertip. Finger pads, knuckles, palms and neighbouring digits are negative controls. Nail-bed orientation is digit-local (thumb differs), not fixed world Y. Handle both hands and toes explicitly; do not guess their visibility from a shoe category.
2. Retain the default clean/natural skin and add a bounded material finish (natural/satin/gloss, colour/opacity) only once positive coverage and no bleed are demonstrated. Keep separate optional hands and toes selection, presets/custom swatches, and explicit None. Preserve unrelated skin tint, pore finishes, skin gloss and tattoos. Respect garment coverage/body hiding. Don't silently activate stale ignored imported state merely because a dead layer starts working.
3. Verify all ten finger beds and all valid exposed toe beds across small/large adult hands, multiple skin tones and neutral/posed hands. Compare bright test swatches to None and opacity zero using UV ownership and rendered close-ups: no stain on pads, cuticles, nails of adjacent digits or glove/shoe geometry; naturally tapered edges, differentiated material roughness and no seams. Require actual scene and exported editable GLB and native project reopen checks; mandatory both Character and MZANZI paths including first-person neutral phone/hand previews. Preserve old clean looks and rapid-edit save correctness.

No production code or runtime changed in this R&D.
