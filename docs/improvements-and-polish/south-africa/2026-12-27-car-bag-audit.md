# Temporary vehicle cargo and bag capacity — December 27 playtest

Documentation and synthetic source probe only; audited `cb7fd998bc4843b03e6f2edd10a61bb48024b921` (main at review). User: bag fills too quickly; temporary active vehicle should accept eligible game inventory before permanent garage registration. Prior audit `live-playtest-2026-12-26/sa-vehicle-item-storage-audit.md` describes older implementation; this note reconciles current code, not a reason to revert its improvements.

## Proven current behavior and remaining issue

- `goods.js:31–37,45–60`: base bag 24 item records; three existing purchasable extensions add 16 records each, maximum 72. Food stacks by definition (one record irrespective of stack quantity); nonfood one record each. Boot capacities vary, 5 sports to 40 truck; TV 4, bicycle 5, guitar/turntable 2, ordinary goods 1. Do not assume player must buy more bags simply to make ordinary play satisfying. No physical-browser capacity tuning in this audit.
- `theft.js:50–53` already changes the active player vehicle representation on successful in-game acquisition, sets visible and driving. `haul.js:49` checks current vehicle proximity (<3.8 horizontal units while outdoors) or driving, and mutates global capacity using current class. It does **not** require garage membership. Thus no proven explicit garage restriction. This distinction matters: do not add a second claim mechanic or remove the existing eligibility checks.
- `goods.js:54–56` explicitly describes all cargo moving to the next car; `Goods.in('car')` has no vehicle identity or separate occupancy. `garage.js:39–54` persists six plain vehicle records, neither unique IDs nor cargo references; class+colour signature identifies a loan car. `theft.js:51–53` likewise replaces active vehicle fields while prior representation becomes parked, not stable cargo-associated records.
- **New concrete UI defect:** `belongings.js:108` uses `g.why(it,'car') || (this.l.haul.nearCar() ? '' : ...)`. If prior cap is full, the short-circuit never calls nearCar, leaving the stale capacity and disabling the button even when the new active car is substantially larger. The list header at :101 only updates capacity when cargo exists, and detail can render independently. Actual move handler :119 checks nearCar before `g.move` but never runs for a disabled control. `haul.js:47,49,53` does refresh before load/aim, so this is specifically a plausible menu failure; not a claim that the reported exact browser occurrence is reproduced.
- Current `haul.js:47` successfully uses `G.add(... at:'car')` and restores held object if storage fails; preserve that improvement. `resale.js:50,59`, `errands.js:72` and `belongings.js:115,119` read global cargo by reach; these must eventually share the selected vehicle and eligibility. Do not regress working laptop/turntable carry or existing refusal when a vehicle truly lacks room.

## Executed synthetic regression

Run `node docs/improvements-and-polish/south-africa/2026-12-27-car-bag-probe.mjs . [ref]`. Extracts actual Goods and Haul.nearCar from the audited commit; only unrelated FOOD/hash dependencies are stubbed. No DOM, physical controller or full world route is claimed.

- Nearby currently active temporary car, no garage data: accepted.
- Fill sports boot to 5/5; swap current class to van without calling nearCar. Exact Things detail predicate returns “It does not fit in the car” and cap remains 5, although actual van cap is 28.
- Explicit fresh nearCar call updates cap to 28; same item can now move. Previous sports cargo has followed van (5 items already there). Add one item, return to sports, global cargo becomes 6/5.
- Bag accepts 24 individual phone records, rejects 25th with null. Pure model check, not balancing judgment.

## Implementation handoff

1. First make capacity queries pure/current: resolve eligible active vehicle and current capacity before generating detail reason and commit; both keyboard and controller use same current snapshot. No stale cache or disabled control after change. Show bag count and current vehicle capacity plus specific full/too far messages. Add direct contextual game transfer beside active vehicle; no requirement to permanently park it.
2. Introduce stable vehicle IDs to current active, temporarily controlled and garage records; preserve same ID when registration/parking changes the lifecycle state. Cargo locations should refer to that ID, not class/color/current mesh. Define migration explicitly: legacy global cargo belongs to the initially loaded active vehicle, or a recoverable legacy container when unavailable, once only. No teleportation to another car or duplication on loan/sell/fetch. Keep temporary active vehicle lifecycle valid across region streaming and save/reopen. Do not treat raw nearby parked cars as eligible.
3. Keep finite limits and tune with actual playtests. Existing 24 records/stacking and extensions may be insufficient due to distinct common goods, so instrument ordinary short gameplay sessions, rejection rate, accepted counts and time-to-full before changing capacity globally. Compare a moderate base-size increase or separate weight/slot categories behind a reversible setting. Preserve player choice and varied cargo limits; do not silently consume rejected items.
4. Reconcile all cargo readers: carry, Things, garage, resale, errands, housing, save and recovery. Use one transfer transaction, existing item record identity and full-capacity validation. Region unload/failed change must not lose cargo. Existing game claim completion marks temporary eligibility; garage parking changes persistence/ownership, not storage permission.

## Acceptance

- Fresh eligible temporary vehicle receives item directly and via menu at valid proximity, before garage parking; same IDs/cargo after garage save. Inaccessible/unregistered ambient car refused without changing inventory.
- Two same-class/same-colour cars with distinct IDs (one full, one empty); switch to each and verify correct occupancy, eligibility, labels, capacity, no stale disabled state, no cargo teleport. Include sports-to-van case above.
- Exchange while parked, sell/store/fetch and game save/reopen; per-car cargo stays with correct ID, no item loss/duplication. Existing loan and permanent cars remain valid.
- Full bag: rejected pickup remains available, accepted items count correctly, player can free room by moving eligible goods to active car. Full boot: rejected object remains held/bag unchanged; truthful feedback. Controller, mouse, keyboard parity and existing wheel/house entry regression checks.
- Run existing goods/haul/vehicle/garage tests plus browser end-to-end route and multiple generated regions. Do not claim exact reported issue fixed until observed actual interaction.
