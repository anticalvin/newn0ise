# Newly split wardrobe: matched top/bottom coverage parity

**Read-only implementation-agent handoff — main `5ef0435a5d8ec583d93659ca407d6f851ff4f321`.** This is new evidence against the current separate aliases, not a rerun of the older cross-body, waist/intersection, collar, cuff, heel, skin, hair or eyewear proposals. Source and packed data were fetched from the exact repository revision, not external garment sites. No saved user appearance, no render of an unclothed avatar, no source edits.

## The creator-visible risk

The new mix-and-match cuts should look like actual fabric. When an original two-piece outfit is offered separately, its matching tee and jeans, striped shirt and faded jeans, or blouse and skirt should not suddenly reveal a band of extra body geometry underneath the same fabric pattern just because the two parts occupy independent slots. If the body intersects the fitted material, that additional skin surface may show through at the waist in motion or close-up. That **actual clipping is not yet verified**: the finding below proves a change to the coverage index mask only. Keep the successful part extraction, seams, material selection and normal body fit intact.

## Exact source cause

- `src/separates.js` (blob `1e01324f5c72ac1eff59766d37636e7eee971cb0`): `takeApart()` partitions welded components by lowest *bound-body* Y, keeps their complete triangle and UV index sets, then partitions the original garment's body deletion list at `cutY = waist - .25`. Bottom uses `y < cutY`; non-jacket top uses `y > cutY + .25`. That leaves a missing 0.25 MakeHuman-unit band (25 mm in the underlying project scale). Jacket aliases have different overlap behavior.
- `src/human.js` (blob `9a25293986752392133f3fc04bd517c398fd5d85`): `proxyData()` loads the packed source and invokes the actual `takeApart`; generated per-piece deletion ranges become sets. `hiddenUnder(skip)` unions active visible clothing masks. `bodyHide()` retains three adjacency rings around uncovered skin and marks each retained ring for inward tuck; triangles disappear only when all three bound body vertices remain in the deletion set. The thin gap in the paired mask consequently enlarges the retained ring region.
- `src/portrait.js` (blob `86265be0d7c0831cb497a0b81503b1c73a61b554`) uses the `skTuck` attribute in rendering. The diagnostic measures the actual source-generated index and tuck data, not a guarantee of final displayed pixels.

## CPU/source reproduction on actual packed assets

```sh
node docs/character-quality-2026-12-27/separate-coverage-probe.mjs /path/to/newn0ise
# Or supply a separate directory hosting the same revision's assets/human files:
node separate-coverage-probe.mjs /path/to/newn0ise /path/to/assets/human
```

The probe reads exact `human.json`, `human.bin`, `library.json` and the JSON/binary asset pairs for each source in `SEPARATES`. It invokes the real `takeApart`, decodes actual packed binding arrays and executes the exact `bodyHide` method extracted from the current human source with its genuine body index, vertex map and reconstructed neighbour adjacency. It compares source-mask vs pair-union mask. This is a data-only test of the same method, not a synthetic avatar, GPU render or live browser. The JSON records source and data SHA-1 git-blob hashes plus complete observations, including source credits. No packed inputs need to be committed again. Two consecutive runs with the exact inputs produced byte-identical JSON; `node --check` passes.

Results: **15** source outfits, **27** aliases, **12** matching source pairs, no missing inputs. The 12 pairs all preserve exactly the source garment triangle count. Nine jacket pairs preserve the source deletion mask and removed-triangle coverage exactly, too: do not regress them. Three matched pairs do not:

