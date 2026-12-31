# Room and skating: what is left

Handoff for PR #737 (`feat/room-skate-launch`). How things work now is in [ROOM.md](ROOM.md) and [ROOM-SKATE.md](ROOM-SKATE.md). This file lists only what is not done.

## Check before merging

1. **Speed on a real graphics card.** Everything was captured in software rendering, so real frame rates are unknown. In that setup the new room was slower than the old one (roughly 0.9–1.3 fps before, 0.6 after). Cinematic went from 2,370 to 1,038 draw calls and 2.08M to 1.06M triangles. Fast went up: 870 to 1,038 draw calls and 0.75M to 1.06M triangles. The rug pile, light mixing and flicker were trimmed after that and not re-measured.
2. **Cinematic as the desktop default.** It applies only when no choice is saved, and drops to Fast when very slow. If item 1 is poor on an M2 with 8 GB, make Fast the default again in `src/room/main.js`.
3. **A physical controller.** Input tests cover the mapping, not a real pad: check stick feel, dead zones and the replay button.
4. **A phone.** Phones should still get the launcher and never load the room.

## Known problems

- `node tools/room-ui-layout.mjs` fails at "keyboard opens settings". It fails the same way on main before this branch. Until that is fixed, it does not cover the new skating HUD.
- Small white specks at the trouser crotch in some poses.
- The steel edges can show a very bright highlight close up.
- Moving or resizing furniture leaves its old baked light and shadow behind until a re-bake (about an hour, steps in ROOM.md).

## Suggested next work

Ideas, not promises, in the order I would take them:

1. **Fast mode budget.** Fast now draws as much geometry as Cinematic. Merge static furniture and give Fast lighter props.
2. **Skating feel pass with a person playing.** The tests prove the physics is stable, not that it is fun. Tune pop height, turn rate, pump strength and grind magnetism by hand.
3. **HUD layout test.** Fix the settings check above, then cover the skating HUD and replay screen.
4. **Skater clothing.** Fix the trouser gap at its source.
5. **Better scanned surfaces.** Poly Haven was unreachable from the build machine, so only assets already in the repo were used.

## Useful while working

- `?skip&room&desktop=1&hour=21.5&steady` opens straight into the room, with resolution scaling off for captures.
- The service worker can serve an old bundle: block it, or use a no-store server.
- After any `src/room` change: `node tools/build.mjs`, `npm run test:room`, then commit the bundles.
- `node --test tools/ride-test.mjs` runs the skating physics alone.
