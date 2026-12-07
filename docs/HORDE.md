# Horde

Round survival on the Core engine. Open it from the XMB (Horde, or Horde third person) or `core.html?start=horde` / `?start=horde-tps`. Add `?q=low|med|high` to force a quality preset, `?hero=0` to skip skinned characters.

## Controls
| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD | left stick | floating stick |
| Look | mouse | right stick | look pad |
| Fire / ADS | LMB / RMB | RT / LT | buttons |
| Reload, interact, swap, melee | R, E, Q or 1/2, V | X, Y, bumper, B | buttons |
| View, shoulder | C, X | stick click | buttons |

## Architecture
`createHordeHost` owns the loop (`app.horde.update`), its own scene and camera, and input via `app.session.enter('horde')`. `HordeGame.tick(dt)` runs movement, weapon, zombies, wave spawn, interaction, power-ups, box. The engine modules are listed in `ENGINE_MAP.md`. Commands: `horde.*`.

## Working
Rounds with escalating count and health, breaks, points, game over and restart; zombies spawn, path through a flow field, tear boards, wind up and strike; zone damage (head 2.5x), limb loss and crawlers; gun with magazine, reserve, reload (per shell for shotguns), ADS, recoil, spread, flash, shells, hit markers; second slot, wall-buys, mystery box, power-ups; first-person view model with sway, bob, sprint and reload poses; third-person over-the-shoulder with shoulder swap, cover, aim zoom; spatial audio; HUD fits 390 px; touch, keyboard, gamepad.

## Approximated
Zombies are instanced rigid parts, not vertex skinned. Heroes (skinned) are a small near pool with a hand-tuned bone map. Guns and audio are procedural. Nav is one agent size. Cover is simple. Falls are animations, not ragdolls. The mystery box does not move. No doors or zones.

## Planned
Ray gun, more maps, rebinding, Rapier ragdoll, LOD for heroes, weapon/vehicle unification.

## Measured
`node tools/horde-shots.mjs --fps` writes `tools/out/horde-fps.json`. Headless Chrome on software GL (SwiftShader): about 13 fps first person and 16 fps third person at 390 px, about 2 fps at 1440 px with the post stack (the desktop draw-call figure is just the final composer pass). That is a floor, not a phone number. A real mid-range phone was not available and has not been measured. Instancing keeps the crowd at 14 draw calls.

## Not verified
Real phone FPS, real gamepad and touch hardware (synthetic events only), audible output, heroes under the smoke suite.
