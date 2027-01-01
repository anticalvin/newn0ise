import { LOOK_DEFAULTS, LOOK_KEYS, LOOKS, lookSettings, lookOf } from './looks.js';
import {checkMovement,movementCommand} from './movement-profile.js';
import {localWorkspaceKey,workspaceScope} from './creator-workspace.js';
import {checkCreatorBody} from './creator-body.js';
import {checkpointRules,checkpointZones,readCheckpointRules} from './checkpoint-authoring.js';
import {missionAssetCommand,MISSION_ASSET_COMMANDS} from './mission-asset.js';
import { FOG_DEFAULTS, fogSettings } from './atmosphere-profile.js';
import {isEphemeralGame} from './game-storage.js';
import { SURFACES } from './levelsurface.js';
import { setBoard } from './soma/board.js';
// SceneDocument + command boundary. EVERY mutation (UI, gamepad, console, agent) goes through exec(), which validates input, applies it
// within the stated limits, and records ONE reversible history entry. The same exec() is exposed to AI clients through src/studio-api.js
// (cmd:"core") and the MCP bridge (n0_core). Command list: COMMANDS below, documented in docs/CORE.md.
import { clamp } from './util.js';

import { EntityError } from './entities.js';
import { helpText } from './schema.js';
import { Economy } from './economy.js';
import { planCity, CITY_GEN_VERSION } from './citygen.js';
import { checkRules, parseRules } from './rules.js';
import { isDataComponent, describeComponents } from './components.js';
import { weapons as WDEF, FIELDS as WFIELDS, BUILTIN as WBUILTIN } from './weapondef.js';
import { putAutosave, getAutosave } from './projectstore.js';
import { DIRECTION, DIRECTION_DOC, runDirection } from './direction.js';
import { runDraft } from './directdraft.js';
import { compile } from './sequence.js';
import { capabilities } from './capabilities.js';
// what Direction may ask the running app: entity transforms, whether an asset or entity exists, the entities a find can return, and the current route (so a sequence authored elsewhere warns)
const directionCtx = a => ({ compile, player: a.player, entities: a.entities && { get: id => { try { return a.entities.get(id); } catch (e) { return null; } }, set: (id, o) => a.entities.set(id, o) }, route: a.sequence && a.sequence.route ? a.sequence.route() : (a.firstLight && a.firstLight.active ? 'first-light' : (a.lv && a.lv.rt ? 'core' : 'core')), resolveBind: id => { try { return id === 'player' || !!(a.entities && a.entities.recs && a.entities.recs.has(id)) || !!(a.assets && a.assets.has(id)) || !!(a.sequence && a.sequence.canBind && a.sequence.canBind(id)); } catch (e) { return false; } }, listEntities: () => { try { const st = a.sequence && a.sequence.stage(); return st && st.entities ? st.entities() : a.entities.list().map(e => ({ id: e.id, prefab: e.prefab, pos: e.position })); } catch (e) { return []; } }, initPoses: D => { try { const st = a.sequence && a.sequence.stage(); return st ? st.poses(Object.fromEntries(Object.entries(D.roles).map(([k, r]) => [k, r.bind]))) : {}; } catch (e) { return {}; } }, renderFrame: a.sequence && a.sequence.renderFrame ? (f, copy) => a.sequence.renderFrame(f, copy) : null });
import { HANDLING, FIELDS as HFIELDS, PROFILES as HPROFILES } from './handling.js';

export const FORMAT = 'n0ise.core.scene', VERSION = 4;
const KEY = 'n0ise.core.scene', OLD_KEY = 'n0ise.core.coast001';
const num = (v, d, a, b) => (Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, a, b) : d);
const TOOLS = ['raise', 'lower', 'smooth', 'flatten', 'sand', 'rock', 'grass'];

