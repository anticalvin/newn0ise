# 27 Dec live playtest: accessible doors, carry capacity, bicycles and persistent NPC drops

**Current player feedback:** gameplay noticeably improved. Preserve it. Some visible doors are not usable; walls outside buildings sometimes obstruct the threshold or the whole street approach. Bag fills too quickly, the current acquired temporary vehicle should accept eligible carried goods before garage parking, and bicycles scattered around the world should be rideable. Game NPCs should drop plausible visible possessions when confirmed knocked out, with differentiated existing fictional role drops. This is a documentation-only handoff, not implemented gameplay.

Baseline main cb7fd998bc4843b03e6f2edd10a61bb48024b921 (#554), live/public marker 6165dc2003 checked. Asset library has 10,123 distinct editable GLBs through #555. The latest gameplay update already improves encounter states and visual lighting. Do not undo it.

## Implementation order

| Priority | Handoff | Concrete current evidence |
|---|---|---|
| P1 | [Exterior entrance and approach integrity](2026-12-27-exterior-entrance-integrity.md) | Actual source simulation: 14 × 2.1m synthetic house renders positive façade doorway but indoor fit null. Actual wall callback rejects across doorway at .8m but accepts blocker 3m along same route. |
| P1 | [Temporary vehicle cargo and bag](2026-12-27-car-bag-audit.md) | Nearby temporary active car has no explicit garage check. UI stale cap after sports→van (5/28) blocks button; global cargo follows subsequent vehicles and overfills return car 6/5. Base bag 24 item records. |
| P1 candidate | [Food checkout + working streets](2026-12-27-food-checkout-and-working-streets.md) | Full bag with free hands charges R65 for meal but holds no saved item; stowing creates a remote fridge food record. Free-room control works. Also stale quote and item continuity diagnostics. |
| P2 | [Rideable bicycles](2026-12-27-bicycle-riding.md) | Existing visible bicycle props and Goods definition, but current craft registry lacks pedal bicycle subtype. Reuse existing ride/input, avoid treating it as a car or motorcycle. |
| P1/P2 | [Persistent NPC drop continuity](2026-12-27-npc-drop-continuity.md) | Existing wallet and role pickup routes are separate; synthetic stale repeat claim paid twice and removed an unrelated record. Actor serialization loses loot state across load. No claim of an exploitable live route. |

## Rules for the implementation agent
- Reproduce a player's local report, fix **shared generation/interaction rules** and test across country regions, including awkward thin/irregular and sloped building footprints. Every eligible fictional entrance needs a clear route and matching actual portal; non-enterable protected or decorative façades need truthful visual and interaction states. Respect existing special-purpose venue boundaries.
- Entrances first: build on the actual building/parcel architecture and preserve seamless first-person interior transition and existing authored shop/hospital/precinct routes. Do not flatten all land or delete all walls. Validate whole walkable approach after final prop/collider placement.
- Inventory, food, carried goods and all valid active temporary/car storage share a durable item identity. Add configurable capacity with playtest tuning (consider moderate increase, not unlimited inventory); contextual transfer must work prior to garage parking, and real class limits still apply.
- Bicycle: promote eligible static street model into actual game actor once, preserving ownership/placement identity and input parity. Don't duplicate the original prop or alter other vehicle flows. Use appropriate pedal movement, braking, collisions and mounting/dismounting for the fictional simulation.
- NPC drops: confirmed game KO vs recoverable stagger, role-specific fictional inventory, stable actor/drop IDs, only one success per claim and no disappearing if capacity full. Secure persistence, vertical/room identity, return/no duplicate; boxing and other ordinary sports remain separate. No new real-world operational mechanics.
- Use actual mouse and controller inputs (not just direct method stubs). Test save/reopen, region streaming, vehicle switching and item wheel, latest indoor state/interaction and public runtime separately. Receipts, ownership and game outcomes must persist. Keep reversible independent PRs and tests.

## Portable diagnostic evidence
From repo root:
```sh
node docs/improvements-and-polish/south-africa/2026-12-27-entrance-regression-probe.cjs
node docs/improvements-and-polish/south-africa/2026-12-27-car-bag-probe.mjs .
node docs/improvements-and-polish/south-africa/2026-12-27-food-continuity-probe.mjs
node docs/improvements-and-polish/south-africa/2026-12-27-npc-drop-probe.cjs
```
[Entrance](2026-12-27-entrance-regression-result.jsonl), [vehicle](2026-12-27-car-bag-result.json), [food](2026-12-27-food-continuity-result.json), [NPC](2026-12-27-npc-drop-result.txt) pinned results. These run source methods with synthetic fixtures and unrelated rendering/storage boundaries stubbed. Their current assertions reproduce the failure; do not treat them as proof of fixed behavior. Turn them into acceptance/regression tests against the actual runtime after implementing. No gameplay code changed, physical controller/browser gameplay not retested.
