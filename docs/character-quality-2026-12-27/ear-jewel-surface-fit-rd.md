# Character R&D — procedural ear drops hang upwards, and sided stacks double-place geometry

**Baseline:** main `3830ca4ffcbfe3ffd0a1e378636a6d6fbea55492` (Wave 53). Docs-only, source-backed accessory quality review for the local implementation agent. No runtime or wardrobe asset changes, user data, user character, private images, or new controls. This covers the **existing procedural ear jewelry path**, not imported/fitted eyewear, necklace geometry, or packed third-party accessory assets.

## What needs fixing before exposing more accessories

The shared character already stores `S.piercings` and calls `createJewel`. The prior accessory handoff correctly notes that the current Character figure UI does **not** expose a complete piercing panel. I am testing the existing native editable-look state, not claiming there is a currently accessible “Add earring” button. As the local agent expands accessories, this path should provide believable small jewelry rather than upside-down drops, buried decorative gems, or two indistinguishable pieces drawn on the same ear.

The strongest fresh visual defect is a sign error in the native drop earring. The source's local +X tangent is already the downward direction, which its hoop uses correctly. The drop builds its stem and gem on **negative X**, and therefore hangs up the ear. A paired actual-skin and rigid-geometry test shows that a sign-only change is **not sufficient**: on many human morphs a downward drop then enters the lower skin unless the ornamental part is locally fitted.

## Actual current source

| File (main exact blob SHA-1) | Relevant ownership |
|---|---|
| `src/jewel.js` `e940e1c25fd2060c3a4e59a2ab53781c18544d20` | 9–19: supported sites and styles; 33–46: actual current-surface landmark search; 54–69: actual style geometry; 71–96: per-site anchor, outward normal and local tangent frame; 98–101: bone ownership and inverse-bind seating; 153–173: expression updates, sided stack allocation, refresh/disposal. |
| `src/human.js` `9a25293986752392133f3fc04bd517c398fd5d85` | 22–23: empty default piercing look field; 149–171 / 827: native morph weights and composition; 269–290: exact packed body position, normal and rig reconstruction; 344: actual `createJewel` binding; 889–907: real pose math; 921: passes current look and skin influences into jewel set; 970+: native look load. |
| `src/figure.js` `adcd340663f5f8f79f477ddfbc22a76b83f85140` | Current builder has existing hair, skin etc. and active Neck chains (537+), but no full piercing-control surface. Do not invent a UI repro. |
| `src/identity.js` `e5f310a77b9c90cf79b03d4e418bf1595ddc075d` | Shared natural asymmetry source used in two controlled synthetic looks. |
| `src/hx/poses.js` `fdf2332e4cd2c51b00ca56514175bdb09debdf6e` | Shipped Normal and Over shoulder pose records. |
| `src/hx/joints.js` `a21b1a125be9d54528434d48180b2091f7fd21f2`; `src/hx/hands.js` `27bdc4326c3fe87386c6d8af4d64d745f0734ba4` | Actual anatomical joint and hand application used by the shared pose function. |

All seven source files and every one of the **59** consumed packed fixture files (human.json, human.bin, 57 sparse native morph files) were checked against the actual main Git tree. See the compact observed JSON for exact hashes. Nothing from a person's saved character is used.

## Reproduced native geometry; distinguish insertion from clipping

The probe runs the actual exported `createJewel` and actual existing packed CC0 adult body and source weighting, shared mesh normals, canonical bone-frame reconstruction, inverse binds and Three.js. The 26 controlled adult shapes (52 ears) cover male/female base morphs, ages 25/45/65, ±0.8 ear size/wing/lobe/vertical positioning on age-45 bodies, source natural asymmetric seed 7, and a unilateral left-size change on each base. These are not actual preset Sienna/Jules or user avatars. Their adult anatomy/view and exact mixed base shapes are used only numerically. No body or face images are produced. The source flags for anatomy/asymmetry are intentionally controlled except for the two explicit natural asymmetry fixtures; no stature solver in this isolated test.

Inputs to the native module use an ordinary lobe item (size 1, silver, neutral optional gem colour) on both ears, then the existing hoop with the same site. The object count, group, mesh vertices and **actual world-space positions** are measured. Same-anchor comparisons assert exact group and stud matrices in the diagnostic candidate, not a cached guessed attachment. The source gives all 52 measured original drop anchors to the head bone; nearest actual skin-vertex distance is exactly **0.8 mm** across these fixtures, consistent with its intentional seating offset. A good nearest attachment distance is not evidence that the hanging ornament fits.

