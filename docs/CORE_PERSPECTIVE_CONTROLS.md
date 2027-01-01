# Shared gameplay camera gesture

In supported native Blank play and mapped MZANZI on foot / driving:

- Tap R3 (Xbox RS) or backquote (`) to choose first or third person.
- Hold for 300 ms to look back, release to restore the chosen perspective.
- Opening a menu, leaving the route, changing input ownership, losing focus
  or disconnecting a controller cancels the gesture without a toggle.
- MZANZI G remains the indoor torch; T/middle click remains the existing
  sights interaction. Blank keeps the existing separately authored FPS session.

The selection is a runtime view preference, shared across ordinary foot and
car routes within a Core page. It does not change the project or gameplay
save, teleport a body, launch the shooter, or reassign vehicle ownership.
Mapped indoors keep their legacy eye/shoulder default until selection.
The shared camera follows the real vehicle seat mesh, including floating
origin, height, roll, pitch and existing car scale. Third-person temporary
look uses the existing collision/clearance methods; the player's movement yaw
remains separate.

Scope: native unarmed local Blank, its authored cars and the ordinary mapped
MZANZI foot/car routes. Dedicated shooter/First Light sessions, specialized
standalone games, aircraft, boats, swimming, seat/door transitions and
cinematic/special interactions retain their own camera owners. These are not
claimed to be universally switched. No new controller, inventory or gameplay
system is introduced.

Focused test: `node --test tools/perspective-test.mjs tools/geo-pad-test.mjs tools/core-blank-walk-test.mjs tools/world-mode-key-test.mjs tools/drivecam-test.mjs`
Native browser harness: `CHROME=/path/to/chromium node tools/perspective-browser.mjs`;
add `--world` for mapped proof and use the current packed assets.
