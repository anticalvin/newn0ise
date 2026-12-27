# Hairline halo and fine eyebrow art direction — current playtest
Source baseline: e74bc0b04cdbcc5852941e2523208436cf4389e7; user reports remaining white glow along hairline, brows a little thin, wants subtle control not heavy brows. Preserve the successful existing strand geometry, clump silhouette, ears, hair color, tattoo/save paths, and existing authored thin brows. This is an R&D handoff to the active local implementation agent, not a runtime patch.

## Hairline: distinguish pigment from a reflected rim
At src/portrait.js:163–175, root mask hz is remapped through smoothstep(.01,.98,hz) and then used for both pigment and rootCover. At :191 specularF90 is unattenuated until rootCover exceeds .2, while clearcoat is multiplied by (1-rootCover). This means a soft margin can remain glossy even though the interior roots are correctly matte. Analytical example with uScalp=1, no part/fade, st=.5, rf=0, roughness before root=.56:
| raw hz | rootCover | remaining clearcoat multiplier | F90 multiplier (root term only) | roughness |
|---:|---:|---:|---:|---:|
| .10 | .023 | .977 | 1.000 | .567 |
| .25 | .147 | .853 | 1.000 | .607 |
| .50 | .486 | .514 | .690 | .716 |
| .75 | .822 | .178 | .180 | .823 |
| .90 | .939 | .061 | .150 | .860 |

Calculated from the actual expression, not a rendered reproduction of the user's halo. Other likely contributors are strand rim/specular and alpha coverage in hair-gpu.js, ear-distance interpolation, intentional part/fade weakening, or HDR/exposure. Do not simply increase density or darken the entire scalp, hair, or forehead.

Capture same saved look, fixed geometry/seed/exposure at front, ±45°, profile, rear, crown, and ear closeups. Compare diffuse-only, direct specular/clearcoat, indirect environment/specular, hair only, and root-mask false-color; repeat neutral, bright rim warm/cool light plus in-game. A diffuse-only pale band implies coverage mismatch; a band visible only with gloss or directional lighting implies an edge specular issue. Check mobile/Low card path too: human.js:887–901 and skinlayers.js:152,184 differ from per-frame hair-gpu.js:440 and must not double-bake. Keep natural part and intentional shaved fade; protect bare forehead, ear helix and nape outside intended roots. If confirmed, separate localized root-boundary roughness/specular suppression from pigment coverage, with a narrow softly feathered transition (not a painted dark stripe) and test against original strands byte-exact in the same styles. Use existing orbit test and ear/nape handoff.

## Eyebrows
Current UI is Hair > Brows and lashes: Brow fullness .4–1.8, Brow thickness .6–1.6, Brow length .6–1.5, available with non-Low non-card mode (figure.js:393–398, :514). Defaults 1.0 currently. A subtle test for the user's taste is thickness 1.05–1.15 or fullness 1.05–1.15 independently, not both maxed. Thin should remain achievable. Ask the look owner before changing personal defaults; don't rewrite saved values.

hair-gpu.js:140–156 samples the smoothed authored alpha shape; thickness changes acceptance threshold (.27 at 1.0, .25 at 1.1) and :435 applies .72 * thickness to strand width. Fullness changes strand count (:432 default 900 desktop/620 mobile). Separate outline thickness, individual strand width and density if a small slider change has exaggerated effects. preserve fine taper at inner/outer brow, arch height, skin gaps, natural root direction; no blocky uniform filled rectangle, bridge joining both brows, detached highlights, or thicker eyelash. Test fine and thick authored brow styles on both rigs, hair and eyebrow color variants, expressions, explicit None. Low/card retains independent artist texture silhouette; if controls aren't supported in that renderer, disclose rather than silently ignore. Save/reload/import/undo and switching presets must preserve the user's selected values. Before/after renders from all angles under the same lights are the acceptance gate; source tests alone cannot establish that the halo is gone.
