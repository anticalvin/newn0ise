# Making a game in Core (guide for people and agents)

Everything is a command: `n0.exec({cmd, ...})` in the page (`core.html`), or the MCP bridge. Run `{"cmd":"describe"}` for the live command list; the tables at the bottom are generated from the code (`npm run docs:gamedev`).

## Mental model
1. **Entity**: plain JSON `{id, prefab, parent, transform, parameters, components, state, tags}`. Meshes and colliders are derived, never saved.
2. **Prefab**: a recipe that builds an entity (`build.block`, `pickup.weapon`, `actor.brawler`, `logic.mission`). Parameters are validated by its schema.
3. **Command**: the only way to change anything. One undo entry each. Errors say what went wrong and how to fix it.
4. **Play**: `level.play` builds a runtime from the placed entities (fighters, pickups, cars, the player at `spawn.player`). Stop discards all runtime state; records are never written by Play.
5. **Rules**: a `logic.mission` entity holds a JSON rule list `{when:{event,...}, if:[...], then:[...]}`. Missions can win, fail and time out.
6. **Session mode**: `session.set {mode:"fps"}` makes Play start in first person (fighters become shootable, weapon pickups fill the loadout). Declare it once in the project.
7. **Weapons**: `weapon.def` records (built-ins plus anything from `weapon.create`), read by both the first-person shooter and the third-person guns.
8. **Project**: `projects/<id>/` seeds (`commands.json` replayed on open) and `.n0project` files. `projects/starters.json` lists the start-sheet tiles.
Units: metres, rotation in radians in `rotation` (or `rotationDeg`), colours `#rrggbb`, `position` is the base of the object.

## Recipes (copy and run)
### 1. An FPS level from scratch
```js
const ex = c => n0.exec(c);
ex({cmd:'scene.new', preset:'blank'});
for (const [x,z,w,d] of [[0,-18,36,1],[0,18,36,1],[-18,0,1,36],[18,0,1,36]]) ex({cmd:'entity.create', prefab:'build.block', position:[x,0,z], parameters:{size:[w,3,d]}});
ex({cmd:'entity.create', prefab:'spawn.player', position:[0,0,14], rotation:[0,Math.PI,0]});
ex({cmd:'entity.create', prefab:'pickup.rifle', position:[3,0.3,9], tags:['weapon']});
ex({cmd:'entity.create', prefab:'actor.brawler', position:[0,0,-14], tags:['enemy']});
ex({cmd:'session.set', mode:'fps', loadout:[]});
ex({cmd:'level.play'});
```
Or open the finished one: `await n0.exec({cmd:'project.open', id:'starter-fps'})` (`tools/starter-fps.mjs` generates it; tested by `npm run test:project starter-fps`).

### 2. Import a GLB and make it a weapon
```js
await n0.exec({cmd:'asset.import', id:'laser', name:'Laser', data:'<base64 .glb>', license:'own', height:0.4, use:'weapon'});
n0.exec({cmd:'weapon.set', id:'laser', field:'stats.dmg', value:40});
n0.exec({cmd:'weapon.place', id:'laser', at:[3,0.3,3]});   // a pickup anyone can walk onto
n0.exec({cmd:'weapon.give', id:'laser'});                  // or put it in the player's hands in Play
```
No licence, no import: pass `license` and `licenseEvidence` (a URL or note), or `license:"own"`. The bytes persist in the browser and ship in the Export player and `.n0project`. Tested in `tools/core-smoke-starters.mjs` (`import:`, `weapons:`).

### 3. An enemy that patrols and chases
`actor.brawler` and `actor.heavy` chase and fight when they notice you. `npc.*` commands (see the table) give them needs, moods and goals. Not covered by `test:project` yet; see `tools/core-smoke-npc` tests.

### 4. A mission: kill 4, then win; or time out
```js
const rules = [
 {when:{event:'mission.started'}, then:[{objective:'clear', text:'Take down 4 fighters'}]},
 {when:{event:'actor.killed', entity:'tag:enemy'}, then:[{add:'down'}]},
 {when:{event:'actor.killed', entity:'tag:enemy'}, if:[{count:'down', gte:4}], then:[{done:'clear'},{complete:'Range cleared'}]},
 {when:{event:'player.killed'}, then:[{fail:'You were taken down'}]}];
n0.exec({cmd:'entity.create', prefab:'logic.mission', position:[0,0,0], parameters:{title:'Clear the range', limit:150, autostart:true, rules:JSON.stringify(rules)}});
```
`limit` is seconds; reaching it fails the mission with "Time is up". Check rules with `{"cmd":"rules.check","rules":[...]}` before saving.

### 5. A pickup and the ammo HUD
`pickup.weapon {def}`, `pickup.ammo`, `pickup.health` are collected by walking into them. In first person the HUD shows magazine, reserve and a health bar.

