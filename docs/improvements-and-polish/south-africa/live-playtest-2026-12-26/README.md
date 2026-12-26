# 26 Dec live playtest — fix the shared system, not the example

**Creator's rule:** every reported spot or circumstance is a reproduction case. Fix the underlying system so the same class of defect disappears across the world. A local patch is acceptable only when the data itself is genuinely unique; still add a shared regression. Current gameplay feels smooth. Keep all established movement, combat, economy, indoor transitions, existing art, controller and pause behavior stable. Implement independent reversible checkpoints, not one broad speculative rewrite.

**Directly authorized narrow hotfix:** [PR #504](https://github.com/anticalvin/newn0ise/pull/504) fixes the wheel only. R1 cycles Weapons/Items while open, Triangle alias remains, select and cancel semantics retained; actual item SVG-in-label corruption fixed. 39 local regressions and 21 Chromium fixture tests pass; deterministic build complete. GitHub static and Core publish checks passed; First Light Direct browser reopen/end-anchor check failed, one rerun requested. Merge must wait for all required checks. No other gameplay code touched. On regression, revert the owned change with the corresponding generated bundle/version or rebuild from reverted source on current main.

## Implementation agent priority order

| Priority | Player symptom / systemic root | Read |
| --- | --- | --- |
| P0 | NPCs and fictional police pop in, phase through geometry, duplicate on room transitions; shared actor ownership, collision and budget. First star one, second two, rising gradually in the game. | [Police and NPC continuity](sa-live-police-audit.md) |
| P0 | Indoor knockback clips through walls and automatic fictional alert ownership is inconsistent. Constrain the actual ragdoll and validate abstract alarm/witness events idempotently; preserve legitimate existing wanted consequences. | [Indoor combat and event ownership](sa-indoor-combat-audit.md) |
| P0 | Player and NPC punch displacement can phase indoors; missing first-person held model, wrong floor targeting, closed doors, legitimate window/door transitions, varied fictional alarm state. | [Indoor view and level ownership](sa-indoor-view-and-level-audit.md), [probe](indoor-level-probe.mjs), [pinned output](indoor-level-result.txt) |
| P0 | Game HUD/search state feels global even far from an encounter. Localized abstract encounter state, resolution and high-tier story scope; independent long-term reputation. | [Local wanted state](sa-local-wanted-audit.md) |
| P0 | Player-reported Nelson Mandela Boulevard highway/building collision. Centreline-only clearance confirmed; real data candidate plus synthetic repro. Use full road envelope and height across tiles, preserve valid architecture. | [Road and building geometry](sa-road-building-audit.md), [read-only probe](road-envelope-probe.mjs), [pinned output](road-envelope-result.txt) |
| P0 | Invisible building shells/standalone graffiti, murals flash or only appear close. Current wall and decals have separate lifecycle, and parent outlines can differ from actual emitted building parts. | [Graffiti and visibility](sa-graffiti-visibility-audit.md) |
| P1 | NPCs clip parked cars, distant legs can cycle rapidly while stationary, crowds cluster in roadway near Buitengracht/Cullinan Hotel road. Shared surface and occupancy; no uncontrolled teleport or waiting on traffic lane. Moving-car symptom still unconfirmed. | [NPC vehicle and sidewalk movement](sa-ped-vehicle-audit.md) |
| P1 | Sidewalk surfaces at knee height, discontinuous walls; Cullinan Hotel Road reproduction. Player/renderer disagree on pavement support; independent segment rejection. | [Sidewalk and continuous boundaries](sa-sidewalk-wall-audit.md) |
| P1 | Buitengracht Street raised tar, sidewalks and paths should share road/terrain surface and collision. Validate the actual visible surface height against drivable support and preserve legitimate raised bridges/decks. | [Road geometry](sa-road-building-audit.md), [Sidewalk/walls](sa-sidewalk-wall-audit.md) |
| P1 | Vehicle cargo should accept eligible physically carried fictional game items until capacity, preserve full vehicles, and prevent loss/duplication. | [Vehicle item storage](sa-vehicle-item-storage-audit.md) |
| P1 | Parked cars tilt or intersect on slopes. Static placement is yaw-only and wheel grounding differs across paths. | [Car grounding](sa-parking-grounding-audit.md), [read-only probe](parked-ground-probe.mjs), [pinned output](parked-ground-result.txt) |
| P1 | Boxing knockback sends fighters out of ring. Punching bag is too high/mismatched collider; ordinary free practice should work independently of existing minigame. | [Gym collision and interaction](sa-boxing-ring-audit.md) |
| P1 | Food availability is low; active stalls should sell real food. Preserve night closure, but reflect schedule and stock. Owned food must be edible inside safehouse; existing home routing bypasses eating. Add fictional game equipment shop discovery via existing systems. | [Food, home and shop coverage](sa-food-safehouse-audit.md) |
| P2 | Safehouse surroundings too bare; all three cities need distinct, walkable arrivals and existing modular asset reuse. | [Safehouse arrivals](sa-safehouse-arrival-audit.md) |
| P2 | Riebeek Lane missing visible doors, hotels should have credible entrances, suitable buildings should have diverse parking/garages with persistent cars. Use appropriate building/hotel layouts and reachable levels without replacing working house interiors. | [Entrance and parking](sa-entrance-parking-audit.md) |

## Interior room clearance (latest player note)

Test every authored and generated floor with player capsule and NPC body geometry; reserve a reachable walking route between the legitimate game entry, room interiors, stairs, authored window/door portals, and major interactions. Place furniture, moving drawers, scenery crates and carried-item volumes only where they do not obstruct required connectivity. Prefer repositioning/reorienting or swapping props, not deleting the character of the room. Existing house layouts are approved; solve clearance using their existing planner, enforce collision in current floor/zone and preserve the immediate first-person entry. Include seed sweeps across small and large houses, hotels and multi-level buildings, and test with carried objects and actors moving. Do not model real premises or security/escape methods; this is synthetic game portal and navigation testing.

## Art additions

[Paste-Up South Africa](SA-PASTE-UP-POSTERS.zip): 30 original local-inspired poster concepts, 60 clean/weathered editable SVG variants and 30 raster textures, catalog and authoring generator. The source archive is **art only**, not integrated wall rendering; no real event or criminal location claims. Use the existing decal/paper atlas and material layering, bind to actual visible supporting wall, prioritize correct render lifecycle before increasing density. Don't use the GLB count for these artwork files.

## Test strategy
1. Identify the precise synthetic or public-world reproduction and baseline current main, including open implementation branches. Keep the world coordinates only for benign geometry repro and no real crime targeting or procedural advice.
2. Reproduce the same class of defect with a small controllable test (different scale, slope, region, LOD/renderer, actor and vehicle classes as applicable). Measure before/after, including the correct gameplay control case.
3. Fix the shared engine/placement contract, not just individual coordinates. Preserve ordinary working features and stable user saves, and verify both input methods when available. Physical controller playtest remains distinct from mocked and browser tests.
4. For each checkpoint link exact source, generated build and tests in its own PR; run repository checks; verify deployment separately. No broad changes in the wheel fix.

All audit notes reflect player reports plus source inspection; exact terrain/viewpoint or full runtime reproduction is noted only when tested, so reconcile against latest code before implementation. These docs contain no direct gameplay changes.
