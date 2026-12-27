# Character R&D · isolate legacy moving-hair scalp coverage from ear clearance

**Baseline:** main c35f7d72a20727c1110f1610c74cf2c123e35755, Character and Studio bundles unchanged from the prior tested graphics release. This is an implementation-agent handoff, not a runtime patch. The user likes the newer groom silhouettes and wants denser roots and believable sideburns without a pale crescent around ears. Do not retopologize or replace the approved hair.

## Source-proven conflict

- `src/portrait.js:skinZones` defines `skinZone.w` as distance to the actual ear surface in inter-pupil units, sentinel 9 where irrelevant. `src/hx/hairline.js` uses the value to preserve the pinna and taper around it. `portrait.js:skHair` and `human.js:skinPaint` also consume it (beard coverage).
- `src/hx/hair-runtime.js:scalpTint` in the older procedural strands path overwrites the fourth channel of that same attribute with 0–1 scalp follicle density. These are incompatible units and semantics: zero density is not zero distance to the ear. The shared skin shader still treats the value as ear distance.
- The legacy renderer also paints strand RGB from `state.tint` but derives its scalp tint from default physical pigment, not that tint. This can make a custom dyed groom inconsistent with its root mass.
- The current creator preview disposes legacy hair then invokes `H.setTier`. `human.js:portraitSkin` refreshes zones conditionally on position attribute/version, not on former hair-runtime ownership. If no shape update has happened, the legacy mutation can persist; if `S.liveHair` remains set on Low it suppresses the fitted fallback's root coverage even though that fallback is shown. Verify actual transitions before attributing the user's latest screenshots to this path. The modern fitted groom and older strand builder are distinct.

## Reproduced with actual packed base geometry

Run `node docs/character-quality-2026-12-27/legacy-strand-skin-zone-probe.mjs .`. It reads the repo's 14,517 packed UV-split body vertices and eye landmarks, runs the verbatim source skin-zone assignment and legacy scalpTint function against the same geometry, and evaluates the current CPU hairline field with original and overwritten ear-distance values. A small attribute shim is used to isolate the calculation; this is **not** a live WebGL/character render.

| Measurement | Observed |
|---|---:|
| Actual ear vertices located by source | 644 |
| skinZone.w values altered | 13,873 / 14,517 |
| Side-head sample region (abs x > .8, -2.4 < y < 2.6) | 1,226 |
| Side-head vertices falsely moved below .055 ear-clearance threshold | 466 |
| Current CPU hairline field changes by more than .10 | 123 |
| Mean absolute mask change among those 123 | 0.829 |

Example vertex 266 changes from ear distance .663 to legacy density 0; reference coverage .402 becomes zero. Full numeric examples and the source-derived probe are adjacent. A change in this CPU coverage field is causal evidence of the channel collision, not proof of on-screen glitter or a specific player's hairstyle.

## Repair direction

1. Make skinZone.w permanently semantic ear distance. Store legacy follicle/root density in a separate scalar attribute, or calculate it in an explicitly selected legacy root-mask variant using consistent coordinate space. Never share units or mutate the primary ear-distance array in transient simulation.
2. Preserve the current fitted `hairlineAt` contour and density curves for existing groom IDs. Legacy root coverage should follow the actual follicle lengths/density, not the modern contour multiplied by an unrelated pseudo-distance. Use current chosen color (root or dye) in the root layer with physically restrained roughness; retain shader hue and no paint over the ear.
3. Fix lifecycle ownership: on older strand builder → regular groom, Low/fallback, hat on/off, preset change and export, restore the correct immutable ear-distance channel and recompute only the appropriate root state without baking transient shader overrides. Hair asset geometry and stored slider choices must remain unchanged.
4. Ensure a legacy tint or quality transition does not affect beardMask caching. Use garment/hair/skin ownership tokens only where necessary, and measure avoiding unnecessary entire skin-zone rebuilds.

## Acceptance grid

- Modern curls/ponytail/fade/braids untouched at matched seed, color and geometry; both side and rear ear outlines retain identity.
- Legacy grow-hair long/wavy and short/coily at natural dark, blonde and muted dyed colors. Compare face, both profiles, rear, 3/4 and crown under soft and harsh lighting.
- High ↔ Low ↔ Cinematic, regular → legacy → regular, hat and preset transitions. Assert ear distance channel exactly identical before/after for same shape. Bald and intentional shaved fade remain intentional. Legacy mask and fallback root color update when the user changes hue; no stale pale rim, root mismatch, exposed fake bald patches or beard edge shift.
- Confirm actual orbit rendering plus file reload/GLB safe recovery; no claim of fixed user-visible quality from source tests alone. Keep the previous #579 hair coverage and Claude's merged visual improvements as protected baselines.

No runtime or asset changes are included in this note.
