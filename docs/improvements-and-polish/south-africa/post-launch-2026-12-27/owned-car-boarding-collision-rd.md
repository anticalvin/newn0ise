# Ordinary car boarding: landing clearance and believable walk-up animation

**P2 world continuity / collision · MZANZI / Direct · docs and fixture only.** Audited current main `3d1c4db05337c2330d225b570918a30a50206024`. This is the player's ordinary personal-car enter/exit interaction, separate from #650 home-parking checkpoint integrity and prior taxi-trip, passenger and street-cargo designs. Keep the currently working input, models, seated pose, suspension and vehicle physics.

## Player journey

Park beside a planter or street fixture. The driver-side landing is obstructed but the passenger side is clear. Getting out should choose a usable door and leave the player in clear space. If neither side works, keep the person seated and explain why rather than ejecting them into geometry.

Coming back on foot, if only the far-side door is available, the character should approach that door by a plausible route around the vehicle. It should not walk visibly through the body of the car before the seating animation begins. The same interaction should read clearly from both first and third person, keyboard or controller.

## Exact source cause

All 336 imported repository source blobs were compared to the actual main Git tree; the full list is in observed JSON. Most relevant:

| File under projects/templates/open-world | Exact Git blob SHA-1 | Responsibility |
|---|---|---|
| boarding.js | d8af0fc62d1049585dcf4171cdf2d20eb9b64e5c | 11–14 door candidate clearance, 24–30 animated approach |
| manager.js | efe4a49b62792c0533923f413283946de541af50 | 306–317 shared walker collision, 1187–1199 interact state transition |
| life.js | b013eaa97ff4d5e70bf196d4cac67559b1beb5c5 | 93–103 nearby object boxes, cars and collision support |
| buildings.js | c3c166615033e364ce243a1b622529f4bd64b218 | Indexed building footprint resolution |
| solid.js | 56e8192f7d2fe670f8d28f172e7dcabb33001108 | Box collision resolver |
| vehicle.js | 6d540d894f70ed86abad80c438bfbfc2472ea5c5 | Real vehicle model/class and transform |
| carmodel.js | cc3d2f2152708fccf6d6e2e3ccd51192398144f5 | Actual authored door/seat anchors and geometry |

The existing door choice checks only the BuildingIndex at each landing. The everyday full walker resolver also handles stage props and local vehicle/other solids. A candidate can pass the narrower door check even though the regular player's own movement solver would immediately push the same landing away. The positive both-building-blocked case already refuses correctly, so preserve that guard.

The far-side selection can be sensible at the endpoints, yet the pre-seat portion of poseDoor interpolates a straight approach with no swept-route clearance. This is distinct from the deliberate passage through an open doorway into the seat in the subsequent seating phase.

## Reproduced using live source methods, not invented footage

The Node fixture instantiates actual Car models (sedan, hatch, SUV, bakkie, van, taxi), actual pivots/anchors, BuildingIndex, Life collision and GeoWorld.interact/resolve, and samples the actual poseDoor method. It covers three yaws (0°, 90°, 180°) × six models = 18 cases. Map ground, canvas, stage prop fixture and timing are synthetic; no external network, live accounts, saved vehicles or actual road positions.

| Case | Result over 18 trials |
|---|---|
| Both door endpoints clear | 18/18 exit normally through driver side; shared resolver displacement zero |
| Driver landing contains a 0.8m-wide synthetic registered stage prop, opposite landing clear | **18/18 still select driver side**, announce exit and switch to walker at blocked landing; full resolver needs 0.74m correction |
| Both landings contain stage props | **18/18 still exit into blocked landing** |
| Both landings blocked by indexed building footprints | 18/18 correctly refuse “Both doors are blocked”; driving remains true and both doors closed |
| Player on near side, near door blocked by building, far door landing clear | Far door chosen; **18/18 pre-seat approach sweeps intersect the own-car collider**, 11–12 of the first 25 visible 60Hz samples, with 1.154117–1.162446m max required collision correction and 3–4 building-penetration samples |

Example sedan, yaw zero: door landings (-1.79, -0.47) and (+1.79, -0.47). The synthetic driver prop is centered at the first landing. Ordinary full resolve moves that point by 0.74m and the other by zero, but interact reports “Out of the car,” opens only the obstructed door and places the walker at (-1.79,-0.47). When both buildings instead block the landings, interact refuses and keeps the seating state.

For entry, start on foot at (-2.14,0.48), verified clear of the own-car collider and building, and block the near endpoint by a footprint. Far-side entry returns successful with door targets [0,1]. The first 25 samples at 1/60s are all visible and total 0.4167s: before the seating phase starts at t=.42s. For this sedan, 12 of those samples overlap the player's own-car collider, with 1.154117m maximum modeled correction and three building-overlap samples. These are visual-approach transform and gameplay collider observations, not pixels or a claim of exact live camera appearance. The intended seat transition is excluded from the test.

## Proposed scoped improvement

1. Reuse a shared local on-foot clearance query for both candidate landing and approach, with the support plane, player envelope, existing building/prop/actor boxes and doorway clearance. Differentiate intentional pre-seat walk, doorway/seat movement and final walker placement. Exclude the selected vehicle only where the designed seat/door transition requires it; don't disable normal car collision during the walking phase.
2. Evaluate both candidate landings and safe approach route before committing the choice. If the only viable door is far away, use a bounded route around the car and obstacles through the existing walk/nav path. If unavailable, wait or clearly refuse without teleporting the player. Clear ordinary nearby-door entry/exit must remain responsive.
3. Reserve a valid landing and door transition and recheck dynamic obstruction; if the player cancels or a world streaming/collision change invalidates the route, restore coherent seated/walker state and close/reset door targets. Handle large time steps, rebase, animation cancellation and a character knocked down during a transition without trapping controls.
4. Keep input parity, the existing vehicle model/door animations, car physics and existing unrelated interaction systems. This is a scoped interaction-completion/collision contract, not a rewrite of city traffic.

## Acceptance

- Re-run against all six real classes at the three audited yaws plus intermediate yaws: clear outcomes unchanged; one obstructed landing chooses a genuinely clear alternate; both blocked stays seated/closed/no walker mutation; both building and registered object fixtures use the same clearance contract.
- Test parked neighboring actor and moving blocker, raised/uneven sidewalk, partially open door, updated world origin, doorway support and streamed prop. Capture valid walk-up samples, external pre-seat visual collider clearance and stable final seating; distinguish intentional seat animation.
- Actual browser/controller regression: park beside a synthetic obstruction or approved test scene prop, visibly exit and walk back around the car, reverse sides, test refusal and cancellation, never show a success label while the player is stuck inside a solid. Inspect first/third-person transitions and verify input, pose and car state after interrupt.
- Test failed route does not debit/save or alter unrelated garage ownership/progress. The current fixture does not validate actual assets in any specific South African street, full browser world rendering, physical controller or physical device. No new runtime change is made here.

## Reproduce

```sh
node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/owned-car-boarding-collision-probe.mjs . > /tmp/boarding.json
```

Node v24.24.0; actual synthetic replay results repeated byte-identical and independently rerun by the parent, SHA-256 `bd8e5ead4b3314e5e8e086b30e32465d3f7d2abc3290e7cd2542207518d6d0c6`. Observed JSON includes precise per-case outcomes and all source blob hashes. Baseline assertions characterize the existing defects and should be replaced by positive clearance assertions when implementation changes. No user state or game runtime edits.
