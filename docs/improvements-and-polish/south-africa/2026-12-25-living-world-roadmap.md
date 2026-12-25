# South Africa — The 100× living world roadmap
25 Dec 2026. Design discussion and verified source leads at main through #440 (`bab7919`). Companion to Christmas playtest V2. This is direction and an outcome-led contract; the implementation agent should make its own decisions where code and tests justify them.

## What will actually make the game feel different

The world already has enormous breadth: national elevation and map data, streets, varied buildings, shops, property ownership, gym/training, transport, NPCs, inventory, markets, law, homes, radio and television. The next noticeable step is to make them belong to the same persistent world. The player should be able to visit a person/place today, discover what changed tomorrow, and recognize the neighborhood without a map. Don't hide bad seams behind more asset volume. Instead take existing behavior and make it coherent end-to-end.

## 1. A city of people, not just pedestrians

### Existing leverage
- `projects/templates/open-world/sim.js`: stable actor records, graph edge cursors, near/medium/far representation and budget. Constructor default is 700; the region manager overrides this to 8,200 Cape Town / 7,400 other city / 3,000 country, with profile-dependent overrides (see the [deeper identity audit](deep-audit-2026-12-25/identity-depth.md)). It has tiering and interpolation already. Do not multiply full-body rigs or per-frame pathfinding countrywide.
- `shifts.js`: seeded time-of-day roles and a small fixed stations array; `updateShift` sets pace while `towardHub` biases transit turns toward a hub. This is a start, not a confirmed full origin/destination schedule.
- `habits.js`: small events, door/stop selection, conversation, call, shop, jogging. `streetlife.js` has locally gathered people at real stalls/café tables; `market.js` already declares keeper and guest anchors.
- `rig.js`, `looks.js`, shared SOMA, `climate.js`: existing body, appearance, weather. Fix mismatch between logical and visual poses, umbrella anchors and LOD before adding an entirely independent animation stack.

### The new target
Give each persistent civilian a modest **identity record** (fictional ID and seeded appearance, household membership, role, bounded memory, schedule/commitment, current destination, coarse location). Keep identity independent of mesh/animation instance. Not everyone needs intensive simulation; state should advance coherently offscreen and physical representation should never duplicate or visibly jump at tier handoffs. A schedule contains concrete destinations: home, real mapped/programmed workplace, shop, community facility, gym, transit stop, park, social event. Use locally plausible activity profiles and varied daily schedules. Avoid ethnic, poverty or housing-status defaults for danger or wrongdoing.

**Goals, not random walking:** select a valid reachable destination, plan an appropriate path, move to it using existing roads/walkable graph and actual doorway anchors, perform activity, then leave for another destination. Shopkeepers actually occupy businesses, residents use their own homes, commuters follow known transport boarding points; staff, customers, tourists and construction workers have different routines. Do not make real private addresses or real persons into fictional NPC profiles. Keep generic generated assignments local and contextual.

### Social coherence
Use stable small social links: household, coworker, neighbor, regular patron. Conversation and meeting events should reference actual people/places and produce believable idle/movement transitions. Let witnesses and NPCs react to an in-game event coherently, distinguish personal awareness from omniscient world knowledge, and after disruptions transition to a safe ordinary routine. Give limited meaningful memory to near interactions, not expensive unbounded text histories; preserve relationship state across tile and save, with decay for unimportant interactions. NPC behavior should enrich lawful play too: repeat customers, work opportunities, friendship, community events and sports.

### Animation and presentation
One actor state should map to appropriate visual posture: walking, jogging, waiting, sitting, conversing, shopping, umbrella grip, carrying a bag, working at a stall, eating, entering/exiting door, boarding transit. Reuse SOMA gait, body support, hand targets, contact and movement intent where available. Transition speed and poses gracefully; don't warp a person forward, slide their feet, duplicate at LOD, or attach props through their head. Allow appropriate crowd avoidance, queues and local separation. A full rig near, lighter impostor at distance; far schedule can be event-driven, not live animation. Artifacts of approximate distant simulation shouldn't be visible to a player following an NPC.

