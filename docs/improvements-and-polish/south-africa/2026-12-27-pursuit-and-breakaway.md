# Mzanzi • Pursuit and breakaway

## Play it

Refuse a one-star stop, then let an officer catch up. At higher heat, run in sight of the police and stop firing for five seconds. An officer in reach during or just after the run can catch you. If a car is nearly stationary there is a longer warning at its door. Drive away before the grip takes hold.

| Situation | Controller | Keyboard |
| --- | --- | --- |
| Break a grip | Square on PlayStation or X on Xbox | E |
| Change owned variants | D-pad left or right | [ or ] |
| Put down a bulky item, even beside the boot | D-pad left | Backspace |
| Drop held food | Hold D-pad left | X or Backspace |
| Jump between holds | Stick and Cross or A | Direction and Space |

During a grip, tap five times, hold for 1.6 simulation seconds, or press once while the prompt is gold. Touch players can use the prompt itself. Escaping staggers the officer and gives seven seconds before another grip. It leaves the wanted level intact. After 3.25 seconds without escape, the existing station process takes over. Voluntary surrender remains separate. There is no new robbery encounter.

The chase indicator reports direction relative to the camera and approximate distance while police have sight. Breaking sight switches to search status. Amber arcs signal incoming near misses and red arcs signal hits. The opening draw is slower, rifle follow-ups are quicker and shotgun recovery is longer. Officers hold fire during a police grip.

**OUT COLD** keeps the existing wake and wait flow. **DOWN BAD** follows recent bullet defeat into ambulance and hospital recovery. Neither consumes a second arrest fee.

## Equipment and movement

The R1 wheel shortcut stays intact. Cycling prefers another owned model of the equipped weapon. With one model it falls back to the existing next or previous weapon. The existing inventory shares ammunition and upgrades by weapon class. No save migration was made.

Reload motion alternates through three takes using the existing magazine timer. The support hand, wrist and moving parts follow the reload. Where the camera hides the whole avatar, a camera-relative copy shows the equipped weapon and moving parts. There is no independent first-person arm rig. Bulky items remain recoverable under the existing local lifetime rules, including room changes and a 160-metre cleanup distance.

Exterior catches test the streamed facade triangles for projecting sills, recessed edges or roof lips. Traverse a continuous sill sideways or jump toward another reachable projection. Painted windows provide no grip. These are geometry checks, with no new enterable window portals or manually placed routes.

## Validation

The focused Node run passed 191 checks, including contact at 20, 60 and 120 Hz, escape and custody, blocked grabs, controller ownership, weapon variation, dropped cargo and climbing. Bundle reproducibility, project index and circular import checks passed.

Run `node tools/mzanzi-action-browser.mjs` for the compact Chrome checks. The Cape Town crew and four-star encounters use the existing gameplay scenarios. The escape check injects a nearby officer and dispatches keyboard events through the live HUD. A crew run reported a missing drop once. The same assertions passed on rerun. The cause of that intermittent result is unconfirmed. Physical gamepads, phone performance and every facade across all regions were not tested.
