# Online R&D · an enabled End run button silently ignores a hidden host

**Baseline:** actual main `5ef0435a5d8ec583d93659ca407d6f851ff4f321` (#621), release `262807c0d5`, Core bundle tag `a5ee6de6`. **P2 shared mission lifecycle/control reliability**, distinct from the old-build pin mismatch (#609) and delayed ghost-peer sample (#618). This is a client-side room-management defect; the server's authorization and progression guards are working. No runtime edits or live service requests.

## Actual two-client reproduction

The [offline probe](online-mission-cancel-hidden-probe.mjs) imports the unmodified launcher lobby API, `authorizeOnlineWorld`, presence/mission transports, and mission HUD from current main. It uses two synthetic authenticated users in disposable in-memory Postgres (PGlite 0.6.4), applying the four exact shipped migrations, and simple DOM-shaped controls/world state. Server requests run serially under each actor's verified synthetic JWT. The test observes actual button behavior and backend transitions, not a mock mission state machine. Source blob hashes, including the exact checked-out release metadata and Core HTML tag used by the synthetic world-gate callbacks, are included in the [observed JSON](online-mission-cancel-hidden-observed.json) and matched against the specified main commit. These callbacks do not fetch or verify a live deployment.

| Step | Observed |
|---|---|
| Both enter same release and private city, host starts Market Run, friend checks in | Both HUDs show stage 1/3, 1/2 confirmed |
| Host switches to the local driving state | Actual world sample becomes null; hidden presence is successfully published |
| Host clicks visible enabled **End run**, then **Confirm end run** | Button returns to End run as though accepted |
| Wait for at least two additional successful mission-state polls | **Zero cancellation RPCs were sent**; both HUDs remain active, 1/2 confirmed |
| Control: same run token, guest tries cancellation through actual RPC | Rejected: host only |
| Control: same run token, authorized hidden host calls actual RPC | Accepted; both HUDs show ENDED, same room still has two members |
| Return host outdoors; start another run in same room; use same HUD End run | New run begins with 0/2, one actual cancellation RPC sent, both HUDs end |

Neither fixture client navigates back to the launcher, and the unrelated seeded session-storage sentinel remains unchanged. This does **not** establish actual Story-save or device/browser behavior. It does establish room, run, role and two-client UI continuity against the shipped backend. The current player workaround is to stop driving/return to the supported outdoor walking area, let the room sync and use End run again; there is no need to leave the room or destroy progress indiscriminately.

A separate deterministic monotonic-clock test imports the same real `createMzanziMission` with the captured real active response. When a host confirms cancellation on foot at t=0, then changes to a hidden/local-only movement state before the t=1,000 throttled dispatch, the command is also dropped: the only requests are `state,state`, the mission remains active, and the UI incorrectly says **“Mission changed or you moved away. Try again.”** A movement-independent room control should not be invalidated by this transition.

## Why it happens

- [World sampling](../../../../ui/mzanzi-world.js#L32-L40) correctly suppresses location reports during driving, in unsupported interiors/regions, when streaming/hidden, etc. Do not expand the current outdoor-only shared simulation just to fix a button. [Mission interaction restrictions](../../../../ui/mzanzi-world.js#L42-L46) also deliberately suppress ordinary interaction input during local modals.
- [Mission enqueue](../../../../ui/mzanzi-mission.js#L99-L104) requires `here()` for every action before branching into host cancellation. This silently returns false when location reporting is intentionally unavailable.
- [Mission queued revalidation](../../../../ui/mzanzi-mission.js#L63-L74) repeats the same common movement gate before distinguishing start/cancel/check-in, so an already confirmed End run is also lost if the host gets in a car during the request interval.
- [Mission HUD](../../../../ui/mzanzi-world.js#L128-L134) ignores the result of `mission.act('cancel')`. Its enabled state is tied only to connection/busy and host/active visibility ([L158](../../../../ui/mzanzi-world.js#L158)). It is therefore possible to show a confirmation and reset the button without anything being queued or sent.
- The existing [backend](../../../../supabase/migrations/20261227223115_mzanzi_private_missions.sql#L49-L65) independently verifies live room membership, the pinned build and host-only control. It checks exact run/revision and cancels without any position predicate ([L117-L128](../../../../supabase/migrations/20261227223115_mzanzi_private_missions.sql#L117-L128)). Fresh/outdoor waypoint location is required for check-in, and all members' fresh visible presence for start; these remain intentional and separate.

This affects cooperative usability because a host who wants to abandon the shared run while exploring locally can leave friends waiting at an active waypoint. It is not a backend bug, unauthorized action, account failure, shared combat/economy problem, or proof of a stuck lobby in every circumstance.

## Narrow implementation brief

1. Split **room management** from **world checkpoint interaction** in `createMzanziMission`. A host's explicit confirmed cancellation requires a running/non-dead client, fresh mission state, no conflicting queued command or command flight, host role, active run, matching captured run/revision. It does not require `here()`, a local position acknowledgment, being outdoors, or proximity. Apply this distinction both at enqueue and at deferred dispatch. Preserve the movement, proximity and acknowledged-position checks for start/check-in exactly.
2. Expose an explicit `canCancel` (or equivalent shared predicate) from the mission view. End run visibility, enabled state and click confirmation should reflect that predicate. If state becomes stale, another action wins, or the run/revision changes between confirmation and dispatch, show a clear truthful retry/sync message instead of silently resetting as successful. Do not claim ENDED until the authoritative response arrives. A queued confirmed room-control command must not be dropped merely because the local avatar changed movement mode.
3. Keep hidden-document `pause`, stop/logout/leave generation invalidation, single-flight scheduling, rate limits, active-status/identity/revision checks and host authorization. Do not send queued actions after pause, revocation, room transition or a genuinely changed run. Do not expose another member's room controls.
4. **No server schema migration is necessary for this finding.** Preserve the current RPC permission and lock contract, roster-expiry cancellation, build pin, and non-economic Market Run state. In particular, never remove backend position requirements for check-ins/start or broaden peer telemetry visibility.

## Acceptance grid

- Two independently authorized clients: exactly the reproduced run above. Host drives while friend has confirmed stage 1. End run remains an explicit two-click confirmation; send one cancel for the same current run/revision; both clients receive ENDED without dropping the private room. Same result indoors or outside the shared position area while the room itself is still valid. Guest button remains unavailable.
- Host starts the confirmation while outdoors, enters a local-only state before dispatch; actual command is still sent if membership/build/run status is valid. Repeat with a stage revision or run change: queued stale command is rejected and UI explains the sync, not false success. Repeat with document hide/leave/account revocation: no late queued command.
- Host can decline initial confirmation; duplicate clicks do not create overlapping requests. Guest/late observer cannot cancel. Revoked membership, disconnected transport, build mismatch, stale revision and room expiry still fail authoritatively.
- Current 2–4-player progression: hold all other readiness/location checks, complete all three stages via each roster member's distinct confirmation, then replay/cancel. Check that private membership and local Story/character keys remain isolated.
- Actual two-device browser/physical-controller verification remains necessary. This evidence uses real production source and disposable backend but DOM-shaped controls, not a real browser or running 3D game.

## Replay

Use an already installed disposable `@electric-sql/pglite@0.6.4` outside the product tree. From a complete checkout (including `supabase/migrations`, `version.json` and `core.html`), at the baseline commit for byte-identical evidence:

```sh
node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/online-mission-cancel-hidden-probe.mjs . /absolute/path/to/node_modules/@electric-sql/pglite/dist/index.js
```

The probe uses no network, external database, service credential, actual user account or production writes. Real timers wait only for ordinary poll transitions; no random ids or wall timestamps are emitted. Assertions describe the observed current defect; convert them to corrected expectations when implementing the fix.
