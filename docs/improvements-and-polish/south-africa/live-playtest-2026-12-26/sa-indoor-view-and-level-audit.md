# Indoor continuity: held items, doors, floor membership and fictional alarm state

**Priority P0:** keep the player's liked seamless first-person visits, movement and flashlight. Fix closed-door/wall phasing, disappearing held gear, and unintended floor changes during interaction/combat. Read-only current-main source audit, no gameplay changes. This note specifies fictional game state/visuals only, not real security methods.

## Three reproduced source defects

Ran actual `Indoors` and `Brawl` prototype methods from the local checkout in isolated deterministic fixtures (no browser or game mutation).

| Probe | Result |
|---|---|
| Interior reach query on clear 8×8 m room with its region origin at (1000,4000) | Correct region coordinates return reach **1**; equivalent scene-local coordinates return **0**. |
| Melee target on adjacent level | `Brawl.target` accepts an NPC 3 m above the player with matching horizontal proximity. |
| Closed solid wall between two endpoints | `Indoors.wall` detects it, yet `Indoors.hold` on the far side returns null (no correction). Endpoint-only containment cannot prevent crossings. |

These prove distinct source-level bugs; the precise sequence causing the player's unintended floor change is not yet reproduced in-engine.

## 1. Held gear and first-person camera

- `projects/templates/open-world/manager.js:978` computes scene-local `px/pz` by subtracting the floating origin. The indoor shoulder branch (1039–1042) then passes those local points to `indoors.reach`, which expects region/world coordinates and subtracts the house transform (`indoors.js:301`). Away from origin the camera incorrectly clamps to the player. The visibility condition `f1*B > .75` hides the entire character root when too close. Normal indoor first-person deliberately hides that root (1043–1047).
- `brawl.js:68–72` attaches selected gear to the third-person character model, not a separate first-person presentation. The same root is hidden when first-person or shoulder clearance fails. Torch selection is already an indoor light function; preserve that.
- `haul.js:36,52–60` creates a separate carry mesh, positioning it relative to the camera indoors, and returns no hand targets indoors. It drops items upon damage, weapon changes and other incompatible states, but does not gate ordinary fists attack. `brawl.js:39–42,95` likewise admits attacks while hands are occupied. `charState` (267–272) passes carry hand targets only in the idle fists path, not active combat, so possession and pose can disagree.

**Contract:** fix explicit scene↔region coordinate conversion in camera collision, add a compact, original first-person hands/held-item presentation using the same equipment record, with visible carried item, flashlight/tool and selected gear. Keep the existing exterior/optional shoulder presentation. First-person meshes should stay clear of walls and camera; transforms do not affect hit detection, inventory, locomotion or world colliders. One authoritative hands-occupancy state decides whether an action is allowed. An attempted incompatible action should clearly put down/holster the item or refuse, once, never change location or duplicate an item. Preserve the existing smooth transitions and item-wheel controls.

## 2. Floor and room membership is not a camera effect

- `indoors.js:218–220` selects the player floor from a single height threshold and uses the currently selected floor for position correction; the staircase height ramp is determined from horizontal position. `slab` (205) creates full-width physics slabs per level despite the visual stair opening. These can disagree with explicit spatial membership, particularly during a fall, lunge or contact at a landing.
- `brawl.js:97–109` includes exterior, police, interior and ambient targets in one list; `target` filters horizontal distance/cone but no level, zone, or wall. `brawl.js:237,243` moves a rolling/lunging player through global `W.resolve`, which calls the **exterior** building/clutter resolver (`manager.js:291–305`), not the indoor `H.resolve` used by normal movement (`manager.js:945`, `indoors.js:210`). This is a credible source-level explanation for being pushed out of a room during combat.
- `manager.js:977` mirrors ragdoll position and height back to the walker. Without a valid interior zone and floor, this can switch `L` on a transient physics value. Interior `stops/reach` (298–301) select the player's current plan rather than the querying actor's zone/level.

**Contract:** keep building+room+floor ID on every actor and held item. A floor changes only through a validated transition, not because animation or collision displacement changes Y. Walking, lunge, dodge, contact, ragdoll recovery and carrying all use the same indoor constrained movement and surface ownership. Physical stairs/slabs must agree with the geometry, including opening and landings. Limit interaction and melee candidates to reachable same-zone and same-floor actors. Update physics and render transforms atomically; never recover from an indoor correction by teleporting to another storey.

## 3. A visibly closed portal must actually be closed

