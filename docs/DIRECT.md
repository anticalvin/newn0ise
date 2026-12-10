# Scout, Direct, Play

Walk a place with the in-game phone, record a take, turn it into shots, let an agent revise, play it in the same world. Extends Walk/Build/Play; the source is always the project (roles, anchors, shots, takes), never a rendered clip.

## Try it (First Light, closing time)
1. `python3 -m http.server 8000` in the repo, open `http://localhost:8000/core.html?start=first-light&fldebug`, press Begin.
2. **Scout:** press `C` (viewfinder). Walk with WASD, drag the mouse to look. Shutter = still. **Rec** starts a walk take, **Mark** flags a moment, **Rec** again stops. Escape or Done closes it. Movement stays live while it is open.
3. **Direct:** press `F9` (or Scene workspace, Direct). Shot cards, scrub bar, "Add shot from here", trim, cut, lens, dialogue, audio, one actor action. Takes have a non-destructive Stabilise slider. Roles have Swap.
4. **Agent:** MCP tools `n0_direct_find/read/propose/preview/apply/discard/rebase` (wrap `n0.exec`). A proposal is bounded (max 40 commands), validated on a copy, returns changed ids and a short diff. Apply is one undo. If a person edited the same ids since, apply stops with `direction.stale`; disjoint edits can `rebase`, then apply again.
5. **Play:** stand at the counter and press `K` (the trigger), or Play in world in the panel. Escape/Enter/Space or the Skip button skips; the outcome (door, ambience, line said, positions) is identical to playing it through and each effect fires once. Control returns at the end anchor without a reset.

## Model
`project = {v:2, scene, roles, anchors, shots, tracks, takes, stills, end, trigger}` + `rev`. A scene is the place and its entities; a sequence is timing and actions. Shots have stable ids; roles (shopkeeper, player) bind to assets so swaps do not break tracks. A take stores the resolved camera `[t,x,y,z,yaw,pitch,fov]`, never raw input, never the device camera or mic; it is camera-path-only unless it has authored actions. Ambient traffic and physics are not replayed. Saved in the portable project (`manifest.sequences`); `project.exportPlayer {route:'first-light'}` carries it into the offline player.

## Tests
- `npm run test:direct` runs 10 unit tests plus both browser scenarios (one command, `tools/direct-scenario.mjs`).
- `node tools/direct-scenario.mjs [--scene=first-light|blank] [--verbose] [--save-fixture] [--gpu]` prints one JSON line: commit, scene, seed, controller, renderer, per-step ms, and on failure the step, expected, actual, screenshot path.
- Last known-good fixture: `tools/fixtures/closing-time.direction.json` (load with `direction.load`).
- Capabilities by route: [CORE_CAPABILITIES.md](CORE_CAPABILITIES.md) (generated: `node tools/docs-core.mjs`).

## Known limits
Audio is not audible in headless runs (cues and ambience state are checked, not heard). No video render. Pedestrian roles work in First Light only; streamed Cape Town has no sequence runtime. Other n0ise pages receive stills and clips via `direction.handoff` with a source reference, not Core timelines.
