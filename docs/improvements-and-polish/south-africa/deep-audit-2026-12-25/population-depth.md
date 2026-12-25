# South Africa: population that actually goes somewhere

**Research/design only · source snapshot:** `anticalvin/newn0ise` commit `d04c7f4478bce8ba80600ced38077439b7a7d187` (main through #441). Paths below are relative to that tree; line numbers will drift. This is the movement, activity and representation companion to the living-world/identity roadmap, not authorization to edit gameplay. Findings are from static source inspection; no in-game reproduction or performance improvement is claimed.

## The change that would be visible immediately

Follow one commuter for ten in-game minutes and discover they had somewhere to go. Follow them again on another day and find the same person doing something consistent with yesterday. See a kitchen shopkeeper unlock their shop, step behind the counter, serve two people, take a break, then walk to a taxi rank. Pass twenty other people doing different ordinary things. The scene should feel inhabited even when the player does nothing.

This is not an instruction to add thousands of costly humanoid physics brains. The game already has population tiers, stable actor keys, varied bodies, sidewalk walking, traffic-gap checks, activity scenes, and SOMA rigs. The missing layer is a **destination and occupancy contract shared by all of them**, with continuity across streaming and visual representation.

## What is actually in the current code

| Evidence in `projects/templates/open-world/` | Why this is still only a foundation |
|---|---|
| `manager.js:463–465`: scheduled mode is explicitly `capeCrowd`, i.e. Cape Town with no profile; caps are 8,200 Cape actors vs 7,400 other city actors, 3,000 other worlds; profile overrides. | More people does not equal better behavior; scheduling is not uniformly enabled in the three cities or custom profiles. Preserve intentional caps and apply the new schedule service consistently through configuration, not by copying Cape Town coordinates. |
| `sim.js:104–148`: tile-seeded IDs, density from mapped paths and places, random branch choices, wandering pedestrians; `shifts.js:3ff`: five hardcoded hubs, five role patterns, greedy selection of an edge nearer the hub. | Stable IDs are a good starting point but there is no assigned actual home/work entrance or complete route. Greedy geographic progress can get trapped by one-way connectivity, barriers or the wrong sidewalk. |
| `sim.js:321–353`: far actors nap, with bounded catch-up (150 simulation seconds); hidden/offscreen home shifts go far without a destination; indoor activity is largely a timer. | After a long time skip or leaving a district, the same commuter cannot reliably reconcile to a particular home, shift or service. A visibility optimization is substituting for a life event. |
| `sim.js:474–475`: saves ID, kind, edge keys, offset/direction, speed, RNG and hue; reload reconstructs basic far actor records. | Active destination, route leg, occupancy, side, activity and reservation are not in this serializer. Do not assume the actor's entire active day persists merely because the ID does. |
| `walkway.js:21–26,43–44,51–80`: derives usable sides, caches reachability by graph edge counts, uses geometric crossing/junction connectors and traffic gap checks. | Useful movement primitives, but no durable side/level/portal route graph. Same edge counts can hide geometry changes. A new boundary, stair, overpass or closed access point needs explicit invalidation. |
| `habits.js:6–9,19–34`: nearest door in radius, straight off-road activity motion and return; taxi ride state hides actor until a time limit. | Nearest door can be across a wall or on another level. A straight move can cut through props. Taxi timer does not bind passenger to a particular trip/seat/stop, and returning to the previous cursor is not a journey. |
| `streetlife.js:37–50,78,97–127`: grouped activities, trading/still casts, setup/pack-away, free-placement checks, near spawn/retire. | Excellent anchors for more density. But keeper and scene casts have separate activation paths from wandering/scheduled actor records: assignment and occupancy need one coordinator to avoid two unrelated people simultaneously filling one role. |
| `sim.js:41,399–411`: 155m/820m simulation bands, 320 cars and 640 pedestrians in draw selection, simpler bodies beyond 60m; `rig.js:19,77–109`: only 20 close full rigs, swaps with hysteresis, static pose correction and >4m position-error teleport. | Budget-aware architecture is good; hard shadow/visual handoffs and teleports are suspect for the reported stick-to-human and phase-forward behavior. Instrument and reproduce before ascribing every visible jump to this branch. |
| `sim.js:138,446–461`: mutable RNG and time-based procedural gait; `climate.js:69–73`: umbrellas are separately instanced by mutable seed, with ground-relative offsets instead of hand pose. | RNG changes can alter umbrella assignment/colour and animation phase. Walking on the spot or wobbling while waiting is plausible if locomotion follows desired speed rather than resolved displacement. Umbrella geometry is not held in the hand. |

Do not throw away SOMA, existing gap-in-traffic checks, role scenes, actor identity data or renderer. The agent should redesign internals only where they cannot meet the following contracts.

## 1. Make pedestrian topology a shared service

Build routes from legal **walk surfaces**, not street centre-lines or raw nearest-place distance. Keep the existing road graph for macro connectivity; add a pedestrian graph of side segments, crossings, property gates, ramps/stairs, transit platforms and door portals. Stable nodes carry tile/footprint/level IDs and positions; edges carry length/time, surface, permissions, crossing kind, and version. Portal transforms belong to the same parcel and level system used by building rendering and collision. An interior on a slope is not an adjacent ground-level sidewalk merely because their x/z coordinates agree.

- Derive same-side sidewalk paths from actual bounds and furniture clearance. Validate links against buildings, walls, parked vehicles, fences, construction and terrain. Preserve left-hand road behavior; use existing safe crossing/gap logic for legal crossings. At a busy intersection, waiting is a valid route state.
- Use cached A* or hierarchical region/side route queries; resolve short local movement through a walkable corridor. Do not feed every NPC through the national driving router. For unloaded destinations, create a coarse route to tile/portal and finish local geometry when the necessary tiles are ready. If blocked, wait with a reason or replan to a reachable alternative. Never choose a path across a wall simply because the destination is near.
- Invalidate affected corridors on actual road/surface/door revisions, not merely edge count. Re-baking an entire city because someone moved a chair is unacceptable.
- Separate route solver (goal/corridor) from movement solver (bounded speed, acceleration, collision and separation). Existing `src/core/navmesh.js` and `src/core/crowd.js` are worth an adapter spike; compare connectivity and costs against the current street walker before expanding. Use navmesh as connectivity where appropriate, not as replacement collision or a prescribed animation spline.

Suggested diagnostic: click an NPC in Edit QA, draw their next three local legs and final destination marker with side/level/owner IDs. Show elapsed wait, invalidation reason, current path status and the rendered footprint. That makes a pathfinding defect distinguishable from collision, animation, schedules and loading.

## 2. A schedule is a commitment to places, not a clock-driven wander

Define a compact `ActorDay` associated with the existing identity (the identity companion owns stable demographic and memory data). Each plan entry has a time window, activity, real place ID, capacity/slot requirements, fallback, duration and next obligation. A place directory exposes verified playable entrances, role anchors and availability. A commuter's work assignment should resolve to a plausible fictional shop, office or site, not a real household/person inferred from map data. Different cities and day types can choose their own authored schedule templates; use deterministic random offsets so the whole crowd doesn't leave at exactly 07:00.

One owner for the journey state:

**plan → route pending → walk → queue/board → ride → alight → walk → enter → perform → leave**. Direct walk trips skip transit; failed legs enter a visible wait or reroute state. Temporary activities (phone, look around, brief chat, weather shelter) suspend rather than replace a valid plan. The same applies to gameplay disruptions: reserve or release the slot once, and return to an appropriate plan entry when the activity ends.

For the far tier, advance the logical day using scheduled arrival windows, elapsed time and events rather than looping every two simulation seconds for every person. For a nearby actor whose path traverses a player's view, do not teleport just because its appointment time was passed. Missing a connection, waiting at a door, or being late is coherent. At save/load, migrate older records to deterministic initial plans and persist only committed mutable state (destination/leg/progress, occupancy, last logical time, action progress, appearance seed, identity reference). Do not persist ephemeral navmesh polygon IDs without a stable anchor fallback.

### Transit should connect existing rank and station assets to actual journeys

Declare route, trip/service definition, stop sequence, boarding and alighting anchor IDs, capacity, dwell and travel duration. Use the existing taxis/ranks/rail paths where they genuinely support it; route identity and vehicle lifecycle must be shared by the seat manager. Begin with a single **fictional in-game taxi service** between two connected hubs rather than promise all real Minibus routes. A boarding reservation binds actor ID + vehicle/trip + seat. Full taxi: wait or choose another eligible service. Cancellation: remove reservation and replan. Alighting: same actor appears at the destination stop, never their old curb. Never spawn a new passenger to decorate an approaching vehicle if it already has occupants. Existing `trains.js` distinguishes non-stopping passing trains outside the detailed cities; do not claim a usable stop unless boarding, service, path and capacity are proven.

Future rail/bus/maps can consume the same service schema. Model the game timetable explicitly; local operator data, where licensed, can guide route geometry, not falsely imply a current real timetable. GTFS is a useful vocabulary for stop/trip/stop times and frequency-operated route patterns.

## 3. Give crowds purposes in places

Every activity asset can advertise typed interaction slots instead of requiring hand-placed NPCs. A slot specifies position/rotation/level, body posture, approach/release anchors, capacity, compatible action tags, accessible hours, and optional held prop. The procedural parcel generator owns physical slot clearance; the population system owns occupancy. Reject a slot inside a wall or road, with no viable approach, or in a missing tile. A scene should create demand, not always a new actor.

- **Taxi rank:** boarding queue, waiting seat, rank worker, trader counter/customer side and loading bay. Agents should walk between them, queue to capacity, then clear the path to board.
- **Spaza or corner shop:** one reserved keeper slot, shelves/replenishment role, customer queue with visible service, shopper exits. A closed shop should not have customers permanently frozen outside.
- **Construction:** worker slots, site equipment, break seating and controlled perimeter; workers use role-appropriate visible actions, passersby remain on pedestrian path.
- **Parks:** capacity-aware seats, walkers with routes, informal games, parents/groups and exercise slots, varying through hours and weather.
- **Residential/backyards:** occupied by fictional residents where the playable layout allows; washing lines, garden tasks, doors and shared edge activity, not generic people stranded in the same position.
- **Rail/street corner:** shelter and tickets, vendors, station approaches, resting seats. Social group slots should be separate from path throughput, preserving pedestrian and vehicle clearance.

Bind the character, activity animation, real model/prop and placement as one transaction. If a stall is unavailable, the keeper and ordering customers should become free to do something else. Use verified assets and authored local area profiles; local authenticity means differing ordinary activities, not demographic stereotypes.

## 4. Keep a single actor through every representation

The full SOMA body and simplified renderer should consume one locomotion/action snapshot: resolved position, facing, velocity, gait phase (derived from travelled distance), foot/seat contact, current pose, action progress, wardrobe reference and occupied hand/prop sockets. Split immutable appearance and motion seeds from decision RNG. Update gait at physics/simulation cadence; stop gait when blocked, blend into standing/turning, accelerate naturally after a pause. Near characters share foot IK/grounding where this is affordable; medium silhouettes can use reduced poses but must retain outfit, approximate stature, prop and motion.

Pool the existing 20 full rigs initially. Promotion should occur before prominent close encounters based on visibility, distance, interaction priority and hysteresis, not only nearest position. Prepare a matching pose/appearance first, switch representation atomically, and never draw both or neither. Preserve action progress and collision owner. Demotion must not interrupt a conversation, seat use or door transition. Replace large visible snap corrections with bounded route/collision reconciliation; immediate snaps are acceptable for legitimate occluded portals or a fresh load only. Log and investigate every unexpected snap.

Umbrella regression: acquire or fold once using persistent prop state and rain thresholds with hysteresis. Mount the canopy to a grip socket for the full rig, and matching sampled wrist transform for the simplified renderer; a seated person or indoor occupant needs appropriate pose/state. Colour is an immutable appearance variation, not the value of the latest route decision. Walk, turn, sit, step indoors, return outside, open/close and switch LOD in continuous rain without flicker or head intersection. Use the same mechanism for grocery bags, phones, work tools and sports props.

**Separate simulation LOD from render LOD**. Current near/medium/far distances and representation caps are baseline values, not promises. Near movement can run at fixed cadence with local avoidance; medium routes can advance at a lower frequency with interpolated display; far actors update from event buckets and coarse trips. Spatial bins support local neighbor searches rather than every person scanning all actors. Pool models, queue role decisions by time, and budget corridor queries across frames. Don't solve all 8,200 actor routes, run thousands of SOMA bodies, or rebuild crowd resources every render frame.

## 5. Tests that an implementing agent should add before claiming progress

Start with one representative Woodstock corridor (Victoria Road + station approach + adjacent housing), then Jozi and Durban districts with their respective profiles. Create deterministic test fixtures, based on existing `tools/habits-test.mjs`, `tools/walkway-test.mjs`, `tools/streetlife-test.mjs`, `tools/riglogic-test.mjs` and `tools/rigloose-test.mjs`, rather than invalidate all existing tests for a rewrite.

| Acceptance case | Evidence / failure gate |
|---|---|
| Follow a resident on a continuous home → taxi rank → actual shop → home loop. | Same identity, explicit route and doorway/slot arrival, no unexplained hidden actor or return to old curb; test in real gameplay, not just an array of IDs. |
| Same tile but separated by wall; accessible door on wrong level; overpass; sloping access stair; street crossed by traffic. | Zero off-surface/wrong-level committed route segments and zero wall traversal; wait or choose legal alternative. Crossing respects existing traffic behavior. |
| Twenty people try to occupy five seats and two counters. | Exactly the available occupied slots; queues or alternative goals for remainder. A retired scene frees slots, no duplicates. |
| Full taxi, delayed/canceled trip, passenger saves midway, stop unloads while player leaves. | Stable passenger ID/seat and correct destination. No double booking or permanent invisibility. |
| Leave district for >150 simulation seconds and skip to evening; return/save/reload during work or an indoor visit. | Schedule resolves to plausible appointment/door/occupancy, no duplicated bodies; far advance stays bounded, no global per-NPC replay. |
| A blocked pedestrian stops, talks and resumes while camera crosses 46m/64m rig thresholds. | No inexplicable >0.25m visible representation jump (initial budget to calibrate), no zero-/double-drawn transition frames, no outfit/pose swap or walking in place when resolved speed is effectively zero. |
| 70 wet-weather pedestrians turn, sit and transition indoors across tiers. | Stable umbrella attachment/colour/visibility, no canopy replacing a head, no prop loop on completed action. |
| Controlled street benchmark at 30/60/120 Hz and representative dense market. | Report same seed/route/input and machine baseline vs change: p50/p95/p99 frame and actor update times, active rigs, draw calls, path requests, pending-route age, duplicate slot/actor count, visible snap count, peak memory. No unmeasured nationwide density increase; keep queue bounded while existing streaming and vehicle gameplay stay responsive. |

## Implementation order and research

1. Add diagnostics and route/identity schema tests; prove the actual sidewalk topology and place validation.
2. Implement one resident loop using an actual local place directory and one taxi service. Test saves, streaming, wait and absence before expanding.
3. Reconcile scene casts with reservation/occupancy registry; validate context activity against physical placement.
4. Fix LOD/pose/held-prop continuity; measure costs. Expand across Cape Town/Jozi/Durban profiles and only then increase actor/slot density countrywide.

Relevant primary documentation (architectural references rather than engine-replacement proposals):
- [Recast navigation introduction](https://github.com/recastnavigation/recastnavigation/blob/main/Docs/_1_Introduction.md) and [Detour path corridor source](https://github.com/recastnavigation/recastnavigation/blob/main/DetourCrowd/Source/DetourPathCorridor.cpp): local walkable corridors, feedback from resolved movement, and stale-path invalidation.
- [Epic Mass Gameplay](https://dev.epicgames.com/documentation/unreal-engine/overview-of-mass-gameplay-in-unreal-engine): separable representation and simulation levels, slot-oriented object interaction, and work scheduled by relevance.
- [GTFS schedule reference](https://gtfs.org/documentation/schedule/reference/) and [frequency-operated base add-ons](https://gtfs.org/getting-started/features/base-add-ons/): a useful data model to borrow for clearly fictional in-game services, stop sequences and transfers.

The end goal is not more randomly placed animated models. It is a neighborhood where an NPC has a job, the job has a physical location, the route is legal, the action fits the furniture, and the same person can be followed from one end of the day to the other.
