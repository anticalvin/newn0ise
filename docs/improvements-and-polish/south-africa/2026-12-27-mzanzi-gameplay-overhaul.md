# MZANZI — The next-generation gameplay overhaul
**27 December 2026 · Implementation director's handoff · Design and acceptance, not shipped gameplay.**

Read this first after the urgent banking/resale/HUD brief. Snapshot: main `6cc0de9ec6edafbfec8a01fe89036070a7013085`, public runtime `0e2c2b446c` last separately verified at 18:44 SAST. Wave 50 is asset-only. At review time PR #567 (Systems leap) was still open; it reports richer squads/rivals, sights, traversal, handcuffs, outfits, lighting and interiors. Reconcile its actual head and merge status before modifying anything. Do not treat its description as proof of a deployed feature. This brief is additive to, not a replacement for, the [Living Campaign](2026-12-27-mzanzi-living-campaign.md), [After Midnight](2026-12-27-after-midnight-action-and-consumables.md), [A Country of Consequences](2026-12-27-true-crime-dramatic-missions.md), [Action First](2026-12-27-action-first-gameplay.md) and [online isolation gates](2026-12-26-mzanzi-shared-city.md).

## Direction

The next jumps should be unmistakable in a playtest: start as someone in a modest flat, pay for something in a real shop, earn actual cash from a meaningful activity, buy an asset you can see, meet a person who remembers you, discover a dramatic story, and go home to a life that has changed. Friends eventually share those stories, but authentic multiplayer requires an authoritative shared state, not just multiple local games showing avatars.

Three goals at once:

1. **Feel:** responsive input, smooth camera, physical animation, readable interactions and spectacular authored fictional action sequences. Preserve instant first-person interiors, existing lighting, radio, smooth movement and the already approved wheel behavior.
2. **Meaning:** every menu points to a tangible person, object, shop or place. Jobs, houses, vehicles, local businesses, acquaintances and reputation have memory. Progress is visible in the world; no forced repetitive grind.
3. **Scale:** a reusable district grammar that makes Cape Town, Johannesburg and Durban feel locally different without 50 bespoke gameplay implementations. The same entity, place, item, activity and transaction contracts work everywhere.

