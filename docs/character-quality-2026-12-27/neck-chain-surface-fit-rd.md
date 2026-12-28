# Character R&D: neck chains cut through the very body they are meant to fit

**Baseline:** current main at the start of this audit, `4231d7c7c5c03c646fc9cb9d04177c0fcbe5be21` (Wave 52 merge). This is an independent, **docs-only** visual/geometry review of the actual current procedural accessory implementation. No runtime patch, imported accessories, user character, private image, live save, or artwork. The older glasses fit report concerns rigid eyewear; this is a separate, active deforming neck accessory path. Eye/socket, skin, tattoo ownership, clothing waist and previous garment drape findings are not repeated.

## What a player sees, and how to reproduce

Open Character Builder (or its shared MZANZI builder). Hair → **Neck chains** → **Add a chain**. The current default is Cuban link, Chest, gold, no pendant, Under the top. Use a garment/neckline which intentionally exposes the relevant chain, or the agent's controlled adult geometry fixture; do not confuse intentional clothing occlusion with skin intersection. Turn the camera to the side and rear, change the length to Collar, add a Medallion, and compare Normal with Over shoulder. The chain should drape continuously against the outside of the person's neck/shoulders/chest. Instead, the actual generated metal can disappear into body geometry at the shoulder/side transitions and re-emerge. Shorter pendant choices may also bury a large part of the ornament itself. A highlighter/metallic shader or a little extra thickness does not solve geometry inside skin.

The source mesh tests below confirm significant **geometry penetration**, not merely shiny metal, an unfortunate screenshot, or a suggested aesthetic. I did not run the full browser Character page or user playtest, so the precise visible pixels for chosen outfits and lighting still need visual acceptance. Do not infer that every chain appears the same under every wardrobe or that a hidden under-shirt chain is necessarily broken.

## Exact source ownership

| Current main path | Git blob (SHA-1) | Relevant code |
|---|---|---|
| `src/figure.js` | `adcd340663f5f8f79f477ddfbc22a76b83f85140` | 537–544: working Neck chains panel, all three chain styles, collar/chest/long, pendant, thickness .6–1.8, under/over; first added state Cuban/chest/gold/no pendant. |
| `src/chain.js` | `0d3b2f3723bcd2be86efa76073e7a4f9626e9ccf` | 6–19: actual caster/route, front and back surface samples; 21–34: unconstrained five-pass averaging, horizontal lift, closed Catmull–Rom curve, metal link geometry and weights; 35–40: separate ornament attached in fixed outward direction with no body clearance test; 41–44: actual skinned output and ownership. |
| `src/human.js` | `9a25293986752392133f3fc04bd517c398fd5d85` | 149–171 and 827: native morph weights and packed composition; 269–290: actual current body and bind transforms, update of chains after shape changes; 345: actual createChains binding and cover slots; 594: full body index; 889–907: anatomical pose and bone Euler path; 921: material update to chain state. |
| `src/jewel.js` | `e940e1c25fd2060c3a4e59a2ab53781c18544d20` | Shared metal material registry used by chain module. |
| `src/hx/poses.js` | `fdf2332e4cd2c51b00ca56514175bdb09debdf6e` | Actual Normal and Over shoulder anatomical pose records. |
| `src/hx/joints.js` | `a21b1a125be9d54528434d48180b2091f7fd21f2` | Actual clamped anatomical joint mapping. |
| `src/hx/hands.js` | `27bdc4326c3fe87386c6d8af4d64d745f0734ba4` | Source applyHand path invoked by applySpec. |

Every listed runtime source file and every one of the 15 consumed packed fixture files (human.json, human.bin, plus 13 sparse morph targets) was Git-blob verified against this exact main tree. The fixture map is in the observed JSON. No data extracted from a person or their saved look.

## Measured native results

The probe invokes the **real exported createChains**, actual repo morph weighting and composition, packed CC0 adult skin index/position and native rig frame reconstruction. Adult age 25, technical rest then actual shipped poses; neutral controlled male and female base shapes, lean/broad weight and narrow/wide neck variations. No natural identity/anatomy/asymmetry modifier or stature solver in this controlled isolation; they are not Sienna, Jules, or claims about any user's appearance. Packed stature ~1730.4 mm and 1589.8 mm, IPD 58.717 mm and 56.858 mm. Geometry is numeric; no images of the underlying body are produced.

