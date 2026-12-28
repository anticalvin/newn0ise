# MZANZI R&D — a paid room is a lease, not a day's scratch record

28 Dec 2026. P2 commerce/continuity (potential meaningful paid-entitlement loss; no actual user loss claimed). Baseline main `e68158a126f804423216682f7f7e860f8e611e68` post #686; all 178 imported source blobs exact. No runtime change.

## Repro

`node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/hotel-lease-clock-probe.mjs . > /tmp/hotel-rd.json` with repo dependencies and Node 24. Actual native Hotels booking/reception/bed spots, Indoors.day/log, Daily.spend, Life.pay, Belongings.update (native Goods clock), real floorPlan/flatPlan/place, real room allocation and price. Synthetic 18×13m seven-floor fictional hotel, three different seeds, no player records. Display clock supplied by fixture; ledger save, UI and ride methods are instrumented callbacks (no real save or graphics, no actual building/lift traversal). Two independent runs byte-identical SHA256 `a69050e0c860821828662c0909c18afd1927b9535ee233a8ee44aeaa372621d3`.

| Scenario per seed | Start | Advance | Native actual |
|---|---|---|---|
| Early expiry (3/3) | Book at displayed 20:00, accumulated Goods clock 23.75h | 0.5h; evening 20:30, Goods clock 24.25h | Room/bed access/lift-to-room disappear; reception asks for another paid booking without refund. R860/R760/R860 first charge, second same charge if rebooked; no new independent service rendered. |
| Same-evening control (3/3) | 20:00, accumulated Goods clock 1h | 0.5h; 20:30, Goods clock 1.5h | Room and one bed interaction preserved, return ride available. Same booking cannot double-charge. |
| Next day late (3/3) | 23:30, accumulated Goods clock 1h | 12.5h; displayed 12:00 following day, clock 13.5h | Room remains even well after promised morning, bed/ride still present; duplicate booking correctly refused based on wrong lifetime. |
| Insufficient funds (3/3) | R1 available | Attempt booking | No room, no debit. |

The baseline debit and booking are genuine callbacks; native booked message explicitly promises “until the morning”. The exact 12 rows, action lists, credits and source manifest in observed JSON show why the clock mismatch is not layout or room-generation failure. No assertion about exact morning checkout hour (not defined in current offer). Five existing hotel tests selected for lawful registration/layout/pricing pass; other unrelated tests not invoked.

## Source

- `hotel.js: Hotels.act` lines 53–56 reserves a valid free unit, charges the native nightly rate, stores room under `i.log(I.id).room` and the unit allocation and persists via `life.save`; `Hotels.desk` and `Hotels.spots` read the same mutable log, not a priced stay record.
- `indoors.js: Indoors.day/log` lines 95–97 sets day to `me.nights + floor(goods.d.clock/24)`. On mismatch, replaces the entire per-building record, including the paid room, on query. The log is primarily rotating interior state, yet used to hold economic entitlements.
- `belongings.js: Belongings.update` line 51 accumulates forward time deltas from displayed time (for an ordinary dayRate) in Goods; `Goods.tick` updates elapsed hours and marketplace listings. Elapsed counter is not civil time of day. Thus day-reset can happen any clock time.
- `daily.js: Daily.sleep` lines 129–130 increments `nights` for any rest, including evening. Don't use this as a second unexamined lease-expiry source. That observation is source-only, not separate tested sleep case.
- Existing docs #682 repeat stops, #685 rail/circular, #680 resale, #678 bicycle, forecourt and other prior handoffs don't address paid room lifetime. Open #611/#612 touch appearance/manager, not these six source owners; preserve other agent work.

## Implement after reconciliation (local agent; not a patch)

Create a typed lease attached to durable hotel/unit identity and authoritative profile, start/civil-checkout and price/transaction receipt. Specify a clear fictional checkout time in booking menu and receipt before payment. Use a consistent monotonic in-game civil timeline/calendar (advance via normal ticks and sleep/fast-travel explicitly, not elapsed marketplace counter plus independent rest-count). Midnight/day reset of ordinary interior/visit state cannot delete entitlement or resell a reserved unit. Persist/commit debit and lease together, return clear failure/no debit and keep the previous valid save if persistence fails. Prevent double booking/rebook from stale menu, profile isolation, validate room's actual availability and accessible route, existing paid bed UI ownership. Keep legal checkout/extension behavior and explicit expiration/refund signal; avoid surprising loss while standing inside, provide exit with grace. Migration: existing valid paid room record should not silently disappear or grant indefinite free stay; reconcile deterministic known saved state conservatively and display any migration lease window. Do not change world-wide interior log rules as part of this repair; market accounting also remains independent. 

