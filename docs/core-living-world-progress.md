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
- **NPC traffic** (`traffic.js`). In a city level, up to 16 AI drivers use the same car physics and input as the player, follow the plan's roads on the left, pick straight/left/right at junctions, brake to a stop behind cars, the player and pedestrians, honk when held up, go round a stopped car through an empty oncoming lane, and panic-brake and honk at a fast near-miss or a nearby crash. Taking the wheel of one removes the NPC. Smoke test `living: city traffic`. Not modelled: traffic-signal phases (right of way is by who is already in the junction), parking, other lane changes; a few cars still stall in queues and at parked cars, so traffic is lively, not flawless.
- **Input fixes.** Right-click no longer opens the browser menu ("Save image") anywhere over the game, so right-drag camera look works; the duplicate mouse handler that fought over aim and fire is off. New smoke test checks every gun fires on click, you start holstered, no context menu, right-drag orbits. A newly granted blank-level pistol used to auto-draw, which put walking into armed strafe mode and the over-the-shoulder camera; that was the likely cause of the odd walking, and you now start holstered. Walking physics itself measured smooth (flat height, constant speed) in the city.
- **Blank level, weapons.** Keys 1-6 draw pistol, rifle, shotgun, magnum, SMG, repeater (third person); all six are granted on a blank level. Horde's magnum and SMG are now in the shared weapon table. Checked by the smoke groups only, not by a hand-played firefight.
- **Beach.** Every blank island gets an eased shore and a sand band on the paint layer. Not eyeballed against a screenshot yet.
- **Phone with a gun out.** The phone now sits in the lower right of the screen and the camera no longer moves toward it, so the view stays clear. Checked in code, not on a screenshot.
- **Doors and stairs.** The plinth band no longer runs across a doorway; the stair well is walled full storey height on its open side so you cannot see into other rooms. Door fix seen in a screenshot, the stair wall not yet.
- **Grass.** In a city only parks grow blades. A petrol-station pylon sign makes stations visible from the street. City size now defaults to 5x5 blocks (240 m, the terrain limit).

## Not done
Dedicated swim animation, breath; aiming and weapon review; civilian daily routines, sitting NPCs; streaming and cities larger than the 256 m terrain; environmental detail and audio; a shared HUD module system; dropped-kerb petrol entrances; diagnostics overlays; door open/close sequence for the new car body opening; GLB vehicle doors; performance measurements; the 35-step end-to-end test; ambient traffic.

## Test status
`npm run test:city` 23 tests, `check:cycles` clean. Smoke groups run in this session after the merge with main: see the final report for results. The `living: first person shooter` test was flaky under software GL (a fixed 5 s wait); it now waits until the sim has covered ground.

## Run
`npm run test:city`, `node tools/check-cycles.mjs`, `node tools/core-smoke.mjs living:`; rebuild with `node tools/build.mjs`.
