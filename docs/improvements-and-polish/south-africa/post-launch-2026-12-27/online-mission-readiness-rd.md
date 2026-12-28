# Market Run: show the actual ready crew before starting

**Scope:** private multiplayer UX / playable mission admission. Documentation and reproducible offline fixture only. Baseline main `767f9ce798312a8f63ea5f608aeed1d1ce79eb45` (release `20ab9b2041`, Core tag `5a7f1b35`). Does not duplicate release rollover, delayed presence, hidden-host cancellation or Leave confirmation. No live backend or player data used.

## Observed failure

A host invites two friends. One has entered the city, the other is still in the lobby choosing/finishing their character. The host can see one friend and the Start mission button enables. Pressing it returns a correct server refusal, then the same button becomes enabled again. The HUD cannot identify who is missing. This is a normal three-player session, not an attack or invalid account.

| Situation | Actual observation |
|---|---|
| Three joined seats; two in the outdoor world | Online beta · 1 friend sharing this area |
| Initial mission HUD | Gather 2–4 players outdoors to begin. |
| Start button | Enabled |
| Server response | P0001: mission requires 2-4 ready players |
| After response | Generic “Wait until all 2–4 players are outdoors on foot and connected”; Start is enabled again; no run created |
| Third friend enters the same private world | 2 friends shown; Start succeeds; all three see stage 1, roster count 3 |

## Cause

- `ui/mzanzi-mission.js:48–56` gates a host's Start action on `readyPeers()>0`, plus a fresh state and local interaction. The dispatch gate repeats the same incomplete predicate.
- `ui/mzanzi-world.js:61–65,81` already reads the authorized lobby on heartbeat but discards the returned membership list; the mission controller receives only the count of displayed peers. The HUD's generic prompt at :148 and disabled predicate at :156 cannot expose missing members. Peers are visible position samples, not a complete authoritative roster.
- The actual shipment migration `20261227223115_mzanzi_private_missions.sql:99–109` builds the full valid room roster under lock and requires a visible report younger than five seconds for **every** seat, including the host. Keep this server admission and membership isolation; do not relax it to fit an optimistic frontend.

## Target for the implementation agent

Add a small readiness strip on the existing shared-mission panel only, not another lobby screen: e.g. **2/3 ready** with a compact named list of each occupied seat and a state "In lobby / not synced", "Ready outdoors", or "Location unavailable" when all we know is missing/expired visible presence. Use the current authorized room's existing display names, bounded plain text, not real account identity, coordinates, or additional profile info. Never imply we know precisely what someone is doing off-screen.

Option A, minimum frontend improvement: retain the latest validated, identity-keyed lobby members from the normal authorization and heartbeat reads; reconcile with currently fresh presence peers and local acknowledged visibility. Treat unknown or stale roster snapshots conservatively, show "Checking crew…", and gate Start on the known full valid roster, including host synchronization. Revalidate at dispatch, not just render. A rejected RPC still refreshes the readiness list and displays the actual error. Use existing lobby polling; no parallel unbounded request loop. Compare member identity rather than raw count and never keep a departed member's stale readiness. Do not promise server readiness from browser-visible samples.

Option B, stronger authoritative design: have the existing mission state RPC optionally report a sanitized readiness summary calculated inside the room lock with the same valid-member and fresh-visible predicates as Start. Reuse the state polling cadence and keep compatible versioned client parsing. The presence samples remain client-reported and the state is a snapshot, not an authorization guarantee; Start remains the sole atomic decision. Do not expand private data access or expose joined-at/position beyond existing contracts. Preserve active run's frozen roster, late-join observer behavior, host-only start/cancel, build pin, unchanged Story/Roam saves, and the prior leave/rollover and hidden-state gates.

Either path improves real usability by showing which friend is still missing instead of inviting futile clicks. Do not silently discard an unready friend or force a new lobby. Current workaround: have **everyone who joined** enter the same private city, outdoors on foot, before host presses Start; a friend not participating may voluntarily leave the lobby. In the current implementation "2–4" means all current valid seats, not an arbitrary subset.

## Acceptance

1. Two, three and four live room seats: each ready member appears once; button enables only when all required ready reports and a fresh authenticated roster are present; zero starts when unready.
2. Three seats, two world clients: host sees 2/3 and third identified by bounded lobby name / unavailable status; Start remains disabled or backend refusal has specific actionable feedback. Third enters same room, 3/3, same host starts and all three see the identical run.
3. Host not yet acknowledged, player goes indoors/drives or pauses, peer expires, a lobby seat joins/leaves, heartbeat delayed or malformed: no stale enable from old roster, no auto-removal, no confusing ready claim. Race after enable but before dispatch must still be rejected truthfully.
4. Late join during an active run remains observer; same run/revision and check-ins not rewritten. After terminal state, next run uses current actual roster. Existing cross-room/auth/build/replay and Story/Roam isolation tests remain green.
5. Real three visible browser/device clients and compact mobile/controller flow, once available; the fixture measures actual JavaScript HUD controls with a lightweight DOM adapter, not visual browser/device behavior or live service.

## Reproduction

From checkout, run `node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/online-mission-readiness-probe.mjs . /path/to/@electric-sql/pglite/dist/index.js`. Uses PGlite 0.6.4 and the four shipped migrations, actual world authorization, lobby and mission modules, real timer-driven presence and mission calls via a serialized synthetic authenticated RPC adapter. It checks all relevant source blobs. Output `online-mission-readiness-observed.json` is byte-identical in two independent runs (SHA-256 `5baaa9d9593a88f212638ccfb4bafae1c7d89d19b6271900c374a6a2712560f6`). Existing 19 mission/online/presence tests passed. No real accounts/saves/credentials, external requests, production DB mutations, gameplay edits, or physical-device claims.