The benchmark references are GTA Online's official [Freemode](https://www.rockstargames.com/gta-online/guides/7772?ssl=1), [Properties](https://www.rockstargames.com/gta-online/guides/k329?section=457a), [Career Builder](https://support.rockstargames.com/articles/1UfYjMN0NnpJcoC5DLZkf4/gta-online-career-builder-overview), [career objectives](https://support.rockstargames.com/articles/33JAO6CVCT3CnrcnLYzANg/career-progress-in-grand-theft-auto-online-playstation-5-xbox-series-x-s), [control customization](https://www.rockstargames.com/newswire/article/51974aa3a724o2/rockstar-game-tips-tailoring-your-settings-and-controls-in?hl=en-US), and Cfx's official [OneSync](https://docs.fivem.net/docs/scripting-reference/onesync/), [state bags](https://docs.fivem.net/docs/scripting-manual/networking/state-bags/) and [secure server events](https://docs.fivem.net/docs/developers/server-security/). The companion catalogues distinguish verified external features from original proposals. Borrow abstractions, not script, art, UI, music, famous characters, exact missions or criminal methods. Crime is fictional authored entertainment; ordinary South African life is a major part of the experience. No real operational crime methods, weapon modification, real security bypass or actual illicit production/distribution guidance.

## 0. The agent's daily checklist (do not skip)

- Start by fetching latest main and open owned/other PRs; note exact source tree and deployed marker. Read the root README and latest prioritized notes. Do not overwrite or merge another agent's work. Determine what is already implemented, partly landed, source-only, or genuinely missing.
- Record a 5–10 minute fixed test route, with a supported desktop baseline and mobile target. Capture p50/p95/p99 frame timings, main-thread stalls, tile transitions, memory/asset load, input responsiveness and state invariants before changes. Use the same seed/route/viewport after changes. No claim of physical controller or phone testing unless actually performed.
- Resolve the creator's P1 blockers first: actual mapped **EishBank**, **Cash Confusers** discoverability, and indoor balance obstruction (see [urgent brief](2026-12-27-urgent-banking-resale-hud.md)). Confirm all three in *play*, not just asset files or unit tests. Then enforce old bug gates in Living Campaign.
- Pick one release jump from Section 2. Split it internally into independent reversible patches, preserve all working behavior, use one authoritative contract rather than a new mini-system for each activity. Parallelize source investigation, art/selectors, isolated tests and distinct independent UI/runtime changes; integrate serially to avoid collisions.
- End each checkpoint with one real end-to-end route, targeted tests, actual captures, known untested items and a clear rollback point. Run repo's applicable CI; never bypass failed checks; merge only owned tested work. Verify public deployment marker separately. No giant speculative patch that breaks the smooth current game.

## 1. System inventory and architecture contract

Use present modules as seams, not as a mandate for rewriting them. File names are under `projects/templates/open-world/` unless otherwise stated.

| Shared contract | Existing seams | Must be true after overhaul |
|---|---|---|
| Character, save and household | identity.js, life.js, lives.js, household.js, habits.js, belongings.js, homes.js | Stable actor and household IDs; same model/outfit/health/relationships when streamed away/revisited. Immutable transaction IDs and separate Story/Roam/Online stores. |
| Places & services | places.js, buildings.js, stalls.js, indoors.js, insides.js, homeplan.js, map.js, navigation.js | A service exists before a tile loads; visible entrance and map marker refer to the same registered place. National availability by purpose, not randomly unreachable. Public branches show their current hours. |
| Items & physical props | goods.js, haul.js, belongings.js, garage.js, daily.js, roomthings.js, resale.js | One item instance in one location; held representation and prompt match item state; transfer, drop, storage, home display and resale are atomic. Car cargo uses actual vehicle ID including provisional possession. |
| Economics | streetplay.js, life.js, deeds.js, daily-rules.js, contracts.js, resale.js | One finite fictional ledger. Wallet/account split, income and expense receipt, exact once on completion, no duplicate rewards, no negative balance unless explicitly modeled. Money buys useful visible changes; legal starter route complete. |
| Activities & missions | quests.js, contracts.js, dispatch.js, contacts.js, errands.js, calls.js, scenes.js, happens.js | Offer → accept → reserved entities → in-progress physical objective → outcome → cleanup; resume, retry and cancellation predictable. No parallel payout/save path. Actual object/actor identity verifies delivery/arrival. |
| NPCs and fictional action | action.js, aim.js, chase.js, brawl.js, police.js, patrolcar.js, law.js, custody.js, rescue.js, ko.js, guards.js, dens.js, incidents.js, rig.js | Collision-respecting, legible game encounters; visible states, natural arrivals, no omniscient NPC knowledge or pop-in. One incapacitation/custody/recovery outcome, not oscillation. Cinematic pacing comes from animation and story, not real combat tactics. |
| Transportation | rides.js, boarding.js, seats.js, garage.js, parking.js, crossings.js, roads.js, climb.js, parkour.js | Vehicle ownership, individual seats, actual passenger travel, fair acceleration and controls, terrain-grounded wheels and collision, authored climb transitions. |
| Input, UI & modes | shell.js, hud.js, phone UI, geoPad, Core input and runtime; see controls companion | One contextual input router: on-foot / vehicle / wheel / phone / modal / dialogue / recovery / creator context, deterministic edge consumption, truthful glyphs, keyboard/controller parity and no phantom triggers. |
| Online | ui/mzanzi-online.js, ui/mzanzi-presence.js, Supabase migrations, save adapter | Invite-only isolated session first; no local Story/Roam mutations. Server owns economy, item and mission results. Client interpolation of movement only until security and authority proven. |
| Streaming, visual and performance | lod.js, ground.js, rooms, scene build, renderer, asset catalog | Distinct near/far representations of same entity, budget by streaming priority, no abrupt actor replacement, no repeated invisible geometry. Existing materials and shadows grounded consistently. |

**Data shape recommendation (design, not required names):** stable references between Character, Place, Actor, Vehicle, Item, ActivityInstance, BusinessOwnership, Relationship and LedgerEntry. Events should contain unique event ID, actor ID, relevant entity/instance IDs, version, context ID and game time; clients do not arbitrarily award themselves funds. Consumers observe committed events rather than mutating independent copies of state. Each migration has defaults, backwards-compatible legacy load, explicit transaction guard and replay test. Avoid one global catch-all big state object or unbounded log; snapshot and compact old local events thoughtfully.

## 2. Four large player-visible releases with exact exit gates

Each release is intentionally a **big improvement to an entire experience**, internally delivered as small reversible changes. If a gate fails, keep that release's last safe build and roll back the problematic slice, never hide it with additional content.

### Jump A — "You can actually live here"

**Before:** many attractive shops, inventories and places are disconnected or difficult to find. **After:** a complete playable payday loop.

- A mapped EishBank ATM with wall-mounted and forecourt variants; wallet and bank under one readable unclipped HUD; explicit deposit/withdraw, preserve saves.
- Real Cash Confusers branches across all three starts, findable on map before streaming; an existing physical item from bag or eligible assigned vehicle actually arrives at the counter. Quoted transaction and receipt shown once, item ownership transferred; home storage an alternative.
- Working vendor food/clothes/ordinary goods at active roadside stalls, food usable in current safehouse, store opening hours, browse stock and valid exits. Distinct shop visuals from model library, not flat texture-only purchases.
- Temporary vehicle ownership and cargo framework: picked up legitimate item can be loaded into eligible nearby car, then driven to apartment/resale. Bag capacity visible and tuned for pacing; drop and recover; no phantom inventory.
- Shift/taxi/courier job board: real route or passenger, tangible result, visible payment, bank, property prospect. Starter jobs do not require owning a vehicle. Bicycle can be a useful first transport, with controller/keyboard parity.
- 10-minute proof (Cape start, then Jozi and Durban seeded): earn a small wage → buy food → eat indoors → deposit part of wage → load home/trade-in possession into car → visit named branch → choose sell or keep → return home → save/reload. Verify exact ledger and all item/vehicle IDs, plus HUD at 390×844, 844×390, 1280×720, desktop. No fabricated completion for unavailable locations.
- **Cape pilot with a visible next-day payoff:** after urgent foundations, collect or purchase one unique reclaimed display piece through a fictional Cash Confusers branch, stow it in the exact assigned car, save/reopen, deliver to an original late-opening social venue using the Wave 50 art, receive one receipt and see that exact piece on display next day. A distinct short taxi shift brings a recurring passenger to the event. Solo first, private friend later. Empty substitute vehicle does not complete; cancel retains valid ownership/location without payout. This is one authored original story chain, not a duplicate mission system. Context references: [Cape Town public taxi information](https://www.capetown.gov.za/family-and-home/transport-and-vehicles/public-transport-services/taxis/) and [First Thursdays public culture programme](https://www.first-thursdays.co.za/about).

### Jump B — "The city remembers and the action feels directed"

**Before:** some NPC encounters appear suddenly, walls/floors and outcomes can glitch; camera and button context can be unclear. **After:** a tense, intelligible, cinematic fictional encounter with persistent characters and meaningful resolution.

- Shared deterministic action director: each fictional encounter has an authored stage, participants, space bounds, short story beats, legible objective, escalation and resolution. Use actual animation/direction and audio design (original authorized sounds, no copyrighted tracks), not generic endless random spawning. Different encounter types include social rival, fictional street conflict, sports competition, chase set-piece and recovery.
- Actors have persistent identity, readable emotional/health/activity state, varied animations and visible movement driven by actual displacement. No disappearing after contact, no duplicated crowds. Collision and navigation agree with visual building, floors, cars and doors. Fast movements and ragdolls stay on correct level; doors/windows are real valid openings.
- In-game pursuit uses observable perception and fair chase/search cues, not through-wall knowledge. Regional game alert escalates understandably (one/two stars low pressure, high alerts rare; fictional scenario-specific director rather than automatically punishing every interaction). Keep gameplay information readable and do not model real evasion or alarm bypass procedures.
- Distinct end states: caught/struggle option with accessible tap/hold substitute; surrender/arrest and valid precinct destination; ordinary KO versus critical injury; hospital transport routed within geometry; one recovery/payment/time result. Preserve praised pickup scene and jail-bar door/time skip. No station prompt after player incapacitated.
- Visible first-person held state, item interaction in interiors, physical animation feedback, clear accessible ammo/inventory display and controller wheel cycling as virtual game UX. No real weapon operation or training detail. Cinematic action variation should be chosen from authored safe game motion clips once per event, never randomized every frame.
- Three-city proof: begin a sanctioned scripted story encounter among named fictional actors, notice reaction and objective, traverse valid window/ledge/door or street route, resolve with a distinct outcome, return later and see consistent occupants/reputation. Repeat at two unrelated seeds; no movement through walls/floors, no duplicate actions, no controls stuck. Run separate collision/terrain regression streets from earlier briefs. Test normal gameplay while armed, carrying, in vehicle, paused, in dialogue and recovery.

### Jump C — "Build your own life and businesses"

**Before:** isolated paydays and purchasables. **After:** you can choose career identity, own a tangible business, manage a place, and use ordinary leisure/social activities as equally viable progress.

- Extend same ledger/job schema for taxi operator, nightclub/event owner, ordinary courier business, mechanic/service shop, store, café, seller, trainer/athlete, property and guesthouse. Ownership unlocks an actual premises, not a menu-only passive money printer; staff/job/stock/time choices share an economy. Contributors have explicit roles.
- Club owner: public foyer and social lounge from Wave50, legal stock/attendance, guest relations, décor, event/closing shifts; allow sober participation and accessible fictional consumable screen settings from After Midnight. Don't force booze or drug use; adult-content choices game fiction only.
- Taxi operator: RideWell art + existing rank/boarding, duty shifts, assigned fleet, legal customer service, vehicle cleanliness/condition, passenger manifests with fictional IDs. Driver works personally or dispatches staff, both supported.
- Legitimate courier: physical parcel IDs, pickup and delivery, actual vehicle volume and capacity, recipient arrival, receipt once, different shapes/sizes so storage visible.
- Housing: affordably browse and visit an actual listing; inspection reveals layout, yard/garage, price and occupancy; purchase exactly once; physically decorate home and place possessions; keep ownership across travel and return. A rich/poor household's tidy or messy condition is independent of income. Distinct houses without unfair stereotypes.
- Career progress journal: visible goals and actual unlocks per chosen path; milestone badges, optional challenges, personal collections, social style/wardrobe, tangible trophies. Return to garage/club/home to see completed jobs and relationships. No daily FOMO, forced online subscription or paid shortcut.
- 45-minute proof: start with modest means; choose one ordinary starter career, finish a shift, meet a named customer, buy property/business equipment or reserve a future larger goal, see vendor/customer memory, decorate one real room and reload. Complete a different route without mandatory crime; optional authored story chapter remains separate.

### Jump D — "Play with friends, make stories together"

**Before:** private invite/lobby foundation and isolated position transport; no verified shared-world play. **After:** first trustworthy small private co-op slice, followed by expandable social roleplay.

- Isolate Online from local modes before constructing world/life modules. Start with a separate disposable online test store, private up-to-four lobby, verified membership/permissions; join/leave/reconnect and expiry, graceful host departure. Never copy Story or Roam inventory/funds into online or back.
- Authoritative shared contract: stable actor/object/vehicle/activity identities, server validation/atomic transactions/idempotency, occupancy exclusivity. Co-presence interpolates cosmetic position only until authoritative mutation is tested. Area-of-interest culling and bounded state updates; no client trust for payout/ownership. Use best lessons from Cfx, not its code.
- One 2-player **lawful** activity: visible parcel (or seated passenger) appears to both, assigned driver/helper roles, synchronized physical result, both see same settled outcome and appropriate contribution. Test lag, disconnect, retry, double accept, duplicate requests, reconnect, session end. No conflicting seat occupancy, missing cargo or currency duplication.
- Co-op invite and job board, friends-only by default, quick join, social safe zones, non-hostile passive mode, block/mute/report with accessible UI, privacy-preserving profile and no voice recording by default. Voice optional and consent-based; text/emotes also supported. Public shared-city access and PvP only after moderation and state authority.
- Original mission authoring: constrained templates, world entity selection, roles, route/scene bounds, checkpoint/outcome, private playtest mode, preview and versioned publication. Reuse Core's existing authoring and save/export, not a competing editor. No arbitrary executable untrusted scripts; moderation, quotas and rollback.
- Final proof two separately authenticated clients, two solo saves unchanged, exact identical shared item and ledger results, lag/reconnect with no double fulfillment, honest offline/failed-session message. One online mode truly playable before calling MZANZI Online launched.

## 3. Priority feature expansion beyond the existing 48+24 mission papers

Implement these as reuse recipes for the shared contracts rather than individual proprietary content clones. Every opportunity has named NPC/site, entry point, honest interaction, optional role/variation, tangible result, and state visible afterward. Existing mission lists give the authored stories; this is a broad feature index to direct reusable systems.

| Family | Original MZANZI features to add or extend (high-level fictional game content) | Release |
|---|---|---|
| Career launch | first-hour orientation; choice of job; guided first wage; mentor contact; relevant first vehicle/apartment; tiered mastery and career journal | A/C |
| World tasks | context offers; phone quick-join; in-world contact; short request; local event; recurring scheduled shift; multi-chapter board; resume paused task | A/B |
| Property life | rent/buy; visit/inspect; ownership; entrance; parking bay; wardrobe; furnishing; visitor permissions; moving between cities; home trophy display; property offers by real affordability | C |
| Money and commerce | separate cash/bank; ATM; named branch; invoice; stock and opening hours; safehouse consumption; repair; receipt; market listing; clear refund/cancel; visible savings target | A/C |
| Goods | actual item instance; hand/bag/car/store/home; unique variations; condition; capacity preview; drop/pickup; pickup reservation; trade-in/keep; gift/return; physical furniture placement | A/C |
| Mobility | bicycle; ordinary cars; public taxi/rank and paid fare; driver's own car; booked ride; fleet care; parking, bays and garages; public transport trips; coastal/long-country travel; route display | A/C |
| Vehicle enthusiasm | customization preview, colour/livery, workshop repair, garage showroom, car meet, scenic road trip, closed-course race, personal photo, track score, club collections | C |
| Civilian careers | taxi driver, legal delivery, barista, restaurant worker, mechanic, shopkeeper, event staff, trainer, craft seller, photographer, ordinary site service, guesthouse host, public service story | A/C |
| Business management | premises, staff roles, shift scheduling, stock deliveries, condition, service standards, event planning, daily ledger, upgrades, open/closed sign, customers, social history | C |
| Social life | talk, greeting, friendship, personal rival, repeat NPCs, group gatherings, guest permissions, emotes, club social night, hosted events, photo album, local community goals | B/C/D |
| Fictional action | authored rivalry stories, fictional encounter scenes, cinematic pursuit, dramatic negotiation, scripted game-objective recovery, scored match, stage-based finale, updated story consequences | B |
| Consequences | distinct knockdown/critical injury; assisted recovery; lawful alternative outcomes; station/hospital; schedule changes; NPC memory; reputation dimensions; rumors about fictional events; fair regional game alerts | B |
| Sports and hobbies | boxing match/training, basketball/football, outdoor gym, skate/BMX, running, cycling, beach games, photography, art wall, karaoke-free social stage, collecting, tabletop game | C |
| Discovery | landmarks, public parks, craft workshops, distinctive city architecture, hill views, markets, scenic road routes, cultural collections, local postcards, original public signs | C |
| Character customization | two default story characters/custom persona, starting city, wardrobe and face identity, presets, saved outfits, optional home style, readable stance and carried props | B/C |
| Adult-nightlife fiction | optional drinks, authored screen hue/reduced-motion option, visible game health cost for smoke, safe blackout recovery event without loss of progress, sober alternative and sensible time accounting | C |
| Events | city festival, sports bracket, fictional crew chapter, service shift, car meet, market day, art exhibition, neighborhood renovation, score and replay | C/D |
| Cooperative experiences | private invite, party leader, roles, job board, ready check, shared objective, shared noncombat commerce, cooperative story encounter, finish together, reconnect, opt-out | D |
| Roleplay tools | emote wheel, role/career tag, consent settings, private crews, player place visits, optional role channels, friends-only locality, communication preferences, reporting, spectator if safe | D |
| Creator | choose validated template, select map place and bounded region, define actor/object roles, preview, test, undo, publish version, archive; no arbitrary scripts | D |

## 3a. Five freshly reproduced source-level failures (jump gates)

- On both main and reviewed #567, adapter-level Square/X and trigger held across opening Pause then released while blocked remain latched in old action flags. Downstream guards may prevent in-world effects; confirm the complete browser flow. Release previous owner holds on every transition and require neutral before the new owner accepts input.
- #567 spatial focus can select an input/slider, but confirm indexes only buttons, activating an unrelated first button in the mock. Confirmation must target the exact focused eligible element, with no default fallback.
- #567 neutral-stick digital wheel navigation with real Wheel methods jumps back to Weapons on first D-pad Right; main reaches Torch and equips it after three Right presses. Preserve R1 page toggle, digital reachability and separate variant control, then prove actual equip result.
- Life.event stores one scalar; two synthetic same-frame updates reach mood but only the last reaches the quest consumer. Use an ordered event journal with per-consumer acknowledgement, stable IDs and explicit migration compatibility.
- Ambient Happens/Incidents eligibility can both admit activity despite the other active and a foreground courier. The source-only probe confirms competing gates, not a recorded actual spawn. Enforce declared compatible resource claims and priority; release them on results or cancellation.

See the two source supplements for exact methods, synthetic fixture conditions and acceptance criteria. These are stronger than a gameplay impression, but still not evidence of the downstream effect on live hardware. Fix at shared boundaries and retain useful #567 navigation/director improvements.

## 4. Quality and feel: AAA is a measurable target

- **Input:** button prompts match effective context and mapped device. One action consumes one edge; wheel release picks exactly intended slot; left/right weapon cycling is selection-only. Full controller-only flow and equivalent keyboard/mouse; no mouse needed to enter a building, eat, buy, storage, pause, exit recovery. Input settings: invert, sensitivity, deadzone, toggle/hold alternatives, button remap, UI focus, color/glyph and repeat. Preserve current good defaults; use controls supplement's actual source audit.
- **Camera:** maintain first-person continuity on interiors, select third person without angle jumps, sensitivity independent of frame rate, clean camera transitions and body/held item alignment. Motion accessibility controls apply to camera shake, flashes, motion blur and fictional substance effects.
- **Animation:** transitions match actual movement across stairs/terrain, no foot skating; NPC carrying/walking/umbrella/seat and props share stable anchors. Cohesive authored cinematic camera/pose sequences; timing based on state events, no frame-dependent jitter. Separate cosmetic variants from game state.
- **HUD:** low clutter while walking; context action near target, phone/map and radial don't overlap money; respond instantly to correct actions; short error reasons when full/unavailable, active input glyph and focus. Long menus scroll within measured safe regions.
- **World:** material/normal/roughness consistency, shadow grounding, coherent day/night, detailed local assets clustered purposefully, no empty plots unless intentional, no wall duplication, correct road/terrain support and entrance clearance. Use Wave50 and preceding asset guides with measured inclusion/LOD budgets, not wholesale import.
- **Performance:** compare same drive and interior route at fixed settings. Do not allow more than suggested +5% p95 frame time or +10% peak memory on baseline absent explicit measured tradeoff; flag repeated long stalls over 50ms and report worst tile hitch. Aim for stable 60fps desktop, 30fps lower tier, not a claim these are currently achieved. Warm/cold route tests; budget particles/lights/actors/draw calls; reuse native sources and LOD.
- **Sound:** preserve working real radio on foot, car and indoors; synthesized default track remains disabled, no competing background fallback; original game ambience/selective effects only. Music in a club is optional authorized user content, not copied tracks.
- **Continuity:** switch region, leave/re-enter house, resume save and recover with no ID replacement, loss of items, double payout, state rewind or mode contamination. Test malformed old saves and canceled/duplicated events.

## 5. Test matrix a reviewer can actually follow

| Scenario | Evidence required |
|---|---|
| 3 city starts, one concrete ten-minute life loop per city | screen capture, actual ledger before/after, location ID and reachability, item/vehicle/actor IDs preserve |
| Request/offer/cancel/finish/replay | state trace proving no duplicate payout, no invisible abandoned reservation, no unrelated item lost |
| Interior and world action | exact floor/portal collision checks, same actor across LOD, no phasing/pop-in, recovery outcomes exclusive |
| Controller and keyboard | recorded full sequence of prompts, D-pad/legibility, focus, context switches, disconnect, held-button release/repress, pause, two control schemes |
| Mobile/desktop | safe-area screenshots + bounding boxes, scroll, focused input, frame time at documented device/emulation only |
| Street tests | specific reported locations and seeded unrelated equivalents; road footprints not centerline only; no wall teleport, transparent facade, inaccessible door or floating car |
| Persistence | old save load/migrate, save/reopen/travel, stored items, exact balance; test repeated reload |
| Online | two authenticated clients, isolated storage, lag/drop/rejoin, authoritative result, duplicate/cross-session denial, no local save modifications |
| Art | actual scene inclusion and performance, physical placement/material/LOD, collision/interaction verified separately from static GLBs |

## 6. Implementation handoff packet

- Read the companions for the detailed [Rockstar Online feature inventory](gameplay-overhaul-2026-12-27/rockstar-feature-matrix.md), [72-system RP catalogue](gameplay-overhaul-2026-12-27/2026-12-27-roleplay-systems-catalogue.md), [controller-first mapping and exact-source input probes](gameplay-overhaul-2026-12-27/2026-12-27-mzanzi-input-and-feel-overhaul.md), and [system spine, technical lanes and event probe](gameplay-overhaul-2026-12-27/2026-12-27-system-integration-audit.md). Each is meant to be taken directly by the coding agent. The catalogues have overlapping ideas, not 122 independent mandatory features. The master jump order governs; companion implementation trains are sub-lanes.
- Pick one jump at a time but work on independent lanes in parallel. Don't leave a giant plan indefinitely: ship Jump A as a concrete visible route with an actual bank/resale/shop transaction; the player should be able to feel the difference immediately. Follow with Jump B, then C and D.
- Use known repository tests and add focused regression fixtures in the existing test suite at implementation time. Docs-only changes do not change the runtime marker or prove a fix. Merge and deployment distinct.
- The desired result is not a GTA imitation; it's the feeling of a complete life in a dense, locally grounded South African world where action, jobs, social life and progress connect.
