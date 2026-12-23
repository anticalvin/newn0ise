# Core ASTRA alpha review

## Start a project

Core opens on a title screen. Any key, click or controller button starts the menu, its sound and its music (browsers only allow sound after a press). It plays once per tab; turn it off in Settings, Start-up sequence, or watch it again with Replay start-up.

Home holds what you are most likely to want: resume, continue, save slots, recent projects, a new level and the third-person course. Create starts something new. Blank level opens Build on an empty grid. First person opens a playable range. Third person opens an editable traversal course. Driving starts with a car and ramp. The platformer is the existing arcade example. City and the terrain presets generate environments.

Projects holds local work, file import, saves and storage information. Development is the last category and keeps the experimental worlds and labs. Unlocking it also reveals the full seed list in Projects. On first use, enter the creator’s shared demo code, or choose **Use a personal password** for this browser. An existing personal password still works and cannot be bypassed with the shared code. Lock it again from Development or reload the page. This is a menu preference. Direct URLs, commands, source and bundled assets stay public. Private previews require server authorization and private asset hosting.

## Build a scene

In Build, pick Models and filter by furniture, catalog, procedural or imported assets. Place an item at the camera focus with a tap or drag it onto the grid. Local GLB, glTF with textures, VRM and ZIP imports are supported. Online sources depend on connectivity and their own licensing terms.

Turn on Multi-select or Shift-click to add and remove objects. Frame or F fits the selection. Align matches the first selected pivot on one axis. Space keeps the outer pivots and spaces the others evenly. Both work in a common parent coordinate system. One undo reverses the arrangement. For differently sized objects, equal pivot spacing can leave unequal gaps.

Press E to test a blank level. In Cape Town Play, F takes the lift from the suite or interacts at street level. A car requires a clear side for boarding. In Edit, F frames the selection.

## Launch review

| Area | Working | Remaining checks or limitations |
| --- | --- | --- |
| Authoring | Transform gizmos, numeric inspector, hierarchy filter, grid snap, multi-selection, undo, asset import, reusable projects | Validate large hierarchies, nested prefab editing, keyboard-only workflows and mobile drag precision. |
| Play and export | Fixed-step physics, starter commands, runtime separation, project files and HTML player export | Test save migration, offline asset recovery and export across browsers. Streamed worlds still require their data. |
| Room | Fast mode avoids HDR targets and extra passes. High retains graded lighting. Both adapt resolution. | Measure first interaction, frame-time percentiles and memory on actual phones, integrated GPUs and desktop GPUs. Software rendering remains slow. |
| Skating | SOMA uses 13 articulated bodies and a sampled riding surface. Rapier loads on skate entry. | The original fallback runs before the module is ready. Falls approximate the ground and omit walls, rails and deck contact. Recovery resets to the riding pose. |
| South Africa | Existing streamed map with an expanded suite and local glTF dressing | Decorative props use simplified collision or none. Test travel, re-entry, low memory and blocked vehicle doors. |
| Release | Local file workflows and a separate development menu | A device-local menu lock cannot protect unreleased content. Validate input latency, accessibility, project backups and long sessions before a general launch. |

## Reproduce checks

Run these commands from the repository root with Chrome available.

```sh
npm run check:cycles
npm run check:projects
node tools/core-smoke.mjs "workspace: ASTRA" "xmb: categories" "workspace: create" "world: ASTRA"
npm run test:project starter-third
node tools/astra-interact.mjs
node tools/world/cape-visual-test.mjs
node tools/room-skate-test.mjs
node tools/room-check.mjs
```

For performance comparisons run one browser benchmark at a time, using the same viewport, quality, graphics backend and cache state. The room harness reports elapsed time from navigation including splash startup. The Core smoke harness's historical baseline named blank actually loads the island. Use core.html?start=blank for editor measurements.
