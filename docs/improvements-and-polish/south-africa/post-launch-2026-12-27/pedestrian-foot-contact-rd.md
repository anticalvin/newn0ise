# Native on-foot mesh contact: shoes cross a solid while its collision-safe root stops
Read-only research, synthetic fixture, no user data/real locations. No runtime changes, no publishing, no official CLI invocation.

## What was proven
Native Walker.update moves the root with a 0.38m XZ circle. Native boxPush resolves the circle against a synthetic 8m-wide, 1.6m-high, .24m-thick ordinary box whose visible face is Z=0. Native Character.update drives its native Gait and block-leg IK on flat ground. The actual generated lower-leg meshes are traversed and every position vertex transformed by matrixWorld. Measure vertices beyond face Z=0, within wall X and vertical extent. This directly confirms *shoe* penetration, not shin/thigh penetration in this fixture, while the root never breaches its clearance. Max measured penetration is 140.5mm. At 120Hz the corresponding foot still overlaps for 11 frames after the root speed reaches <.01m/s. Not a highway barrier/ledge or low-paver probe.

Walk and run; starting Z offsets 0, .17 and .33m; 30/60/120Hz. Five of 18 cases have overlaps:

| FPS | pace | start offset | frames with shoe overlap | max overlap mm | overlap frames at nearly zero speed |
|---:|---|---:|---:|---:|---:|
|30|walk|0|3|90.4|2|
|60|walk|0|8|122.8|5|
|60|run|.33|5|55.1|4|
|120|walk|0|17|140.5|11|
|120|run|.33|8|45.3|7|

All 18 cases maintain root center at least .38m outside wall. Three controls simply stand at that distance, with no overlaps. Three no-wall controls walk across the hypothetical plane and finish >6.33m beyond it: any future foot solver must leave unblocked movement working. No shin/thigh vertices crossed face in these samples. This is a native procedural block rig with clips and additional motion disabled to isolate the shared planner, not the user's imported/generated character or a complete graphics browser. Actual rigimport uses the same gait targets; imported shoe shapes require separate checks. Input begins from different distance offsets, not claiming exact gait phase values.

Run from shared workspace:
node pedestrian-leg-rd/probe.mjs > pedestrian-leg-rd/results.json
Optional N0ISE_SOURCE points to a checkout with Three dependency installed. Test asserts root clearance, controls, visible crossing and post-stop crossing. Three repeated source-only runs were deterministic before extra controls; position buffers and world matrix transformations are real native geometry, not a conceptual proxy.

## Source root cause
- projects/templates/open-world/walker.js update() calls w.resolve(nx,nz,.38,null). It clips motion velocity at the root; successful clipping does not expose contact normal or remaining clearance to foot animation (except general touch/bump).
- projects/templates/open-world/manager.js walls() composes street collision, oriented boxes and other solids. Actual Character pose is computed separately near 1033.
- projects/templates/open-world/solid.js boxPush handles an oriented box against the root circle; vertical gating is independent of visual limb geometry.
- projects/templates/open-world/brawl.js charState() ordinary player movement supplies a scalar ground(x,z) sampling pavement, terrain and topAt, not a lateral solid accessibility query. This is the direct bridge from on-foot world movement to Character's shared animation.
- src/core/character.js update() feeds Gait.update(s.ground), then setBlockPelvis and solveBlock; the block's shoe mesh is a real box whose toe extends beyond the contact pivot.
- src/core/soma/gait.js stride()/swing()/settle() predict and move sole targets with ground height and reach estimates; no query validates sole swept footprint or solid face crossing. A swing can remain extended through a surface while the root has stopped.

## Proposed narrow next investigation (not implemented)
Do not globally increase the root collision radius, shorten all steps, turn all props into walls, block windows or change climb/ledge limits. Root clearance already passes. Add a read-only ordinary locomotion support-clearance interface near the existing ground callback: local-space feet/knee/solid query, explicit floor context, and origin consistency. Distinguish reachable supporting tops from solid side faces. Use per-rig shoe/pelvis geometry, not guessed fixed toe margin. Before committing swing endpoint and interpolated sole path, constrain the toe/heel/side envelope to navigable side using nearest solid contact normal and nearest valid support in stride direction. At stop, use a small corrective planted-foot target rather than letting old swing finish inside the solid. Preserve two-bone joint length and continuity; if no valid foot target, settle into an anatomically achievable idle rather than snapping world root.

This should be a shared ordinary foot-contact contract, not collision of all posed body geometry each frame. Start with broad-phase nearby visible obstacles only; local narrow phase on contact candidates. Do not write transforms, persistent progress, mission state, online position authority or saves. Keep planner fallback unchanged when no query is provided. Scoped flags and benchmark CPU before enabling beyond player. Don't apply to seated/swimming/falling/climbing/airborne or authored animation states without separate design.

Acceptance:
1. Exact synthetic 18+6 suite: root remains .38m clear, maximum shoe overlap <=2mm tolerance, no regression on stationary/no-wall controls; repeated 30/60/120Hz.
2. Test narrow furniture, bollard, actual plain wall, rotated boxes, wall corner, valid door opening, curb/ramp and sidewalk joints. Distinguish permitted walkable support from side obstruction.
3. At least three real generated character heights/shoe sizes, imported rig on/off, turns and backsteps. Inspect actual skinned sole/toe vertices and ankle/shin clearance, not just planner target. Preserve normal stance, denim/footwear, leg lengths, idle pose and root path.
4. World origin changes, terrain refinement, obstacle removed while stopped; no stale contacts or foot jitter. Actual gamepad + keyboard browser playtest with world collision as before.
5. Ensure prior #657 ordinary rocks/pavers work, no modifications to its highway diagnostics or mantle tuning from this isolated fix. Measure render and CPU budget with normal NPC density.

## Exact source identity
Fetched main 151adc2b83a9ae87b09019dcf91766692c85a708 (#656 latest in available FETCH_HEAD). Verified local Git blob matches each source at this fetched head, not a claim about newer un-fetched commits.

| source | blob |
|---|---|
| projects/templates/open-world/walker.js | 89fb508627165d5ef31a8688d658fbb7d233b357 |
| projects/templates/open-world/solid.js | 56e8192f7d2fe670f8d28f172e7dcabb33001108 |
| projects/templates/open-world/manager.js | efe4a49b62792c0533923f413283946de541af50 |
| projects/templates/open-world/brawl.js | d3306355099ee16173c8b8abb5b56921e94d54b9 |
| src/core/character.js | 91c6e281697c2648a1478244350620774e4712a1 |
| src/core/soma/gait.js | e75c5e2dad569a1c846e255184f1fb1d9f4abdea |

## Post-fix reconciliation

Root independently reran the unchanged probe against the #657 integrated source at merge c358928f9fd08fd2571972a7a78da2ae07a666bc (actual native flat synthetic fixture). JSON matched byte-for-byte (SHA-256 87ae5f58deb5ad565873e60a78787ccc497bfffaacf7b04019e49f2269ace28f). This foot clipping follow-up is therefore distinct from the merged ordinary rock and paver changes. The measured defect remains, not a claim about every fully skinned avatar or actual observed user video.