### Success test
Observe a named fictional resident in a test block from home to transport/work, through an activity and back home; preserve identity and believable path across a tile transition and save/reload. Watch two neighbors encounter each other, a stall keeper serve customers and a commuter reach a real transit entrance. Rain changes appropriate activity and correctly held umbrella visuals. Run morning, midday and evening. Measure stable IDs, path completions, duplicate count, visible discontinuities, path/collision and frame-time budget at the same population/hardware; adjust budgets using evidence, not count alone.

## 2. The space between buildings creates the city

**Highest visual priority from playtests:** vast empty areas with nothing around or between buildings. Existing district color variety looks excellent, but large unclassified gaps, raised pads and redundant boundaries make it feel procedural rather than designed.

Use one deterministic site plan per block/parcel rather than unrelated generators independently placing fences, yards, parked cars and clutter.
- Classify gaps: front setback, private rear yard, shared courtyard, planted verge, urban service alley, loading bay, public square, park, construction plot, meaningful open terrain. Preserve truly open space where appropriate. Do not fill everything with random clutter.
- Determine usable ground polygon, terrain support, street entrance(s), building doors, terrain grade, services/driveway, neighbors and valid movement corridor first; then choose a regional asset palette already in the library.
- Place clusters by purpose: entry path + gate + mailbox; resident yard + clothesline + planting; alley + service doors + bins + drainage + local wall art; park + paths + shade + seats + activities. Expand density where it belongs and keep pedestrian, lane, accessible and doorway clearance.
- Stable parcel/zone IDs, per-zone occupancy and clearance index, actual collider bounds and visible surface support, local deterministic variant selection. Use cheap debug overlays exposing rejection causes. Treat terrain/road/visual mesh as same authoritative world surface. No global flattening.

### Single-boundary rule — no double walls
When a house already includes a patio or yard boundary, **do not wrap it with a second near-parallel whole-house wall**. Inspect authored footprint, wall segments and gate metadata; adopt the existing boundary where it makes sense, extend only its missing run, stitch corner/gate joins at supported ground heights. Adjacent lots should share one boundary edge. Keep a legitimate second fence only where there are truly separate nested zones with meaningful spacing and access (e.g. a private patio in a larger shared court), never as a duplicate generated skin.
- `plots.js` `plotOf/wallsOf/seats`, `yards.js`, `stage.js`, `fences.js`, `buildings.js` are existing starting points, not proof that they currently compose correctly.
- Test houses including authored patio walls, side gate, detached lots, two joined plots, row homes and slopes. Count duplicate/near-parallel overlapping wall spans, gate connectivity, clear door paths, collision and visible support. Parked cars cannot intersect fences or sink into bumpy roads. Fence visual and collider must agree; SOMA traversal still works for valid obstacles.
- The same plan must drive both visible surfaces and collisions. No separate rectangular ground pad perched on terrain.


### Split-level hillside houses: street entry upstairs, garden below
The creator described a characteristic hillside condition: the upper street meets the top floor of a house, the garden is accessed down a storey, and other houses on the lower street have their own independent street-level entries. This should be possible in the real terrain without forcing the whole block to one elevation.
- Derive front and rear levels from actual terrain samples and connected street/door anchors; treat vertical level as part of the parcel/door record. A house may enter at an upper storey, descend to living spaces/rear outdoor garden, and meet a separate lower property boundary. Use representative split-level architecture from the Woodstock hillside pack where its dimensions fit. Do not imply the lower street belongs to the upper parcel.
- Render proper supporting foundation, retaining edge, stair/landing and front/rear doors at appropriate elevations; reserve stair/path volumes and physically walkable routes. Boundary walls follow the local supported level and stepped grade rather than a uniform height across the block. Gardens remain separated by the single coherent boundary contract.
- No rectangular hovering slab, giant vertically stretched house or global terrain flattening. When the measured slope is too extreme for the selected house type, choose a better fit or leave a legitimate gap rather than force a bad placement.
- Acceptance: a fictional hillside block with two parallel streets at different heights, an upper-level front entry and lower rear yard; the opposite lower-street house has its own entrance at its street level. Walk continuously from upper street through home and down to garden, return, then independently approach lower-street property; verify grounded collision, no visible overlap or double wall, no unintended cross-lot through-space. Test several grades and a flat control.

## 3. Physical possessions, shops and economy

