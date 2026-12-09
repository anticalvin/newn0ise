# Core living world: progress

Honest status. "Verified" means run in this session (unit test, smoke test or live in the browser). Anything not listed under Done is not built.

## Done and verified
- **Urban ground.** Surface-class raster (`src/core/surf.js`, `terrain.js`): asphalt, kerb, sidewalk, foundation, parking, plaza, park, driveway etc. Grass is masked off urban cells. Persisted in saves.
- **City plan** (`src/core/citygen.js`, version 3). Seeded and deterministic: road hierarchy (arterial, secondary, street), blocks with roles, parcels, petrol station, service alleys. `tools/citygen-test.mjs` (7 tests).
- **Real buildings.** Plan parcels are built through the shared lot system (`buildingkinds.js`, `districtgen.js`): shops, salons, restaurants, cafes, homes, flats, offices, warehouses; enterable ones have real walls, stairs, furnished rooms and a working door. Street furniture on every road segment.
- **Junction detail.** Zebra crossings on every arm and signal heads on arterial/secondary crossings (`biomes.js`). Checked in a browser screenshot. The lights are static: no traffic-signal cycle and no traffic.
- **Alleys.** Commercial and residential blocks have a service alley with dumpsters and bins, and usually a squatters' camp (tents, fire barrel, crates). Camp residents are tagged `homeless`, run the `Civilian` brain with the `homeless` role (`citylife.js`) and attack anyone within 12 m with no warning, never flee, and calm down when you are 26 m away. Verified live: three camp residents closed from 6-10 m and the player lost HP within 6 s. They use the stock brawler model (no distinct look).
- **Swimming** (`actor.js`). Where the bed is more than 1.45 m below the surface the body floats chest-deep and strokes: 1.6 m/s stroke, 2.6 crawl (Shift), 0.9 tread (Z). Jumping is off while swimming; hysteresis on exit. Smoke test `living: swimming`. No dedicated stroke animation (the walk cycle plays), no breath or stamina.
- **Movement.** Walk 1.7, jog 3.6, sprint 6.2 m/s. `tools/locomotion-test.mjs`.
- **Vehicle doors.** One door in a real body opening. `tools/vehicle-door-test.mjs` (3 profiles).
- **Shops, wallet, fuel.** `economy.js`, `shop.js`: wallet, products, held items you can drink, drop and throw; petrol pumps, fuel burn and a gauge. Runtime state lives in the economy, never in the authored entity records (a Play/Stop test enforces that).
- **Player apartment.** The first enterable home in the city gets a television and a games console in the living room. The console plays a real pong game against a computer player (`console.js`), turns the television on, blocks character input while open, and keeps the best score in the saved world (`economy.home`). Verified live: the prompt, the game, the TV turning on, Quit. The Escape key to quit could not be checked in the automated browser (key events did not reach the page there), so use the Quit button if Escape does nothing. The apartment is not owned/rented and the bed is not wired to it.

## Not done
Dedicated swim animation, breath; aiming and weapon review; civilian daily routines, sitting NPCs; streaming and cities larger than the 256 m terrain; environmental detail and audio; a shared HUD module system; dropped-kerb petrol entrances; diagnostics overlays; door open/close sequence for the new car body opening; GLB vehicle doors; performance measurements; the 35-step end-to-end test; ambient traffic.

## Test status
`npm run test:city` 23 tests, `check:cycles` clean. Smoke groups run in this session after the merge with main: see the final report for results. The `living: first person shooter` test was flaky under software GL (a fixed 5 s wait); it now waits until the sim has covered ground.

## Run
`npm run test:city`, `node tools/check-cycles.mjs`, `node tools/core-smoke.mjs living:`; rebuild with `node tools/build.mjs`.
