# HUMAN programme

Baseline: `fdce5ea` (see `docs/human/BASELINE`). Branch `human-programme`. Baseline `node tools/sim-test.mjs`: 5 ok.

## Shared runtime (`src/hx/`)
| Module | What it does | Status |
|---|---|---|
| `env.js` | Environment field in SI units: gravity, wind (base, gust, divergence-free curl turbulence), rain, dust, temperature, evaporation | Implemented, tested via hair tests |
| `groom.js` | Persistent hair identity: follicles bound to base-mesh triangles, ordered by farthest-point sampling so quality changes keep the same strands. Natural types (straight, wavy, curly, coily), pigment (Chiang 2016 absorption), hairline, whorl. Barber operations: cut, trim, shave, grow, fade, line cut, style, tie. Haircut and beard presets work by changing one identity's length field. Beard regions. Compact save format | Implemented, tested |
| `strands.js` | Strand solver v2: global and local shape matching (TressFX-style transported frames), DFTL inextensibility, wind drag, wetness mass, friction, tie pins, inertia scale, follower binding with clumping and coils | Implemented, tested |
| `surface.js` | Skin condition marks in UV space (bruise stages, redness, pressure, scar, blemish, tan) plus sweat, wet, dirt and dust fields; overlay layer sharing the body geometry | Core tested; the THREE layer has not been run in a browser |
| `physiology.js` | Exertion, fatigue, heart rate, breathing, sweat and slump (a game model) | Tested |
| `composition.js` | Energy balance (Mifflin–St Jeor, Forbes partitioning) mapped to MakeHuman macros | Tested. Known issue: about 44 % of a deficit comes off lean mass, which is high |
| `deform.js` | Muscle activation (12 groups) and joint correctives as a bind-space vertex displacement | Shader compiles in the browser and the displacement was measured. Not yet visually validated |
| `joints.js` | Anatomical degrees of freedom and limits; forearm twist distribution | Tested; directions checked on the rig |
| `gaze.js`, `face.js` | Saccades (main sequence), blinks, vergence, Moon–Spencer pupil; FACS AU layer over the 16 morphs | Tested. Mouth morphs are symmetric only, because the asset has no left/right mouth morphs |

## Tests
`node tools/hx-test-hair.mjs` 7 ok, `node tools/hx-test-motor.mjs` 8 ok, `node tools/hx-test-state.mjs` 7 ok.
Hair cost in node on the dev machine: 96 guides × 12 points take about 2.4 ms per frame; 2400 followers take about 16 ms, which is too slow and needs a GPU or worker version.

## HUMAN lab (`human.html`, `src/hx/lab.js`)
Loads the real character (female identity Defined, asymmetry, CC0 casual suit) and runs everything live:
- **Groom**: 2,600 follicle strands (1,300 on mobile) driven by 128 simulated guides (72 on mobile). A GPU pass draws each strand two more times with a small offset to add density at no CPU cost. Eleven haircuts, four natural hair types, grow 30 days, and male beards (kinematic). The scalp darkens from the length field.
- **Hair material**: Kajiya-Kay diffuse, a shifted R highlight and a tinted TRT highlight, TT transmission, root occlusion and wet response, in a custom ShaderMaterial.
- **Living stance**: contrapposto with eased weight shifts every 7 to 16 s, pelvis drop, a bent free knee, breathing in the spine and clavicles from `physiology.js`, and quiet-standing sway. All of it goes through `joints.js`, so joint limits apply.
- **Face and eyes**: `gaze.js` saccades, blinks and vergence toward the camera, the head following the gaze, and `face.js` AUs (lips slightly parted).
- **Body**: `deform.js` correctives on the body and garments, with a Flex muscles button.
- **Environment**: wind (gusts and turbulence), gravity and wetness sliders feed the solver.

Visually checked in the desktop browser pane (800×600): portrait, profile and body views, long hair and ponytail. The browser pane measured 35 to 47 fps, with hair at 14 to 27 ms on the CPU, which is the bottleneck. Not yet profiled on a real phone.

## Not done yet (next priorities)
1. Move follower generation to a worker or to the GPU. Hair costs 14 to 27 ms of CPU per frame.
2. Hair shadows, strand self-shadowing, and a scalp-hair blend at the hairline.
3. Upgrade the `cloth-sim.js` XPBD solver (accumulated lambdas, fabric profiles); an authored jacket.
4. `.n0character` v3 `human` block (identity, groom, surface, composition) with a v2 migration.
5. Mocap locomotion (blocked: no licensed motion data in the repo yet), scan-derived anatomy, and eye geometry.
6. Visual validation and profiling on real phones.
