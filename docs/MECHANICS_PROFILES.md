# Shared mechanics: versioned handling profiles

One braking/accel/grip/steering/top-speed setting, read by every vehicle in every route. Code: `src/core/handling.js`.

## Layers (later wins, each field remembers where it came from)
1. **engine** default (all 1.0)
2. **shared profile** (`drive.default` v1, `drive.arcade` v1). A profile is versioned; arcade vs sim is a profile, not a fork.
3. **project override** (`mechanics.set scope:project`)
4. **object override** (`mechanics.set scope:object id:<vehicle id>`)

`mechanics.get` returns resolved values plus `source` per field (`engine|profile|project|object`), per-object overrides, and live car rows (suspension travel, input owner). `mechanics.pin` pins a project to a profile version so a newer shared version does not move it. `mechanics.set` and `mechanics.pin` are undoable through the command gateway. Ranges are validated (out-of-range and unknown fields are refused). Layers save with the scene (`mechanics`) and an older scene with no `mechanics` loads as defaults.

## Who reads it
- Level car (`src/core/vehicle.js`, Rapier tyres): grip, steering, accel, brake torque, and braking also scales tyre braking grip (torque alone is already above the grip limit, so it would change nothing).
- Streamed route car (`projects/templates/open-world/vehicle.js`, kinematic arcade): top speed, throttle accel, brake and reverse decel, steering. Object id `open-world.car`.

The two dynamics models stay separate; only the numbers are shared.

## Tests
`node tools/core-smoke.mjs mechanics:` (4 tests). Braking 2 shortens stops by more than 20% in the level car and more than 35% in the streamed car, with no scene entity edited, and undo restores both. An object override changes one car only. Regressions run: `vehicles:`, `motion:`, `aim:` all ok.

## Not done (honest gaps)
- No Mechanics & Physics workspace panel yet; everything is reachable through `mechanics.*` commands only.
- Landing/contact and cage-scoring rules are not yet profile fields (only vehicle handling is). Cage scoring is untouched, so unrelated games are unaffected by construction, not by a test.
- Streamed-route collision/dynamics migration remains Planned.
- The MMA cage-to-home fixture does not exist in this checkout, so only older level (vehicles) and streamed car have baselines.
- Headless swiftshader only: no 60 FPS numbers on named hardware, nothing on a real controller or phone, no clips.

## Follow-up: workspace, contact fields, measurements
- **Workspace panel** (`src/core/mechpanel.js`, F8 or `mechanics.panel`): sections Vehicles and Character and contact; each row shows value, source badge (engine/profile/project/object/tweak), reset, and pin/unpin of the profile version. Edits go through `mechanics.set`, so they undo. **Play tweak** rows sit on top of every layer, are never saved or undoable, and stay until Apply (moves them to the project) or Discard. Screenshot: `docs/mechanics/panel.png`.
- **Landing and contact** are now shared fields in `contact.default`: `landing` scales the hard-landing roll threshold (actor), `contactSpeed` scales the prop-hit damage speed (combat). The test covers resolve/source/range/undo and that combat reads the shared value; it does not assert a changed in-game roll or hit.
- **Frame times** (`node tools/bench.mjs`, 12 s flythrough, headless Chrome 158 with the real GPU on a MacBook Pro M2, 8 GB, 1280x720, vsync-capped at 60 Hz). This branch against origin/main:

  | scene | build | p50 ms | p95 | p99 | longest stall |
  |---|---|---|---|---|---|
  | open-world | this | 16.7 | 18.3 | 18.6 | 32.4 |
  | open-world | main | 16.7 | 18.3 | 18.7 | 52.6 |
  | horde | this | 16.6 | 18.2 | 18.5 | 18.8 |
  | horde | main | 16.7 | 18.2 | 18.6 | 26.4 |

  Numbers in `docs/bench/engine-update-m2` and `docs/bench/main-m2`. Both are capped at 60 Hz, so they show no regression, not headroom. These scenes are not driving or direction scenes.
- **Clips**: `node tools/clips.mjs` records the same scripted run (3 s throttle then full brake) with braking 1 and braking 2: `docs/clips/brake-1.gif`, `brake-2.gif` (about 12 fps screenshots, 480x270). ffmpeg on this Mac is broken (missing libx265), so they are GIFs, not mp4.
- Still not done: nothing on a real controller or phone; cage scoring is not a profile field; streamed-route collision migration Planned; the MMA cage-to-home fixture is missing here.
