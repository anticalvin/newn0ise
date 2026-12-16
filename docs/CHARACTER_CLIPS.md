# Character clips (Project Ascension, slice 2)

Real, licensed animation clips now drive the procedural 16-bone rig's locomotion. The procedural gait stays as the A/B baseline and the fallback when the clip library has not loaded.

## Source and licence
Quaternius Universal Animation Library (standard, free), **CC0 1.0**, from the mirror `J-Ponzo/gltf-universal-animation-library` at commit `e24c23c`. Licence copy: `licenses/quaternius-ual/LICENSE`. The source gltf is not in the repo; `tools/clips/bake-ual.mjs` reads it from `~/.cache/n0ise/ual/` and writes `assets/core/clips/ual.json` (27 clips, 295 KB), loaded once at start.

## How it works
- **Offline bake** (`tools/clips/bake-ual.mjs`): torso and head by world-rotation delta from the bind pose; arms and legs by segment world direction (swing only); foot pitch only; hips height scaled by leg-length ratio; root motion removed. Output is Euler tracks in the rig's own convention. Native speed per clip is the median backward velocity of the planted foot.
- **Runtime** (`src/core/clipanim.js`, `ClipLoco`): one shared gait phase blended idle, walk, jog, sprint by speed; crouch idle and walk; jump start, loop, land; swim idle and forward; backward movement plays the phase in reverse. Playback rate is the actor speed over the clip's native speed, clamped to 0.55 to 1.5. Footstep events come from the clip's strike phases and call the existing `onStep(side)`.
- **Character overlay** (`src/core/character.js`): the clip pose replaces the legs, torso and hips; arms keep the procedural weight so combat, weapons and actions still layer on top. NaturalMotion balance and smoothing still run after.
- **Crouch**: hold Ctrl in Play (`intent.crouch`); the actor halves its speed cap and the clip set switches to crouch.
- **Switch**: `character.clips {on}` turns the clip gait on or off live.

## Status
| Item | Status |
|---|---|
| Walk, jog, sprint, idle blend on one phase | Working and tested |
| Crouch idle and walk | Working and tested (pose finite and bounded; looks right in the contact sheet) |
| Jump start, loop, land and swim | Working but limited (not tuned against landing impact) |
| Foot slip | Measured, see below |
| Footstep events from clip strike phases | Working and tested |
| Sit, driving, interact, pick up, hit, death, pistol, punch clips | Baked into the library, not wired to gameplay |
| Turn in place, strafe, mantle, climb | Planned |
| Foot IK and pelvis adjustment on slopes | Planned (NaturalMotion balance only) |
| Hand IK | Planned |
| Universal character descriptor (one JSON that drives any humanoid) | Planned |

## Measured foot slip
Same harness, planted-foot drift in m/s while the character moves at the given speed (software GL browser run; `node tools/core-smoke.mjs clips:`):

| speed | 0.9 | 1.4 | 1.7 | 2.2 | 3.0 | 3.6 | 4.5 | 6.2 |
|---|---|---|---|---|---|---|---|---|
| clip | 0.18 | 0.25 | 0.34 | 0.26 | 0.24 | 0.20 | 0.24 | 0.62 |
| procedural | 0.72 | 1.31 | 1.72 | 2.01 | 2.59 | 3.04 | 3.67 | 4.69 |

The procedural column is large because that gait is not designed around a foot-plant measure, so treat it as "the same measurement on the old system", not a claim about animation quality. The clip column is roughly 10 to 20 percent of speed, with the sprint case worst at 6.2 m/s, where the rate clamp (1.5) is reached. The smoke test asserts clip slip at most `max(0.35, 0.25 x speed)`. No real device was used.

## Tests
- `node --test tools/clipanim-test.mjs` (5 pure node tests: clips present, finite bounded poses, determinism, blend continuity, alternating footsteps).
- `node tools/core-smoke.mjs clips:` (3 browser tests).
- `node tools/clip-shots.mjs` regenerates `docs/ascension/clips/states-side.png`.

## Known limits
Clips are retargeted by direction, so limb twist and finger poses are not carried over. Sprint beyond about 7 m/s stretches the stride. Legs follow the clip, not the terrain.

See also `docs/CHARACTER_POSES_HAIR.md` for the Normal pose, the pose library and Living hair on the Character page.
