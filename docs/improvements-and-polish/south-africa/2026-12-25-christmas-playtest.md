# SOUTH AFRICA — Christmas playtest V2: Backyards, Alleys & Encounters

**Date:** 25 December 2026 (SAST)  
**Target:** current South Africa open-world template in anticalvin/newn0ise.  
**Status:** player-reported observations and requested features, with source leads reviewed at main `bab7919` (asset-library-only merge #440). Not independently reproduced in a physical game session. No code changes in this handoff.

## Headline and delivery scope

**Backyards & alleys** are the visual headline: stop treating the empty spaces between mapped buildings as leftover ground. A fully connected, fair police encounter system is the critical gameplay workstream. Indoor searching, physical interaction and terrain-integrated entrances are the other major vertical slices. This expanded V2 supersedes the first ten-issue handoff; it combines the entire playtest and adds a concrete systems contract.

## Mission for the implementation agent

Take the new house-entry/search loop from a promising feature to a polished, fully simulated game experience. This is a cross-system upgrade, not a request to rewrite unrelated working mechanics or flatten the new artistic direction. Fix encounter fairness and the player-recovery soft lock first, then deepen indoor interactions and connected residential/urban parcel artwork. Use the existing South African asset library, including all recent modular packs; do not introduce duplicated runtime systems or import the whole catalog. Preserve existing save data and controls, and verify in gameplay, not only with unit tests.

## Preserve these successes

- Seamless building entry/exit (no obvious load screen); automatic first-person interior view feels appropriate.
- Atmospheric, darker interior lighting feels realistic. Do **not** solve visibility by globally brightening it.
- Searching a house is already enjoyable and could become an important gameplay loop.
- Police taking money after an arrest can feel like a meaningful consequence; do not accidentally remove that.
- Recent house shape/color/material variation and front-yard boundaries are moving in the right direction. Build on those exact systems and the new asset palette rather than reverting them.

## P0/P1 — encounter integrity and player-state recovery

### SA-C25-01: Police see and damage the player through solid buildings (P1)
**Observed:** while playing, officers appear to detect and shoot the player through buildings. Exact location/coordinates not supplied.  
**Expected:** opaque building geometry occludes NPC visual acquisition, through-wall prompts and game damage; reasonably visible openings behave as appropriate. An officer may remember last known location and search, but should not have current omniscient knowledge when occluded. Player-side and NPC-side collision/visibility should agree.  
**Source leads:** `police.js` wanted/seen state, `armed.js` game NPC combat abstraction, `solid.js`, `buildings.js`, streamed interior/exterior collision. Inspect current implementation and existing visibility helpers; no real-world weapon advice.  
**Acceptance:** two controlled encounters on opposite sides of a rendered solid wall and on different floors: neither phantom detection nor damage; repeat without wall as a positive control. Test doors closed/open, corners, building streaming transitions and first-person indoors. Record video and state trace; never make visual markers imply an unseen NPC knows the player's location.

### SA-C25-02: Gang warning icon leaks through buildings (P1 visual information)
**Observed:** warning/exclamation mark appears above gang NPCs through a building.  
**Expected:** marker only appears within suitable nearby and relevant awareness context; occluded marker hidden. No omniscient wallhack icon. Threat behavior is fictional NPC authored state, never inferred from neighborhood, ethnicity or housing status.  
**Acceptance:** approach a nearby visible NPC, enter their awareness range, receive the correct indicator; walk behind opaque wall or leave range, indicator disappears; return and verify it responds consistently. No expensive global per-NPC check; use existing nearby/update budget.

### SA-C25-03: Police arrival blocks player interaction/combat (P1)
**Observed:** in/around houses when police come, weapons cannot be selected and punches do not work; NPCs block actions and the encounter glitches.  
**Expected:** one explicit player interaction state governs allowed input. Preserve legitimate lockouts, but ordinary play remains responsive; the player should be able to select in-game equipment, use normal combat, or choose surrender as applicable. Never leave the player stuck in a house interaction mode or UI focus state when an encounter begins.  
**Source leads:** `brawl.js` input gating, `indoors.js` active building/search, `custody.js`, `ko.js`, shell/control/pad contexts.  
**Acceptance:** when police arrive during indoor search, cancel/close any active interaction predictably; verify keyboard, mouse and DualSense parity for item selection, regular movement, combat and surrender. Return to normal play with no stuck panel, frozen actor or duplicated actions.

### SA-C25-04: Knockout shooting/recovery loop leaves player trapped (P0 playability)
**Observed:** officers knock the player out or shoot them down, remain standing around, wait for recovery, and immediately begin attacking again. This repeats and traps the player.  
**Expected:** exactly one encounter outcome, then a coherent recovery transition. A policing interaction must not repeatedly punish a downed player or release them into the same immediate attack state.
- Conscious and stationary: a deliberate hands-up/surrender option; show arrest/escort/transport to the station or jail, then release after the fictional bail/penalty step. Avoid an involuntary surrender merely because the player stopped moving.
- Knocked unconscious while officers are involved: settle the fictional consequence once; conclude the active encounter rather than repeating attacks. If incapacitated after shooting, show a short emergency pickup/ambulance trip and hospital arrival/discharge, then restore control at a safe valid location.
- Police cash deduction and hospital charges should be transparent separate transactions, not repeated debits; cap deductions at available cash. **At zero cash, complete the same arrest/recovery and hospital-release flow for R0. No money must ever soft-lock gameplay or force the player to stay unconscious.** Existing debt/impound UI can remain as non-blocking optional consequence where appropriate.
- Restore player health, input/camera/control state and a safe grace transition. Clear relevant stale encounter state without globally resetting unrelated NPCs or game progression.
**Source evidence:** `ko.js` explicitly documents getting up at the same place after a short time with 60% health; `custody.js` already defines settlement using the available cash, arrests, station release, outstanding debt and impound. Current custody aim excludes home/driving and needs context-aware interaction. Reconcile the existing state machines around one end-of-encounter owner.
**Acceptance:** repeat knockout, surrender, hospital and release scenarios at R0, partial cash, and sufficient cash; check one debit per outcome and no negative balance, no repeating incapacitation, no double reward or loss after reload, no NPC aggression during a captive transition, and clear return to controls. Validate regular gym knockout/non-police recovery remains intact. If transport cannot safely complete, use a brief coherent fallback at a valid station/hospital entrance rather than trap the player.

## P1/P2 — make the house interior loop tactile and readable

### SA-C25-05: Flashlight and separate item/weapon wheels (feature)
Keep the existing dark lighting. Add a visible player flashlight as an inventory item, equipped and toggled by the appropriate game controls; a real light cone and believable localized falloff with wall occlusion where supported. Light should enhance, not replace, atmospheric interior material/lighting. Design for accessible contrast without a piercing white glare.
- Two clearly distinct radial menus: weapons/equipment used for game combat vs general items/tools. Move spray can/painting tool into items; flashlight belongs with general items.
- Reuse actual equipment/inventory data and input routing; show the equipped item and its state; no duplicate inventory records, stuck wheels or global freeze. Keep keyboard/mouse and PS5 glyphs/bindings correct.
- Test both modes in first-person house interiors and outdoors, switch tools, toggle flashlight, leave/re-enter, save/reopen, controller cancel, and verify TV and indoor ambience remain unchanged.

### SA-C25-06: Physical objects and articulated furniture for all searchable contents (feature)
**Observed:** searching is fun, but currently feels too abstract; user wants actual objects for everything taken and actual drawers opening, rather than an invisible reward prompt.
**Desired game flow:** interact with the fictional container, animate the actual drawer/door, reveal visible item meshes, inspect/pick up an actual object, update inventory exactly once. Use generic contextual interaction and clearly communicate remaining contents; gameplay-only, no real-world bypass techniques. Include empty states, interruptions, closing again, carry/use/sell where already supported, and persistence across entry/exit. Model pivots and open/closed pieces separately. Keep variety and readable low light, and maintain the seamless first-person transition.
**Source leads:** `insides.js` records furniture and loot spots; `indoors.js` owns rendered interior and interactions; `belongings.js`, `goods.js`, economy/save and existing native asset catalog.
**Acceptance:** scripted fictional test interior with a drawer containing two items, one empty drawer, a cabinet and safe-style container. Take one object, close, re-open, exit/re-enter, save/reload: correct actual visual state, one inventory update, no duplicate or invisible item. Verify interrupt/escape and keyboard/controller parity.

### SA-C25-07: More spacious interiors without breaking real map footprint (feature)
**Desired:** interiors can be slightly larger/coherently rearranged to make them genuinely explorable even when mapped footprints are constrained. Preserve instant entrance and exit. Favor measured fit first; use a controlled interior-space transform with stable door/room anchors when expansion is necessary, not a visible oversized shell or extending real collision through the street. Keep camera, navigation, perception, acoustics, exit mapping and persistence consistent.
**Acceptance:** several narrow terrace, modest suburban house and larger flat archetypes; walk door-to-room-to-exit, open furnishings, confirm room scale and exit transforms across all cases; no visible teleport/loading break, no detached collision, no clipping neighboring buildings or props.

## P1/P2 — extend the property generator from fragments into parcels

### SA-C25-08: Incomplete lot boundaries and unseparated backyards
**Observed:** two walls appear on either side of the house front, don't wrap around the property; huge rear area may be one paved pad across multiple houses; lots can be traversed uninterrupted behind every building.
**Desired:** derive a coherent parcel from real footprint/street/adjacent lots and terrain, with front/side/back boundaries, a deliberate gate and yard access. Share one modeled adjacent boundary where lots meet; support gates and context-appropriate fence traversal without unwanted invisible blockers. Not every district should get the same wall: short masonry, timber, corrugated, palisade, low garden boundaries, hedges, shared courtyards, and maintained/distressed variants from existing packs.
**Source leads:** `plots.js` plotOf/wallsOf/seats, `yards.js`, `fences.js`, `stage.js`, `buildings.js`, parkour collision/grounding.
**Acceptance:** adjacent 3–5 real-world-derived residential lots; distinct stable lot IDs and rear areas, no overlapping boundary walls, doors and gates connect to street/house, physically traverse intended gap and test blocked controls. Include hillside and dense row-house cases.

### SA-C25-09: Backyards and alleys need purposeful detail
**Observed:** rear spaces feel bland and one paved texture spans many backyards; little obstacle/furniture/variety behind buildings.  
**Desired:** seeded parcel-local mix of grass, paving, bare strips and planted areas as appropriate: washing lines with actual garments, bins, wheelbarrows, garden appliances, pots, chairs, stoep, small shelters/storage and resident activities. Residential yards should differ and read as owned spaces; avoid dropping identical kit everywhere. Urban inter-building voids are genuine service alleys with dumpsters, loading/doors, pipework, waste/repair condition, street-life and human activity, including dignified depictions of homelessness where contextually appropriate. No association of homelessness/poverty with automatic threat. Keep meaningful walkable paths while creating believable obstacles. Use earlier backyard, service lane, reclaim/reuse, distressed street, architecture and common-area packs.
**Acceptance:** street, backyard and alley render/physical walkthrough at player eye; visually distinct lot treatments, anchored clutter not scattered randomly, obstacle and passage tests, streaming/persistence and predictable reset behavior, frame-time comparison.

### SA-C25-10: Cars and objects overlap fences / each other; front-yard slabs float or sit above terrain
**Observed:** cars clip through fences or overlap props; some new yard/front-extensions sit like rectangular blocks on top of the map instead of being blended in, recalling old floating forecourt problems.
**Expected:** use a shared parcel placement validation pass, oriented asset envelope vs wall/building/vehicle/route constraints and terrain support. Relocate parked car within permitted parking/driveway area or skip candidate if no clearance; never overlap a wall. Yard surfaces meet existing ground, sidewalks, driveways and house thresholds. Preserve real slope, no global terrain flattening or large arbitrary slab.
**Acceptance:** steep and flat test lots, fences + parked cars and props, driveway and doorway approach. Validate footprint intersections, sample ground under yard border and transition, test street driving and pedestrian walking, inspect multiple angles from player eye. Check visual mesh and collider bounds agree; avoid covering up glitches by hiding collider only.

## Where to start

1. Reproduce SA-C25-01/03/04 with a repeatable test scenario and capture current main version, location, input device, state transitions; fix recovery and occlusion regression first.
2. Extend one fixture + physical item end-to-end with save/load, flashlight and item selection, then scale by item/category IDs using the assets already authored.
3. Extend one real residential block with contiguous front/side/back parcels, accessible gate, compatible yards and urban alley beside it. Prove the placement rule on flat, sloped, dense and sparse blocks before countrywide rollout.
4. Retest earlier urban glitches, traffic queues, existing interior/camera/radio/TV controls, safehouses, controller parity, terrain performance. Run existing release checks and actual game journeys; no claim of completion based solely on compilation.

**Important:** preserve stable SOMA Flow movement, existing wanted/arrest/vehicle/economy behavior except identified defects, real elevation, and user-approved artistic identity. Master V5 governs gameplay vision; AAA Overhaul V2 governs technical quality; Visual Atlas and the asset library govern art and location context. This playtest handoff is an additional, specific acceptance contract.

## Additional player-reported observations and expansion targets

### SA-C25-11: Parked cars intersect bumpy roads (P1)
**Observed:** parked cars visibly sink/clip into uneven road surfaces.
**Desired:** park against the same authoritative, level-aware drivable surface as moving cars, sampling the four wheel contact areas and fitting a plausible rest orientation. Include terrain pitch/roll and vehicle dimensions; don't simply lift the chassis or flatten the road. Reject locations outside legal parking/shoulder areas or with insufficient obstacle clearance. Visual and collision transforms must agree.
**Acceptance:** varied inclines, crown/camber, speed bumps, shoulders and transitions, with different wheelbases, two-way traffic and streaming changes. Draw debug contacts against the actual exported/rendered road, test car spawn and reappear. No sinking, floating, one-wheel placement or teleports. Also retain earlier A19 stopped-traffic queue non-overlap regression.

### SA-C25-12: Isolated construction and mismatched NPCs (P2)
**Observed:** random construction props spawn alone, and nearby people behave as idle civilian groups rather than a believable work site.
**Desired:** construction is a typed location cluster, not an isolated item. Combine the already-authored construction/road maintenance packs with site extent, fencing/hoarding, realistic stage-specific piles/materials, temporary signage, worker facilities, and ordinary fictional worker animations/roles. Active sites have coherent staff and activity appropriate to their phase, paused sites look paused, and neighboring civilians remain on public routes. Keep road, entrance, walkway and transit access clear; avoid unnecessary real construction instructions.
**Acceptance:** compact residential build, urban infill, high-rise and municipal streetwork. Each has a recognizable stage, coherent prop clusters and contextual NPC roles, no workers standing inside machinery or lanes, no unwarranted clustering of idle groups. Verify day/night and streamed state; do not fake permanent activity on inactive sites.

### SA-C25-13: Footpath/yard extension appears raised like a block (P1)
**Observed:** path toward front doors looks like a raised rectangular block placed on top of ground.
**Desired:** one ground-following path/threshold surface built from actual porch/door and sidewalk entry anchors. Integrate edges, material changes, grade and drainage with underlying local terrain; appropriate steps/ramp for real grade differences. No arbitrary slab above the map and no global smoothing of the country's elevation.
**Acceptance:** flat, crowned, steep and narrow lots; path is reachable from sidewalk, terminates at correct gate/door, no collider discontinuity, surface flicker or grass through cement. Validate rendered and walkable surface together.

### SA-C25-14: Rain NPC umbrellas flash, intersect head or hang unattached (P2)
**Observed:** moving NPC umbrella flickers and appears inside head or not held.
**Verified code lead:** `climate.js umbrellas()` positions the canopy from actor ground/height plus a fixed offset, using an instanced mesh. It doesn't reference an actual posed hand target. That is a concrete explanation for incorrect holding; the flashing cause still needs reproduction.
**Desired:** deterministic umbrella ownership per nearby NPC; pose/hand anchor with plausible grip and canopy clearance through walking, settling, sitting and turning. Handle changing actor tier/visibility and rain transitions with stable identity and hysteresis. Far impostor may use an approximation but never appear twice or flash as actor changes LOD.
**Acceptance:** rain transition dry→wet→dry, 30/60/120Hz, 3 camera distances and moving actors on steps. Instrument attachment owner, transform and visibility. No head intersections, duplicate umbrella, frame-to-frame flicker or abrupt sliding from hand. Preserve actor diversity and frame budget.

### SA-C25-15: Parks need complete activity/dressing and vegetation (P2)
**Observed:** parks are often sparsely furnished or empty.
**Desired:** type parks by actual parcel and local function: neighborhood play, picnic/braai, sports field, city square, promenade or botanical/open green. Build purposeful clusters using existing benches, bins, shelters, paths, playground/outdoor gym, sports seating, shade and climate-appropriate flora. Don't block routes or fill active sports space with random plants. People should have plausible leisure activities and destinations tied to available objects.
**Code leads:** `clutter.js` existing park picnic locations and `leisure.js` reads placement, `flora.js` for regional vegetation. Extend those links rather than scattering a second unrelated population.
**Acceptance:** walk three local park types in Cape Town, Joburg and Durban; identifiable entries, functioning paths, seating/shade, appropriate vegetation density and purposeful activities. No props on road, pitch, stairs, accessibility path or inside building; maintain streaming and performance.

### SA-C25-16: Graffiti needs denser, credible wall clusters (P2)
**Observed:** current graffiti is too spaced apart on walls where graffiti is already appropriate; alleys still have large blank stretches.
**Desired:** retain existing tags/art, selectively add layered smaller work below, beside and around, on appropriate adjacent wall facades. Use variation in age, scale, style and paint wear; no identical stamps, no blanket citywide graffiti, no painting glass/doorways/signs/clean residential walls without a contextual reason. Preserve actual player paint edits and avoid duplicating decals on re-stream.
**Code lead:** `graffiti.js` already has original names and glyph strokes, a shared atlas and per-tile mesh. Add coherent wall-local clusters, stable IDs/depth ordering and a bounded per-tile render budget.
**Acceptance:** compare identical wall before/after, dense alley differs from low-wear residential facade, no z-fighting/floaters, no lost original marks or duplicated marks after reload.

### SA-C25-17: Physical window glass and connected interior exit geometry (feature)
**Desired:** game windows are actual interactable components. A valid fictional scripted break event visually changes glass from intact to broken and updates the corresponding collider/state; use object-specific fragments and a single state transition. The environment may offer a supported traversable opening only where the authored opening, landing and movement system permit it. Preserve a normal door route as fallback. Do not let a generic broken-glass decal act as an invisible wall or let the player walk through intact glass.
**Acceptance:** test sandbox intact vs broken window with an appropriate fixture, visible change, unchanged wall/frame mesh, correct collision, relevant SOMA traversal and valid landing, save/reopen and stream away/return. No infinite fragments, damage through unrelated wall, or duplicated breaking sound/state. This is a fictional game affordance, not real burglary or weapon instruction.

### SA-C25-18: Indoor search needs consistent fictional quietness/awareness feedback (feature)
**Desired:** define clear authored gameplay noise events and player movement states. Walking, running, heavy interactions and crouched movement should communicate distinct in-game noise feedback. Crouch has no routine footsteps/noise contribution in the requested stealth mode (except explicitly authored noisy actions). Avoid global sound muting: preserve ambience and audio accessibility. Abstract 'noticed/not noticed' UI based on game event state; not a real-world evasion guide.
**Acceptance:** same synthetic room, controlled movement/interaction states, inspect game event stream and UI. Crouch emits no routine noise events; explicit noisy interaction has a distinct event; normal state restores standard movement; muted audio does not silently alter simulation. No random alert without a game event or player-visible cause. Maintain existing parkour, camera and controller behavior.

## Implementation contract A — police overhaul: one authoritative encounter lifecycle

The player wants the fictional police experience to make sense, not a constant stream of invincible NPCs. Use the current `police.js`, `dispatch.js`, `law.js`, `custody.js`, `brawl.js`, `ko.js`, `indoors.js`, world collision and UI input ownership. They may be reorganized substantially where required; preserve established outcomes, wanted/heat effects and existing economy/vehicle interactions with save migration and behavior tests.

### State ownership and transitions

Treat the wanted level as a policy/input, **not** itself an encounter state. Give each active incident a stable ID, one explicit owner and one terminal outcome. World NPCs can have individual local states, but only the encounter coordinator can own player control and disposition; no other subsystem independently decides to revive/arrest or debit the same incident.

| Game state | Trigger and presentation | Required invariant |
|---|---|---|
| Routine | no active player incident; ordinary patrol and traffic | no automatic hostile behavior |
| Alert / investigate | a valid fictional event or awareness signal; clear contextual feedback | occluded presence is not equivalent to visual confirmation |
| Pursuit | current game perception establishes encounter | valid world routing; no ghost markers, clipping or through-wall harm |
| Unseen / search | current visual confirmation is lost | no omniscient current target; retain established game context; coherent feedback |
| Contact | nearby valid in-game interaction, environment context recognized | ordinary inputs work, no conflicting menu locks; indoor response favors close-range nonlethal game interactions |
| Surrender requested | deliberate hands-up interaction while valid | once accepted, transfer ownership to custody and stop hostile attack loop |
| Custody | escort/transport, station processing, release | one transport, one consequence, one transition, including R0 |
| Incapacitated | relevant health state reached; distinguish ordinary gym/non-police state | prevent repeated reward, damage or state changes while down |
| Medical recovery | scripted ambulance/hospital sequence for incapacitation as requested | one bill, bounded safe recovery, release regardless of funds |
| Released | valid safe destination and input restoration | no immediate attack loop from the resolved incident |
| Resolved / cleanup | terminal closure, persistence and streamed NPC handback | no live callbacks, stale icons, frozen controls or pending monetary transaction remain |

These are game-design semantics, not a simulation of real law enforcement policy or tactics. Use fictional abstract rule sets and existing collision/event services. No adaptation of real police/evasion techniques.

### World-space consistency

- A single shared game sensing/occlusion contract must consume the same opaque geometry and building/floor identity used by rendering and physical collision. Test current-vs-last-observed state explicitly. Markers must use validated screen projection and relevant nearby awareness, with hiding on opaque obstruction and unloaded actor.
- Integrate the indoors and outdoors interaction domains: one frame cannot be simultaneously claimed by indoor search, weapon/item wheel, foot traversal, combat, custody and hospital. Use explicit cancel and completion signals. Indoors favors close-range game contact and fair readable cues; exteriors keep street pursuits and normal wanted/vehicle loops. NPCs should use valid connected game locations, not clip through walls or magically appear inside locked/unavailable space.
- Separate simulation timestamps, presentation animation and UI delay. A cutscene callback cannot reapply a transaction; process each incident's outcome once, with an ID and write-ahead state or equivalent atomic save. Restore safely following canceled transitions, page refresh and device disconnect.
- Do not depend on perfect NPC navigation to finish the player's recovery. Bounded fallback to valid authored station/hospital entrance, fade/cutscene if needed, consistent objective text and re-enabled controls. Reuse existing `custody.js` settlement logic where suited; zero-money paths must never block.
- Add a small developer-only encounter trace with mode, transition reason, region/floor, player input owner, visible/occluded state, resolved incident ID and transaction ID. No private player details or production-sensitive logs. Use trace in tests and remove or gate it for release.

### Regression matrix (agent must demonstrate, not just assert)

1. **Occlusion:** solid building both sides, adjacent rooms, different floors, transparent/opaque window fixtures; blocked simulation damage and hidden markers where appropriate; open-space positive control.
2. **Transitions:** entry/exit while incident active, door/camera change, interaction in progress, moving/standing NPC and player, interruption of item wheel and drawer UI, keyboard and controller.
3. **Disposition:** normal arrest, deliberate surrender, downed by scenario, medical pickup and recovery, station/hospital fallback; test R0, partial and sufficient cash, repeat same callback, reload during each phase. Exactly one outcome and one applicable transaction per incident; no negative balance or stuck control state.
4. **Existing behavior:** normal civilians, unrelated wanted events, gym knockout, vehicle impound/recovery, traffic, properties, inventory, and saved game progression unaffected except specified changes.
5. **Robustness:** stream in/out, origin/tile boundary, high NPC density, 30/60/120Hz, frame stalls, exit and re-open session. No stale target instance, route teleport, duplicate NPC or hidden collider; ensure bounded cost.
6. **Manual proof:** short actual gameplay recording of an outdoor and indoor encounter, surrender/medical recovery including no-cash case. Report what could not be tested physically.

## Implementation contract B — the space between buildings

### Design the parcel before placing assets

The catalog has thousands of visual candidates, not a mandate to place all of them. Select by land use and regional reference, with stable metadata. For each residential property calculate footprint, front edge, setback, driveway/door route, side access, rear land allocation, adjacent lot boundaries and ground support. Keep a **lot graph** linking sidewalk, gate, door, side route, backyard, neighboring boundaries and service access. Shared boundaries must be authored once, not doubled. Use lawful/public geometry evidence and representative house types rather than guessing exact private property layouts.

Then create zone-specific clusters:
- Front stoep, plants, mailbox, driveway, gate and utility details; integrate path into real ground.
- Side strip, maintenance access, wall/gate, selected utilities; don't create isolated blocks.
- Rear: one intentional ground treatment per lot plus variation; washing, recreation, storage, gardening, utilities and person roles appropriate to the lot. Leave playable paths. Draw walls/fences continuously where supported, gates/openings where intended.
- Urban gap: decide **alley vs shared court vs loading/service bay vs landscaped setback** based on surrounding buildings and road connection. Render coherent alley frontage (service doors, dumpster group, drains, signs, wall details and graffiti clusters) rather than empty generic grass or paved expanse. People and activities should be grounded in actual place context, not assigned threat by socioeconomic status.
- Construction sites and parks: reserve whole site zones then fit appropriate structures, people and clusters. No arbitrary prop scattering.

**Verified source lead:** `plots.js` already computes a rear parcel and `wallsOf` explicitly attempts rear and two side runs, while `yards.js` uses point/ground clearance; `tools/plots-test.mjs` exists. The user's incomplete visual boundary may be downstream in rendering, sampling, eligibility, neighbor conflict or collision—not absence of the entire algorithm. Audit which polygons, walls and gates are accepted/rejected before replacing indiscriminately.

### Accept an outdoor block only if

- Each viable lot has continuous, visually appropriate boundaries that match collision; doors/gates actually connect, no disconnected front walls masquerade as a parcel.
- At least one clearly usable backyard is detailed in every representative appropriate lot, with localized texture, meaningful asset groups, not ubiquitous repetition. Respect parcels that genuinely lack yards.
- Car and prop transforms are clearance-aware and supported by the authoritative surface; no object phases through fence or sinking into road. Verify fixtures on steep terrain and protected sidewalks.
- Alley clusters add life and traversal without blocking exits, stairs or roads. Preserve original graffiti, add context-sensitive layers and keep signage anchored to real places.
- Detail survives streaming, far/near LOD and save/reload; only necessary assets enter visible tiles, avoid loading archives wholesale, use existing bake/kit batching and test frame-time tails.

## Agent execution order, revised

**Lane 1, release-blocking game state:** SA-C25-01/02/03/04 and encounter contract A; no player soft lock, no wall-through damage.
**Lane 2, visual headline:** SA-C25-08/09/10/11/13/16 and contract B; complete one street with separated yards plus one urban alley cluster, then prove scalable generation.
**Lane 3, interior experience:** SA-C25-05/06/07/17/18; tactile object interaction, lighting, UI, stable connected rooms and authored game states.
**Lane 4, world life and atmosphere:** SA-C25-12/14/15; construction, weather animation, parks and vegetation.

Use parallel branches/swarm only for genuinely independent surfaces. Agree shared contracts first. Integrate and rerun cross-lane tests, build and required checks on latest main; never merge over unrelated updates. Report real gameplay evidence, remaining limits and any unverified findings. The user explicitly requested an implementation brief here, not a gameplay code change.
