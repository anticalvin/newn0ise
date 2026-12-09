# SOMA: procedural character behaviour (prototype, slice 1)

Our own Euphoria-inspired layer: a simplified physical skeleton under the visual rig, driven by torque PD, with a balance controller on top. Code: `src/core/soma/` (`rig.js`, `balance.js`). Test: `npm run test:soma` (node, headless Rapier 0.14, no rendering, about 4 minutes).
It is a prototype that is **not wired into Core's character, camera or any scene yet** and is not shown on screen.

## What exists (verified by the test)
- `bodyDef({height, mass})`: segment sizes and masses from two numbers (anthropometric fractions, approximate).
- `SomaRig`: 10 rigid bodies (pelvis, torso, head, thighs, shins, feet), spherical hips, ankles, spine and neck, hinged knees with limits, parts collide with the ground only. Joint control is ours (Rapier JS has no spherical motors): a PD torque toward a world-space target orientation using the quaternion error, equal and opposite on child and parent, clamped per joint. No outside force holds the body up.
- `Balance`: centre of mass, capture point, support rectangle from the feet, an ankle strategy (each stance foot places its centre of pressure inside its own sole, load split by where the total lies between the feet), and a recovery step planner with two-bone leg IK and a swing arc.
- Measured: it stands 5 s with no drift, and it recovers from a 5 N·s torso push (about 0.07 m/s) in all 8 directions; with the controller off, every push topples it (a stiff body on free ankles is an inverted pendulum). At 10 N·s it recovers 4 of 8 directions, at 15 and 20 N·s 1 of 8, at 30 N·s none.

## Assisted mode (added after review; NOT physical)
`new Balance(rig, { assist: 0.25 })` adds a bounded outside horizontal force on pelvis and torso that pulls the capture point back toward the support, capped at 0.25 body weight (the virtual-force helper common in game ragdolls). Measured: 20 N·s recovers 8/8 directions, 40 N·s 5/8, 60 N·s 4/8, 80 N·s 3/8. It is off by default and the tests report it separately; **unassisted recovery is unchanged and still fails the gate**. Raising joint torque limits made the unassisted result worse (tried).

## Honest limits and fudges
- **The gate "responds physically to disturbances and recovers" is NOT met.** Only very light pushes are absorbed. Recovery steps are triggered and the swing foot follows its target, but the stance leg then buckles and the step does not catch the fall. Falling is uncontrolled; there is no get-up.
- Stabilisers that a reader should know about: every part has a rotational inertia floor (0.25 kg m^2 scaled by body size, extra inertia only) and strong angular damping, because explicit torque control of real foot and shin inertias is unstable at a useful stiffness. The solver runs at 480 Hz. These make the limbs sluggish compared with real ones.
- No arms, no hands, no spine bend beyond a ball joint, no fatigue, no slopes or stairs, no contact reactions, no locomotion (walking), no integration with the authored animation rig or `character motion service`. Hip rotation is unlimited in the step IK.
- Not benchmarked against Jolt. No measurement on any device.

## Next
Fix stance-leg stiffness during a step (hip and knee torque limits, knee limit softness), a lateral hip strategy, then a bigger test: sustained walking driven by the capture point, slopes, a kerb trip, a shove from a character.

## Gameplay integration

Core's authored-scene runtime now uses the physical rig for hard vehicle impacts on nearby actors. Gameplay enables the optional shoulder and elbow joints, matches the actor's pose briefly, then lets the rig fall in the active scene's Rapier world. Recovery samples the ground and chooses a front or back get-up from the landing orientation. The original standing balance tests continue to run against the prototype defaults. Continuous upright physical locomotion and contact-aware bracing remain future work.