For each actual metal vertex, cast a Z column at that point's X/Y through the **actual indexed packed skin triangles**. Deduplicate coincident hit depths; pair ordered intersections only on even, closed columns. Measure axial distance to the nearer interval boundary when the metal lies inside the interval. A count is recorded at >0.5 mm and >2 mm to avoid numerical contact noise. Unpaired/ambiguous columns are excluded, not forced into a collision conclusion. Separately sample every real metal triangle centroid weighted by its triangle area; this is approximate represented area, not exact boolean cut-surface area or true signed Euclidean distance. All distances labelled Z-depth are along the probe ray, **not nearest 3D surface distance**. A few-millimetre neck accessory does not belong tens of mm behind the actual skin surface regardless. Max omitted vertex fraction across the 30 baseline length/body cases was 4.49%; both neutral chest results have 0–0.29% omitted.

Controlled negative checks in every body fixture:
- A point 2 mm outside and a point 2 mm inside its actual closed chest column classify correctly.
- Identical chain with the disc added preserves every base-chain vertex exactly; the trailing pendant is measured independently.
- Under top vs Over top with an explicitly empty test cover array yields identical chain geometry. This is a control, **not** a claim that the actual clothed layers fit or that an existing jacket was tested.
- Removing all chains returns zero chain meshes. The long disc cases have genuinely zero deep pendant samples in both neutral bodies/poses; the probe does not automatically call every piece of hardware penetrating.
- Source neutral bind skin/metal geometry matches Three.js actual skin transformation within 2 micrometres; pose reset returns the same body. Pose measurements then use actual repository applySpec, anatomicalPose and applyHand, with actual Three.js SkinnedMesh.applyBoneTransform for both body and chain. The common ground root translation is not needed to evaluate relative fitting.

**Default Chest / Cuban link / thickness 1.0 / Under top, neutral A-pose**

| Controlled adult fixture | Metal vertices inside >0.5 mm | Measured area sample inside >0.5 mm | Deepest sampled Z-depth | Smoothed path centres inside |
|---|---:|---:|---:|---:|
| Male neutral | 3,341 / 12,277 = **27.21%** | **28.85%** | **26.30 mm** | 12 / 72 |
| Female neutral | 4,415 / 12,825 = **34.43%** | **35.99%** | **32.91 mm** | 17 / 75 |

All **30** combinations (10 adult shapes × Collar/Chest/Long) reproduce the failure using the default Cuban link thickness, including thin/heavy bodies and neck-width variations. Vertex ratio **20.2–36.9%**, actual triangle-centroid-area ratio **22.0–39.0%**, max measured Z penetration **21.46–35.06 mm**. The source probe evaluated 645,160 eligible metal triangle centroids across these 30 cases. This is not an indistinct single preset, and it is not a reason to change anyone's proportions.

**Actual shipped pose changes, Chest**

| Controlled adult fixture | Neutral A-pose area inside | Normal area inside | Over shoulder area inside | Over shoulder deepest sampled Z-depth |
|---|---:|---:|---:|---:|
| Male | 28.85% | 29.20% | 30.52% | 32.30 mm |
| Female | 35.99% | 35.84% | 36.55% | 37.77 mm |

The normal pose has the problem, not just technical authoring. The pose test uses the real skinning and geometry, not a reprojected static screenshot. Does not claim a specific animation clip, frame-rate behaviour, full wardrobe interaction, shader effect, or export/reimport validation.

**Pendant is a separate fit failure:** collar with disc, male and female neutral, **58.38% / 63.86% of pendant vertices** inside; area approximation **65.04% / 75.55%**, deepest 9.35 / 10.16 mm. Chest disc area 36.76% / 44.76%. Long disc area zero in both neutral bodies, also zero in both tested poses. Keep the already good long pendant rather than uniformly moving all jewellery forward.

**Changing style or Thickness is not a fix.** All 18 user-facing Mid-length combinations in the two neutral bodies (Cuban, Rope, Fine × .6, 1, 1.8) still penetrate. Even the least affected vertex ratio is about 14.6% (male Rope 1.8; 22.39 mm deepest axial sample). Default thickness 1.0 Rope has 20.50% / 26.03% measured centroid-area inside; Fine 27.46% / 32.16%. At 1.8, default Cuban still has about 25.51% / 31.41% centroid-area inside. Don't hide the symptom with a different style or an exaggerated thickness.

