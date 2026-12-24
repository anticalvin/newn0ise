# Building in n0ise with an AI

n0ise 3D has a scene API. An AI can read the scene, build it, render a picture, look at it, and fix it.
Worlds an AI can write: see [docs/creator-kit](docs/creator-kit/README.md).
Units are metres, rotation is degrees, colours are `#rrggbb`. An object's `pos` is its base (`y: 0` is the floor).

## Connect Claude Code (or any MCP client)

```bash
cd tools/mcp && npm install
claude mcp add n0ise -- node "$(pwd)/server.mjs"
```

Then open the 3D page with the bridge switched on: `3d.html?mcp=1` (or tap **Connect AI** in the Scene tab).
The bridge listens on `127.0.0.1:8787` only. Set `N0_PORT` to change it. Nothing leaves your machine.

Ask: "Build a small courtyard with four pillars and a fountain, add a sun with shadows, render it, and fix anything that looks wrong."

## Tools

`n0_scene` read everything · `n0_add` shapes or glb/obj/ply/splat/photo from a URL · `n0_set` move/rotate/resize/recolour ·
`n0_delete` · `n0_duplicate` · `n0_make` (3D text, lathe, coil, tube, terrain, rock) · `n0_modify` (a stack of modifiers that stays editable) · `n0_mesh` (extrude, inset, bevel faces) · `n0_scatter` · `n0_convert` · `n0_light` · `n0_environment` (sky, ground, fog, sun, shadows) · `n0_camera` · `n0_view` ·
`n0_look` · `n0_walk` · `n0_sim` · `n0_render` (picture back to the AI) · `n0_export` (glb or project zip) · `n0_batch` · `n0_run` · `n0_describe` · `n0_sdf` (smooth-blended SDF shapes: add/get/set/outline/edit/measure/parts; see docs/SDF.md) · `n0_sdf_view` (a picture of the model from several angles: look after every few edits)

`dims: [w, h, d]` gives an object an exact size in metres. `n0_scene` returns exact `bounds`, so align things with numbers instead of guessing.

## Modelling

Made shapes keep their settings and modifiers are never final, so change a number instead of rebuilding:

```js
await n0.run({cmd:'make', type:'text', params:{text:'RAW', font:'Black', depth:.4}, name:'word', color:'#ffffff'})
await n0.run({cmd:'modify', name:'word', add:[{t:'bend', p:{angle:120, axis:'x'}}, {t:'noise', p:{amount:.03}}]})
await n0.run({cmd:'modify', name:'word', edit:{index:0, params:{angle:60}}, shape:{text:'LOUD'}})
await n0.run({cmd:'mesh', name:'Cube', op:'extrude', faces:'top', amount:.5})
```

`{cmd:'describe', topic:'modify'}` and `topic:'make'` list every setting with its range. Models built from parts need `convert` first.

The same shapes and modifiers work without the page, in a recipe: `node tools/n0.mjs 3d scene.json --out scene.png` (or `.mp4`, `.glb`). `node tools/n0.mjs guide` has the format.

## Models, characters and scenes in Core (one call each)

All through `n0_core` (`{cmd:...}`); errors carry `{code, path, suggest}` so a wrong name returns the closest matches.

- Find: `{cmd:"model.search",query:"couch"}`, `{cmd:"model.categories"}`, `{cmd:"scene.library",query:"vehicle"}`.
- Place in exact metres: `{cmd:"model.add",name:"sofa",at:[2,3],yawDeg:90,height:0.85}`. It snaps to the floor (or `snap:"wall"` turns its back to the nearest wall; pictures and wall shelves hang at their height), returns the bounds, and collides only where the real geometry is (you can walk under a table and through a doorway). Move or resize later with `model.set`.
- Bring your own: `{cmd:"model.import",id:"oak-table",data:"<base64 glb>"|url|files,license:"own"}` (a .gltf with its images, a .zip and Meshopt work; centimetre or millimetre models are detected and resized).
- Scale: `{cmd:"scale.check"}` lists anything off (a 5 m chair, a 1 m door), `{cmd:"scale.fix"}` repairs it with undo, `{cmd:"scale.audit"}` checks every prefab and catalog model.
- Characters: `{cmd:"character.import",id:"hero",data:...,license:"own",height:1.7}` rigs a GLB/glTF/VRM (Mixamo, Unreal, Unity, Blender, Daz, VRM table, or a structural guess), retargets it to the built-in locomotion and applies it to the player; `character.setup {model,target:"player"|<entity id>}` and `character.reset`. A model without a skeleton still plays as a plain rigid figure.
- Scenes: `{cmd:"scene.template",name:"vehicle-yard",mode:"replace"|"merge",at:[x,z]}`.

## Without MCP

The same commands run in the page console: `await n0.run({cmd: 'add', type: 'cube', dims: [2, 1, 2], color: '#c9c1b3'})`.
`await n0.run({cmd: 'describe'})` lists every command.

## Physics

Give objects `phys: {type: "dynamic", mass, bounce, friction, shape}` (types: `static`, `dynamic`, `kinematic`, `none`), then `n0_sim {op: "play"}`.
`reset` puts everything back. Ready-made objects: `human`, `wall`, `floor`, `platform`, `pillar`, `crate`, `ball` (`crate` and `ball` fall by default).
Physics is Rapier, loaded when Play is first pressed.

## World tab

`3d.html#world` opens the World tab: tap a tile to place, drag with the gizmo or type numbers, Play for physics, Walk to stand inside.
Undo and redo cover everything placed from that tab. Time of day moves the sun and sky.

## Walk mode

**Walk** (Scene tab or the Walk button on the view) drops you into first person: WASD and mouse (click to capture), or the on-screen stick and right-thumb look on a phone. Space jumps, Shift runs, Esc leaves.
You collide with object bounds: low boxes are steps, tall ones are walls. The floor is `y = 0`.

## Vector Lab

Open `lab.html?mcp=vector` while the same MCP bridge is running. Call `n0_vector` with
`{command:{cmd:"describe"}}` for the command names. The same commands are available through
`n0vector.run(command)` in Lab. Use these calls to read the definition or propose a change.

```js
n0vector.run({cmd:'getVectorDocument'})
n0vector.run({cmd:'setVectorParameters',parameters:{count:24,offset:65}})
n0vector.run({cmd:'createVectorVariation',seed:71})
```

Lab renders proposed changes for review. The designer can apply or dismiss a proposal.
Sending to Studio also requires approval in Lab. [Vector Lab guide](docs/creator-kit/vector-guide.md)
