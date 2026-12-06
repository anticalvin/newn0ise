# Vehicles

Code: `src/core/vehicle.js` (dynamics), `src/core/vlab.js` (the Vehicle laboratory), `src/core/carmodel.js` (the three built-in cars). Tests: `node tools/core-smoke.mjs vehicles:` and `afterhours:`.
Try it: `core.html?start=vehicles` (also Start screen > Labs > Vehicle laboratory).

## Driving model (Working)
A `Car` is one dynamic Rapier body (two box colliders, explicit masses, low centre of mass, CCD on) plus our own per-wheel simulation. Rapier's own vehicle controller was dropped: it has no wheel spin and no slip curve, so it cannot understeer, oversteer, lock up or drift.

Per wheel, per sub-step (the world runs two sub-steps per 60 Hz frame while a car exists):
- **Suspension.** A ray from the axle finds the ground (debris is ignored). Spring plus damper (heavier on rebound), bump stop, anti-roll bar per axle. Stiffness is derived from the car's mass so every car rides at about 1.4 Hz before the Tune multipliers.
- **Tyre.** The wheel has its own spin state. Slip ratio and slip angle form one combined slip, and force follows a friction circle: `grip x load` (mildly load sensitive, so weight transfer changes grip), a peak at the slip peak and a sliding plateau at 82 % of it. Wheel spin is integrated implicitly, so a stiff tyre cannot oscillate. Lateral force cannot exceed what stops the slide in one step (no low-speed buzz).
- **Drivetrain.** Torque curve over rpm, six-speed automatic with shift cut, reverse, rear, front or all-wheel drive, a small limited-slip bias, engine braking, rev limiter.
- **Brakes.** Foot brake with bias and ABS (limits slip near the tyre's peak), handbrake that locks the rear wheels (so the tail comes round).
- **Steering.** Ackermann geometry, angle that shrinks with speed, rate that eases with speed, gentle counter-steer and a yaw stabiliser, both scaled by the Stability assist slider (0 = off).
- **Traction control** cuts torque when a driven wheel spins past the slip peak (slider).
- Aero drag is sized so each profile reaches roughly its `top` speed; downforce grows with speed.

Controls (Vehicle lab): W/S or arrows, Space handbrake, R upright, Backspace back to spawn, `[` `]` switch car, N another car. Gamepad: RT gas, LT brake/reverse, left stick steer, A handbrake, X upright, RB switch. Touch: steering strip, Gas, Brake, Hand.

Measured on the bench (software GL, deterministic steps): the coupe does 0-100 km/h in about 6.4 s and stops from 100 km/h in about 3.3 s without locking.

## Collisions and rolling (Working)
- Two box colliders with explicit masses (85 % low, 15 % in the cabin, so the centre of mass sits about 0.6 m up), friction 0.35, restitution 0.2, CCD on. Cars hit each other with real masses; head-on at 2 x 90 km/h and a wall at 216 km/h neither tunnel nor launch the car (tested).
- `src/core/vcrash.js` reads Rapier's contact-force events and publishes one record per car per hit: `{car, other, dv, impulse, point, dir}` (point and direction in the car's own frame; delta-v under 2.5 m/s is ignored as a scrape). Subscribe with `app.vcrash.on(fn)`; it also fires `vehicle.crash` on the event bus, shakes the camera for the car being driven and plays the heavy hit sound.
- **Roll assist.** Real impacts land low (bumpers, sills, tyres), so they tip a car over its wheels; two boxes put the contact near mid height and under-rotate. The missing angular impulse (contact moved down to wheel level) is added, scaled by Tune > Crash roll (default 0.35; 0 is pure rigid-body). With it a 14 m/s tap does not roll a car, a 30 m/s T-bone does, a sideways slide into a kerb trips it.
- Wrecks settle: no jitter or creeping after a roll (tested).

## Limits
- Chassis collision shape is two boxes; visuals can deform later but the collider does not.
- No gearbox clutch model, no tyre temperature or wear, no differential beyond the small bias, one friction surface (grip changes only with rain).
