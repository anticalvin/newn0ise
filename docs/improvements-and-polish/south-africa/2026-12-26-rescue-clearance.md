# Hospital recovery: preserve the scene, fix its physical clearance

**Player feedback:** ambulance and two carriers move directly through buildings/cars. The pickup animation and overall recovery flow look great; keep them. Read-only source audit, no code changes. These are fictional game actors, animation constraints and collision contracts, not real emergency-service procedures.

## Confirmed bypasses

In main, `projects/templates/open-world/rescue.js` has a self-contained movement path that does not share the normal environmental collision contract:

- **Ambulance:** `call:60–64` chooses a road-graph starting point or a fallback location and creates a visual van. `drive:68` moves via the old point-following `police.follow` (police.js:37–41); no swept chassis, vehicle occupancy, or building queries. When late it directly assigns the destination kerb pose. `away:88` steers towards a nearby road then directly adds X/Z velocity, without collision checks. `arrive:96` directly places the van using an offset from the selected hospital entrance. `put:66` applies centre ground height and yaw only.
- **No registered obstacle:** `life.js:64–65` collects the normal clutter, stage, police, hospital and other object collision boxes, but not the ambulance. Its normal render presence does not establish a collision body. The existing patrol-car controller already accepts surrounding bodies/building wall queries (`police.js:80–85`, `patrolcar.js:48–73`); generalize shared vehicle movement rather than inventing a third path.
- **Carriers:** `staff:70` constructs civilians at offsets and gives them ground sampling; `walk:72` sets movement directly to target, no route or obstruction check. `rig.js:40–41` skips civilian actors in its wall routine; `rig.js:135–160` only calls that routine for promoted actor map records, which these carriers do not enter.
- **Stretcher/patient assembly:** `slide:85` is literal straight-line easing from start to destination. `roll:76–77` sets stretcher and player transforms directly and moves carriers towards endpoints; a carrier that lags by more than 2.6 m is teleported by `stand:79`. `crew:81` advances after a timeout even if the carriers never lawfully reached the player. Both pickup-to-van (`carry:86`) and hospital arrival (`arrive:97`) use this path. The fallback `out:105` animates the player along another unchecked straight segment.
- **Recovery destination:** `ground:94` has a real hospital-frontage branch and an approximate fallback. The fallback may locate a façade without a true validated portal. Preserve the preferred branch and `wards.wake` at 102; do not replace the whole scene to solve clearance.

## Actual isolated method probes

Ran actual `Rescue.slide` and `Rescue.drive` from the checkout with synthetic obstacles and instrumentation. This is not an in-engine reproduction of the exact playtest location.

1. Slide start (−3,0), end (3,0), wall occupancy at x ±0.3 m. The real slide crosses the synthetic wall for **five frames** in a 60 Hz, one-second motion. The position calculation never consults obstacle geometry.
2. Ambulance drive from (0,0) to (0,30), blocker at z 10 m. The actual drive method crosses the blocker for **four frames** and invokes **zero** instrumented environment collision queries. It reaches the ordinary approach threshold without noticing the obstruction.

## Agent implementation contract

1. Give the fictional recovery vehicle one stable instance ID, authoritative oriented collision shape and validated placement reservation across scene phases. Reuse the shared car collision/terrain/road pipeline. In every visible phase the entire moving shape must clear building, vehicle, curb/retaining wall and other fixed/mobile object bounds. Check initial/repositioned pose, swept motion and level-specific ground; wait or select a valid game-authored alternative rather than snap into occupied space. Other traffic must see the ambulance as an obstacle.
2. Use the already planned indoor/exterior actor navigation and collision interfaces for carrier movement. Treat stretcher, passenger and two attached character grips as one constrained animated assembly with clearance for the union of all participants, rather than three independent straight-line actors. The animation can ease along a valid routed path; blocked paths pause and recompute. Hand/carry animation, pose, lighting, camera and original timing feel remain intact wherever feasible. No visible carrier teleport or detached passenger. Door/floor transitions use the same authored portal state and actual colliders as ordinary characters.
3. Retain the existing end-to-end recovery state machine, medical staff visual distinction, hospital entrance/recovery room and existing camera beats. If streaming, blocked geometry or no valid path would otherwise stall the sequence, use a bounded, non-visible authored transition into a verified safe recovery point; existing fallback must not move visible actors through a wall. Never wait indefinitely or trigger unrelated custody. Preserve one settlement and zero-cash completion. Reconcile with the separate KO/custody and NPC continuity briefs.
4. Register a single ownership token for the player presentation, recovery mesh, carrier records, collision shape, camera and pending callbacks. Transfer and release ownership atomically at phase transitions. Origin rebasing, tile reload and frame hitch must preserve the same assembly and identity; cleanup removes exactly the recovery-owned resources.

## Playtest and automated release gates

- Repeat synthetic wall and parked-car fixtures for both van and stretcher assembly, plus narrow passage and moving traffic. Assert zero overlap/penetration with actual swept shapes; positive test with open unobstructed route should keep the existing scene.
- Exercise pickup in a fictional room, exterior yard, steep road, and just inside an authored doorway. No movement through closed wall, fence, parked cars or floors; valid open portals work. Test same assembly origin and carriers at every transition and 30/60/120 Hz.
- Delay or obstruct the approach, then release it; scene either continues coherently or uses bounded non-visible safe fallback. No timeout snap, visible actor teleport, floating/chopping animation or duplicate actors.
- Use real in-game hospital destination with valid arrival, public interior and exit; collision and rendering match. Test loaded/unloaded hospital assets and closed/blocked arrival; never place the player inside unrelated buildings.
- Repeat with zero money, normal money, skip input, and an existing fictional police encounter. One terminal recovery outcome, one settlement only, control returned. Keep the existing liked pickup animation and no station prompt when incapacitated.
- Capture one uninterrupted browser video around parked cars and one around a building corner; overlay collision shapes/IDs in dev capture. Verify the user-visible scene, not only isolated assertions.

Sources: main rescue.js blob 6a45fea246babf365f965a48886230f7b8abae2d; police.js 115cf73a3551ff1b542847fee65e31f578a7f903. Local checkout matches the relevant rescue source. Reconcile with newest main and any active gameplay branch before implementation.

[Portable read-only probe](2026-12-26-rescue-probe.mjs) and [independently rerun result](2026-12-26-rescue-probe-result.txt).
