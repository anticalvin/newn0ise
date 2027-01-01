# MZANZI traffic continuity and readable damage smoke

January 1, 2027. Existing actors, vehicle profiles, traffic collision rules,
SOMA/driver seating, original skin, PaintMask/material and gameplay ownership are
retained. No new dependencies or external game code/data.

## Root causes and corrections

- Sim used a universal unscaled sedan impostor at 110 m, including when the
  actor was a minibus or truck. Also the shared render scale vector was changed
  by `person()` and not reset before the next vehicle. The class now owns its
  low geometry and the pose gets unit scale; 120 m promotion/100 m return
  hysteresis is per persistent actor. Cabin LOD stays on its existing profile,
  with increased incumbent bias for the bounded near driver pool. No collision
  body changes with presentation tier. Parked geometry likewise uses class
  shapes and near/far hysteresis.
- A new free collision body's instance matrix could stay at identity until
  the next update, while the actor instance was already skipped. Initialize
  the real pose on transfer, exclude separately owned wrecks from traffic draw
  budget, and synchronize the actor position. The old rejoin test called
  `Sim.place` while the actor still owned a loose body, so it always found the
  wreck itself instead of its lane, allowing visible teleports. Keep the
  visible wreck at its own pose, freeze its lane, and rejoin offscreen. Use the
  actual rendered camera/frustum for visibility, including rear-view.
- Parked removal matched any other instance with the same X, irrespective of
  Z. It could erase a whole row's renderings but leave their collision.
  A parked record now references its exact near/far instances and its own
  collider. Contact search checks adjacent streamed cells; install a collision
  owner before retiring just the struck parked record. Ordinary driving no
  longer triggers parked clearance during a large simulation step; relocation
  clearance remains. Existing repair/entry logic remains.
- Engine-damage smoke ignored its emitted alpha and point size could cover
  most of the screen. MZANZI's crash pool opts into camera-near fade,
  screen-size limit, and emitted alpha while retaining distant smoke,
  sparks and glass. Live particles follow floating-origin changes and are
  disposed on world clear. Other `Particles` clients keep existing alpha rules.

## Proof and limits

`node --test tools/mz-traffic-continuity-test.mjs`: six tests exercise actual
Sim/Crashes/Clutter/Particles and Three.js state, including reverse camera
and direct player contact across a streamed parked-car tile seam.
All 22 far class meshes are 762–942 triangles, versus 3,278–4,938 full fleet
triangles. Near/far bounding boxes match to 1e-5 m. The old generic far mesh was
560 triangles, so class-preserving far geometry costs more than that impostor,
and grouped far parking may increase draw calls; no physical GPU performance
claim is made. A single universal mesh is not a valid silhouette for the fleet.

`CHROME=/path/to/chromium node tools/mz-traffic-continuity-browser.mjs`:
real WebGL, isolated city/road host. A taxi stays the same ID and unit scale
through cabin, middle, distant, and wreck ownership. Detailed cabin and
middle exterior dimensions differ by at most 0.058 m (plate/lamp geometry);
middle and distant bounds match. Wreck's initial matrix is immediately at
[2, .02, 29] and no duplicate traffic/cabin remains. With 12 smoke puffs and
a white test background, center-channel pixel was 41 under legacy near
behavior and 255 under new near behavior, while new distant smoke measured
55. Browser reported no errors. This verifies visibility and ownership,
not a real mapped drive, animation quality across every profile, or hardware
frame-time parity.

Existing `tools/crash-test.mjs`, `tools/street-contact-test.mjs`,
`tools/kasi-test.mjs`, `tools/saloon-test.mjs` and
`tools/mz-vehicle-occupancy-test.mjs`: 40 passed. Continue testing motorway,
parking, slopes, and long drives on physical desktop hardware. Existing
visibility policy can retire far offscreen wrecks; this is not indefinite
wreck persistence or a replacement physics system.
