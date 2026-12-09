# Accessibility in the living-world layer

Pause menu > **Accessibility**, or `access.get` / `access.set` / `access.reset` for an agent or assistive tool. Settings belong to the **player**: stored under `n0ise.access.v1`, never in a game save and never in an authored set, so a new game or a designer reset does not undo them.

| Setting | Effect |
|---|---|
| Text size 0.9 to 1.8 | Scales the activity overlay, conversations, phone, editors and panels |
| High contrast | Solid black panels, white text, 2 px white outlines |
| Reduce motion (system / on / off) | No UI transitions or animation, no activity camera easing; "system" follows `prefers-reduced-motion` |
| Timing help 0 to 1 | Wider hit window and slower beats (rhythm), steadier cadence tolerance (pace), bigger and slower meter (pool). The run is marked assisted; rewards are the same |
| Captions | Spoken lines, DJ lines and phone messages as text (on by default) |
| Extra action key | One more key for the activity action (for one-handed or remapped play); keys that already do something are refused with a reason |

Already true: every editor and panel control is a real focusable button or input with a 44 px minimum, Escape always cancels, an activity needs one input (`act`) whether keyboard, gamepad A or the on-screen button, and nothing relies on colour alone (hit/miss also change the beat's outline and the score text).

Tests: `node --test tools/access-test.mjs` (5), `node tools/core-smoke.mjs access:` (2 browser), `npm run test:access`.

Not done: full key remapping, a screen-reader pass of the 3D scene, colour-blind palettes beyond high contrast, audio description, a one-switch scanning mode.