export const LIMITS = { fighters: 8, boulders: 60, palms: 1600, radius: 40, strokeSeconds: 3, worldInstances: 500, worlds: 8, undo: 80 };
import { rust } from './rustcore.js';
import { navCommand, NAV_COMMANDS } from './navcmd.js';
import { FILM_COMMANDS } from './filmworld.js';
import { resourceCommand, RESOURCE_COMMANDS } from './resourcecmd.js';
import { prefabCommand, PREFAB_COMMANDS } from './prefabcmd.js';
import { playCommand, PLAY_COMMANDS } from './playsession.js';
import { buildingCommand, BUILDING_COMMANDS } from './buildcmd.js';
import { modelScriptCommand, MODELSCRIPT_COMMANDS } from './modelscript.js';
import { geoCommand, GEO_COMMANDS } from './geocmd.js';
import { setProceduralGait, proceduralGait, clipLib } from './character.js';
import { stream, reseed, snapshot as rngSnapshot } from './rng.js';
const RND = stream('core/core');
export const COMMANDS = {
  'character.clips': '{on?:true|false} → switch every character between the animation clips (default, CC0 Universal Animation Library baked onto the rig) and the old procedural gait; no argument reports which is active.',
  ...NAV_COMMANDS,
  ...FILM_COMMANDS,
  ...RESOURCE_COMMANDS,
  ...PREFAB_COMMANDS,
  ...PLAY_COMMANDS,
  ...BUILDING_COMMANDS,
  ...MODELSCRIPT_COMMANDS,
  ...GEO_COMMANDS,
  undo: '{} → undo the last change.',
  redo: '{} → redo.',
  'scene.new': `{preset:"blank"|"coast"|"city"|"desert"|"highlands", seed?:1..99999} → replace the whole scene. blank = the empty level space: a grid floor, a sky and one sun, nothing else (build a level, then Play). coast = the COAST_001 island.`,
  'terrain.stroke': `{tool:"${TOOLS.join('|')}", center:[x,z], radius:1..${LIMITS.radius}, strength:0.05..1, duration:0.05..${LIMITS.strokeSeconds}, invert?} → one brush stroke.`,
  'rng.seed': '{seed?:uint32} → reset every seeded random stream (combat, fx, npc, weapons...) from one seed; returns the stream states. No seed: just read them.',
  'terrain.reset': '{seed?, preset?:"blank"|"coast"} → regenerate the terrain only; scenery stays.',
  'sand.pour': '{at?:[x,z] (default: in front of the player), volume?:0.01..400 m3 (4), rate?:0.05..25 m3/s (1.2), height?:0.3..12 m (2.5), radius?:0.15..3 m (0.35)} → pour loose sand. It falls, piles into a heap at its angle of repose (34 deg), slumps and avalanches. Wheels and feet rut it. Not undoable.',
  'sand.dig': '{at:[x,z], volume?:0.01..50 m3, radius?:0.2..3} → scoop sand out (never below bedrock); the banks slump into the hole.',
  'sand.state': '{} → loose sand volume, active tiles, passes and per-frame milliseconds of the granular sim.',
  'terrain.erode': '{iterations?:1..400, talus?:0.05..3, engine?:"auto"|"cpu"|"gpu"} → thermal erosion: material slides off slopes steeper than talus (metres per cell). cpu = Rust/WASM kernel, gpu = WGSL compute when WebGPU is available (auto picks gpu from 200 iterations). Undoable.',
  'renderer.preview': '{on?:boolean} → show or hide the Rust WebGPU view (terrain, sea, grass drawn by the Rust engine, 3 draw calls) in a corner canvas. Approximated look; needs WebGPU. Returns adapter, draw calls and GPU time.',
  'environment.set': '{time:0..24, cloud:0..1, wind:0..1, windAng:-3.2..3.2, sea:0..1.2, tide:-0.8..0.9, fogAmount:0..8, fogHeight:0.2..4, fogShafts:0..2, interiorLight:0..1, haze:0..1, rain:0..1, bright:-1.5..1.5, warmth:-1..1, tint:-1..1, colour:0..1.6, contrast:0.7..1.5, edges:0..1, clock:0|1} → any subset. clock 0 stops the time of day during Play. water.set is the same command.',
  'environment.look': `{look:${Object.keys(LOOKS).map(k=>'"'+k+'"').join('|')}} → set the mood of the whole level: time, cloud, haze, rain and colour. One undo step; environment.set fine-tunes it.`,
  'scatter.add': `{type?:"palm", center:[x,z], radius:2..60, count:1..60} → palms on dry land (max ${LIMITS.palms}). Generic prefab scatter is planned.`,
  'scatter.erase': '{center:[x,z], radius:1..60} → remove palms in range.',
  'boulder.drop': `{x, z, kind?:"boulder"|"crate"|"barrel", radius?:0.3..3, height?:1..60} → drop a physics prop (max ${LIMITS.boulders}). Crates and barrels are lighter and can be grabbed, thrown and punched.`,
  'entity.physics': '{id, mode:"dynamic"|"static", mass?:0.5..5000} → make one placed model (asset or primitive) a real rigid body you can shove, punch, shoot, grab and throw, or fix it in place again. Saves with the scene.',
  'physics.models': '{mode?:"dynamic"|"static"} → do that for every placed model at once. "dynamic" is the default.',
  'hud.configure': '{config:{scale?,opacity?,widgets?,touch?}} → configure First Light-style gameplay widgets and save the settings with the scene.',
  'hud.state': 'Read the gameplay HUD configuration.',
  'view.shoulder': '{hand?:"left"|"right", swap?:true} → set the dominant hand or switch the camera shoulder.',
  'movement.get': '{} → scene player movement profile, presets, property bounds and runtime support.',
  'movement.set': '{preset?:"balanced"|"responsive"|"deliberate"|"parkour"|"legacy",profile?:versionedProfile} → author the native local Blank controller. Undoable, saved with scene; Stop Play first.',
  'session.set': '{mode:"fps"|"default", weapons?:"all"|"none" (third person on a blank level), skate?:true (start on a board), loadout?:["pistol","rifle","shotgun","repeater"]} → how Play starts. "fps" puts Play in first person with fighters as shootable targets and weapon pickups going to the loadout (start empty-handed with loadout []). A project declares this once; a new scene resets it.',
  'assetlink.use': '{id (the shared asset id from 3D), place?:true, at?:[x,z], entityId?} → Promise: use an asset made in 3D (the stone panel) here and place it. The asset keeps a link (id, revision) and a snapshot, so it still renders when the source is gone.',
  'assetlink.status': '{assetId?} → Promise: for each shared asset (or one), state "current" | "update" | "pinned" | "missing" with a message that says why.',
  'assetlink.refresh': '{assetId} → Promise: take the latest revision from 3D. Placed copies keep their entity id, transform and collision. Undoable.',
  'assetlink.pin': '{assetId, pin?:true} → Promise: stay on this revision (pin:false to follow updates again). Undoable.',
  'asset.import': '{id, name?, data?:base64 .glb | url?, license:"CC0"|"own"|..., licenseEvidence (required unless license is "own"), source?, height?:metres, collider?:"bbox"|"mesh"|"none", physics?:{type,material?,mass?,ccd?}, use?:"weapon"|"prop", at?} → Promise: a catalog asset from your own .glb. Persists in the browser and is embedded when you export. No licence, no import.',
  'weapon.list': '{} → every weapon.def (built-in and created).',
  'weapon.create': '{id, asset, name?, from?:"pistol"|"rifle"|"shotgun"|"repeater", stats?:{dmg,range,pellets,spread,rate,recoil,bloom,kick,mag,reserve,reload}} → a weapon from any catalog asset (asset.catalog), defaults copied from `from`. Undoable.',
  'weapon.set': '{id, field, value} → change one field of a weapon.def (fields: ' + WFIELDS.join(', ') + '). Undoable.',
  'weapon.give': '{actor?:"player", id} → put the weapon in the player\'s hands (first person loadout, or third-person inventory in Play).',
  'weapon.place': '{id, at:[x,y,z]} → place a pickup.weapon for this def (entity.create under the hood).',
  'breakable.hit': 'Play only: {id: entity id of a build.breakable, at?:[x,y,z], dir?:[x,y,z], power?:1..30} shatter it into Voronoi pieces (Rapier debris that sleeps and fades). Stop restores it.',
  'breakable.state': 'Play only: the breakable pieces, whether each is broken, live and sleeping debris.',
  'soma.skate': 'Blank Play: {enabled:true|false} toggles riding a skateboard.',
  'soma.state': 'SOMA Play telemetry for all subjects. Subject 0 is the player.',
  'soma.control': 'SOMA Play action: mode, select, deck, push, fall, brace, profile, intent, rate, step, reset or debug. See docs/SOMA.md.',
  'level.play': 'Start Play: a runtime is built from the placed entities (static pieces, dynamic props, fighters, pickups, cars, the player at spawn.player). Stop restores the editor untouched.',
  'level.stop': 'Stop Play and return to the editor. Runtime state never reaches the saved entities.',
  'level.new': '{} → an empty Blank level (grid floor, sky, nothing else).',
  'level.ground': '{kind:"grid"|"grass"|"dirt"|"sand"|"reactive-sand"|"snow"|"concrete"|"asphalt"|"wet"} → what the level stands on.',
  'level.kits': '{} → the set pieces and game starts you can place: ids, names and what they are.',
  'level.kit': '{id, at?:[x,z], yawDeg?, seed?} → place a whole set (street, castle, skatepark, maze, bank ...) as ordinary objects, one undo step.',
  'level.start': '{id} → replace the blank level with a playable start (shooter, brawler, platformer, racer, scenic-drive, sand-drive, adventure, horror, stunts, skate, open). One undo brings the old level back.',
  'level.scatter': '{names:["nature.tree.oak"], at?:[x,z], radius?:1..120, count?:1..200, seed?} → many copies, turned and sized a little differently, never overlapping. One undo step.',
  'level.sample': '{} → place a small sample level (stairs, ramp, crates, pickups, fighters, a car) as one undo step.',
  'project.list': '{} → Promise: the shipped seed projects and your saved projects.',
  'project.save': '{name} → Promise: save the current scene as a named project (IndexedDB).',
  'project.open': '{id, scene?} → Promise: open a saved or seed project (at its start scene, or the named scene). Save writes back only the scene that was opened.',
  'project.delete': '{id} → Promise: delete a saved project.',
  'project.export': '{id} → Promise: download a saved project as .n0project (zip).',
  'project.exportPlayer': '{name?, id?, scope?:"scene", route?} → Promise: export the whole open local project (including edits) as offline HTML. An id publishes its saved version. Use scope:"scene" for just this scene.',
  'level.save': '{} → the level as a .n0level.json document (n0ise.level v2: the entity records).',
  'level.load': '{doc} → replace the entities with a .n0level.json document (v1 prototype files and v2). Fails with a list of what could not be placed.',
  'actor.spawn': `{kind?:"brawler"|"heavy"|"dummy", x, z, yaw?} → a melee fighter (max ${LIMITS.fighters}). Fighters use the same body, controller and attacks as the player.`,
  'actor.clear': '{} → remove every fighter (the player stays).',
  'player.teleport': '{x, z} → move the character.',
  'spawn.set': '{x, z, yaw?} → where the character starts. With no x,z it uses the character’s current spot.',
  'world.import': `{world:<.n0world object or JSON string>, at?:[x,z], name?} → validate with the shared n0world schema, then place its instances on a flat spot (or at). Returns the full report: placed count, repairs, and everything Core cannot do. Max ${LIMITS.worlds} worlds, ${LIMITS.worldInstances} instances each.`,
  'world.remove': '{index?} → remove an imported world (the last one by default).',
  'entity.create': '{prefab:"prim.box"|"prim.sphere"|"prim.cylinder"|"asset"|"retail.convenience", id?, parent?, position:[x,y,z], rotation:[rx,ry,rz] in radians (or rotationDeg), scale, parameters:{...}, components:{collider:{type:"static"|"none"}, render:{visible}}, tags?, state?} → a placed thing with a stable id. Errors carry {code, path}.',
  'sdf': '{op:"add"|"get"|"set"|"describe", recipe:{sdf:1,res,crease,materials,tree}, id?, position, rotationDeg, scale, color, res, crease} → a signed-distance model: smooth-blended primitives (union, subtract, intersect with blend k) baked to a mesh, with analytic box colliders. It is the model.sdf prefab; recipe stays editable JSON. Build with the base at y=0.',
  'entity.set': '{id, position?, rotation?, rotationDeg?, scale?, parent?, parameters?, components?, state?, tags?} → change one entity.',
  'entity.remove': '{id} → remove it and its children.',
  'component.add': '{id, component:"health"|"trigger"|"pickup"|"spawner"|"character"|"weapon"|"ai", params?} → give any entity a component the fixed step reads (health: damage and death, trigger: trigger.enter/exit, pickup: pickup.collected, spawner: timed spawns, character: team, speed, contact damage, weapon: an Arsenal fired with entity.fire, ai: idle/follow/flee/patrol). Undoable.',
  'component.remove': '{id, component} → take a component off an entity. Undoable.',
  'component.list': '{} → the component types and their parameters.',
  'entity.fire': '{id, target?} → fire the weapon component of an entity (target is an entity id or "player"; in range it hurts). Play only. Raises weapon.fired / weapon.empty / weapon.reload.start / weapon.reloaded.',
  'entity.reload': '{id} → reload the weapon component of an entity. Play only.',
  'entity.damage': '{id, amount} → hurt (or heal with a negative amount) an entity with a health component. Play only; raises health.damaged and entity.died.',
  'entity.inspect': '{id} → the record, bounds, instance and collider counts.',
  'entity.list': '{} → every entity id with its prefab and position.',
  'model.search': '{query?, category?, kind?, source?:"furniture"|"catalog"|"imported"|"polyhaven", limit?} → find models by name. Fuzzy ("couch" finds sofas), with sizes in metres. source:"polyhaven" lists online CC0 models (Promise). Example: {"cmd":"model.search","query":"chair"}.',
  'model.categories': '{} → the model categories, the kinds the scale table knows, and the sources.',
  'model.add': '{name (id, name, or "ph:<polyhaven id>"), at?:[x,z] or position?:[x,y,z], yawDeg?, facing?:[x,z], height?|width?|depth?|size?:[w,h,d]|scale?, snap?:"floor"|"wall"|"none", elevation?, collider?:"none", autoscale?, newId?} → Promise: put a model in the scene. Exact metres in, floor snap by default, wall snap turns the back to the nearest wall, colliders are built from the real geometry (no invisible walls). Example: {"cmd":"model.add","name":"sofa","at":[2,3],"yawDeg":90}.',
  'model.set': '{id, position? | at?, yawDeg?, height?|width?|depth?|size?|scale?, collider?:"none"|"static"} → move, turn or resize a placed model with exact metres. Undoable.',
  'model.import': '{id, data?:base64 | url? | files?, license:"own"|"CC0"|..., licenseEvidence?, name?, category?, kind?, height?:metres, unit?:0.01, collider?:"mesh"|"bbox"|"none"} → Promise: bring in your own .glb/.gltf (with textures)/.vrm/.zip. Size is checked against real-world scale and fixed when it is 100x off.',
  'scale.check': '{id?, all?} → compare placed objects with real-world sizes (door 2 m, chair 0.9 m, car 4.5 m, person 1.7 m...). Lists the ones that look wrong with a suggested scale.',
  'scale.fix': '{id?, height?} → rescale the objects scale.check flags (or one object to a height in metres). Undoable.',
  'scale.audit': '{all?} → measure every catalog asset and the main prefabs against the real-world table.',
  'scene.library': '{query?} → Promise: the scenes, worlds and projects that already exist, each with the command that loads it.',
  'scene.template': '{name, mode?:"replace"|"merge", at?:[x,z]} → Promise: load an existing scene, world or project as a starting point. merge adds it to the current scene at [x,z].',
  'character.import': '{id, data? | url? | files?, license:"own"|..., height?:1.7, target?:"player"|"all"|<actor entity id>|"none"} → Promise: import a rigged .glb/.gltf/.vrm character, rig it to the built-in locomotion and combat animation (no poke-through, scaled to height, feet on the ground), and make it the player or a fighter.',
  'character.setup': '{model:<imported id>, target?:"player"|"all"|<actor entity id>, height?} → Promise: apply an already imported character. Same result as character.import.',
  'character.reset': '{target?:"player"|"all"} → back to the built-in block character.',
  'character.list': '{} → imported characters and who is using which.',
  'asset.catalog': '{query?, tags?, category?, limit?} → searchable catalog with size, triangle count and licence for each asset.',
  'asset.inspect': '{id} → full record: licence evidence, anchors, bounds.',
  'asset.place': '{assetId, at?:[x,z] (put on the ground) or position:[x,y,z], rotationDeg?, scale?, id?} → an entity from a catalog asset. Unknown ids fail with code asset.unknown.',
  'prefab.build': '{type:"retail.convenience", id?, seed?, parameters?:{width 8..24, depth 6..16, height 2.4..5, stock 0..1, condition:"new"|"worn", wallColor}, at?:[x,z], yaw?} → an editable store: walls with a door and windows, shelves, a counter and thousands of stocked product instances. Same record, same result.',
  'store.door': '{id?, open?:boolean} → open, close or toggle the store door.',
  'product.take': '{id?, key?} → pick up a product (by key, or the nearest to the player). Saved with the scene.',
  'product.return': '{id?, key?} → put a product back (the last one taken by default).',
  'interact.discover': '{actor?:"player"|actorId} → what that actor can do right now (any scene with interactive entities, not only Level Play): [{entity, type, verb, available, reason}].',
  'interact.perform': '{entity, type:"open"|"sit"|"stand"|"carry"|"place"|"consume", actor?} → run an affordance for the player or any fighter. Same path the Use key takes. Fails with interact.range / interact.busy and says why.',
  'interact.use': '{} → what the Use button does: take the nearest product, or toggle the nearest door.',
  'mission.list': '{} → the state of every mission in the running scene (Play only): status, flags, counters, objectives, seconds.',
  'mission.start': '{mission?:id|title} → (re)start a mission that is not running. Missions with autostart begin with Play.',
  'look.set': '{night?:bool, floor?:0..2, hemi?:0..2, bloom?:0..2, threshold?:0..1} → the night look: light floor for reflections, bloom, headlights after dusk, visible beams in rain. Off in every other project.',
  'weather.set': '{rain:0..1} → target rain; wetness follows (wet roads, grip, spray, rain sound). Project commands can set it so a scene starts raining.',
  'intro.set': '{keys:[{t, pos:[x,y,z], look:[x,y,z], fov?}]} → store an intro fly-through (at least two keys). intro.play runs it; any key or tap skips.',
  'intro.play': '{} → play the stored intro camera path, then hand control back.',
  'race.state': '{} → the running race: state, racers, laps, results. Play only.',
  'race.start': '{} → start the countdown (the player must be in a car). AI drivers are created from the logic.race entity.',
  'race.reset': '{} → stop the race and remove AI cars.',
  'race.respawn': '{} → put the player car back on the road at the last checkpoint (the R key).',
  'save.get': '{path?} → read the game save (wallet, vehicles, phone, race.best, stats). Separate from the project; Stop never changes it.',
  'save.set': '{path, value} → write the game save, e.g. phone.volume.',
  'save.reset': '{} → wipe the game save for this project.',
  'mechanics.get': '{profile?:"drive.default"} → shared mechanics: handling profiles with versions and pins, project and object overrides, the resolved values for `profile` with the layer each came from (engine|profile|project|object), and live cars (suspension travel, speed, input owner).',
  'mechanics.set': '{scope:"project"|"object", field:"braking"|"accel"|"grip"|"steering"|"topSpeed", value:number|null, profile?:"drive.default", id?:carId (object scope)} → set (or with null clear) one override. Undoable. Reaches every route that reads the profile, no scene file is edited.',
  'mechanics.panel': '{} → open or close the Mechanics & Physics workspace (F8): every shared setting with the layer it came from, edits undoable, Play tweaks temporary until applied.',
  'mechanics.pin': '{profile:"drive.default", version:number|null} → pin this project to a shared profile version (null unpins). A newer shared version then never changes this project. Undoable.',
  ...DIRECTION_DOC,
  'biome.build': '{biome:"city"|"island"|"desert"|"highlands"|"blank"} → a new, populated world: terrain, sky, scenery, cars, enemies and weapons ready for Play. {size?:3|5 (city blocks per side), seed?:int}: a random seed is chosen unless given and returned; the same seed rebuilds the same world. Saved with the project.',
  'stream.status': '{} → streaming report: sectors (full, impostor), queue, memory estimate, pools, outrun guard.',
  'stream.overlay': '{on?:boolean} → show or hide the streaming debug overlay (sector map, pools, memory, queue).',
  'stream.profile': '{name:"phone"|"laptop"|"desktop"} → streaming radii and per-frame budget for a hardware class (chosen automatically by default).',
  'stream.testworld': '{eager?:boolean, extent?:256..4096, profile?} → a synthetic 1.5 km streamed city to try and measure streaming; eager builds everything at once (the naive baseline).',
  'biome.reroll': '{} → rebuild the current world with a new random seed (returns it).',
  'spawn.quick': '{what:"brawler"|"heavy"|"dummy"|"coupe"|"compact"|"utility"|"pistol"|"rifle"|"shotgun"|"repeater"|"crate"|"barrel"|"boulder"|"health"|"ammo", dist?} → place it in front of the player; live at once while playing.',
  'sequence.play': '{} → play the Direction sequence in the running world: camera, performers, doors and sound follow the shots, and control returns at direction.end. Needs Play (or First Light).',
  'sequence.skip': '{} → skip to the end: the same outcome as playing it (doors, positions, ambience, where control returns), one-shot sounds dropped, no effect twice.',
  'sequence.stop': '{} → stop where it is and give input back, without applying the rest.',
  'sequence.state': '{} → is it playing, time, route, the last result (how it ended, what was dropped) and the world outcome it left.',
  'capture.still': '{label?} → take a still from the running camera: a thumbnail plus a camera bookmark, saved to the sequence.',
  'capture.take': '{action:"start"|"mark"|"stop"|"state", label?} → record the resolved game camera as a walk take. Mark adds a moment. Stop saves it as camera path only.',
  'capabilities': '{route?} → what Scout and Direct support per route (core.blank, core.city, core.streamed, first-light): supported, experimental or unsupported, with the scenario step that proves it.',
  'phone.open': '{app?: messages|map|music|weather|wallet|camera} → raise the phone (it is a mesh in the character hand with a close camera). Play only.',
  'phone.close': '{} → put the phone away.',
  'phone.state': '{} → open?, current app, wallet, messages, vehicles owned, odometers, photo count.',
  'phone.call': '{from} → ring the phone: an incoming call from that contact (banner, ringtone, answer or decline). Play only.',
  'phone.message': '{from, text} → deliver a message to the phone (stored in the game save).',
  'rules.emit': '{event, data?} → publish an event on the bus (like a trigger would) so rules react to it. Play only.',
  ...MISSION_ASSET_COMMANDS,
  'mission.checkpoints': '{id, steps:[{zone:entityId,text}]} → author an ordered course from existing Trigger zones using the existing mission rules; refuses custom rules. One undo step.',
  'rules.check': '{rules:[...]|string} → check a rule list without running it. Returns the problems in plain words.',
  'npc.greet': '{} → the player says hello to the nearest NPC in front (Play only). Rude NPCs answer badly; a third hello makes them hostile. Key G.',
  'npc.insult': '{} → the player insults the nearest NPC in front. They turn hostile at once. Key V.',
  'npc.state': '{} → every NPC: mood, current goal, needs, what it is carrying or sitting on (Play only).',
  describe: '{} → this list plus the current limits.',
  state: '{} → a summary of the scene (preset, counts, environment, player, imported worlds).',
};

