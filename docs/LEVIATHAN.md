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
