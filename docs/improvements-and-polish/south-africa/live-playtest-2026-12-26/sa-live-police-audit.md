# Live polish: population continuity and restrained fictional police response

**Status:** read-only source audit; no changes to gameplay. Source fetched from repository `main` (blob IDs recorded below). Symptoms are player reports; the source mechanisms are confirmed by inspection, not a claim that each incident was reproduced in the browser. This is fictional gameplay pacing and collision integrity, not real policing advice.

## P0 — Remove visible identity breaks and walls being ignored

| Current source seam | Why it matters |
|---|---|
| `projects/templates/open-world/rig.js:135–165` | `step` iterates `this.map.values()` for floor handling and `this.walls(ac)`. That map is populated by the civilian promotion path (92–99); `police.js:180` creates officers directly via `combat.add`, so this wall pass is not actually guaranteed for them. The comment at rig.js:39 promises broader coverage than the call site delivers. |
| `rig.js:40–50` | Even when called, the wall routine skips civilians and unmanaged actors. It also exempts actors starting inside a footprint until they exit, uses endpoint correction, and caches nearby boxes. A post-step correction alone cannot prevent crossings of thin geometry. |
| `indoors.js:291–292, 308–309` | Interior correction uses a point pushed out of the current plan's solid rectangles, not a swept path. It mutates the actor position, without synchronizing every dependent physics/interpolation state at that site. Thin walls, doors and high frame times need specific regression cases. |
| `household.js:91–96` | Admission destroys the existing outdoor actor and creates a fresh indoor actor; face is copied, but health, state and persistent person identity are not transferred. Exit stores a count rather than people, then calls `P.post` to create replacements. An explicit lifecycle bridge is required. |
| `police.js:186, 211–218` | Recall/dismiss and stand-down remove live actor presentation records. They do not keep a stable officer record for a later presentation; some timed cleanup paths can also act while visible. |
| `sim.js:344–363, 412–430`; `rig.js:103–132` | Tier switches, density cutoffs, promotion budgets and fallback body batches are discrete. Rig promotion takes up to three per update, a pending/remote actor can be dropped, and a guided actor more than four metres displaced is teleported. These provide direct mechanisms for reported pop-ins. |
| `sim.js:464–466, 490–493`; `manager.js:831` | Far animation depends on clock rather than displacement; model assignment is cached only on runtime actor; serialized records omit appearance, injury/down/health and activity. Far actors are deleted on tile removal. Indoor records have deterministic seeds and same-day damage recall, so preserve that existing foundation rather than replace it (`indoors.js:255–266, 303–307`). |

**Implementation contract:** create one actor lifecycle contract shared by ambient, combat, police, indoor and outdoor presentation. Stable ID and appearance descriptor must outlive models, physics bodies and tiles; store spatial zone, floor, health, incapacitation and role. Keep existing deterministic appearance and simulation budgets, but prepare matching low- and high-detail representations before they are visible; use hysteresis and continuity of position/pose. Active encounters, incapacitated actors and visible people receive retention priority. A render pool exhaustion must never create a different person or introduce a block-shaped near proxy. A crossing between zones transfers the same record once, and physics ownership is swapped atomically. No direct jump to a new position while visible.

Use existing collision/nav infrastructure. All moving actors and vehicles must use the same validated movement interface appropriate to their shape and spatial zone. Resolve against authoritative terrain, footprint, local interior walls, doors, fences, and parked vehicles; sweep previous-to-proposed displacement at simulation time, then synchronize physics/visual transform. A blocked path should stop/repath rather than tunnel or teleport. Indoor/outdoor boundaries, level transitions and streaming swaps must not momentarily remove relevant collision. Distinguish actor spatial membership from footprint overlap, not an incidental `outside` boolean.

## P0 — Count people, not car arrivals, and pace the fictional encounter

`police.js:18–26` currently maps stars to car counts 1/2/2/3/4 and person caps 2/3/4/6/7. `spawnOfficers` (172–177) creates up to two immediately per car, so even the first star may produce two people. `update` (94–112) dispatches on responding cars not the number of reserved/live actors; a separate joining path may skip the normal dispatch interval. `household.js:13, 89` has its own party target; `household.js:96` and `police.js:180` can create actors without that same global cap.