// history labels are commands ("terrain.stroke raise"); people see what they did ("raise terrain")
function restoreGame(a,doc) {
  a.setLevelSurface?.(doc.levelSurface);
  const s = doc.session;
  a.lv.plan = s?.mode === 'fps' ? {mode:'fps',loadout:Array.isArray(s.loadout) ? s.loadout.map(String) : []} : s?.mode === 'default' && (['all','none'].includes(s.weapons) || s.skate) ? {mode:'default',weapons:s.weapons === 'none' ? 'none' : 'all',...(s.skate ? {skate:true} : {})} : null;
  a.lv.movement = checkMovement(doc.movement);
  a.lv.profile = ['regular','light','heavy'].includes(doc.soma) ? doc.soma : 'regular';
}
const HIST = [[/^terrain\.stroke (\w+)/, (m) => m[1] + ' terrain'], [/^terrain\.reset/, () => 'terrain reset'], [/^terrain\.erode/, () => 'erosion'], [/^scatter\.add (\w+) x(\d+)/, m => m[2] + ' ' + m[1] + 's added'], [/^scatter\.erase x(\d+)/, m => m[1] + ' scattered items removed'], [/^prop\.drop (\w+)/, m => m[1] + ' dropped'], [/^actor\.spawn (\w+)/, m => m[1] + ' added'], [/^actor\.clear/, () => 'fighters cleared'], [/^spawn\.set/, () => 'spawn point'], [/^world\.remove (.+)/, m => 'removed ' + m[1]], [/^entity\.remove (.+)/, m => 'removed ' + m[1]], [/^entity\.physics (.+)/, m => 'physics on ' + m[1]], [/^entity\.set (.+)/, m => 'edit to ' + m[1]], [/^mechanics\.(set|pin) /, () => 'tuning change'], [/^environment\.set/, () => 'sky and sea']];
export const niceLabel = l => { l = String(l || ''); for (const [re, f] of HIST) { const m = re.exec(l); if (m) return f(m); } return l.replace(/[._]/g, ' '); };
export class Core {
  constructor(app) { this.a = app; this.hist = []; this.ptr = 0; this.listeners = new Set(); this.saveT = 0; this.limits = LIMITS; this.muted = false; }
  on(fn) { this.listeners.add(fn); }
  emit(label) { if (this.hist.length) this.backdrop = false; this.listeners.forEach(f => f(label)); this.dirty(); }
  push(e) { if (this.batching) { this.batching.push(e); return; } this.hist.length = this.ptr; this.hist.push(e); this.ptr = this.hist.length; if (this.hist.length > LIMITS.undo) { this.hist.shift(); this.ptr--; } this.emit(e.label); }
  // everything done inside fn is one undo step, however much it is
  batch(label, fn) {
    if (this.batching) return fn(); const es = this.batching = []; let r; try { r = fn(); } finally { this.batching = null; }
    if (es.length) this.push({ label, undo: () => es.slice().reverse().forEach(e => e.undo()), redo: () => es.forEach(e => e.redo()) }); return r;
  }
  // merge the last n history entries into one undo step (a room is a floor, four walls and a roof, and undoes as one)
  group(n, label) { if (n < 2 || this.ptr < n) return; const es = this.hist.splice(this.ptr - n, n); this.ptr -= n; this.push({ label, undo: () => es.slice().reverse().forEach(e => e.undo()), redo: () => es.forEach(e => e.redo()) }); }
  canUndo() { return this.ptr > 0; } canRedo() { return this.ptr < this.hist.length; }
  undo() { if (!this.canUndo()) return { ok: false, msg: 'Nothing to undo' }; const e = this.hist[--this.ptr]; e.undo(); this.emit('Undo ' + niceLabel(e.label)); return { ok: true, msg: 'Undid: ' + niceLabel(e.label) }; }
  redo() { if (!this.canRedo()) return { ok: false, msg: 'Nothing to redo' }; const e = this.hist[this.ptr++]; e.redo(); this.emit('Redo ' + niceLabel(e.label)); return { ok: true, msg: 'Redid: ' + niceLabel(e.label) }; }

  // called by the live brush: commit a finished stroke as one undo entry
  commitStroke(tool, patch) {
    if (!patch) return; const a = this.a;
    this.push({ label: 'terrain.stroke ' + tool, undo: () => { a.terrain.applyPatch(patch, 'before'); a.afterTerrain(); }, redo: () => { a.terrain.applyPatch(patch, 'after'); a.afterTerrain(); } });
    a.afterTerrain();
  }
  // whole-scene history entry from two snapshots
  pushScene(label, before, after) { const a = this.a; this.push({ label, undo: () => a.restoreScene(before), redo: () => a.restoreScene(after) }); }