## Why this happens: actual route, not bad metal material

The source samples a front path `x=-nx … +nx` and a back path with almost the same fixed side width, where `nx=1.12*ip`. Every sample is a surface hit along ±Z. Then it joins the front and back point lists into **one closed loop** without first seating that join around the outside of the neck or shoulder. At both extremes of X, the next point is at nearly the same X (2.5 mm apart), but far along Z on the opposite surface. A straight interpolation between those two points cuts through tissue. The five cyclic averaging passes take already problematic points and further pull the route inward before its Catmull–Rom interpolation. Its next "outward" is a single horizontal vector based on X and the loop's centroid Z; it is not the actual local body/garment normal. The 3.45 mm nominal lift cannot repair a chord tens of mm inside tissue, and the subsequent actual thick oriented torus is larger than its centreline.

The probe reconstructs the **actual original private route/caster code** directly from the verified source for inspection, not a replacement neck model. Example neutral chest: all 104 raw ray-hit landmarks lie on a surface within the numerical tolerance: zero inside >0.5 mm. But raw chord edges 52→53 and 103→0 (the two side closures) have **9/9** interior samples each.

| Fixture | Closure chord length | Raw sampled chord max Z-depth | Raw start X/end X at one side | Source smoothed+lifted path centre max Z-depth |
|---|---:|---:|---|---:|
| Male | 36.20 mm | 17.70 mm | 65.76 / 63.23 mm | 16.16 mm |
| Female | 53.86 mm | 26.05 mm | 63.68 / 61.23 mm | 25.89 mm |

These are source point-to-point transitions, not guessed geometry. The observed JSON retains the four worst raw chords for all 30 cases. In all cases **zero raw landmark points** are classified deeper than 0.5 mm; the source construction between those points is the problem.

The fixed pendant separately uses `new V(0,.12,1)` and a slight global Z offset from the lowest front link, then extends downward. It never tests the actual chest slope below that point. This explains why collar/medallion can be substantially buried yet the lower chest/long placement can be visibly okay. The pendant deserves a separate fit instead of blindly copying the chain centre correction.

### Diagnostic ablations, not production changes

The probe optionally builds alternative geometry in memory with the exact current source assembler; **no runtime file is edited**. First disable the five smoothing passes as a control. Second sample a real closed surface route around each adult fixture using 104 horizontal radial rays at the source front/back/side drop heights. Start within the central torso from paired actual skin intersections, take the first exit (not the farthest arm), retain actual skin and source mesh assembler. Compare with/without the original unconstrained smoothing. This is a deliberately simple diagnostic, not an endorsed complete implementation or a new simulation. Representative neutral Chest results:

| Actual geometry diagnostic | Male measured vertices inside / deepest Z | Female measured vertices inside / deepest Z |
|---|---:|---:|
| Current source | 27.21% / 26.30 mm | 34.43% / 32.91 mm |
| Remove smoothing only | 17.00% / 17.80 mm | 23.11% / 28.79 mm |
| Full radial route, original smoothing | 15.95% / 10.12 mm | 20.75% / 16.13 mm |
| Full radial route, remove those passes | 15.02% / 8.84 mm | 18.32% / 14.77 mm |

That is strong evidence that the disconnected route is real, but **all these ablations fail the visual acceptance**. Actual link thickness and local normals, continuous fitting after interpolation, torso contour/collision, and pendant location are still unsolved. The male/female collar pendants remain ~58/64% inside with the radial route. Do not ship any of the scratch candidate alternatives as a patch, or claim removing smoothing alone is fixed.

## Implementation handoff for the local coding agent

