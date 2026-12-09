# Core living world: progress

Honest status. "Verified" means run in this session (unit test or live browser); anything else is listed as not done.

## Done and verified
- **Urban ground.** Separate surface-class raster (`src/core/surf.js`, `terrain.js`): asphalt, kerb, sidewalk, foundation, parking, plaza, park etc. Grass is masked off urban cells. Persisted in saves.
- **City plan.** `src/core/citygen.js`: seeded, deterministic road hierarchy (arterial/secondary/street), blocks with roles, parcels, petrol station, props. Tests: `tools/citygen-test.mjs` (determinism, coverage, parcels on foundations, no overlaps).
- **Movement.** Walk 1.7, jog 3.6, sprint 6.2 m/s (`locomotion.js`, `tune.js`, `actor.js`); animation stride scales with speed. Tests: `tools/locomotion-test.mjs`, `living:` smoke updated and passing.
- **Vehicle doors.** Body panel now has a real cut opening and one door panel (no duplicate). Tests: `tools/vehicle-door-test.mjs` (3 profiles).
- **Shops and wallet.** `economy.js` (idempotent wallet, products, fuel), `shop.js`; held physical items (carry, drink, drop, throw). Verified live: buy, hold, drink.
- **Fuel and pumps.** Car fuel burn and empty cut-out, `interact.pump` with refuel affordance, HUD gauge and wallet chip. Pure tests in `tools/economy-test.mjs`; pump flow checked live. Fuel burn while actually driving was NOT verified (physics does not tick in the headless modal state).

## Not done
Swimming; aiming/weapon review; building interiors, stairs, valid entrances (`district.building` is still a solid box); civilian routines and sitting NPCs; player apartment with TV/console; streaming and cities larger than the 256 m terrain; environmental detail and audio; shared HUD modules; dropped-kerb petrol entrances; diagnostics overlays; door open/close sequence for the new body opening; GLB vehicle door classification; performance measurements; the 35-step end-to-end test.

## Known issues
- `world:` smoke: "Escape did not cancel" failed; not yet shown to be pre-existing or caused by this work.

## Run
`npm run test:city`, `node tools/check-cycles.mjs`, `node tools/core-smoke.mjs living:`; rebuild with `node tools/build.mjs`.
