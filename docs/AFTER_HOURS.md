# AFTER HOURS: status (branch `after-hours-demo`)

A night-in-the-rain driving demo on the unified Core runtime: entity registry, Rapier, the interaction runtime and the rules interpreter. No separate simulation. Page: `after-hours.html`; project: `projects/after-hours` (also in the Projects tab). Blank level is unchanged apart from the engine improvements below.

## Works (each has a test in `tools/core-smoke-afterhours.mjs` unless marked "seen")
- **Driving.** Rapier ray-cast car with a six-speed automatic (shift points near 53, 85 and 115 km/h), torque cap from traction, handbrake slide, wet grip. Two real bugs fixed: forces added with `addForce` persist in Rapier, so drag accumulated into a brake and the car stalled near 60 km/h; and a camera-shake call on the wrong object crashed on any hard impact. Enter, drive, brake and exit run through the seat contract (`level:` and `afterhours:` tests).
- **Cars.** Coupe rebuilt: sloped nose, tail, roof panel and pillars between the glass corners, door shut lines, handles, mirrors on stalks, skirts, splitter, spoiler. The other two bodies use the same builder but were only seen in passing.
- **Effects.** `drivefx.js`: skid marks (fading ribbon), wet-road spray, tyre squeal and road roar and wind through the audio bus (the engine voice is the existing `fx.engine`), HUD with real speed, gear, rev bar and the world clock. Seen in screenshots; the sounds were not listened to (headless).
- **Night look** (`nightlook.js`, `look.set`): baked city reflection map, bloom through the composer, headlights after dusk, visible beams that brighten in rain. Off by default.
- **Opening.** Player spawns on the pavement beside the coupe (the package spawned inside a room). `intro.set` / `intro.play`: a camera fly-through that any key or tap skips, then control returns.
- **Residence** (`prefabs/home.js`, `lift.js`): garage with a roller shutter, a lift whose landing doors are solid unless the cabin is there, a penthouse with bed (sleep advances the clock to morning), television (toggle with light), wardrobe (hinged door), sofa (sit). The rider is held to the cabin floor while it moves. Affordances `ride` and `call` follow the cabin (`of`).
- **Racing** (`prefabs/race.js`, `race.js`, `aidriver.js`): `race.gate` and `logic.race` are editable entities; ordered checkpoints with a direction check, countdown on a grid, laps, wrong-way warning, reset to the last checkpoint (R), results, one reward per race (single claim, kept in the game save), minimap and position HUD. AI drivers write the same `{thr, str, brk, hb}` to the same Car class. Circuit: 14 gates round the block, 3 AI cars, 2 laps (AI laps seen at about 15 s).
- **Smartphone** (`device.js`, `phone.js`): a mesh held in the right hand (grip, thumb, screen and lens anchors, arm pose), raised to a close shoulder camera; taps are ray-cast onto the screen. Apps: Messages, Map, Music (three generated tracks), Weather, Wallet (buy vehicles), Camera (full-screen viewfinder that saves a still). O opens it; a button does for touch.
- **Game save** (`gamesave.js`): wallet, vehicles owned and odometers, messages, photo count, music, race rewards and best laps. Separate from authoring data; Play and Stop never touch it.
- **Editor and export.** Everything above is an ordinary entity: the test loads the project, moves a gate, undoes it, saves and reopens the scene, plays (lift, television, shutter, purchase) and stops, and compares the records byte for byte; it then builds the standalone player and checks it carries the project.
- Also fixed on the way: Play now refreshes entity colliders (the district was not solid in the page); Stop resets sliding parts, toggles and the lift.

## Does not work or is not done
- No frame-time numbers: this machine only has SwiftShader (about 5 fps), which is a floor, not a measurement. Nothing was profiled on a real GPU.
- No screen-space reflections or puddle geometry: wet roads reflect the baked map and lamps. Puddle ripples were not built. No volumetric fog; headlight beams are additive cones.
- Neon signs: none built. Bloom lights the lamp heads and windows only.
- The two other cars were not visually reviewed after the rebuild; the phone Camera app was not exercised end to end (shutter, thumbnail); Map zoom buttons and Music playback were not exercised.
- The AI driver is pure pursuit: it takes 90 degree junctions slowly and the heavy utility car trails the others. No traffic, no pit logic, no rubber-banding.
- Character: no get-in, sleep, sit or lift animations beyond held poses; the phone grip is a pose, not finger IK.
- The player-driven racing line was tested only with a scripted driver on the test circuit, not by a person.
- The full `npm run test:core` was not completed (about 230 tests at software-GL speed; stopped after 18). Instead these groups were run on the final build: level, entities, store, ui, rules, interact, npc, first light, character, living, arena, afterhours, world. All pass except the known `world: ocean reuses Core water` height mismatch, which predates this work. `check:cycles`, `check:projects` pass; the bundle is rebuilt and committed.
- Neon signs exist (`district.neon`, 7 along the street) but were seen in one screenshot only.

## Open-source evaluation (versions from `npm view` on 2026-11-30; only the registry's licence field was read, no tarball was inspected)
| Library | Version | Licence | Decision |
|---|---|---|---|
| three-mesh-bvh | 0.10.0 | MIT | Not adopted. Measured: an editor pick over the whole district costs 0.31 ms. No gain. |
| three.quarks | 0.18.0 | MIT | Not adopted. The spray is one `Points` draw with 260 sprites; a particle system would add bytes and nothing visible. |
| meshoptimizer | 1.3.0 | MIT | Not adopted. All geometry is procedural; there are no GLBs to compress. |
| glTF Transform | 4.5.1 | MIT | Not adopted. An offline tool for imported assets; there are none here. |
| ambientCG, Poly Haven | n/a | CC0 | Not adopted for this demo. Core already has a Poly Haven browser (`OPEN_SOURCE_INTEGRATION.md`); road textures would add downloads and the reflection map already carries the wet look. |