### 6. A driving race
`race.gate` entities in order plus one `logic.race` give laps, countdown, wrong-way, results and AI drivers. See `projects/after-hours` and `tools/after-hours-race.mjs`. Not covered by `test:project` yet (`core-smoke-afterhours` covers it).

### 7. Start from a set or a finished game
```js
n0.exec({cmd:'scene.new', preset:'blank'});
n0.exec({cmd:'level.start', id:'platformer'});                          // a whole small game; level.kits lists the ids
n0.exec({cmd:'level.kit', id:'castle', at:[0,-60]});                     // or a set piece
n0.exec({cmd:'level.scatter', names:['nature.bush','nature.rock'], at:[30,0], radius:20, count:25});
n0.exec({cmd:'entity.create', prefab:'gadget.goal', position:[0,0,-40]});  // a goal with no mission makes its own
n0.exec({cmd:'level.play'});
```
Each command is one undo step. Tested in `tools/core-smoke-kits.mjs`.

### 8. Ship it
```js
await n0.exec({cmd:'project.save', name:'My game'});            // browser storage
await n0.exec({cmd:'project.export', id:'my-game'});            // .n0project (scenes + imported models)
await n0.exec({cmd:'project.exportPlayer'});                    // open project: all scenes and current edits
await n0.exec({cmd:'project.exportPlayer',id:'my-game'});       // saved version of a named project
await n0.exec({cmd:'project.exportPlayer',scope:'scene'});     // just the level on screen
```

