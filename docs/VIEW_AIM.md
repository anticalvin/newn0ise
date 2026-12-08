# View, hands and aim

One aim solution (`src/core/aimview.js`, `app.aimv`) drives the camera, the reticle, the character pose and the shot.

| Thing | Behaviour | Status |
|---|---|---|
| First person | A view, not a loadout. `shooter.enter({})` and `V` never equip. It keeps what third person held (same item, same magazine) and hands it back on exit. Only `enter({equip})` or a project loadout (`plan.mode:'fps'`) arms you. `X` holsters. | Working |
| Hands | `src/core/fphands.js`: procedural hands and forearms for idle, walk bob, interact reach (F), mantle (reads `player.state === 'mantle'`, used by batch 2), equip / unequip lift, reload, grips. Skin and sleeve colours come from `player.character.mats`; unknown rigs get a neutral grey pair. | Working (colour-matched, not a skinned mesh of the custom character) |
| Aim states | Hold Aim = over-the-shoulder (boom pulls in, camera offsets right, look range opens above the horizon, upper-body pitch). Double-tap Aim (320 ms) = sight view (first person, scoped by profile). Tap Aim, the sight key or Esc = back to where you came from. | Working |
| Aim inputs | Mouse: right button, pointer lock when armed (no floating cursor; menus release it). Pad: LT aims, RT fires. Touch: Aim button. Sight key defaults to `Z`; `app.aimv.setKey('KeyN')` or `app.aimv.listen = true` rebinds it (saved in `n0.keys.sight`). | Working in headless Chrome; real controller and phone not yet tested |
| Sensitivity | One table, `SENS` in aimview.js (hip 1, shoulder 0.8, sight 0.55 of 0.0022 rad/px), used by mouse and stick. | Working |
| Wall check | `probeWall()` casts from the shoulder along the aim; above 0.6 the item lowers (viewmodel pull-in, third-person arms drop), the reticle dims and fire is refused. | Working |
| Reticles | `RETICLES`: pistol and repeater = compact three-mark, shotgun and SMG = spread circle, rifle = scoped overlay in sight view. Hip fire is smaller and fainter. | Working |
| Props | The bundled Kenney Starter Kit blaster and repeater (MIT, `assets/core/kenney/LICENSE.md`) replace the box stand-in on the third-person hand. They are stylised, not polished. | Approximated: better props still needed |

Tests: `node tools/core-smoke.mjs aim:`. Screenshots and frame times: `node tools/aim-shots.mjs <outDir> <level>`.
