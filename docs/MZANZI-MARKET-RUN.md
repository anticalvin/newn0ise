# Market Run · private cooperative beta

Choose Online, create a private lobby, and give your friend its invite code.
The host launches first; friends join the same city using their own n0ise
account. Every player needs the same current release. Two to four connected
players on foot, outdoors, can begin a run.

1. Host selects **Start mission** in the in-world panel (keyboard **U**,
   or **L3 + Square / LS + X**).
2. The crew walks to the gold **Rally the crew** waypoint. Check in via **U**,
   **Square / X** or the on-screen button when location has synchronized.
3. Repeat for **Collect market supplies** and **Confirm delivery**. Every
   roster member has to explicitly confirm each checkpoint; the server
   advances the same objective for everyone. Use the existing map's gold
   star to find the current point.
4. On completion, the host can start another run. The host can end a run
   from the panel. Late arrivals observe and join the next run; an expired
   roster ends the run rather than awarding an unearned completion.

Current slice: shared outdoor movement, neutral lightweight animated peer
stand-ins, waypoint/checkpoint progress and mission completion. This is not
shared combat, persistent multiplayer character appearance, physical cargo
transport or shared money. Other gameplay remains isolated/local; Story
saves stay unchanged. Coordinates are voluntarily reported client telemetry,
not anti-cheat proof, so shared money or valuable rewards are not granted.

The exact server contract and tested public walkway targets are in
[MISSION-CONTRACT](../supabase/MISSION-CONTRACT.md). The deployed migration
is `20261227223115_mzanzi_private_missions.sql`. Backend authorization
fixtures are transactional and synthetic.

## Verification

- Deterministic transport tests for freshness, malformed/duplicate roster
  rows, revisions, stale events, late joiners and request cancellation.
- Four independently authorized mocked clients complete all three stages:
  12 distinct check-ins, no advancement on three of four, shared marker
  rebase, completion, replay, cancellation and cleanup.
- Existing keyboard/controller route tests verify the mission press is
  consumed until release without triggering another local action.
- Launcher browser harness covers the real Online launch handoff and native
  mission HUD in a synthetic world, not a live multi-account GPU playtest.

CI must pass. Real two-device play, streamed map navigation and actual
physical controllers remain device verification, not implied by the tests.