### File formats: `.n0project`, `.n0save`, `.n0scene`, `.n0world`
- **`.n0project`** (version 2) is one zip that holds a whole game: `project.n0project.json` (manifest: name, template, scenes, assets, saves, thumbnail, created/updated), `scenes/<name>.json` (`n0ise.core.scene` documents), `assets/<hash>.glb` (every imported or catalog model the scenes use, with its textures packed inside) and other referenced files (`assets/<hash>.ogg|png|...`) under content-hashed names, `assets/index.json` (asset id to hash, plus each model's licence record), `saves/<slot>.n0save` (every save slot) and `thumb.jpg`. Opening it on another device registers the models, stores the project and its slots, and the game plays the same. Version 1 files (assets as `<id>.glb` + `<id>.json`, no saves) still open; `migrateManifest` fills the new fields. Files from a newer n0ise are refused with a message, never half-read.
- **`.n0save`** is one save slot as JSON: the scene document (so picked-up items stay picked up), the player (position, facing, health), game progress (wallet, vehicles, race), mission state, camera and a thumbnail. Slots live in IndexedDB next to their project, travel inside its `.n0project`, and export alone from the slot's menu. A `.n0save` opened without its project creates a project from the scene it carries.
- **`.n0scene`** is the single-scene document (`Save`/`Export scene`); **`.n0world`** is a world placed onto the land. Both import through the same validator as before.
- Where it lives: Projects category in the menu. Open file, Save (writes back to the linked file when the browser has the File System Access API, otherwise the browser store), Save as / Download (save picker, Web Share to Files on iOS, plain download elsewhere), Duplicate, Rename, Delete (confirmed), Info. Drop a file on the page, or double-click one after installing the PWA, to open it. Autosave runs on every edit, every 2.5 minutes for crash recovery, and when the page is hidden; after a crash Core offers "Restore unsaved work?".
- Honest limits: dynamic model props save their current transforms. Fighter ragdolls and moving platforms restart from the authored scene; mission state is stored but not re-injected; the Export player embeds imported models and every `assets/` file a scene names, but a Poly Haven or Sketchfab model only travels if it was imported (they are packed into the GLB at import).

## Modules: writing a game on the engine (`n0/engine`)
The engine (`src/core/engine/`) has no game in it. A game, template or tool is a **Module**, registered with `engine.use(module)`; the shipped ones live in `projects/templates/` (`open-world`, `first-light`, `horde`, `arcade` (range, arena, coins), `platformer`, `topdown`, `sandbox`/builder). Signature:
```js
import { defineModule } from '<engine>/module.js';
export default defineModule({
  name: 'mygame',                      // unique
  routes: ['mygame'],                  // start routes: engine.start('mygame'), ?start=mygame, the start sheet
  prefix: 'mygame.',                   // commands routed here (or claims(c, host) for a custom test)
  commands: { 'mygame.state': 'what it does' },   // listed by {"cmd":"describe"}
  components: { score: { label: 'Score', schema: [field('value', 'number', {default: 0})] } },   // validated, shown in the details panel
  captures: false,                     // true: owns input AND every command while running
  capturesInput: true,                 // true: editor pointer/keys stand down; commands (undo, entity.*) still work
  keepsMode: false,                    // true: a shipped player stays in its editor mode (arcade)
  expose: 'mygame',                    // app.mygame = host (older callers)
  setup(engine, app) { return host; }, // build once; host.active (getter) says if it runs
  start(host, route, opts) {},         exec(host, cmd, core) {},
  presentation: {
    context: 'mygame',                 // use the session input stack to select the active scene
    phase: 'pre',
    update(host, dt) { host.update(dt); },
    render(host) { host.render(); },
  },
  tick(host, dt) {},                   // always-on layer, every editor frame
});
```
Small self-owned games use `createStandalone(app, { name, build(ctx) -> { update(dt, input), hud?(), dispose? } })`: it borrows the renderer, owns a scene and camera, reads keys and a touch stick, draws a HUD line and an Exit button. `platformer.js`, `topdown.js` and `sandbox.js` are about 40 lines of game code each. Edits that should be undoable call `app.core.push({label, undo, redo})` (the one undo stack), see `sandbox.js`.
Engine API: `engine.use / start / exec / present / tick / capturing / components.register / world.store(name, {col:'f32'}) / world.query(...names) / session / events / assets / save() / load()`. `Store` is a dense typed-column store (swap-remove) for per-step state; authored data stays in plain-JSON `rec.components`.
Test: `node tools/core-smoke.mjs modules:` and `node --test tools/engine-ecs-test.mjs`.

## Generated City and Proving ground

Open `core.html?start=city&seed=7` for the repeatable city used in the simulation tests. Open `core.html?start=proving` for the moving platform, stairs, accessible building, drivable car, and destructible panel.

- Use `view.shoulder {hand:"left"}` for a left-handed grip and default shoulder. Press **X** or tap **Swap** when armed to move the camera to the other shoulder. Aim and equipment carry over the normal view controls.
- `district.street-prop` provides a bin, bench, and crate. Use an explicit `components.collider` such as `{type:"dynamic",material:"plastic",ccd:false}` when placing it. The city generator does this automatically.
- `build.platform` takes `size`, local `travel`, and the round-trip `period` in seconds. At runtime it is a kinematic platform in the live Core physics world.
- `hud.configure` accepts scene-wide `scale`, `opacity`, and per-widget `visible`, `corner`, `scale`, and `opacity`. Optional `touch` settings override the defaults on coarse-pointer devices. Available widgets depend on which gameplay state the scene supplies.
- For individual GLB imports, `asset.import` accepts `physics:{type:"dynamic",material:"wood",mass:12,ccd:true}`. Authored collider choices override asset defaults. The default classification only identifies a few unambiguous loose props from names and tags.

## Encounters
Authored, saved, undoable events (a delayed delivery, a shopkeeper who remembers): see [ENCOUNTERS.md](ENCOUNTERS.md). `encounter.*` commands, one runtime, no code per encounter.

## Before you say done
Status today, honestly. Not built: rebindable controls, pause menu, settings screen, loading screen, damage-direction indicator, screen shake on hit, footstep audio mix, a mobile performance budget check. Built: 60 Hz fixed step, hit markers, decals, tracers, mission HUD, result via mission panel, headshots. Use `render` and `describe` to look at what you made, and run the tests (`npm run test:project <id>`).

## Pitfalls
- Never edit saved JSON by hand when a command exists. Meshes are never saved.
- `entity.create` rotation is radians; use `rotationDeg` for degrees.
- Dummies cannot be killed (hp floors at 1); use brawlers or heavies as targets.
- `weapon.create` needs an `asset` that exists (`asset.catalog`). Built-in weapons cannot be removed.
- Open world and Interior starters are Planned; do not claim them.

## Vocabulary (generated)
<!-- GENERATED by node tools/docs-gamedev.mjs: do not edit between the markers -->
### Commands (138)
| cmd | arguments and result |
|---|---|
| character.clips | {on?:true\|false} → switch every character between the animation clips (default, CC0 Universal Animation Library baked onto the rig) and the old procedural gait; no argument reports which is active. |
| scene.new | {preset:"blank"\|"coast"\|"city"\|"desert"\|"highlands", seed?:1..99999} → replace the whole scene. blank = the empty level space: a grid floor, a sky and one sun, nothing else (build a level, then Play). coast = the COAST_001 island. |
| terrain.stroke | {tool:"${TOOLS.join('\|')}", center:[x,z], radius:1..${LIMITS.radius}, strength:0.05..1, duration:0.05..${LIMITS.strokeSeconds}, invert?} → one brush stroke. |
| rng.seed | {seed?:uint32} → reset every seeded random stream (combat, fx, npc, weapons...) from one seed; returns the stream states. No seed: just read them. |
| terrain.reset | {seed?, preset?:"blank"\|"coast"} → regenerate the terrain only; scenery stays. |
| sand.pour | {at?:[x,z] (default: in front of the player), volume?:0.01..400 m3 (4), rate?:0.05..25 m3/s (1.2), height?:0.3..12 m (2.5), radius?:0.15..3 m (0.35)} → pour loose sand. It falls, piles into a heap at its angle of repose (34 deg), slumps and avalanches. Wheels and feet rut it. Not undoable. |
| sand.dig | {at:[x,z], volume?:0.01..50 m3, radius?:0.2..3} → scoop sand out (never below bedrock); the banks slump into the hole. |
| sand.state | {} → loose sand volume, active tiles, passes and per-frame milliseconds of the granular sim. |
| terrain.erode | {iterations?:1..400, talus?:0.05..3, engine?:"auto"\|"cpu"\|"gpu"} → thermal erosion: material slides off slopes steeper than talus (metres per cell). cpu = Rust/WASM kernel, gpu = WGSL compute when WebGPU is available (auto picks gpu from 200 iterations). Undoable. |
| renderer.preview | {on?:boolean} → show or hide the Rust WebGPU view (terrain, sea, grass drawn by the Rust engine, 3 draw calls) in a corner canvas. Approximated look; needs WebGPU. Returns adapter, draw calls and GPU time. |
| environment.set | {time:0..24, cloud:0..1, wind:0..1, windAng:-3.2..3.2, sea:0..1.2, tide:-0.8..0.9, fogAmount:0..8, fogHeight:0.2..4, fogShafts:0..2, interiorLight:0..1, haze:0..1, rain:0..1, bright:-1.5..1.5, warmth:-1..1, tint:-1..1, colour:0..1.6, contrast:0.7..1.5, edges:0..1, clock:0\|1} → any subset. clock 0 stops the time of day during Play. water.set is the same command. |
| environment.look | {look:${Object.keys(LOOKS).map(k=>'"'+k+'"').join('\|')}} → set the mood of the whole level: time, cloud, haze, rain and colour. One undo step; environment.set fine-tunes it. |
| scatter.add | {type?:"palm", center:[x,z], radius:2..60, count:1..60} → palms on dry land (max ${LIMITS.palms}). Generic prefab scatter is planned. |
| scatter.erase | {center:[x,z], radius:1..60} → remove palms in range. |
| boulder.drop | {x, z, kind?:"boulder"\|"crate"\|"barrel", radius?:0.3..3, height?:1..60} → drop a physics prop (max ${LIMITS.boulders}). Crates and barrels are lighter and can be grabbed, thrown and punched. |
| entity.physics | {id, mode:"dynamic"\|"static", mass?:0.5..5000} → make one placed model (asset or primitive) a real rigid body you can shove, punch, shoot, grab and throw, or fix it in place again. Saves with the scene. |
| physics.models | {mode?:"dynamic"\|"static"} → do that for every placed model at once. "dynamic" is the default. |
| hud.configure | {config:{scale?,opacity?,widgets?,touch?}} → configure First Light-style gameplay widgets and save the settings with the scene. |
| hud.state | Read the gameplay HUD configuration. |
| view.shoulder | {hand?:"left"\|"right", swap?:true} → set the dominant hand or switch the camera shoulder. |
| movement.get | {} → scene player movement profile, presets, property bounds and runtime support. |
| movement.set | {preset?:"balanced"\|"responsive"\|"deliberate"\|"parkour"\|"legacy",profile?:versionedProfile} → author the native local Blank controller. Undoable, saved with scene; Stop Play first. |
| session.set | {mode:"fps"\|"default", weapons?:"all"\|"none" (third person on a blank level), skate?:true (start on a board), loadout?:["pistol","rifle","shotgun","repeater"]} → how Play starts. "fps" puts Play in first person with fighters as shootable targets and weapon pickups going to the loadout (start empty-handed with loadout []). A project declares this once; a new scene resets it. |
| assetlink.use | {id (the shared asset id from 3D), place?:true, at?:[x,z], entityId?} → Promise: use an asset made in 3D (the stone panel) here and place it. The asset keeps a link (id, revision) and a snapshot, so it still renders when the source is gone. |
| assetlink.status | {assetId?} → Promise: for each shared asset (or one), state "current" \| "update" \| "pinned" \| "missing" with a message that says why. |
| assetlink.refresh | {assetId} → Promise: take the latest revision from 3D. Placed copies keep their entity id, transform and collision. Undoable. |
| assetlink.pin | {assetId, pin?:true} → Promise: stay on this revision (pin:false to follow updates again). Undoable. |
| asset.import | {id, name?, data?:base64 .glb \| url?, license:"CC0"\|"own"\|..., licenseEvidence (required unless license is "own"), source?, height?:metres, collider?:"bbox"\|"mesh"\|"none", physics?:{type,material?,mass?,ccd?}, use?:"weapon"\|"prop", at?} → Promise: a catalog asset from your own .glb. Persists in the browser and is embedded when you export. No licence, no import. |
| weapon.list | {} → every weapon.def (built-in and created). |
| weapon.create | {id, asset, name?, from?:"pistol"\|"rifle"\|"shotgun"\|"repeater", stats?:{dmg,range,pellets,spread,rate,recoil,bloom,kick,mag,reserve,reload}} → a weapon from any catalog asset (asset.catalog), defaults copied from `from`. Undoable. |
| weapon.set | {id, field, value} → change one field of a weapon.def (fields: ' + WFIELDS.join(', ') + '). Undoable. |
| weapon.give | {actor?:"player", id} → put the weapon in the player's hands (first person loadout, or third-person inventory in Play). |
| weapon.place | {id, at:[x,y,z]} → place a pickup.weapon for this def (entity.create under the hood). |
| breakable.hit | Play only: {id: entity id of a build.breakable, at?:[x,y,z], dir?:[x,y,z], power?:1..30} shatter it into Voronoi pieces (Rapier debris that sleeps and fades). Stop restores it. |
| breakable.state | Play only: the breakable pieces, whether each is broken, live and sleeping debris. |
| soma.skate | Blank Play: {enabled:true\|false} toggles riding a skateboard. |
| soma.state | SOMA Play telemetry for all subjects. Subject 0 is the player. |
| soma.control | SOMA Play action: mode, select, deck, push, fall, brace, profile, intent, rate, step, reset or debug. See docs/SOMA.md. |
| level.play | Start Play: a runtime is built from the placed entities (static pieces, dynamic props, fighters, pickups, cars, the player at spawn.player). Stop restores the editor untouched. |
| level.stop | Stop Play and return to the editor. Runtime state never reaches the saved entities. |
| level.new | {} → an empty Blank level (grid floor, sky, nothing else). |
| level.ground | {kind:"grid"\|"grass"\|"dirt"\|"sand"\|"reactive-sand"\|"snow"\|"concrete"\|"asphalt"\|"wet"} → what the level stands on. |
| level.kits | {} → the set pieces and game starts you can place: ids, names and what they are. |
| level.kit | {id, at?:[x,z], yawDeg?, seed?} → place a whole set (street, castle, skatepark, maze, bank ...) as ordinary objects, one undo step. |
| level.start | {id} → replace the blank level with a playable start (shooter, brawler, platformer, racer, scenic-drive, sand-drive, adventure, horror, stunts, skate, open). One undo brings the old level back. |
| level.scatter | {names:["nature.tree.oak"], at?:[x,z], radius?:1..120, count?:1..200, seed?} → many copies, turned and sized a little differently, never overlapping. One undo step. |
| level.sample | {} → place a small sample level (stairs, ramp, crates, pickups, fighters, a car) as one undo step. |
| project.list | {} → Promise: the shipped seed projects and your saved projects. |
| project.save | {name} → Promise: save the current scene as a named project (IndexedDB). |
| project.open | {id, scene?} → Promise: open a saved or seed project (at its start scene, or the named scene). Save writes back only the scene that was opened. |
| project.delete | {id} → Promise: delete a saved project. |
| project.export | {id} → Promise: download a saved project as .n0project (zip). |
| level.save | {} → the level as a .n0level.json document (n0ise.level v2: the entity records). |
| level.load | {doc} → replace the entities with a .n0level.json document (v1 prototype files and v2). Fails with a list of what could not be placed. |
| actor.spawn | {kind?:"brawler"\|"heavy"\|"dummy", x, z, yaw?} → a melee fighter (max ${LIMITS.fighters}). Fighters use the same body, controller and attacks as the player. |
| actor.clear | {} → remove every fighter (the player stays). |
| player.teleport | {x, z} → move the character. |
| spawn.set | {x, z, yaw?} → where the character starts. With no x,z it uses the character’s current spot. |
| world.import | {world:<.n0world object or JSON string>, at?:[x,z], name?} → validate with the shared n0world schema, then place its instances on a flat spot (or at). Returns the full report: placed count, repairs, and everything Core cannot do. Max ${LIMITS.worlds} worlds, ${LIMITS.worldInstances} instances each. |
| world.remove | {index?} → remove an imported world (the last one by default). |
| entity.create | {prefab:"prim.box"\|"prim.sphere"\|"prim.cylinder"\|"asset"\|"retail.convenience", id?, parent?, position:[x,y,z], rotation:[rx,ry,rz] in radians (or rotationDeg), scale, parameters:{...}, components:{collider:{type:"static"\|"none"}, render:{visible}}, tags?, state?} → a placed thing with a stable id. Errors carry {code, path}. |
| sdf | {op:"add"\|"get"\|"set"\|"describe", recipe:{sdf:1,res,crease,materials,tree}, id?, position, rotationDeg, scale, color, res, crease} → a signed-distance model: smooth-blended primitives (union, subtract, intersect with blend k) baked to a mesh, with analytic box colliders. It is the model.sdf prefab; recipe stays editable JSON. Build with the base at y=0. |
| entity.set | {id, position?, rotation?, rotationDeg?, scale?, parent?, parameters?, components?, state?, tags?} → change one entity. |
| entity.remove | {id} → remove it and its children. |
| component.add | {id, component:"health"\|"trigger"\|"pickup"\|"spawner"\|"character"\|"weapon"\|"ai", params?} → give any entity a component the fixed step reads (health: damage and death, trigger: trigger.enter/exit, pickup: pickup.collected, spawner: timed spawns, character: team, speed, contact damage, weapon: an Arsenal fired with entity.fire, ai: idle/follow/flee/patrol). Undoable. |
| component.remove | {id, component} → take a component off an entity. Undoable. |
| component.list | {} → the component types and their parameters. |
| entity.fire | {id, target?} → fire the weapon component of an entity (target is an entity id or "player"; in range it hurts). Play only. Raises weapon.fired / weapon.empty / weapon.reload.start / weapon.reloaded. |
| entity.reload | {id} → reload the weapon component of an entity. Play only. |
| entity.damage | {id, amount} → hurt (or heal with a negative amount) an entity with a health component. Play only; raises health.damaged and entity.died. |
| entity.inspect | {id} → the record, bounds, instance and collider counts. |
| entity.list | {} → every entity id with its prefab and position. |
| model.search | {query?, category?, kind?, source?:"furniture"\|"catalog"\|"imported"\|"polyhaven", limit?} → find models by name. Fuzzy ("couch" finds sofas), with sizes in metres. source:"polyhaven" lists online CC0 models (Promise). Example: {"cmd":"model.search","query":"chair"}. |
| model.categories | {} → the model categories, the kinds the scale table knows, and the sources. |
| model.add | {name (id, name, or "ph:<polyhaven id>"), at?:[x,z] or position?:[x,y,z], yawDeg?, facing?:[x,z], height?\|width?\|depth?\|size?:[w,h,d]\|scale?, snap?:"floor"\|"wall"\|"none", elevation?, collider?:"none", autoscale?, newId?} → Promise: put a model in the scene. Exact metres in, floor snap by default, wall snap turns the back to the nearest wall, colliders are built from the real geometry (no invisible walls). Example: {"cmd":"model.add","name":"sofa","at":[2,3],"yawDeg":90}. |
| model.set | {id, position? \| at?, yawDeg?, height?\|width?\|depth?\|size?\|scale?, collider?:"none"\|"static"} → move, turn or resize a placed model with exact metres. Undoable. |
| model.import | {id, data?:base64 \| url? \| files?, license:"own"\|"CC0"\|..., licenseEvidence?, name?, category?, kind?, height?:metres, unit?:0.01, collider?:"mesh"\|"bbox"\|"none"} → Promise: bring in your own .glb/.gltf (with textures)/.vrm/.zip. Size is checked against real-world scale and fixed when it is 100x off. |
| scale.check | {id?, all?} → compare placed objects with real-world sizes (door 2 m, chair 0.9 m, car 4.5 m, person 1.7 m...). Lists the ones that look wrong with a suggested scale. |
| scale.fix | {id?, height?} → rescale the objects scale.check flags (or one object to a height in metres). Undoable. |
| scale.audit | {all?} → measure every catalog asset and the main prefabs against the real-world table. |
| scene.library | {query?} → Promise: the scenes, worlds and projects that already exist, each with the command that loads it. |
| scene.template | {name, mode?:"replace"\|"merge", at?:[x,z]} → Promise: load an existing scene, world or project as a starting point. merge adds it to the current scene at [x,z]. |
| character.import | {id, data? \| url? \| files?, license:"own"\|..., height?:1.7, target?:"player"\|"all"\|<actor entity id>\|"none"} → Promise: import a rigged .glb/.gltf/.vrm character, rig it to the built-in locomotion and combat animation (no poke-through, scaled to height, feet on the ground), and make it the player or a fighter. |
| character.setup | {model:<imported id>, target?:"player"\|"all"\|<actor entity id>, height?} → Promise: apply an already imported character. Same result as character.import. |
| character.reset | {target?:"player"\|"all"} → back to the built-in block character. |
| character.list | {} → imported characters and who is using which. |
| asset.catalog | {query?, tags?, category?, limit?} → searchable catalog with size, triangle count and licence for each asset. |
| asset.inspect | {id} → full record: licence evidence, anchors, bounds. |
| asset.place | {assetId, at?:[x,z] (put on the ground) or position:[x,y,z], rotationDeg?, scale?, id?} → an entity from a catalog asset. Unknown ids fail with code asset.unknown. |
| prefab.build | {type:"retail.convenience", id?, seed?, parameters?:{width 8..24, depth 6..16, height 2.4..5, stock 0..1, condition:"new"\|"worn", wallColor}, at?:[x,z], yaw?} → an editable store: walls with a door and windows, shelves, a counter and thousands of stocked product instances. Same record, same result. |
| store.door | {id?, open?:boolean} → open, close or toggle the store door. |
| product.take | {id?, key?} → pick up a product (by key, or the nearest to the player). Saved with the scene. |
| product.return | {id?, key?} → put a product back (the last one taken by default). |
| interact.discover | {actor?:"player"\|actorId} → what that actor can do right now (any scene with interactive entities, not only Level Play): [{entity, type, verb, available, reason}]. |
| interact.perform | {entity, type:"open"\|"sit"\|"stand"\|"carry"\|"place"\|"consume", actor?} → run an affordance for the player or any fighter. Same path the Use key takes. Fails with interact.range / interact.busy and says why. |
| interact.use | {} → what the Use button does: take the nearest product, or toggle the nearest door. |
| mission.list | {} → the state of every mission in the running scene (Play only): status, flags, counters, objectives, seconds. |
| mission.start | {mission?:id\|title} → (re)start a mission that is not running. Missions with autostart begin with Play. |
| look.set | {night?:bool, floor?:0..2, hemi?:0..2, bloom?:0..2, threshold?:0..1} → the night look: light floor for reflections, bloom, headlights after dusk, visible beams in rain. Off in every other project. |
| weather.set | {rain:0..1} → target rain; wetness follows (wet roads, grip, spray, rain sound). Project commands can set it so a scene starts raining. |
| intro.set | {keys:[{t, pos:[x,y,z], look:[x,y,z], fov?}]} → store an intro fly-through (at least two keys). intro.play runs it; any key or tap skips. |
| intro.play | {} → play the stored intro camera path, then hand control back. |
| race.state | {} → the running race: state, racers, laps, results. Play only. |
| race.start | {} → start the countdown (the player must be in a car). AI drivers are created from the logic.race entity. |
| race.reset | {} → stop the race and remove AI cars. |
| race.respawn | {} → put the player car back on the road at the last checkpoint (the R key). |
| save.get | {path?} → read the game save (wallet, vehicles, phone, race.best, stats). Separate from the project; Stop never changes it. |
| save.set | {path, value} → write the game save, e.g. phone.volume. |
| save.reset | {} → wipe the game save for this project. |
| mechanics.get | {profile?:"drive.default"} → shared mechanics: handling profiles with versions and pins, project and object overrides, the resolved values for `profile` with the layer each came from (engine\|profile\|project\|object), and live cars (suspension travel, speed, input owner). |
| mechanics.set | {scope:"project"\|"object", field:"braking"\|"accel"\|"grip"\|"steering"\|"topSpeed", value:number\|null, profile?:"drive.default", id?:carId (object scope)} → set (or with null clear) one override. Undoable. Reaches every route that reads the profile, no scene file is edited. |
| mechanics.panel | {} → open or close the Mechanics & Physics workspace (F8): every shared setting with the layer it came from, edits undoable, Play tweaks temporary until applied. |
| mechanics.pin | {profile:"drive.default", version:number\|null} → pin this project to a shared profile version (null unpins). A newer shared version then never changes this project. Undoable. |
| biome.build | {biome:"city"\|"island"\|"desert"\|"highlands"\|"blank"} → a new, populated world: terrain, sky, scenery, cars, enemies and weapons ready for Play. {size?:3\|5 (city blocks per side), seed?:int}: a random seed is chosen unless given and returned; the same seed rebuilds the same world. Saved with the project. |
| stream.status | {} → streaming report: sectors (full, impostor), queue, memory estimate, pools, outrun guard. |
| stream.overlay | {on?:boolean} → show or hide the streaming debug overlay (sector map, pools, memory, queue). |
| stream.profile | {name:"phone"\|"laptop"\|"desktop"} → streaming radii and per-frame budget for a hardware class (chosen automatically by default). |
| stream.testworld | {eager?:boolean, extent?:256..4096, profile?} → a synthetic 1.5 km streamed city to try and measure streaming; eager builds everything at once (the naive baseline). |
| biome.reroll | {} → rebuild the current world with a new random seed (returns it). |
| spawn.quick | {what:"brawler"\|"heavy"\|"dummy"\|"coupe"\|"compact"\|"utility"\|"pistol"\|"rifle"\|"shotgun"\|"repeater"\|"crate"\|"barrel"\|"boulder"\|"health"\|"ammo", dist?} → place it in front of the player; live at once while playing. |
| sequence.play | {} → play the Direction sequence in the running world: camera, performers, doors and sound follow the shots, and control returns at direction.end. Needs Play (or First Light). |
| sequence.skip | {} → skip to the end: the same outcome as playing it (doors, positions, ambience, where control returns), one-shot sounds dropped, no effect twice. |
| sequence.stop | {} → stop where it is and give input back, without applying the rest. |
| sequence.state | {} → is it playing, time, route, the last result (how it ended, what was dropped) and the world outcome it left. |
| capture.still | {label?} → take a still from the running camera: a thumbnail plus a camera bookmark, saved to the sequence. |
| capture.take | {action:"start"\|"mark"\|"stop"\|"state", label?} → record the resolved game camera as a walk take. Mark adds a moment. Stop saves it as camera path only. |
| capabilities | {route?} → what Scout and Direct support per route (core.blank, core.city, core.streamed, first-light): supported, experimental or unsupported, with the scenario step that proves it. |
| phone.open | {app?: messages\|map\|music\|weather\|wallet\|camera} → raise the phone (it is a mesh in the character hand with a close camera). Play only. |
| phone.close | {} → put the phone away. |
| phone.state | {} → open?, current app, wallet, messages, vehicles owned, odometers, photo count. |
| phone.call | {from} → ring the phone: an incoming call from that contact (banner, ringtone, answer or decline). Play only. |
| phone.message | {from, text} → deliver a message to the phone (stored in the game save). |
| rules.emit | {event, data?} → publish an event on the bus (like a trigger would) so rules react to it. Play only. |
| mission.checkpoints | {id, steps:[{zone:entityId,text}]} → author an ordered course from existing Trigger zones using the existing mission rules; refuses custom rules. One undo step. |
| rules.check | {rules:[...]\|string} → check a rule list without running it. Returns the problems in plain words. |
| npc.greet | {} → the player says hello to the nearest NPC in front (Play only). Rude NPCs answer badly; a third hello makes them hostile. Key G. |
| npc.insult | {} → the player insults the nearest NPC in front. They turn hostile at once. Key V. |
| npc.state | {} → every NPC: mood, current goal, needs, what it is carrying or sitting on (Play only). |

### Prefabs (65)
| prefab | palette category |
|---|---|
| actor.brawler | - |
| actor.dummy | - |
| actor.heavy | - |
| asset | - |
| build.breakable | Build |
| build.platform | Build |
| district.building | District |
| district.cluster | Interiors |
| district.furniture | District |
| district.junction | District |
| district.neon | District |
| district.promenade | District |
| district.road | District |
| district.room | Interiors |
| district.scatter | District |
| district.slab | District |
| district.streetline | District |
| district.tower | District |
| drive.road | - |
| drive.stream | - |
| home.bed | Home |
| home.console | Home |
| home.lamp | Home |
| home.lift | Home |
| home.plant | Home |
| home.print | Home |
| home.rug | Home |
| home.shelf | Home |
| home.shutter | Home |
| home.sofa | Home |
| home.table | Home |
| home.tv | Home |
| home.wardrobe | Home |
| interact.chair | Interactive |
| interact.door | Interactive |
| interact.drink | Interactive |
| interact.parcel | Interactive |
| interact.product | - |
| interact.pump | - |
| light.point | Gameplay |
| logic.cutscene | Gameplay |
| logic.mission | Gameplay |
| logic.point | Gameplay |
| logic.race | Racing |
| logic.talk | Gameplay |
| logic.zone | Gameplay |
| model.sdf | - |
| nav.link | Navigation |
| pickup.ammo | - |
| pickup.health | - |
| pickup.pistol | - |
| pickup.rifle | - |
| pickup.shotgun | - |
| pickup.weapon | Pickups |
| prefab.group | - |
| prefab.instance | - |
| prim.box | - |
| prim.cylinder | - |
| prim.sphere | - |
| prop.barrel | Physics props |
| prop.boulder | Physics props |
| prop.crate | Physics props |
| race.gate | Racing |
| spawn.player | Gameplay |
| vehicle.car | Gameplay |

### Rule conditions, actions and events
- Conditions: flag, count, mission, objective, inZone, not
- Actions: set, add, say, objective, done, complete, fail, emit, timer, lock, unlock
- Events seen in the code: actor.killed, mission.objective, mission.objective.done, mission.started, npc.calmed, npc.goal, npc.hostile, npc.said, npc.startled, phone.meet, player.killed, race.checkpoint, race.countdown, race.finished, race.lap, race.ready, race.reset, race.respawn, race.results, race.reward, race.started, race.wrongway, rule.ran, time.advanced, timer, weapon.hit, zone.enter, zone.exit

### weapon.def fields settable with weapon.set
stats.dmg, stats.range, stats.pellets, stats.spread, fire.rate, fire.spread, fire.recoil, fire.bloom, fire.kick, ammo.mag, ammo.reserve, ammo.reload, ads.amount, ads.fov, len, grip.fp.scale, muzzle, sight, grip.fp.pos, grip.fp.rot, name, asset, fire.mode, sounds.fire, sounds.synth
<!-- /GENERATED -->
