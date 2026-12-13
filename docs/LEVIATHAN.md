# LEVIATHAN

The flagship configuration of CORE's shared open-world runtime. It is the same geo manager, streamer, sim, vehicle, character and UI as South Africa; `src/core/leviathan.js` supplies the district and population settings. See `docs/LEVIATHAN-MATRIX.md` for the technology audit.

## Launch
- Direct: `core.html?start=leviathan`
- In CORE: launcher menu, Examples, **LEVIATHAN**
- WASD walk, Shift sprint, Space jump, F enters the nearest car, M map. Same keys as South Africa and Blank.

## Capability status (slice 2, measured on Apple M2, Chrome in the Claude desktop browser pane, host under heavy load)
| Capability | Status | Evidence |
|---|---|---|
| Boots on the shared runtime in a Salt River / Woodstock spawn | working and tested | page loads, `geo.profile.name === 'LEVIATHAN'`, region `capetown`, 16 tiles streamed, player and car spawn |
| Denser population | working and tested | 931 actors (31 cars, 52 peds near/medium, 848 far) vs 388 in plain South Africa at the same coordinates |
| Frame rate | unverified | 60 FPS with intermittent 23 FPS samples in the pane while the host was loaded; plain South Africa read 60. Not a valid benchmark |
| Peak-challenge panel hidden | working and tested | `ranger.hud` hidden |
| Dense SA district look, interiors, taxis/bakkies, signals, event propagation, spatial audio, activities, handling classes | planned | later slices |

Honest note: slice 2 changes population and entry only. The ground, buildings and materials are still those of South Africa, and the spawn lands in open ground rather than a street. Visual and gameplay upgrades come in the following slices.

