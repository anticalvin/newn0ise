# Embodied weight in Neural-Net

The old movement paths differed: the original streets ignored place gravity, and the generated/Film controller damped speed towards a target almost instantly. Both now use one bounded numeric law, without changing MZANZI or adding a parallel physics engine. The streets retain their actual collision/floor functions and Film worlds retain the existing Core/Rapier character controller.

- Ordinary ground acceleration is 8.5 m/s², braking 12.5 m/s². Gravity scales available traction by its square root. Very low gravity feels slippery and airborne momentum persists; high gravity reduces sprint speed and jump height. Walk and sprint still use each avatar's own speed and jump data, bounded below the room's existing movement budget.
- Authored gravity and the local wheel multiply, bounded to .08–5 times a gameplay reference of 13.5 m/s² (not a scientific Earth model). Vertical motion integrates the actual acceleration and terminal threshold (35 m/s); jump impulse remains avatar-specific and respects the authored jump law. A held button initiates only one jump, whether keyboard, controller or touch; swimming retains its existing continuous buoyancy controls. Menus/typing block jump input.
- Ground collision, stairs, water surface, reversed Overhead and place transition resets retain their existing systems. Landing uses actual downward speed for a bounded sound and camera impulse; calm mode suppresses the camera effect. Airborne distance no longer accumulates phantom footfalls. No fall damage or new survival punishment.
- DB-backed multiplayer still uses the pre-existing client-led movement budget, not authoritative 3D physics. The gravity wheel is local to the visit on that transport, and its contextual label says so; the dedicated WebSocket simulation remains separate. No DB migration, shared gravity synchronization, new sideways gravity or anti-cheat is claimed.

## Evidence

At 30/60/120Hz, the same 4.6 m/s illustrative jump produces about 4.354m and 3.79s at .18g, .784m and .68s at 1g, .461m and .41s at 1.7g. Horizontal displacement matches across rates; actual Game.walk passes all three Sulphur shop doorway entry and return tests at all three rates. Actual Game.roam uses authored place laws in the forward and reversed collision fixtures. Held jump, swim, capped landing effect and reduced motion are covered.

A focused real Chromium run opened the actual Film/Rapier worlds and invoked the existing Game.roam loop at 60Hz:
- Second Moon (5,225,290 triangles): .18g with its authored jump modifier, 5.758m high, 4.367s flight. The exact same scene at .54g, 1.919m high and 1.467s flight. Both landed within .00012m of initial floor.
- Overhead (3,064,066 triangles): existing reversed gravity, 7.059m jump away from the ceiling, 3.517s airtime; returned to 59.996m ceiling within .00003m, flip still active.

These are actual motion/collision measurements, not an assertion of physical-device UI performance or live shared simulation.
