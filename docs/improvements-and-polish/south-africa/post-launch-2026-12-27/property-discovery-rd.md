# MZANZI: clear property discovery, purchases, and overnight stays

Baseline: main cebcd09a4d182d9c29420dad2a0dff59b6606623 (#658, asset-only after #657). Exact current deed, hotel and daily modules match independently runnable baseline (93dc66403ee212d2bc20655125b194b4a3b0658b, cd1d1fe2d386feaa8d711bc4c73ecb289cc4ecc7, de1b6edbe6b4aa661a59d1c2664d8ef74eb9b051). Current map, indoors, life and shell source read from main. This is a UI/eligibility proposal and source-level probe, not an implemented rental system.

## What exists
- **Buy home**: Deeds.can/cost/ask/buy, deeds.js:22–28. Single in-game payment, durable city-qualified deed and home interactions. Existing signs are seeded fictional listings. Non-house and motel-room purchases are rejected inside buy.
- **Book room**: hotel.js Hotels.desk/act, an invented unnamed hotel with actual generated room. Reception quote paid once; indoor room log records level/unit, not a deed. Indoor log resets by in-game day; no long-term lease.
- **Rest at lodging**: daily.js:113–115, 176–185. Mapped hotel/guesthouse/hostel/motel counter opens R420 sleep/nap action, rather than creating room entitlement. Do not label as a lease.
- **No verified rent-a-home contract**: no recurring rent, tenancy expiry, lease/renewal, deposit/refund or rental entitlement discovered. Future lease needs its own authoritative in-game contract. Do not imply existing functionality or implement payment as a UI trick.

## Why discovery is confusing
1. Map homes() returns cached three starter houses, not deed listings or owned property. Map draw and nearby() consume this. Sale homes only emerge in nearby phone Life.around, where both tab and glyph are home. Minimap uses white outline for sale and green fill for owned, but shape still identical.
2. Bed filter typeOf: hotel, guest_house, motel, hostel, chalet, camp_site, caravan_site. Daily.counter only recognizes hotel, guest_house, hostel, motel as hospitality candidates (or separate stock/menu routes). Generic bed marker must not promise booking or lodging availability from map POI alone. Generated hotels have exterior sign art but no explicit actionable discovery pin in full map.
3. Door prompts from Indoors.aim say For sale without action, Go in + hotel, Talk at reception; Daily.aimFoot says Stay at + name. One contextual interaction key; separating icons is not a request to invent a second conflicting shortcut.
4. Cap defect: Deeds.can checks house/not room/not owned/cap, but listed, selling, view do not check cap. Probe confirms at 12 deeds a listing and Make an offer still display, although buy rejects. Also can currently accepts honest/named or den fixtures; these are excluded from seeded plan but not independently excluded at purchase. Keep fictional eligibility explicit, add guard for non-eligible properties before UI expansion. Do not advertise actual named private properties.
5. Hotels.act('book') tests H, room existence, available generated units; unlike desk(), it does not explicitly test I.hotel. Require current eligible live hotel and correct target before booking confirmation. Capacity or stale target is disabled/changed, not new payment behavior.

## One shared presentation classification
Read-only descriptors from existing eligibility/ownership and loaded venue data: owned, sale, hotel, rest, unverified, and future rental. Do not use rental for current actions. Each has stable region/source ID, kind, coordinates, title, price, unit, availability, reason; shared across world/minimap/map/phone. Deeds.listed filtered against eligible fictional house descriptors; no fabricated listings in unloaded tiles. At deed-cap or insufficient funds, preserve discovery with explicit disabled state. Owned homes use current-region deed list separately from starter safehouses. Generated hotels use I.hotel and desk presence, accessible front-door approach; room availability rechecked at reception. Outside loaded tiles, generic hospitality says Lodging location • availability unknown. Deduplicate generated hotel vs mapped lodging using verified same venue identity, prefer actual room-booking interaction when available.

## Visual language and input
| State | Distinct 24px glyph | Text / UI chip |
|---|---|---|
| Owned | solid house + check | Your home |
| Sale | house outline + tag | Buy home • R 21 500 once (quote) |
| Hotel | bed + key | Book room • R 740 / night (quote) |
| Rest | bed + clock | Paid rest • R 420 |
| Unknown lodging | hollow bed + ? | Lodging • check at venue |
| Future rental | key + calendar | Rent home • R … / period |

Shape and text always; colour supplementary, neutral n0ise paper/ink, existing green owned, ochre sale, restrained teal room, grey unknown. Full map distinct filters Buy homes, My homes, Rooms/Rest; migrate saved home visibility once. Phone Nearby currently five segments; retain Homes tab with sale vs owned cards, add Rooms/Rest second filter or scroll list with chips rather than cramming sixth tab. Existing phone renderer src/core/phone/apps-world.js:59 uses q.icon, q.tab and host.around(). Extend kit.js ICONS with original glyphs. Life.marks distinguishes shape not simply green fill. Map click opens route/details, never pays. Show price, term, purpose, availability before confirmation.

Standing at entrance: existing contextual E / Square / X (keyboard/PS/Xbox) opens details, not purchase. HUD text View home for sale, Enter hotel • reception, Rest here, Enter your home plus small glyph adjacent to existing key; reception Book a room rather than generic Talk when appropriate. Menu: D-pad/arrow keys or keyboard Tab focus, Cross/A or Enter/Space activates focused item, Circle/B or Esc backs out. Confirm displays amount and kind (Buy home • R … once, Book room • R … / night, Rest • R 420); default focus non-spending View or Cancel. Never auto-debit from map or held interaction. Revalidate same venue/eligibility on confirmation, clear stale dialog after leave; duplicate edge does not duplicate debit. Preserve existing property IDs, credits, saves, geoLabels, overlay owner. No online authority or Story persistence changes.

## Acceptance tests (before runtime release)
- Seed sale vs owned, generated hotel, mapped rest, unknown lodging, ordinary flat/shop/motel room, full deed cap, ineligible building, inaccessible frontage, insufficient credits. Every surface agrees; no false Rent copy or named real properties advertised. Distinct monochrome 18–24px glyph silhouettes.
- Buy once after explicit confirm; reopen/tile stream/city switch preserved; cancellation, cap or wrong type leaves money/deeds unchanged; purchased pin moves Sale → My homes. Cap reason visible.
- Generated room once, not deed; currently booked state shown, then day changes expire correctly. Paid rest not room, never ownership. Generic POI unknown until actionable.
- Keyboard and actual/simulated PS/Xbox controller; D-pad intended focus, one confirm one event, Escape/Circle/B cancel, no hold-to-buy. Touch >=44px; no HUD balance overlap. Full map route selection and save isolation preserved.
- Browser captures in city and countryside with one loaded hotel; controller Nearby → Details → Route → door. Source fixture does not prove actual physical controller or delivery.

Probe: run `node docs/improvements-and-polish/south-africa/post-launch-2026-12-27/property-discovery-probe.mjs .`. It exercises exact same-hash Deeds/Hotels/Daily; verifies debit-once, invalid types, cap UI contradiction, named/den eligibility discrepancy, hotel entitlement, R420 rest preconfirmation, map filter mismatch, actual labels. It is not a browser or runtime change.

Independent root replay after #657 against the actual merged runtime: all assertions passed, exact text SHA-256 eb858c3b3277ecf37f322b62f4a04d50fda6237fdb9968833f555f3342beae25. This is deliberately a design and eligibility handoff; no rental, gameplay or payment behavior added.
