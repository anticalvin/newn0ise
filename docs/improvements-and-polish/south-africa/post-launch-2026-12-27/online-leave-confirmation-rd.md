# Online R&D · a successful-looking Leave can leave the crew waiting

**Baseline:** actual main `8cca3923e9cf6663109ffe9e461c5c5afa5c88d0`, checked-out release `14020ed13c`, Core tag `9bc2bd98`. **P1 co-op exit/room-continuity UX.** Separate from release rollover (#609), delayed peer snapshots (#618), and hidden host End run (#625). No deployed code, real account, server configuration, or runtime state changed.

## Reproduced against the shipped client and mission service

The [offline fixture](online-leave-confirmation-probe.mjs) uses actual lobby and world authorization, real mission/presence controllers, the actual Leave HUD button, and all four shipped migrations under disposable PGlite 0.6.4. Two synthetic authenticated actors use ordinary room entry and start/check in through the shared Market Run HUD. Only the synthetic transport's Leave request is made unreliable; backend rules are unmodified. It tests two outcomes that are indistinguishable to a caller whose request fails, and a successful control, without changing builds.

| Ordinary exit | Client sees | Other crew member/server observes |
|---|---|---|
| Guest Leave request is lost before delivery | HUD removed, local online ticket removed, redirected to launcher with “Left the private game.” | Two members remain; exact same active run, stage 1/3, 1/2 confirmed. Host still waits after two additional successful state polls. |
| Same guest returns through the existing invitation, then leaves with a working connection | Same local success message | Same original run/check-in on re-entry; confirmed Leave removes guest, leaves one member, host observes ENDED. |
| Host Leave request is lost before delivery | Same local success message | Two members remain; exact same active run; guest continues waiting after two successful state polls. Normal Host again reuses the same room/invitation. |
| Host re-enters that room, then leaves; server commits but reply is lost | Same local success message | Room actually closes, guest lobby and mission requests are denied, guest returns to launcher. |

[Observed JSON](online-leave-confirmation-observed.json) includes exact matching source Git blob hashes, selected checked-out build and bundle, and assertions. All 19 existing online/presence/mission transport tests pass against this source. No browser, physical devices, production requests, actual saves, credentials, or real invitation codes were used. The unrelated synthetic storage sentinel remains byte-identical on all reproduced local exits; this is not a comprehensive Story-save isolation test. No actual network timeout was needed for the failure; its equivalent success-path issue is identified below from source.

## Why this is visible during a real co-op playtest

- [World Leave](../../../../ui/mzanzi-world.js#L50-L60) immediately destroys local polling/HUD, races server Leave against a two-second timer, discards rejection/timeout, and always navigates with the same success message. [Launcher message](../../../../ui/mzanzi-world.js#L8-L11) explicitly clears the ticket while setting that text; [launcher](../../../../ui/mzanzi.js#L38) displays it. Local exit genuinely happened, but remote departure cannot be inferred from that.
- [Lobby API](../../../../ui/mzanzi-online.js#L32-L54) correctly reports RPC errors; the caller ignores them. The separate [lobby dialog close](../../../../ui/mzanzi-online.js#L107-L115) also discards errors (source finding only, not tested in this HUD fixture).
- [Leave RPC](../../../../supabase/migrations/20261226184135_mzanzi_private_sessions.sql#L149-L160) correctly closes a host room or removes the caller's guest seat under the session lock, if it receives the request. [Mission expiry](../../../../supabase/migrations/20261227223115_mzanzi_private_missions.sql#L66-L86) cancels a run if the frozen roster member's join timestamp is no longer present or membership has expired. Successful control proves this cancellation works.
- With a failed request the other clients' normal polls cannot learn of the player's explicit Leave intent, because the server never received it. They can eventually see the current peer go stale, then the roster expire; they do not get an immediate confirmed departure. This observation is not a permanent room deadlock, a compromised account, or a reason to relax membership, expiry, or the mixed-build guard.

## Narrow implementation handoff

1. Make **local exit** and **confirmed room departure** separate outcomes. Keep the immediate, always-available local escape and stop all transport/actions. Only report remote departure/host closure as confirmed after a successful authenticated Leave receipt. On rejection/timeout, use truthful text such as “Returned to launcher. Couldn’t confirm leaving the online room.” For hosts, also say friends may still be in that room. Distinguish successful guest departure from successful host closure. Keep this status visible, rather than overwriting it with a generic connected message.
2. The launcher should provide an explicit recovery route for an unconfirmed exit using only the previous authorized room/account context. A bounded retry or reconciliation must never race a new join, a session/account change, or another host's room. Preserve the existing host-only room closure and guest-only own-seat removal; never store an invite/auth token or silently send a destructive retry after someone elects to rejoin. If the existing API cannot safely distinguish late old-seat requests from current seats, make recovery explicit and/or add a separately reviewed seat-generation receipt. Do not blindly retry on a disconnected client and claim success. A minimal truthful-message repair needs no migration.
3. Keep confirmation identity-scoped and lifecycle-safe across lobby Close and world Leave; treat already-ended/no-longer-authorized room honestly, without confusing an auth failure for evidence that the entire room was closed. Do not keep simulating a local Online world while pending, restart polling after logout, bypass build pin, or copy partial shared mission progress into Story/currency.
4. On wider co-op UX pass, present clear “crew connection lost / waiting for member / run ended” statuses based on authoritative membership and presence, rather than stale confirmations alone. Expiring a roster remains the existing server-owned rule. Network loss does not imply player intent, so never auto-expel someone merely because their render marker disappears.

## Acceptance grid

- Two authorized players with a shared run. Successful guest Leave removes only that seat; host sees the run end; successful host Leave closes that room, and the guest returns to the launcher. Each local success message accurately describes the confirmed outcome.
- Synthetic transport loss **before** server delivery, then **after** commit; both local exits remain available, both uncertain outcomes are truthfully distinguished from confirmed success, and recovery never causes an unsolicited later leave. Repeat with an actual bounded timeout/late reply; a prior pending request cannot remove a newly rejoined seat or overwrite the new room's status.
- Repeated click/confirm, loss during closure, refresh, tab hide, logout, account switch, and host/guest using different same-city room IDs: no duplicate background action, stale generation, cross-room effect, or other player's room closure. If host explicitly wants to close the old room, do so only under that host's authority and only for the intended room.
- Test current 2–4-player frozen roster progression and authorization, and ensure existing Story/character saves and offline flows remain byte-identical. Keep release rollover, delayed peer age, and hidden-host cancellation acceptance suites separate.
- Real authenticated two-device browser testing still needed after implementation: disconnect the leaving device briefly and restore network, observe the peer and actual room, then use the real recovery UI. Do not infer closure solely from a local navigation or missing marker.

## Replay

Use disposable `@electric-sql/pglite@0.6.4` already installed outside the product tree. On a full checkout at this baseline:

```sh
node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/online-leave-confirmation-probe.mjs . /absolute/path/to/node_modules/@electric-sql/pglite/dist/index.js
```

The fixture serializes synthetic database identities and uses actual timers for ordinary poll transitions. It emits no random session/run IDs or wall times. Assertions characterize the current observed defect; replace those expectations with fixed behavior when implementing. No production connection, real credentials, remote app mutation, or runtime edits.