1. **Read these actual source positions before changing anything.** `src/chain.js` is the shared procedural chain implementation; preserve existing asset state, chain names, materials, Save/Import/Export, per-slot ownership, body morphs and all licensed wardrobe geometry. It already supports three lengths, three styles, different metals, stack ordering and over/under. Fix its geometric contract rather than adding another chain renderer or changing body proportions.
2. **Build a continuous surface-constrained closed path.** Use stable neck/shoulder/superior chest landmarks tied to actual body geometry, not eye distance alone. Route the side transitions over the real outer shoulders/neck with local support hits; do not bridge a front/back thickness chord. Central torso support/first-exit or local mesh correspondence is a starting point; avoid selecting a separate arm or nearby external surface. Retain a continuous drop curve and closed seam without kink/twist or crossed links.
3. **Use contact-aware smoothing and interpolation.** Low-pass the route tangentially with explicit external-surface constraints, then reproject/check every interpolated centre/sample if smoothing would pull it through. Support normals and link-frame orientation must use the local fitted surface, with continuous frames over the full loop. Actual ring thickness varies by style and orientations: evaluate the full geometry envelope and sampled triangle contact, not just the nominal `thick` radius. Keep small, believable natural ease around the neck rather than a floating halo. No blanket Y or Z offset, material alpha, hidden chain, shrinking the body, or rigid one-size necklace.
4. **Separate pendant support.** Keep its real bail attached to the correct front link. Solve a rigid pendant pose/tilt with local chest/garment plane and adequate clearance for its actual shape below the bail; verify the whole piece, not just the bail. Preserve longer pendants which already sit outside; don't flatten/scale all ornament shapes. No material-based disguise.
5. **Resolve skin and wardrobe layer ownership explicitly.** Current cover callback at `human.js:345` only enumerates top/suit. Audit other visible external layers (outerwear and actual neckline openings) in the live dressed path before claiming over-top fit. Keep intended under-top occlusion; that is different from metal through actual skin. Choose the support surface according to the item's over/under state and authored neckline, not another arbitrary body offset. The numerical report tested a skin-only geometry fixture, not actual top/suit/outer intersections.
6. **Pose and motion acceptance.** Current generated chain uses nearest surface vertex weights, reused per pair or group of links; verify rigid individual link shape, continuous seams and real body support at the resting pose and after spine/neck/clavicle movement. A rigid metal link should retain its dimensions while the chain moves; nearest skin weights alone do not prove rigidity or collision-free drape. The current report measures skin/motion contact, not link strain physics. Reuse existing shared rig/pose update paths, don't introduce a new animator. Keep bounded CPU cost and ensure no stale results while sliders change.
7. **Acceptance, visual and numerical.** On the real builder, test male/female and linked/intermediate varied adult morphology, weight/stature/neck widths, Collar/Chest/Long, Cuban/Rope/Fine and thickness .6/1/1.8; no pendant, disc, cross and tag. Stack 1–3; inspect front, both profiles, rear and oblique closeups under soft/harsh lights, Normal, Over shoulder, relaxed motion, and at least one larger shoulder pose. Then inspect over/under actual open-neck top, loose top, fitted suit, outer layer and valid combinations. On geometry replay, target no >2 mm penetrating sampled metal, near-zero >0.5 mm metal samples with actual closed surface/nearest triangle sanity check, and no formerly-clear long pendant regression. Verify actual link/pendant placement and comfortable natural ease, continued source item identity and saved look state, shared MZANZI appearance, native GLB export/reopen, no geometry or controls regressions. Browser/device/lighting/wardrobe tests remain to be done by the implementing agent; CI source evidence alone is not a photorealism claim.

## Reproduce (read-only)

The repo probe takes a checkout with actual native source and the shipped assets/human pack. It requires Node and the repository's existing Three dependency (observed Node v24.24.0, Three 0.187.0). It does not modify the source, user storage, user looks, or fetch any files.

    node docs/character-quality-2026-12-27/neck-chain-fit-probe.mjs . assets/human --diagnostic --poses > /tmp/neck-chain-fit.json
    node docs/character-quality-2026-12-27/neck-chain-fit-probe.mjs . assets/human --diagnostic --poses > /tmp/neck-chain-fit-repeat.json
    cmp /tmp/neck-chain-fit.json /tmp/neck-chain-fit-repeat.json

Use `--list-targets` to enumerate the exact packed sparse morph filenames if your authoring checkout only includes a subset. `--explore` limits to two controlled neutral bodies; default full run measures ten. Diagnostic/pose flags are required to reproduce all observed JSON fields. The fixture source and JSON carry Git-blob hashes so new source/head changes are visible; compare baselines on matched runtime/asset bytes before attributing improvements. At the audited baseline, repeated complete JSON was byte-identical, SHA-256 `801c93b16a8968a6d21ca22021a4ca622963e1b2baa41226786478748f047864`. The packaged observed JSON uses compact records for review but retains every raw parsed measurement, including method, source/fixture hashes, negative-control checks, variants, pose measurements and diagnostic comparisons. 
