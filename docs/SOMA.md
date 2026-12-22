# SOMA / 03 · Character physics proving ground

**Experimental, opt-in.** Serve the checkout with `python3 -m http.server 8000`, then open [SOMA / 03](http://localhost:8000/soma.html), or choose **Core → Create → SOMA / 03**. The link starts `core.html?start=soma`. The project uses Core's Blank runtime, player model, training actors, input, camera, motion, collision controller, Rapier world and shared SOMA falls. The page only redirects.

## First run

1. In Player, use WASD or the touch stick. Shift sprints, Z walks, Space jumps. Drag to orbit. Cycle **You ›** to control a training subject. The selected subject also receives Push, Fall, Brace and profile changes.
2. Select Shuttle and watch the riders. Try Push while moving, then Brace and repeat. Try Lift, jump off, climb the stairs or ramp, and push the loose crates. Reset rebuilds Play from the editable scene, including the original profiles.
3. Operator starts manual deck control with WASD or the stick. Hold brakes the deck. Surge runs a three-second disturbance. Observer follows the selected subject while the simulation continues. Drag and zoom to inspect. The dummies react and return toward home off deck. They do not plan an obstacle course.
4. Trace shows limb lines and the estimated capture point while upright, then physical joint links during falls. It also opens the profile and grip controls. Use quarter speed, Pause and +1 to inspect a response. Collapse the panel with −.
5. Use **Edit** explicitly. Save from the Core menu, reopen the project and press Play. The lab activates on a `spawn.player` tagged `soma-03`. The operator controls a `build.platform` tagged `soma-deck`. Size, travel and period are ordinary platform parameters. Keep one tagged deck and one spawn. Actor tags `soma-light` and `soma-heavy` select alternate starting profiles. The source of the seed is `tools/soma-course.mjs`. Regenerate with `node tools/projects-index.mjs`.

## Commands

From any Core scene, open the editable seed with `await n0.exec({cmd:'project.open',id:'soma-03'})` and issue `n0.exec({cmd:'level.play'})`. Wait for physics readiness. The panel and tests use the same command handlers.

```js
const control = (action,value,subject=0) => n0.exec({cmd:'soma.control',action,value,subject});
control('reset');
control('rate',0);
control('step',60);
control('deck','shuttle');
const trial = control('step',180);
console.log(JSON.stringify(trial));
control('profile',{version:1,mass:78,grip:.8,reach:.6,response:.22},1);
control('push',120,1);
control('step',30);
console.log(n0.exec({cmd:'soma.state'}));
control('rate',1);
```

| Action | Value |
|---|---|
| mode / select | player, operator or observer / give subject index in `subject`, 0 for the original player |
| deck | hold, drive, shuttle, lift, surge |
| intent | World-space {x,z,run} with components in [−1,1], null to release |
| push / fall / brace | Impulse magnitude 0–400 with optional top-level x,z direction / release into a fall / boolean |
| profile | regular, light, heavy or v1 JSON. Mass 40–130 kg, grip .1–1.5, reach .3–1 m, response .1–.5 s. Runtime edits last until Stop or Reset. |
| rate / step | 0, .25 or 1 / 1–600 fixed ticks while paused |
| debug / reset | Boolean / rebuild runtime without changing authored entities |

State includes contact normal, support velocity, phase, position, body count, step and recovery counts and time to stand. During falls COM is mass weighted and jointError is the largest angle in radians to the last drive targets, including when drive has ceased. Upright COM is a height estimate. Capture measures disturbance velocity relative to the support, excluding intended gait. A step counts a corrective movement request, not a confirmed foot plant.

## Implementation and scope

- **Working** — collision-checked moving support, per-subject responses, deck-aware get-up, physical falls with the existing 13-body arm rig, front/back recovery and editable trials. The controller sweeps against other geometry and checks the deck under the destination before accepting support. At an edge it returns to the ordinary character controller.
- **Approximated** — the existing capsule and animations lead locomotion. A capture offset derived from the disturbance and deck velocity change requests a bounded step or releases the rig. Grip dissipates slip in that model. Brace uses Core's block pose and increases recovery margin. While descending early in a fall, world-space arm targets turn toward the fall direction through the existing clamped PD motors. This does not establish hand contact. Get-ups are assisted. The deck translates only. Test with a level deck and overhead clearance.
- **Planned** — continuous muscle-driven upright gait, per-foot contact sensing and slip measurement, rotating supports, independent free camera, persistent custom profile editor, full deterministic replay and characterization of penetration and input latency. The test project does not replace other games' controllers or change the Rust backend.

### Reference audit

The supplied SOMA / 03 HTML and verification script use a separate assisted point solver. Its result file describes a Canvas run. The native adapter referenced by the earlier lab brief was absent. No standalone solver was embedded. The support-frame trials, explicit subject selection and disturbance tests were rebuilt against Core.

Delirium's Rust behavior modules, locomotion drive and SDK separate behavior feedback from physics ownership. LEAD advances its bodies, while FOLLOW consumes external state and returns drive requests. Here Core always advances Rapier. The optional response planner reads controller contacts and supplies intentions, then the existing fall service owns the articulated phase. No Delirium code, game data, tuning tables or binaries are distributed.

### Reproduction and measurements

Run `npm ci`, `node tools/build.mjs`, `npm run test:soma`, `npm run test:project soma-03`, and `node tools/core-smoke.mjs "unified: proving-ground:" "fall:"`. Browser tests require Chrome or CHROME set to its path. The SOMA test prints a JSON sample. Numbers below are individual runs, not device performance targets.

- Headless original standing rig at 480 Hz recovered 8/8, 4/8, 1/8, 1/8 and 0/8 unassisted at 5, 10, 15, 20 and 30 N·s. The 20 N·s assisted run recovered 8/8. This is a separate experiment from the hybrid gameplay controller.
- Chrome mobile emulation, 390 × 844, three subjects, 180 fixed ticks. A 3 m shuttle moved each rider 2.9999 m. One sample averaged 0.23 ms per fixed tick excluding rendering. A released player regained control in 1.58 simulated seconds. During a six-second Surge trial each subject fell once and recovered once. These results do not establish physical-phone performance or improvement in the unassisted standing test.

## Original standing prototype

### Headless rig only
- `bodyDef({height, mass})`: segment sizes and masses from two numbers (anthropometric fractions, approximate).
- `SomaRig`: 10 rigid bodies (pelvis, torso, head, thighs, shins, feet), spherical hips, ankles, spine and neck, hinged knees with limits, parts collide with the ground only. Joint control is ours (Rapier JS has no spherical motors): a PD torque toward a world-space target orientation using the quaternion error, equal and opposite on child and parent, clamped per joint. No outside force holds the body up.
- `Balance`: centre of mass, capture point, support rectangle from the feet, an ankle strategy (each stance foot places its centre of pressure inside its own sole, load split by where the total lies between the feet), and a recovery step planner with two-bone leg IK and a swing arc.
- Measured: it stands 5 s with no drift, and it recovers from a 5 N·s torso push (about 0.07 m/s) in all 8 directions; with the controller off, every push topples it (a stiff body on free ankles is an inverted pendulum). At 10 N·s it recovers 4 of 8 directions, at 15 and 20 N·s 1 of 8, at 30 N·s none.

### Assisted mode (added after review; NOT physical)
`new Balance(rig, { assist: 0.25 })` adds a bounded outside horizontal force on pelvis and torso that pulls the capture point back toward the support, capped at 0.25 body weight (the virtual-force helper common in game ragdolls). Measured: 20 N·s recovers 8/8 directions, 40 N·s 5/8, 60 N·s 4/8, 80 N·s 3/8. It is off by default and the tests report it separately; **unassisted recovery is unchanged and still fails the gate**. Raising joint torque limits made the unassisted result worse (tried).

### Honest limits and fudges
- **The gate "responds physically to disturbances and recovers" is NOT met.** Only very light pushes are absorbed. Recovery steps are triggered and the swing foot follows its target, but the stance leg then buckles and the step does not catch the fall. Falling is uncontrolled; there is no get-up.
- Stabilisers that a reader should know about: every part has a rotational inertia floor (0.25 kg m^2 scaled by body size, extra inertia only) and strong angular damping, because explicit torque control of real foot and shin inertias is unstable at a useful stiffness. The solver runs at 480 Hz. These make the limbs sluggish compared with real ones.
- No arms, no hands, no spine bend beyond a ball joint, no fatigue, no slopes or stairs, no contact reactions, no locomotion (walking), no integration with the authored animation rig or `character motion service`. Hip rotation is unlimited in the step IK.
- Not benchmarked against Jolt. No measurement on any device.

## Blank integration

Third-person Blank Play now attaches the same response planner to its player and placed actors. The laboratory controls still require the tagged spawn. Stop removes runtime controllers and equipment. Ordinary hit stun retains horizontal disturbance for a recovery step. Strikes sample target distance and gait phase at commitment. Mantle duration responds to approach speed and ledge height. Carry poses blend a short reach from object height and side. Imported grounded rigs weight procedural limb swing more heavily. The movement system remains a hybrid with clip timing and authored action poses.

Press O or tap the handset while any Core game is running (in the MMA ring, where O is guard, use the button). The view eases to first person with the phone in the hand, the world keeps to itself and only the screen takes input until you put it away with O, Escape or Put away. In a car it opens from the driver's seat. The car panel key is now U. Calls lists up to seven living scene actors. A connected call emits phone.call and leaves a proximity reply in Messages. This is a scripted game interaction without voice or network service. Gallery browses the last eight session photos. Settings previews and stores a ringtone and volume. Tap the home bar to switch apps.

Settings also toggles skating for the original player in Blank and SOMA. The command is `n0.exec({cmd:'soma.skate',enabled:true})`. Steer with the stick or WASD, use Shift for a stronger push, release to coast, hold Block or Control to brake and use Jump to pop. This is a riding prototype with a visual deck and capsule collision. It has no independent wheel physics, grinds or trick scoring. Feet can slip on uneven ground and nonstandard rigs.

## Character motion preview and inspection

Open `character.html` and choose **Test motion**. Orbit the preview and try Walk, Jog, Sprint, Guard and Box. Pause or slow the controller and toggle Skeleton or Mannequin independently. Done or Escape returns to the editable character. **Open Blank** and **Play in SOMA** validate and publish the underlying look, including when the inspection surface is visible. Blank opens in Edit. Press Play to spawn.

The preview runs Core's procedural Character controller on a cloned MakeHuman rig. It does not simulate contacts, move through a scene or load gameplay animation clips. The inspection finish uses the existing fitted skin, clothes and bone transforms. It substitutes ceramic materials and marks the major limb joints. It is neither a separate exported asset nor a change to collision geometry. In Blank or SOMA, use phone Settings → Mannequin once the player model has loaded. Restore outfit or Stop to remove it. Oversized clothing can obscure the joints.

Free arms follow joint directions. When a hand takes a task, the controller blends toward the reach solver using the imported limb lengths. First-person unarmed attacks in Blank use the shared combo and a hand extension envelope over the same contact window. Third-person confirmed hits briefly mark the reticle. Non-knockdown staggers keep their capsule.

Run `node tools/core-smoke.mjs "motion lab:" "character: posture" "chars: the player" "hit: a light" "soma-03:"` to exercise the preview, unarmed strike, builder templates, contact classification, recovery and Play cleanup.

## Gait planner

`src/core/soma/gait.js` plans the feet and the pelvis for every person in Core. It is a kinematic planner driven by the measured root velocity. It is not muscle or torque driven.

- One stride clock runs both legs, half a cycle apart. Cadence, stance share and flight come from speed, so walking keeps a foot down and running leaves the ground between steps.
- A planted foot stays where it landed. The heel peels and the ankle rolls over the ball of the foot, so the leg does not need to stretch.
- The swing foot follows a curve measured from the moving hip, so it keeps up at a sprint.
- The pelvis is a spring with a ceiling set by how far the planted leg reaches. Steps in the floor are smoothed.
- Stopping, turning on the spot and small pushes use separate recovery steps.
- Upper body clips take their phase from the same clock.

`node --test tools/soma-walk-test.mjs` checks foot slip, step regularity, reach, pelvis travel, stairs, stopping and frame rates of 30, 60 and 120 Hz.

**Approximated.** Ground contact is sampled under each foot, not simulated. Feet do not push props. Steep or broken ground can still show a small gap under the toes.