`goods.js` already defines each non-stackable item as one record with a single `at` location, condition and history, and fictional Stoep Market; `belongings.js` handles things and purchase/shelf/wardrobe; `deeds.js` already provides generated property sale/ownership. Connect rather than duplicate.

A store has hours, real seller, physical stock, display and purchase interaction. A home has a resident/owner, access, rooms, containers, furnishings, physical objects and persistent state; own property has storage/wards/garage. Visitors and delivery jobs create actual flow between places. Keep lawful businesses and activities equally worthwhile alongside fictional risk-driven gameplay. Give visible sell/resale or use value to meaningful objects, not arbitrary random cash prompts.

Inventory: one item ID, one owner/location, explicit state; physical drawer/door interaction and actual pickup, no double debit/duplicate/ghost objects after loading. Tie stocks to daily activity and store type, support replenishment/closed shops by fiction without modeling real retail backend. Vehicles retain actual stable garage identity, condition/customization and repair/fuel transactions. Existing game economy and cash counters must resolve once.

## 4. A reactive world with continuity

Systems should react at the scale the player can perceive: roadworks built/paused/finished, market opens and closes, rain changes the population and puddles, ordinary incidents lead to meaningful consequences, repairs restore props, shops and property state persist. Preserve coherent actor routes rather than endlessly resetting every frame; far world events can be compact state transitions based on game time. Use deterministic seed+day/shift and small save deltas, not a fully simulated whole country every frame.

For destructible props, use their actual mesh parts or intact tumbling bodies where appropriate (not unrelated exploding blocks); reset harmless world dressing at a distance under a stable policy, distinguish saved/purchased/destroyed state. For law/recovery use the encounter lifecycle described in Christmas V2; never let multiple systems own controls or settle a consequence twice. At zero funds recovery must still complete.

## 5. The first district that feels real

Choose a representative Woodstock corridor around Victoria Road and connected residential/service edges. Avoid claiming an exact reconstruction of private homes. Use the existing asset library (period facade components, street trade, backyards, service lanes, local homes, new common areas, grocery, service shops, transport interiors) plus actual mapped land-use, road and terrain. Demonstrate a coherent short journey:
1. Walk from a street into a gate and real usable yard, across to a neighboring public alley or shop; visually distinct surfaces and no double walls.
2. Visit a functioning store while a vendor/worker is present; take a physical item and pay, then see the same possession in inventory.
3. Follow a resident to their actual intended destination; see contextual weather/routines and stable identity.
4. Use a reachable interior and a related exterior; every entrance and exit is seamless, safe and coherent.
5. See park, construction and street service activity where appropriate, with local texture/detail and no collision intrusion.
6. Trigger a controlled fictional law/recovery fixture; exercise fair occlusion, deliberate surrender or safe hospital return, no repeat knockout, R0 support.
7. Drive a short loop: parked cars fit ground/fences, queues stop without overlap, smooth roads stay intact.
8. Leave, stream away, save/reload, return at a different hour; verify persisted people, owner/item state and meaningful world changes without duplicate actors/meshes.

Only then scale the successful **shared site rules, actor schedule and destination registry, interaction contracts and source-led palettes** to Johannesburg/Durban and beyond. Don't hand-place every block or use that single district as a skin countrywide. Report actual performance and visual before/after on consistent hardware.

## Execution
- First bug gate: Christmas V2 police occlusion/recovery input, parked car fit, traffic overlap.
- First visible gate: grounded coherent parcel boundaries, yards, alley cluster and park/construction context; use 2,762 distinct assets selectively.
- Next systems gate: persistent destination-based residents and purpose-linked scenes, then real inventories/shop and property interactions.
- Next scale gate: event-driven world continuity, save schema migration, performance and cross-city variety. Test each lane alongside shared SOMA, physical controller, terrain and existing game loops.
- Existing focused tests include `tools/plots-test.mjs`, `tools/habits-test.mjs`, `tools/streetlife-test.mjs`, `tools/goods-test.mjs`, `tools/deeds-test.mjs`, `tools/stride-test.mjs`, `tools/traffic-flow-test.mjs` and `tools/traffic-test.mjs`. Extend those and create reproducible integration journeys and measured screenshots. Show working gameplay, not just counts or compile success.
