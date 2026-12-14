# One editable human from Character to Studio

Planning only. First release target — send a custom person in a cotton tee with a shoulder-length bob to Studio, raise one arm, turn the head, sit, then reopen the scene. Keep the same face, haircut, print, measurements and pose. The shirt should pull at the raised shoulder, slide over the waist and settle. Hair should lag, brush the shoulder and recover its shape.

## Findings from the current source

| Path | What works | Limit to address |
| --- | --- | --- |
| src/figure.js → src/studio3d.js addMyCharacter | IndexedDB GLB handoff and pose controls | A rigged mesh alone cannot resume the creator's fitting and groom controllers. |
| src/garments-ui.js ensureHuman, src/wear.js onPose | Both use human.js, garment.js and cloth.js | The tab creates its own person. Two controllers handle rest and posed drapes. Wear waits 250 ms after a pose change, then settles and stops. Continuous dragging can keep postponing it. |
| src/cloth-sim.js + experimental.js | XPBD secondary motion on a hem | Separate from the sewn tee. No general layered cloth solution. |
| src/strands.js vs src/hx/lab.js | Character traces individual ribbons from existing hair shells. Lab already simulates guides and binds followers. | Character strands are static relative to skinning. At high density a head alone can reach roughly a million triangles. |
| src/human.js POSES, src/poserig.js, src/hx/ | Bone presets, limb IK, gaze, joint corrections and breathing exist in different paths. | Make one pose drive the body, collisions, garment and hair in order. |

The stored arms-up screenshot in docs/ui/garments shows wide, angular sleeve openings and a very straight torso. Use this as a regression case. Recapture current builds before making visual comparisons. Historical screenshots do not establish today's quality or performance.

## Build order and acceptance gates

### 1. Preserve identity and establish a baseline

- Capture the same neutral, overhead reach, seated twist and head turn in Character, Human Lab and Studio. Lock lens, exposure, light and scale. Include front, rear, profile and close-ups at the hairline and underarm. Record the transition as well as the final pose.
- Alongside the existing GLB, atomically store a versioned JSON recipe with a matching revision, human state, garment IDs and measurements, print references, groom seed and edits, and pose. Persist referenced assets with the project. Keep simulation buffers out of saves. Load old GLBs and unknown rigs through the existing importer.
- Give Studio's selected native human its own runtime and disposal hooks. Route Garments edits to that instance. Retain the standalone fitting model when nothing is selected. Share the rest/pose drape controller across wear.js and garments-ui.js. Keep Human Lab as the comparison harness.
- Gate on a round trip with two differently dressed people, undo, reload and a legacy GLB. Verify no cross-edits, duplicate bodies, missing prints or stale async mesh swaps.

### 2. Make the shirt fit before adding motion

- Start with one original or redistribution-cleared cotton tee. Author a real front, back, curved sleeve cap, neckline rib, cuffs, seams and hem in Blender. Keep the flat pattern in physical units, garment size separate from body size, and print UVs independent of tessellation. Record source, author, licence, units and permitted redistribution. Audit existing MakeHuman proxies for reusable pieces.
- Measure shaped chest, waist, hips, upper arm and shoulder landmarks. Show actual ease in centimetres per region. Offer fitted, regular and oversized cuts by altering the pattern. Flag a too-small size and offer the next size. Never silently stretch the print or change the selected size.
- Match seam lengths by arc length and refine the underarm and shoulder first. Bind a detailed render mesh to a coarse welded simulation mesh with triangle weights and normal offsets. Preserve thickness at openings. Use tangent-space weave, roughness, stitching and baked fine normals. Let motion determine broad folds.
- Gate on short, tall, broad-shouldered, full-chested and large-waisted bodies in all four poses. Plot seam gaps, strain against the original flat pattern and penetration depth with the underlying body visible. Check that the collar stays attached and the hem can lift asymmetrically.

### 3. Simulate the whole garment during movement

- Keep cloth.js as the reference for initial settling. Prototype cloth-sim.js on the same welded topology with pattern rest lengths. Compare final drapes before switching. Carry positions and velocities between frames in person-local metres, including motion of the root. Apply skin targets only where constrained. Avoid skinning the result twice.
- After IK and body correctives, update swept limb capsules and a reduced torso collider. Use local triangle contacts at armpits and waist. Start at fixed 1/60 s with up to two substeps per displayed frame, bounded catch-up, friction, directional stretch, shear and bend compliance. Sleep at rest, wake on contact or motion, reset on resize or teleport. Keep the existing settled drape as fallback.
- Test a slow reach, rapid arm drop, turn and sit. Track worst penetration and recovery time. Review slow motion for snapping, sticking, tunnelling and jitter. Add spatially filtered self-contact before tackling a loose hoodie. Next assets are denim trousers, then the hoodie over the tee with explicit layer order. Defer a large wardrobe until these pass.

### 4. Give hair a designed silhouette and individual motion

- Author scalp-rooted guide curves, part lines, density, clump groups and taper for a bob, a close fade and tight coils. Store root triangle and barycentric coordinates on the stable scalp. Rebind after shaping. Keep existing shell-derived styles available.
- Adapt hx/groom.js and hx/strands.js to drive Character's individual ribbons. Simulate guides, interpolate follower displacement in the shader and preserve local curl and seeded variation. Test the bob first for jaw, neck and moving shoulder contact. Add fine temple hairs, sparse flyaways, root colour variation, directional highlights and scalp occlusion.
- Use stable nested strand subsets with screen-size transitions. Start phone tests with cards for coverage plus individual silhouette and parting hairs. Increase density in portrait mode within budget. Check backlit edges, scalp exposure, shimmer, curl recovery and camera zoom. Export a conventional skinned card fallback for external viewers.

### 5. Improve posing and lighting throughout the same scene

- Feed poserig.js hand and foot targets through joint limits, explicit elbow and knee directions, foot locks and pelvis balance. Add finger curls, gaze targets and mirrored pose edits. Layer optional hx breathing and blinks before final skin and collider updates. Freeze procedural motion for reproducible stills.
- Author weight-shifted standing, walking contact, seated, leaning and reaching poses with hand and foot contacts. Test on different limb lengths. Check planted feet against a floor grid and hands against a prop.
- Match colour management, environment and exposure across views. Compare portrait.js skin and eye shading under neutral studio, hard daylight and rim light. Prioritize eye catchlights, hair shadows, cloth contact shadows and fabric roughness. Validate multiple skin tones before adding optional depth of field.

## Proposed performance and test gates

Measure on a named midrange phone and desktop before committing to budgets. Target one active person at p95 frame time under 33 ms on phone and 16.7 ms on desktop during a 30-second pose loop. Start with 5 ms combined phone simulation budget. Record frame time, simulation time, triangles, memory growth and dropped steps after warm-up. Repeat for five minutes to expose thermal slowdown. Reduce follower density and shadow resolution first, then switch distant people to skinned garments and cards.

Extend studio-app/test/{cloth,garments,3d-garments,3d-garments-cloth,wear-cloth,strand-hair}.cjs and tools/hx-test-hair.mjs. Add a cross-page round-trip test and deterministic motion replay. Proposed starting thresholds are no visible skin breakthrough, no seam gap above 2 mm, planted foot drift below 1 cm and no invalid particles. Report failures per body and pose, including the worst frame. A still render cannot prove motion quality.
