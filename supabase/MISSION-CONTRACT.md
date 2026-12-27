# Private cooperative mission preview — market run

This additive migration introduces a three-stage public-space cooperative activity for two to four invited players in their current private city session. No account, existing lobby/presence, Story, currency, inventory, rewards, or combat authority is changed. The reported in-game coordinates remain voluntary client telemetry, not anti-cheat proof. Do not attach valuable payouts to this preview.

## RPC contract

Call existing authenticated Supabase client RPC `mzanzi_mission` with exactly these keys:
`p_session: string UUID, p_build: matching 10-character lowercase hex,`
`p_action: "state" | "start" | "checkin" | "cancel", p_run: UUID|null,`
`p_revision: integer|null, p_kind: "market-run"|null.`

- state: return latest mission, no run/revision required. May commit cancellation when the frozen roster expires.
- start: host only; first use null run/revision, subsequent starts use exact terminal run/revision. All current live seats (2–4) must have fresh visible in-world presence, within existing preview bounds. Retry while active returns current run rather than creating another.
- checkin: frozen roster user only; requires current exact run and revision and recent visible presence within objective radius. Each member is counted only once per stage. A stage advances only when all have checked in. Duplicate current-revision check-ins are harmless. A retry for a stage already advanced gets a stale-run/revision error; fetch state rather than automatically submitting a new check-in.
- cancel: host only; exact run/revision. Current already-cancelled state is a no-op. Roster deletion, rejoining with different seat timestamp or stale membership invalidates the current mission on the next authorized RPC; closed/expired lobbies deny all access. Later joiners cannot participate until the next mission.

Initial response: `{run:null,host_id:"<UUID>"}`. Other response:
```json
{"run":"<UUID>","kind":"market-run","status":"active","revision":1,"stage":1,"stages":3,"host_id":"<UUID>","objective":{"label":"Rally the crew","x":-1197,"z":4358,"radius":20},"roster":[{"user_id":"<UUID>","display_name":"Host","checked":false},{"user_id":"<UUID>","display_name":"Friend","checked":false}]}
```
Stages start at 1; completion leaves stage at 3. Revision increases only on stage or terminal transitions; same-revision roster flags may change. Terminal status is complete or cancelled and objective is null. Serialize poll and action requests in the client to avoid applying older same-revision roster snapshots. UI can poll state ~1Hz while active; no automatic check-in. Membership gives access to the session only, not mission participation. All normal membership and build checks are repeated server-side.

SQLSTATE 42501: no verified non-anonymous identity, session or membership unavailable, non-roster check-in. SQLSTATE 22023: invalid build/action/kind. SQLSTATE P0001: `mission host only`, `mission stale run or revision`, `mission not active`, `mission requires 2-4 ready players`, `mission waypoint not reached`. Recover by fetching latest state; show actionable message, never advance locally. Roster expiry returns committed cancelled state rather than an exception.

## Route source verification

Commit `438eeac1fdd2b077b51694dc36b566c0cbb30826` tracked city-map road geometry; coordinates in fictional-world metres with no live geolocation. The selected rounded pedestrian/footway segment midpoints are within 0.603 m of each original midpoint and have zero source building footprint intersections. All are within 200 m of pinned city center and all have 20 m radius. Actual on-device crossing/collision remains a playtest requirement.

| City | Stage | Tile | Road source ID | Road type/name | X | Z |
|---|---:|---|---:|---|---:|---:|
| Cape Town | 1 | capetown/t_-2_4.json | 636072977 | pedestrian / Saint George's Mall | -1197 | 4358 |
| Cape Town | 2 | capetown/t_-2_4.json | 155812979 | pedestrian / Waterkant Street | -1252 | 4360 |
| Cape Town | 3 | capetown/t_-2_4.json | 424212308 | footway | -1190 | 4414 |
| Johannesburg | 1 | johannesburg/t_1_-1.json | 766843512 | pedestrian / Smal Street | 1564 | -184 |
| Johannesburg | 2 | johannesburg/t_1_-1.json | 766843519 | pedestrian / Smal Street | 1547 | -322 |
| Johannesburg | 3 | johannesburg/t_1_-1.json | 766843521 | pedestrian / Smal Street | 1531 | -459 |
| Durban | 1 | durban/t_-1_0.json | 48573026 | pedestrian / Trident Lane | -49 | 818 |
| Durban | 2 | durban/t_-1_0.json | 753052294 | pedestrian / Murchies Passage | -20 | 767 |
| Durban | 3 | durban/t_0_0.json | 48573018 | pedestrian / Mercury Lane | 97 | 767 |

Tracked blob SHA1s, respectively: Cape c2cadf5b773f06b7a64bf5989f36b8c889ff9273; Jozi 9d9821d11e364cc1ddda515123fd11e9fe9e474f; Durban t_-1_0 c4d32da7ddd3d258f31a98dd5c70ea0d9ca34066; Durban t_0_0 c18cda30ec0e9b45ea4059c3fe1b5ab5e2aab3b1.

## Verification and production gate

The current private sessions/members/presence tables have RLS and no direct SELECT grants for anon/authenticated, confirmed by a live read-only catalog query. The new table follows that design. The single private security-definer RPC uses a locked empty search path and existing `require_user()`, then locks the same session row as presence/join/leave, rejecting untrusted members and mismatched versions before touching mission state. Public wrapper is security invoker; only authenticated EXECUTE. Internal objective helper is not callable by clients. No secrets, real profiles, game saves or currency are accessed.

PGlite 0.6.4 disposable PostgreSQL engine executed the three current repository migrations, the new migration and the rollback-only `mzanzi-mission-authorization.sql` synthetic fixture. Tests cover independent 2- and 4-player three-stage runs, 3-seat repeat, stale/far position rejection, stale revisions and prior runs, duplicate check-ins/start, frozen roster expiration/leave/late join, host-only start/cancel, anonymous/nonmember/build/direct-table denial. No production accounts or writes. A serial WASM engine cannot demonstrate real concurrent network connection timing; lock discipline and stale-revision behavior are source-reviewed. Real PostgREST authorization and real two device play remain additional release verification.

Disable or revert client capability if release trouble occurs; the additive table has no effect on existing lobby/presence/Story paths. Dropping the new migration's table/functions is optional separate reviewed cleanup, not necessary for rollback and not performed here.
