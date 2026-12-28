# Character R&D — keep dental arches anatomically seated during expressions

**Priority: P1 appearance regression for the optional Teeth feature, implementation handoff only.** Baseline main `742528ad093ed548372cf76602a21fed990166c5`. No player/adult identity, save, source runtime or asset mutation. The actual native packed body and actual `createJewel` implementation were used; 32 exact source/asset blob hashes matched current main. The 14 controlled synthetic adult face states are not a substitute for full character renders.

## What is uncanny and why

`src/jewel.js` around 124 and 149–157 chooses upper and lower reference vertices via `nv(0,-1.1)` and `nv(0,-1.36)`, using the eye-normalized XY search rather than a validated upper/lower dental or jaw landmark. The generated upper arch is head-parented; the expression update translates it by the selected reference vertex's morph change. On several heads that reference moves with the lower opening of the mouth. Upper teeth should follow the upper jaw/head during ordinary expression deformation, not slide downward and backward with the lower opening. Otherwise the open mouth looks empty or the teeth move together in an uncanny way.

### Reproduction on the actual mesh

`teeth-anchor-probe.mjs` composes the actual packed morphs and five genuine expression presets (Neutral, Smile, Surprise, Kiss, Frown) at 14 adult states (male/female base, 25/45/65, four mouth width/lip variants each). It uses translation-only synthetic rest bone landmarks and a CPU depth raster of actual enamel and skin triangles at 0 and ±30 degrees; not lighting, full skin shader, animation or GPU browser proof. The independent repeat returned identical SHA256 `e4963c7befe9866ac1bc89e9ef5325477a532ba21d9f9dc8ebd83ec47058862f`.

| Controlled case | Upper arch movement, Surprise vs Neutral | Front visible enamel |
|--|--|--|
| 6/7 female-base states | Y −24.0 to −24.72 mm, Z −16.08 to −16.64 mm | 0 pixels; both obliques also 0 |
| Female 65-year control | Y +0.64 mm, Z 0 | 928 px |
| Seven male-base controls | Y 0, Z −2.24 to −2.40 mm | 72–260 px |

The selected female problematic upper base vertices are 493 / 523 / 494; the lower reference moves Y−22.88/Z−18.16 mm. The contrast is anatomy/anchor-dependent, not a universal issue on all heads.

A diagnostic (not proposed production fix) restores **only the upper arch** to the neutral world transform during Surprise. On the six problematic cases it restores 954–1176 front-visible pixels; age-65 control 928→956; male controls unchanged. A separate +100 mm forward positive control yields 2416–2518 pixels, confirming the diagnostic depth raster detects visibility. Actual `J.set(teeth.on=false)` removed both arch groups in 14/14 fixtures. No neutral sliver is classified as clipping by this probe; front pixel counts are not a universal beauty target. No skin/cavity semantic classification or physical model is implied.

## Suggested implementation and acceptance

1. Separate anatomically registered upper and lower dental anchors. Bind upper to a maxillary/head-frame reference, lower to jaw frame; support body/face morph fitting with correct anatomical reference and legitimate jaw motion. Do not move a rigid upper arch from an arbitrary nearby lip vertex. Preserve the existing optional teeth controls, individual size/spacing/tone, rest placement, and disabling.
2. Preserve all ordinary lip and skin shaders and other face controls. Do not apply a blanket freeze of the arch from the diagnostic; re-evaluate in genuine expressions, head turns, moving jaw, varying lip widths and volumes, and initial native exports.
3. Run the included probe on actual source and validate rest vs articulated 3D support explicitly; evaluate full GPU before/after from multiple angles with actual skin, cavity, lips and teeth. Check no upper arch drifts with lower mouth opening, lower arch tracks jaw as intended, no enamel cuts through lips/cheeks, and neutral/smile/open-mouth expressions remain believable across body types. No regression to teeth off/on or export/reopen.
4. Do not silently replace other contributors' Character updates. This is an R&D note; implementation and full preview acceptance remain with the active coding agent.

Probe: `node teeth-anchor-probe.mjs <checkout> <packed human asset directory> [fallback packed asset dir]`. Source/asset provenance and complete numerical results are in `teeth-anchor-observed.json`. Use licensed project-packed assets only.
