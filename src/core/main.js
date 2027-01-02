import { media, COARSE, CALM } from './media.js';
import { LifeWorld } from './life.js';
import {authoredMovement} from './movement-profile.js';
import {unarmedBlankRoute} from './locomotion.js';
import {applyInteriorSpotBudget} from './interior-spots.js';
import {openCreatorWorkspace} from './creator-workspace.js';
import {BLANK_HANDOFF,readBlankHandoff} from './creator-body.js';
import {cameraFirst,cameraRoute,boardingView,cockpitView,cameraNear,rearBoom} from './perspective.js';
import {WalkView,walkViewActive} from './walk-view.js';
import { PHOTO_SURFACE } from './photographic.js';
import { FOG_DEFAULTS } from './atmosphere-profile.js';
import {useEphemeralGameStorage} from './game-storage.js';
import {gameProfile,localWorldOptions} from '../../ui/mzanzi-state.js';
import {createOnlinePeers} from './online-peers.js';
import {createOnlineMissionMarker} from './online-mission-marker.js';
import { installFilm,FILM } from './filmtone.js';
import { Governor, RUNGS, firstRung, scaleFor } from './governor.js';
import {displayRenderMode,renderPolicy,blankLook,streamedLook,streamedClouds,legacyBlankLook} from './render-profile.js';
import './stillmatrix.js';
import { MATERIALS } from './physmaterials.js';
import { take as takeHandoff } from '../handoff.js';
import { readWorldFile } from '../n0world-file.js';
import { FIXED as FIX, gameplayClock, advanceGameplay } from './engine/clock.js';
import { createImporter } from './glbimport.js';
import { Registry } from './resources.js';
import { PlaySession } from './playsession.js';
import { GeoLib } from './geocmd.js';
import { PrefabLib } from './prefabcmd.js';
import { createAssetLink } from './assetlink.js';
import { createModels } from './modellib.js';
import { createFilm } from './filmworld.js';
import { createWorldModes } from './world-modes.js';
import { createBiomes } from './biomes.js';
const BIOME_ENV = { city: { time: 17.6, cloud: 0.3, wind: 0.3, windAng: 0, sea: 0.4, tide: 0 }, desert: { time: 14.5, cloud: 0.04, wind: 0.6, windAng: 0.8, sea: 0.3, tide: 0 }, highlands: { time: 9.5, cloud: 0.55, wind: 0.7, windAng: -0.6, sea: 0.7, tide: 0 } };
import { createKits } from './kits.js';
import { createEditor } from './editor3d.js';
import { createPost } from './post.js';
import { createShooter } from './weapons.js';
import { createAimView, SENS as AIM_SENS } from './aimview.js';
// shared handling layers (app.handling) and the streamed route's car class (already in the bundle) are exposed for tests and the workspace
import { HANDLING, PROFILES as HANDLING_PROFILES } from './handling.js';
import { Car as StreamedCar } from '../../projects/templates/open-world/vehicle.js';
import { DynEnts } from './dynents.js';
import { createLevel, levelArena, sampleLevel } from './level.js';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeShared } from './glsl.js';
import { Environment } from './env.js';
import { rust, initRust, initGpu } from './rustcore.js';
import { Streaming } from './stream/runtime.js';
import { Terrain } from './terrain.js';
import { Water } from './water.js';
import { Palms, Grass } from './nature.js';
import { Boulders } from './simlite.js';
import { Phys } from './phys.js';
import { GlassField } from './glass.js';
import { HitPhysics } from './hitphys.js';
import { BuilderChars } from './builderchars.js';
import { Sand } from './sand.js';
import { SandWorld } from './sandworld.js';
import { buildProps } from './props.js';
import { readWorld, buildWorld, flatSpot, collidersFor } from './world.js';
import { Core, LIMITS } from './core.js';
import { Input } from './input.js';
import { Engine, Session } from './engine/index.js';
import * as templates from '../../projects/templates/index.js';
import { createProjects } from './projects.js';
import { coreTerrainService, geoTerrainService, activeGround } from './terrainservice.js';
import { FX } from './fx.js';
import { CamRig } from './camera.js';
import { Grab } from './grab.js';
import { Combat } from './combat.js';
import { Hud } from './hud.js';
import { GameMode } from './gamemode.js';
import { TUNE } from './tune.js';
import { initLab, flatArena } from './lab.js';
import { UI, mountWorkspace } from './ui.js';
import { mountXmb } from './xmb/shell.js';
import { createFiles } from './files.js';
import { clamp } from './util.js';
import { connectBridge } from './api.js';
import { Entities } from './entities.js';
import { SurfaceMask } from './surfacemask.js';
import { Assets } from './assets.js';
import { retailPrefab } from './prefabs/retail.js';
import { createTelemetry } from './debug.js';
import { Weather } from './weather.js';
import { SteadyLights, patchDarkLights } from './steadylights.js';
import { LOOK_DEFAULTS, gradeOf } from './looks.js';
import { Warm } from './warm.js';
import { LightPool } from './lightpool.js';
import { Seats } from './vehicleseat.js';
import { createVehicleLab } from './vlab.js';
import { createMechPanel } from './mechpanel.js';
import { SpeedOptics } from './speed-optics.js';
import { cinemaGrade } from './filmcurve.js';
import { DriveFx } from './drivefx.js';
import { NightLook } from './nightlook.js';
import { Intro } from './intro.js';
import { GameSave } from './gamesave.js';
import { createPhone } from './phone.js';
import { createSequenceService } from './stage.js';
import { mountDirect } from './directui.js';
import { createCapture } from './capture.js';
import { Events, InteractWorld } from './interact.js';
import { Economy } from './economy.js';
import { createShop } from './shop.js';
import './interactx.js';
import { propModels } from './propmodels.js';
import { stream, entropy } from './rng.js';
import { NavService } from './navmesh.js';
import { ClipLib } from './clipanim.js';
import { setClipLib } from './character.js';
const RND = stream('core/main');
// Fail closed before Core/GameSave/GeoWorld constructors read a solo save.
const onlineRequested = new URLSearchParams(location.search).get('online') === '1';
let onlineSession = null, onlinePeers = null, onlineMissionMarker = null;
if(onlineRequested){
  useEphemeralGameStorage();
  try {
    const mod=await import(new URL('ui/mzanzi-world.js',document.baseURI).href);
    onlineSession=await mod.authorizeOnlineWorld();
  } catch(e){
    try{sessionStorage.removeItem('n0.mzanzi.online.v1');sessionStorage.setItem('n0.mzanzi.online.error.v1',String(e?.message||'Could not open the private game.').slice(0,200));}catch{}
    location.replace('mzanzi.html');throw Error('Online authorization failed');
  }
  document.body.dataset.player='1';
}


const creatorRoute=new URLSearchParams(location.search).get('start');
const creatorScopeReady=openCreatorWorkspace({enabled:!onlineRequested&&!window.__N0_PLAYER__&&(!creatorRoute||['blank','continue','creator-blank','project:blank-level'].includes(creatorRoute))});
const rustReady = initRust();   // starts fetching and compiling the engine wasm now, in parallel with the rest of boot
const canvas = document.getElementById('c');
const startup = window.n0CoreBoot;
startup?.stage('Preparing graphics…');
let renderer;
/* the open world is always drawn into a buffer with its own smooth edges, so smoothing the canvas as well would only cost memory */
const bufferedWorld = /[?&]start=world\b/.test(location.search) && !/renderProfile=legacy/.test(location.search) && !matchMedia('(pointer: coarse)').matches && !['low', 'med'].includes(document.documentElement.dataset.quality);
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !bufferedWorld, powerPreference: 'high-performance', reversedDepthBuffer: true }); }
catch (error) { startup?.fail('graphics'); throw error; }
renderer.debug.checkShaderErrors = /[?&]debug=1/.test(location.search);   // reading the program log blocks the frame until the driver has linked it (10 to 30% of CPU and 0.5 s hitches when new materials appear); only ask for it when debugging
installFilm(); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.info.autoReset = false;   /* one count for the whole picture, every pass of it: frame() starts it again */
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 6000);
const shared = makeShared();
const env = new Environment(renderer, scene, shared);
const envChildren = scene.children.slice();   // the sky and lights, kept visible when the world takes over
startup?.stage('Loading the engine…');
await rustReady;   // Rust/WASM kernels (engine/); on failure every system keeps its JS path
startup?.stage('Setting up the workspace…');
const creatorWorkspace=await creatorScopeReady;
const terrain = new Terrain(shared);
const water = new Water(shared, terrain, env); water.renderer = renderer;
const palms = new Palms(shared, terrain), grass = new Grass(shared, terrain);
let player;   // the player is an Actor (actor.js), created once the physics, combat and FX layers exist
const boulders = new Boulders(scene, shared, terrain, water);
const sand = new Sand(shared, terrain);
const phys = new Phys({ terrain, boulders });
scene.add(terrain.mesh, water.mesh, palms.mesh, grass.mesh, sand.mesh);
water.ripples.forEach(r => scene.add(r.m));
boulders.splash = (x, z, s) => { water.splash(x, z, s); if (app.fx) app.fx.play('splash', Math.min(1, s * 0.5)); };
phys.splash = boulders.splash;
phys.onImpact = (x, y, z, n) => { sand.burst(x, y, z, Math.round(n * 3), 1.8, 1.6, 0.5); if (app.fx && n > 3) app.fx.play(n > 9 ? 'rock' : n > 5 ? 'crate' : 'thud', Math.min(1, n / 10), { x, y, z }); };

// cursor ring draped on the terrain
const ringGeo = new THREE.BufferGeometry(); ringGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(97 * 3), 3));
const ring = new THREE.Line(ringGeo, new THREE.LineBasicMaterial({ color: 0xede8df, transparent: true, opacity: 0.9, depthTest: false, fog: false })); ring.renderOrder = 50; ring.frustumCulled = false; ring.visible = false; scene.add(ring);

