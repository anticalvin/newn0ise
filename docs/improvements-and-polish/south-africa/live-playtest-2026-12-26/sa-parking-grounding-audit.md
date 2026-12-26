# Parked vehicles must sit on their wheels, including on slopes

**Player report:** parked cars sit at a strange angle on sloped roads. This is a national placement/ground-contact issue, not a request to flatten roads. Read-only source audit, no gameplay edits. Source fetched from current main; tests run in available checkout.

## Confirmed gaps

- **Static street and lot cars:** `projects/templates/open-world/clutter.js:45–47` records centre height only. Staged car parks/taxi ranks/car wash do the same (157), adding an optional vertical offset. Both near and far model batches use `M.makeRotationY(c[3]).setPosition(...)` (161–162), so the car stays world-horizontal regardless of slope. Collision boxes also encode yaw alone (170); any tilt applied exclusively to meshes would desynchronize collision.
- **Stopped traffic:** `sim.js:419–425` uses a single terrain-height sample and yaw-only instance matrix for all fleet cars. Traffic that stops at a junction, roadside or job marker therefore shares the same general grounding deficiency.
- **Player car:** `vehicle.js:93–99` calls its approximation four wheel samples, but they are front/rear and left/right *midpoints*, using fixed offsets 1.35 m / .95 m for each vehicle class. Pitch/roll settle toward those axle slopes (113–115); a wheel over a major height discontinuity is deliberately replaced by centre height. This works on a plane but cannot infer the diagonal twist of a crowned road, kerb, dip or driveway. `apply` renders a separate chassis tilt (136–139); suspension adjusts common hang, not each corner's actual support.
- **Initial placement and garage:** `manager.js:522, 528, 869, 1289` sets a centre height when placing the player's car. `garage.js:57` fetches a car without resetting pitch/roll/spring state before applying it in the bay, while preview at 69 zeros pitch/roll but uses centre height regardless of the floor. `parking.js:24,30` creates a bay mesh with a constant floor and fixed class-scaled ride-height offset; this is acceptable for deliberately flat slabs only. A transfer from slope to flat garage should initialize a new support pose before it is visible, not inherit stale lean. `manager.js:267–275` already distinguishes terrain, stage, interiors and deck surfaces, but callers vary in whether they supply last-level context.
- Core already knows actual wheel coordinates: `src/core/vehicle.js:47–58` uses wheel model anchors and derives track/wheelbase; `src/core/carmodel.js:263–273` provides wheel pivots. Streamed controllers and static instances should consume compatible support metadata.

## Reproduced checks (read-only)

1. Existing `node --test tools/car-tilt-test.mjs`: 4/4 pass. It checks body normal at eight orientations on three ideal planes and one extreme ledge. It does not draw or test a static parked instance, tyre contact, actual class dimensions, garage transfers, or non-planar ground.
2. Ran existing `clutter.plan` on a synthetic residential street with height `H(x,z)=0.12*x+0.20*z`. It produced 113 car placements. The first has a valid centre height and yaw near zero; its installed yaw-only transform is **13.13° off the ground normal**. At representative signed tyre contact positions (half-track 0.8 m, half-wheelbase 1.35 m), contact-plane errors are +0.366, −0.181, +0.181 and −0.366 m. Its actual cross model bounding-box minimum y is 0.005 m. The errors demonstrate the size and sign of a genuine support-plane mismatch, though these representative positions are not that model's exact tyre anchors.
3. Ran actual `Car.update` for 120 frames on the saddle fixture `H(x,z)=0.2*x*z`. All current midpoint samples are zero: final pitch, roll and y are all zero. The four nominal wheel-corner heights are +0.2565, −0.2565, −0.2565 and +0.2565 m. This confirms that midpoint-only support cannot handle diagonal articulation.

No claim that these synthetic fixtures identify a particular player's parked car; use browser screenshots at steep street sites to verify the visible fixes.

## Agent implementation contract

Use a shared vehicle support-pose computation for parked street instances, static lot and bay cars, halted AI, and player placements. Read four actual model/class wheel anchors, their scale and tyre contact radii, then query the authoritative drivable support surface at those points with explicit level/deck/floor context. Fit a stable support plane, preserve authored yaw and intended position, derive chassis rotation/ride height and bounded independent suspension offsets; accept non-planar contact only within plausible model travel and underbody clearance. A discontinuous kerb or absent wheel support must be treated as unsupported or a placement candidate requiring a local adjustment, not as an excuse to sink the car or make it follow a cliff. Keep the existing valid driving feel and ledge safeguard.

Use the same absolute pose for both near and far geometry, collider, interaction and shadows; generate once per static placement/terrain revision rather than every frame. Preserve stable vehicle ID and parked bay on stream/reload. Re-ground only when support/position/class changes. Flat, explicitly authored garage floors return a level pose; garage fetch and spawn should establish it and reset spring state before rendering. No global flattening of terrain or blanket deletion of parked vehicles.

## Acceptance

1. At 0°, longitudinal grade, crossfall and combined slopes (eight yaw directions), test hatch, saloon, taxi and long vehicle actual wheel contacts and visible chassis/collider agreement. For planar grades target body-normal error ≤2.5° and tyre contact error ≤3 cm, adjusted only for actual tyre mesh tolerances.
2. On a crowned/bumpy road, driveway kerb and saddle fixture, each corner has finite contact or valid unsupported/suspension state; no tyre penetrates road or levitates implausibly; no underbody tunneling. Ledge safeguard remains.
3. Park at curb, cross LOD/tile thresholds, rebase, reload and approach again: stable ID, yaw and slope alignment, no visible rocking or snap from near/far transforms, matching collisions.
4. Stop in traffic, switch to/from player and enter/exit; support pose stays continuous. Verify at 30/60/120 Hz and on a steep mapped Woodstock or central Cape Town street.
5. Fetch the same saved vehicle from slope into flat garage and parking slab; instantly correct orientation, no inherited tilt or model-specific float. Elevated decks and ramps sample only correct support level; no jumping between layers.
6. Keep street density and existing `car-tilt-test` green; add full static near/far, class dimensions, corner-contact and collision tests. Compare generation/frame timings to baseline. A screenshot on slopes and a side-on wheel-height capture are required before claiming fixed.

Source blobs: clutter.js 5cf80eb60b0908c61f35b98b5c9ebc594bd90bf7; sim.js 7ef0dc5e76dc2534fe61c696ad5a2db9dea056a4; vehicle.js 61c7f995348dab030fd3cca961793201bc169e0f; garage.js baa88e2d117d79490126b401e2fb6ea339123f65; parking.js be0a83e05e9f63bf617b509f6c4a25ded2029732.
