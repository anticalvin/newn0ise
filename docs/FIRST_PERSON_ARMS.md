# First-person arms and held guns (Project Ascension, slice 3)

Built on the real CC0 gun models from PR #163 and the clip system from PR #165.

## What changed
- **First person uses the player's own character.** `src/core/fparms.js` clones the skinned builder body (the Character page: MakeHuman mesh, 163 bones, the sent look or the reference look), keeps only the triangles whose vertices belong to the shoulder, arm, wrist and finger bones (body skin and clothes alike, so sleeves and skin tone come through), and poses it in the viewmodel scene. The torso, head and legs are never drawn. If the template is missing or a bone cannot be found, the capsule arms from `fphands.js` stay as the fallback.
- **Joints.** Two-bone IK from a shoulder anchor behind the camera to the grip frame `fphands.js` computes (weapon grips, reload hand frames, interact, mantle). The upper arm and forearm are aimed (swing only), the elbow bends toward a pole below and outside, and the wrist takes the grip frame's orientation with the correct chirality for each hand. The arm is scaled so its measured length equals the solver's. The whole body is moved rigidly behind the camera, never a single bone, so vertices shared with the torso do not stretch.
- **Fingers** curl about the hand's own across axis toward the palm (thumb separately), driven by the grip weight. While holding, the palm is backed off 3.2 cm from the grip axis so the fingers wrap the grip instead of passing through it.
- **Third person.** The skinned hand now follows the procedural weapon hand (`hand.L/R` take the full rotation in `rigimport.js`) and its fingers curl (relaxed 0.3, closed 0.92 while a gun or guard is held). A bug that hid the gun in third person whenever a skinned body was worn is fixed: the weapon hand is itself a mesh, and hiding it hid the gun hanging off it (`Character.keepGunHandVisible`).
- **Third-person arms reach the gun.** `rigimport.js` now solves the skinned arm with two-bone IK to the procedural hand (where the gun sits), using this skeleton's own bone lengths and the block figure's elbow side as the pole, instead of copying segment directions. The shoulder bone follows 30% of the arm's swing so sleeves no longer collapse when an arm lifts.
- **Clips wired to gameplay.** Sit plays `Sitting_Enter` then the seated idle loop; the front hit reaction plays `Hit_Chest`. Everything else (punches, kicks, blocks, down, get up, dodge) stays hand-keyed because those timings are hit windows or physics. See `ACTION_CLIPS` in `character.js`.

## Status
| Item | Status |
|---|---|
| FP arms from the skinned character, jointed, on pistol/rifle/shotgun grips | Working and tested (screenshots, `weapons:` suite, numeric hand metrics) |
| FP finger wrap on every gun, left and right hand | Working but limited (pistol checked closely, other guns spot-checked) |
| TP skinned hand follows the weapon, fingers curl, gun visible | Working and tested (screenshots) |
| Sit and front-hit clips | Working and tested (`clips:`), sit not yet checked on a real chair in Play |
| Death, roll, interact, pick up, driving clips | Implemented but unverified in gameplay: baked, not wired (combat/physics own those poses) |
| TP arms reach the gun with real bone lengths, clean sleeves | Working and tested (pistol screenshots back/side/front; other guns not individually viewed) |
| Skinned arms on phone | Experimental: not screenshotted on a real device |
| Shoulder seam on sleeves | Known limit: visible only from a debug camera, not from the eye |

## Tests and shots
- `node tools/core-smoke.mjs weapons:` (the arm test still asserts the capsule arms exist, as the fallback).
- `node tools/fp-shots.mjs [outDir] [ids]` first-person shots plus debug views from the side, top and behind; `node tools/tp-shots.mjs` third person; images in `docs/ascension/fp` and `docs/ascension/tp`. Software GL runs at 1 to 5 fps, so the viewmodel is stepped by hand before each shot.
- `S.skinArms.metrics()` returns the posed wrist, palm normal and finger curl per hand.
