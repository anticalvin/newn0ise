# Living city (gate 05) — foundation only

Two pure, deterministic, node-tested modules. **Neither is wired into the game or rendered yet.**

- `src/core/city/traffic.js` — cars follow routes from the open-world `RoadGraph` (IDM car-following, look-ahead along the route so bends are seen). Junctions closer than 10 m (20 half-metre units) are merged into one cluster; a car needs that cluster's token to cross (first come, nearest first; released after the car clears the cluster). `node tools/traffic-test.mjs`.
- `src/core/city/pedestrians.js` — utility AI: goals work/shop/wander/home/shelter/flee scored from hour, rain, needs and danger events, argmax with hysteresis, every ~1 s. No LLM and no per-NPC model call. Peds can wait at a kerb via a caller-supplied `isRoadBusy`. `node tools/ped-test.mjs`.

## Verified (node, Cape Town tiles, 10 simulated minutes, ~56 cars)
No gridlock (0 cars stopped >60 s), mean speed about 11 m/s, ~190 of ~250 spawned cars reach their destination. Peds: workers go to work in the morning, rain → shelter, danger → flee, kerb waiting, determinism.

## Known failures / not done
- A few car overlaps remain (about 25 car-frames in 10 minutes, at merges outside the junction set); the test tolerates ≤ 50 and says so.
- Not here: traffic lights, lanes/overtaking, parking, turn signals, the physical-near / simplified-mid / lane-far tiers, cars as physics bodies, rendering of either system, pedestrians on real sidewalks and marked crossings, ped-to-ped avoidance, events propagating between systems (honking, panic spreading), multi-day schedules.
- Nothing measured on a phone.
