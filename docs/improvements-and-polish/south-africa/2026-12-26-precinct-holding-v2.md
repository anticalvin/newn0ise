# Precinct holding vignette V2 — one game-hour or skip

Follow-up to [the precinct destination handoff](2026-12-26-precinct-destination.md), requested in the Dec 26 evening playtest. This is fictional game scenery and a custody UX contract, not actual police facility architecture or security design. External campuses and public reception art remain unchanged. Use the V2 visual update for the holding-room scene; don't stack the old incomplete decorative bars over it.

## What the player should see
- After a valid **conscious game-defined arrest**, preserve the arrival and reception cinematic; use a distinct furnished holding-room set. The front has a continuous barred visual silhouette and a separately rendered door element. Play the opening and closing visual poses on scripted cues; no simulated lock, real mechanism or access procedure. The scenery is not a new free-roam encounter or escape puzzle.
- When the vignette begins, display **1 in-game hour remaining** and two choices: **Wait here** and **Skip remaining time**. The player can choose to wait with a readable countdown, or skip immediately or at any later point. Let the player look around within the scene; no overlapping controls, stuck prompts, or mandatory real-life hour. Skip should be obvious on both keyboard and controller. Use the existing game clock rather than a real-world countdown.
- At release, the door visually opens, the scene resolves cleanly to the station's validated public exit and controls return. If the art/region is not loaded, use the existing fade and valid release anchor. Do not leave the player stranded in a cinematic scene or clipped through any geometry.

## Reconcile with current code
Checked main `425891ef96d08b8ea0341a4fc2df291b5ed49668` (Dec 26).
- `projects/templates/open-world/custody.js` owns arrest, fines, owed balance and vehicle yard. `arrest()` currently calls `a.env.set({time:(a.env.p.time+HOURS[stars])%24})` inside a fade, then immediately releases. The existing HOURS table is 2/5/9/14/20 for tiers 1–5; this user request replaces the automatic advancement for the visible holding vignette with exactly one game-hour, not an extra hour on top. Keep fine tiers, arrears and yard intact. If designers want longer custody at higher tiers later, make that a separate explicit tuning decision; don't surprise the player here.
- One game-defined sequence: arrival → holding (deadline fixed at entry) → resolving → released. Existing `busy` and `out` guards remain authoritative. The same transaction owns settlement no matter which choice is made. Never launch recovery and custody at the same time.
- Use a scene-local elapsed game-time accumulator that crosses midnight correctly. Pause freezes progression, reload preserves remaining time, skip advances only the remaining fraction of that one hour, and a second input while resolving is ignored. Do not both run normal world time and apply the whole hour again. Respect the existing character ownership: one pending event per relevant actor, no duplicate inventory, fine, vehicle or reputation consequences.
- Preserve the current no-cash behavior: release with owed balance, not a permanent trap. No real confinement system is part of the static art; the game vignette and state machine control the scene.
- Use existing `shell.talk`/card/panel patterns where appropriate; ensure the skip action stays accessible even if input devices switch. Preserve existing KO/rescue arbitration and the hospital pickup flow.

## Acceptance (implementation agent)
1. Conscious arrest, wait all the way: starts at 60 game-minutes and ends once; station exterior, same actor, controls restored.
2. Skip immediately: same release/settlement/vehicle outcome as waiting; game clock advances exactly one hour from entry (modulo 24).
3. Wait 17 minutes then skip: only the remaining 43 minutes advance; no duplicate deductions or reputation increments.
4. Pause and resume; save/reload at 30 minutes and during release; keyboard, mouse and controller; no reopen loop, stuck screen or repeated arrest.
5. Midnight crossover, R0, vehicle-yard case, unavailable scenery/region; all resolve reliably. Preserve hospital recovery when incapacitated before committed custody.
6. Scene visual tests: bars span the intended frame, door poses are coherent, front is not double-meshed, player/camera never overlap scenery. Public precinct protections remain unchanged.

Art revision and documentation only. Runtime implementation and end-to-end browser/controller tests are the coding agent's responsibility.

**Art:** [Preferred V2 visual assets, mapping and three archive parts](../../../asset-library/south-africa/revisions/holding-room-v2/README.md). Use one doorless scene plus the independent visual door; posed scene references are not additional runtime geometry.
