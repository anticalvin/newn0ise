# Character Motion service

`src/core/charmotion.js` (`actor.cm`, one per actor, the player and every NPC) is the shared traversal and contact service. It sits next to the balance layer (`src/core/motion.js`, `NaturalMotion`): that layer makes the body answer to acceleration and hits; this one decides what is possible.

| Part | Behaviour | Status |
|---|---|---|
| Mantle | Jump into a wall in reach. Probes: wall, top height (low vault <= 1.05 m, higher climb <= 1.75 m, nothing under 0.45 m), walkable top, headroom, wall that keeps going up, landing clearance. Rejects with `no_wall`, `no_top`, `too_high`, `too_low`, `blocked_top`, `no_headroom`, `no_landing` (event `motion.mantle.reject`). Plays rise, hand plant, swing over; control returns on the stand point. | Working, geometry from fixed bodies only |
| Sprint vault | Running (3.6 m/s and up) at something 0.45 to 1.05 m high clears it without a button. A thin obstacle with floor behind it is passed in one arc and keeps 95% of the speed. | Working |
| Ledge catch | In the air, a ledge within reach (up to 1.75 m above the feet) is caught and climbed. | Working |
| Slide | C (pad B) or Control at 4.4 m/s and up. Quicker than the run at first, then friction; downhill it keeps going. The capsule drops to 0.94 m, so it fits under what it looks like it fits under and stays down until there is headroom. Knocks people's legs away, goes under head shots, and a jump out of it keeps the speed. | Working |
| Roll | Dodge while running, or a hard landing (>= 9.5 m/s) while moving. Follows the ground, stops at walls, keeps its speed into locomotion (no snap). The body tumbles through the roll, camera is untouched. | Working |
| Jump | Take-off speed is capped under a low ceiling. Landing compression: `landT` (fall speed) and the balance layer. | Working |
| Contact reactions | A moving prop or vehicle that reaches an actor gives a bounded, directional stagger (`stun`, balance push, arms loosen then recover). One continuous contact fires once (latched until clearly apart). Props faster than 6.2 m/s are the existing damage path in `combat.js`: one owner per contact. | Working for props; vehicles use the same check (not yet exercised in a test) |
| Seeds | Each actor has a seed (`new Actor(app,{motionSeed})`); small variations of timing and impulse come from it, so the same inputs replay the same. | Working |
| Fallback | A rig without limbs ignores the overlay (`applyMotionPose` returns early); keyframe animation plays alone. The service never needs the rig. | Working |
| Profiles | `MOTION` in charmotion.js; `new CharacterMotion(actor,{profile:{mantle:{high:1.5}}})` overrides fields. | Working; no editor UI yet |

Not done: ground-adaptive foot and hand IK on top of the authored animation (contacts are corrected in position, not in the limbs), mantle on moving platforms, slope-dependent roll tuning.

Tests: `node tools/core-smoke.mjs motion:`. Replay and per-step cost in both views: `node tools/motion-replay.mjs <level>`.

## Strikes (`src/core/moves.js`)

Thirteen strikes, each left and right handed, plus running, jumping, sliding and ground attacks. J (click) punches and K kicks; what comes out is chosen from range, approach speed, whether the target is guarding, down or nearly beaten, and the last few strikes thrown, then settled by the fighter's own seeded dice. Combinations run up to four and tend to alternate sides. Each swing also gets its own tempo, power (from the approach and the planted foot) and small pose offsets, and is aimed at the height of the real target. The same inputs with the same seed give the same fight. A crowd attacks at most two at a time.

Approximated: poses are hand-keyed, not captured. The hit is a reach and cone test in the timed window, not a collision between the limb and the body.