Acceptance: three proof-seed scenarios above after chosen checkout policy, actual no-expiry on 20:30 same evening, actual expired after checkout next day; ordinary clock tick across midnight, evening nap and actual overnight sleep; booking at R0 and near clock boundary; reload and repeat charge protection; open reception UI across checkout; two distinct venues and story/online profiles; end-to-end controller interaction to real lift→reserved floor→bed, route clearance, clear receipt and graceful exit. Keep valid old unit allocation and native floor/geometry regression. Every price charged only once; no user losses implied by fixture.

## Local everyday stays (ideas only)

1. **Cape hiking base — Table Mountain**. SANParks' public [accommodation page](https://www.sanparks.org/parks/table-mountain/accommodation) describes huts, communal kitchens and explicit arrival/departure windows. Use a fictional modest protected-environment lodge outside sensitive locations; lawful booking → kitchenette meal → breakfast/checkout → signed scenic trail. Reuse Hotels/reception, Goods food and existing hiking/nature assets; test correct overnight expiry plus uninterrupted walkable room/exit. No operational guidance about restricted access or real campsite copy.
2. **Clarens weekend**. [Golden Gate Highlands accommodation](https://www.sanparks.org/parks/golden-gate-highlands/accommodation) and [Explore Clarens](https://www.sanparks.org/parks/golden-gate-highlands/what-to-do/activities/explore-clarens) document regional lodging styles, sandstone and cultural visiting. Fictional sandstone guest cottages and a local weekend art/craft market; reserve a cottage with clear time, collect an original souvenir through existing lawful trade, photograph an interpretive landscape at an authored viewpoint. Test venue IDs, goods receipt, bed access and quiet checkout after morning. Avoid copying private premises or claiming real access/availability.
3. **Johannesburg creative guest route**. Joburg Tourism's [Joburg 360](https://visit.joburg/things-to-do/joburg-360/) describes walking and car tours across Newtown, Braamfontein and other heritage areas. Fictional guesthouse reception with a daytime city-guide itinerary, actual street/civic routes, signposted stop and return to paid room; photos instead of competition or criminal scene. Use existing guide/Places/contract/Hotels and stable receipt. Test legitimate return before checkout with no second debit, actual marked entrance independent of raw map point. Do not use existing real commercial guesthouse identities.

Confirmed public game cadence: Rockstar's [legitimate Odd Jobs](https://www.rockstargames.com/newswire/article/o39kk138351118/make-an-honest-living-in-three-new-gta-online-odd-jobs) and [Taxi Work](https://www.rockstargames.com/newswire/article/17384a7312771k/take-on-a-new-side-hustle-with-the-taxi-at-the-downtown-cab-co/) show repeatable lawful independent destination-based work. Use this as UX pacing inspiration only; not evidence of GTA lodging mechanics.

**Six proposed original commercial marks**, not existing aliases; availability not checked. No real logos or replacement of heritage/public names. EishBank, Cash Confusers and Eish Energy unchanged.

- **Checked Out Already?** — warm linen/maroon offset door-tag glyph; “We thought you were staying.” Fictional lodge key card/booking receipt; UI must actually be accurate.
- **Morning Person Inn** — amber/coal off-centre sun glyph; “Your alarm is not our problem.” Modest accommodation doorhanger and breakfast menu.
- **Half a Pillow** — muted sage/ivory paired capsule graphic; “Fully booked, technically.” Budget room signage with clean actual layout.
- **Rest Assured-ish** — indigo/coral scalloped underline; “Specify your expectations.” Fictional reception desk fascia and linen tags.
- **Souvenir Yourself** — terracotta/mustard small empty-frame icon; “A tiny thing from a big place.” Original craft counter packaging/receipt.
- **A Little Longer B&B** — charcoal/sky-blue loose loop glyph; “Another cup, another story.” Fictional breakfast venue; real checkout countdown clearly displayed.

These are candidate visual briefs, not gameplay integrations.
