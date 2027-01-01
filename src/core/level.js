import {checkMovement,authoredMovement} from './movement-profile.js';
import {validateRoadRecord,createRoadProvider} from './stream/road-provider.js';
import { rigVehicle } from './vrig.js';
import { QuayJob } from './quayjob.js';
import { setBoard } from './soma/board.js';
import { Response } from './soma/response.js';
import { ProvingGround } from './soma/ground.js';
import { MovingPlatform } from './platform.js';
import { skipSubtree } from './subtreeskip.js';
import { Civilian, styleCivilian } from './citylife.js';
// Level creator runtime for Core: the empty "Blank" arena, the Play runtime that turns entity records into live physics, fighters, pickups and cars (and takes
// it all away again on Stop, leaving the records untouched), and .n0level.json import/export. Entities stay the single source of truth.
import * as THREE from 'three';
import { patchStandard } from './glsl.js';
import { levelSurface } from './levelsurface.js';
import { Car } from './vehicle.js';
import { Guns, GUNS } from './guns.js';
import { gridTexture, kindOf, LEVEL_PREFABS } from './levelkit.js';
import { clamp } from './util.js';
import { InteractWorld } from './interact.js';
import { RaceWorld } from './race.js';
import { Traffic } from './traffic.js';
import { CityCull } from './citycull.js';
import { RuleWorld } from './rules.js';
import { ComponentWorld } from './components.js';
import { createFpsBridge } from './fpsplay.js';
import { Social, Barks, LINES } from './npc.js';
import { Breakables } from './breakables.js';
import { GadgetWorld } from './gadgets.js';
import { stream } from './rng.js';
const RND = stream('core/level');

const D2R = Math.PI / 180;

// ---------- the empty space: a 248 m grid floor, a dark void under it, no island, water, palms or grass ----------
// Distant ground takes the sky's own horizon colour, so a flat level ends in haze and never in a hard line.
const HAZE = `{ float hz = smoothstep(55., 420., vFogDepth); vec3 hd = normalize(-vViewPosition * mat3(viewMatrix));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(toneMapping(n0SkyFog(hd)), 1.0)).rgb, hz); }`;
function hazed(mat, app, key) {
  patchStandard(mat, app.shared, {}, key); const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { base(sh, r); const i = sh.fragmentShader.lastIndexOf('}'); sh.fragmentShader = sh.fragmentShader.slice(0, i) + HAZE + '\n}'; };
  return mat;
}
export function levelArena(app,{preserveTerrain=false}={}) {
  const t = app.terrain, env = app.env, tide0 = env.p.tide; if(!preserveTerrain){t.h.fill(0);t.paint.fill(0);t.clearSurf();t.dirtyH=t.dirtyP=true;t.rev++;t.flush();}
  const tex = gridTexture().clone(); tex.needsUpdate = true; tex.repeat.set(1000, 1000);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000).rotateX(-Math.PI / 2), hazed(new THREE.MeshStandardMaterial({ color: 0x8b9199, map: tex, roughness: 0.95, metalness: 0 }), app, 'level-floor')); floor.position.y = 0.004; floor.receiveShadow = true; floor.name = 'level-floor';
  const void_ = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), hazed(new THREE.MeshStandardMaterial({ color: 0x767c85, roughness: 1, metalness: 0 }), app, 'level-void')); void_.position.y = -0.4; void_.name = 'level-void';
  app.scene.add(floor, void_);
  const vis = [app.water.mesh, app.grass.mesh, app.palms.mesh, t.mesh, app.sand.mesh], was = vis.map(m => m.visible); vis.forEach(m => { m.visible = false; });
  const disposeSurface = levelSurface(app, floor, hazed);
  env.p.tide = -60; app.level = true;   // no water anywhere: the sea level sits far below the floor
  return () => { disposeSurface(); app.scene.remove(floor, void_); floor.geometry.dispose(); floor.material.dispose(); tex.dispose(); void_.geometry.dispose(); void_.material.dispose(); vis.forEach((m, i) => { m.visible = was[i]; }); env.p.tide = tide0; app.level = false; };
}

