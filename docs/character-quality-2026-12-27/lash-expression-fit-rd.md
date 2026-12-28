# Eyelash length and expression support must share the same geometry contract

28 December 2026, current main 8fad91bd092d33e77042e68f54534c360664502b. A new measured Character R&D note for the active implementation agent. This is separate from the earlier eye-socket closure/globe and delayed slider state investigations. Preserve the eye shader, natural lash shape, brow controls, scalp, portrait quality and saved settings.

## What we can actually demonstrate

Native Human proxyUpdate first maps authored lashes to the morphed body, then independently shortens or lengthens every fitted vertex toward the nearest eligible UV-expanded skin vertex. The upper-half factor is lashLen, the lower-half factor is half of lashLen; the nearest anchor and factor determine actual neutral output. Native proxyMorphs generates expression deltas based on the ORIGINAL barycentric authored attachment, without accounting for the local anchor or scale added by proxyUpdate. These two affine operations therefore have different ownership. This is not a claim that every blink visibly clips or that the source lash photo is flawed.

The diagnostic executes the exact actual proxyUpdate and proxyMorphs on the 250-vertex packed eyelashes02 source and real body morph geometry, with actual source weights/compose and two packed eye closure targets. Six adult base shapes (male/female 25,45,65) plus four unilateral eye-scale +.8 controls; five adjustable lengths × four expressions (neutral, left-only, right-only, both blink) = 200 cases. All 250 native lash vertices chose a nearby support anchor in every fixture. For each, the source rest fit was matched exactly (within 0.2 μm) against the native nearest-anchor formula.

Let original proxy displacement under expression be D and the selected local support anchor displacement be L. With actual rest geometry R = A + f(P−A), a consistent fixed-anchor differential is fD+(1−f)L. Native expression path applies D instead. The test compares these two actual-position trajectories, without moving the eyes or body. Fixed anchor is a diagnostic, not a claim that the nearest-vertex rule itself is anatomical or a final solution.

| Lash length | Max native-vs-anchor trajectory mismatch across ten both-blink cases | p95 range | Vertices >2mm |
|---|---:|---:|---:|
| .25 | 11.931 mm | 10.555–10.778 mm | 84–95 |
| .40 (default male) | 9.545 mm | 8.444–8.623 mm | 76–88 |
| .50 (default female) | 7.954 mm | 7.037–7.185 mm | 74–84 |
| 1.00 | 1.956–2.547 mm | .700–1.202 mm | 0–4 |
| 1.40 | 6.363 mm | 5.629–5.748 mm | 62–72 |

All 50 neutral comparisons exactly zero. At length 1, upper-half factor=1, but lower-half remains .5, so a nonzero total is expected. The comparisons do not assess texture alpha, head bone skinning during animation, camera visibility, or actual eyelid intersection; a textured/posed full render is required before reporting visible improvement. The magnitude is large enough to prioritize an orbit-view regression check at default and extreme lengths.

## Source and implementation

- src/human.js:490–503 binds rest proxy to target shape. Lines 558–562 compute nearest anchor in the current body shape, filter by a broad eye-region AABB, and change eyelash positions; they do not persist the anchor/differential.
- src/human.js:732–743 generates the per-proxy morph buffers from original barycentric blend, then sets expression influence identically to the body. Native eyebrow path is not changed.
- src/figure.js:418 exposes lengths .25–1.4 with defaults .4/.5, so this is a normal exposed range and not contrived extreme morph data alone.

Refactor the actual fit into per-vertex support metadata (prefer stable local eyelid surface barycentric anchor, upper/lower and per-side ownership, no cross-eye assignment). Preserve natural authored tangent/curvature and trimmed lash tips; independently evaluate the anchor at each blink so the root and shortened tip follow the same moving lid. A local linear blend of D and actual anchor delta is a numerical first test, not an anatomical implementation. If anchors need to be recalculated as facial anatomy changes, invalidate expression buffers together with the refit and publish one revision-owned result. Preserve exact neutral positions unless specific geometry quality review requires a change; avoid altering eyebrows, skin, iris/sclera or hair. Do not force longer lashes to fix a short-lash motion mismatch.

Acceptance: visual orbit front/45°/profile at neutral, left blink, right blink, both blink half and full, default and extremes, varied adult faces, High and Low/card tiers, in Character and MZANZI. Inspect the eyelashes rubbing through the lids/skin, detachment, crossing opposite eye, wispy silhouette, texture alpha and blink closure. Check same input before/after for preserved neutral geometry, no changed eye shape or opposite-side motion, stable attached roots, no pose-switch/undo/reload regression. Independently measure lid-to-lash root distances in actual posed geometry; do not use the diagnostic zero alone as a visual acceptance claim.

Run from checkout with Three installed and packed assets available:

    node docs/character-quality-2026-12-27/lash-expression-fit-probe.mjs /path/to/repo /path/to/repo/assets/human

Actual current source and 21 packed assets have exact Git blob hashes. Repeat JSON SHA-256 7afc5d08d9e19910d4df441ff03adfe8aeccc9c492cf575281091af714a0fbec. No real person/look data, no runtime edits, no public GPU or hardware device test.
