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
