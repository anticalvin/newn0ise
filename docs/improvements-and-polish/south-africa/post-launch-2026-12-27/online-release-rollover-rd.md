# Online R&D · a shared room survives the deployment, but cannot reopen on the new build
**Baseline:** actual main `75ab6dbe0cf82e6ab796f40ae802ebb371f07237` (#606 wardrobe); #605 Market Run is already implemented. This is one P1 session-continuity/usability blocker, not a redesign or a production change. The mixed-build guard is correct and must remain.

## Reproduced, with actual backend + launcher transport
Two synthetic authenticated actors in a disposable in-memory Postgres (PGlite 0.6.4), exercising the four unmodified shipped migrations and current `createLobbyApi` / `beginPresence` client. The builds tested are the just-released co-op `73ed13905f` and newer wardrobe `9fb1e20c7b`; no production requests, accounts, saves or real invite codes.

| step | observed |
|---|---|
| Create old-build private lobby, both enter outdoors and start Market Run | active 1/3, two players, one check-in |
| New release; host opens Online and hosts again, guest joins their existing invitation | same room ID, same invite, both roster members |
| Both attempt to launch on the newly refreshed build | both return the actual launcher error: “Game versions differ or this account is already in the game. Refresh both players and rejoin.” |
| Both perform ordinary lobby refresh / heartbeat | succeeds; the room is still pinned to old build, and prior 1/2 stage check-in is unchanged |
| Existing safe recovery: host explicitly leaves old room and hosts anew | new room + new invite; old invite rejected; host and guest can enter new build; mission state empty (not an unsafe cross-room progress copy) |

See [observed deterministic probe](release-rollover-observed.json) and [replay harness](release-rollover-probe.mjs). This validates backend and launcher message behavior with two synthetic actors; no actual-device or live-browser playtest is claimed.

## Root cause and player impact
- [Presence pin](../../../../supabase/migrations/20261226185208_mzanzi_private_presence_preview.sql#L26-L39) sets `preview_build` on first authorized host entry and rejects subsequent unlike builds under the room lock. Correct for mixed-release safety.
- [Host reuse](../../../../supabase/migrations/20261226184135_mzanzi_private_sessions.sql#L80-L98) reopens an already-live same-city lobby and refreshes membership rather than creating a new room; guest join similarly preserves a live membership. The old pin has no rotation path by design.
- [Launch](../../../../ui/mzanzi-online.js#L156-L175) fetches the current deployed build before launching. [Presence error mapping](../../../../ui/mzanzi-online-session.js#L47-L64) lumps version mismatch together with other `22023` errors, then suggests refresh/rejoin — which can yield that exact same stale room. The successful periodic refresh unconditionally writes “Lobby connected.”, which can clear the useful launch error (source-observed; not a separate DOM reproduction). [World authorization](../../../../ui/mzanzi-world.js#L12-L27) also rightly rejects a stale tab ticket against current release.
- Repeated rapid releases make this an important ordinary playtest path. It is not evidence of an authorization breach, loss of Story saves, or a server outage; the explicit recovery really works. The interrupted private activity is currently discarded when restarting.

## Narrow fix-first handoff
1. **Immediate UI repair:** distinguish “this private room is pinned to an older release” from other invalid presence inputs (especially stale sequence). Prefer authenticated lobby response with the current room's minimal build marker or a deliberate stable error discriminator, rather than string-matching every `22023`. Preserve the actual build mismatch RPC guard. Keep release-block status sticky across normal successful heartbeat.
2. **Host-only escape:** after both clients have refreshed, give the host an explicit “End old room and create an updated private game” action. Explain that any active shared run ends and friends need a new invite. Require the host's confirmation; do not silently close somebody's active old-build session on arbitrary refresh/host/join. Reuse existing authorized close + creation path; if closure succeeds and creation fails (including rate limit) present that honestly and allow safe retry. Where a single atomic server action is implemented later, lock and verify old room/host; create a **new** room identity and invite, do not mutate `preview_build` in place.
3. **Guest path:** clearly tell a guest to wait for the host's fresh invite; never let a guest end another host's room, expose other rooms, or change the old pin.
4. **Preserve the #605 promise:** no shared money/combat/inventory, no local Story or character reset, no blind transfer of an in-progress mission across incompatible releases. Safe checkpoint resume across releases can be explicitly designed with compatible mission schema/version later; not part of this repair.

## Acceptance grid
- Two accounts in build A, mission stage 1 with 1/2 check-in. Deploy B; browser refresh with both on B while their existing room is alive. Both get specific durable explanatory state; neither sees false “ready” or a loop of Refresh/rejoin. No old room data silently changes.
- Guest cannot request host-only rotation; host can decline and old-build clients may continue. Confirmed close/recreate uses fresh identity and invitation; both build-B clients launch and start a fresh shared mission successfully. Old invites/tickets are rejected.
- Stale sequence within the same build takes an appropriate duplicate-session/reconnect recovery, not a release-mismatch message. A rejected launch does not erase saved Character/Story; seeded local Story keys remain byte-identical around session transitions.
- Retry, double-click, concurrent old room presence/mission RPC and create rate limit do not create duplicate rooms, leave ambiguous host state, or admit mixed builds. Run existing #605 two-, three-, four-player, stale-roster, revision, and save-isolation tests as regressions.
- Actual authenticated two-device verification remains mandatory after any runtime implementation.

Replay: install the disposable `@electric-sql/pglite@0.6.4` into a separate temporary directory (do not alter the product dependency manifest), then from the repository root use `node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/release-rollover-probe.mjs . /absolute/path/to/node_modules/@electric-sql/pglite/dist/index.js`. Harness reads actual source, creates synthetic roles/auth stubs in memory, and closes its local database. No service credential or external database is used.
