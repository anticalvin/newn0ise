# Playtest addendum — fairness, response pacing, indoor stability

26 December 2026. Player-facing acceptance priorities; **fictional game mechanics only**. The implementation agent should reconcile these with the current runtime and earlier audits, not blindly reapply stale patches. No gameplay code is changed by this note.

## Critical: prevent broken indoor encounters

Player continues reporting that the scene breaks when law NPCs enter. Treat this as a common movement/collision/state defect, not a one-house fix. Reuse the existing indoor audits and probes: `2026-12-26-perception-continuity.md`, `2026-12-26-rescue-clearance.md`, `live-playtest-2026-12-26/` and `2026-12-26-interior-door-laptop-followup.md`.

- First-person weapon and carried-item representation must be visible in the correct camera-relative coordinate frame, including indoors, with smooth switching and stable animation; keep the existing working flashlight and wheel.
- NPCs and player must stay on valid floors and in room bounds through movement, combat, knockdown, held items, and scene transitions. No actor can see, fire, or phase through opaque level geometry. Route only through authored valid portals.
- Distinct persistent NPC state survives entering, leaving, and re-entering; no instant respawn, duplication, disappearance, repeated KO cycle, or unintended floor changes during the encounter.
- Recovery and arrest remain exclusive outcomes, keeping the praised ambulance pickup and a real hospital destination.

## Wanted-tier tuning and game feedback

The user wants ordinary scripted indoor encounters to be challenging but not invariably trigger police; the current near-automatic arrival and escalation is frustrating. Treat the game's authored alert events and spectacle as abstract state transitions, not a model of real-world law-enforcement or household security. Use readable signals and difficulty tuning.

- At zero wanted stars, no active wanted response absent a valid **game-defined incident**. Ordinary NPC punch/knockout animation must not itself create a global wanted alert. A unique authored alert event controls whether a response is eligible; do not backfill invented reports or duplicate one incident across systems.
- 1 and 2 stars are the normal early incident tiers, with restrained budgets and a readable, paced response. Three stars is reserved for a game-defined attack on a law NPC. Four and five stars require rare, clearly authored escalation events; don't escalate to them from repeated timer ticks or mere entering an interior. Stars are a game threat/response UI, not a substitute for long-term reputation.
- Alarm states are explicitly authored game abstractions: enabled, inactive, and a stylized interaction state. Interaction should clearly complete or fail and only affect that fictional alert source, not suppress independent already-existing game incidents. No real alarm methods, equipment, timing or security logic.
- Police perception is occlusion-aware and tied to actual in-game observations, not global player position. Keep search state bounded as described in earlier documentation, and invalidate stale perception/scene ownership when transitions occur. This is a fictional fairness requirement, not real evasion guidance.
- Use readable animation and state feedback, preserving smooth controls and independent camera, item, physics and NPC state.

## World and shop availability

- Expand registered, fictional equipment-shop destinations as appropriate to game regions, including map discoverability, working purchase menus and game-defined ammunition inventory. Reuse existing economy/shop registry; do not create a second catalog or real-world supplier directory. No real shop or weapon data.
- Add more authored window and doorway transitions in suitable house layouts; retain exterior/interior alignment, valid floor support, traversal clearance and return flow. These are generic level-navigation affordances, not real building access instructions.
- All fixes apply across systemic generation and interaction paths, using reported cases as reproducible samples. Preserve stable house entry/exit and current game progression.

## Acceptance gates (synthetic game fixtures)

1. At each wanted tier, run a seeded synthetic incident fixture; assert unique incident ownership, non-automatic response, authored escalation gate and exact UI/active response consistency.
2. Repeat on both interior and exterior scene fixtures with opaque geometry; assert no visibility, collision or damage through walls and floors. Include entering/leaving unrelated interiors while actors stream.
3. With a controller and keyboard/mouse, equip/swap each existing supported item in first person; visible pose matches the active item, no wrong-floor effects, no input lock, and the item wheel still behaves as merged PR #504.
4. Exercise the game's abstract alarm on/off/interactive states and preexisting separate incident state; assertions cover UI/identity, not real security operation.
5. KO/recovery/custody fixture completes exactly once, with no teleport through surfaces, duplicate reward or duplicate actor. Test repeated save/reopen and stream transitions.
6. Verify fictional equipment stores are actual map destinations, support purchases into existing inventory without duplicates, and appear in varied regions without overwriting other shops.
7. Generate representative layouts on flat and sloped parcels; ensure valid authored door/window/floor portals and unobstructed conventional traversal. Compare at 30/60/120Hz.
8. Run full existing regression suite and manual indoor playtest before reporting substantial improvements. Do not merge failing unrelated changes or describe documentation as a runtime fix.

**Priority order:** collision/perception and state ownership first; camera and item rendering next; wanted pacing and authored alert interactions; shop/venue placement; additional content. Keep changes reversible and small enough to test separately.