// ---------- play runtime ----------
export class Runtime {
  constructor(app) {
    this.a = app; this.props = []; this.platforms = []; this.actors = []; this.cars = []; this.pick = []; this.hidden = []; this.t = 0; this.brk = null;
    const E = app.entities; let spawn = null;
    for (const r of E.recs.values()) {
      if (r.parent || !LEVEL_PREFABS.has(r.prefab)) continue; const o = E.rt.get(r.id).object, k = kindOf(r.prefab), [x, y, z] = r.transform.position, yaw = r.transform.rotation[1];
      if (r.prefab.startsWith('prop.')) { o.visible = false; this.hidden.push(o); const rad = k === 'boulder' ? +r.parameters.r || 1.1 : k === 'crate' ? 0.5 : 0.45, b = app.boulders.add(x, y + rad * (k === 'boulder' ? 1 : 1.05) + 0.02, z, rad, undefined, k);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r.transform.rotation[0], yaw, r.transform.rotation[2], 'YXZ')); if (b.body) b.body.setRotation(q, true); b.cq.copy(q); b.pq.copy(q); b.q.copy(q); b.fromEntity = r.id; const prt = E.rt.get(r.id); if (prt) { prt.liveObject = b.mesh; prt.liveBody = b; } this.props.push(b); }   // the interaction runtime moves the live body, not the hidden authored object
      else if (r.prefab.startsWith('actor.')) { o.visible = false; this.hidden.push(o); const e = app.combat.add(k, x, z, yaw, { y }); e.pos.y = y; e.prev.copy(e.pos); app.phys.teleport(e); e.fromEntity = r.id; this.actors.push(e); if (r.parameters.assetId && app.assets.has(r.parameters.assetId)) app.models.applyToActor(e, r.parameters.assetId).catch(err => console.warn('character model', err.message)); }
      else if (r.prefab === 'vehicle.car') { o.visible = false; this.hidden.push(o); this.cars.push((() => { let custom;
        const id = r.parameters.assetId;
        if (id && app.assets.cache.has(id)) {
          try { custom = rigVehicle(app.assets.instantiate(id)); }
          catch (err) { app.ui.toast('Using stock car. '+err.message); }
        } else if (id) app.ui.toast('Vehicle GLB unavailable. Using stock car.');
        const car = new Car(app, x, y, z, yaw, { ...custom, color: r.parameters.color, profile: custom ? undefined : r.parameters.model, id: r.id, canSleep: true, detailDistance: app.terrain.preset === 'city' ? 30 : 0, fuel: app.economy && app.economy.fuelLevels.get(r.id) }); car.fromEntity = r.id; const rt = app.entities.rt.get(r.id); if (rt) rt.liveObject = car.mesh; return car; })()); }
      else if (r.prefab.startsWith('pickup.')) this.pick.push({ r, o, k: r.prefab === 'pickup.weapon' ? r.parameters.def : k, on: true, back: 0 });
      else if (r.prefab === 'build.platform' && app.phys.ready && r.components.collider?.type !== 'none') {
        const { size, travel, period } = r.parameters;
        const platform = new MovingPlatform(app.phys, o, size, travel, period);
        this.platforms.push(platform);
        if (r.tags.includes('soma-deck')) this.deck = platform;
      }
      else if (r.prefab === 'build.breakable') { o.visible = false; this.hidden.push(o); (this.brk ||= new Breakables(app)).add(r); }
      else if (['logic.talk', 'logic.mission', 'logic.cutscene', 'logic.point'].includes(r.prefab)) { o.visible = false; this.hidden.push(o); }
      else if (r.prefab === 'spawn.player') { spawn = r; o.visible = false; this.hidden.push(o); }
    }
    app.refreshColliders && app.refreshColliders();   // Play must see every entity's solids even if they were created before physics finished loading
    this.interact = new InteractWorld(app, this.actors);   // affordances of every interactive entity; runtime state only, records untouched
    this.barks = new Barks(app); for (const e of this.actors) {
      if (e.dummy) continue;
      const rec = E.recs.get(e.fromEntity);
      if (rec.tags.includes('hostile')) { e.noRespawn = true; continue; }   // an enemy: comes at you on sight and stays down
      const role = rec.tags.find(tag => tag === 'civilian' || tag === 'police' || tag === 'homeless');
      const patrol = Array.isArray(rec.state.patrol) ? rec.state.patrol.filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) : [];
      if (rec.state.nav && app.nav) { const n = rec.state.nav; if (Number.isFinite(rec.state.look)) styleCivilian(e, rec.state.look, rec.state.kind); e.social = app.nav.walker(e, { ...n, seed: n.seed ?? this.actors.indexOf(e) + 1 }); continue; }   // navmesh walker (navwalk.js)
      if (role === 'civilian' && Number.isFinite(rec.state.look)) styleCivilian(e, rec.state.look, rec.state.kind);
      if (role && patrol.length) e.cityLod = { actor: e, phase: this.actors.indexOf(e) };
      e.social = role && patrol.length ? new Civilian(app, e, patrol, { role, kind: rec.state.kind, place: rec.state.place }) : new Social(app, e, this.interact, this.barks);
    }   // fighters get needs, manners and moods (npc.js)
    this.rules = new RuleWorld(app, this.interact, this); this.race = new RaceWorld(app); this.comp = new ComponentWorld(app); this.gadgets = new GadgetWorld(app, this); this.interact.story = this.rules.story; app.life?.begin();
    this.fps = null; { const plan = app.lv && app.lv.plan; if (plan && plan.mode === 'fps') { app.shooter.loadout = (plan.loadout || []).slice(); app.shooter.enter({ loadout: app.shooter.loadout }).catch(e => console.warn('fps', e)); this.fps = createFpsBridge(app, this, plan); } }   // zones + missions: an event-condition-action interpreter over the same events; runtime state only
    const P = app.player; this.before = { spawn: app.spawn.slice() };
    if (spawn) { const [sx, sy, sz] = spawn.transform.position, sw = spawn.transform.rotation[1]; app.spawn = [sx, sz, sw, sy]; }
    else if (app.level) app.spawn = app.levelSpawn || [0, 0, Math.PI, 0];
    if (spawn || app.level) { P.respawn(app.spawn[0], app.spawn[1], app.spawn[2], app.spawn[3] ?? undefined); app.cam.target.set(P.pos.x, P.pos.y + 1.5 * P.scale, P.pos.z); app.rig.setView(app.spawn[2] + Math.PI, 0.22, authoredMovement(P)?.distance??5.2); app.rig.snap(); }
    P.lock = null; app.guns.reset();
    if (spawn?.tags.includes('soma-03') && app.phys.ready) this.soma = new ProvingGround(this);
    else if (app.level && app.phys.ready && !this.fps) {
      this.responders = [P, ...this.actors];
      for (const actor of this.responders) actor.soma = new Response(actor, actor === P && app.lv.profile ? app.lv.profile : actor.scale > 1.1 ? 'heavy' : 'regular');
    }
    if (spawn?.tags.includes('quay-job')) this.job = QuayJob.create(this);
    // a blank level is a proving ground: every weapon Horde has (pistol, rifle, shotgun, magnum, SMG) plus the repeater, in your hands from the start. Keys 1-6 draw them, X holsters.
    if (app.lv.plan && app.lv.plan.skate && P.soma) setBoard(P, true);
    const arms = app.lv.plan && app.lv.plan.weapons || 'all';   // a game may start you empty-handed: session.set {weapons:'none'}
    if (arms === 'all' && !this.soma && app.terrain.preset === 'blank' && !(app.lv.plan && app.lv.plan.mode === 'fps')) { for (const id of ['pistol', 'rifle', 'shotgun', 'revolver', 'smg', 'repeater']) app.guns.give(id); app.guns.cur && app.guns.equip(null); if (!window.__N0_PLAYER__) app.ui.toast('All weapons: keys 1 to 6 to draw, X to holster', 4500); }
  }
  // a fighter made during Play (a spawner): the same body, balance and shooter target as a placed one
  addFoe(kind, x, y, z, yaw) {
    const A = this.a, e = A.combat.add(kind, x, z, yaw, { y }); e.pos.y = y; e.prev.copy(e.pos); A.phys.teleport(e); e.noRespawn = true; if (e.brain) e.brain.aggro = true; this.actors.push(e);
    if (this.responders) { this.responders.push(e); e.soma = new Response(e, e.scale > 1.1 ? 'heavy' : 'regular'); } this.fps && this.fps.add(e); return e;
  }
  step(dt) {
    this.job?.step(dt);
    this.t += dt; const A = this.a, P = A.player, g = P && P.alive && !A.driving; this.interact.tick(dt); this.fps && this.fps.tick(); this.rules.tick(dt); this.comp.tick(dt); this.gadgets.tick(dt); this.race.tick(dt); this.barks.update(dt); this.traffic && this.traffic.tick(dt); this.cull && this.cull.tick();
    // day and night: while a level plays the clock runs (a full day in 8 real minutes); the authored time of day is put back on stop
    if (A.env && !A.noCycle && A.env.p.clock >= .5 && A.session.owner() === 'play') { if (this.time0 === undefined) this.time0 = A.env.p.time; this.dayAcc = (this.dayAcc || 0) + dt; if (this.dayAcc >= 0.5) { A.env.set({ time: (A.env.p.time + this.dayAcc * 0.05) % 24 }); this.dayAcc = 0; } }
    for (const k of this.pick) {
      const s = k.o.userData.spin; if (s) { s.rotation.y += dt * 1.6; s.position.y = 0.7 + Math.sin(this.t * 2.2) * 0.08; }
      if (!k.on) { if (k.back && this.t > k.back) { k.on = true; k.o.visible = true; } continue; }
      if (!g) continue; const dx = P.pos.x - k.o.position.x, dz = P.pos.z - k.o.position.z; if (Math.hypot(dx, dz) > 1.1 || Math.abs(P.pos.y + 0.8 - (k.o.position.y + 0.7)) > 1.6) continue;
      if (this.fps) { if (!this.fps.give(k.k)) continue; k.back = k.k === 'health' || k.k === 'ammo' ? this.t + 18 : 0; }
      else if (k.k === 'health') { if (P.hp >= P.maxHp) continue; P.hp = Math.min(P.maxHp, P.hp + 40); A.ui.toast('+40 health'); k.back = this.t + 18; }
      else if (k.k === 'ammo') { if (!Object.keys(A.guns.inv).length) continue; A.guns.addAmmo(1.5); A.ui.toast('Ammo'); k.back = this.t + 18; }
      else { const fresh = A.guns.give(k.k); A.ui.toast(fresh ? GUNS[k.k].name + ' picked up' : GUNS[k.k].name + ' ammo'); k.back = 0; }
      A.fx.play('pickup', 1); k.on = false; k.o.visible = false; A.fx.ring(k.o.position.x, k.o.position.y + 0.7, k.o.position.z, 1.1, 0xffe9b0);
    }
    this.brk && this.brk.step(dt);
    for (const b of this.props) if (b.body && b.p.y < -40) { b.body.setTranslation({ x: 0, y: 5, z: 0 }, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
  }
  dispose() {
    this.a.player.character.setInspection(false);
    if (this.a.player.board) setBoard(this.a.player,false);
    this.job?.dispose();
    this.soma?.dispose();
    if (this.responders) for (const actor of this.responders) delete actor.soma;
    const A = this.a; A.player.clearFall(); this.brk && this.brk.dispose(); this.fps && this.fps.dispose(); this.barks.dispose(); this.gadgets.dispose(); A.life?.end(); this.rules.dispose(); this.comp.dispose(); this.race.dispose(); this.interact.dispose(); if (this.time0 !== undefined && A.env) A.env.set({ time: this.time0 }); this.traffic && this.traffic.dispose(); this.traffic = null; this.cull && this.cull.dispose(); this.cull = null; A.grab.release(); A.seats.dispose(); A.driving = null; for (const p of this.platforms) p.dispose(); for (const c of this.cars) c.dispose(); for (const b of this.props) A.boulders.remove(b);
    for (const e of this.actors) { e.social && e.social.dispose && e.social.dispose(); A.combat.remove(e); } for (const o of this.hidden) { o.visible = true; skipSubtree(o, false); }
    for (const k of this.pick) { k.o.visible = true; if (k.o.userData.spin) { k.o.userData.spin.rotation.y = 0; k.o.userData.spin.position.y = 0.7; } } A.guns.reset(); A.spawn = this.before.spawn;
  }
}

export function createLevel(app) {
  const guns = app.guns = new Guns(app), L = { rt: null, guns, plan: null, movement:null };
  app.driving = null;
  L.checkPlay=()=>{try{validateRoadRecord(app.entities.recs.values(),app);return {ok:true};}catch(e){return {ok:false,msg:e.message};}};
  L.play = () => {const check=L.checkPlay();if(!check.ok){app.ui.toast(check.msg);return check;}if (app.mode !== 'explore') app.setMode('explore');return {ok:true,msg:'Playing'}; };
  L.stop = () => { if (app.mode !== 'edit') app.setMode('edit'); };
  L.wanted = false;
  L.start = () => { if (L.rt) return; if (!app.phys.ready && !app.phys.failed) { L.wanted = true; return; } L.wanted = false;
    // A restored project may only have GLB bytes registered. Decode before
    // building the physics chassis, once per play session.
    if (!L.carLoads) {
      const ids = [...app.entities.recs.values()].filter(r => r.prefab==='vehicle.car')
        .map(r => r.parameters.assetId).filter(id => id && app.assets.has(id) && !app.assets.cache.has(id));
      if (ids.length) {
        const load = async () => {
          const pending = L.carLoads = Promise.allSettled(ids.map(id => app.assets.ensure(id)));
          await pending;
          if (pending===L.carLoads && app.mode==='explore') L.start();
        };
        (window.coreLoading || (fn=>fn()))(load);
        return;
      }
    }
    // Don't let suspension rays hit the previous scene during the terrain debounce.
    if (app.phys.ready && app.phys.hfRev !== app.terrain.rev) app.phys.buildHeightfield();
    let road=null;try{road=validateRoadRecord(app.entities.recs.values(),app);}catch(e){app.ui.toast(e.message);}
    L.rt = new Runtime(app);if(road&&app.streaming&&app.phys.ready){const preview=app.entities.rt.get(road.id)?.object;if(preview){preview.visible=false;L.rt.hidden.push(preview);}app.streaming.attach(createRoadProvider(app,road));app.streaming.tick(.016);}
    if (app.streaming && !app.streaming.world) app.streaming.attachGeneric(app.terrain.preset || 'world'); for (const o of L.rt.hidden) skipSubtree(o, true); app.refreshColliders?.(); /* the editor's placeholder objects (cars, people, props) are hidden once their live twins exist: keep them out of three's per-frame matrix pass (thousands of nodes) */ if (app.terrain.preset === 'city' && app.cityPlan) { L.rt.cull = new CityCull(app); for (const b of app.boulders.items) if (b.body && !b.held) b.body.sleep(); }   // street props are placed on the ground: start them asleep, otherwise a few hundred awake bodies cost ~10 s of frame time while they "settle" (any contact wakes them)
    if (app.terrain.preset === 'city' && app.cityPlan && !app.noTraffic) { const pl = app.cityPlan; L.rt.traffic = new Traffic(app, pl, Math.min(16, 4 + 2 * pl.n)); app.events.on && app.events.on('vehicle.impact', e => { const t = L.rt && L.rt.traffic, c = e && L.rt ? L.rt.cars.find(k => k.id === e.car) : null; if (t && c) t.alarm(c.cp.x, c.cp.z); }); } };
  L.end = () => { L.carLoads = null; L.wanted = false; if (L.rt) { L.rt.dispose(); L.rt = null; } if (app.streaming && app.streaming.world && app.streaming.world.id !== 'testworld') app.streaming.detach(); };
  L.nearCar = () => { const P = app.player; if (!L.rt || !P || !P.alive) return null; for (const c of L.rt.cars) if (Math.hypot(c.cp.x - P.pos.x, c.cp.z - P.pos.z) < 3.4 && Math.abs(c.cp.y - P.pos.y) < 3) return c; return null; };
  L.enterCar = car => app.seats.enter(app.player, car);
  L.exitCar = () => app.seats.exit(app.player);
  L.interact = () => { if (app.driving) { const r = L.exitCar(); if (r && !r.ok) app.ui.toast(r.msg); return true; } if (app.seats.busy()) return true; const P0 = app.player; if (L.rt && P0 && P0.alive) { const r = L.rt.interact.use(P0); if (r.ok) return true; if (r.code === 'interact.busy') { app.ui.toast(r.msg); return true; } } const c = L.nearCar(); if (c) { L.enterCar(c); return true; } return false; };
  // the player speaks to the nearest NPC in front of them: 'greet' | 'insult'. Same path for keys G / V and the npc.* commands.
  L.speak = kind => {
    const P = app.player, rt = L.rt; if (!rt || !P || !P.alive) return { ok: false, code: 'npc.idle', msg: 'Start Play first (level.play).' };
    const [fx, fz] = [Math.sin(P.yaw), Math.cos(P.yaw)]; let best = null, bs = 1e9;
    for (const a of rt.actors) { if (!a.social || !a.alive) continue; const dx = a.pos.x - P.pos.x, dz = a.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d > 6 || Math.abs(a.pos.y - P.pos.y) > 2) continue; const f = d < 0.01 ? 1 : (dx * fx + dz * fz) / d; if (f < 0.2 && d > 1.8) continue; if (d - f < bs) { bs = d - f; best = a; } }
    const L2 = LINES.you[kind]; rt.barks.say(P, L2[Math.floor(RND() * L2.length)], 2);
    if (!best) return { ok: false, code: 'npc.none', msg: 'Nobody close enough to hear you. Face someone within a few steps.' };
    const line = best.social.addressed(kind); return { ok: true, msg: line, npc: best.id, mood: best.social.mood };
  };
  L.saveFile = () => { const b = new Blob([JSON.stringify(L.exportDoc(), null, 1)], { type: 'application/json' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = (app.name || 'level').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.n0level.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  L.openFile = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,.n0level.json,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; try {
      const doc = JSON.parse(await f.text());
      if (L.confirmOpen && !(await L.confirmOpen())) return;
      const r = app.core.exec({ cmd: 'level.load', doc }); app.ui.toast(r.msg); } catch (e) { app.ui.toast('That file is not valid JSON.'); } }; i.click(); };
  // ---- .n0level.json ----
  L.exportDoc = () => { app.dyn.sync(); const d = { format: 'n0ise.level', v: 2, levelSurface: app.levelSurface, name: app.name, env: { ...app.env.p }, session: structuredClone(L.plan), ...(L.movement?{movement:structuredClone(L.movement)}:{}), soma: L.profile,
      hud: structuredClone(app.hud.gameplay.config), ents: app.entities.serialize() }; if (app.voxelGround && app.voxelGround.active) d.ground = app.voxelGround.save(); return d; };
  L.importDoc = doc => {
    if (!doc || doc.format !== 'n0ise.level' || !Array.isArray(doc.ents)) return { ok: false, msg: 'This is not a .n0level.json file (expected {"format":"n0ise.level","ents":[…]}).' };
    try{checkMovement(doc.movement);}catch(e){return {ok:false,msg:e.message};}
    const specs = [], probs = [];
    for (const r of doc.ents) { try { specs.push(doc.v === 1 ? fromV1(r, app) : fromRec(r)); } catch (e) { probs.push((r && r.id || '?') + ': ' + e.message); } }
    return { ok: true, specs, probs, ground: typeof doc.ground === 'string' ? doc.ground : null };
  };
  return L;
}

// a v2 file holds Core entity records as they are
const fromRec = r => { if (!r || !r.prefab) throw new Error('no prefab'); return { id: r.id, prefab: r.prefab, parent: r.parent || null, transform: r.transform, parameters: r.parameters, components: r.components, tags: r.tags, state: r.state, link: r.link }; };
// a v1 file (the first prototype): centre-origin pieces with degrees and full-size scale
function fromV1(r, app) {
  const p = (r.p || [0, 0, 0]).map(Number), d = (r.r || [0, 0, 0]).map(n => Number(n) * D2R), s = (r.s || [1, 1, 1]).map(n => Math.max(0.05, Number(n) || 1)), pr = r.prefab, base = { id: r.id && String(r.id), transform: { position: p, rotation: d, scale: [1, 1, 1] }, tags: ['imported'] };
  if (['build.block', 'build.pillar', 'build.ramp', 'build.cylinder', 'build.sphere'].includes(pr)) { base.transform.position = [p[0], p[1] - s[1] / 2, p[2]]; return { ...base, prefab: pr, parameters: { size: s, ...(r.params && r.params.color ? { color: r.params.color } : {}) } }; }
  if (pr === 'build.wall') { base.transform.position = [p[0], p[1] - s[1] / 2, p[2]]; return { ...base, prefab: 'build.wall', parameters: { length: s[0], height: s[1], thickness: s[2] } }; }
  if (pr === 'build.floor') { base.transform.position = [p[0], p[1] - s[1] / 2, p[2]]; return { ...base, prefab: 'build.floor', parameters: { width: s[0], depth: s[2] } }; }
  if (pr === 'build.stairs') { base.transform.position = [p[0], p[1] - s[1] / 2, p[2]]; return { ...base, prefab: 'build.stairs', parameters: { width: s[0], length: s[2], height: s[1], steps: clamp(Math.ceil(s[1] / 0.28), 3, 24) } }; }
  if (LEVEL_PREFABS.has(pr)) { const lift = { 'prop.crate': 0.5, 'prop.barrel': 0.5, 'prop.boulder': +(r.params && r.params.r) || 1.1, 'vehicle.car': 0.05, 'light.point': 2.5 }[pr] ?? (pr.startsWith('pickup.') ? 0.7 : 0);
    const params = { ...(r.params || {}) }; if (pr === 'light.point' && params.i !== undefined) { params.intensity = params.i; delete params.i; } return { ...base, prefab: pr, transform: { ...base.transform, position: [p[0], p[1] - lift, p[2]] }, parameters: params }; }
  throw new Error('unknown prefab ' + pr);
}

// the sample mission is data: pick up the parcel (which unlocks the door), open the door, put the parcel down in the marked zone
export const DELIVERY = [
  { id: 'brief', when: { event: 'mission.started' }, once: true, then: [{ objective: 'pick', text: 'Pick up the parcel' }, { objective: 'open', text: 'Open the door' }, { objective: 'drop', text: 'Put the parcel in the marked zone' }, { lock: 'tag:door', msg: 'Locked. Pick up the parcel first.' }] },
  { id: 'picked', when: { event: 'interaction.picked', entity: 'tag:parcel' }, once: true, then: [{ done: 'pick' }, { unlock: 'tag:door' }] },
  { id: 'opened', when: { event: 'interaction.opened', entity: 'tag:door' }, once: true, then: [{ done: 'open' }] },
  { id: 'early', when: { event: 'interaction.placed', entity: 'tag:parcel' }, if: [{ inZone: 'dropoff', entity: 'tag:parcel' }, { objective: 'open', done: false }], then: [{ say: 'Open the door first' }] },
  { id: 'delivered', when: { event: 'interaction.placed', entity: 'tag:parcel' }, if: [{ inZone: 'dropoff', entity: 'tag:parcel' }, { objective: 'open', done: true }], then: [{ done: 'drop' }, { complete: 'Delivered' }] },
];

// a small sample level, built through entity.create so it is undoable as one step
export function sampleLevel(app) {
  const core = app.core, n0 = []; const mk = (prefab, x, y, z, ry = 0, parameters = {}, tag) => { const r = core.exec({ cmd: 'entity.create', prefab, position: [x, y, z], rotation: [0, ry * D2R, 0], parameters, tags: tag ? ['sample', tag] : ['sample'] }); if (r.ok) n0.push(r); else console.warn('sample', prefab, r.msg); return r; };
  mk('spawn.player', 0, 0, 12, 180);
  mk('build.floor', 0, 0.01, -2, 0, { width: 12, depth: 10 });
  mk('build.stairs', -9, 0, -6, 90, { width: 3, length: 5, height: 2, steps: 8 }); mk('build.block', -13.5, 0, -6, 0, { size: [4, 2, 6], color: '#8e98a6' });
  mk('build.ramp', 9, 0, -4, 0, { size: [4, 2, 6] }); mk('build.block', 9, 0, -9.5, 0, { size: [4, 2, 5] });
  mk('build.wall', 0, 0, -7, 0, { length: 8, height: 3, thickness: 0.3 }); mk('build.pillar', 6, 0, 3, 0, { size: [0.8, 4, 0.8] }); mk('build.cylinder', -6, 0, 4, 0, { size: [2, 1, 2] });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) mk('prop.crate', 3 + i * 1.05, 0 + j * 1.0, -2, 0);
  mk('prop.barrel', 5.5, 0, 0); mk('prop.barrel', 6.6, 0, 0.4); mk('prop.boulder', -3, 0, 2, 0, { r: 1.1 });
  mk('pickup.pistol', -2, 0, 8); mk('pickup.rifle', 2, 0, 8); mk('pickup.shotgun', -4, 0, 8); mk('pickup.health', 0, 0, 6); mk('pickup.ammo', 4, 0, 6);
  mk('actor.dummy', -4, 0, -1); mk('actor.brawler', 4, 0, -12, 180); mk('actor.heavy', -9, 2, -6, 90);
  mk('interact.door', -9, 0, 11, 0, {}, 'door'); mk('interact.chair', -11, 0, 7, 0); mk('build.block', -6, 0, 11, 0, { size: [1.4, 0.8, 0.8], color: '#a89c8c' }); mk('interact.drink', -6, 0.8, 11); mk('interact.parcel', -6, 0, 8, 0, {}, 'parcel');
  mk('logic.zone', -9, 0, 14, 0, { zone: 'dropoff', size: [3, 2, 3] }); mk('logic.mission', -9, 0, 9, 0, { title: 'Delivery', limit: 180, rules: JSON.stringify(DELIVERY) });
  mk('vehicle.car', 13, 0, 8, 90); mk('light.point', 0, 0, -2, 0, { color: '#ffd9a0', intensity: 24 });
  if (n0.length > 1) core.group(n0.length, 'Sample level'); return n0.length;
}
