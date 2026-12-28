# Online R&D · a delayed presence snapshot can resurrect an expired teammate

**Baseline:** actual main `fd0c81483052a351e4b6a1de9497c41e4a501fac` after #609/#610. This is a new P2 visual/connection-continuity defect, distinct from the already documented old-build private-room launch mismatch (#609). No runtime change or production network/account/data use.

## Reproduced through actual transport and Three scene construction

The [offline harness](online-presence-age-probe.mjs) imports the **unmodified** client `createMzanziPresence` and CPU Three scene layer `createOnlinePeers` (Three r187). It uses synthetic members, fake monotonic time, a deterministic server snapshot and a minimal stub for the nameplate drawing context. The remote last sent its position at t=0 and then stopped sending. The second server response is created at t=1,000 ms (server correctly considers this position fresh) but delayed inbound 4,900 ms. The request arrives before the 6,000 ms transport timeout. The subsequent request remains pending, as on a patchy connection. No live browser/device or GPU visual playtest is claimed; actual Three Group/Mesh/visibility state is exercised.

| Local time | True sample age | Client age | Remote scene |
|---|---:|---:|---|
| t=0 | 0 | 0 | Friend visible |
| t=5,000 ms | 5,000 | — | Correctly removed at freshness deadline |
| t=5,899 ms | 5,899 | — | Still absent |
| t=5,900 ms | 5,900 | 1,000 | **Old stand-in and label reappear**, same coordinates |
| t=9,899 ms | 9,899 | 4,999 | **Still visible** |
| t=9,900 ms | 9,900 | — | Finally removed again |

The complete [observed JSON](online-presence-age-observed.json) is byte-identical across two runs and records real scene peer counts and the viewer-local position. No errors were emitted. The existing eight presence tests pass; they test hung-flight removal and local acknowledgment expiry, but not delayed inbound snapshots resurrecting an already-removed peer.

## Root cause

- [Transport acceptance](../../../../ui/mzanzi-presence.js#L42-L57) computes peer age from server snapshot time minus the peer's update, then sets `receivedAt` to the **local response delivery** time. It never includes time already spent in transit.
- [Polling receipt](../../../../ui/mzanzi-presence.js#L111-L123) admits that response, ignoring round-trip delay. The old peer row has already expired from the local map, so the same-sequence guard cannot restore the old age.
- [Frame read](../../../../ui/mzanzi-presence.js#L137-L146) adds only elapsed time since that late delivery, extending the advertised 5-second window nearly to 10 seconds in the fixture. The client does correctly expire its own movement acknowledgment by **send time**, at t=6,000 ms.
- [Presentation](../../../../src/core/online-peers.js#L31-L46) faithfully re-creates a stand-in whenever the transport returns that ID. This is an age-accounting issue, not a request to redesign avatars, change streaming or remove smoothing.

The server's [authoritative filter](../../../../supabase/migrations/20261226185208_mzanzi_private_presence_preview.sql) correctly filters positions under five seconds old at query time. The probe does not change it. The ghost is a visual stale sample, not shared simulation authority, actual mission progression, leaked data, or proof that someone is presently online. An old ghost could mislead a host's local ready-peer count, but server-side Market Run membership and freshness guards must continue to independently reject expired actors.

## Narrow implementation handoff

1. Capture request-send monotonic time with its generation. For each reply, compute the server-reported age as today (server timestamp minus peer update). Add conservative full **elapsed request time** `max(0, receivedAt - sentAt)` before accepting/storing the peer, or store the snapshot age with local send time as its anchor. Do not compare unsynchronized browser wall clock and server absolute clock.
2. Reject immediately if corrected age is at least five seconds, and keep `getPeers` expiring by the same monotonic deadline. An old same-sequence snapshot must not revive an expired marker. The full-request bound may intentionally drop uncertain samples on slow connections; server timestamp alone cannot reveal one-way inbound delay. Treat that as conservative visual absence, not a disconnect, ban, or room closure.
3. Keep accepted fresh samples, single-flight scheduling, authorization denial handling, hidden/null samples, field stripping, local acknowledgment/send expiry, floating-origin mapping, smoothing and resource disposal intact. Do not change private membership, build pins, missions/economy or local Story save behavior.

## Acceptance

- Existing synthetic sequence above: at t5,900 and t9,899 no peer root and no stale local ready-peer count. Connect a new genuinely fresh sample next; it appears immediately and follows the current floating origin.
- A low-latency response containing a fresh peer still renders, and a delayed response whose conservative age is below 5,000 may render only for its remaining lifetime. A 4,900-ms reply is accepted by transport timeout semantics without incorrectly refreshing the old position's age. Test duplicate sequence, out-of-order server values, stale/future server timestamps, low-latency polls, pause/resume and explicit stop/disposal.
- Repeat existing transport and two-/four-player shared mission tests; fresh crew can still complete Market Run; old crew cannot authorize action via a visual marker. Actual device verification should later throttle the connection after one friend closes a tab, check removal/rejoin of a real stand-in, and preserve Story saves.

Replay from a normal repo checkout with its existing Three dependency installed:
`node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/online-presence-age-probe.mjs .`

This is an observed-current-behavior probe, not a failing CI test; after fixing, turn the target timeline assertions into a regression test. Inputs examined: presence transport blob `f4aaca5677b483ea9e0cb5e309cb0fd4e4808ae4`, scene peers blob `057bb195eb7be281413de28638f74f31d364c5ae`, World integration blob `e9d1ea085a8a10b53e79ef479ce64e7cb13a0f42`, existing transport test blob `5b950d7396d57917cc54ca8dd99b9f36df31023b`.