| Original packed source | Matched aliases | Source garment triangles = combined aliases | Full-outfit raw deleted vertices → pair | Body triangles removed: full → pair | Additional retained body triangles |
|---|---|---:|---:|---:|---:|
| `female_casualsuit01` | `cut_tee_fitted` + `cut_jeans_slim` | 4,236 | 5,372 → 5,275 | 4,610 → 3,862 | **748** |
| `male_casualsuit03` | `cut_shirt_stripe` + `cut_jeans_faded` | 4,800 | 6,058 → 5,958 | 5,640 → 4,878 | **762** |
| `female_elegantsuit01` | `cut_blouse_stripe` + `cut_skirt_olive` | 4,192 | 4,136 → 4,044 | 4,114 → 3,374 | **740** |

Total **2,250 additional retained triangle references**, concentrated around the base-body waistband region. These are index changes, not a count of visible screen blemishes, unique meshes, or a claim of actual posed skin penetration. Three-ring tuck still applies (each affected pair reached the existing maximum 6.6 mm inward tuck). The source cover mask (the original outfit's own union) restores exactly the original triangle mask in the data-only candidate.

The audit **did not find** fully deleted arm triangles for any isolated bottom alias under the packed skin-weight regional test after actual 3-ring erosion. The initial detached hardware/bottom-mask concern was not proven on these 15 asset inputs; do not claim it as a current defect and do not widen all masks. Component inventory is available for future source-owned intake.

## Narrow implementation direction (agent-owned runtime)

1. Treat matching aliases as derived from one proven, complementary source; preserve exact source asset identity and component eligibility in cached data. When both matching complementary parts are successfully fitted/visible and the original partition is complete, make their pre-fit mask coverage agree with original source cover mask. In a matched case the existing full-outfit mask is a reference, not a generic threshold. Do not restore original coverage when one alias is absent/hidden, loading failed, is unrelated, or the caller excludes one slot in `hiddenUnder(skip)`.
2. Test alternate narrower approach: author per-piece cover sets from actual closed cloth shell footprint/contact, ensuring complementary masks share an intentional transition where they meet. This avoids hiding uncovered skin on unmatched or deliberately cropped/high-waist combinations. Use geometry-supported evidence; don't simply increase all delete radii or remove body geometry underneath unrelated garments.
3. Keep three-ring skin tuck, existing mesh bindings, fitted materials, buttons, UVs and garment texture/render identity. Preserve existing successful nine jacket pairs. Current fitting stages also deform separately selected clothes differently from the one-piece source, so exact pre-fit mask parity does not by itself establish visual success. Validate final mesh/materials and motion before shipping.

## Acceptance matrix

- On the raw/reference data fixture, verify that all 12 matching component-pair assets keep their original triangle count, no duplicate or invalid remapped face/UV indices, and all nine working jacket pairs remain exact mask parity. The three affected pairs must not show an unexplained coverage gap: expected aligned-source index parity before fit, or an explicitly authored exposure supported by actual fabric geometry.
- Make real, fully dressed matched outfit comparisons for Sienna/Jules plus neutral varied adult body morphs. Fixed waist front, profile, 45°, rear and close-up. Inspect tuck/collision boundary under Normal, reach, seated, walking and ordinary motion. Measure intersections between *visible final* body/cloth triangles or signed clearance, not raw mask counts alone. Use identical lighting, material variants, camera and poses; no blanket body alteration.
- Independently switch top and bottom to unrelated high-waisted/low-waisted, crop/long, tucked/untucked examples and existing closed jacket combinations. A skirt or trousers alone may not hide exposed arms or visible uncovered torso; an upper-only item shouldn't hide body regions it doesn't physically cover. Remove or fail one piece and confirm its mask drops exactly. Preserve expected stylized character appearance and existing cross-body fit contracts.
- Character Builder and MZANZI must present the same fitted slots; native save/reopen and editable import must preserve chosen pieces and colors. Test rapid changes while the next outfit is loading and stale generation rejection. Verify exact wardrobe appearance unaffected in the existing outfit-code, GLB and named saved character tests. No new duplicate inventory/persistence flow.
- No browser GPU is claimed by this audit. Real visual/photo comparison and player-device test are mandatory; no patch has been applied or deployed.