A piercing (stud, backing, or ring through its hole) intentionally contacts skin. Do not penalize that. The raw probe measures the whole stem but the reported collision decision excludes the first **3 mm** near the attachment for the distal decorative stem, and measures the completely separate gem. It samples the actual gem/stem triangles and their vertices, not a generic bounding sphere. In an X-ray column at each sampled Y/Z, pairs of deduplicated ordered intersections with the actual indexed skin define closed intervals. Values >0.5 mm inside a paired interval indicate sampled ornament intersection; >2 mm is deeper. Distances are **lateral X probe depth**, not nearest 3D signed distance. Triangle-centroid area percentages are an approximation, not a precise surface boolean. Ambiguous open columns are excluded, with exact inside/outside ±2 mm control columns checked on every fixture. All 4,992 original and all 4,992 sign-only gem vertex samples and all 1,664 distal stem vertex samples in each candidate were measured with zero ambiguous. Exact Three neutral skin transformation agrees within 2 μm; pose reset restores it.

## Verified failure: drops are physically pointed in the opposite direction

The source constructs its local basis as Y = outward normal `n`, Z = normalize(`n × up`), X = normalize(`n × Z`). Away from the near-parallel fallback, X is the **negative** projection of world up onto the surface tangent (down the side of the face). The source hoop centre uses positive X and its optional decorative gem uses positive 2R. The lobe drop's stem uses negative 4.5 × mm × size and its gem negative 10 × mm × size. This reverses its hanging direction.

| Actual native data | All 52 ears, neutral |
|---|---:|
| Original drop gem centre vs lobe attachment | **+3.929 to +10.000 mm (above)** |
| Original drop gem centre vs stud | +3.010 to +10.048 mm (above) |
| Source same-anchor hoop centre vs attachment (paired direction control) | **−7.000 to −2.751 mm (below)** |
| Source hoop decorative gem vs attachment | −14.000 to −5.501 mm (below) |
| Diagnostic flip of lobe drop only | **−10.000 to −3.929 mm (below)** |

Both L and R, all 26 adult fixtures reproduce; no head-side ambiguity and no missing ear item. The actual native hoop placement has the intended hanging direction, and its exact anchor/world matrix is unchanged from the drop. This is a direction negative control, **not** a claim that all hoop surface clearances are correct. Preserve existing supported style semantics instead of mirroring all ear jewelry. Do not apply the lobe-only result to other piercing sites, or change all packed fitted accessories.

### Actual shipped poses

Two controlled age-45 base bodies, two ears, two real anatomical poses. Actual repository `applySpec`, `anatomicalPose`, `applyHand` and Three skinning used for both body and bone-owned jewelry. The common ground translation is omitted because relative head/jewel geometry does not need it. These are source pose snapshots, not a captured walking/turn-animation sequence.

| Fixture | Normal drop gem vs anchor (L/R) | Over shoulder drop gem vs anchor (L/R) |
|---|---|---|
| Male 45 | +9.963 / +9.962 mm | +9.996 / +9.994 mm |
| Female 45 | +9.968 / +9.950 mm | +9.988 / +9.946 mm |

The actual tilted head does not solve it. The current source makes the jewelry rigidly bone-attached, so further physical dangling or gravity motion is a separate art decision and not implemented by this audit.

## Sign fix alone is not a fitting fix

The probe's **in-memory diagnostic only** flips the lobe drop's two hanging coordinates while preserving the exact actual native assembly, stud geometry, bone, local frame, outward anchor and all other styles/sites. No source is edited. The correct downward sign fixes the direction but does not guarantee free space.

| Actual ornamental geometry sample | Original | Lobe sign-only diagnostic |
|---|---:|---:|
| Ears with decorative gem vertex inside by >0.5 mm | 11/52 | **34/52** |
| Ears with gem vertex inside by >2 mm | 4/52 | 12/52 |
| Worst sampled gem lateral depth | 8.363 mm | 3.121 mm |
| Distal stem ears with vertex inside by >0.5 mm (exclude intentional first 3 mm) | 6/52 | 14/52 |
| Distal stem ears with any weighted centroid area inside >0.5 mm | 28/52 | 27/52 |

That is why a one-line direction-only patch must not be treated as finished. For the male neutral-45 case, source drops were clear at the gem, but the flipped-down gem penetrated 1.503 mm in rest and up to 2.624 mm in Over shoulder; female neutral-45 flipped gems can be clear. The underlying local ear contour and orientation matter.

To help the implementer distinguish an inverted sign from surface fit, the probe also tries a bounded **diagnostic** rigid outward tilt of the corrected stem/gem assembly relative to its existing local downward tangent, retaining the original attachment and stud. It asks for at least 3 mm downward displacement, zero measured gem and distal-stem vertex/centroid penetration >0.5 mm, and no ambiguous measured columns. This threshold is only a small comparative fixture criterion.

| Diagnostic angle outward | Ears satisfying all criteria |
|---:|---:|
| 0° (sign fix alone) | 18 / 52 |
| 5° | 27 / 52 |
| 10° | 38 / 52 |
| 15° | 47 / 52 |
| 20° | 48 / 52 |
| 25° | 48 / 52 |
| 30° | 48 / 52 |