## Slice 3: traffic signals, car following with momentum, systemic events (`leviathan/traffic-events`)
Shared code, so South Africa and every streamed world get it: `src/core/city/signals.js`, `src/core/city/events.js`, and `projects/templates/open-world/sim.js`.
- **Signals**: fixed-time two-phase plan with amber and all-red, per-node offset, deterministic from the clock. A node is signalised where two different big roads cross (one secondary or larger). Lamps are drawn as instanced poles and heads at nearby junctions. 179 signalised nodes in the 16 tiles loaded around the spawn.
- **Cars** have momentum (2 m/s2 up, up to 6 m/s2 braking) and a target speed that is the slowest of road pace, a gap-based safe speed behind the car ahead (the player's car counts as a leader), a red or late-amber light (speed from which it can still stop at the line), and an active crash/hazard nearby.
- **Systemic events**: one bus (`WorldEvents`) with strength that holds then fades. A player vehicle hitting a car makes a wreck that stays put for 30 s, emits crash + hazard events; traffic near it slows and queues, pedestrians within 35 m stop and look once (they remember which event), shots and fights send them running. Everything returns to normal over the event lifetime, nothing is deleted.
- Player vehicle hits on pedestrians knock them down through the existing brawl code.

| Capability | Status | Evidence |
|---|---|---|
| Signal plan: axes never green together, all phases occur | working and tested | `npm run test:leviathan` (node, synthetic 5x5 grid) |
| No red-light runs, cars keep flowing, queue and gap keeping | working and tested | 240 s simulated, 51,051 near-car samples, 0 red-light runs, 70% of samples moving; 0.63% of pair-frames closer than 2 m, from crossing flows at junctions (no junction priority rules yet) |
| Crash event: wreck, queue, expiry, recovery | working and tested | mean speed within 50 m 3.5 m/s before, 0.0 during, 17.1 after; also exercised in the live page (`hitByVehicle`: crash 0.80, hazard 1.00 events, wreck still, player car slowed 12 to 6.6) |
| Pedestrian notices a crash once, then resumes | working and tested | node test |
| Lamps visible in a real street | working (seen) | screenshot at Albert Road; red and green heads in the distance |
| Lane changes, overtaking, parking, rerouting around closures | planned | not implemented. Cars only slow and queue behind a blockage |
| Junction priority (two flows crossing without a signal) | planned | not implemented |
| Pedestrian crossings and waiting at signals | planned | not implemented |
| Displaced street furniture, police response | planned | events bus is ready for it |
| Frame time with the new code | unverified | pane reports 25-60 FPS under host load; no valid benchmark |

Known pre-existing failure, reproduced on a clean `origin/main`: smoke `peaks:` "Robben Island and the Cape Town flats...: hike not active in Cape Town".

## Slice 4: vehicle classes, tyre slip, South African traffic mix, street spawn (`leviathan/vehicles-spawn`)
Coordination: core-ascension had no vehicle PR open when this was written (only #166 gunplay), so nothing here duplicates theirs. The handling numbers stay in the shared `src/core/handling.js` (six new versioned profiles), and `src/core/vehclasses.js` names the bodies. If Ascension's vehicles 2.0 lands first, the class table is the merge point.
- **Classes** (`V` cycles, or `world.vehicle.class`): sedan, sports, Quantum-style minibus taxi, bakkie, van, heavy truck. A class is body + wheelbase + mass + driven axle + handling profile. A project-level handling change (`mechanics.set`) still reaches every class: class multipliers are applied on top of `drive.default`.
- **Physics** (streamed-world `Car`): velocity now has a lateral component. Steering gives a yaw rate from the wheelbase; the front tyres cap it (understeer at the limit), the rear tyres pull sideways velocity back within a grip budget reduced by throttle on the driven axle (rwd power oversteer, fwd front-grip loss) and by the handbrake (drift). Off-road grip is lower. Pitch squats under power and dives under braking.
- **Traffic mix**: a pure function of the actor id (no save change): 50% sedan, 20% minibus taxi (white), 14% bakkie, 8% van, 3% sports, 5% truck, drawn at class-specific scale, pace and acceleration. A design mix, not a census.
- **Street spawn**: LEVIATHAN starts 28 m short of the nearest signalised junction, facing it, car in the left lane, you on the pavement.

Measured on the live page by driving each class through the same scripted inputs on a flat road (browser pane, Apple M2):
| Class | 0 to 60 km/h | stop from ~86 km/h | handbrake slip (0.13-0.48) |
|---|---|---|---|
| sports | 2.1 s | 17.6 m | 0.48 |
| sedan | 3.3 s | 22.0 m | 0.46 |
| bakkie | 4.1 s | 23.9 m | 0.35 |
| van | 5.4 s | 26.8 m | 0.27 |
| taxi | 5.9 s | 27.5 m | 0.26 |
| truck | 10.9 s | 24.7 m (from 74 km/h) | 0.13 |
Stops are short because braking decel is the pre-existing arcade value (about 1.3 g); I did not change it. `slip` is lateral speed over forward speed.

| Capability | Status | Evidence |
|---|---|---|
| Six classes that accelerate, brake and slide differently | working and tested | table above; `mechanics:` and `worldsvc:` smoke pass |
| Tyre slip, understeer, handbrake drift | working, feel unverified | numbers differ by class; no human drive-test of how it feels |
| Weight transfer | limited | pitch only; no roll, no per-wheel load |
| Taxi, van, truck bodies | limited | the 'utility' body scaled, not real Quantum/truck models; a licensed model is a planned upgrade |
| SA traffic mix | working (seen) | 96 taxis, 61 bakkies, 33 vans, 19 trucks, 6 sports, 205 sedans among 420 traffic actors in the loaded area |
| Street spawn at a junction | working (seen) | screenshot: on a street, buildings and a white taxi beside the player. The road chosen was a service road, not Main Rd |
| Surface-dependent grip (wet roads), drive-train sounds, skid marks, entry/exit animation, camera collision, first-person driving view | planned | |
| Vehicles hit pedestrians and street furniture through the shared physics | limited | pedestrians and cars yes (slice 3); street furniture no |

## Slice 5: spatial city audio (`leviathan/audio`)
`src/core/cityaudio.js` (Web Audio on Core's existing `FX` context and bus, no files) with all the rules in the pure `src/core/city/audiomap.js`. Runs in every streamed world, not only LEVIATHAN.
- Up to 8 pooled engine voices on the nearest traffic: class-specific idle pitch (truck low, sports high), pitch rising with speed, Doppler from radial speed, distance falloff to silence at 95 m, a held voice is kept (no voice jumping between cars), equal-power panning and a 3D listener at the camera.
- Ambience bed: distant traffic wash (follows number of cars and the hour, with rush-hour peaks), wind (follows the weather wind), birds by day and crickets at night.
- Honk from a car that has been stuck in a queue (not at a red) for 5 s; crash sounds from `WorldEvents`.
- The player's engine reuses `fx.engine`, now with a class pitch and a gearbox rpm model, plus tyre squeal from the slip of the slip model.
- `setIndoor(0..1)` is a master low-pass and level drop for interiors (used by the interiors slice).
| Capability | Status | Evidence |
|---|---|---|
| Mapping rules (pitch order, Doppler, distance, voice assignment, hour-based ambience, indoor filter, gearbox) | working and tested | `npm run test:leviathan`, 6 node tests |
| Web Audio graph builds and runs on the live page | working and tested | AudioContext `running`, 8 voices built, 1 assigned (one car within 95 m), bed gains computed from hour 17.3, no console errors beyond a pre-existing 404 |
| Crash sound from a world event | working and tested (event fires, sound routed) | live: `crashes` counter incremented. Not heard by a human |
| Player engine node and gear | working and tested (node exists, gear 2 at 14 m/s) | live |
| Honk and bird chirp synthesis | working (runs without error); the honk trigger from a real queue is unverified live | called directly |
| Tyre squeal level | unverified | gain mapping reviewed, not observed (the slip value is rewritten by the car each frame) |
| How it sounds | unverified | nobody listened; all verification is of parameters and graph state |
| Licensed recordings, pedestrian chatter, footsteps, clothing, rain-on-surface, interior ambience | planned | synthesis only; chatter needs licensed recordings |

## Slice 6: interior acoustics on the existing shop (`leviathan/interior-audio`)
CORE already streams one real shop interior (the nearest OSM convenience/supermarket/bakery within about 9 tiles, `pickStore` and `activateStore`): shelves, a door, collision, state that saves. LEVIATHAN's nearest is "Bonjour", about 380 m from the spawn. This slice connects it to audio: inside the shop's footprint the street is muffled by the master low-pass (cutoff 900 Hz, level down 35%), eased over about 0.4 s.
| Capability | Status | Evidence |
|---|---|---|
| Walk into the streamed shop; street audio muffles inside | working and tested | live: shop streamed in, player placed inside, `indoor` 0.99, low-pass cutoff 900 Hz; screenshot of the shelves |
| A set of several enterable buildings, apartments, stairs between floors, rooftops, garages, NPCs inside | **planned, not built** | only one interior exists; building a reusable interior kit with a handful of detailed places is the largest remaining gap against the brief |
| Walls hiding the outside, streamed interiors | working for the one shop | existing code |

## Slice 7: minimap and the optional street run (`leviathan/run-ui`)
- **Minimap** (`src/core/leviathanui.js`): heading-up, drawn with Core's own `drawMap` (the one the race HUD and phone use), refreshed 10 times a second: nearby drivable roads, traffic (taxis in amber), the shop (gold), you, the run route and next checkpoint. Shared glass styling, smaller on phones. The geographic map is the existing national map on M.
- **Street run** (`K` starts or stops): a route over the real loaded road graph 0.8-1.5 km away (A*, deterministic per seed), a checkpoint every ~110 m, a pale beam at the next one, a clock, splits, par time, best time kept on this device. No fail state, no tutorial popup, nothing forces it on you.
| Capability | Status | Evidence |
|---|---|---|
| Run planning, checkpoints in order, finish, cancel, determinism | working and tested | `npm run test:leviathan` (4 node tests on a synthetic street grid) |
| Minimap and run on the live page | working (seen) | screenshot: minimap with roads and route, clock panel, "Street run 1.3 km par 1:50"; 12 checkpoints completed in the page, best time stored (the test teleported, so that time is not meaningful) |
| Controller and mobile controls for K and V | unverified | keyboard only; Core's existing touch and gamepad mapping was not extended |
| Mission-style activities, deliveries, races against traffic, police pursuits, hidden locations, shops with purchases | planned | |
| Settings: graphics quality and input configuration | existing CORE settings apply; nothing LEVIATHAN-specific | |

## Slice 8: rigged crowd, traffic that hits you, the + menu on the street (`leviathan/world-actors`)
What changed, from play-testing feedback:
- **The + menu works in the world.** Core's island is a few hundred metres across, so everything the menu spawned landed under the street (the island ground was 17 m below it). While LEVIATHAN is open `terrain.hAt` now answers with the street's height and the physics world has a flat floor that follows you (`open-world/rig.js`). Guns drop in front of you to walk onto, cars appear ahead and can be entered, fighters stand on the street, crates and barrels fall onto it. Measured live: fighter 5.0 m away and 0.0 m off the ground, gun 4.0 m, crate on the road.
- **Rigged crowd.** Up to 10 pedestrians within 26 m are real Core `Actor`s (the same SOMA characters, controller and hit reactions as Blank), steered by the living-world sim and drawn instead of the instanced figures; beyond 40 m they go back to the cheap version. While one is down the sim follows the body, so nobody teleports or vanishes. A punch or a shot is a real impulse through `hitphys` (flinch, stagger or articulated knockdown, then they get up); at 0 HP they stay down.
- **Traffic hits people, including you.** A moving car (over 2.5 m/s) that reaches a pedestrian knocks them down (ragdoll for the rigged crowd), stops for a moment and raises a crash event the rest of the world reacts to. A car that reaches you on foot ragdolls your character and costs HP. Your own car does the same through the same path.
- Core's fixed step (combat, physics, hit reactions) does not run while the world owns the frame, so the world now runs it itself at 60 Hz.
| Capability | Status | Evidence |
|---|---|---|
| + menu spawns near the player (gun, car, fighter, crate) | working (seen) | live checks above; screenshot with the crate on the street |
| Rigged pedestrians follow the sim, ragdoll when punched, get up, stay down at 0 HP | working (seen) | live: rig followed its path at 0.27 m lag, hook punch put it in `down` with an articulated fall, it was standing again within seconds |
| Traffic hits pedestrians and the on-foot player | tested (node, 5 tests) and the player ragdoll seen live by calling the hit path | not yet seen with a real taxi driving into a real pedestrian in the browser |
| Ground for ragdolls on slopes | limited | the physics floor is flat at your height; on steep ground (Table Mountain) bodies can hover or sink |
| Population of the rigged crowd | limited | capped at 10 near you; Salt River at dusk had 7 sim pedestrians within 160 m, so the street is thin; sim density is the next lever |
| Fall damage, bullets on the rigged crowd, car vs rigged crowd at speed | unverified in the browser | code path exists (`brawl.rigHit`), covered by node tests with a spy |

## Slice 9: police at the real stations (`leviathan/world-actors`)
Stations come from the OpenStreetMap SAPS buildings in the shipped tiles (`data/world/za/police.json`, built by `tools/build-police.mjs`): Woodstock (280 m from the spawn), Mowbray, Maitland, Rondebosch, Claremont, Sea Point, Table Bay Harbour. Crimes you commit (hit people with a car or fists, shoot, kill) are world events that raise heat, shown as stars. At 1+ stars patrol cars leave the nearest station, drive the real road graph to you (flashing lights), and two rigged officers per car get out and fight you. Heat cools slowly while they are coming and quickly once they reached you and you got away.
| Capability | Status | Evidence |
|---|---|---|
| Real station data, heat, stars, dispatch choice, waypoint following | working and tested | node tests (5), data file contains the stations |
| Patrol car leaves Woodstock, drives 460 m of road to the player, officers spawn | working (seen, with the sim stepped by hand because the browser pane was hidden) | live: unit arrived at 15 m, 2 officers created |
| Officers arresting you, roadblocks, helicopters, sirens, stations you can enter, car chases with the police ramming | planned, not built | officers just fight; there is no arrest or fine |
| Police cars are simple boxes with flashing bars, not a model | limited | |