- `insides.js:60–63` constructs wall solids by excluding all non-window portal holes; the normal door record is only a geometric opening. `indoors.js:183` renders generic interior doors open; flats/vaults have separate closed visual conditions. `build:197–198` adds special closed slabs for those two types. There is no universal closed-door state and physical leaf contract.
- `indoors.js:205` creates slab colliders but not all wall/door colliders. `indoors.js:291–292,309` only corrects actor endpoint position after movement against plan solids; it does not check the swept path. `household.js:47–53` delegates to Core AI in certain states; its navigation fields are cached for .3 s (33), not keyed to portal changes. `household.js:89–96` directly replaces an outdoor actor with indoor one and reverses that on exit; it is not a transfer through an authoritative portal. See separate police continuity brief.
- `indoors.js:109` selects a generic side-of-house entry if close to a mapped footprint, without matching a real rendered opening. `indoors.js:142,208–212` enters a generated room using approximate local coordinates. `glass.js:17–40` records exterior break effects by position and facade pane; interior glass generated by `indoors.js:167` is a separate design. There isn't yet one shared window object/identity across these systems.

**Contract:** introduce stable authored portal IDs for door/window variants, frame and leaf, floor, both neighboring zones, and explicit game states such as closed, open, animated transition, visually damaged, or permanently non-traversable. The asset geometry and collider/navigation/visibility must be derived from the same state at the same instant. Keep some doors/windows decorative and others interactive depending on authored level design; no generic wall can advertise entry or exit. Use a common swept shape movement check for all actors, preserve door frame and leaf solid volume, and reject blocked crossings instead of silently passing through or creating an actor on the far side. Interior and exterior models, effects and persistence must reference the same portal. The game designer determines which transitions are allowed without reproducing any real access-control methods.

## 4. Stable fictional alarm state, not a transient visit flag

`insides.js:280–283` has a deterministic alarm-equipped flag for household type; `indoors.js:212` only starts a transient countdown when a generated visit is forced, equipped and the occupant is absent. The interaction at 232 writes `H.stopped` only, and `shut:217` destroys H, with a separate crime event; `update:285` triggers another event on timer expiry. Re-entering can reconstruct a new state, while `log:87` is a daily search ledger that may be evicted. The displayed UI, audible/game event and persisted state can diverge.

**Contract:** assign each fictional property a stable alarm-present configuration, and persist a separate explicit alarm game state (on/off, in-progress, resolved); a generic game interaction updates one authoritative record. Show the same state on the visual panel, prompt, audio and gameplay event. Serialize state by property ID and emit transition events once per incident. Entering/leaving/reloading or a floor change must not generate a fresh countdown or duplicate event unless the fictional game rules explicitly begin a new incident. The rule applies to all authored/generated house variants without teaching real alarm operation.

## Acceptance tests

1. Three rooms at non-zero floating origin, then rebase within the same room. Select each existing item type using mouse and DualSense. Character hands and held visual remain present in first person, and exterior hand pose/flashlight keep working. Test close walls, narrow hall, phone/menu return, equip/holster.
2. Two-storey fixture: place actors at identical XY on different floors. No target, interaction, lunge or hit crosses levels/walls. Verify same-floor reachable interactions still work. Instrument floor ID and position before/after each action.
3. Pick up bulky item, carry across room/stairs, attempt incompatible attack on both levels, put down, pick up, leave/re-enter. Item count remains one; no camera or floor change except an explicit transition. Repeat during contact, stun and recovery.
4. Test closed/open/damaged authored doors and decorative/interactive windows on same floor and both levels; player and NPCs can only traverse a currently permitted portal, no wall phasing at 30/60/120 Hz or during a streaming hitch. Geometry, nav, occlusion and colliders agree.
5. NPC admission and departure preserve the same stable actor record and health. No appearance inside a closed room/solid wall, and no visible duplicate from multiple representations.
6. Two distinct fictional houses, one configured with alarm, one without. Toggle state through abstract in-game interaction; exit/re-enter and reload. UI, visual state and event queue agree; no duplicate event; existing legitimate free-roam entry remains.
7. Regression smoke run: indoor movement, stairs, camera, flashlight, item wheel, ordinary shops, ambulance/recovery and exterior transition retain current feel and controls. Record actual browser sequence, not only logic tests. Preserve frame budget; no sprawling second movement/interaction stack.

Source blobs: indoors.js fed395652f7058eeccabd55ca9391b5cd7e0a516; brawl.js a9bdcc90b533581be02bab2455f8fe1b2398e234; manager.js 963dcad71d5de2f40c5d629ef51432ee4e467b2e; household.js 81743af5e2542e0c636a71ee679ebf95be8fac16; insides.js c9e3d00cb22a5f58fe26d3b56d4b86bdb241d7b7; haul.js ec68c3536f2cc1046a0c44fb28f2882346847b99. Reconcile with latest active gameplay branch before editing.