There is **no tested universal angle** that clears and hangs down on every ear. 50/52 have at least one passing angle in this *neutral* geometric sweep, but two ears on the same female wing-minus shape have no passing bounded angle. Pose/wardrobe/hair fit of the tilted candidate is unverified. Do not ship a uniform angle or this numerical test as a production solution. The nearest source anchor/tangent frame may need local re-seating and an art-directed support pose to preserve believable hanging and skin clearance. The local agent should inspect from front/profile/rear, and use actual garment/hair, surface geometry and animation acceptance before calling the quality issue fixed.

### Adjacent ear-side ownership guard (same native module)

There is one additional exact overlapping-ear assembly bug worth fixing before exposing stacked earrings. In source `jewel.js:163`, the stack counter is keyed by `p.id + '|' + (p.side || 'both')`, before `placeOne` expands both sides (74). Therefore a **Both** lobe stud and an additional **Left** stud each receive level zero, and are placed at exactly the same actual left anchor. Test the same for right. Actual full child world matrices are numerically identical, meaning duplicate geometry, not merely a close aesthetic choice.

- On all 26 fixtures, Both+Left produces two distinct left groups with 0 mm anchor separation and **zero maximum difference in every child world-matrix element**. Both+Left+Right duplicates on both ears.
- Separate Left/Right single studs yield separate anchors; three repeated Both items use separate levels with minimum paired same-side anchor separation 4.234 mm across the fixtures.
- Source caps authored lobe levels at three; the third and fourth same-side requests duplicate exactly because the last level is clamped.
- Diagnostic per-ear allocation (expand Both into L/R first, count independently, explicitly reject over-capacity for the *diagnostic*) preserves the original level-zero anchor and untouched opposite-ear matrix exactly. Mixed pairs separate by 4.234–13.394 mm. That is an anchor-distance correction, **not** a full mesh-overlap/clearance or UI solution. Avoid silently dropping older saved items. Production should validate/represent deliberate capacity conflicts recoverably, preserve stable item identity and actual supported slot order, and check the full geometry at the permitted sizes.

## Handoff / acceptance for the implementation agent

1. Use the existing procedural `createJewel` and `S.piercings` path; do not touch packed eyewear, body mesh, neck chains, saved looks or other modules to repair this. Separate designed skin insertion at the stud/hoop hole from ornament collision. Do not move the entire head or make jewelry invisible.
2. Make lobe-drop orientation a declared shared local convention: support normal, projected gravity/down and a stable tangent frame. Preserve left/right symmetry/asymmetry, real stud/attachment point and normal, supported hoop/barbell semantics. Fix the sign of the **lobe drop** without globally reversing other untested sites. Find a locally supported drop direction and clear ornament envelope using the actual current ear/lobe/head surface; do not assume the original closest vertex or a single angle is adequate. Use bounded fit and truthful failure/alternate anchors if the named site cannot support the chosen style.
3. Confirm no distal stem or decorative gem interpenetration after fitting. Use real closest-triangle/contact checks and multiple ray directions/closed interval sanity checks, preserve natural tiny free clearance and intended piercing insertion. Test actual age/body morphs, unilateral ear changes and real neck/head poses, small/default/large permitted sizes; inspect both ears over motion from profile and rear as well as front. Verify gem/metal materials and rigid shape, avoid generic collision-driven disappearance. If implementing actual dangling motion, keep it separate and prove stable pose/save/export state.
4. Allocate sided stack levels once per real ear before anchor solving; guard capacity and full decorative mesh clearance. Preserve level zero and existing non-overflow independent side records. Only expose controls once fit/recovery/undo are reliable and existing empty default look remains empty.
5. Replay the native probe, then add browser/device visual and editable look roundtrip checks in both Character and MZANZI integration. Use actual authored hair/accessories coexistence and clothing lighting on real preview states. Test source-equivalent neutral and motion, both sides, mixed Both/specific stacks and overflow. The current source probe is not browser, animation-clip, hairstyle, packed accessory, full wardrobe, GLB import/export, or photorealism acceptance; do not claim any of those yet.

## Repeatable evidence

Node v24.24.0, existing repo Three 0.187.0. The attached probe reads source and packed native fixture files only. Exact source/asset hashes and per-ear observed summary are in the compact JSON; it retains the complete raw run SHA and aggregate angle counts.

    node docs/character-quality-2026-12-27/ear-jewel-fit-probe.mjs . assets/human --compact > /tmp/ear-fit.json
    node docs/character-quality-2026-12-27/ear-jewel-fit-probe.mjs . assets/human --compact > /tmp/ear-fit-repeat.json
    cmp /tmp/ear-fit.json /tmp/ear-fit-repeat.json

Omit --compact for every sampled measurement, matrices/distance summary and angle case. --list-targets lists exactly required sparse morph assets if the checkout is partial; --explore limits the test to the two age-45 controls. The complete native fixture run repeated byte-identically; raw SHA-256 `4f747c8b634669df194296f9a1b3d9f4490df06e6d32c57754bde881a6441bcc`. No actual user data/assets exported or images fabricated. Diagnostic candidate code exists only within the replay; no runtime modifications or merge.
