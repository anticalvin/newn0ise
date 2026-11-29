# AFTER HOURS integration — status (branch `after-hours`)

Partial integration. Built on the unified Core runtime (entity registry, Rapier, interaction runtime); no separate simulation runtime added.

## Done and exercised in headless Chrome (SwiftShader, so no meaningful frame times)
- District compiler: `districtgen.js`, `boxbatch.js`, `prefabs/district.js` (building, road, junction, slab, promenade, streetline, scatter, room, tower, cluster) as editable entities rendered as instanced material groups. `flmaterials.js` extracted unchanged from FIRST LIGHT.
- Cars: `carmodel.js` (coupe / compact / utility, wheel arches, anchors), rewritten `vehicle.js` (torque curve, 6-speed auto, RWD/FWD/AWD, speed-sensitive steering, handbrake, wet grip), `vehicle.car` prefab with `model` param and `enter` affordance.
- Seats: `vehicleseat.js` enter/exit with clearance queries; entry verified, car drove to ~16 m/s in 4 s.
- `weather.js`, `lightpool.js` wired into the main loop (not yet visually reviewed).
- `interactx.js`: `enter`, `call`, `ride`, `sleep`, `toggle`, `slide` affordance types (registered; only `enter` exercised).
- `npm run check:cycles` passes.

## Not done
Exit not tested; gearing looks too short (gear 1 at 16 m/s); car body/glass look needs work (greenhouse reads thin in the screenshot); camera/screenshot harness for orbit shots; elevator, race system and AI drivers, smartphone/device framework, game save, the package→project build tool and the After Hours project itself, editor save/reopen and standalone-player tests, `test:core` and bundle checks, OSS technology evaluation with verified licences, frame-time measurements on real GPU.
