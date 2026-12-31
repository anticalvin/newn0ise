# Blank — professional Playtest inspection

In Blank, use **Playtest** in the top bar to open the Diagnostics workspace. This is the same scene, runtime, project and command API as the normal editor, not a demonstration loaded from another project.

- **Play** starts the existing isolated PlaySession from the authored level.
- **Pause** freezes the native local fixed simulation; it does not advance the world, mission timers, physics or player while reading the inspector. The last canvas is retained; redraw occurs only on pause/step/resize, leaving GPU time free for the editor UI.
- **Step 1 tick** queues one native 60 Hz fixed step with neutral game input. World presentation updates once. Render-only and variable-rate systems stay held; this is a fixed-step inspector, not a replay system for variable-rate hosts.
- **Resume** hands the existing simulation its input again. Keyboard, pointer, jump, aim/action latches and stale controller edges are released at the boundary. Controller axes reflect the physical controller after resume.
- **Stop & restore** uses the original authoring snapshot and keeps the existing Scene review/Keep Changes flow. For local Blank it also restores the player's authored pose, environment and economy baseline. Editor serialization during Play keeps those baselines; an explicit GameSave slot uses the runtime values on purpose. The existing limits of physical prop/actor snapshots and other persistent progress still apply.

Live inspection shows the fixed tick clock and dropped ticks, input owner, real record/actor counts, player position/velocity/ground state, authored mission status and visible objectives. System CPU figures use the existing exponentially smoothed per-tick measurement and are enabled only while Diagnostics is open (or separately enabled by the existing debug mode). They are **not** GPU/frame timings; the existing live telemetry reports frame timing and rendering statistics separately.

First-person sessions in Blank can be inspected/stopped, but their separate variable-rate runtime is not falsely described as single-step capable. Other game hosts, streamed worlds, standalone exported games, SOMA inspection and capturing cinematic/specialized routes are not supported by these controls.

## Commands

The controls are also the same native Core API:
- `play.start`
- `play.pause`
- `play.inspect` (read-only, contains live mission + player state)
- `play.step` (queued once; observe ticks/queued via `play.inspect`)
- `play.resume`
- `play.stop`

## Verification

- `node --test tools/play-test.mjs tools/playtest-controls-test.mjs`
- `npm run build`
- `CHROME=/path/to/chromium node tools/core-blank-playtest-browser.mjs`: actual Blank route, native UI controls, authored mission, exact one-frame tick, keyboard isolation, editor serialization versus gameplay checkpoint and repeated Stop restoration.
