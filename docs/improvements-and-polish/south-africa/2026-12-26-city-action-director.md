# 10× the action: the city has a life of its own

Original game-design and performance handoff for South Africa: Life on the Edge. User asks how to expand taxi drivers, fictional gangs, police, private security and related action. **Build a city that produces stories, not a larger radius of hostile spawns.** Scope is fictional game systems only: no actual criminal organizations, real security layouts, tactics, evasion advice, or demographics-based danger. This complements [Online/RP-inspired life systems](2026-12-26-online-rp-life-systems.md), [police fairness](2026-12-26-police-fairness-playtest-addendum.md), [precinct V2](2026-12-26-precinct-holding-v2.md), and the earlier [crime-drama scale](2026-12-26-crime-drama-scale.md) plan.

## What's there right now (main e1db840482d3ff615f035c20303161c34821ccf2)

- `incidents.js` already has a single active `on` incident, a cooldown, and a `calm` guard including on-foot restrictions. This is a good local story system, but its player-centered eligibility means it rarely creates spectacle when driving past a neighborhood. Don't remove the guard: separate background event summaries from interactive involvement; retain encounter safety.
- `work.js` already defines taxi, police, fictional crew and delivery career tracks, shift/task generation, ranks, wages and common quest input; `sim.js` has taxis, pedestrian hailing, nearby spatial actor indexes. Real passengers and vehicle identity must bridge these subsystems. One coherent journey rather than an invented parallel career.
- `turf.js` and `dens.js` already provide fictional named crews and region/venue entries with cooldown and progression state. Extend their authored narrative and cast continuity, not real-world territory simulation. `mood.js` and previous recognition audit should inform distinct reputations.
- `police.js` already has ambient beats, responding units, distinct rank definitions, `look` and dispatch state; `law.js`, `wanted.js`, `rescue.js`, `custody.js` own consequences and resolution. Use those existing systems, not a duplicate wanted counter or a new NPC spawn manager. Preserve the deconfliction and camera work (#523).
- `guards.js` already makes staffed doors from eligible venue records. Make security a normal workforce with an identity, shift, front desk and public-facing service; guards are not a separate police force or automatically hostile actor class.

## The Action Director (proposed adapter, not a new world engine)

A region event ledger records stable incident ID, category, venue/district, assigned fictional actor IDs, game-time phase, optional invitation, visual/sound cue, resolved outcome and effects. Each event is authored with a recognizable beginning, escalation or change, settlement and aftermath. Events at a distance are summaries only; nearby events materialize as actual actors/vehicles using existing simulation and collision. Never materialize actors in the player's view, reassign a recognizable NPC silently, or restage an already resolved fight. Seed narrative selection by fictional scene state, not real communities' profiles. Use existing actor and place IDs. New features below are proposals, not claims of existing gameplay.

Three tiers:
1. **Life**: busy ranks, deliveries, club queues, sports matches, noisy conversations. Can run without player.
2. **Drama**: a disagreement, stalled vehicle, fictional rivalry, emergency medical event, or an optional story offer. Make readable audiovisual cues; spectators have varied appropriate reactions; choice to engage or keep going.
3. **Set pieces**: staged fictional rival-crew confrontation, closed-course exhibition, story mission or major street disruption. One active interactive high-intensity event per local budget; cinematic interest must not mean constant hostile interruptions. Never trigger while an explicit activity, recovery or custody is committed.

Director schedules from current regional simulation, event calendar and available cast; distinct distance/visibility LODs, deterministic IDs, bounded actor and performance budgets, no duplicated rewards. Background events can resolve with no player; the player sees aftermath on returning. Only the owning gameplay module can mutate money, injury, possession and wanted/reputation state. Never grant heat from background activity simply because player is nearby. A readable event UI communicates optional involvement, not a downpour of icons.

## Playable cast: ordinary life first, action when appropriate

| Role | Everyday world behavior | Active game opportunity and progression |
|---|---|---|
| Taxi drivers and rank workers | Actual people with names, uniforms/clothing variety, passenger destinations, busy and quiet shifts, vehicle ID, terminal arrival and rest | Drive a full shift, meet regular clients, earn service reputation, upgrade legally to your own vehicle/fleet. Add dispatch offers, customer stories, maintenance and a busy festival special. |
| Fictional crews | Stable members, recognizable silhouettes, personal relationships, hangouts, distinct fictional symbols | Authored rival story arcs, challenges and dialogue; spectators can opt out. Rival reputation affects story availability; players can leave a crew or take legitimate paths. Use existing fictional venue art and reward ledger. |
| Police | Officers do ordinary public-facing work, visible patrols, normal conversations; respond proportionally to valid fictional events | Work a service shift, community assistance, incident resolution, fair encounters with readable animation; no wall phasing, omniscience, infinite reinforcements or unnecessary hostility. Consequences settle through existing custody/recovery. |
| Private security | Named staff, shift changes, venue welcomes and event support; identify them clearly apart from police | A career in venue assistance, customer help, checking game-defined permits, escorting fictional performers to events, safely resolving scene disturbances. Recognition follows service quality; use existing venue and guard IDs. |
| Paramedics, event staff, municipal crews | Distinct appearance and work, visible help and cleanup, coherent movement around buildings and cars | Assist at optional fictional recovery/outreach events or do service jobs. Existing patient sequence retained. |

## Scene library — a dozen story generators, not fixed quests

1. Rank at rush hour; commuters arrive and leave, player can offer a ride.
2. Taxi breakdown; passengers transfer, mechanic and operator roles have meaningful work.
3. Local club opening; visitors queue, the venue manager and staff have dialogue.
4. Street market delivery rush; vendors and couriers interact, traffic adjusts naturally.
5. Friendly neighborhood rivalry turns into an optional fictional story conversation.
6. A dispute at a venue; staff, bystanders and characters react, then return to normal.
7. A traffic accident; safe resolved scene, responders and a witness conversation.
8. Sports day; street ambiance, bracket competition, trophy, changing crowd.
9. Fictional crew confrontation staged in an original authored drama venue; remains optional outside the campaign, never uses real group identity.
10. Public event with police/security serving distinct roles, optional job shift or guest participation.
11. Major authored cinematic story beat; only triggers through story opt-in; persists resolution.
12. Return the following day and find cleaned-up scene, changed conversations, repaired vehicle, closed/open shop or different activity.

### Example: one remarkable afternoon
Drive through a busy rank. A driver is on break and passengers board a different minibus. Stop to take a job or keep driving. At a club, a fictional character from an earlier story recognizes your vehicle; another person asks for help with an ordinary job. A street incident unfolds on its own; staff and emergency NPCs resolve it while a crowd reacts. Return home, read the day's local activity summary on the phone. Next morning the same taxi driver recognizes you; the world didn't reload its personality. The player did not have to commit a crime to experience action.

## Implementation gates
- **A: observable living street** with a stable named driver, passenger destination, 3 simultaneous ordinary scenes at distance, at most 1 near interactive drama; drive past the scenes and revisit; no block shapes/pop-ins or running in place.
- **B: event and actor ownership**: one fictional public event with multiple roles (taxi, staff, crowd, police), one resolution ledger. Observe, join, ignore, enter a building, save/reopen and return. No incorrect wanted event or duplicated actor/cash. Patrol/security/rescue have separate role uniforms and no teleport through walls.
- **C: expanded careers**: two successful taxi shifts and one community/service or security job. Staff and customers retain names and destinations, vehicle and fare transfers settle once; accessible keyboard/controller and cancel anytime. NPC progression, player reputation and real venue geometry tested.
- **D: action set piece**: two original fictional story scenes with different casts and locations. Clear beginning, escalating drama, fair resolution, alternate noncombat participation or leaving; no stuck player, premature hostility or collateral reward. Preserve authored story campaign and lawful free-roam.
- **E: countrywide**: Cape Town, Jozi, Durban and a smaller town have distinct ordinary activity/visual identities, all use shared state contracts. Performance: compare identical drive route before/after on representative hardware; frame time p95/p99, loaded/active actors, event budgets and latency; only scale after clean deterministic replay, save/reopen and controller coverage. Do not fake tenfold actor counts as tenfold action.

## Asset follow-up
Reuse the substantial existing ranks, civic/hospital/precinct, fictional abandoned scenes, sports, market and Long Street club kits. Prioritize daily-use visual details missing from those sets: fictional operator liveries and service vehicle variants, rank notices/queue furnishings, recognizable staff clothing, badges of non-real brands, event barriers and signage, first-aid and public information props, campaign cast silhouettes, venue/public-reception props. Original game-grade art only; no literal real agency uniforms, real criminal group marks, or actual sensitive-facility models.

Design notes only; coding agent retains implementation responsibility.

## 26 December 19:21 follow-up — first executable proof

Reconciled against main `6438a4f21f59c7b8e8704f7a08f700811cc677d7`. The taxi career already exists. Do not replace it: make one trip reliably observable from platform to destination, then connect it to Gate A.

### P1 job integrity: staggered boarding at near-full capacity

[`Work.fares`, lines 108–121 at the audited revision](https://github.com/anticalvin/newn0ise/blob/6438a4f21f59c7b8e8704f7a08f700811cc677d7/projects/templates/open-world/work.js#L108-L121) calculates `room = F.heads + q.n <= SEATS`. When one of a pair boards, `q.men` loses that actor and `F.heads` increments, but `q.n` remains the original waiting group size. The next tick miscounts the remaining person.

Actual method extracted from main and executed twice in an isolated Node fixture (not browser or controller). Initial state: 15 seats, 13 occupied, waiting group of two; first person at distance 1, second at distance 4, stationary minibus, destination out of arrival range. Tick 1: 14 seated, one remaining. Move remaining person to distance 1. Tick 2: still 14 seated, one left and the game says “Full. They will take the next one”. Reproducible without simulation of the whole city.

- Derive available/reserved capacity from the live per-stop waiting roster, not the initial group size; preserve the intentional policy regarding groups, and always enforce the actual seat cap. Distinguish waiting, reserved and boarded.
- Regression: same two ticks reach 15/15 and no false full message. A third passenger cannot exceed capacity. Test two simultaneous stops, vehicle moving away, returning, cancelling and reaching destination; no duplicate actor or reward; clear stale reservations. Keep fare dialogue, route quality, pay and harsh-stop feedback.
- Then give at least one rider a persistent actor ID through walking, boarding, virtual travel, disembark and returning tomorrow. Use current actor records rather than assigning every rider a transient identity or respawning on arrival; connect to existing Work and Life ownership. Complete a player-driven journey and watch an NPC-driven journey, then revisit the same resident at destination/next day. Only the qualifying player trip pays the player. A service reputation and original fleet appearance unlock may follow; prove meaningful continuity before adding volume.

### Custody is now already implemented in source — reconcile before assigning

[#527](https://github.com/anticalvin/newn0ise/pull/527) added the one-hour holding and skip/release visuals; [`station.js`](https://github.com/anticalvin/newn0ise/blob/6438a4f21f59c7b8e8704f7a08f700811cc677d7/projects/templates/open-world/station.js#L59-L99) contains wait, countdown, skip and hall release. Its existing browser fixture checks R0, duplicate arrest suppression, countdown, skip and exiting. Do not ask for another full implementation. Physical controller/mid-hold save/reopen need verification; reopening currently releases the player because settlement already occurred, contrary to the earlier requested persistence design. Preserve a single settlement, zero-funds exit, and a safe fallback.

Before the director consumes shared time, compare natural waiting and skip from a seeded 23:45 entry: wait 17 *game* minutes, skip 43, end at 00:45 modulo 24. Seed a scheduled shop/event transition at midnight; it should advance exactly once, with pause respected. This is a proposed acceptance test: inspection shows station and regular environment clock paths, not verified double settlement. Never replay every ambient event on time skip. Check native controls and save/reopen separately. Documentation only; no gameplay modifications.