Treat the desired count as a **single encounter-wide reservation budget** for fictional characters, independent of number of cars or currently visible meshes:

| Stars | Design target for total simultaneously active response NPCs |
|---|---:|
| 0 | 0 |
| 1 | 1 |
| 2 | 2 |
| 3 | 3 |
| 4 | 4 (proposed initial tune) |
| 5 | 5 (proposed initial tune) |

The first three targets reflect the requested gradual escalation; tune the last two after playtesting. Reserve a slot before constructing an NPC, count it during presentation swaps, and release it exactly once at legitimate resolution. Arrival, indoor admission, vehicle transfer, previous patrol adoption, and any alternate scripted encounter must share the cap. Begin with an authored delay and separate sequential arrival beats; no instantaneous swarms after a single state change. Preserve the existing heat values until measured separately. Downshifts should retire actors through coherent transitions, not disappear in front of the camera. Budget/pacing parameters are game-design controls, not simulation of real emergency response.

`police.js:70–85` dispatches a vehicle at a projected road point without a unified placement reservation, and vehicle obstruction coverage includes point/corner tests against footprints; distant ordinary traffic bodies can be omitted. `patrolcar.js:61+` has endpoint corner and overlap tests. Extend existing physics with whole-shape, swept validation and a shared vehicle placement reservation, so cars cannot overlap each other, props or buildings during creation and movement. No vehicle representation belongs inside a walkable household. Keep the pickup/recovery sequence and existing interior/flashlight flow intact.

## Acceptance tests (deterministic fictional fixtures, plus browser capture)

1. **Budget:** set stars 0→1→2→3→5→0 in a synthetic fixture; record all response IDs and pending reservations each fixed step. Confirm exact targets 1/2/3, upper caps 4/5, and gradual creation even where several event handlers fire together. No duplicates after repeated updates.
2. **Walls:** independent thin fence, solid wall, doorway and two-level interior fixtures. Across 30/60/120 Hz and a simulated streaming hitch, no moving player-adjacent NPC or car crosses a solid boundary; legal open portals work, blocked routes safely wait. Validate entity and graphics transforms, not just collision queries.
3. **Vehicle placement:** crowd a generic fictional street with halted and moving cars, trigger two reserved arrivals, and assert no oriented bounds overlap at creation or subsequent steps. A missing/unloaded route waits rather than instantiating inside geometry.
4. **One person:** repeat a street↔house transition three times; track unique IDs, appearance key, health, pose, last position and one renderable owner. No replacement or duplicate. Repeat with an incapacitated person.
5. **LOD:** record consecutive frames of approach, exit/reentry, tile load, rapid camera pan and camera turn in a dense district. Every continuing visible actor has identity-matched silhouette/material and plausible displacement; no new silhouette immediately in front of the camera. Low detail may reduce geometry, never change identity.
6. **Collision/presentation agreement:** compare actor authoritative and rendered transforms around a wall through frame hitch and tile eviction. No interpolated motion through an otherwise blocked boundary. Use the same geometry for visibility where supported; ensure debug indicators respect the occlusion rule.
7. **Resolution:** preserve currently liked seamless entry, flashlight, ambulance pickup and recovery; resolve encounter through ordinary game state transitions, with no endless replacement, new damage loop or invalid recovery controls. Check keyboard and DualSense paths.
8. **Scale:** benchmark a dense ordinary street (fixed camera route and seed) against the live starting build. Record p95/p99 frame time, actor counts, budget denials, model transitions, blocked crossings and duplicate IDs. Keep active identities while avoiding unbounded rig counts; do not pass by reducing all population density.

Existing `tools/leviathan-police-test.mjs:3` checks car units for stars 3 and 5 only; extend it with explicit person-reservation and lifecycle tests. Existing civilian and household tests should still pass. Add a full browser integration recording before calling the playtest fixed.

Source blobs: police.js `115cf73a3551ff1b542847fee65e31f578a7f903`; sim.js `7ef0dc5e76dc2534fe61c696ad5a2db9dea056a4`; leviathan-police-test.mjs `26dc4dd7b9e328e8b5a2d71133494dce58c961b4`. Reconcile with newest main/active gameplay branch before editing.