const app = {
  scene, renderer, camera, canvas, ndcClass: THREE.Vector2, terrain, water, env, palms, grass, boulders, phys, sand, slow: { s: 1, until: 0 },
  name: 'COAST_001', spawn: [0, 0, 0], worlds: [], props: null, propCols: [],
  mode: 'explore', tool: 'raise', R: 10, strength: 0.6, padMode: false,
  cam: { yaw: 1.2, pitch: 0.28, dist: 5.2, target: new THREE.Vector3(), ey: 0 },
  hit: null, stroking: false, grassT: 0, pr: 1, fps: 60,
  // one owner of the keyboard and pointer at a time
  // input ownership lives in app.session (session.js): session.owner() / session.input
  slowmo(scale, dur) { this.slow.s = clamp(1 - (1 - scale) * TUNE.slowmo, 0.02, 1.5); this.slow.until = performance.now() + dur * 1000; },
  stepFx(a, x, z, sp) { const h = terrain.hAt(x, z); if (h > water.level + 0.1) sand.burst(x, h, z, sp > 4 ? 30 : 18, 0.8 + sp * 0.25, 0.9, 0.18); },
  enterLevel(options={}) { this.levelSpawn = null; this.exitArena(); this.arenaOff = levelArena(this,options); if (this.editor) { this.editor.S.tab = 'level'; this.editor.S.fresh = true; } },
  exitArena() { this.film?.leave(); if (this.arenaOff) { this.arenaOff(); this.arenaOff = null; } core.noSave = false; },
  focusPoint() { return this.mode === 'explore' ? player.pos.clone() : (this.hit ? this.hit.clone() : this.cam.target.clone()); },
  afterTerrain(force) {
    palms.rebuild(); boulders.wake(); if (this.combat) for (const a of this.combat.actors) { a.pos.y = Math.max(a.pos.y, a.groundAt(a.pos.x, a.pos.z)); phys.teleport(a); }
    grass.mask = this.surface(); if (force) grass.scatter(terrain.seed, terrain); else { clearTimeout(this.grassT); this.grassT = setTimeout(() => { grass.mask = this.surface(); grass.scatter(terrain.seed, terrain); }, 120); }
    terrain.flush();
  },
  /** Shared ground semantics for entity worlds (roads, paving, slabs, building footprints). Rebuilt lazily after any entity change. */
  /** The affordance runtime for ANY entity world (city, coast, imported scene), not only Level Play: doors, chairs, drinks, lifts work wherever they stand. Level Play keeps its own
   *  instance; outside it this one is created on first use, brought in step with the entity records on every call (new interactive entities join, removed ones leave, open/closed
   *  state of the rest is kept) and animated by the fixed step. */
  worldInteract() {
    if (this.lv && this.lv.rt) return this.lv.rt.interact;
    const E = this.entities, iw = this._iw || (this._iw = new InteractWorld(this));
    iw.entries.forEach((e, id) => { if (E.recs.get(id) !== e.rec || E.rt.get(id) !== e.rt) iw.entries.delete(id); });
    E.recs.forEach((r, id) => { if (iw.entries.has(id)) return; const def = E.prefabs.get(r.prefab); if (!def || !def.affordances) return; const rt = E.rt.get(id); if (rt) iw.add(r, def, rt); });
    return iw;
  },
  surface() { return this._surf || (this._surf = new SurfaceMask(this.entities ? this.entities.recs.values() : [], terrain)); },
  /** An entity was created, edited, removed or loaded: drop the mask and rebuild the vegetation it governs (debounced, deterministic seed). */
  surfaceChanged() { this._surf = null; if (this.grass) { clearTimeout(this.grassT); this.grassT = setTimeout(() => { grass.mask = this.surface(); grass.scatter(terrain.seed, terrain); }, 150); } },
  snapshotTerrain() { return { h: terrain.h.slice(), p: terrain.paint.slice(), s: terrain.surf.slice(), seed: terrain.seed, preset: terrain.preset }; },
  restoreTerrain(s) { if (s.preset && s.preset !== terrain.preset) { terrain.preset = s.preset; this.setPreset(s.preset); } terrain.seed = s.seed; terrain.h.set(s.h); terrain.paint.set(s.p); if (s.s) { terrain.surf.set(s.s); terrain.hasSurf = terrain.surf.some(v => v); } else terrain.clearSurf(); terrain.dirtyS = true; terrain.dirtyH = terrain.dirtyP = true; terrain.rev++; this.afterTerrain(true); },
  // ---- whole-scene snapshots (used by scene.new and its undo) ----
  snapshot() {
    return { t: this.snapshotTerrain(), base: terrain.base.slice(), env: { ...env.p }, name: this.name, spawn: [...this.spawn], palms: palms.items.map(p => ({ ...p })), boulders: boulders.items.filter(b => b.kind !== 'model').map(b => [b.p.x, b.p.y, b.p.z, b.r, b.seed, b.kind]), actors: this.combat.enemies().map(e => [e.kind, e.home[0], e.home[1], e.home[2]]),
      worlds: this.worlds.map(w => ({ name: w.name, at: [...w.at], doc: w.doc })), ents: entities.serialize(), creatorBody:this.creatorBody?structuredClone(this.creatorBody):null, movement:this.lv?.movement?structuredClone(this.lv.movement):null, player: [player.pos.x, player.pos.z, player.yaw] };
  },
  restoreScene(s) {
    core.muted = true;
    try {
      terrain.preset = s.t.preset; terrain.base.set(s.base); this.setPreset(s.t.preset); this.restoreTerrain(s.t); env.set(s.env); this.name = s.name; this.spawn = [...s.spawn];
      palms.items = s.palms.map(p => ({ ...p })); palms.rebuild();
      boulders.items.filter(b => b.kind !== 'model').forEach(b => boulders.remove(b)); s.boulders.forEach(([x, y, z, r, seed, kind]) => boulders.add(x, y, z, r, seed, kind || 'boulder')); this.combat.clearEnemies(); (s.actors || []).forEach(([k, x, z, yw]) => this.combat.add(k, x, z, yw));
      entities.clear(); this.clearWorlds(); s.worlds.forEach(w => { const r = readWorld(w.doc); if (r.ok) this.placeWorld(r.doc, w.at, w.name); });
      entities.load(s.ents || []); this.exitArena(); player.pos.set(s.player[0], 0, s.player[1]); player.yaw = s.player[2]; player.pos.y = player.groundAt(player.pos.x, player.pos.z); player.vel.set(0, 0, 0); phys.teleport(player); this.rig && this.rig.snap();
      this.afterTerrain(true); sand.clear(); this.bchars?.chooseCreator(s.creatorBody||null); if(this.lv)this.lv.movement=s.movement?structuredClone(s.movement):null;
    } finally { core.muted = false; }
    ui.render();
  },
  // ---- scene setup ----
  setPreset(preset) {   // the coast has a pier and a shack; blank has nothing but land
    if (this.props) { scene.remove(this.props); this.props.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.props = null; }
    this.propCols = [];
    if (preset === 'coast') { this.props = buildProps(scene, shared, terrain, player); this.propCols = this.props.userData.colliders || []; } else { player.decks.length = 0; player.circles.length = 0; }
    this.refreshColliders();
  },
  refreshColliders() { phys.setProps([...this.propCols, ...this.worlds.flatMap(w => w.colliders), ...(this.entities ? this.entities.colliders() : [])]); },
  // where a building of this size can go: the flattest dry spot near the player (or `at`), with the floor level taken from the highest ground under it
  findSite(w, d, at) {
    const rad = Math.hypot(w, d) / 2 + 1; let x, z;
    if (at) { x = at[0]; z = at[1]; } else { const f = flatSpot(terrain, water.level, player.pos.x + Math.sin(player.yaw) * (rad + 3), player.pos.z + Math.cos(player.yaw) * (rad + 3), rad); if (!f) return null; x = f.x; z = f.z; }
    let hi = -1e9, lo = 1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const h = terrain.hAt(x + (i / 6 - 0.5) * w, z + (j / 6 - 0.5) * d); hi = Math.max(hi, h); lo = Math.min(lo, h); }
    if (lo < water.level + 0.3) return null; return { x, z, y: hi + 0.02, spread: hi - lo };
  },
  // E/F/RB/Use: open the door or pick up the nearest product
  drop() { const r = this.lv && this.lv.rt; if (r && r.interact && this.player) { const x = r.interact.place(this.player); if (!x.ok) ui.toast(x.msg); return x; } return { ok: false }; },
  interact() { if (this.shop && this.mode === 'explore' && this.shop.pay()) return { ok: true, msg: '' }; if (this.lv && this.mode === 'explore' && this.lv.interact()) return { ok: true, msg: '' }; if (this.geo && this.geo.active) { const r = this.geo.interact(); ui.toast(r.msg); return r; } if (this.mode === 'explore' && player.alive && !this.driving && this.entities && this.entities.size) { const r = this.worldInteract().use(player); if (r.ok) { ui.toast(r.msg); return r; } } const r = core.exec({ cmd: 'interact.use' }); ui.toast(r.msg); ui.updHist(); return r; },
  inventory() { const out = []; entities.rt.forEach((rt, id) => { if (rt.rec && rt.rec.state && rt.rec.state.removed) rt.rec.state.removed.forEach(k => { const s = rt.index.get(k); out.push({ store: id, key: k, name: s ? rt.lib.product[s.type].name : 'Item' }); }); }); return out; },
  defaultSpawn() {
    if (terrain.preset !== 'coast') return [0, 0, 0];
    let sx = 0; const sz = 8; for (let x = -100; x < 60; x += 0.5) { if (terrain.hAt(x, sz) > 0.75) { sx = x + 1.2; break; } }
    return [sx, sz, -Math.PI / 2];
  },
  // preset 'blank' | 'coast': same engine, same tools, same commands
  newScene(preset, seed = 101) { if(this.play?.paused&&this.mode==='explore')this.setMode('edit'); core.backdrop = false;
    if(this.creatorBody)this.bchars?.chooseCreator(null);
    if(this.lv)this.lv.movement=null;
    this.resources && this.resources.load([]); this.prefabs && this.prefabs.load([]); this.geoSets && this.geoSets.load([]);   // a new scene is a new project as far as stable ids go; saved projects bring their registry back on open
    this.economy = new Economy(); this.cityPlan = null;   // a new world starts with its own wallet; a city build sets cityPlan
    const island = preset === 'island'; if (island) preset = 'blank';   // 'island' is the old flat island (kept for tests and the Combat lab); 'blank' is the empty level space
    core.muted = true;
    try {
      this.lv?.end();
      if (this.lv && this.mode === 'explore') this.lv.wanted = true;
      this._birds?.dispose(); this._birds = null;
      this.exitArena(); this.grab && this.grab.release(); terrain.generate(seed, preset); this.name = BIOME_ENV[preset] ? preset[0].toUpperCase() + preset.slice(1) : preset === 'blank' ? (island ? 'Blank island' : 'Blank level') : 'COAST_001';
      palms.items = []; palms.rebuild(); [...boulders.items].forEach(b => boulders.remove(b)); this.combat.clearEnemies(); entities.clear(); this.clearWorlds(); this.setPreset(preset);
      env.set({...FOG_DEFAULTS,...LOOK_DEFAULTS,interiorLight:0,...(BIOME_ENV[preset] ? BIOME_ENV[preset] : preset === 'blank' ? { time: 11, cloud: 0.3, wind: 0.35, windAng: 0, sea: 0.45, tide: 0 } : { time: 17.4, cloud: 0.38, wind: 0.55, windAng: 0, sea: 0.55, tide: 0 }) });
      if (preset === 'blank' && !island) this.enterLevel();
      if (preset === 'coast') this.populateCoast();
      this.spawn = this.defaultSpawn(); player.respawn(this.spawn[0], this.spawn[1], this.spawn[2]); player.inv = 0; if (preset === 'coast') this.populateLife(); sand.clear(); terrain.stamps = 0; terrain.prints.fill(0); terrain.dirtyF = true;
      this.afterTerrain(true); this.resetCam(); core.hist = []; core.ptr = 0;
    } finally { core.muted = false; }
    this.name && core.emit('New scene'); ui.render(); ui.updHist(); ui.brand();
  },
  populateCoast() {   // palms on the dune/hill margin and a few boulders, deterministic
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let sx0 = 0; for (let x = -100; x < 60; x += 0.5) { if (terrain.hAt(x, 8) > 0.75) { sx0 = x; break; } }
    for (let i = 0, t = 0; i < 46 && t < 900; t++) { const x = -70 + r() * 190, z = -90 + r() * 170, h = terrain.hAt(x, z);
      if (h < 1.5 || h > 7 || terrain.nAt(x, z).y < 0.82 || palms.items.some(p => Math.hypot(p.x - x, p.z - z) < 4.2)) continue;
      if (Math.hypot(x - sx0, z - 8) < 14) continue; palms.add(x, z, 0.8 + r() * 0.6, r() * 6.28); i++; }
    for (const [x, z] of [[8, -14], [-2, -22], [16, 2]]) { const h = terrain.hAt(x, z); if (h > 1.2 && h < 3) palms.add(x, z, 1.0 + r() * 0.3, r() * 6); }
    [[-9, 9, 1.4], [-4, 14, 0.9], [-12, 26, 2.1]].forEach(([x, z, rr]) => boulders.add(x, terrain.hAt(x, z) + rr, z, rr));
  },
  // the coast demo's living layer: crates, barrels, one dummy to hit and one brawler who hits back
  populateLife() {
    const sp = this.spawn, drop = (dx, dz, r, kind, up = 0) => { const x = sp[0] + dx, z = sp[1] + dz, b = boulders.add(x, terrain.hAt(x, z) + (kind === 'boulder' ? r : r * 1.1) + 0.05 + up, z, r, undefined, kind); return b; };
    [[2.2, 14], [2.9, 15.1], [2.5, 14.5, 1.15]].forEach(([dx, dz, up]) => drop(dx, dz, 0.5, 'crate', up || 0));
    drop(2.4, -9, 0.45, 'barrel'); drop(3.2, -10.4, 0.45, 'barrel');
    this.combat.add('dummy', sp[0] + 0.4, sp[1] + 6, Math.PI); this.combat.add('brawler', sp[0] + 11, sp[1] - 9, -Math.PI * 0.6);
  },
  teleport(x, z) { player.pos.set(x, 0, z); player.pos.y = player.groundAt(x, z); player.vel.set(0, 0, 0); phys.teleport(player); this.rig && this.rig.snap(); },
  summary() {
    return { name: this.name, preset: terrain.preset, seed: terrain.seed, env: { ...env.p }, player: [+player.pos.x.toFixed(1), +player.pos.y.toFixed(1), +player.pos.z.toFixed(1)], spawn: this.spawn.map(n => +n.toFixed(1)),
      palms: palms.items.length, boulders: boulders.items.length, entities: entities.size, instances: entities.instanceCount(), inventory: this.inventory().length, worlds: this.worlds.map(w => ({ name: w.name, at: w.at, instances: w.count })), physics: phys.ready ? 'rapier' : phys.failed ? 'fallback (' + phys.error + ')' : 'loading',
      limits: LIMITS, canUndo: core.canUndo(), canRedo: core.canRedo() };
  },
  // ---- .n0world ----
  readWorld(input) { return readWorld(input); },
  placeWorld(doc, at, name) {
    const built = buildWorld(doc, shared);
    let x, z, y;
    if (!built.count) { x = at ? at[0] : player.pos.x; z = at ? at[1] : player.pos.z; y = terrain.hAt(x, z); }   // spawn-only files place nothing
    else if (at) { x = at[0]; z = at[1]; y = this.hightAt(x, z, built.radius); }
    else { const f = flatSpot(terrain, water.level, player.pos.x + 8, player.pos.z, built.radius); if (!f) return null; x = f.x; z = f.z; y = f.y; }
    built.group.position.set(x, y, z); scene.add(built.group);
    const w = { name, doc, at: [x, z], y, group: built.group, notes: built.notes, count: built.count, colliders: [], spawn: built.spawn ? [x + built.spawn.pos[0], z + built.spawn.pos[2], Math.PI + built.spawn.yaw * Math.PI / 180] : null };
    w.colliders = collidersFor(built.group); this.worlds.push(w); this.refreshColliders();
    return w;
  },
  hightAt(x, z, rad) { let hi = -1e9; for (let k = 0; k < 9; k++) hi = Math.max(hi, terrain.hAt(x + (k % 3 - 1) * rad * 0.7, z + (Math.floor(k / 3) - 1) * rad * 0.7)); return hi; },
  removeWorld(w) { const i = this.worlds.indexOf(w); if (i < 0) return; this.worlds.splice(i, 1); scene.remove(w.group); this.refreshColliders(); },
  addWorldEntry(w, i = this.worlds.length) { this.worlds.splice(i, 0, w); scene.add(w.group); this.refreshColliders(); },
  clearWorlds() { this.worlds.slice().forEach(w => this.removeWorld(w)); },
  // ---- editing ----
  undo() { const r = core.undo(); ui.toast(r.msg || 'Undo'); ui.updHist(); },
  redo() { const r = core.redo(); ui.toast(r.msg || 'Redo'); ui.updHist(); },
  setTool(t) { this.tool = t; if (t !== 'grab' && this.grab) this.grab.release(); }, setMode(m) { if (this.online&&m!=='explore')return; if (m === this.mode) return; if(m==='explore'&&this.lv?.checkPlay){const check=this.lv.checkPlay();if(!check.ok){ui.toast(check.msg);return;}} const was = this.mode; if(this.level&&terrain.preset==='blank'&&!this.worldGen&&!this.geo?.active)this.input?.releaseWalk(); if (m === 'explore' && this.play) this.play.begin(); this.mode = m; this.session.mode(m); ui.setMode(m); this.grab && this.grab.release(); if (this.lv) { if (m === 'explore') this.lv.start(); else this.lv.end(); }
    if (m === 'edit') { this.rig.tDist = 46; this.rig.tPitch = 0.78; this.cam.target.set(player.pos.x, terrain.hAt(player.pos.x, player.pos.z), player.pos.z); }
    else { this.rig.tDist = authoredMovement(player)?.distance??5.2; this.rig.tPitch = 0.28; this.input.endBrush(); } ui.pad(this.padMode); if (this.play && was === 'explore' && m === 'edit') this.play.end(); },
  toggleMode() { if (window.__N0_PLAYER__) return; if (this.geo && this.geo.active) return this.geo.swapMode(); this.setMode(this.mode === 'explore' ? 'edit' : 'explore'); },
  radius(d) { this.R = clamp(this.R + d * 2, 2, 40); ui.syncRadius(); ui.toast('Radius ' + this.R); },
  panLim() { return this.level ? 400 : 124; },
  // wheel / pinch zoom: wide range in the editor, and it zooms toward the point under the cursor so you can dive into a spot
  zoom(f, at) { const c = this.cam; if (this.geo && this.geo.god) { c.dist = Math.max(40, Math.min(4.2e6, c.dist * f)); return; } const edit = this.mode !== 'explore', lo = edit ? 0.8 : 2.2, hi = edit ? (this.level ? 420 : 220) : 14; if (this.geo && this.geo.active) { c.dist = clamp(c.dist * f, lo, hi); return; }
    if (edit && at) { const rc = new THREE.Raycaster(); rc.setFromCamera(at, camera); const d = rc.ray.direction, o = rc.ray.origin; if (Math.abs(d.y) > 1e-3) { const t = (c.target.y - o.y) / d.y; if (t > 0 && t < 2000) { const px = o.x + d.x * t, pz = o.z + d.z * t, nd = clamp(this.rig.tDist * f, lo, hi), k = 1 - nd / this.rig.tDist, L = this.panLim(); c.target.x = clamp(c.target.x + (px - c.target.x) * k, -L, L); c.target.z = clamp(c.target.z + (pz - c.target.z) * k, -L, L); } } }
    this.rig.zoom(f, lo, hi); },
  orbit(dx, dy) { const c = this.cam; if (this.geo && this.geo.active) { c.yaw -= dx * 0.005; c.pitch = clamp(c.pitch + dy * 0.005, this.geo.aim?.low() ?? 0.03, 1.45); } else if(walkViewActive(this)&&this.shooter.active){this.rig.orbit(dx,0);this.shooter.lp=clamp(this.shooter.lp-dy*.005,-1.45,1.45);}else this.rig.orbit(dx, dy); },
  pan(dx, dy) { if (this.mode !== 'edit') return; const c = this.cam, k = c.dist * 0.0016, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    const L = this.panLim(); c.target.x = clamp(c.target.x + (-rx * dx + fx * dy / Math.max(0.35, Math.sin(c.pitch))) * k, -L, L); c.target.z = clamp(c.target.z + (-rz * dx + fz * dy / Math.max(0.35, Math.sin(c.pitch))) * k, -L, L); },
  resetCam() { const yaw = Math.atan2(-Math.sin(player.yaw), -Math.cos(player.yaw)) + Math.PI, pitch = this.mode === 'edit' ? 0.78 : 0.28; if (this.geo && this.geo.active) { this.cam.yaw = yaw; this.cam.pitch = pitch; } else { this.rig.tYaw = yaw; this.rig.tPitch = pitch; } },
  brushStart() {
    if (this.mode !== 'edit') return;
    const t = this.tool; this.updateHit();
    if (t === 'grab') return;
    if (['palm', 'erase', 'boulder', 'crate', 'barrel', 'brawler', 'heavy', 'dummy', 'clear'].includes(t)) { if (!this.hit) return; const h = this.hit; let r;
      if (t === 'palm') r = core.exec({ cmd: 'scatter.add', center: [h.x, h.z], radius: this.R, count: Math.max(1, Math.round(this.R * this.strength * 0.5)) });
      else if (t === 'erase') r = core.exec({ cmd: 'scatter.erase', center: [h.x, h.z], radius: this.R });
      else if (t === 'boulder' || t === 'crate' || t === 'barrel') r = core.exec({ cmd: 'boulder.drop', kind: t, x: h.x, z: h.z });
      else if (t === 'clear') r = core.exec({ cmd: 'actor.clear' }); else r = core.exec({ cmd: 'actor.spawn', kind: t, x: h.x, z: h.z });
      if (r && !r.ok) ui.toast(r.msg); ui.updHist(); return; }
    terrain.beginStroke(); this.stroking = true;
  },
  brushEnd() { if (!this.stroking) return; this.stroking = false; if (this.voxelGround && this.voxelGround.active) this.voxelGround.strokeEnd(); core.commitStroke(this.tool, terrain.endStroke()); ui.updHist(); },
  padBrush(apply, inv) {
    if (this.mode !== 'edit' || !this.padMode) { if (this.padDown) { this.padDown = false; this.brushEnd(); } return; }
    if (apply && !this.padDown) { this.padDown = true; this.input.invert = inv; this.brushStart(); } else if (!apply && this.padDown) { this.padDown = false; this.brushEnd(); } else if (apply) this.input.invert = inv;
  },
  boulderAtCursor() { const f = this.focusPoint(); const r = core.exec({ cmd: 'boulder.drop', x: f.x + (this.mode === 'explore' ? Math.sin(player.yaw) * 3 : 0), z: f.z + (this.mode === 'explore' ? Math.cos(player.yaw) * 3 : 0) }); if (!r.ok) ui.toast(r.msg); ui.updHist(); return r; },
  updateHit() {
    const ndc = new THREE.Vector2(); const pad = this.padMode && !this.input.pointers.size;
    if (pad || !this.input.ptr.in) ndc.set(0, -0.05); else ndc.set(this.input.ptr.x / innerWidth * 2 - 1, -(this.input.ptr.y / innerHeight) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera); this.hit = (this.voxelGround && this.voxelGround.active && this.voxelGround.ray(rc.ray)) || terrain.ray(rc.ray.origin, rc.ray.direction);   // diggable voxel ground (voxel/ground.js) answers first
  },
  snap() { renderer.render(scene, camera); canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'n0ise-core-' + Date.now() + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); ui.toast('Screenshot saved'); },
  async exportScene() { const d = await core.serialize(), b = new Blob([JSON.stringify(d)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = this.name + '.n0scene'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.toast('Exported ' + this.name + '.n0scene'); },
  // .n0scene (or .json) loads a saved scene; .n0world is validated and placed on the terrain
  async importFile(f) {
    try {
      const rd = /\.n0world$/i.test(f.name || '') ? await readWorldFile(f) : null;   // plain JSON or a package saved by n0ise (src/n0world-file.js)
      if (rd && !rd.ok) { ui.toast(rd.error); return { ok: false, msg: rd.error }; }
      const text = rd ? rd.text : await f.text(), j = JSON.parse(text);
      if (j && j.format === 'n0ise-world') { const r = core.exec({ cmd: 'world.import', world: j, name: f.name.replace(/\.[^.]+$/, '') }); ui.toast(r.msg); if (r.report) ui.report(r.report, r.ok ? 'Imported' : 'Could not import'); ui.updHist(); return r; }
      await core.load(j); ui.toast('Scene loaded'); ui.render(); ui.updHist(); ui.brand(); return { ok: true };
    } catch (e) { ui.toast('Could not load: ' + e.message); return { ok: false, msg: e.message }; }
  },
  importScene(f) { return this.importFile(f); },
  newIsland() { core.exec({ cmd: 'terrain.reset', seed: entropy() % 90000 + 100 }); ui.toast('New terrain'); ui.updHist(); },
};
{ const cg = coreTerrainService(app); let gg = null; Object.defineProperty(app, 'ground', { get() { return activeGround(app, cg, gg || (gg = geoTerrainService(app.geo))); } }); }   // TerrainService: app.ground.heightAt / normalAt / materialAt
phys.impacts.on(({ a, b, impulse, point }) => {
  const prop = a.userData?.prop?.material ? a.userData.prop : b.userData?.prop;
  if (!prop?.material || !point || impulse < 15 || prop.soundAt > phys.impacts.time) return;
  const position = new THREE.Vector3(point.x, point.y, point.z);
  if (position.distanceToSquared(player.pos) > 28 ** 2) return;
  prop.soundAt = phys.impacts.time + .18;
  fx.play(MATERIALS[prop.material].sound, Math.min(.7, impulse / 220), position);
});
phys.impacts.on(({ a, b, impulse, direction }) => {
  const actor = a.userData?.actor || b.userData?.actor;
  const car = a.userData?.car || b.userData?.car;
  if (!actor || !car) return;
  const sign = b.userData?.actor ? 1 : -1;
  const hit = { x: direction.x * sign, y: direction.y * sign, z: direction.z * sign };
  if (!actor.cm.contactVehicle(car, impulse, hit)) return;
  for (const witness of app.combat.actors) {
    if (witness !== actor && witness.pos.distanceToSquared(actor.pos) < 13 ** 2) witness.social?.startle?.(actor.pos);
  }
});
app.session = new Session(app); app.session.input.base(app.mode === 'explore' ? 'play' : 'edit');   // one object owns the running game: input stack, ordered systems, state
app.envChildren = envChildren; app.shared = shared; app.assets = new Assets(shared); app.entities = new Entities(app); app.life = new LifeWorld(app); app.dyn = new DynEnts(app); const entities = app.entities; app.entities.register('retail.convenience', retailPrefab);
app.online = onlineSession; const core = new Core(app); app.core = core; if(onlineSession)core.noSave=true; const ui = new UI(app); app.ui = ui; const input = new Input(app, canvas); app.input = input;
// modal sheets (start, guide, report, confirm) own input while open: the session watches the DOM instead of every caller pushing and popping
{ const sync = () => app.session.modal(ui.modalOpen()); new MutationObserver(sync).observe(ui.root, { attributes: true, attributeFilter: ['class'], subtree: true }); sync(); app.session.debugOverlay(); }
core.on(() => ui.updHist());
app.engine = new Engine(app); app.engine.use(templates.openWorld);   // app.geo, app.map: the open-world template's services
phys.a = app;
// ---- the living-world layer: FX, camera rig, grab, combat, HUD. The player is an Actor, the same body every fighter has. ----
const fx = new FX(scene, camera); app.fx = fx;
app.weather = new Weather(app); app.env.onRain = r => { if (app.level) app.weather.set(r); }; app.streaming = new Streaming(app); app.lightpool = new LightPool(app); app.seats = new Seats(app); app.drivefx = new DriveFx(app); app.nightlook = new NightLook(app); app.intro = new Intro(app); app.save = new GameSave(app); app.events = app.events || new Events(); app.sequence = createSequenceService(app); app.capture = createCapture(app); app.phone = createPhone(app);
app.glass = new GlassField(app); app.hitphys = new HitPhysics(app); app.bchars = new BuilderChars(app); app.rig = new CamRig(app); app.grab = new Grab(app); app.combat = new Combat(app); app.hud = new Hud(app, document.getElementById('ui')); app.gamemode = new GameMode(app);
player = app.combat.addPlayer(0, 0, 0); app.player = player; app.character = player.character; app.tune = TUNE; player.lock = null; app.lab = initLab(app, { arena: false });
app.cam.target.set(player.pos.x, player.pos.y + 1.45, player.pos.z);

// ---- initial scene: the coast is the backdrop behind the start sheet ----
app.newScene('coast'); core.hist = []; core.ptr = 0; core.backdrop = true;   // scenery, not the user's work: it must never replace their autosave
app.rig.setView(Math.PI / 2 + 0.35, 0.2, 5.4); app.rig.snap();
phys.init().then(ok => { if (!ok) ui.toast('Physics engine could not load, using the simple built-in solver'); });

// A test yard: every original catalog model (not the free model kit, which has hundreds) dropped from a little height as a real rigid body, plus crates, barrels and boulders. dx/dz is where the first row starts.
app.physicsYard = (cx = 0, cz = 8) => {
  const ids = [...app.assets.items.keys()].filter(id => !app.assets.meta(id).kit).filter(id => app.assets.meta(id).collider !== 'none' || id.startsWith('kenney.') || id.startsWith('nature.')); let n = 0; const cols = 7;
  for (const id of ids) { const i = n++, x = cx + ((i % cols) - (cols - 1) / 2) * 5.5, z = cz + Math.floor(i / cols) * 5.5, y = terrain.hAt(x, z) + 1.2 + (i % 3) * 0.9;
    try { entities.create({ prefab: 'asset', parameters: { assetId: id }, transform: { position: [x, y, z], rotation: [0, (i * 0.7) % 6.28, 0] }, components: { collider: { type: 'dynamic' } } }); } catch (e) { console.warn('yard', id, e.message); } }
  const drop = (x, z, r, kind, up) => boulders.add(x, terrain.hAt(x, z) + (kind === 'boulder' ? r : r * 1.1) + 0.05 + up, z, r, undefined, kind);
  for (let i = 0; i < 6; i++) drop(-14 + (i % 3) * 1.1, 4 + Math.floor(i / 3) * 1.1, 0.5, 'crate', 0); for (let i = 0; i < 4; i++) drop(-14 + i * 1.0, 8, 0.45, 'barrel', 0); drop(-17, 2, 1.2, 'boulder', 2);
  return n;
};
async function start(choice) {
  core.backdrop = false;
  if (choice === 'breakwater' || choice === 'blackwater') {
    const result = await app.projects.open(choice);
    if (!result.ok) return ui.toast(result.msg);
    app.lv.play();
    return;
  }
  if (choice === 'soma') {
    const result = await app.projects.open('soma-03');
    if (!result.ok) return ui.toast(result.msg);
    app.name = 'SOMA / 03';
    app.lv.play();
    return;
  }
  if (app.lv) { app.lv.plan = null; app.lv.profile = 'regular'; app.lv.movement = null; }
  if (choice !== 'world' && !app.engine.keepsMode(choice) && app.engine.hasRoute(choice)) return app.engine.start(choice);   // first-light, horde, platformer, topdown, sandbox (engine modules)
  if (app.worldModes && app.worldModes[choice] && ['starter', 'sandbox', 'proving', 'photowalk'].includes(choice)) { app.worldModes[choice](); return; }
  if (choice === 'city') {
    const seed = new URLSearchParams(location.search).get('seed');
    return app.biomes.create('city', { seed });
  }
  if (choice === 'import') { app.worldModes.importWorld(); return; }
  if (choice.startsWith('place:')) { app.worldModes?.stop(); return app.film.place(choice.slice(6)); }
  if (choice.startsWith('biome:')) {
    app.worldModes?.stop();
    return app.biomes.create(choice.slice(6));
  }
  if (app.engine.keepsMode(choice)) { app.engine.start(choice); return; }   // arcade: range, arena, coins
  if (app.worldModes) app.worldModes.stop();
  if (choice === 'vehicles') { await app.vlab.start(); return; }
  if (choice === 'lab') { app.newScene('island'); core.noSave = true; app.arenaOff = flatArena(app); app.spawn = [0, 0, 0]; player.respawn(0, 0, 0); player.inv = 0; app.name = 'COMBAT LAB'; terrain.flush();
    const drop = (x, z, r, kind) => boulders.add(x, terrain.hAt(x, z) + (kind === 'boulder' ? r : r * 1.1) + 0.05, z, r, undefined, kind); drop(4, 0, 0.5, 'crate'); drop(4, 1.1, 0.5, 'crate'); drop(5.2, -3, 0.45, 'barrel'); drop(-5, 3, 1.1, 'boulder');
    app.rig.setView(Math.PI / 2 + 0.35, 0.2, 5.4); app.rig.snap(); app.lab.show(true); ui.brand(); ui.say('Combat lab: a flat arena with the Tune panel. Nothing here is autosaved.', 7000); return; }
  if (choice === 'physics') { app.newScene('island'); core.noSave = true; app.arenaOff = flatArena(app); app.spawn = [0, 0, 0]; player.respawn(0, 0, 0); player.inv = 0; app.name = 'PHYSICS TEST'; terrain.flush();
    const n = app.physicsYard(); app.rig.setView(Math.PI / 2 + 0.35, 0.28, 8); app.rig.snap(); app.lab.show(false); ui.brand(); ui.say(n + ' models are real rigid bodies here. Walk into them, punch, kick, shoot (Shooting range) or grab them. Nothing is autosaved.', 9000); return; }
  if (choice === 'world') { app.engine.start('world'); return; }
  if (choice === 'continue') { const ok = await core.restore(); if (!ok) { app.newScene('coast'); ui.toast('No saved scene, started the coast'); } else ui.toast('Restored your last scene'); }
  else app.newScene(choice === 'blank' ? 'blank' : choice === 'island' ? 'island' : 'coast');
  const blank = choice === 'blank';
  if (blank) {
    app.setMode('edit');
    app.editor.S.cat = ''; app.editor.S.q = '';
    app.editor.setTool('select');
    app.editor.select([]);
    app.cam.target.set(player.pos.x, terrain.hAt(player.pos.x, player.pos.z), player.pos.z);
    ui.setGroup(4);
  }
  const yaw = Math.atan2(-Math.sin(app.spawn[2]), -Math.cos(app.spawn[2])) + Math.PI + 0.35;
  app.rig.setView(yaw, blank ? 0.69 : 0.2, blank ? 18 : 5.4);
  app.rig.snap();
  ui.render(); ui.updHist(); ui.brand();
  ui.say(blank ? 'Drag a piece onto the grid · Right-drag to orbit · E to play' : 'Drag to look · WASD to walk · E to edit the land', 9000);
}
for (const t of [templates.firstLight, templates.horde, templates.encounters, templates.mma]) app.engine.use(t);
app.mech = createMechPanel(app, c => n0.exec(c));   // Mechanics & Physics workspace (F8)
createVehicleLab(app);   // vehicle lab (vlab.js): installs its input system right after 'control' when it starts
app.worldModes = createWorldModes(app);
app.sandw = new SandWorld(app);
app.biomes = createBiomes(app);
ClipLib.load(window.__N0_PLAYER__ ? 'assets/core/clips/ual.json' : new URL('./core/clips/ual.json', import.meta.url).href).then(l => { setClipLib(l); app.clips = l; }).catch(e => console.warn('clips: procedural gait stays', e && e.message));   // CC0 clips baked onto the rig (tools/clips/bake-ual.mjs)
app.nav = new NavService(app);   // Recast navigation (lazy wasm), walkers and the nav.* commands (navmesh.js, navwalk.js)
app.events = app.events || new Events(); app.economy = new Economy(); app.shop = createShop(app);   // one wallet and one shop runtime for every world (economy.js, shop.js)
app.editor = createEditor(app);
app.post = createPost(app);
app.film = createFilm(app);
app.shooter = createShooter(app); app.aimv = createAimView(app); app.handling = HANDLING; app.handlingProfiles = HANDLING_PROFILES;  app.StreamedCar = StreamedCar; app.lv = createLevel(app); app.sampleLevel = () => sampleLevel(app); app.kits = createKits(app);
for (const t of [templates.arcade, templates.platformer, templates.topdown, templates.sandbox, templates.voxel, templates.ground, templates.neuralNet]) app.engine.use(t);
app.start = start;
// Direct links run before the desktop workspace patches app.start.
const launchScene = window.coreLoading || (fn => fn());
app.creatorWorkspace=creatorWorkspace;app.resources = new Registry(); app.prefabs = new PrefabLib(); app.play = new PlaySession(app); app.geoSets = new GeoLib(); app.projects = createProjects(app);
app.importer = createImporter(app); if(!onlineSession)app.importer.restore(); app.models = createModels(app); app.assetlink = createAssetLink(app);
{ const q = new URLSearchParams(location.search).get('mcp'); if (q&&!onlineSession) setTimeout(() => connectBridge(app, q.startsWith('ws') ? q : undefined), 800); }
// Export player: a published HTML sets window.__N0_PLAYER__ ({scene | route, commands}); run it with no editor chrome and no autosave
if(onlineSession){
  ui.hideStart();
  onlineSession.attach(app.geo);
  onlinePeers=createOnlinePeers(app.geo,onlineSession);
  onlineMissionMarker=createOnlineMissionMarker(app.geo,onlineSession);
  onlineSession.onDestroy=()=>{onlinePeers?.dispose();onlineMissionMarker?.dispose();};
  launchScene(async()=>{
    const {lat,lon}=onlineSession.coords;
    const r=await app.geo.open({lat,lon,region:onlineSession.region,resume:false,mzanziArrival:true});
    if(!r.ok){await onlineSession.leave();return;}
    ui.brand();
  });
} else if (window.__N0_PLAYER__) {
  const P = window.__N0_PLAYER__; document.body.dataset.player = '1'; app.save.use('player:' + (P.name || 'default')); addEventListener('pagehide', () => app.save.commit()); core.noSave = true; ui.hideStart();
  if (P.project) {
    let opening = false;
    app.openPlayerScene = async id => {
      if (opening || !Object.hasOwn(P.project.scenes, id)) return false;
      opening = true;
      try { await core.load(P.project.scenes[id]); app.setMode('explore'); app.playerScene = id; return true; }
      catch (error) { ui.toast('Could not open scene: ' + (error.message || error)); return false; }
      finally { opening = false; }
    };
  }
  launchScene(async () => { try { for (const m of P.assets || []) { try { app.assets.register({ ...m, url: 'imported/' + m.id + '.glb' }); } catch (e) { console.warn(e.message); } } if (P.project) { if (!await app.openPlayerScene(P.project.startScene)) throw new Error('The project start scene could not be opened.'); } else if (P.scene) await core.load(P.scene); else await start(P.route || 'blank'); for (const c of P.commands || []) core.exec(c); if (!app.engine.keepsMode(P.route)) app.setMode('explore'); document.title = P.name || document.title; app.playerReady = true; } catch (e) { ui.toast('Could not start: ' + (e.message || e)); app.playerError = String(e.message || e); } });
} else { const sp = new URLSearchParams(location.search), q = sp.get('start'); if(q==='creator-blank'){let body=null;try{body=readBlankHandoff(sessionStorage);}catch{}if(body){ui.hideStart();launchScene(async()=>{const r=await app.projects.open('blank-level');if(!r.ok){ui.toast(r.msg);ui.showStart(core.hasSave());return;}app.bchars.chooseCreator(body,{fresh:true});core.dirty();try{sessionStorage.removeItem(BLANK_HANDOFF);}catch{}});}else{ui.showStart(core.hasSave());ui.toast('No recent Character Builder handoff. Create a Blank level to choose a body.');}}
else if (q === 'project:blank-level') { ui.hideStart(); launchScene(() => app.projects.open('blank-level')).then(r => { if (!r.ok) ui.toast(r.msg); }); } else if (q === 'soma' || q === 'breakwater' || q === 'blackwater') { ui.hideStart(); launchScene(() => start(q)); } else if (q === 'leviathan') { ui.hideStart(); launchScene(() => import('./leviathan.js').then(m => app.geo.open(m.leviathanOpts())).then(() => ui.brand())); } else if (q === 'world') { ui.hideStart(); launchScene(() => app.geo.open(localWorldOptions(sp,gameProfile(),performance.getEntriesByType('navigation')[0]?.type==='reload')).then(() => ui.brand())); } else if (q === 'blank' || q === 'island' || q === 'coast' || q === 'continue' || q === 'lab' || q === 'vehicles' || q === 'physics' || app.engine.hasRoute(q) || ['city', 'starter', 'sandbox', 'proving', 'photowalk'].includes(q)) { ui.hideStart(); launchScene(() => start(q)); if (q === 'blank' && sp.get('from') === 'map') import('./mapimport.js').then(m => m.importMap(app)).then(r => { ui.say(r.msg, 9000); window.__mapImport = r; ui.render(); ui.updHist(); }).catch(e => ui.say('Map import failed: ' + e.message, 9000)); } else ui.showStart(core.hasSave()); }

// n0world.html's "Open in Core": core.html?start=blank#from=n0world, the file waits in the hand-off store
{ if (/#from=n0world/.test(location.hash)) { history.replaceState(null, '', location.pathname + location.search); let n = 0; const go = async () => { if (!(app.phys && (app.phys.ready || app.phys.failed)) && n++ < 120) return setTimeout(go, 250); const rec = await takeHandoff(); if (!rec || !rec.blob) { ui.say('Nothing to open. Open the world file again.', 6000); return; } ui.hideStart(); app.importFile(new File([rec.blob], (rec.meta && rec.meta.name) || 'world.n0world')); }; go(); } }
// core.html?start=blank#asset=<id>: 3D's "Use in Core" lands here; place the shared asset once the scene is up
{ const m = /[#&]asset=([\w-]+)/.exec(location.hash); if (m) { history.replaceState(null, '', location.pathname + location.search); let n = 0; const go = () => { if (!(app.phys && (app.phys.ready || app.phys.failed)) && n++ < 120) return setTimeout(go, 250); app.assetlink.use(m[1], { at: [0, 0] }).then(r => ui.say(r.msg, 7000)).catch(e => ui.say(e.message, 7000)); }; go(); } }
function resize() { const w = innerWidth, h = innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); sand.setScale(renderer, camera); app.play?.invalidateFrame(); }
// Quality presets (Settings > Quality in the shared kit sets data-quality on <html>): render scale cap and shadow filter. Bloom, SSAO and grading are not part of the presets.
const QUAL = { low: { pr: 1, shadow: THREE.BasicShadowMap }, med: { pr: 1.5, shadow: THREE.PCFShadowMap }, high: { pr: 2, shadow: THREE.PCFShadowMap }, ultra: { pr: 2.5, shadow: THREE.PCFSoftShadowMap } };
let qual = QUAL[document.documentElement.dataset.quality] ? document.documentElement.dataset.quality : 'high';
const maxPr = () => Math.min(devicePixelRatio, QUAL[qual].pr);
/* The canvas stays as sharp as the screen (up to 4K worth of pixels); how many of them the world is drawn with is the governor's business. */
const canvasPr = () => Math.max(.5, Math.min(maxPr(), Math.sqrt((qual === 'ultra' ? 15e6 : qual === 'high' ? 8.4e6 : 4.2e6) / Math.max(1, innerWidth * innerHeight))));
const gpuName = (() => { try { const c = renderer.getContext(), x = c.getExtension('WEBGL_debug_renderer_info'); return String(c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER)); } catch { return ''; } })();
const savedRung = (() => { try { const s = JSON.parse(localStorage.getItem('n0.core.rung') || 'null'); return s && s.q === qual && s.gpu === gpuName ? s.r : null; } catch { return null; } })();
const gov = new Governor({ rung: firstRung({ quality: qual, gpu: gpuName, saved: savedRung, cores: navigator.hardwareConcurrency || 8 }), pixels: innerWidth * innerHeight * canvasPr() ** 2 }); app.governor = gov;
let pr = 1, drawnByPost = null, postFrames = -1, govBusy = 0;
/* post: sizes inside the picture. A route that draws straight to the canvas has only the canvas to make smaller */
function applyRung() { const base = canvasPr(); gov.pixels = innerWidth * innerHeight * base * base; const k = scaleFor(gov.rung, gov.pixels), want = drawnByPost === false ? Math.max(Math.min(base, .5), base * k) : base; if (app.post) app.post.scale = k; if (Math.abs(renderer.getPixelRatio() - want) > 1e-3) { renderer.setPixelRatio(want); resize(); } app.pr = pr = base * k; app.fine = FINE() && RUNGS[gov.rung].shed < 3; if (app.perfLevel !== gov.perf) { const cu = app.lv?.rt?.cull; if (cu) cu.far = 85 - 10 * gov.perf; app.perfLevel = gov.perf; } }
renderer.shadowMap.type = QUAL[qual].shadow; renderer.setPixelRatio(canvasPr()); resize(); addEventListener('resize', () => { resize(); if (renderer.getPixelRatio() !== canvasPr()) applyRung(); });
function setQuality(q) { if (!QUAL[q] || q === qual) return; qual = q; app.quality = q; renderer.shadowMap.type = QUAL[q].shadow; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); gov.set(firstRung({ quality: q, gpu: gpuName, cores: navigator.hardwareConcurrency || 8 })); applyRung(); resize(); }
app.quality = qual; app.setQuality = setQuality;
// contact shading, a soft glow around bright things and a clean film finish for every level that has no look of its own. Computers on High and Ultra, while there is frame time to spare
const coarseMedia=media(COARSE),reducedMedia=media(CALM);
const FINE = () => (qual === 'high' || qual === 'ultra') && !coarseMedia.matches, LOOK=legacyBlankLook();
app.graphicsFine = FINE; applyRung(); app.look=LOOK;app.renderProfile=displayRenderMode();
const renderPolicyFor=route=>renderPolicy({route,mode:app.renderProfile,quality:qual,fine:app.fine,mobile:coarseMedia.matches,reduced:reducedMedia.matches,perf:app.perfLevel||0,shed:RUNGS[gov.rung].shed});
let appliedShadowLevel=null;const applyShadowBudget=p=>{const k=p.shadowLevel+(p.smallShadows?4:0);if(appliedShadowLevel!==k){app.env.shadow.level(p.shadowLevel,p.smallShadows);appliedShadowLevel=k;}};
/* Streamed scenery retains its own weather and grade; the shared finish is a per-frame budget, not a persistent look edit. */
const drawNativePhoto=p=>{if(p.legacy)return renderer.render(scene,camera);const old=renderer.toneMapping;renderer.toneMapping=THREE.NeutralToneMapping;try{renderer.render(scene,camera);}finally{renderer.toneMapping=old;}};
// a level's colours on a computer that skips the film finish: the picture as it is, and the grade, nothing else
const PLAIN=Object.freeze({strength:0,ao:0,mirror:0,air:null,clouds:null,lens:0,vignette:0,grain:0,grade:null,crisp:0,speedCue:0,samples:2,photographic:false});
const speedOptics=new SpeedOptics(),motion={frame:0,dt:0,origin:null,boxes:[],amount:1};const drawWorld=(dt)=>{
 const p=renderPolicyFor('streamed');applyShadowBudget(p);app.post.look=null;const post=app.post.on&&p.compose,vol=app.env.sky.material.uniforms.uVol;
 if(vol)vol.value=post&&streamedClouds(app.post,p)?1:0;
 PHOTO_SURFACE.value=p.legacy?0:1;
 if(!post){speedOptics.clear();drawNativePhoto(p);}else {const settings=streamedLook(app.post,p,{region:app.geo?.regionKey,day:app.env.day,interior:app.env.nightInterior});{const up=app.env.lightDir.y;settings.grade=cinemaGrade(settings.grade,{gold:Math.exp(-((up/.3)**2))*app.env.day,day:app.env.day,interior:app.env.nightInterior});}
  /* real motion blur: shutter-true smear of whatever moved. It costs the graphics card and not the processor, so it goes with that budget (shed), not with perfLevel */
  const moved=p.full&&(app.geo?.shell?.filmMotion??!p.reduced)&&p.shed<2&&!app.geo?.switching;if(dt>0)motion.frame++;if(moved){motion.dt=dt||motion.dt;motion.origin=app.geo?.origin;motion.boxes=app.geo?.movers?.()||[];}settings.motion=moved?motion:null;
  app.geo?.mirrorStreet?.(p);
  settings.speedCue=moved?0:speedOptics.sample({car:app.geo?.driving?app.geo.car:null,route:app.geo,position:app.geo?.car,policy:p,dt,blocked:!!(app.perfLevel||app.geo?.switching||app.geo?.shell?.paused||app.geo?.play?.panel||app.phone.open||ui.modalOpen())});if(p.legacy&&p.full)app.post.renderWith({speedCue:0});else app.post.renderWith(settings);}
};
const drawBlank=(p,speedCue=0)=>{
  const mood=app.post.look=app.level?gradeOf(app.env.p):null;
  if (app.post.on) { if(p.legacy||app.film?.spec)app.post.renderWith({speedCue:0});else app.post.renderWith({photographic:true,speedCue,edgeSafe:true}); }
  else if (p.compose && (p.full || !p.legacy)) app.post.renderWith({...p.legacy?LOOK:blankLook(p,app.env),speedCue},p.legacy?{}:{toneMapping:FILM});
  else if(app.film?.spec&&!mood)renderer.render(scene,camera);else if(mood)app.post.renderWith(PLAIN,{toneMapping:THREE.NeutralToneMapping});else drawNativePhoto(p);
};
/* a still of what is being played, through the same passes as the game and at full size: a screenshot and the game are one picture */
app.picture=()=>{const k=app.post.scale;app.post.scale=1;try{if(app.geo?.active)drawWorld(0);else drawBlank(renderPolicyFor('blank'));}finally{app.post.scale=k;}};
setTimeout(() => { if (qual !== 'low') propModels(app); }, 0);   // street props start loading at boot (a few hundred KB), the city picks them up when it builds
new MutationObserver(() => setQuality(document.documentElement.dataset.quality)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-quality'] });

const tele = createTelemetry(app); app.tele = tele;
const v3 = new THREE.Vector2();
let last = performance.now(), tsc = 1, fixedInput, fixedModal;
const stepper = gameplayClock(() => fixedStep(fixedInput, fixedModal));
app.clockStats = () => ({ticks:stepper.steps,seconds:stepper.t,dropped:stepper.dropped});
// one fixed step: intent -> actors and fighters -> grab -> physics. Intents come from the latched input edges, so no tap is lost between frames.
app.fixedStep = (inp, modal) => fixedStep(inp, modal);
// The fixed step is an ordered list of systems (session.systems); each can be switched off and is timed under ?debug=1.
function fixedStep(inp, modal) { app.session.systems.run(FIX, { inp, modal, explore: app.mode === 'explore', owner: app.session.owner() }); }
{
  const S = app.session.systems, v3b = v3;
  // control: turns the latched input into intent for the player, or throttle and steering for the car
  S.add('control', (dt, k) => {
    const { modal, explore, owner } = k, I = input, G = app.guns, car = app.driving;
    const lab = app.lv.rt?.soma;
    const P = lab?.controlled || player;
    if (P !== player) {
      player.intent.mx = player.intent.mz = 0;
      player.setBlock(false); player.tryJump(false, false);
    }
    if (explore && !modal && P.alive) {
      if (lab && lab.mode !== 'player') {
        P.intent.mx = P.intent.mz = 0; P.tryJump(false,false); P.setBlock(false); I.clearEdges();
      } else if (car) { car.input.thr = I.mv.y; car.input.str = -I.mv.x; car.input.hb = I.jumpHeld ? 1 : 0; P.intent.mx = P.intent.mz = 0; P.setBlock(false); P.tryJump(false, false); I.take('jump'); I.take('punch'); I.take('kick'); I.take('dodge'); }
      else {
        const y = app.cam.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y), m = I.mv;
        P.intent.mx = fx * m.y + rx * m.x; P.intent.mz = fz * m.y + rz * m.x; P.intent.run = m.run; P.intent.walk = !!m.walk; P.intent.analog = m.analog; P.intent.crouch = I.keys.has('control') || !!I.crouchHeld || !!(app.shooter?.active&&unarmedBlankRoute(P)&&(I.padCrouch||I.touchCrouch));
        { const slide = P.intent.crouch && !I.wasCrouch; I.wasCrouch = P.intent.crouch; if (owner === 'play' && slide && m.run) P.trySlide(); }
        P.tryJump(I.take('jump'), I.jumpHeld);
        // C or B: slide at a sprint, otherwise dodge or roll; keep holding to stay low
        if (owner === 'play') { const pu = I.take('punch'), ki = I.take('kick'); if (G.cur) { if (pu) G.fireEdge = true; } else { if (pu) P.tryAttack('p'); if (ki) P.tryAttack('k'); } if (I.take('dodge') && !(m.run && P.trySlide())) P.tryDodge(P.intent.mx, P.intent.mz); I.crouchHeld = (I.dodgeHeld||unarmedBlankRoute(P)&&(I.padCrouch||I.touchCrouch)) && P.state === 'free' && P.stateT > 0.12 && !P.board; P.setBlock(I.blockHeld && !G.cur); }
        else { I.take('punch'); I.take('kick'); I.take('dodge'); P.setBlock(false); }
      }
    } else { P.intent.mx = P.intent.mz = 0; if(unarmedBlankRoute(P)){P.intent.crouch=false;P.jumpBuf=0;} P.setBlock(false); P.tryJump(false, false); I.clearEdges(); if (car) { car.input.thr = car.input.str = 0; } }
  });
  S.add('grab', dt => { if (app.grab.held) app.grab.control(dt, input.cursorNdc(v3b)); });
  S.add('weapons', dt => { app.guns.step(dt); }, { when: k => k.explore });
  S.add('nav', dt => { if (app.nav.walkers.size || app.nav.crowd) app.nav.tick(dt); });   // crowd agents advance before the people who follow them are stepped
  S.add('combat', dt => { app.combat.step(dt, water.level); });   // actors, fighter brains, hits
  S.add('rules', dt => { if (app.lv.rt) app.lv.rt.step(dt); });    // level runtime: pickups, cars, spawn
  S.add('glass', dt => { app.glass.step(dt); app.hitphys.step(); app.bchars.step(dt); });   // shards and broken panes (glass.js)
  S.add('physics', dt => { if (phys.ready) phys.step(dt, water.level); else boulders.step(dt, player, water.level, shared.uTime.value); });
  S.add('aim', dt => { app.guns.faceAim(dt); }, { when: k => k.explore });
  S.add('worldInteract', dt => { if (app._iw && !(app.lv && app.lv.rt)) app._iw.tick(dt); });   // doors etc. animate in any entity world (Level Play ticks its own)
  S.add('vehicle', dt => { app.seats.tick(dt); });   // enter / exit phases; while driving the player rides the seat anchor (vehicleseat.js)
}
const WORLD_LIGHTS = { PointLight: 8, SpotLight: 7, SpotShadow: 1 };
patchDarkLights(); const steadyLights = app.steadyLights = new SteadyLights(scene);   // before the first program is built
function frame(now) { const t0 = performance.now(); if (!renderer.info.autoReset) renderer.info.reset(); ui.modalKept = {}; try { drawFrame(now); } finally { ui.modalKept = null; govBusy = performance.now() - t0; } }
function drawFrame(now) {
  requestAnimationFrame(frame);
  if(app.creatorWorkspace?.locked){last=now;return;}
  if (ui.xmbOpen && (ui.startOpen || ui.xmbPause) && !app.bench && !app.hold && !app.capture?.waiting) { last = now; return; }
  app.frameId = now; if(!app.play?.paused)rust.frame(now - last);   // one engine call per frame: frame-time ring and fixed-step clock
  const elapsed = Math.min(.5, (now-last)/1000), dt = Math.min(0.05, elapsed); last = now; if (!app.play?.paused) shared.uTime.value += dt;
  if (app.bench) app.bench.drive(dt, camera);   // ?bench=1: fixed flythrough + measurement (bench.js); runs before any module takes the frame
  // the governor (governor.js) watches how long frames take and why, and moves one small step at a time. Streets still arriving say nothing about this machine
  // (only while you are arriving: on a drive there is always another street on its way, and that is just when it has to act)
  const geo = app.geo?.active ? app.geo : null; if (!geo || geo.switching) app.settleT = 0; else if (app.settleT < 45) { if (geo.settling && Math.abs(geo.leadV || 0) < 4) { app.settleT += elapsed; gov.clear(); } else if (geo.ready) app.settleT = 45; }
  if (app.geo?.switching || document.hidden) gov.clear();   // one long frame is left out by the governor itself; on a slow machine they come often and must not wipe what it has seen
  if (!app.play?.paused && !app.bench) {
    const before = gov.clock, moved = gov.frame(elapsed * 1000, govBusy); app.fps = Math.round(gov.fps * 10) / 10;
    if (Math.floor(before / 1000) !== Math.floor(gov.clock / 1000)) { const used = (app.post.frames || 0) !== postFrames; postFrames = app.post.frames || 0; if (used !== drawnByPost) { drawnByPost = used; applyRung(); } }
    if (moved) { applyRung(); appliedShadowLevel = null; applyShadowBudget(renderPolicyFor(app.geo?.active ? 'streamed' : 'blank')); try { localStorage.setItem('n0.core.rung', JSON.stringify({ r: gov.rung, q: qual, gpu: gpuName })); } catch {} }
  }
  // The professional Blank debugger uses this same fixed-step clock.
  // While paused, no variable-rate game systems, input poll, or autosave run.
  // Keep rendering the actual scene, and consume at most one requested tick.
  if (app.play?.activePause()) {
    const step=app.play.consumeStep(),redraw=app.play.consumeRedraw();
    if (step) {
      fixedInput = {}; fixedModal = true;
      const before=stepper.dropped, result=stepper.advance(FIX);
      app.play.record(result.steps,stepper.dropped-before); shared.uTime.value += FIX;
      phys.syncTerrain(false); phys.interp(1);
      for (const actor of app.combat.actors) if (!actor.cityLod || actor.cityLod.tier <= 1) actor.render(1,FIX);
      if (app.lv.rt) for (const car of app.lv.rt.cars) car.render(1,FIX);
      // Inspect the stepped poses through the held preview camera.
      app.hud.update(FIX);
    }
    // Browser compositing keeps the last canvas frame while paused; redraw
    // only on demand instead of saturating the GPU behind the inspector.
    if(!step&&!redraw){tele.idle(now);return;}
    const p=renderPolicyFor('blank'); applyShadowBudget(p);
    drawBlank(p);
    tele.tick(now); return;
  }
  if (app.engine.frame('pre', dt) || app.engine.present('pre', dt, { still: app.phone.open && app.phone.foreign() })) { app.hud.gameplay.hide(); if(app.phone.open && app.geo?.active)input.poll(dt); app.phone.update(dt); app.phone.render(); tele.tick(now); return; }   // a game with its own scene stands still while you read the phone over it
  if (app.hold) { renderer.render(scene, camera); return; }   // tests drive the fixed step by hand
  const inp = input.poll(dt), c = app.cam;
  if (ui.modalOpen()) { inp.mx = inp.mz = inp.lx = inp.ly = 0; inp.jump = false; inp.run = false; }
  if (app.phone.open) { inp.mx = inp.mz = inp.lx = inp.ly = 0; inp.jump = false; inp.run = false; input.clearEdges(); }   // the phone has your hands: only its screen answers
  if (app.gamemode && app.gamemode.wheelOn) { inp.lx = inp.ly = 0; inp.mx = inp.mz = 0; inp.jump = false; }   // the open weapon wheel owns the stick and the mouse: nothing aims or walks behind it
  if (inp.lx || inp.ly) { const ks = app.aimv.armed() && app.aimv.view === 'tp' ? AIM_SENS[app.aimv.state] : 1; app.orbit(inp.lx * 200 * ks, inp.ly * 200 * ks); }
  const layer = { inp, now, input, render: () => { onlinePeers?.update(dt); onlineMissionMarker?.update(dt); app.phone.cameraApply(camera); steadyLights.update('world', qual === 'low' ? null : WORLD_LIGHTS); (app.shaderWarm ||= new Warm(app)).start(); { const p = renderPolicyFor('streamed'), composed = app.post.on && p.compose; app.shaderWarm.update(composed ? app.post.target : null, composed || p.legacy ? null : THREE.NeutralToneMapping); } drawWorld(dt); app.phone.afterRender(); }, after: () => tele.tick(now) };
  if (app.engine.present('input', dt, layer)) { app.hud.gameplay.hide(); app.phone.update(dt); app.phone.render(); tele.tick(now); return; }
  if (app.engine.frame('input', dt, layer)) return;
  // movement relative to the camera; the edit camera pans with the same keys
  const fx0 = -Math.sin(c.yaw), fz0 = -Math.cos(c.yaw), rx0 = Math.cos(c.yaw), rz0 = -Math.sin(c.yaw);
  const explore = app.mode === 'explore', startOpen = ui.modalOpen();
  if (!explore && !startOpen) { const k = Math.max(3, c.dist) * 0.6 * dt * (input.keys.has('shift') ? 3 : 1), mvx = fx0 * inp.mz + rx0 * inp.mx, mvz = fz0 * inp.mz + rz0 * inp.mx, L = app.panLim(), up = (input.keys.has(' ') ? 1 : 0) - (input.keys.has('c') ? 1 : 0); c.target.x = clamp(c.target.x + mvx * k, -L, L); c.target.z = clamp(c.target.z + mvz * k, -L, L); if (up) c.target.y = clamp(c.target.y + up * k, -10, 300); }
  // slow-mo eases back to real time (and the XMB overlay freezes the simulation: sdt is 0 while it is open); the simulation then runs on fixed 60 Hz steps and rendering interpolates between the last two
  const nowMs = performance.now(), slowOn = nowMs < app.slow.until; tsc += ((slowOn ? app.slow.s : 1) - tsc) * Math.min(1, dt * (slowOn ? 20 : 6));
  // the weapon wheel stops the world, GTA style: time eases to zero while it is open and back to one when it closes (the wheel itself keeps running in real time)
  { const wOn = !!((app.gamemode && app.gamemode.wheelOn) || (app.geo?.active && (app.geo.play?.panel || app.geo.shell?.paused))); /* an open panel in the streamed world stops the people too */ app.wheelTs = (app.wheelTs ?? 1) + ((wOn ? 0 : 1) - (app.wheelTs ?? 1)) * Math.min(1, dt * (wOn ? 9 : 7)); if (app.wheelTs < 0.004) app.wheelTs = 0; }
  const scale = ui.xmbPause ? 0 : tsc * TUNE.timeScale * (app.lv.rt?.soma?.rate ?? 1) * (app.wheelTs ?? 1);
  const sdt = dt * scale; // presentation delta stays capped, even at 15 Hz
  fixedInput = inp;
  fixedModal = startOpen;
  const droppedBefore = stepper.dropped, { alpha, steps } = advanceGameplay(stepper,elapsed,dt,scale,explore&&app.play?.supported());
  app.play?.record(steps, stepper.dropped - droppedBefore);
  phys.syncTerrain(app.stroking);
  phys.interp(alpha); for (const a of app.combat.actors) if (!a.cityLod || a.cityLod.tier <= 1) a.render(alpha, sdt); if (app.lv.rt) for (const k of app.lv.rt.cars) k.render(alpha, sdt);
  if (explore && !app.lv.rt && app.lv.wanted && phys.ready) app.lv.start();
  // camera: critically damped follow with look-ahead, soft lock-on, terrain-aware boom, speed FOV and trauma shake (camera.js)
  app.aimv.update(dt);
  const drv = app.driving;
  fx.engine(!!drv, drv ? Math.min(1, Math.max(0, (drv.rpm - 900) / 6100)) : 0, drv ? Math.abs(drv.input.thr) : 0);
  if (drv) { c.target.set(drv.pos.x, drv.pos.y + 1.1, drv.pos.z); app.rig.update(dt, { explore, player: drv.pos, vel: drv.vel, speed: drv.speed, lock: null, combat: false, dodge: false }); }
  else { if (explore) c.target.set(player.rpos.x, player.rpos.y + 1.5 * player.scale, player.rpos.z);
  app.rig.update(dt, { explore, viewLock:walkViewActive(app), player: player.pos, vel: player.vel, speed: player.speed, lock: player.lock && player.lock.alive ? player.lock.rpos : null, combat: player.combatT > 0, dodge: player.state === 'dodge' }); }
  app.lv.rt?.soma?.present(camera, dt);
  if (app.shooter.active) app.shooter.cameraUpdate();
  const vp=cameraRoute(app), back=!!app.viewGesture?.back&&!!vp&&!vp.endsWith(':board'), cabinWanted=vp==='blank:car'&&cameraFirst(app), boardWanted=vp==='blank:board'&&cameraFirst(app);
  if(!cabinWanted&&!boardWanted&&app.cabNear!==undefined){cameraNear(camera,app.cabNear);app.cabNear=undefined;player.root.visible=true;}
  if(walkViewActive(app))(app.walkView ||= new WalkView(app)).update(dt);else app.walkView?.leave();
  // Local vehicle uses the same model/seat anchors as boarding. The driver
  // stays in the same physics seat; only the view and avatar visibility change.
  let cab=false;
  if(boardWanted){
    const near=camera.near;
    cab=boardingView(camera,player.character,c.yaw,c.pitch);
    if(cab){app.cabNear??=near;player.root.visible=false;}
  }else if(cabinWanted){
    const near=camera.near;
    cab=cockpitView(camera,drv.mesh,drv.model,c.yaw,c.pitch,back);
    if(cab){app.cabNear??=near;player.root.visible=false;}
  }
  if((cabinWanted||boardWanted)&&!cab&&app.cabNear!==undefined){cameraNear(camera,app.cabNear);app.cabNear=undefined;player.root.visible=true;}
  if(back&&!cab&&!walkViewActive(app)){
    rearBoom(camera,c.target,(target,position)=>{
      const off=new THREE.Vector3().subVectors(position,target);
      if(phys.ready)position.copy(target).addScaledVector(off,clamp(phys.cameraClearance(target,off),0,1));
      position.y=Math.max(position.y,terrain.hAt(position.x,position.z)+.45);
    });
  }
  if (app.intro.active) app.intro.apply(camera, dt);
  if (app.sequence.active || app.sequence.preview) app.sequence.apply(camera, dt); else if (app.fly?.on) app.fly.update(camera, dt);   // a playing sequence owns the camera for its length; Direction decides what is on screen
  app.film.camera(camera, dt, inp);
  app.phone.cameraApply(camera);
  // edit cursor + stroke
  if (!explore) {
    app.updateHit(); const h = app.hit, t = app.tool, paintTool = ['raise', 'lower', 'smooth', 'flatten', 'sand', 'rock', 'grass', 'pour', 'dig'].includes(t);
    ring.visible = !!h && !ui.hidden && !startOpen && !app.editor.active() && t !== 'grab'; if (h) { const a = ring.geometry.attributes.position, R = paintTool || t === 'palm' || t === 'erase' ? app.R : 1.1; for (let i = 0; i <= 96; i++) { const th = i / 96 * 6.2832, x = h.x + Math.cos(th) * R, z = h.z + Math.sin(th) * R; a.setXYZ(i, x, Math.max(terrain.hAt(x, z), water.level) + 0.2, z); } a.needsUpdate = true; }
    if (app.stroking && h && (input.brushDown || app.padDown)) {
      if (t === 'pour') app.sandw.pourNow(h.x, h.z, dt, 0.6 + app.strength * 2); else if (t === 'dig') app.sandw.dig(h.x, h.z, dt, 0.6 + app.strength * 2); else
      if (app.voxelGround && app.voxelGround.active && (t === 'raise' || t === 'lower')) app.voxelGround.strokeTick(t, h, !!input.invert, dt); else { terrain.brush(t, h.x, h.z, app.R, app.strength, dt, !!input.invert); terrain.flush(); }
      if (paintTool && t !== 'rock' && t !== 'grass' && h.y > water.level + 0.1) sand.burst(h.x + (RND() - 0.5) * app.R * 0.7, h.y, h.z + (RND() - 0.5) * app.R * 0.7, Math.round(2 + app.R * 0.4), 1.2, 1.4, 0.4);
    }
  } else ring.visible = false;
  if (app.editor) { app.editor.prune(); app.editor.update(); }
  app._birds?.tick(dt);
  app.shooter.update(dt); app.engine.tick(dt); app.guns.render(dt);
  app.grab.setHover(input.cursorNdc(v3), (explore || app.tool === 'grab') && !input.pointers.size && !startOpen && !app.shooter.active && !app.driving && !app.guns.cur); app.grab.render(now);
  app.hud.update(dt); app.gamemode.tick(); fx.update(dt, renderer); app.life.frame(dt); app.lab.update(alpha);
  entities.tick(dt); app.streaming.tick(dt); app.weather.update(dt, camera); water.rain = app.weather.rain; if (!app.geo?.active) for (const p of new Set([player, ...(app.combat?.actors || [])])) if (p?.alive && p.depth > .08 && p.pos) water.wake.body(p, p.pos.x, p.pos.z, p.yaw || 0, .3 * (p.scale || 1), .34 * (p.scale || 1), Math.min(.14, p.depth * .18), .2); app.lightpool.update(dt, camera); app.drivefx.update(dt, camera); app.nightlook.update(dt); app.save.update(dt); app.phone.update(dt); app.sandw.update(dt); terrain.flush(); water.update(dt, camera, env.p, env); env.update(dt, camera, explore ? player.pos : c.target);
  if (sand.mesh.visible) sand.update(dt, camera, explore ? player.pos : c.target, env, water.level);
  if (app.geo?.switching && app.geo.driving) { app.phone.render(); tele.tick(now); return; }   // the ground is being swapped under a moving car: keep the last picture up instead of an empty world
  app.film.frame(dt, camera);
  if(app.level&&!app.geo?.active)applyInteriorSpotBudget(app,camera,renderPolicyFor('blank'));
  steadyLights.update(app.lv.rt || 'blank');   // another level may have another number of lamps
  if (!app.shooter.render()) {const p=renderPolicyFor('blank');applyShadowBudget(p);const speedCue=speedOptics.sample({car:app.driving,route:app.lv.rt,policy:p,dt,blocked:!!app.perfLevel||app.mode!=='explore'||!!(app.phone.open||ui.modalOpen()||ui.xmbPause||app.film.spec)});drawBlank(p,speedCue); app.phone.afterRender(); app.capture.afterRender(); } app.phone.render(); if (rust.view) rust.drawView(camera, terrain, grass, water.level, shared.uTime.value); tele.tick(now);
}
requestAnimationFrame(frame);
{ const bq = new URLSearchParams(location.search).get('bench'); if (bq) import('./bench.js').then(m => { app.bench = new m.Bench(app, rust, { seconds: +bq > 1 ? +bq : 20 }); }); }
{ const rs = (new URLSearchParams(location.search).get('rs') || '').split(','); if (rs.includes('render')) initGpu().then(() => import('./rsrender.js')).then(m => m.RsRender.start(app, rust)).then(r => { app.rs = r; }).catch(e => { app.rsError = String(e?.message || e); console.warn('rs=render unavailable, staying on three.js:', app.rsError); }); }
if (!window.__N0_PLAYER__) initGpu();   // WebGPU module loads in the background; erosion falls back to the CPU kernel until it is ready
window.n0 = { rust, mods: { THREE, GLTFExporter, GLTFLoader }, app, core, geo: app.geo, telemetry: () => tele.read(), run: l => core.run(l), exec: c => core.exec(c), get fps() { return app.fps; }, get pr() { return app.pr; } };
if(!onlineSession){
  mountWorkspace(window.n0);
  mountDirect(window.n0);
  app.files = createFiles(app); mountXmb(window.n0); app.files.boot();
}   // the XMB shell replaces the old start sheet; files.js is the file system (open, save, drop, recover)
window.Core = { exec: c => core.exec(c), describe: () => core.exec({ cmd: 'describe' }), state: () => core.exec({ cmd: 'state' }) };
startup?.ready();
