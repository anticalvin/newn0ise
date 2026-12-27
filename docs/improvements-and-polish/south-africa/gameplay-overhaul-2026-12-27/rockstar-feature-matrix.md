# Rockstar Online patterns → MZANZI: feature inventory and release contracts

**Publisher research, 27 December 2026.** This is a selective but expansive list of documented feature families, not a claim to exhaust every item or patch in thirteen years of GTA Online. The right column is original design for MZANZI, not a Rockstar feature claim or a request to copy assets. No operational crime detail, actual criminals/sites, weapon engineering, protected media or copied mission scripts. Existing [Living Campaign](../2026-12-27-mzanzi-living-campaign.md) and [After Midnight](../2026-12-27-after-midnight-action-and-consumables.md) already specify mission IDs, economy and effect contracts; this expands the product systems rather than duplicating those missions. Resolve current main + open #567 before edits.

## Source key (primary publisher sources)

- G1 [Freemode Basics](https://www.rockstargames.com/gta-online/guides/7772?ssl=1) — interaction and phone, passive protection, map activities, jobs, venues, collectibles. 
- G2 [Properties guide](https://www.rockstargames.com/gta-online/guides/k329?section=2k87) — properties, arcade, office, auto shop, agency, club, garage and upgrades.
- G3 [Vehicle guide](https://www.rockstargames.com/gta-online/guides/333k?ssl=1) — classes, vehicle customization, garages, car meet, racing.
- G4 [Career Builder](https://support.rockstargames.com/articles/1UfYjMN0NnpJcoC5DLZkf4/gta-online-career-builder-overview) — onboarding into a career with starter resources.
- G5 [Heists update](https://www.rockstargames.com/newswire/article/ak14o883847k5o/gta-online-heists-now-available?mobile-app=true&theme=dark) and [support patch](https://support.rockstargames.com/articles/6hBJdQCmQ3YR7nqHIq9AGS/gtav-title-update-1-21-ps3-xbox-360-1-07-ps4-xbox-one) — multistage multiplayer missions, team roles and rewards, adversity and daily objectives.
- G6 [After Hours](https://www.rockstargames.com/gta-online/businesses/after-hours) — nightclub ownership, entertainment, popularity, staffing, freemode contests.
- G7 [Tuners](https://www.rockstargames.com/gta-online/recreation/los-santos-tuners) and [1.54 notes](https://support.rockstargames.com/articles/7a5MsGMCeLTCp3ek6LEWrA/gtav-title-update-1-54-notes-ps4-xbox-one-pc) — social car meet, test track, modifications, reputation, races.
- G8 [The Contract](https://www.rockstargames.com/gta-online/businesses/the-contract) — agency, story, repeatable service contracts and property upgrades.
- G9 [Chop Shop 1.68](https://support.rockstargames.com/articles/52mq4lkIYroqlliAhdcSb4/gtav-title-update-1-68-notes-ps5-ps4-xbox-series-x-s-xbox-one-pc) — salvage site, tow work, drift score, wildlife, messaging controls.
- G10 [Bottom Dollar 1.69](https://support.rockstargames.com/articles/eUgRHVRSN2V9gimBT32YX/gtav-title-update-1-69-notes-ps5-ps4-xbox-series-x-s-xbox-one-pc) — bounty story, dispatch work, hired agents, career progress and taxi activity.
- G11 [Criminal Enterprises experience changes](https://www.rockstargames.com/newswire/article/3974k2848172a2/upcoming-improvements-to-the-gta-online-experience) — invite-only business, balancing payouts and cooldowns to broaden choices.
- G12 [Delivery and community challenge](https://www.rockstargames.com/newswire/article/3997o81a1o4k25/dish-out-pies-for-cash-in-new-pizza-deliveries-and-join-the-pizza-deli) — timed odd jobs, community achievement, collectibles, transform racing.
- G13 [Money Fronts](https://www.rockstargames.com/intl/newswire/article/51322o2k393kka/gta-online-money-fronts-now-available) — additional ownable businesses, lawful car-wash and medical courier activities, events. Adapt legitimate enterprise and separate fictional story themes only.
- G14 [A Safehouse in the Hills 1.72](https://support.rockstargames.com/articles/0ExWSr9Bvq5Putzsn5w54/gtav-title-update-1-72-notes-ps5-ps4-xbox-series-x-or-s-xbox-one-pc-enhanced) — customizable mansion, garage/social spaces, mission creator.
- G15 [Community missions](https://www.rockstargames.com/newswire/article/39a3412379o79o/play-thrilling-new-gta-online-experiences-built-by-the-community-with) — in-game authored objective toolkit, example missions, discoverable shared jobs.
- G16 [Online privacy](https://www.rockstargames.com/community-resources/online-comms-privacy) — audience controls, invite-only/friends and content provenance, shared photos.
- G17 [Starter Tips](https://www.rockstargames.com/newswire/article/o349k5525534k7/gta-online-starter-tips) — career, progression, interaction menu, daily/weekly events, passive mode and quick joins.

Priorities: **F** existing fix-first (not a new feature); **1** next compelling playable vertical slice; **2** only after slice passes; **3** late-stage scale if measured. Dependencies denote proposed shared systems, not APIs claimed to exist: **U** input/prompt arbitration; **I** durable identity + object/vehicle inventory; **E** unified economy/ledger; **M** shared mission instance/receipt; **P** typed property+venue map; **N** NPC schedules/relationship/navigation; **S** isolated account/save namespace; **A** action consequence state; **O** authoritative private-coop synchronization (not presence); **C** Core editor + sandbox publishing; **R** event calendar/local activity director.

## Matrix: feature or design pattern; original adaptation, ownership, tests

| Family / documented pattern | Priority / dependency | MZANZI design; player value and acceptance |
|---|---|---|
| G4 Career Builder | 1 S,E,P | First shift: choose commuter, athlete, artisan, trader, studio worker or fictional story protagonist. No free mountain of cash; equivalent starter opportunity, transport and home. Save/reopen and switch modes without contamination. |
| G17 Rank + currency | 1 E,M | Separate cash/bank/deeds from XP, credibility and local faction views. One completion receipt updates intended track once; reload preserves. No premium-pay progression. |
| G1 Interaction Menu | F U | Small contextual radial; quick health/food, vehicle, objective, social. Existing wheel R1 and D-pad behavior retained; simultaneous input never toggles two layers. |
| G1 Phone Job List and Quick Join | 1 M,O,U | Calls and invitations from familiar people. Accept only one foreground job; show destination with real map anchor and clear cancel/resume. |
| G1 Phone shopping and property | F E,P | Map and catalog in one registry: EishBank, Cash Confusers, food, appropriate shops. Discovery is not dependent on proximity streaming. |
| G1 Map contacts | 1 P,N,M | Person persists at actual workplace or alternative clear meeting point; map opens context, not automatic teleport. |
| G1 Free roam events | 2 R,N,M | Event director schedules small crowds, transport disruptions, dance/community fairs, sport and fictional action set pieces. Low entity/stream budgets. No simultaneous forced fights. |
| G1 Passive mode | 1 S,O,A | Invite room default no unsolicited player attacks; optional consensual versus playlist only. Cannot toggle mid-match to cheat. |
| G16 Closed friend/invite sessions | F S,O | 1–4 invite-only proof; movement and interaction server validation, no cross-save writes. Dropped member becomes AI helper or safe checkpoint. |
| G16 Privacy audience and photo sharing | 2 O | Friends-only/private invites, explicit share and revoke; report/block/mute. No arbitrary peer email/appearance leaks. |
| G5 Team mission stages | 1 M,I,A,O | Story acts contain briefing, journey, stage encounter and resolution; roles can interchange and NPC fill-in for solo. Resumable, no real tactics or reenactment. |
| G5 Team awards/difficulty | 2 M,E | First completion, all-team completion and difficulty variants reward meaningful achievement. Deterministic server receipt per run, no infinite reward. |
| G5 Competitive mode playlists | 3 O,C | Closed fictional arena / stylized sports trials with balanced rules and visible exit; not public griefing. |
| G17 Daily/weekly objectives and bonuses | 2 R,E | Optional calendar goals in varied careers, not login coercion. Configured cap, no random paid draw. |
| G2 Ownable properties | F E,P | Make existing housing purchase/upgrade/deed path reliable then extend to businesses. Inspect real site, choose affordable listing, save deed once. |
| G14 Custom luxury venue | 3 E,P,I | Long-term home improvements, rooftop views, hosting, furniture and trophy/display. Every visible object persisting; no instant teleport into sealed spaces. |
| G2 Business-specific interiors | 1 P,I,N | Customer doors open to coherent fitted shop; ownership unlocks workbench/office, roster, display changes. Art library not same as runtime. |
| G2 Garage ownership | F I,P | Vehicle ID follows exact bay; each garage distinct, no cosmetic signature matching. Stored cargo and condition preserved. |
| G2 Arcade/cabinet management | 2 E,P,C | Original small arcade and playable Core game-in-game events, local tickets/merch. No protected music or gambling. |
| G2 Social leisure venue | 2 P,N,A | Nightclubs, cafés, braai, pool halls, gyms, roof terraces. Social contact + original visual identity; intoxication simulation separate optional effect. |
| G6 Nightclub popularity | 2 E,N,R | Live attendance reflects venue condition, roster, event timing; lawful ticket or refreshments economy, capacity and staffing. No automatic income duplication. |
| G6 Venue tasks | 2 M,N | Welcome visitors, restock approved supplies, support guest after illness through safe route, deliver equipment; real pick/place and receipt. |
| G6 Hire staff | 2 E,N | Workers are persistent named actors with shift and wage record, independent roles. Staff cannot vanish or duplicate stock after region transition. |
| G6 spontaneous contests | 2 R,O,M | Festival supply delivery and team skills events, fair opt-in, no real criminal logistics. One participant/group reward. |
| G7 Social car meet | 1 P,I,R | Public car gatherings with original style: show/inspect, parking reservations, photos, easy opt-out; preserve stable vehicle instance. |
| G7 Test track | 1 P,U,A | Dedicated closed-course handling academy, drift scoring, time trials, no road traffic collision; consistent physical control and recovery. |
| G7 Vehicle mods and reputation | 2 E,I | Cosmetic/livery, wheels, suspension visual fit, vehicle class handling trade-offs. Read actual state before purchase, save exact changes per vehicle. |
| G7 Class-based racing | 2 M,I,O | Closed-course sprint, drift, kart, bike, hillclimb, networked checkpoint authority. Wrong class/missed checkpoint cannot win. |
| G9 Drift score | 2 M,U | Illustrative virtual scoring for handling, replayable courses, accessible telemetry and timer; deterministic replay/receipt. |
| G9 Tow and salvage | 1 M,I,E | Lawful roadside assistance and authorized recovery service requiring requested vehicle ID, physical trip, verified handover. No real evasion or stolen-vehicle process. |
| G3 Dealership purchases | 1 I,P,E | Physical showroom, test drive, inspect/compare, payment and unique delivery to assigned bay. No duplicate same-vehicle claim. |
| G3 Cosmetic personalization | 2 I,E | Original outfits, colorways, vehicle decor, badges and paint. Preserve 20 outfits/14-piece variants if #567 integrated; preview vs persisted state test. |
| G8 Agency-style service contracts | 2 M,N,A | Authored fictional investigator/legal courier, rescue, venue assistance, witness support, dramatic plot chapters. High stakes through acting and authored abstract states, not operational crime. |
| G8 Client story arcs | 1 M,N | 3–5 familiar original characters with rivalries and unlocks; each remembered by story flags. Optional solo or 2–4 later. |
| G10 Dispatch work | 2 M,N,A | Recovery and civic assistance modes, call-outs, health/safety, narrative choices not punishment farming. Normal custody/KO/recovery state never conflicts. |
| G10 Contract agent staffing | 2 E,N,M | Assign staff to legitimate business shifts with capped time-based settlements and visible history. Use actor IDs; anti-duplicate after clock skip. |
| G10 Career progress | 1 M,E | Phone progress card shows practical milestones (sixty-second route, five fare journeys, first show). Achievement not universal grind. |
| G12 Timed delivery | 1 M,I,E | Actual item pickup to valid recipient; optional time bonus not forced reckless driving. Wrong package/vehicle invalid. |
| G12 Public community goal | 2 R,O,M | Shared festival improvements based on server-receipted benign contributions. Contribution progress expands venue, no loot-box mechanics. |
| G12 Collectibles | 1 I,P | Original postcards, murals, craft, scenic points, photography. First discover once, catalogue; preserve across travel. |
| G9 Wildlife activities | 2 R,N,P | Photo journal/seasonal bird or flora recognition via safe scenic exploration, no wildlife harm. Camera timestamp and unique subject. |
| G13 Car care | 1 E,M,N,I | Actual cleaning/repair cosmetic state, owner task and customer handover. Maintain distinct vehicle state and paid job ownership. |
| G13 Community courier | 1 I,M,N | Sealed fictional parcels and medical supplies transported through actual pick/place, no sensitive contents or methods. Name safe destination. |
| G11 Private business work | 1 S,O,E,M | All ordinary business can be completed alone or with friends without PvP pressure. No public server requirement or reward penalty. |
| G11 Payout balance | 1 E,M | Pay by duration/complexity and earned skills, not most violent path. Compare four 20-minute legal loops vs authored story outcomes. No economy inflation. |
| G14 Mission creator | 3 C,M,O | Core authoring schema with placeable actors, checkpoints, pickups, dialogue, finish/cancel; constrained permission sandbox and validation. |
| G15 Shared creator jobs | 3 C,O | Draft→test→publish, original artwork, version pin, moderation, no untrusted executable scripts in shared sessions. |
| G15 Bookmarked playlist | 2 M,C,O | Favorite and replay known jobs from phone with exact version and progress; solo first. |
| G17 Convenience and rewards | F U,A,E | Menu access from pause consistently, no HUD overlapping money; food/quick item, visible change, no resource doubling. |
| G14 Venue access without luxury | 1 M,P | All starter jobs and major story content have physical non-owned access. Expensive properties supply voluntary improvements, not artificial story gates. |

## Implementation waves with meaningful jumps

1. **Everyday vertical slice (P0 gating):** EishBank deposit/withdraw + live mapped Cash Confusers + balance/HUD + item and car identity + actual one-mile lawful delivery job and taxi work. Real map, no magic rewards. Seven gates in Living Campaign before tuning any new loop.
2. **The city belongs to you:** one complete starter career to business ownership in one district, then replicate to three. Physical doors, shop goods, garage, staff, business account, dynamic legitimate earnings, daily schedule. Club evening and recovery follow After Midnight state contract rather than stacking a new status model. 
3. **Cinematic action/director:** authored outcomes, recurring fictional rival scenes, animation/shadows/audio, distinct knockdown vs medical and custody; no clipping, teleport, omniscient pursuit or hidden game state. A scripted confrontation terminates with clear agency including nonviolent choices. Story action is not a requirement for Roam careers.
4. **Social shared world:** verify two-player private isolated movement first. Then a shared vehicle/handover, shared job checkpoint, reconnect and idempotent settlement. Server validates roles and object ownership; do not advertise shared gameplay from presence alone. Co-op mission geography and new interaction menu support NPC fill-ins.
5. **Countrywide variety:** transport races/photos/community events and local businesses, modular authored site registry and local city identity, weather and area-driven activities. Deterministic interest management to preserve frame time; no 10x NPC counts before measured budget.
6. **Player-made stories:** one editor template for exact same job instance runtime. Core author can build, validate, play, export or privately share. Support original work and moderation; no external media included, no unvalidated third-party code.

Each release demo a full earned loop, record timings on same hardware/route, test reload + controller/KM + negative cases + no duplicate ledger. Screenshots/GLBs cannot be counted as gameplay tests; all proper fixes are global, not isolated address workarounds.