  exec(cmd) {
    const a = this.a; let c; try { c = typeof cmd === 'string' ? JSON.parse(cmd) : cmd; } catch (e) { return { ok: false, msg: 'Bad JSON' }; }
    if (!c || typeof c.cmd !== 'string') return { ok: false, msg: 'Missing "cmd". Run {"cmd":"describe"} for the list.' };
    try {
      const em = a.engine && a.engine.exec(c, this); if (em !== undefined) return em;   // a Module (projects/templates/*) claimed it
      switch (c.cmd) {
        case 'undo': return this.undo();
        case 'redo': return this.redo();
        case 'describe': return { ok: true, commands: { ...COMMANDS, ...(a.engine ? a.engine.commands() : {}) }, prefabs: this.a.entities.describePrefabs(), limits: LIMITS, units: 'metres, hours, radians for windAng', world: '256 x 256 m, x and z from -128 to 128, y up' };
        case 'state': return { ok: true, ...a.summary() };
        case 'scene.new': {
          const preset = ['coast', 'blank', 'island', 'city', 'desert', 'highlands'].includes(c.preset) ? c.preset : null; if (!preset) return { ok: false, msg: 'preset must be "blank" or "coast"' };
          if (a.ui && a.ui.startOpen) a.ui.hideStart();   // the new scene is what you asked to see, not the menu over it
          const before = a.snapshot(); reseed(num(c.seed, 101, 1, 99999)); a.newScene(preset, num(c.seed, 101, 1, 99999)); this.pushScene('scene.new ' + preset, before, a.snapshot());
          return { ok: true, msg: preset === 'blank' ? 'Blank level' : preset === 'island' ? 'Blank island' : 'Coast demo' };
        }
        case 'terrain.stroke': {
          const [x, z] = c.center || [c.x, c.z]; if (!Number.isFinite(+x) || !Number.isFinite(+z)) return { ok: false, msg: 'center [x,z] required' };
          const tool = TOOLS.includes(c.tool) ? c.tool : null; if (!tool) return { ok: false, msg: 'unknown tool (use ' + TOOLS.join(', ') + ')' };
          const R = num(c.radius, 10, 1, LIMITS.radius), s = num(c.strength, 0.5, 0.05, 1), dur = num(c.duration, 0.6, 0.05, LIMITS.strokeSeconds);
          a.terrain.beginStroke(); for (let i = 0; i < 12; i++) a.terrain.brush(tool, +x, +z, R, s, dur / 12, !!c.invert);
          const patch = a.terrain.endStroke(); if (!patch) return { ok: false, msg: 'Nothing changed' };
          this.commitStroke(tool, patch); return { ok: true, msg: `${tool} @ ${(+x).toFixed(0)},${(+z).toFixed(0)}` };
        }
        case 'rng.seed': { if (c.seed !== undefined) reseed(num(c.seed, 0, 0, 4294967295)); return { ok: true, streams: rngSnapshot() }; }
        case 'terrain.reset': {
          const before = a.snapshotTerrain(), preset = c.preset === 'blank' ? 'blank' : c.preset === 'coast' ? 'coast' : a.terrain.preset;
          reseed(num(c.seed, 101, 1, 99999)); a.terrain.generate(num(c.seed, 101, 1, 99999), preset); a.afterTerrain(true); const after = a.snapshotTerrain();
          this.push({ label: 'terrain.reset', undo: () => { a.restoreTerrain(before); }, redo: () => { a.restoreTerrain(after); } }); return { ok: true, msg: 'Terrain regenerated' };
        }
        case 'renderer.preview': {
          const on = c.on !== false;
          if (!on) { rust.stopView(); return { ok: true, msg: 'Rust view off' }; }
          return rust.startView().then(ok => ok ? { ok: true, msg: 'Rust WebGPU view on', ...rust.viewInfo() } : { ok: false, msg: 'Rust view unavailable: ' + (rust.viewError || 'no WebGPU') });
        }
        case 'sand.pour': case 'sand.dig': case 'sand.state': {
          const sw = a.sandw; if (!sw) return { ok: false, msg: 'Sand sim not available' }; if (!sw.ready || sw.stale) sw.rebuild();
          if (c.cmd === 'sand.state') return { ok: true, volume: +sw.sim.volume().toFixed(3), tiles: sw.activeTiles, sources: sw.sources.length, msPerFrame: sw.frames ? +(sw.ms / sw.frames).toFixed(3) : 0, msg: 'sand' };
          let [x, z] = c.at || [c.x, c.z]; if (!Number.isFinite(+x) || !Number.isFinite(+z)) { const P = a.player, yaw = P ? (P.ryaw ?? P.yaw ?? 0) : 0; if (!P) return { ok: false, msg: 'at [x,z] required' }; x = P.pos.x + Math.sin(yaw) * 4; z = P.pos.z + Math.cos(yaw) * 4; }
          x = +x; z = +z;
          if (c.cmd === 'sand.dig') { const got = sw.sim.scoop(x, z, num(c.volume, 1, 0.01, 50), num(c.radius, 0.6, 0.2, 3)); return { ok: true, removed: +got.toFixed(3), msg: `dug ${got.toFixed(2)} m3` }; }
          const r = sw.pour(x, z, { volume: c.volume, rate: c.rate, height: c.height, radius: c.radius }); return { ok: true, ...r, at: [+x.toFixed(2), +z.toFixed(2)], msg: `pouring ${r.volume} m3 over ${r.seconds.toFixed(1)} s` };
        }
        case 'terrain.erode': {
          const it = num(c.iterations, 30, 1, 400), talus = num(c.talus, 0.35, 0.05, 3), eng = ['cpu', 'gpu', 'auto'].includes(c.engine) ? c.engine : 'auto';
          const before = a.snapshotTerrain();
          const done = (ms, path) => { a.afterTerrain(true); const after = a.snapshotTerrain(); this.push({ label: 'terrain.erode', undo: () => { a.restoreTerrain(before); }, redo: () => { a.restoreTerrain(after); } }); return { ok: true, msg: `Eroded ${it} steps on the ${path} in ${ms.toFixed(1)} ms`, ms, path }; };
          const cpu = () => { const t = performance.now(); a.terrain.erode(it, talus); return done(performance.now() - t, rust.ok ? 'CPU (Rust)' : 'CPU (JS)'); };
          if ((eng === 'gpu' || (eng === 'auto' && it >= 200)) && rust.gpuState === 'ready') return rust.erodeGpu(a.terrain.h, it, talus).then(r => { if (!r) return cpu(); a.terrain.dirtyH = true; a.terrain.rev++; return done(r.ms, 'GPU' + (r.gpuMs >= 0 ? ` (${r.gpuMs.toFixed(2)} ms on the device)` : '')); });
          return cpu();
        }
        case 'environment.look': { const v = lookOf(c.look); if (!v) return { ok: false, code: 'look.unknown', path: 'look', msg: `Unknown look "${c.look}". Use one of ${Object.keys(LOOKS).join(', ')}` }; const r = this.exec({ cmd: 'environment.set', ...v }); return r.ok ? { ...r, look: c.look, msg: LOOKS[c.look].name } : r; }
        case 'environment.set': case 'water.set': {
          const keys = ['time', 'cloud', 'wind', 'windAng', 'sea', 'tide','fogAmount','fogHeight','fogShafts','interiorLight',...Object.keys(LOOK_KEYS)], before = { ...FOG_DEFAULTS, ...LOOK_DEFAULTS, ...a.env.p }, ch = {};
          const rng = { time: [0, 24], cloud: [0, 1], wind: [0, 1], windAng: [-3.2, 3.2], sea: [0, 1.2], tide: [-0.8, 0.9], fogAmount:[0,8], fogHeight:[.2,4], fogShafts:[0,2],interiorLight:[0,1], ...Object.fromEntries(Object.entries(LOOK_KEYS).map(([k,v])=>[k,[v[1],v[2]]])) };
          for (const k of keys) if (c[k] != null) ch[k] = num(c[k], before[k], rng[k][0], rng[k][1]);
          if (!Object.keys(ch).length) return { ok: false, msg: 'no valid fields' };
          a.env.set(ch); const after = { ...a.env.p };
          this.push({ label: c.cmd, undo: () => { a.env.set(before); }, redo: () => { a.env.set(after); } }); return { ok: true, msg: Object.entries(ch).map(([k, v]) => k + '=' + (+v).toFixed(2)).join(' ') };
        }
        case 'scatter.add': {
          if (c.type && c.type !== 'palm') return { ok: false, msg: 'only "palm" is scattered so far (generic prefab scatter is planned)' };
          const [x, z] = c.center || [0, 0], R = num(c.radius, 12, 2, 60), n = num(c.count, 8, 1, 60), rnd = Math.random, made = [];
          for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
            const r = Math.sqrt(rnd()) * R, th = rnd() * 6.283, px = x + Math.cos(th) * r, pz = z + Math.sin(th) * r, h = a.terrain.hAt(px, pz);
            if (h < a.env.p.tide + 0.6 || a.terrain.nAt(px, pz).y < 0.72 || (a.surface && !a.surface().vegetationOk(px, pz, h)) || a.palms.items.some(p => Math.hypot(p.x - px, p.z - pz) < 3.2)) continue;
            const it = a.palms.add(px, pz, 0.75 + rnd() * 0.55, rnd() * 6.28); if (it) { made.push(it); i++; }
          }
          if (!made.length) return { ok: false, msg: 'No valid ground in range (palms need dry land, not too steep, and not on roads, paving or building footprints)' };
          this.push({ label: 'scatter.add palm x' + made.length, undo: () => made.forEach(p => a.palms.remove(p)), redo: () => made.forEach(p => { a.palms.items.push(p); a.palms.rebuild(); }) });
          return { ok: true, msg: made.length + ' palms' };
        }
        case 'scatter.erase': {
          const [x, z] = c.center || [0, 0], gone = a.palms.removeIn(+x, +z, num(c.radius, 8, 1, 60)); if (!gone.length) return { ok: false, msg: 'Nothing to erase' };
          this.push({ label: 'scatter.erase x' + gone.length, undo: () => gone.forEach(p => { a.palms.items.push(p); a.palms.rebuild(); }), redo: () => gone.forEach(p => a.palms.remove(p)) });
          return { ok: true, msg: gone.length + ' removed' };
        }
        case 'boulder.drop': {
          if (a.boulders.items.length >= LIMITS.boulders) return { ok: false, msg: 'Prop limit reached (' + LIMITS.boulders + ')' };
          const kind = ['boulder', 'crate', 'barrel'].includes(c.kind) ? c.kind : 'boulder', x = num(c.x, 0, -120, 120), z = num(c.z, 0, -120, 120);
          const r = kind === 'boulder' ? num(c.radius, 0.7 + RND() * 1.1, 0.3, 3) : num(c.radius, 0.42 + RND() * 0.14, 0.25, 1.2);
          const y = Math.max(a.terrain.hAt(x, z), a.env.p.tide) + num(c.height, kind === 'boulder' ? 14 : 3, 1, 60), b = a.boulders.add(x, y, z, r, undefined, kind);
          this.push({ label: 'prop.drop ' + kind, undo: () => a.boulders.remove(b), redo: () => a.boulders.readd(b, x, y, z) });
          return { ok: true, msg: kind + ' r=' + r.toFixed(1) };
        }
        case 'entity.physics': {
          const id = String(c.id), rec = a.entities.get(id), mode = c.mode === 'static' ? 'static' : 'dynamic'; if (!a.dyn.eligible(rec)) return { ok: false, msg: id + ' is a ' + rec.prefab + ' and cannot be made a rigid body (models and primitives only, not parented ones)' };
          const before = structuredClone(rec.components), col = { type: mode, ...(c.mass !== undefined ? { mass: num(c.mass, 20, 0.5, 5000) } : {}) };
          a.entities.set(id, { components: { collider: col } }); this.push({ label: 'entity.physics ' + id, undo: () => { a.entities.set(id, { components: before.collider ? { collider: before.collider } : { collider: { type: 'static' } } }); }, redo: () => { a.entities.set(id, { components: { collider: col } }); } });
          return { ok: true, msg: id + ' is ' + mode };
        }
        case 'physics.models': {
          const mode = c.mode === 'static' ? 'static' : 'dynamic', n = a.dyn.setAll(mode); return { ok: true, msg: n + ' model' + (n === 1 ? '' : 's') + ' ' + (mode === 'dynamic' ? 'now physical' : 'fixed in place') };
        }
        case 'interact.discover': case 'interact.perform': {
          const w = a.lv.rt ? a.lv.rt.interact : a.entities && a.entities.size ? a.worldInteract() : null; if (!w) return { ok: false, code: 'interact.idle', msg: 'Nothing interactive in the scene. Place a door, chair or drink first.' };
          const who = c.actor == null || c.actor === 'player' ? a.player : a.combat.actors.find(x => x.id === c.actor); if (!who) return { ok: false, code: 'interact.actor', msg: `No actor "${c.actor}".`, path: 'actor' };
          if (c.cmd === 'interact.discover') return { ok: true, msg: '', list: w.discover(who).map(({ aff, ...d }) => d) };
          if (!c.type) return { ok: false, code: 'interact.invalid', msg: 'type is required', path: 'type' };
          return w.perform(who, c.entity, String(c.type));
        }
        case 'npc.greet': case 'npc.insult': case 'npc.state': {
          const rt = a.lv.rt; if (!rt) return { ok: false, code: 'npc.idle', msg: 'NPCs live in Play. Start Play first (level.play).' };
          if (c.cmd !== 'npc.state') return a.lv.speak(c.cmd === 'npc.greet' ? 'greet' : 'insult');
          return { ok: true, msg: '', npcs: rt.actors.filter(x => x.social).map(x => { const s = x.social, st = rt.interact.state(x); return { npc: x.id, entity: x.fromEntity, kind: x.kind, mood: s.mood, goal: s.goal ? (Array.isArray(s.goal) ? 'patrol' : s.goal.type + ' ' + s.goal.entity) : null, needs: Object.fromEntries(Object.entries(s.need).map(([k, v]) => [k, +v.toFixed(2)])), sitting: st.seat ? st.seat.id : null, carrying: st.carrying ? st.carrying.id : null, hp: Math.round(x.hp) }; }) }; }
        case 'prefab.create': case 'prefab.variant': case 'prefab.place': case 'prefab.apply': case 'prefab.revert': case 'prefab.unpack': case 'prefab.list': case 'prefab.inspect': case 'prefab.delete': case 'prefab.export': case 'prefab.import': return prefabCommand(a, this, c);
        case 'geo.import': case 'geo.reimport': case 'geo.list': case 'geo.inspect': case 'geo.override': case 'geo.build': case 'geo.delete': return geoCommand(a, this, c);
        case 'modelscript.build': case 'modelscript.get': case 'modelscript.list': case 'modelscript.examples': return modelScriptCommand(a, this, c).catch(e => ({ ok: false, code: e.code || 'modelscript.error', msg: e.message }));
        case 'building.create': case 'building.furnish': case 'building.inspect': case 'building.list': return buildingCommand(a, this, c);
        case 'play.status': case 'play.apply': case 'play.inspect': case 'play.start': case 'play.pause': case 'play.resume': case 'play.step': case 'play.stop': return playCommand(a, this, c);
        case 'storage.status': case 'storage.prune': case 'resource.list': case 'resource.pipeline': case 'resource.inspect': case 'resource.rename': case 'resource.move': case 'resource.replace': case 'resource.delete': case 'resource.check': case 'resource.sync': return resourceCommand(a, this, c);
        case 'film.guide': case 'film.world': case 'film.place': case 'film.edit': case 'film.shots': case 'film.play': case 'film.look': case 'film.stop': case 'film.still': case 'film.clear': return a.film.run(c, this);
        case 'nav.build': case 'nav.status': case 'nav.path': case 'nav.debug': case 'nav.link': case 'nav.assign': case 'nav.walkers': case 'nav.pedestrians': return navCommand(a, this, c);
        case 'character.clips': { if (c.on !== undefined) setProceduralGait(!c.on); return { ok: true, msg: proceduralGait() ? 'Procedural gait' : clipLib() ? 'Animation clips: ' + Object.keys(clipLib().clips).length + ' clips (' + clipLib().source.split(',')[0] + ')' : 'Clips not loaded yet; procedural gait', on: !proceduralGait() && !!clipLib() }; }
        case 'look.set': return a.nightlook.set(c);
        case 'biome.build': return a.biomes.create(String(c.biome || ''), { size: c.size, seed: c.seed });
        case 'stream.status': return { ok: true, msg: '', ...a.streaming.report() };
        case 'stream.overlay': { const on = c.on === undefined ? !a.streaming.overlay.on : !!c.on; a.streaming.overlay.show(on); return { ok: true, msg: on ? 'Streaming overlay on' : 'Streaming overlay off', on }; }
        case 'stream.profile': return a.streaming.setProfile(String(c.name || '')) ? { ok: true, msg: 'Streaming profile ' + c.name } : { ok: false, code: 'stream.profile', msg: 'Use phone, laptop or desktop.' };
        case 'stream.testworld': return a.streaming.startTestWorld({ eager: !!c.eager, extent: Math.max(256, Math.min(4096, +c.extent || 1536)), profile: c.profile });
        case 'biome.reroll': return a.biomes.reroll();
        case 'spawn.quick': return a.biomes.spawn(String(c.what || ''), c.dist);
        case 'sequence.play': return a.sequence.play();
        case 'sequence.skip': return a.sequence.skip();
        case 'sequence.stop': return a.sequence.stop();
        case 'sequence.state': return a.sequence.state();
        case 'capture.still': return a.capture.still(c.label);
        case 'capture.take': { const C = a.capture; if (c.action === 'start') return C.start(); if (c.action === 'mark') return C.mark(c.label); if (c.action === 'stop') return C.stop(c.label); if (c.action === 'state' || !c.action) return { ok: true, msg: '', recording: C.recording, elapsed: Math.round(C.elapsed * 100) / 100, marks: C.marks, viewfinder: C.viewfinderOpen }; return { ok: false, code: 'capture.action', msg: 'action is start, mark, stop or state.', path: 'action' }; }
        case 'capabilities': return capabilities(a, c.route);
        case 'phone.open': return a.phone.show(c.app);
        case 'phone.close': return a.phone.close();
        case 'phone.state': { const S = a.save; return { ok: true, open: a.phone.open, locked: a.phone.os.locked, battery: Math.round(a.phone.host.battery()), unread: a.phone.store.unread(), photoCount: a.phone.store.photos().length, app: a.phone.app, wallet: S.get('wallet'), owned: S.get('vehicles.owned'), odometer: S.get('vehicles.odo'), messages: S.get('phone.messages'), photos: S.get('phone.photos') || 0, music: a.phone.music.on ? a.phone.music.name : null }; }
        case 'phone.call': { if (!c.from) return { ok: false, code: 'phone.invalid', msg: 'from is required' }; return a.phone.incoming(String(c.from)) ? { ok: true, msg: 'Ringing' } : { ok: false, code: 'phone.busy', msg: 'A call is already active' }; }
        case 'phone.message': if (!c.from || !c.text) return { ok: false, code: 'phone.invalid', msg: 'from and text are required' }; a.phone.say(String(c.from), String(c.text)); return { ok: true, msg: 'Delivered' };
        case 'race.state': case 'race.start': case 'race.reset': case 'race.respawn': { const w = a.lv && a.lv.rt && a.lv.rt.race; if (!w) return { ok: false, code: 'race.idle', msg: 'Press Play first; races only run in Play.' }; if (c.cmd === 'race.state') return { ok: true, ...w.describe() }; return w[c.cmd.slice(5)](); }
        case 'save.get': return { ok: true, value: c.path ? a.save.get(String(c.path)) : a.save.d };
        case 'save.set': if (!c.path) return { ok: false, code: 'save.invalid', msg: 'path is required', path: 'path' }; a.save.set(String(c.path), c.value); return { ok: true, msg: 'Saved ' + c.path };
        case 'save.reset': a.save.reset(); return { ok: true, msg: 'Game save cleared' };
        case 'intro.set': return a.intro.set(c.keys);
        case 'intro.play': return a.intro.play();
        case 'weather.set': { const r = +c.rain; if (!(r >= 0 && r <= 1)) return { ok: false, code: 'weather.invalid', msg: 'rain must be between 0 and 1', path: 'rain' }; a.weather.set(r); if (a.level) a.env.p.rain = r; return { ok: true, msg: 'Rain ' + r }; }
        case 'mission.list': case 'mission.start': case 'rules.emit': {
          const w = a.lv.rt && a.lv.rt.rules; if (!w) return { ok: false, code: 'rules.idle', msg: 'Missions run in Play. Start Play first (level.play).' };
          if (c.cmd === 'mission.list') return { ok: true, msg: '', missions: w.snapshot() };
          if (c.cmd === 'rules.emit') { if (!c.event) return { ok: false, code: 'rules.invalid', msg: 'event is required', path: 'event' }; a.events.emit(String(c.event), c.data || {}); return { ok: true, msg: 'Emitted ' + c.event }; }
          const m = w.find(c.mission); if (!m) return { ok: false, code: 'rules.unknown', msg: `No mission "${c.mission ?? ''}" in this scene. Add a Mission from the Gameplay palette.`, path: 'mission' };
          if (m.status === 'active') return { ok: false, code: 'rules.busy', msg: m.title + ' is already running.' };
          w.restart(m); return { ok: true, msg: 'Started ' + m.title };
        }
        case 'mission.asset.export': case 'mission.asset.check': case 'mission.asset.import': return missionAssetCommand(a,this,c);
        case 'mission.checkpoints': {try{if(a.play?.playing||a.mode!=='edit')return {ok:false,msg:'Stop Play before editing a course.'};const rec=a.entities.get(String(c.id));if(rec.prefab!=='logic.mission')return {ok:false,msg:'Choose an existing Mission entity.'};if(readCheckpointRules(rec.id,rec.parameters.rules)===null)return {ok:false,msg:'Custom rules are present. They were not replaced.'};const rules=checkpointRules(rec.id,c.steps,checkpointZones(a.entities.recs.values()));return this.entityCmd({cmd:'entity.set',id:rec.id,parameters:{rules:JSON.stringify(rules)}});}catch(e){return {ok:false,msg:e.message,code:'mission.checkpoints'};}}
        case 'rules.check': { let rules = c.rules; if (typeof rules === 'string') { try { rules = parseRules(rules); } catch (e) { return { ok: false, code: 'rules.invalid', msg: e.message, path: 'rules' }; } } const problems = checkRules(rules); return { ok: !problems.length, msg: problems.length ? problems[0] : 'Rules are valid', problems }; }
        case 'hud.configure': { const config = a.hud.configure(c.config); this.dirty(); return { ok: true, config }; }
        case 'hud.state': return { ok: true, config: structuredClone(a.hud.gameplay.config) };
        case 'view.shoulder': {
          if (c.hand != null && c.hand !== 'left' && c.hand !== 'right') return { ok: false, code: 'view.hand', msg: 'Choose left or right.' };
          if (c.hand) a.aimv.setHandedness(c.hand);
          if (c.swap) a.aimv.swapShoulder();
          return { ok: true, hand: a.player.character.handedness, shoulder: a.aimv.shoulder > 0 ? 'right' : 'left' };
        }
        case 'movement.get': case 'movement.set': return movementCommand(a,this,c);
        case 'session.set': { const m = c.mode === 'fps' ? 'fps' : c.mode === 'default' || c.mode == null ? null : undefined; if (m === undefined) return { ok: false, code: 'session.mode', msg: 'mode must be "fps" or "default"', path: 'mode' }; if (c.weapons !== undefined && !['all', 'none'].includes(c.weapons)) return { ok: false, code: 'session.weapons', msg: 'weapons must be "all" or "none"', path: 'weapons' }; if (!m && (c.weapons || c.skate)) { a.lv.plan = { mode: 'default', weapons: c.weapons || 'all', ...(c.skate === true ? { skate: true } : {}) }; return { ok: true, msg: c.weapons === 'none' ? 'Play starts empty-handed. Weapons come from pickups.' : 'Play starts with every weapon' }; } a.lv.plan = m ? { mode: m, loadout: Array.isArray(c.loadout) ? c.loadout.map(String) : [] } : null; return { ok: true, msg: m ? 'Play will start in first person' : 'Play starts as usual' }; }
        case 'assetlink.use': return a.assetlink.use(String(c.id), { place: c.place !== false, at: c.at, id: c.entityId }).catch(e => ({ ok: false, code: e.code || 'assetlink.invalid', msg: e.message }));
        case 'assetlink.status': return (c.assetId ? a.assetlink.status(String(c.assetId)).then(r => ({ ...r, assets: [r] })) : Promise.all(a.assetlink.linked().map(l => a.assetlink.status(l.assetId))).then(assets => ({ ok: true, assets }))).catch(e => ({ ok: false, code: 'assetlink.invalid', msg: e.message }));
        case 'assetlink.refresh': return a.assetlink.refresh(String(c.assetId)).catch(e => ({ ok: false, code: e.code || 'assetlink.invalid', msg: e.message }));
        case 'assetlink.pin': return a.assetlink.pin(String(c.assetId), c.pin !== false).catch(e => ({ ok: false, code: e.code || 'assetlink.invalid', msg: e.message }));
        case 'asset.import': return a.importer.import(c).catch(e => ({ ok: false, code: e.code || 'asset.invalid', msg: e.message, path: e.path }));
        case 'mechanics.get': {
          const ref = String(c.profile || 'drive.default'), res = HANDLING.resolve(ref), cars = [...((a.lv && a.lv.rt && a.lv.rt.cars) || []), ...(a.driving && !(a.lv && a.lv.rt && a.lv.rt.cars.includes(a.driving)) ? [a.driving] : [])];
          return { ok: true, msg: '', fields: HFIELDS, profiles: Object.keys(HPROFILES).map(id => ({ id, versions: Object.keys(HPROFILES[id]).map(Number), pin: HANDLING.state.pins[id] || null })), project: HANDLING.state.project, objects: HANDLING.state.objects,
            resolved: { profile: res.profile, version: res.version, values: res.values, source: res.source }, inputOwner: a.session.owner(),
            cars: cars.map(k => ({ id: k.id || null, profile: k.profile, handling: k.hInfo ? { values: k.hInfo.values, source: k.hInfo.source } : null, speed: +(k.speed || 0).toFixed(2), suspensionTravel: (k.wp || []).map(w => +(w.s || 0).toFixed(3)), contact: (k.wp || []).map(w => !!w.c) })) };
        }
        case 'mechanics.set': {
          const scope = c.scope, field = String(c.field || ''), val = c.value == null ? null : c.value, id = String(c.profile || 'drive.default'); let old;
          if (scope !== 'project' && scope !== 'object') return { ok: false, code: 'mechanics.scope', msg: 'scope is "project" or "object"', path: 'scope' };
          if (scope === 'object' && !c.id) return { ok: false, code: 'mechanics.id', msg: 'object scope needs the vehicle id', path: 'id' };
          try { old = scope === 'project' ? HANDLING.setProject(id, field, val) : HANDLING.setObject(String(c.id), field, val); } catch (e) { return { ok: false, code: 'mechanics.invalid', msg: e.message, path: 'value' }; }
          const set = v => scope === 'project' ? HANDLING.setProject(id, field, v) : HANDLING.setObject(String(c.id), field, v);
          this.push({ label: 'mechanics.set ' + scope + ' ' + field, undo: () => set(old), redo: () => set(val) }); return { ok: true, msg: scope + ' ' + field + ' = ' + (val == null ? 'cleared' : val) };
        }
        case 'direction.state': case 'direction.role': case 'direction.swap': case 'direction.anchor': case 'direction.shot': case 'direction.remove': case 'direction.key': case 'direction.take': case 'direction.frame': case 'direction.handoff': case 'direction.export': case 'direction.batch': case 'direction.patch': case 'direction.reorder': case 'direction.takeadd': case 'direction.mark': case 'direction.stillput': case 'direction.shotfrom': case 'direction.scene': case 'direction.end': case 'direction.trigger': case 'direction.load': case 'direction.deps': case 'direction.find': case 'direction.read': return runDirection(this, c, DIRECTION, directionCtx(this.a));
        case 'direction.propose': case 'direction.drafts': case 'direction.preview': case 'direction.apply': case 'direction.rebase': case 'direction.discard': return runDraft(this, c, DIRECTION, directionCtx(this.a));
        case 'mechanics.panel': { if (a.mech) a.mech.toggle(); return { ok: !!a.mech, msg: a.mech ? 'Mechanics panel toggled (F8)' : 'Panel unavailable' }; }
        case 'mechanics.pin': {
          const id = String(c.profile || 'drive.default'), ver = c.version == null ? null : +c.version; let old; try { old = HANDLING.pin(id, ver); } catch (e) { return { ok: false, code: 'mechanics.invalid', msg: e.message, path: 'version' }; }
          this.push({ label: 'mechanics.pin ' + id, undo: () => HANDLING.pin(id, old), redo: () => HANDLING.pin(id, ver) }); return { ok: true, msg: id + (ver == null ? ' unpinned' : ' pinned at v' + ver) };
        }
        case 'weapon.list': return { ok: true, msg: '', weapons: WDEF.list() };
        case 'weapon.create': { let d; try { if (!c.asset || !a.assets.has(c.asset)) throw new Error('asset "' + (c.asset || '') + '" is not in the catalog. Run {"cmd":"asset.catalog","query":"blaster"}.'); if (WDEF.get(c.id)) throw new Error('weapon "' + c.id + '" already exists; use weapon.set.'); d = WDEF.create(c); } catch (e) { return { ok: false, code: 'weapon.invalid', msg: e.message, path: 'id' }; } this.push({ label: 'weapon.create ' + d.id, undo: () => WDEF.remove(d.id), redo: () => WDEF.put(d) }); return { ok: true, msg: 'Created weapon ' + d.id, weapon: d }; }
        case 'weapon.set': { let old; try { old = WDEF.set(c.id, c.field, c.value); } catch (e) { return { ok: false, code: 'weapon.invalid', msg: e.message, path: 'field' }; } this.push({ label: 'weapon.set ' + c.id + '.' + c.field, undo: () => WDEF.set(c.id, c.field, old), redo: () => WDEF.set(c.id, c.field, c.value) }); return { ok: true, msg: c.id + '.' + c.field + ' set' }; }
        case 'weapon.give': { const id = String(c.id || ''); if (!WDEF.get(id)) return { ok: false, code: 'weapon.unknown', msg: 'No weapon "' + id + '". Run {"cmd":"weapon.list"}.', path: 'id' }; if (c.actor && c.actor !== 'player') return { ok: false, code: 'weapon.actor', msg: 'Only the player can be given weapons for now (actor:"player").', path: 'actor' }; if (a.shooter.active) a.shooter.give(id); else if (a.lv.rt) a.guns.give(id); else return { ok: false, code: 'weapon.idle', msg: 'Start Play first (level.play).' }; return { ok: true, msg: 'Gave ' + id }; }
        case 'weapon.place': { if (!WDEF.get(String(c.id || ''))) return { ok: false, code: 'weapon.unknown', msg: 'No weapon "' + c.id + '". Run {"cmd":"weapon.list"}.', path: 'id' }; if (!Array.isArray(c.at) || c.at.length !== 3) return { ok: false, code: 'weapon.at', msg: 'at must be [x, y, z]', path: 'at' }; return this.createEntity({ prefab: 'pickup.weapon', position: c.at, parameters: { def: c.id }, tags: ['weapon'] }, 'weapon.place'); }
        case 'breakable.hit': { const b = a.lv.rt && a.lv.rt.brk; if (!b) return { ok: false, msg: 'Start Play first (level.play) with at least one Breakable piece placed.' }; return b.hit(String(c.id || ''), Array.isArray(c.at) && c.at.length === 3 ? c.at.map(Number) : null, Array.isArray(c.dir) && c.dir.length === 3 ? c.dir.map(Number) : null, +c.power || 8); }
        case 'breakable.state': { const b = a.lv.rt && a.lv.rt.brk; if (!b) return { ok: false, msg: 'Start Play first (level.play) with at least one Breakable piece placed.' }; return { ok: true, ...b.state() }; }
        case 'soma.skate': {
          if (!a.player?.soma || !a.lv.rt || typeof c.enabled !== 'boolean') return {ok:false,msg:'Use enabled true or false in Blank Play.'};
          setBoard(a.player,c.enabled); return {ok:true,enabled:c.enabled};
        }
        case 'soma.state':
        case 'soma.control': return a.lv.rt?.soma?.exec(c) ?? { ok:false, msg:'Start Play in SOMA / 03 first.' };
        case 'level.play': return a.lv.play();
        case 'level.stop': a.lv.stop(); return { ok: true, msg: 'Stopped' };
        case 'level.new': return this.exec({ cmd: 'scene.new', preset: 'blank' });
        case 'level.ground': { if (!a.setLevelSurface) return { ok: false, code: 'level.blank', msg: 'Open a blank level first (level.new).' }; if (!SURFACES.includes(c.kind)) return { ok: false, code: 'level.ground', msg: 'kind must be one of: ' + SURFACES.join(', '), path: 'kind' }; const was = a.levelSurface, set = k => a.setLevelSurface && a.setLevelSurface(k); set(c.kind); this.push({ label: 'level ground', undo: () => set(was), redo: () => set(c.kind) }); return { ok: true, msg: 'Ground: ' + c.kind }; }
        case 'level.kits': return a.kits.list();
        case 'level.kit': return a.kits.place(c);
        case 'level.start': return a.kits.start(c);
        case 'level.scatter': return a.kits.scatter(c);
        case 'level.sample': { const n = a.sampleLevel(); return { ok: true, msg: n + ' objects placed' }; }
        case 'project.list': case 'project.save': case 'project.open': case 'project.delete': case 'project.export': case 'project.exportPlayer': {
          const P = a.projects, run = c.cmd === 'project.list' ? P.list() : c.cmd === 'project.save' ? P.save(c.name, c.id) : c.cmd === 'project.open' ? P.open(String(c.id || ''), { scene: c.scene ? String(c.scene) : undefined }) : c.cmd === 'project.delete' ? P.remove(String(c.id || ''))
            : c.cmd === 'project.export' ? P.exportZip(String(c.id || '')) : c.route ? P.exportPlayer({ name: c.name, route: String(c.route), commands: DIRECTION.export() ? [{ cmd: 'direction.load', project: DIRECTION.export() }] : [], download: c.download, returnHtml: c.returnHtml }) : P.exportOpenPlayer({ name: c.name, id: c.id, scope: c.scope, download: c.download, returnHtml: c.returnHtml });
          return run.catch(e => ({ ok: false, msg: String(e.message || e) })); }
        case 'level.save': return { ok: true, doc: a.lv.exportDoc(), msg: 'Level exported' };
        case 'level.load': {
          const doc = c.doc, r = a.lv.importDoc(doc);
          if (!r.ok) return r;
          a.lv.end();
          const before = a.entities.serialize();
          const bad = [...r.probs, ...a.entities.load(r.specs).map(p => p.id + ': ' + p.msg)];
          if (bad.length && (doc.v !== 1 || !a.entities.size)) {
            a.entities.load(before);
            if (a.mode === 'explore') a.lv.start();
            return { ok:false, msg:'Level not opened. ' + bad.slice(0,3).join('; '), skipped:bad };
          }
          if (r.ground) {
            const g = this.exec({cmd:'ground.load',data:r.ground});
            if (!g.ok) bad.push(g.msg);
          } else if (a.voxelGround?.active) this.exec({cmd:'ground.disable'});
          if (typeof doc.name === 'string' && doc.name.trim()) a.name = doc.name.trim().slice(0,90);
          if (doc.env) {
            const env = {...fogSettings(doc.env),...lookSettings(doc.env),interiorLight:Number.isFinite(doc.env.interiorLight)?Math.max(0,Math.min(1,doc.env.interiorLight)):0};
            for (const k of ['time','cloud','wind','windAng','sea','tide']) if (Number.isFinite(doc.env[k])) env[k] = doc.env[k];
            if (a.level) env.tide = -60;
            a.env.set(env);
          } else a.env.set({interiorLight:0});
          restoreGame(a,doc);
          if (doc.hud) a.hud.configure(doc.hud);
          this.hist = []; this.ptr = 0; this.emit('Level loaded'); a.ui.brand(); a.ui.render(); a.ui.updHist();
          if (a.mode === 'explore') a.lv.start();
          return { ok:true, msg:a.entities.size + ' placed' + (bad.length ? ', skipped ' + bad.join('; ') : ''), skipped:bad };
        }
        case 'actor.spawn': {
          const kind = ['brawler', 'heavy', 'dummy'].includes(c.kind) ? c.kind : 'brawler'; if (a.combat.enemies().length >= LIMITS.fighters) return { ok: false, msg: 'Fighter limit reached (' + LIMITS.fighters + ')' };
          const x = num(c.x, 0, -120, 120), z = num(c.z, 0, -120, 120), yaw = num(c.yaw, Math.atan2(a.player.pos.x - x, a.player.pos.z - z), -7, 7); let ac = a.combat.add(kind, x, z, yaw);
          this.push({ label: 'actor.spawn ' + kind, undo: () => { a.combat.remove(ac); }, redo: () => { ac = a.combat.add(kind, x, z, yaw); } }); return { ok: true, msg: kind + ' spawned' };
        }
        case 'actor.clear': {
          const list = a.combat.enemies().filter(e => !e.fromEntity).map(e => [e.kind, e.home[0], e.home[1], e.home[2]]); if (!list.length) return { ok: false, msg: 'No fighters' };
          a.combat.clearEnemies(); this.push({ label: 'actor.clear', undo: () => list.forEach(([k, x, z, y]) => a.combat.add(k, x, z, y)), redo: () => a.combat.clearEnemies() }); return { ok: true, msg: list.length + ' removed' };
        }
        case 'player.teleport': { a.teleport(num(c.x, 0, -120, 120), num(c.z, 0, -120, 120)); return { ok: true, msg: 'teleported' }; }
        case 'spawn.set': {
          const before = [...a.spawn], p = a.player, x = num(c.x, p.pos.x, -120, 120), z = num(c.z, p.pos.z, -120, 120), yaw = num(c.yaw, p.yaw, -7, 7), after = [x, z, yaw];
          a.spawn = after; this.push({ label: 'spawn.set', undo: () => { a.spawn = before; }, redo: () => { a.spawn = after; } }); return { ok: true, msg: 'spawn set' };
        }
        case 'sdf': return this.sdfCmd(c);
        case 'model.search': case 'model.categories': case 'model.add': case 'model.set': case 'model.import': case 'scale.check': case 'scale.fix': case 'scale.audit': case 'scene.library': case 'scene.template': case 'character.import': case 'character.setup': case 'character.reset': case 'character.list': return a.models.exec(c, this);
        case 'world.import': return this.importWorld(c);
        case 'component.add': case 'component.remove': case 'component.list': case 'entity.damage': case 'entity.fire': case 'entity.reload': return this.componentCmd(c);
        case 'entity.create': case 'entity.set': case 'entity.remove': case 'entity.inspect': case 'entity.list': case 'asset.catalog': case 'asset.inspect': case 'asset.place': case 'prefab.build': case 'store.door': case 'product.take': case 'product.return': case 'interact.use': return this.entityCmd(c);
        case 'world.remove': {
          if (!a.worlds.length) return { ok: false, msg: 'No imported worlds' };
          const i = clamp(c.index == null ? a.worlds.length - 1 : +c.index | 0, 0, a.worlds.length - 1), w = a.worlds[i];
          a.removeWorld(w); this.push({ label: 'world.remove ' + w.name, undo: () => a.addWorldEntry(w, i), redo: () => a.removeWorld(w) }); return { ok: true, msg: 'removed ' + w.name };
        }
        default: return { ok: false, msg: 'Unknown command: ' + c.cmd + '. Run {"cmd":"describe"} for the list.' };
      }
    } catch (e) { return { ok: false, msg: String(e.message || e) }; }
  }

  // component commands: add or remove a data component on any entity (one undo entry each); damage runs in Play
  componentCmd(c) {
    const a = this.a, E = a.entities;
    try {
      if (c.cmd === 'component.list') return { ok: true, components: describeComponents() };
      if (c.cmd === 'entity.damage') { const w = a.lv.rt && a.lv.rt.comp; if (!w) return { ok: false, code: 'component.idle', msg: 'Health runs in Play. Start Play first (level.play).' }; const n = +c.amount; if (!Number.isFinite(n)) return { ok: false, code: 'entity.invalid', msg: 'amount must be a number', path: 'amount' }; return w.damage(String(c.id), n); }
      if (c.cmd === 'entity.fire' || c.cmd === 'entity.reload') { const w = a.lv.rt && a.lv.rt.comp; if (!w) return { ok: false, code: 'component.idle', msg: 'Weapons run in Play. Start Play first (level.play).' }; if (c.cmd === 'entity.fire') return w.fire(String(c.id), c.target == null ? undefined : String(c.target)); const A = w.arsenal(String(c.id)); if (!A) return { ok: false, code: 'component.missing', msg: `"${c.id}" has no usable weapon component` }; return { ok: true, started: A.reload() }; }
      const id = String(c.id), name = String(c.component); E.get(id);
      if (!isDataComponent(name)) return { ok: false, code: 'component.unknown', msg: `Unknown component "${name}". Working ones: ${Object.keys(describeComponents()).join(', ')}`, path: 'component' };
      const had = structuredClone(E.get(id).components[name]) || null, rm = c.cmd === 'component.remove';
      if (rm && !had) return { ok: false, code: 'component.missing', msg: `"${id}" has no ${name} component`, path: 'component' };
      if (!rm && had) return { ok: false, code: 'component.exists', msg: `"${id}" already has ${name}. Change it with entity.set {components:{${name}:{...}}}`, path: 'component' };
      E.set(id, { components: { [name]: rm ? null : (c.params || {}) } }); const now = structuredClone(E.get(id).components[name]) || null;
      this.push({ label: c.cmd + ' ' + id + '.' + name, undo: () => { E.set(id, { components: { [name]: had } }); }, redo: () => { E.set(id, { components: { [name]: now } }); } });
      return { ok: true, msg: id + (rm ? ' lost ' : ' gained ') + name, entity: E.inspect(id) };
    } catch (e) { return { ok: false, code: e.code, path: e.path, msg: String(e.message || e) }; }
  }

  // entity, asset and store commands. EntityError -> {ok:false, code, path, msg}; each mutation records exactly one undo entry.
  entityCmd(c) {
    const a = this.a, E = a.entities, V3 = a.camera.position.constructor, BUILDABLE = k => !/^(prim\.|asset$|build\.|model\.)/.test(k);
    try {
      switch (c.cmd) {
        case 'entity.list': return { ok: true, entities: E.list() };
        case 'entity.inspect': return { ok: true, entity: E.inspect(String(c.id)) };
        case 'asset.catalog': return { ok: true, assets: a.assets.query(c) };
        case 'asset.inspect': return { ok: true, asset: a.assets.inspect(String(c.id)) };
        case 'entity.create': return this.createEntity({ ...c }, 'entity.create');
        case 'entity.set': { const id = String(c.id), before = structuredClone(E.get(id)), patch = { ...c }; delete patch.cmd; delete patch.id; E.set(id, patch); const after = structuredClone(E.get(id));
          const componentsFor=(target,other)=>({...Object.fromEntries(Object.keys(other.components).filter(k=>isDataComponent(k)&&!Object.hasOwn(target.components,k)).map(k=>[k,null])),...target.components});
          this.push({ label: 'entity.set ' + id, undo: () => { E.set(id, { parent: before.parent, transform: before.transform, parameters: before.parameters, components: componentsFor(before,after), state: before.state, tags: before.tags }); }, redo: () => { E.set(id, { parent: after.parent, transform: after.transform, parameters: after.parameters, components: componentsFor(after,before), state: after.state, tags: after.tags }); } });
          return { ok: true, msg: id, entity: E.inspect(id) }; }
        case 'entity.remove': { const gone = E.remove(String(c.id)); this.push({ label: 'entity.remove ' + c.id, undo: () => E.restore(gone), redo: () => { E.remove(gone[0].id); } }); return { ok: true, msg: gone.length + ' removed', removed: gone.map(r => r.id) }; }
        case 'asset.place': {
          const spec = { ...c, prefab: 'asset', parameters: { assetId: c.assetId } }; delete spec.assetId;
          if (!spec.position && !(spec.transform && spec.transform.position)) { const f = a.focusPoint(), at = Array.isArray(c.at) ? c.at : [f.x + (a.mode === 'explore' ? Math.sin(a.player.yaw) * 3 : 0), f.z + (a.mode === 'explore' ? Math.cos(a.player.yaw) * 3 : 0)]; spec.position = [+at[0], a.terrain.hAt(+at[0], +at[1]), +at[1]]; }
          return this.createEntity(spec, 'asset.place');
        }
        case 'prefab.build': {
          const def = E.prefabs.get(c.type); if (!def || !BUILDABLE(c.type)) return { ok: false, code: 'prefab.unknown', msg: `Unknown prefab "${c.type}". Buildable: ${[...E.prefabs.keys()].filter(BUILDABLE).join(', ')}`, path: 'type' };
          const params = def.validate({ ...(c.parameters || {}), ...(c.seed != null ? { seed: c.seed } : {}) }, E.ctx());
          const site = a.findSite(params.width, params.depth, Array.isArray(c.at) ? c.at.map(Number) : null);
          if (!site) return { ok: false, code: 'prefab.site', msg: 'No dry, flat enough ground for that building. Pass "at":[x,z] on land, or sculpt a flat area first.', path: 'at' };
          return this.createEntity({ prefab: c.type, id: c.id, parameters: params, position: [site.x, site.y, site.z], rotation: [0, Number.isFinite(+c.yaw) ? +c.yaw : 0, 0], tags: ['building'] }, 'prefab.build');
        }
        case 'store.door': {
          const rt = this.store(c.id); if (!rt.ok) return rt; const id = rt.id, cur = !!E.get(id).state.doorOpen, want = c.open == null ? !cur : !!c.open;
          return this.stateChange(id, s => ({ ...s, doorOpen: want }), 'store.door ' + (want ? 'open' : 'close'), want ? 'Door open' : 'Door closed');
        }
        case 'product.take': case 'product.return': case 'interact.use': {
          const rt = this.store(c.id); if (!rt.ok) return rt; const id = rt.id, run = E.rt.get(id), st = E.get(id).state, p = a.player;
          if (c.cmd === 'interact.use') {
            const probe = new V3(p.pos.x + Math.sin(p.yaw) * 0.5, p.pos.y + 1.2, p.pos.z + Math.cos(p.yaw) * 0.5), hit = run.nearestProduct(probe, 1.3);
            if (hit) return this.takeKey(id, hit.key);
            if (run.nearDoor(p.pos)) return this.exec({ cmd: 'store.door', id });
            return { ok: false, code: 'interact.none', msg: 'Nothing to use here. Walk up to the door or a shelf.' };
          }
          if (c.cmd === 'product.take') { const key = c.key || (run.nearestProduct(new V3(p.pos.x, p.pos.y + 1.2, p.pos.z), 3) || {}).key; if (!key) return { ok: false, code: 'product.none', msg: 'No product in reach.', path: 'key' }; return this.takeKey(id, String(key)); }
          const key = c.key || st.removed[st.removed.length - 1]; if (!key || !st.removed.includes(key)) return { ok: false, code: 'product.none', msg: 'Nothing to put back.', path: 'key' };
          return this.stateChange(id, s => ({ ...s, removed: s.removed.filter(k => k !== key) }), 'product.return', 'Put it back');
        }
      }
    } catch (e) { if (e instanceof EntityError || e.code) return { ok: false, code: e.code, msg: e.message, path: e.path }; throw e; }
  }
  /* {cmd:'sdf'}: add, read and edit signed-distance models; each is a model.sdf entity (plain JSON), so undo, save and load already work */
  sdfCmd(c) {
    const op = c.op || 'add', E = this.a.entities;
    if (op === 'describe') return { ok: true, prefab: 'model.sdf', recipe: '{sdf:1,res:48,crease:40,materials:[{name,color}],tree:Node}', node: 'primitive {t:"sphere|box|roundbox|capsule|cylinder|cone|torus|plane", r|size|h|R|n,d} or operation {t:"union|subtract|intersect",k:blend metres,children:[Node,...]}; any node may have pos, rot (degrees), scale, mirror:"x|y|z", shell, twist, bend, noise:{amp,freq,seed}, mat, hidden, name', ops: ['add', 'get', 'set', 'describe'], limits: { nodes: 256, depth: 16, detail: 96, vertices: 200000 }, units: 'metres, degrees; the base of the model should sit at y=0' };
    const pick = o => { const out = {}; for (const k of Object.keys(o)) if (o[k] !== undefined) out[k] = o[k]; return out; };
    if (op === 'add') return this.entityCmd(pick({ cmd: 'entity.create', prefab: 'model.sdf', id: c.id, position: c.position || c.pos, rotationDeg: c.rotationDeg, scale: c.scale, tags: c.tags, parameters: pick({ recipe: c.recipe, color: c.color, res: c.res, crease: c.crease }) }));
    if (op !== 'get' && op !== 'set') return { ok: false, code: 'sdf.op', msg: 'op must be add, get, set or describe.', path: 'op' };
    const id = String(c.id); if (!E.recs.has(id)) return { ok: false, code: 'entity.unknown', msg: `No entity "${id}"`, path: 'id' };
    if (E.get(id).prefab !== 'model.sdf') return { ok: false, code: 'sdf.kind', msg: `"${id}" is not an SDF model.`, path: 'id' };
    if (op === 'get') return { ok: true, id, recipe: structuredClone(E.get(id).parameters.recipe), entity: E.inspect(id) };
    const cur = E.get(id).parameters, params = pick({ recipe: c.recipe ? { ...cur.recipe, ...c.recipe } : undefined, color: c.color, res: c.res, crease: c.crease });
    return this.entityCmd({ cmd: 'entity.set', id, ...pick({ position: c.position || c.pos, rotationDeg: c.rotationDeg, scale: c.scale }), parameters: params });
  }
  createEntity(spec, label) {
    const a = this.a, r = a.entities.create(spec); this.push({ label: label + ' ' + r.id, undo: () => { a.entities.remove(r.id); }, redo: () => { a.entities.restore([r]); } });
    return { ok: true, msg: r.id, id: r.id, entity: a.entities.inspect(r.id) };
  }
  store(id) {
    const E = this.a.entities, ids = [...E.rt].filter(([, rt]) => rt.nearestProduct).map(([i]) => i);
    if (id != null) { if (!E.recs.has(String(id))) return { ok: false, code: 'entity.unknown', msg: `No entity "${id}"`, path: 'id' }; return { ok: true, id: String(id) }; }
    if (!ids.length) return { ok: false, code: 'store.none', msg: 'There is no store in the scene. Build one first: {"cmd":"prefab.build","type":"retail.convenience"}' };
    const p = this.a.player.pos; ids.sort((x, y) => E.rt.get(x).object.position.distanceTo(p) - E.rt.get(y).object.position.distanceTo(p)); return { ok: true, id: ids[0] };
  }
  takeKey(id, key) {
    const E = this.a.entities, st = E.get(id).state, run = E.rt.get(id); if (!run.index.has(key)) return { ok: false, code: 'product.unknown', msg: `No product "${key}" in ${id}.`, path: 'key' };
    if (st.removed.includes(key)) return { ok: false, code: 'product.gone', msg: 'That product is already taken.', path: 'key' };
    if (this.a.shop && this.a.shop.handsFull()) return { ok: false, code: 'product.hands', msg: 'Your hands are full. Put that down first (G).' };
    const s = run.index.get(key), name = run.lib.product[s.type].name, r = this.stateChange(id, x => ({ ...x, removed: [...x.removed, key] }), 'product.take', 'Picked up: ' + name); if (r.ok) { r.key = key; r.name = name; if (this.a.shop && this.a.lv && this.a.lv.rt && this.a.mode === 'explore') this.a.shop.afterTake(id, s.type); } return r;
  }
  // a state-only change is applied in place (no rebuild) and journalled once
  stateChange(id, fn, label, msg) {
    const a = this.a, E = a.entities, rec = E.get(id), before = structuredClone(rec.state), after = fn(structuredClone(before));
    const set = s => { rec.state = structuredClone(s); const rt = E.rt.get(id); if (rt.applyState) rt.applyState(rec.state); else E.set(id, { state: rec.state }); E.changed(); };
    set(after); this.push({ label, undo: () => set(before), redo: () => set(after) }); return { ok: true, msg, state: structuredClone(after) };
  }

  importWorld(c) {
    const a = this.a; if (a.worlds.length >= LIMITS.worlds) return { ok: false, msg: 'Too many imported worlds (' + LIMITS.worlds + '). Remove one first.' };
    const r = a.readWorld(c.world); if (!r.ok) return { ok: false, msg: r.text, report: r.items };
    if (r.doc.instances.length > LIMITS.worldInstances) return { ok: false, msg: 'More than ' + LIMITS.worldInstances + ' instances.', report: r.items };
    const at = Array.isArray(c.at) && c.at.length >= 2 && c.at.slice(0, 2).every(Number.isFinite) ? [clamp(+c.at[0], -120, 120), clamp(+c.at[1], -120, 120)] : null;
    const w = a.placeWorld(r.doc, at, String(c.name || r.doc.scene.name || 'World').slice(0, 40));
    if (!w) return { ok: false, msg: 'No flat dry ground big enough was found. Sculpt a flat area first, or pass "at":[x,z].', report: r.items };
    const items = [...r.items, ...w.notes.map(t => ({ level: 'unsupported', text: t }))];
    const sp0 = [...a.spawn]; if (w.spawn) a.spawn = w.spawn.map(Number);
    this.push({ label: 'world.import ' + w.name, undo: () => { a.removeWorld(w); a.spawn = sp0; }, redo: () => { a.addWorldEntry(w); if (w.spawn) a.spawn = w.spawn.map(Number); } });
    return { ok: true, msg: `${w.name}: ${w.count} placed at ${w.at[0].toFixed(0)},${w.at[1].toFixed(0)}` + (w.notes.length ? `, ${w.notes.length} unsupported` : ''), placed: w.count, at: w.at, report: items };
  }

  // shorthand for the console: "time 18.5", "sea .8", "tide -.2", "boulder", "palms 10", "blank", "coast", "undo"
  run(line) {
    const t = line.trim(); if (!t) return { ok: false, msg: '' };
    if (t[0] === '{') { try { return this.exec(JSON.parse(t)); } catch (e) { return { ok: false, msg: 'Bad JSON' }; } }
    const [w, ...r] = t.split(/\s+/), v = parseFloat(r[0]), f = this.a.focusPoint(), a0 = this.a;
    const map = { time: { cmd: 'environment.set', time: v }, cloud: { cmd: 'environment.set', cloud: v }, wind: { cmd: 'environment.set', wind: v }, sea: { cmd: 'water.set', sea: v }, tide: { cmd: 'water.set', tide: v },
      boulder: { cmd: 'boulder.drop', x: f.x, z: f.z }, crate: { cmd: 'boulder.drop', kind: 'crate', x: f.x, z: f.z }, barrel: { cmd: 'boulder.drop', kind: 'barrel', x: f.x, z: f.z },
      fighter: { cmd: 'actor.spawn', kind: 'brawler', x: f.x + 4, z: f.z }, brawler: { cmd: 'actor.spawn', kind: 'brawler', x: f.x + 4, z: f.z }, heavy: { cmd: 'actor.spawn', kind: 'heavy', x: f.x + 4, z: f.z }, dummy: { cmd: 'actor.spawn', kind: 'dummy', x: f.x + 4, z: f.z }, physical: { cmd: 'physics.models' }, play: { cmd: 'level.play' }, stop: { cmd: 'level.stop' }, sample: { cmd: 'level.sample' }, pistol: { cmd: 'entity.create', prefab: 'pickup.pistol', position: [f.x, a0.terrain.hAt(f.x, f.z), f.z] }, rifle: { cmd: 'entity.create', prefab: 'pickup.rifle', position: [f.x, a0.terrain.hAt(f.x, f.z), f.z] }, shotgun: { cmd: 'entity.create', prefab: 'pickup.shotgun', position: [f.x, a0.terrain.hAt(f.x, f.z), f.z] }, car: { cmd: 'entity.create', prefab: 'vehicle.car', position: [f.x, a0.terrain.hAt(f.x, f.z), f.z] }, freeze: { cmd: 'physics.models', mode: 'static' }, clear: { cmd: 'actor.clear' }, palms: { cmd: 'scatter.add', center: [f.x, f.z], count: Number.isFinite(v) ? v : 8 }, undo: { cmd: 'undo' }, redo: { cmd: 'redo' },
      raise: { cmd: 'terrain.stroke', tool: 'raise', center: [f.x, f.z], radius: Number.isFinite(v) ? v : 10 }, lower: { cmd: 'terrain.stroke', tool: 'lower', center: [f.x, f.z], radius: Number.isFinite(v) ? v : 10 },
      sunset: { cmd: 'environment.set', time: 18.3 }, noon: { cmd: 'environment.set', time: 12 }, night: { cmd: 'environment.set', time: 23 },
      blank: { cmd: 'scene.new', preset: 'blank' }, coast: { cmd: 'scene.new', preset: 'coast' }, spawn: { cmd: 'spawn.set' }, state: { cmd: 'state' } };
    if (w === 'prefab') { const n = (r[0] || '').trim(), E = this.a.entities; if (!n) return { ok: true, msg: [...E.prefabs.keys()].join(' ') }; const d = E.describePrefabs()[n]; return d ? { ok: true, msg: helpText(d) } : { ok: false, msg: 'No prefab "' + n + '". Type "prefab" for the list.' }; }
    if (w === 'help') return { ok: true, msg: 'prefab time cloud wind sea tide boulder crate barrel fighter heavy dummy clear palms raise lower sunset noon night blank coast spawn undo redo — or paste JSON {"cmd":...}. {"cmd":"describe"} lists every command.' };
    const res = map[w] ? this.exec(map[w]) : { ok: false, msg: 'Unknown: ' + w + ' (try "help")' };
    if (res.ok && w === 'state') res.msg = JSON.stringify(res).slice(0, 220);
    return res;
  }

  // ---- persistence ----
  dirty() { if (this.muted) return; clearTimeout(this.saveT); this.saveT = setTimeout(() => this.autosave(), 1500); }
  async serialize({runtime=false}={}) {
    const a = this.a, r = n => +n.toFixed(2), author=runtime?null:a.play?.snap?.author;
    return { format: FORMAT, version: VERSION, name: a.name, preset: a.terrain.preset, env: author?{...author.env}:{ ...a.env.p }, terrain: await a.terrain.pack(a.play?.snap?.reactiveTerrain), spawn: a.spawn.map(r),
      palms: a.palms.items.map(p => [r(p.x), r(p.z), r(p.s), r(p.yaw)]),
      level: !!a.level, ...(a.film?.spec ? { film: structuredClone(a.film.spec) } : {}), levelSurface: a.levelSurface, session: structuredClone(a.lv.plan), ...(a.lv.movement?{movement:structuredClone(a.lv.movement)}:{}), soma: a.lv.profile, hud: a.hud.gameplay.config, ...(a.worldGen ? { worldGen: a.worldGen } : {}), boulders: a.boulders.items.filter(b => b.kind !== 'model' && !b.fromEntity).map(b => [r(b.p.x), r(b.p.y), r(b.p.z), r(b.r), b.seed, b.kind]),
      actors: a.combat.enemies().filter(e => !e.fromEntity).map(e => [e.kind, r(e.home[0]), r(e.home[1]), r(e.home[2])]),
      worlds: a.worlds.map(w => ({ name: w.name, at: w.at.map(r), doc: w.doc })), entities: a.play && a.play.snap ? structuredClone(a.play.snap.ents) : a.entities.serialize(), ...(a.prefabs && a.prefabs.defs.size ? { prefabs: a.play && a.play.snap ? a.play.snap.prefabs : a.prefabs.toJSON() } : {}), ...(a.geoSets && a.geoSets.sets.size ? { geo: a.geoSets.toJSON() } : {}), assetsUsed: [...new Set([...a.entities.serialize().filter(e => (e.prefab === 'asset' || e.prefab.startsWith('actor.')) && e.parameters.assetId).map(e => e.parameters.assetId), ...(a.models && a.models.playerModel ? [a.models.playerModel.asset] : [])])],
      economy: author?.economy?structuredClone(author.economy):a.economy ? a.economy.toJSON() : undefined, city: a.cityPlan ? { seed: a.cityPlan.seed, size: a.cityPlan.n, version: a.cityPlan.version } : undefined,
      ...(HANDLING.export() ? { mechanics: HANDLING.export() } : {}), ...(DIRECTION.export() ? { direction: DIRECTION.export() } : {}), weapons: WDEF.list().filter(w => !WBUILTIN.includes(w.id)), ...(a.models && a.models.playerModel ? { characters: { player: a.models.playerModel } } : {}), ...(a.creatorBody?{creatorBody:checkCreatorBody(a.creatorBody)}:{}), player: author?[r(author.pose[0]),r(author.pose[2]),r(author.pose[3])]:[r(a.player.pos.x), r(a.player.pos.z), r(a.player.yaw)] };
  }
  async load(d) { this.backdrop = false;
    this.checkScene(d);
    if(this.a.play?.paused&&this.a.mode==='explore')this.a.setMode('edit');
    const a = this.a; HANDLING.import(d.mechanics); DIRECTION.import(d.direction);   // scenes saved before shared mechanics have none: defaults, nothing changes for them
    for (const w of d.weapons || []) { try { WDEF.put(w); } catch (e) { console.warn('weapon def skipped', e.message); } }
    a.exitArena && a.exitArena(); const before = a.snapshot(); this.muted = true;   // a failed load puts the current scene back
    try {
      await a.terrain.unpack(d.terrain); a.env.set({...FOG_DEFAULTS,...LOOK_DEFAULTS,interiorLight:0,...d.env}); a.worldGen = d.worldGen && Number.isFinite(+d.worldGen.seed) ? { kind: String(d.worldGen.kind || ''), seed: +d.worldGen.seed, size: (d.worldGen.size | 0) || 3 } : null; a.name = d.name || (a.terrain.preset === 'blank' ? 'Blank island' : 'COAST_001');
      a.palms.items = (d.palms || []).map(([x, z, s, yaw]) => ({ x: +x, z: +z, s: +s, yaw: +yaw })); a.palms.rebuild();
      [...a.boulders.items].forEach(b => a.boulders.remove(b)); (d.boulders || []).forEach(([x, y, z, r, seed, kind]) => a.boulders.add(+x, +y, +z, +r, seed | 0, ['crate', 'barrel'].includes(kind) ? kind : 'boulder'));
      a.combat.clearEnemies(); (d.actors || []).slice(0, LIMITS.fighters).forEach(([k, x, z, yw]) => { if (['brawler', 'heavy', 'dummy'].includes(k) && Number.isFinite(+x) && Number.isFinite(+z)) a.combat.add(k, +x, +z, +yw || 0); });
      a.lv.end(); a.entities.clear(); a.clearWorlds(); a.setPreset(a.terrain.preset); if (d.level && !a.level) a.enterLevel({preserveTerrain:d.levelSurface==='reactive-sand'}); else if (!d.level) a.exitArena();
      for (const w of (d.worlds || []).slice(0, LIMITS.worlds)) { const r = a.readWorld(w.doc); if (r.ok) a.placeWorld(r.doc, w.at, w.name); }
      a.geoSets && a.geoSets.load(d.geo || []); a.prefabs && a.prefabs.load(d.prefabs || []);   // definitions first: instances are plain records, but Apply and Place need the library
      this.loadProblems = a.entities.load(d.entities || []); if (this.loadProblems.length) a.ui && a.ui.toast(this.loadProblems.length + ' saved object(s) could not be restored: ' + this.loadProblems[0].msg);
      a.spawn = Array.isArray(d.spawn) ? d.spawn.map(Number) : d.player ? [+d.player[0], +d.player[1], +d.player[2]] : a.defaultSpawn();
      if (d.player) { a.player.pos.set(+d.player[0], 0, +d.player[1]); a.player.yaw = +d.player[2]; } else a.player.pos.set(a.spawn[0], 0, a.spawn[1]);
      a.player.pos.y = a.player.groundAt(a.player.pos.x, a.player.pos.z);
      a.player.prev.copy(a.player.pos); a.player.vel.set(0, 0, 0); a.phys && a.phys.teleport(a.player);
      // living-world state: wallet, owned items, and which generator made the city. An older generator version keeps its built entities untouched (they ARE the city); only the plan is not rebuilt.
      a.economy = new Economy(d.economy || {}); a.cityPlan = d.city ? (d.city.version === CITY_GEN_VERSION ? planCity({ size: d.city.size, seed: d.city.seed }) : { seed: d.city.seed, n: d.city.size, version: d.city.version, stale: true }) : null;
      restoreGame(a,d); if (d.film) a.film?.restore(d.film);
      a.hud.configure(d.hud);
      a.afterTerrain(true); this.hist = []; this.ptr = 0;
    } catch (e) { try { a.restoreScene(before); } catch (e2) { /* keep the original error */ } this.muted = false; throw e; }
    finally { this.muted = false; }
    this.emit('Loaded'); if(a.models)await a.models.restore(d.characters); a.bchars?.chooseCreator(d.creatorBody||null); if (a.mode === 'explore' && a.lv) a.lv.start();
  }
  // cheap structural checks that run before anything is replaced
  checkScene(d) {
    if (!d || d.format !== FORMAT || !d.terrain) throw new Error('Not a n0ise Core scene');
    if(d.creatorBody!=null)checkCreatorBody(d.creatorBody);
    checkMovement(d.movement);
    if (d.version > VERSION) throw new Error('This scene was saved by a newer Core (version ' + d.version + ')');
    if ((d.palms || []).length > LIMITS.palms || (d.boulders || []).length > 200) throw new Error('Scene exceeds limits');
    const arr = (k) => d[k] == null || Array.isArray(d[k]);
    if (!d.terrain || typeof d.terrain !== 'object') throw new Error('The scene has no terrain');
    for (const k of ['palms', 'boulders', 'worlds', 'entities', 'actors']) if (!arr(k)) throw new Error('The scene field "' + k + '" is not a list');
    if (d.env != null && (typeof d.env !== 'object' || Array.isArray(d.env))) throw new Error('The scene environment is invalid');
    for (const k of ['spawn', 'player']) if (d[k] != null && !(Array.isArray(d[k]) && d[k].length >= 2 && d[k].every(n => Number.isFinite(+n)))) throw new Error('The scene field "' + k + '" is invalid');
    return true;
  }
  // Autosave goes to localStorage when it fits and to IndexedDB (no 5 MB limit) when it does not. Failures are shown, not swallowed.
  async autosave() { if(workspaceScope().locked)return;
    if (isEphemeralGame() || this.noSave || this.backdrop) return; const doc = await this.serialize(), ui = this.a.ui; let s;
    try { s = JSON.stringify(doc); } catch (e) { ui && ui.toast('Autosave failed: the scene could not be written (' + e.message + ').'); return; }
    try { localStorage.setItem(localWorkspaceKey(KEY), s); try { localStorage.removeItem(localWorkspaceKey(KEY + '.idb')); } catch (e) { /* ignore */ } ui && ui.saved(); return; } catch (e) { /* too big for localStorage: fall through to IndexedDB */ }
    try { await putAutosave(doc); try { localStorage.removeItem(localWorkspaceKey(KEY)); localStorage.setItem(localWorkspaceKey(KEY + '.idb'), '1'); } catch (e) { /* the flag is best effort */ } ui && ui.saved(); }
    catch (e) { if (!this.saveWarned) { this.saveWarned = true; ui && ui.toast('Autosave failed: ' + (e.message || e) + ' Export the scene to keep your work.'); } }
  }
  hasSave() { if(workspaceScope().locked||isEphemeralGame())return false; try { return !!(localStorage.getItem(localWorkspaceKey(KEY)) || localStorage.getItem(localWorkspaceKey(KEY + '.idb')) || localStorage.getItem(localWorkspaceKey(OLD_KEY))); } catch (e) { return false; } }
  async restore() { if(workspaceScope().locked||isEphemeralGame())return false; try { let s = localStorage.getItem(localWorkspaceKey(KEY)) || localStorage.getItem(localWorkspaceKey(OLD_KEY)), doc = null; if (s) doc = JSON.parse(s); else if (localStorage.getItem(localWorkspaceKey(KEY + '.idb'))) doc = await getAutosave(); if (!doc) return false; await this.load(doc); return true; } catch (e) { return false; } }
}
