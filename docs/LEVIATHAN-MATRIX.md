# LEVIATHAN technology integration matrix

Slice 1. Acquisition and audit are real (`references/manifest.json`, 21 of 21 cloned, shallow, commit hashes recorded). **Nothing below is marked "integrated" unless code in CORE uses it.** Test evidence is "none yet" until a later slice measures it. Depth of reading: README, licence and source layout of every repo; source files only where named.

## Integration accountability

| # | Repo | Licence (audited) | Contribution class | Concrete use / rejection reason | CORE files affected | Status |
|---|---|---|---|---|---|---|
| 1 | GTB6 | none found | architectural reference | SA vehicle set (minibus taxi, bakkie), interior feature module, district data are design inputs. No code reused: no licence. | none | reference only |
| 2 | hillbomb-sf | none for code (OSM ODbL, CC0 assets) | architectural reference | OSM + DEM tile bake methodology. CORE's own pipeline already exists (`tools/world`, docs/WORLD.md). | none | reference only |
| 3 | leonida | MIT | architectural reference | Event bus, spatial hash, police/wanted structure. Informs the systemic-event system (slice 3), written independently. | planned: `src/core/city/events.js` | planned |
| 4 | san_verde | none found | architectural reference | Drivetrain, suspension, tyre ideas; implemented independently from public physics. WebGPU-only rules out reuse as is. | planned: `src/core/handling.js`, `vehicle.js` | planned |
| 5 | city (Luxembourg) | ISC (package.json) | architectural reference | Vegetation exclusion zones, street-furniture destruction. Permissive; no code copied yet. | planned | planned |
| 6 | web-engine | MIT | rejected (incompatibility) | Own physics world; the brief forbids a second one. Ideas for ropes and buoyancy only. | none | rejected |
| 7 | kickback | MIT | independently implemented technique | Godot/GDScript, cannot be a dependency. `docs/EUPHORIA_COMPARISON.md`, `FOOT_IK.md`, `SELF_PRESERVATION.md` guide upgrades to SOMA balance and fall. | planned: `src/core/soma/*` | planned |
| 8 | recast-navigation-js | MIT | direct dependency (already in main, PR #164) | Navmesh. LEVIATHAN extends it with dynamic obstacles; no second copy. | `src/core/navmesh.js`, `navwalk.js` | in CORE |
| 9 | Sketchbook | MIT | architectural reference | State-machine character, seat entry (`VehicleEntryInstance`). Built on cannon-es, which CORE does not use. | planned: `src/core/vehicleseat.js` | planned |
| 10 | opensa | AGPL-3.0 | rejected (licence) | AGPL network copyleft; also needs a purchased GTA IV. Nothing read for reuse. | none | rejected |
| 11 | delirium-physics | GPL-3.0 | rejected (licence and provenance) | README: reverse-engineered from GTA IV's program code, needs the game. Improperly derived; no principles taken. | none | rejected |
| 12 | SUMO | EPL-2.0 | independently implemented technique | Public car-following (IDM), junction priority, signal phases. CORE already has IDM in `city/traffic.js`; SUMO informs signals and lane changing. | planned: `src/core/city/traffic.js` | planned |
| 13 | CARLA | MIT (code) | architectural reference | Traffic Manager behaviour and pedestrian crossing logic. Native sim, not embedded. | planned | planned |
| 14-17, 20 | Solmar Heist, Solara, Neon Harbor, Vesper Bay, Neon Bay | MIT | benchmark comparison | Compared against CORE per subsystem in slice 4+. NEON BAY (plain JS, Pacejka tyres, ABS) is the closest for vehicle comparison. | none yet | not yet compared |
| 18, 19, 21 | GTA VI Web Multiplayer, Mini GTA 6, OpenWorld | none found | architectural reference only | No licence. | none | reference only |

## What CORE already has (the baseline to beat)

| Subsystem | Current CORE implementation | Known gap for LEVIATHAN |
|---|---|---|
| Traffic | `src/core/traffic.js` (physical cars, `AiDriver`, left-hand, overtaking, panic braking); `src/core/city/traffic.js` (IDM, junction tokens, pure sim) | No signals, no lane changes except overtaking, no parking, no event propagation |
| Pedestrians | `src/core/city/pedestrians.js`, `crowd.js`, `people.js`, `citylife.js`, `stream/*` | No crossing/waiting, no reaction to disturbances, no memory |
| Vehicles | `vehicle.js` (Rapier raycast car), `handling.js` (layered profiles, one `drive.arcade` profile) | One handling class; sports/sedan/taxi/van/truck not differentiated |
| Character physics | `src/core/soma/` (balance, fall, rig), `hitphys.js` | Narrow reaction variety (to be measured) |
| Navigation | `navmesh.js` (Recast), `navgrid.js`, `navwalk.js` | Dynamic obstacles/crowds for the city |
| World | `projects/templates/open-world/*`, `data/world/za/capetown` (22,540 buildings, 120 tiles) | No interiors beyond one shop; sparse OSM building detail |
| Audio | `ui/sound.js`, `src/core/synthaudio.js` | Not yet assessed |

## Not yet done (said plainly)

No baseline frame times, no screenshots, no acceptance tests A to K have been run. Section 03 candidates are listed in `references/research/additional-candidates.md`; none fetched. Gaussian-Splat-Lite not acquired.
