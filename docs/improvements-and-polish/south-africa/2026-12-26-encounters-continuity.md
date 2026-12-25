# South Africa — Boxing Day playtest: encounters, continuity & tangible streets

**Priority implementation handoff · 26 December 2026 (SAST)**
Creator playtest observations, not claims of reproduced source defects. Baseline repository snapshot: main `4b004f633e4d29d3b5bbc0b6310b350dbb8dc66a` (#465 hospital art); latest user feedback takes precedence over older suggested tuning. Confirm the current integration branch and live version before changes. This is documentation only, not a gameplay patch.

## Start here — order of work

1. **P0 encounter integrity:** police cars intersect houses/each other; officers walk through walls, disappear/reappear; repeated NPC knockout; avoid invalid response/spawn and terminal loops.
2. **P0/P1 NPC continuity:** no identity changes, pop-in, duplicates or disappearance due to combat, tile/LOD switches, house entry/exit. Fix the recurring umbrella attachment/flicker.
3. **P1 hospital journey:** preserve excellent ambulance pickup animation, distinguish medical staff visually, use actual mapped health destinations and coherent authored public arrival/discharge areas.
4. **P1 tangible streets and properties:** functional vendors and true 3D storefronts, imported prop collision/knockover/reset, fence/yard and interior clearance.
5. **P1 pause consistency:** Escape must always open the new pause menu from normal gameplay, not the retired Resume / Clear Waypoint / Back to Editor panel.
6. **P1 driving feel:** raise selectable vehicle-class top speed across the whole country, not just the motorway; benchmark streaming, braking and contact.

Do not pile on new features until the entire encounter runs cleanly. The implementation agent may refactor/rewrite underlying internals where evidence warrants it. Preserve existing good behaviors, shared SOMA/physics/economy, save compatibility, controller and keyboard parity, performance, and unrelated current work.

## A. Police and house encounter redesign (highest priority)

### A1 — Police vehicles are real world bodies
**Observed:** multiple police cars stack in the identical position or merge into one another, including while driving into the player. Cars sometimes drive through the house during an active encounter. Officers also walk through walls.
**Contract:** one persistent vehicle/entity ID per spawned unit, reservation of nonintersecting spawn and stopping positions, standard vehicle collision and road/parcel clearance. Solve travel and placement against collision geometry, not a straight line to the player. A vehicle never navigates into residential interiors; an officer's transition from vehicle to foot uses the same valid exterior surface and door/portal representation as other actors. Keep vehicles distinct and physically separate in queues. If a valid position isn't available, postpone or skip the spawn rather than stacking, teleporting or clipping. Indoor and outdoor locomotion must agree with the visible geometry. Do not use invisible shortcuts, forced through-wall movement, or origin fallback. Reconcile previous [Christmas playtest V2](2026-12-25-christmas-playtest.md) and [recognition/crowds](2026-12-25-reputation-and-crowds.md) with latest code.

### A2 — Deliberate game pacing, not an instant chaotic response
**Observed:** house encounters escalate so fast that nothing is readable or satisfying. Creator wants stealth, crouching and quiet movement to matter, and an alarm interaction.
**Design:** make the fictional encounter a deliberate game state machine with legible entry, exploration, abstract alarm puzzle, escalation, encounter and terminal resolution. A fictional invented UI puzzle (not a simulation of any real alarm, bypass technique, procedure or real police response timing) can change an authored game-state meter. Show clear feedback for game movement/noise and scripted tension. Crouched gameplay uses the existing movement state and a consistent game-only noise modifier. Tune fictional pacing with playtests, not real emergency/security data. Maintain player agency and return to free roam: no accidental permanent lock, invalid path or repeat response loop. Separate crime campaign missions from optional free-roam encounters and don't make peaceful ordinary homes inherently hostile. Use fictional authored drama, not real-world instructions.
**Preserve:** instant first-person interior transition, darker atmosphere and the new flashlight (creator specifically loves it).

### A3 — Persistent combat and knockouts
**Observed:** an occupant knocked out by the player wakes after a few seconds, fights again, repeats indefinitely. NPCs disappear when punching starts; police agents vanish/reappear. Creator wants in-game money from combat interactions.
**Contract:** separate health, combat animation, encounter lifecycle and actor identity. A resolved incapacitation is persistent for that encounter, including exit/re-entry and LOD changes; no animation completion or rendering despawn silently reactivates combat. Any game-only reward is single-claim against a stable encounter/actor ID, not driven by repeated knockdown animation; use existing inventory/Purse. If context calls for a cleanup or recovery scene, progress coherently once, without spawning a clone or losing state. No repeated KO/recovery trap, no unpredictable duplicate entities. Preserve normal combat and lawful play. Test the entire lifecycle rather than just the impact animation.

### A4 — One testable owner for the encounter
Use existing encounter, actor, vehicle, indoor/outdoor, collision and recovery systems; identify actual ownership before adding anything. State transitions are idempotent and observable: actor IDs, world/venue IDs, unit reservations, health/condition, encounter outcome, reward or charge, return of input. Render distance never decides encounter outcome. All collision tests refer to the same geometry as doors, room mesh, vehicle bodies and barriers. Keep documented failures distinct from proposed fixes; trace actual causes and attach before/after playtest evidence.

## B. NPC identity, streaming and visual quality

### B1 — A person remains the same person
**Observed:** entering a house creates a person; going outside then returning changes them. New crowds occasionally pop in; civilians and police disappear during combat.
Stable actor IDs and deterministic household/venue occupancy records, stable visual seed, clothing/appearance, role and current state. Generate on first visit when needed, then retain. Despawn render resources, not identity, state or encounter ownership. Ordinary scheduled movement may legitimately change location; persistent injured/knocked-out/removed states must not be reset by room/tile/controller changes. Deduplicate by stable ID rather than model instance. Same person across exit/reentry and save/reload, with valid time-progression rules. Keep source research in [identity and population audits](deep-audit-2026-12-25/README.md).

### B2 — Distance LOD, not block-to-person transformation
**Observed:** approaching NPCs can cause them to appear suddenly directly ahead or switch from blocks to skins. Creator wants them visible farther out using lower-detail versions of the existing characters, then richer detail nearby.
Use a stable appearance across LOD tiers: recognizable silhouette, matching outfit colors, proportions and role, texture/material identity. Warm assets and allocate distant population before visibility (bounded lookahead, tile-aware and camera-aware); distinguish simulation distance from rendering distance; include stable pooling, hysteresis at boundaries and optional safe transition fading without duplicate solids. Prefer asset-native skin-compatible reduced meshes, restrained animation detail and shared texture/material budgets. Never change actor ID, outfit or world transform simply because detail changes. Preserve frame pacing under dense crowd/vehicle loads and protect nearby interactions. No arbitrary massive draw-distance increase or block placeholders near player. A fixed route recorded at walk, run and car speed should demonstrate absence of sudden near-player spawn, model morph, repeated vanish/reappear and crowd density spikes.

### B3 — Umbrellas are still glitched
**Observed:** repeat Christmas issue; umbrellas glitch/flicker and can attach incorrectly to NPCs.
Single held-prop ownership and animation socket, stable handedness, sane local transform, one instance per actor. Keep rain transition/LOD behavior consistent; no duplicated geometry, flicker, head intersection or pose popping. Test dry→rain→dry, idle/walk/turn, enter/exit venue, cross a render-tier threshold, stream away/back. Find the existing failure source; not solved merely because props render once.

## C. Hospital recovery as a connected place

**Observed:** ambulance pickup/being carried animation is really cool and works; hospital people look like police, arrival is sometimes at something like a house, and player exits/appears by glitching through walls.
Use mapped eligible hospital/clinic POIs and a coherent public venue/arrival marker. Never route into residential/burglary interiors or decorative shells without safe playable entrances. Medical staff/ambulance crew must read as distinct medical-role NPCs through outfit, palette, silhouette and role, not police reskins with ambiguous uniforms. Keep public sites peaceful and protected. Use a small authored public waiting/arrival and discharge area or compatible real-host public layout; valid terrain, floors, walkable entrances, clear collision. The existing excellent pickup animation should be preserved and connected to a real hospital scene, not replaced by a teleport into an arbitrary house. Skip, unavailable tile/facility, zero balance and save/reload must all resolve safely and restore control once.

**Verified source lead from Hospital Wave25C audit (e4fc1fe):** `projects/templates/open-world/rescue.js` has `hospital()`, `ground()`, `arrive()`, `leave()`, `billFor()` and existing Purse semantics. It estimates frontage/exterior door and fades rather than traversing a connected hospital interior. `ko.js` distinguishes KO/recovery branches; `places.js`, `map.js`, `lots.js`, `indoors.js`, `insides.js` have public-site and health classifications. Recheck current source. Reuse existing state and billing, preserve zero cash recovery and avoid repeat debit, no claims about real healthcare pricing. Integrate art selectively from [hospital guide](../../../asset-library/south-africa/references/SA-HOSPITAL-WORLD-ART.md) and [Wave25C index](../../../asset-library/south-africa/references/SA-WAVE25C-MODEL-INDEX.csv) (194 original models, packs 167–172). They are design-time art, not verified gameplay. Do not expose real security or clinical operations, floorplans or records.

## D. Streets, shops and physical placement

### D1 — Every active food/clothing stand is usable
**Observed:** outdoor food and clothes stand placement is really good; player cannot buy from all of them.
Preserve location density and layout. Bind every open active stand to a real vendor identity, appropriate visible stock, price/availability, purchase interaction and existing economy/inventory/wardrobe. Clearly indicate closed stock/vendor states, don't scatter unusable trade signage or orphaned sales prompts. Fairly vary stock and color according to local context. Test five different active stands (including both categories), exact single payment, item ownership updated, insufficient funds/cancel, save/reload, keyboard/controller.

### D2 — Storefronts have volume
**Observed:** flat texture shops feel like buying from a picture.
Convert applicable retail frontages into 3D assemblies: recessed threshold, frame/glazing, shelves, counter, signage, awning, realistic depth and purchase/entry anchor. Reuse stronger library assets (service shop, supermarket, fashion, spaza, street trading, Long Street etc.) rather than a single new generic facade. Stable host-aligned variants, preserve actual brand color/fictional parody registry where specified, sensible deterministic variety otherwise. Align ground/floor and existing wall/door; don't overlay a real building indiscriminately, block pedestrian paths or spawn an entrance into a solid texture. Keep real business identities distinct from fictional story services. Visual proof: same street before/after with working purchase, valid entry if enterable and no floating platform.

### D3 — All imported props participate physically where appropriate
**Observed:** newly modeled outdoor props, e.g. construction objects, should knock over like existing ones when hit by a player vehicle.
Bridge the imported models to existing prop classes, collision/physics, reset and streaming semantics; static structures/large infrastructure stay properly solid, while loose props use shape-appropriate colliders and actual model or logical components. Preserve silhouette on knockover; do not turn every object into unrelated generic blocks. Separated lids/pieces can respond through their authored parts when applicable. Distance reset only when safe and out of view as already requested; no duplication or repeated rewards. Use bounded active physics budgets and batching when dormant. Regression for construction barriers, lightweight street furniture, bins and loose outdoor items as well as maintained structure.

### D4 — Correct placement, do not just remove objects
**Observed:** props still sometimes intersect fences/walls. User wants them moved inside the appropriate fence, not just deleted. Interiors sometimes have blocks obstructing computers.
Use oriented full model footprint and intended parcel/room ownership, not origin-only checks; resolve against actual boundary and collision volume, preserving safe paths, entry, interactable stand zone and props. When overlapping an owned yard boundary, relocate inside the valid parcel with a sensible gap; if no valid location, choose another placement/variant with traceable reason. No double walls or stacked clutter. For room layouts, reserve use zones around computers, drawers, doors, and other interactions; verify full furniture model geometry rather than just anchor point; inspect unclear block obstruction from player footage or actual reproduction. Keep rich variety. Explicitly test tight/sloped yards and existing house paths.

## E. Faster driving countrywide
User correction: cars feel too slow at top speed **everywhere**, not merely highways, due to immense map scale. Raise achievable top-speed tuning for vehicle classes in the existing shared driving stack. Preserve weight, grip, steering, damage, braking, road following and distinct classes; don't increase NPC traffic speed indiscriminately or make all vehicles identical. Compare measured top speed, acceleration, stopping, cornering and sustained streaming on the same vehicle/route before and after, including city streets, rural roads, highway and descents, without forcing the player to sprint every trip. Test collision/tunneling at new highest speeds, frame pacing, parked vehicle grounding, traffic queues and patrol collisions, save/vehicle customization. Do not claim handling improved from a configuration change alone.

## F. New pause menu is canonical
**Observed:** Escape sometimes shows the old Resume / Clear Waypoint / Back to Editor panel instead of the new pause experience. The creator wants the new real pause menu every time. Audit input dispatch and screen state ownership rather than only hiding old markup. Escape from ordinary in-world gameplay invokes one canonical pause screen; contextual UI cancellation (items, map, phone, minigames) remains predictable and cannot resurrect the legacy panel. Close/resume restores the correct input and simulation state exactly once. Route controller pause/back through the same action contract, preserve explicit editor return and existing waypoint functionality in the intended modern UI. Test fresh load, driving, walking, indoor/outdoor transitions, after recovery, after phone/map or wheel, repeated open/close and controller parity. No old panel, duplicate pauses or trapped input.

## G. Acceptance checklist (must be actual gameplay, not only static checks)

| ID | Scenario | Pass condition |
|---|---|---|
| BD-01 | House encounter with multiple responding units | No intersecting vehicle bodies, invalid spawn/stop or car entering building; officers use valid paths |
| BD-02 | Interior/exterior transition with active encounter | No people traversing solid walls or appearing/disappearing; same actors and health/encounter state |
| BD-03 | Fictional alarm/stealth interface, ordinary and quiet crouch | Clear authored game feedback, deliberate pacing, coherent fictional progression; no instant or endless response |
| BD-04 | NPC knockout and room exit/re-entry | Remains incapacitated through encounter; no auto revival or repeated fight/reward; safe terminal state |
| BD-05 | Combat plus actor streaming | No duplicates, missing actors, orphaned prompts or input lock |
| BD-06 | Initial visit, leave/return, save/reopen | Household occupants keep same IDs, appearance and meaningful state |
| BD-07 | Camera/route across all NPC LOD thresholds | Stable silhouettes and identity; no block morph or sudden nearby spawn, adequate frame pacing |
| BD-08 | Rain transition, hand/socket, LOD | One umbrella, correct attachment, no flicker or head clipping |
| BD-09 | Pickup, recovery and discharge at real mapped hospital | Existing pickup animation preserved, identifiable medical staff, valid connected arrival/exit and restored control |
| BD-10 | Hospital at R0, skip, tile unavailable/save | Safe terminal resolution, no repeat charge or wall clipping, no wrong residential interior |
| BD-11 | Buy at diverse active food/clothing stalls | Each works or clearly closed; correct item ownership/payment once |
| BD-12 | Walk past and buy from varied storefronts | Host-aligned 3D frontage, real interaction, visible stock, safe entry/sidewalk |
| BD-13 | Vehicle contact with library props, depart/return | Appropriate collision, intact knockover or authored break components, bounded physics and proper reset |
| BD-14 | Fences/rooms on flat and sloped sites | Correct relocation inside intended parcel; usable computer and furniture clearance, no overlap |
| BD-15 | Class speed route benchmark | Countrywide higher achievable top-end; preserved handling and vehicle differentiation; no high-speed clipping or streaming regression |
| BD-17 | Escape and controller pause across gameplay states | New pause consistently opens; no legacy menu, duplicate pause, stuck input or lost contextual cancellation |
| BD-16 | Regression tour | Instant first-person entry/exit, flashlight, ambulance pickup, normal movement, shops, saves and keyboard/controller work as before |

Capture seed/site/vehicle/actor IDs, actual build hash, platform, frame rate and before/after clips. Use synthetic game fixtures and existing debug tools; never conflate source inspection with live verification. Record unresolved bugs, measured tradeoffs and any missing physical DualSense test. Add focused regression tests wherever possible. Verify required CI and build separately from playtesting; no unrelated merges or regression to the stable release.

## Links and implementation context
- [Polish index](README.md), [Christmas V2](2026-12-25-christmas-playtest.md), [Living world](2026-12-25-living-world-roadmap.md), [six earlier audits](deep-audit-2026-12-25/README.md), [Recognition/crowds](2026-12-25-reputation-and-crowds.md), [SOMA Flow](soma-flow/START-HERE.md).
- [Full reusable South Africa art library](../../../asset-library/south-africa/README.md): latest baseline 6,147 distinct GLB outputs (model/assembly count, not active placement). Select suitable assets by host and region, preserve art styles already approved. No wholesale runtime ingestion.
