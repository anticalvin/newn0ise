# Character R&D — refining or mirroring a pose drops its supporting intent

Baseline `1c4f7bb0d873bf2248ede4c99865f882697760cc` (all seven source and 15 packed fixture blobs verified). These are source-level and CPU skinning results, not screenshots or a player save. No character runtime changes in this PR.

## Repro and why it reads uncanny

1. In Character → Pose choose **Point**, turn Preview to Still for clarity, expand Refine the pose, choose Head and set `rot` to 4°. The intended edit is small and local. `poseData()` in `src/figure.js` copies only `{j, root, hand}`. That loses `handR:'point'`. `human.js` calls `hands(A.hand,A.handR)`, so the pointing hand reverts to the relaxed hand when the state becomes Custom. Mirror also loses the gesture rather than moving it to the other hand.
2. Select **Seated**, **Thinker**, or **Lean on wall**, then make that same head edit or Mirror. The visible support disappears, while all seated/leaning joint values remain. `poseData()` loses `prop`; independently `src/hx/pose-props.js` looks up only `POSE_META[pose]`, which has no Custom entry. Retaining `prop` in serialized data alone won't restore the support.
3. Select **Jump** then make the head edit or Mirror. `human.js:pose()` grounds the body and adds `A.lift` only when present. Losing `lift:.34` removes the authored 34 cm of vertical presentation. Other elevated poses likewise fall to their normal grounded height.
4. Bind is a lower-priority technical case: losing `technical:true` causes the hands pass to operate on a formerly technical rest pose. Do not change the meaning of the original Bind or export paths.

## Actual measured cases

The independent CPU harness uses the existing packed mesh and morph weights, actual native bind and pose functions (including ground), real Three.js skeletal skinning, the extracted native Figure edit/mirror code and actual scene support constructor, over six synthetic adult neutral body fixtures (both base shapes, ages 25/45/65). 12 poses each, 72 rows. Head rotation edit only; paired expected state preserves all other metadata, swaps hands when mirroring; test-only prop resolver accepts the actual custom metadata. Normal is a zero-delta control. 920 strongly finger-owned UV-expanded vertices per hand.

| Pose | Max unintended finger displacement from the same edit with metadata retained (all six fixtures) | Other defect |
| --- | ---: | --- |
| Point | 90.036–107.802 mm, right | Mirror loses left pointing gesture |
| Reach | 37.528–45.191 mm, right | Mirror loses left open hand |
| Wave | 61.427–73.838 mm, right | Mirror loses left open hand |
| Thinker | 61.032–73.176 mm, right | 6 chair parts → zero on refine/mirror |
| Seated | 0 mm | 6 chair parts → zero |
| Lean on wall | 0 mm | 1 wall part → zero |
| Jump | 0 mm | −340 mm root height |
| Superhero | 0 mm | −160 mm |
| Run / Sprint | 0 mm | −30 / −40 mm |
| Bind | 12.208–14.987 mm, right; both hands affected | Rest-pose semantics lost |
| Normal | 0 mm, both hands | Root/prop unchanged |

For the four asymmetric gesture cases the unedited left hand on refine and unedited right hand on Mirror have exactly zero local vertex displacement in all fixtures. Actual native support generator produced the same 6/1 part count when the test custom resolver read retained metadata. That is proof of the omission, not a final solution for contact alignment or all poses. The probe does not assess actual camera, GPU lighting, physical support contact, UI navigation, persistence, or in-game locomotion.

## Implementation handoff

- Preserve a versioned, validated set of pose-semantic fields, especially `hand`, `handR`, `prop`, `lift`, `technical`, alongside `j` and `root`. Avoid aliasing mutable library pose values. A one-joint edit must change one intended DOF without resetting everything else. Do not treat arbitrary imported values as scene props; allowlist chair/wall, validate finite lift, joint/hand keys, metadata bounds. Retain backward compatibility: an old Custom pose with missing fields is not a legitimate signal to invent a chair or lift.
- Mirror left/right joints and actual per-side gesture, with explicit default-hand fallback; root parity stays current. Consider separate `sourcePose` for editor affordances, not implicitly activating a preset on import. Refine should keep asymmetric gesture; Mirror twice should return equivalent original geometry and state. Technical states should not add unrequested finger curl; distinguish an edited technical pose from the exact export rest pose.
- `createPoseProps.sync` can resolve safe Custom metadata from `H.poseData()` rather than only a name registry. Keep existing named-pose sizing/scanning. Validate contact after the edit, seat/lean support follows feet, body and shifted pose, no duplicate/orphan props. Don't spawn supporting furniture into normal gameplay simply because the standalone portrait preview uses a chair.
- Ensure `H.hooks.pose` and preview motion do not erase or double-apply lift/contact, and save/undo/reopen/native export flows preserve the complete authored value. Check standalone and MZANZI character entry points, including Still/Living and transitions between named/custom poses. Do not conflate this with previously documented finger mesh intersections (#659), pose-reset repair (#577), or Living expression channel ownership (#664).
- Visual acceptance: matched front/profiles/three-quarter full-body and hand closeups, Point/Wave/Thinker retain intent after unrelated head edit, chair remains seated under thighs, wall behind torso, Jump at authored height; mirror gives corresponding opposite gesture, double mirror stable. Reset Normal clears obsolete support and technical metadata. Exact positive control Normal remains unchanged. Test valid/invalid imported metadata and save recovery without touching a real user character.

## Reproduction

From a complete repository with Node dependencies: `node docs/character-quality-2026-12-27/pose-metadata-probe.mjs . assets/human > /tmp/pose-metadata.json`. Output repeated byte-identically, SHA256 `808758ea72c47bcfecf5ead499c03c96a2bf48ed7edab37440d5455016e65b79`. Inputs recorded in observed JSON. The candidate-only pose/prop comparison is intentionally isolated and is not application code.
