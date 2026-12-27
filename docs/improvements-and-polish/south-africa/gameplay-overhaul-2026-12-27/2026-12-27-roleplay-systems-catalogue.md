# MZANZI — The living RP systems catalogue
27 December 2026 · agent research supplement · original design proposals, not an implementation report.

## The lesson, not the clone
The greatest RP games are **social sandboxes where your ordinary day becomes somebody else's consequential event**. A successful taxi trip matters because the passenger is going to work; a mechanic repairs the actual taxi, a shop gets actual stock, the business owner pays the mechanic and driver; when the driver is off-duty those identity and ownership records do not reset. Design an interconnected world instead of a menu of chores. GTA V RP references are separate community/framework implementations; features below inspired by them are not necessarily present in Rockstar's GTA Online. No proprietary content, server code or UI should be replicated wholesale.

## Primary-source research and limits
- [ECLIPSE Roleplay official wiki](https://wiki.eclipse-rp.net/index.php?title=Main_Page): separates work, character progression, transport, leisure, communication, crafting and roleplay factions, including player-run and public-service organisations. Its [beginner guide](https://wiki.eclipse-rp.net/index.php?title=How_to_Join_ECLIPSE_Roleplay) emphasises character conduct, joining, community safety and multiple life paths.
- [ECLIPSE Jobs](https://wiki.eclipse-rp.net/index.php?title=How_Jobs_Work): separates employment from secondary activities, some skill progression, equipment and payment choices. Its [Courier](https://wiki.eclipse-rp.net/index.php?title=Courier) physically connects carried parcels, specified destinations and settlements; [restaurant role](https://wiki.eclipse-rp.net/index.php?title=Burger_Shot) links customer requests, stock, goods handoff and payment.
- [ECLIPSE interaction reference](https://wiki.eclipse-rp.net/index.php?title=Commands_List) documents emotes, personal context interactions, financial/vehicle and character actions; [character social network](https://wiki.eclipse-rp.net/index.php?title=LifeInvader_%28Social_Network%29) connects profiles, business pages, conversation and trade listings. MZANZI should not require dozens of chat commands or copy that network name/interface.
- [ESX character data](https://docs.esx-framework.org/en/esx_core/es_extended/playerdata), [identity](https://docs.esx-framework.org/en/esx_core/esx_identity) and [config](https://docs.esx-framework.org/en/esx_core/es_extended/config/main) demonstrate a role/identity/inventory/account split and extension boundaries. Use as architecture patterns, not integration dependencies.
- [QBCore historical player-data guide](https://qbcore.org/docs/qb-core/player-data) demonstrates distinct identifiers, occupations, faction status, metadata, possessions and reputation. [Current project notice](https://qbcore.org/docs/) says QBCore is now transitioning to a new Mantle implementation and that its prior guides are retained for reference. Do not treat the historical FiveM edition as an actively recommended new dependency.
- [Cfx.re OneSync](https://docs.fivem.net/docs/scripting-reference/onesync/) supports scoped networked entities and state, [state bags](https://docs.fivem.net/docs/scripting-manual/networking/state-bags/) describe replicated metadata, and [server security](https://docs.fivem.net/docs/developers/server-security/) explains server validation. [Server commands](https://docs.fivem.net/docs/server-manual/server-commands/) document server enforcement/rate limiting. Borrow architectural principles; browser MZANZI uses its own transport, not FiveM.
- [ESX core](https://docs.esx-framework.org/en/esx_core/es_extended) is another example of shared extensible facilities rather than separate game logic for every role.

Sources inspected via public search/documentation, 27 December 2026. ECLIPSE direct wiki fetch of its index was unavailable in the web reader; claims here use its indexed official page excerpts. No claim to have joined or playtested RP servers. No recommendations involving real crime, real offenders, real security vulnerabilities, illicit-commodity production/sales techniques, violence instruction or operational methods. Game fictional action scenes are stylised and controlled, authored locations and abstractions.

## 1 · Shared contract, before new content

Use the existing **Living Campaign** ([source findings and 48 missions](../2026-12-27-mzanzi-living-campaign.md)), [After Midnight](../2026-12-27-after-midnight-action-and-consumables.md), and [urgent banking/resale/HUD](../2026-12-27-urgent-banking-resale-hud.md) as the foundation. Do not create another inventory, quest engine, wallet, actor store, property registry or profile. Preserve baseline behaviour and reconcile changes in active branches. The prior audits identified separate local saves, incomplete cargo IDs and NPC continuity and an unimplemented online shared world. Treat these as regression claims to revalidate, not runtime proof against a future commit.

Proposed common records:
- CharacterIdentity (account UID privately, game character ID publicly, fictional name, appearance revision, home ID, skills, goals, affiliation IDs).
- Relationship (owner character, other actor ID, familiarity, history events, respect, trust, fear separately, capped changes and last observed context).
- RoleAssignment (character ID, organisation ID, role grade, permission set, shift state, duty area, active contract ID, assigned game equipment and vehicle IDs). Membership does not mean on-duty.
- GoodsInstance (id, definition, stack or unique object, condition, ownership, location {container, vehicle, property, zone/world}, reservations and revision).
- VehicleRecord (id, owner, temporary right of use, key grants, bay, class, condition, paint/tuning cosmetic revision, fuel, cargo IDs).
- SiteRecord (id, place type, property eligibility, world anchor/usable entrance, tenant/owner, rooms, service roster, public hours, occupancy state, access and storage).
- MissionRun (existing runner adapter, durable run ID, assigned IDs, roster and role slots, state predicates, receipt, explicit failure/cancel and recovery).
- Ledger (one atomic transfer/settlement identifier, source, destination, integer minor units, reason, run ID, version). Repeat requests acknowledge previous result.

A player may join one primary paid duty role and concurrently take bounded casual activities. Physical activities reserve the relevant equipment; mission ownership, state transitions and payouts are shared contracts. Each visible transaction follows **offer → confirm → commit → receipt**, validated at server boundary in Online; solo uses the same logic against local state.

## 2 · Feature matrix: 72 original system candidates

P0 = playable and trustworthy, P1 = connected launch identity, P2 = scalable depth, P3 = optional after proof. These are proposals, not claims of current absence.

| ID | Priority | MZANZI adaptation | Required proof / acceptance |
|---|---|---|---|
| 01 | P0 | Separate Story, Roam, Online Preview slots | Joining/leaving Online never mutates local story/roam save. |
| 02 | P0 | Durable character identity and wardrobe | Two characters created/switched/reopened preserve distinct state; no email shared. |
| 03 | P0 | Recovery transaction with arrest/KO/critical injury | Exactly one outcome, control returned and no duplicate charge. |
| 04 | P0 | Onboarding: 3 city starts, goal and optional guided first errand | First interactive action within seconds of launch; skip returns live control. |
| 05 | P0 | Unified context prompt and focus | One visible verb, no action through walls/floors, focus restored on exit. |
| 06 | P0 | Controller and keyboard binding registry | No conflict per mode; wheel toggle, variant cycle, pickup/drop, doors, struggle and pause verified. |
| 07 | P0 | Hold-to-confirm accessibility setting | Offer hold/tap alternative, no mandatory rapid button mashing, focus safe. |
| 08 | P0 | Captions and motion/audio comfort | Reduced motion stops harmful shake/flash, subtitles for event cues; preserve radio. |
| 09 | P0 | Physical items persist across interior/region/reload | Distinct object IDs, no mesh-triggered deletion, no full-bag loss. |
| 10 | P0 | Slot/weight/bulk inventory policies | Oversize item can be carried by hand, dropped once, loaded only to eligible space. |
| 11 | P0 | Vehicle-specific cargo, temporary car grant | Two same-model cars have separate cargo and no duplicate key. |
| 12 | P0 | Single bank, wallet and merchant transaction ledger | ATM R250 → deposit 100 → withdraw 40 produces R190 cash/R60 bank; no dupes. |
| 13 | P0 | Cash Confusers actual visible mapped site | Sell allowed game goods at real in-game counter; item removed and settled once. |
| 14 | P0 | Phone and map integration without HUD overlap | Touch/keyboard/controller work at 390×844, 844×390 and desktop; balance never occluded. |
| 15 | P1 | Contacts with distinct personalities | Named NPC recognises the same player after save/reload and purposefully responds. |
| 16 | P1 | Introduction cards and consent-based gestures | Player may accept/decline handshakes, sit, greet, team invite. |
| 17 | P1 | Emote palette with contextual animations | Per-device selection, cancel on movement, no collision/clipping. |
| 18 | P1 | Actor conversation choice | Opportunity follows conversation and can be declined or resumed. |
| 19 | P1 | In-world accessible interaction labels | Prompt reflects actual target, role and available verbs. |
| 20 | P1 | Social home guest permissions | Invite/leave/revoke; no access to inventory unless explicitly granted. |
| 21 | P2 | Character journal | Remember recent people, places, completed activities and optional next steps. |
| 22 | P2 | In-game neighbourhood feed | Fictional business posts, event calendar, trade listings; filters, mute/report, no real sharing. |
| 23 | P2 | Club/community group | Create a fictional club, roster rank/private/public events and role permissions. |
| 24 | P2 | Room/hub event board | Visible activities and attendance with ongoing local-world simulation. |
| 25 | P1 | Durable employer identity with shifts and grade | Accept/decline role; clock in/out; role vehicle released exactly once. |
| 26 | P1 | Goals app with vocation paths | Starter goals map to real places and unlock next job based on tracked outcome. |
| 27 | P1 | Job board local to district and time | Stocked/available roles appear at genuine usable venue. |
| 28 | P1 | Taxi rank driver, bookings and fares | Named passenger, pickup, actual ride, safe exit and receipt once. |
| 29 | P1 | Minibus cooperative driver and dispatcher roles | Driver and dispatcher share booking list, passenger identities and one settlement. |
| 30 | P1 | Parcel courier / own bicycle / own van | Pick visible parcel, carry/load/retrieve, hand over to actual recipient. |
| 31 | P1 | Food counter and tables | Order → stock → food → receipt, customers get actual item. |
| 32 | P1 | Community market merchant | Buy legal stock, transport it, display on shelves and sell to named NPC. |
| 33 | P2 | Bus and long-haul route operator | Identified passenger groups get on/off at correctly mapped stops. |
| 34 | P2 | General freight business | Depot, durable manifest and physically valid delivery, no payout from proximity alone. |
| 35 | P2 | Auto service and maintenance | Game vehicle-specific condition affects handling; service transaction updates same vehicle ID. |
| 36 | P2 | Street care and public-service events | Collect litter, clean park, support ordinary community venue; visible results persist. |
| 37 | P2 | Farm produce and harvest season | Stylised gardening minigame, food collection and legal local market sale. |
| 38 | P2 | Fishing, surfing and coastal recreation services | Abstract game catches/scores, hire and return gear once; no actual hazardous instruction. |
| 39 | P2 | Craft studio and small retail | Original textiles, clay and craft models, readable product request and handoff. |
| 40 | P2 | Sports instructor, coach and club | Book actual session, meaningful training progression, optional spectator and team participant. |
| 41 | P2 | Media career: public photography and fictional events | In-game camera capture points, consent and event score without external uploads. |
| 42 | P2 | Venue worker: host, bartender, stock aide | Distinct stations and NPC coverage; ordinary revenue and optional sober route. |
| 43 | P2 | Property maintenance/custodian | Repair visual game props and answer tenant request; scoped skill. |
| 44 | P1 | Home search with actual listings | Inspect before purchase, eligible title transfer atomic; car and storage persist. |
| 45 | P1 | Vehicle dealership and test drive | One sale/title grant and actual delivery into correct bay. |
| 46 | P1 | Garage with durable slot reservations | Move car between owned garages and app reflects exact current bay once. |
| 47 | P2 | Vehicle sharing / loan permission | Friend requests borrow, receives temporary access; owner can revoke, no silent transfer. |
| 48 | P2 | Used-goods listings | Show actual item condition; two-step acceptance and atomic goods/cash exchange. |
| 49 | P2 | In-game lease and rent | Explicit terms/renewal; bounded offline time, no irreversible loss while away. |
| 50 | P2 | Small taxi business | Buy eligible taxi business, schedule employees, care/mileage and transparent operating statement. |
| 51 | P2 | Nightclub/social venue ownership | Opening hours, seating, original event artwork, ordinary inventory and staff shifts. |
| 52 | P2 | Corner shop and regional supply | Restock authentic original goods; demand and inventory influence earnings. |
| 53 | P2 | Restaurant business | Trade-off quality, service times and stock waste; payroll and staff permission. |
| 54 | P2 | Decoration and personal keepsakes | Preview actual object placement + valid walkable surfaces, saved unique item references. |
| 55 | P2 | Business partner permissions | Read-only, manager, employee, owner; no funds transfer without permitted role. |
| 56 | P2 | Career income and business operating costs | Predictable forecasts, explicit receipt, no pay-to-win or predatory finance. |
| 57 | P1 | Fictional street action director | Scripted threats in bounded authored encounters, not street/identity stereotypes. |
| 58 | P1 | Distinct police, rival, civilian personalities | No omniscient perception, consistent animation, fair escalating response and consequence. |
| 59 | P1 | Consensual story squad | Invite up to four, role slots, NPC substitute, shared objectives and exit/resume. |
| 60 | P2 | Dispatch and emergency care role | Assist a named NPC/player using abstract game prompts, route safely to a playable destination. |
| 61 | P2 | Precinct roleplay and case closure | Distinct custody stage, clear in-game time/appeal/skip option, no indefinite imprisonment. |
| 62 | P2 | Fictional public safety/community liaison | Help with game events, lost items and impaired actors; bounded non-tactical interactions. |
| 63 | P2 | Civic office service | Replace fictional documents, claim licences, report missing items and resolve enquiries. |
| 64 | P2 | Legal mediation / fictional court stories | Short choice-based consequences, no real legal advice, fair opt-out. |
| 65 | P2 | Story-only fictional crew rivalries | Stable rival identities, consequences and authored scene objectives; no real methods. |
| 66 | P0 | Online two-client private walking preview | Server-scoped lobby identity, interpolation, no shared wallet or combat claim. |
| 67 | P1 | Ready state and reconnect lobby flow | One membership, timeout reconciliation, explicit departure, no state duplication. |
| 68 | P1 | Online role and interaction authority | Server verifies session membership, state, requested entity, permission, bounds and replay key. |
| 69 | P1 | Private/co-op and opt-in competition only | No unsolicited PvP or targeting, report/block/mute controls. |
| 70 | P2 | Scoped entity interest | Tile/cell subscription plus bounded update budget, no global actor spam. |
| 71 | P2 | Host-independent mission run | Owner disconnect does not delete others' rewards; safe checkpoint and idempotency. |
| 72 | P2 | Moderation / appeals and auditing | Report reason, restricted role access, minimal evidence, sanctions/appeals and no real-person disclosure. |

## 3 · Implementation acceptance episodes: make the agent prove the whole loop
**A. Twelve-minute ordinary day (solo):** character arrives in Cape flat, visits physical Parcel Pop, takes visibly distinct package, loads vehicle A, drives and delivers, receives itemised settlement, deposits R100 at mapped EishBank, acquires food, returns and places an existing keepsake in the actual home. Vehicle B remains unchanged. Restart in a new session, repeat receipt and verify no duplicates. Log all durable writes.

**B. One ride, two players (private Online once gate passed):** account A invites B. Both see same fictional booking, one driver one dispatcher. Passenger has an ID and seat; owner assigns shift, passenger exits, one settlement allocated, reconnect at midpoint restored. Network clients can't directly mint an item or choose payment amount; no client collision/position message authorizes economic rewards.

**C. Two jobs collide (solo and co-op):** driver begins taxi shift then receives courier opportunity. Offer queue, explicit handoff, same taxi ID and reservations freed once. Cancel courier before pickup, after load, and after delivery; no lost goods or duplicate receipt. Test full inventory and unsupported car. Preserve original user's fast/rich controls.

**D. Two businesses:** friend helps owner run public venue, register has order ID and stock. Owner changes hours while friend is serving customer; existing order completes, new requests decline gracefully. Staff can't sell deed, transfer account balance or duplicate merchandise. Return later and observe actual shelf stock.

**E. A dramatic but bounded fictional story:** optional authored character-themed chapter begins in an ordinary venue, hero choice leads to controlled game action, participant has clear roles, dynamic actors are persistent, no real-world tactics. Screen effects and collision-safe animations finish, game checkpoint resolves exactly once and player returns to live context. Decline or cancel restores world input and unrelated activity.

**F. Public service recovery:** same known NPC goes down during authored fictional scene, context prompt offers aid; contact/transport movement uses valid route and real game destination. Zero funds still permits return to control; simultaneous recovery and custody requests resolve exactly one permitted outcome. No real medical procedure simulation.

**G. NPC neighbourhood relationships:** repeat ordinary interactions over three in-game days, one shopkeeper remembers purchases, an acquaintance invites user to event, helping/declining affects relationship but never permanently excludes critical progression. Save/reopen and cross district. No affiliation based on ethnicity or neighbourhood income.

**H. Control/accessibility chaos monkey:** open wheel via current opener then R1 twice, rapid stick flick and release, D-pad variant cycle, mouse click every rendered wedge; open phone and indoor talk, exit each, controller focus restored. Interrupt with route/vehicle change, KO and disconnect; cancel clears inputs/camera overlays. Test reduced motion, hold-versus-mash, captions and keyboard. Physical controller verification separate from simulated gamepad harness.

## 4 · Milestones: large but bounded leaps

1. **The usable city** — close urgent bank/resale/HUD and P0 guards, migrate durable items, vehicle IDs and contract receipts, regression suite. Deliver the first playable ordinary-day episode without menu conflicts.
2. **Your crew and career** — unified identity, relationships, local opportunities, taxi/courier/customer service roles with shifts and goal UI, party roles but no unsupported online claims. Add six highly polished new authored activities on same runner.
3. **Own an actual business** — buy one venue/property type + one taxi operator, real physical inventory, staff shifts, site IDs, meaningful day loop, parking and home placement. Integrate useful existing art instead of creating a parallel catalog. Distinct event calendar.
4. **Cinematic living world** — bounded fictional action, case/recovery, public services, story branches and social encounters with fair state rules. Add optional gameplay, not forced crime.
5. **Private multiplayer** — isolated online preview passes two-player walk, then presence/interest, then one shared job with authority, then 2–4 player missions and recoveries. Validate replay, disconnect and ownership before any economy-bearing public mode; allow read-only visitors only via deliberate role grants.
6. **More provinces, same proven verbs** — author destination data packs using shared schema, regional public places and ordinary activities; no hardcoded address patch.

## 5 · Controller and accessibility requirements
Preserve known shipped bindings and avoid stealing global buttons. Define context stack: launcher → live driving/on-foot → interaction actor → inventory/wheel → modal → recovery; highest focused context consumes an action, returns focus to last valid target. Keep R1 page toggle when the wheel is displayed and D-pad slot-variant behavior from current direction; use keyboard counterparts, do not change wheel opener without reviewing latest code branch. Support focus grid directional navigation, user rebinding with conflict warning and context labels, hold/tap alternatives, reduced camera shake and flashes, adjustable stick dead zone and sensitivity, separate driving and aiming sensitivity, caption size/contrast, vibration off. Never let a modal leave a driving trigger stuck on resume.

## 6 · Network authority and community safety
Online belongs to a separately scoped authenticated game-character store; never reuse local story data to authorize a purchase. One world/session identity per lobby; restrict server reads/writes to membership. Start with low-rate presence; interpolate rendered movement but do not treat those snapshots as collision or combat authority. Build scoped event subscriptions and per-entity revisions only as required; server emits snapshots/deltas as player enters interest area; stale or reordered messages don't resurrect a deleted object. Every consequential request carries a bounded payload, request ID and expected revision; server validates ownership, active role, allowed state and server-derived result, then atomic commit. Retry returns identical receipt; rate limit and audit invalid requests. RLS and authenticated UID checks remain necessary even with private lobby codes. Secrets remain server-side.

Social invites, voice and text should have explicit opt-in, push-to-talk where feasible and volume/mute per actor, privacy-safe names, text alternative, block/report, clear distinction of fictional character and real person. Avoid building open public lobbies before reporting/moderation and authoritative writes are proven. No pay-to-win shortcuts, griefing incentives, real-person or location-linked crime risk scores. Preserve user agency, accessibility and complete lawful progression.

**Absolute handoff rule:** docs and assets are proposals; only test results on exact source/head and physical hardware where applicable can justify implementation/deployment claims. Do not rewrite all systems at once or clone external code/media.
