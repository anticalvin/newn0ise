// StoryWorld: runs the wider story actions of a mission (storydata.js) in Play. RuleWorld (rules.js) stays the one interpreter; this file only knows
// how to do things to the world: show, hide and move objects, walk people about, play a sound, spawn, hurt, change the sky, and hold conversations.
// Nothing here writes an authored record. Everything it touched is put back on Stop.
import * as THREE from 'three';
import { blendLook, lookOf } from './looks.js';
import { MORE_ACT, MORE_COND, WEATHER, ease } from './storydata.js';
import { Talk } from './talk.js';
import { playCutscene, isOneShot } from './cutscene.js';

const D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), E3 = new THREE.Euler();
const r3 = v => +v.toFixed(4);

export class StoryWorld {
  constructor(app, rules, runtime) {
    this.a = app; this.rules = rules; this.run = runtime; this.live = new Map(); this.tweens = []; this.walks = new Map(); this.made = []; this.queue = []; this.ready = false; this.env0 = null; this.rain0 = null; this.sky = null; this.fadeEl = null; this.titleEl = null; this.timers = new Set(); this.off = false;
    this.pre = h => this.advance(h); this.hooked = false;
    this.talk = new Talk(app, { end: id => this.release('talk', id) });
  }
  get E() { return this.a.entities; }
  rt() { return this.run || (this.a.lv && this.a.lv.rt); }

  // ---------- references ----------
  ids(ref, ev) {
    if (ref === 'it') return ev && ev.entity && this.E.recs.has(ev.entity) ? [ev.entity] : [];
    if (ref === 'who') { const a = ev && ev.actor; if (!a) return []; if (a === 'player' || a === this.a.player?.id) return ['player']; const act = this.actors().find(x => x.id === a); return act && act.fromEntity ? [act.fromEntity] : []; }
    if (ref === 'player') return ['player'];
    return this.rules.entitiesOf(ref);
  }
  actors() { return (this.rt() && this.rt().actors) || []; }
  actorOf(id) { return id === 'player' ? this.a.player : this.actors().find(x => x.fromEntity === id) || null; }
  carOf(id) { const rt = this.rt(); return rt && rt.cars ? rt.cars.find(c => c.fromEntity === id) : null; }
  // where something is right now (the live body, person or car when there is one)
  where(id, out = new THREE.Vector3()) {
    const a = this.actorOf(id); if (a) return out.set(a.pos.x, a.pos.y, a.pos.z); const c = this.carOf(id); if (c) return out.set(c.cp.x, c.cp.y, c.cp.z);
    const rt = this.E.rt.get(id); if (!rt) return null; const o = rt.liveObject || rt.object; o.updateWorldMatrix(true, false); return o.getWorldPosition(out);
  }
  centre(id) { const p = this.where(id); if (!p) return null; const rec = this.E.recs.get(id); if (id === 'player' || this.actorOf(id)) p.y += 1; else if (rec && rec.prefab === 'logic.zone') p.y += Math.min(1, rec.parameters.size[1] / 2); else p.y += .6; return p; }

  // ---------- an object this world has touched ----------
  // static pieces: the scene object is moved and, while it moves, a kinematic body made from its own colliders pushes and carries what touches it
  hold(id) {
    let h = this.live.get(id); if (h) return h; const rt = this.E.rt.get(id); if (!rt) return null;
    const body = rt.liveBody || this.a.dyn?.live.get(id)?.b || null, o = body ? (rt.liveObject || body.mesh || this.a.dyn.live.get(id).pivot) : rt.object;
    h = { id, rt, o, loose: body, base: { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }, body: null, hidden: false, tween: null }; this.live.set(id, h); return h;
  }
  family(id) { const out = [id]; for (let i = 0; i < out.length; i++) this.E.recs.forEach(r => { if (r.parent === out[i]) out.push(r.id); }); return out; }
  solid(h, on) { for (const id of this.family(h.id)) { const rt = this.E.rt.get(id); if (rt) rt.storyOff = !on; } this.dirty = true; }
  embody(h) {
    const ph = this.a.phys; if (h.body || h.hidden || h.loose || !ph || !ph.ready) return; const R = ph.R, cols = [];
    for (const id of this.family(h.id)) { const rt = this.E.rt.get(id), rec = this.E.recs.get(id); if (rt && rec.visible !== false) cols.push(...rt.colliders()); } if (!cols.length) return;
    h.o.updateWorldMatrix(true, false); h.o.matrixWorld.decompose(P, Q, S); const inv = Q.clone().invert(), at = P.clone(), sc = S.clone();
    h.body = ph.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z).setRotation({ x: Q.x, y: Q.y, z: Q.z, w: Q.w })); h.sc = sc;
    for (const d of cols) {
      const desc = d.type === 'cyl' ? R.ColliderDesc.cylinder(d.h[1], d.h[0]) : d.type === 'ball' ? R.ColliderDesc.ball(d.h[0]) : d.type === 'hull' ? R.ColliderDesc.convexHull(new Float32Array(d.pts)) : R.ColliderDesc.cuboid(d.h[0], d.h[1], d.h[2]); if (!desc) continue;
      const c = new THREE.Vector3(...d.c).sub(at).applyQuaternion(inv), q = inv.clone(); if (d.q) q.multiply(new THREE.Quaternion(...d.q)); ph.world.createCollider(desc.setTranslation(c.x, c.y, c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setFriction(.9), h.body);
    }
    this.solid(h, false);
  }
  settle(h) { if (h.body) { this.a.phys.world.removeRigidBody(h.body); h.body = null; } this.solid(h, !h.hidden); }

  visible(id, on) {
    if (id === 'player') { const r = this.a.player?.character?.root; if (r) { this.playerHidden ??= r.visible; r.visible = on; } return; }
    const act = this.actorOf(id); if (act) { act.character.root.visible = on; act.storyHidden = !on; if (on) { act.sentry = act.storySentry || null; this.a.phys.ready && this.a.phys.makeActorBody(act); } else { act.storySentry = act.sentry; act.sentry = () => { act.intent.mx = act.intent.mz = 0; }; this.a.phys.suspendActor(act); } return; }
    const h = this.hold(id); if (!h) return; h.hidden = !on; h.o.visible = on;
    if (h.loose) { const b = h.loose.body; if (b) { b.setEnabled(on); } } else this.solid(h, on);
    const e = this.rules.in.entries.get(id); if (e) e.storyHidden = !on;
    const pk = this.rt()?.pick?.find(k => k.r.id === id); if (pk) pk.on = on;
  }

  // ---------- movement over time ----------
  tween(h, to, secs, kind) {
    h.o.updateMatrix(); const from = { p: h.o.position.clone(), q: h.o.quaternion.clone(), s: h.o.scale.clone() }, end = { p: to.p || from.p.clone(), q: to.q || from.q.clone(), s: to.s || from.s.clone() };
    // a second move while the first is still running continues from where the first would have ended, unless it changes the same thing
    const old = h.tween; if (old) { if (!to.p) end.p = old.end.p; if (!to.q) end.q = old.end.q; if (!to.s) end.s = old.end.s; this.tweens.splice(this.tweens.indexOf(old), 1); }
    const t = { h, from, end, spin: to.spin || null, t: 0, secs: Math.max(0, secs || 0), ease: kind }; h.tween = t;
    if (!t.secs) { this.pose(t, 1); this.finish(t); return; }
    this.tweens.push(t); if (!to.s) this.embody(h); else this.solid(h, !h.hidden);
    if (h.loose && h.loose.body) h.loose.body.setBodyType(this.a.phys.R.RigidBodyType.KinematicPositionBased, true);
    if (!this.hooked && this.a.phys && this.a.phys.ready) { this.a.phys.pre.push(this.pre); this.hooked = true; }
  }
  pose(t, k) {
    const { h, from, end } = t, o = h.o; o.position.lerpVectors(from.p, end.p, k); o.scale.lerpVectors(from.s, end.s, k);
    if (t.spin) { E3.set(t.spin[0] * k * D2R, t.spin[1] * k * D2R, t.spin[2] * k * D2R, 'YXZ'); o.quaternion.copy(from.q).multiply(Q.setFromEuler(E3)); } else o.quaternion.slerpQuaternions(from.q, end.q, Math.min(1, Math.max(0, k)));
    o.updateMatrixWorld(true); const b = h.loose ? h.loose.body : h.body; if (!b) return; o.matrixWorld.decompose(P, Q, S);
    b.setNextKinematicTranslation({ x: P.x, y: P.y, z: P.z }); b.setNextKinematicRotation({ x: Q.x, y: Q.y, z: Q.z, w: Q.w });
    if (h.loose) for (const [v, src] of [['p', P], ['cp', P], ['pp', P]]) h.loose[v] && h.loose[v].copy(src);
    if (h.loose) for (const v of ['q', 'cq', 'pq']) h.loose[v] && h.loose[v].copy(Q);
  }
  finish(t) {
    const h = t.h; if (h.tween === t) h.tween = null; const i = this.tweens.indexOf(t); if (i >= 0) this.tweens.splice(i, 1);
    if (h.loose && h.loose.body) { h.loose.body.setTranslation(P.copy(h.o.position), true); h.loose.body.setBodyType(this.a.phys.R.RigidBodyType.Dynamic, true); } else if (!h.tween) this.settle(h);
    h.o.updateMatrixWorld(true); this.emit('object.arrived', { entity: h.id });
  }
  advance(dt) {
    for (const t of [...this.tweens]) { t.t += dt; if (t.t >= t.secs) { this.pose(t, 1); t.done = true; } else this.pose(t, ease(t.ease, t.t / t.secs)); }
  }
  // an offset in the object's own directions, in its parent's space
  moveTo(h, a, ev) {
    const base = h.tween ? h.tween.end.p : h.o.position;
    if (a.by) return base.clone().add(P.set(...a.by).applyQuaternion(h.base.q));
    const id = this.ids(a.to, ev)[0], w = id && this.where(id); if (!w) return null; if (h.o.parent) h.o.parent.worldToLocal(w); return w.clone();
  }

  // ---------- people ----------
  walk(id, to, run, done) {
    const act = this.actorOf(id); if (!act || act.isPlayer || !act.alive) return false; const nav = this.a.nav, w = { act, to, run, t: 0, stuck: 0, last: act.pos.clone(), pts: null, i: 0 };
    const goal = this.where(to); if (!goal) return false; act.social?.abandon?.(); this.rules.in.release(act);
    if (nav && nav.ready && nav.path) { try { const r = nav.path([act.pos.x, act.pos.y, act.pos.z], [goal.x, goal.y, goal.z]); if (r && r.ok && r.points && r.points.length > 1) w.pts = r.points; } catch (e) { /* no mesh here: walk straight */ } }
    const keep = this.walks.get(act); this.walks.set(act, w); w.keep = keep ? keep.keep : act.sentry || null; w.done = done;
    act.sentry = dt => this.stepWalk(w, dt); return true;
  }
  stepWalk(w, dt) {
    const act = w.act, goal = this.where(w.to); if (!goal) return this.endWalk(w, false); w.t += dt; let gx = goal.x, gz = goal.z, last = true;
    if (w.pts && w.i < w.pts.length - 1) { const p = w.pts[w.i]; const px = p.x ?? p[0], pz = p.z ?? p[2]; if (Math.hypot(px - act.pos.x, pz - act.pos.z) < .5) w.i++; else { gx = px; gz = pz; last = false; } }
    const dx = gx - act.pos.x, dz = gz - act.pos.z, d = Math.hypot(dx, dz), stop = w.to === 'player' || this.actorOf(w.to) ? 1.5 : .45; act.faceTarget = false;
    if (last && d < stop) return this.endWalk(w, true);
    act.intent.mx = dx / d; act.intent.mz = dz / d; act.intent.run = !!w.run; act.intent.walk = !w.run; act.intent.analog = false;
    w.stuck += dt; if (w.stuck > 2) { if (act.pos.distanceTo(w.last) < .35) return this.endWalk(w, false); w.stuck = 0; w.last.copy(act.pos); }
  }
  endWalk(w, reached) { const act = w.act; act.intent.mx = act.intent.mz = 0; act.intent.run = false; this.walks.delete(act); act.sentry = w.keep; act.home = [act.pos.x, act.pos.z, act.yaw, act.home[3]]; this.emit('actor.arrived', { entity: act.fromEntity, actor: act.id, reached }); }
  face(id, to) { const act = this.actorOf(id), g = this.where(to); if (!g) return; if (act) { act.yaw = act.prevYaw = Math.atan2(g.x - act.pos.x, g.z - act.pos.z); return; } const h = this.hold(id), p = this.where(id); if (h && p) this.tween(h, { q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(g.x - p.x, g.z - p.z), 0)) }, .4, 'smooth'); }

  // ---------- conditions ----------
  test(m, c, ev) {
    if (c.near !== undefined) { const p = this.a.player; return !!p && this.ids(c.near, ev).some(id => { const w = this.where(id); return w && Math.hypot(w.x - p.pos.x, w.z - p.pos.z) <= c.within; }); }
    if (c.has !== undefined) { const comp = this.rt()?.comp; return ((comp && comp.vars[c.has]) || 0) >= (c.gte ?? 1); }
    if (c.chance !== undefined) return Math.random() < c.chance;
    if (c.hour !== undefined) { const t = this.a.env.p.time; return c.hour <= c.until ? t >= c.hour && t < c.until : t >= c.hour || t < c.until; }
    if (c.health !== undefined) { const p = this.a.player; return !!p && (c.is === 'above' ? p.hp > c.health : p.hp < c.health); }
    if (c.alive !== undefined) return this.ids(c.alive, ev).some(id => this.isAlive(id));
    return false;
  }
  isAlive(id) { const act = this.actorOf(id); if (act) return !!act.alive; const comp = this.rt()?.comp, hp = comp && comp.hp.get(id); return hp === undefined ? this.E.recs.has(id) : hp > 0; }

  // ---------- actions ----------
  act(m, a, ev) { if (!this.ready) { this.queue.push([m, a, ev]); return; } try { this.do(m, a, ev); } catch (e) { console.warn('story action', JSON.stringify(a), e.message); } }
  emit(type, d) { this.a.events.emit(type, d); }
  // a step inside a cutscene. Skipping asks for the outcome only: moves land at once, and sounds and flashes are dropped
  cue(a, live) {
    if (!live && isOneShot(a)) return; const b = live ? a : { ...a, ...(a.over !== undefined ? { over: 0 } : {}) };
    if (!live && a.walk !== undefined) { const to = this.ids(a.to, null)[0], p = to && this.where(to); if (p) this.ids(a.walk, null).forEach(id => this.place(id, p, to)); return; } this.act(null, b, null);
  }
  do(m, a, ev) {
    const A = this.a, each = (ref, fn) => this.ids(ref, ev).forEach(fn);
    if (a.show !== undefined) each(a.show, id => this.visible(id, true));
    else if (a.power !== undefined) each(a.power, id => this.a.life?.power(id, a.on));
    else if (a.hide !== undefined) each(a.hide, id => this.visible(id, false));
    else if (a.move !== undefined) each(a.move, id => { const act = this.actorOf(id); if (act) { const to = a.to ? this.where(this.ids(a.to, ev)[0]) : act.pos.clone().add(P.set(...a.by)); if (to) this.place(id, to); return; } const h = this.hold(id), p = h && this.moveTo(h, a, ev); if (p) this.tween(h, { p }, a.over ?? 1, a.ease); });
    else if (a.turn !== undefined) each(a.turn, id => { const act = this.actorOf(id); if (act) { act.yaw = act.prevYaw = act.yaw + a.by[1] * D2R; return; } const h = this.hold(id); if (!h) return; E3.set(a.by[0] * D2R, a.by[1] * D2R, a.by[2] * D2R, 'YXZ'); this.tween(h, { q: h.o.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(E3)), spin: a.by }, a.over ?? 1, a.ease); });
    else if (a.grow !== undefined) each(a.grow, id => { const h = this.hold(id); if (h && !h.loose) this.tween(h, { s: h.base.s.clone().multiplyScalar(a.size) }, a.over ?? .5, a.ease); });
    else if (a.back !== undefined) each(a.back, id => { const h = this.live.get(id); if (h) this.tween(h, { p: h.base.p.clone(), q: h.base.q.clone(), s: h.base.s.clone() }, a.over ?? 1, a.ease); });
    else if (a.walk !== undefined) { const to = this.ids(a.to, ev)[0]; if (to) each(a.walk, id => this.walk(id, to, !!a.run)); }
    else if (a.face !== undefined) { const to = this.ids(a.to, ev)[0]; if (to) each(a.face, id => this.face(id, to)); }
    else if (a.fight !== undefined) each(a.fight, id => { const e = this.actorOf(id); if (!e || e.isPlayer || !e.alive) return; const w = this.walks.get(e); if (w) this.endWalk(w, false); if (e.social) { e.social.dispose?.(); e.social = null; } if (e.brain) e.brain.aggro = true; e.noRespawn = true; });
    else if (a.calm !== undefined) each(a.calm, id => { const e = this.actorOf(id); if (e && e.brain) { e.brain.aggro = false; e.brain.mode = 'idle'; } e?.social?.calm?.(); });
    else if (a.sound !== undefined) this.sound(a.sound, a.at ? this.centre(this.ids(a.at, ev)[0]) : null, a.volume ?? 1);
    else if (a.effect !== undefined) each(a.at, id => this.effect(a.effect, this.centre(id), a.size || 1));
    else if (a.teleport !== undefined) { const to = this.ids(a.to, ev)[0], p = to && this.where(to); if (p) each(a.teleport, id => this.place(id, p, to)); }
    else if (a.spawn !== undefined) each(a.at, id => { const p = this.where(id); if (p) for (let i = 0; i < clamp(Math.round(a.count || 1), 1, 10); i++) this.make(a.spawn, p, i, a.params); });
    else if (a.hurt !== undefined) each(a.hurt, id => this.damage(id, a.by));
    else if (a.heal !== undefined) each(a.heal, id => this.damage(id, -a.by));
    else if (a.give !== undefined) this.give(a.give, a.amount);
    else if (a.time !== undefined) { this.keepSky(); this.sky = { from: A.env.p.time, to: a.time, t: 0, secs: a.over || 0 }; if (!this.sky.secs) { A.env.set({ time: a.time % 24 }); this.sky = null; } }
    else if (a.look !== undefined) { this.keepSky(); this.look0 ??= { ...A.env.p }; this.sky = null; const to = lookOf(a.look); this.mood = { from: { ...A.env.p }, to, t: 0, secs: a.over || 0 }; if (!this.mood.secs) { A.env.set(to); this.mood = null; } }
    else if (a.weather !== undefined) { this.rain0 ??= A.weather.target ?? 0; A.weather.set(WEATHER[a.weather]); }
    else if (a.shake !== undefined) A.rig.addTrauma(a.shake);
    else if (a.slow !== undefined) Object.assign(A.slow, { s: a.slow, until: performance.now() + a.seconds * 1000 });
    else if (a.title !== undefined) this.title(a.title, a.under, a.seconds ?? 3);
    else if (a.fade !== undefined) this.fade(a.fade, a.over ?? 1, a.color);
    else if (a.cutscene !== undefined) { const r = playCutscene(A, this, this.ids(a.cutscene, ev)[0] || a.cutscene, () => this.release('cutscene')); if (!r.ok) { console.warn('cutscene:', r.msg); this.release('cutscene'); } }
    else if (a.talk !== undefined) { const id = this.ids(a.talk, ev)[0]; if (!id || !this.talk.begin(id, { with: ev && ev.entity })) this.release('talk', id); }
    else if (a.bubble !== undefined) each(a.by, id => { const e = this.actorOf(id); if (e && this.rt()) this.rt().barks.say(e, a.bubble, Math.max(2.4, a.bubble.length * .07)); });
    else if (a.start !== undefined) { const o = this.rules.missions.find(x => x.id === a.start); if (o && o.status !== 'active') this.rules.restart(o); }
    else if (a.respawn !== undefined) { const id = this.ids(a.respawn, ev)[0], p = id && this.where(id); if (p) { A.spawn = [p.x, p.z, A.player.yaw, p.y]; } }
  }
  place(id, p, like) {
    const act = this.actorOf(id); if (act) { act.pos.set(p.x, p.y + .02, p.z); act.prev.copy(act.pos); act.rpos.copy(act.pos); act.vel.set(0, 0, 0); this.a.phys.teleport(act); const rec = like && this.E.recs.get(like); if (rec && act.isPlayer && rec.prefab !== 'logic.zone') act.yaw = act.prevYaw = rec.transform.rotation[1]; if (act.isPlayer) { this.a.cam.target.set(p.x, p.y + 1.5, p.z); this.a.rig.snap(); } return; }
    const h = this.hold(id); if (!h) return; const w = P.copy(p).clone(); if (h.o.parent) h.o.parent.worldToLocal(w); this.tween(h, { p: w }, 0);
  }
  make(prefab, p, i, params) {
    const rt = this.rt(), ang = i * 2.4, r = i ? .8 + i * .25 : 0, x = p.x + Math.cos(ang) * r, z = p.z + Math.sin(ang) * r;
    if (prefab.startsWith('actor.')) { const pl = this.a.player, e = rt.addFoe(prefab.slice(6), x, p.y, z, Math.atan2(pl.pos.x - x, pl.pos.z - z)); this.a.fx.ring(x, p.y + 1, z, 1.4, 0xffffff); this.emit('story.spawned', { actor: e.id, kind: prefab }); return; }
    if (this.made.length >= 120) { const old = this.made.shift(); if (this.E.recs.has(old)) this.E.remove(old); }
    const rec = this.E.create({ prefab, position: [r3(x), r3(p.y), r3(z)], parameters: params || {}, tags: ['spawned'] }); this.made.push(rec.id); this.emit('story.spawned', { entity: rec.id, kind: prefab });
  }
  damage(id, n) {
    const comp = this.rt()?.comp; if (id === 'player') { const p = this.a.player; if (n < 0) p.hp = Math.min(p.maxHp, p.hp - n); else comp?.hurt('player', n, 'story'); return; }
    const act = this.actorOf(id); if (act) { if (n < 0) act.hp = Math.min(act.maxHp, act.hp - n); else { act.hp = Math.max(0, act.hp - n); act.hurtT = 1; act.checkDeath(); } return; }
    if (this.E.recs.get(id)?.components.health) comp?.damage(id, n);
  }
  give(k, n) { const A = this.a, p = A.player; if (k === 'health') p.hp = Math.min(p.maxHp, p.hp + (n || 40)); else if (k === 'ammo') A.guns.addAmmo(n || 1.5); else { A.guns.give(k); A.guns.equip(k); } A.fx.play('pickup', 1); }
  sound(k, at, vol) {
    const fx = this.a.fx, T = (...x) => fx.tone(...x), N = (...x) => fx.noise(...x);
    switch (k) {
      case 'bell': T('sine', 1320, 1320, .9, .2 * vol); T('sine', 1760, 1760, .7, .1 * vol, { delay: .04 }); break;
      case 'success': [523, 659, 784, 1047].forEach((f, i) => T('triangle', f, f, .32, .16 * vol, { delay: i * .09 })); break;
      case 'fail': [392, 330, 262].forEach((f, i) => T('triangle', f, f * .98, .4, .16 * vol, { delay: i * .16 })); break;
      case 'magic': [880, 1109, 1319, 1760].forEach((f, i) => T('sine', f, f, .7, .09 * vol, { delay: i * .06 })); break;
      case 'door': N(1.1, 300, 90, .5, .5 * vol, { type: 'lowpass' }); T('sawtooth', 58, 44, 1, .12 * vol); T('sine', 80, 34, .3, .5 * vol, { delay: 1 }); break;
      case 'rumble': N(2.2, 160, 60, .4, .8 * vol, { type: 'lowpass' }); T('sine', 42, 30, 2, .5 * vol); break;
      case 'alarm': fx.play('shopAlarm', vol, at); break;
      default: fx.play(k, vol, at);
    }
  }
  effect(k, p, size) {
    if (!p) return; const fx = this.a.fx;
    if (k === 'sparks') for (let i = 0; i < 6; i++) { const t = i * 1.05; fx.spark(p.x, p.y, p.z, Math.cos(t), Math.sin(t), 8, [1, .8, .45], 6 * size); }
    else if (k === 'dust') fx.dustPuff(p.x, p.y, p.z, 14, 1.4 * size); else if (k === 'ring') fx.ring(p.x, p.y, p.z, 2 * size, 0xffffff);
    else if (k === 'confetti') for (const c of [[1, .3, .3], [.3, .7, 1], [1, .85, .3], [.4, 1, .5], [1, 1, 1]]) for (let i = 0; i < 3; i++) { const t = Math.random() * 6.28; fx.spark(p.x, p.y + .5, p.z, Math.cos(t), Math.sin(t), 7, c, 5 * size); }
    else if (k === 'explosion') {
      for (let i = 0; i < 10; i++) { const t = i * .628; fx.spark(p.x, p.y, p.z, Math.cos(t), Math.sin(t), 9, [1, .6, .25], 11 * size); } fx.dustPuff(p.x, p.y, p.z, 22, 2.6 * size, [.35, .33, .32], 3); fx.ring(p.x, p.y, p.z, 4 * size, 0xffc27a); fx.play('crash', 1, p);
      const d = this.a.player ? this.a.player.pos.distanceTo(p) : 99; this.a.rig.addTrauma(clamp(1 - d / 30, 0, .8));
      for (const b of this.a.boulders.items) { if (!b.body || b.held) continue; const q = b.cp || b.p, dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = Math.hypot(dx, dy, dz) || 1; if (l > 7 * size) continue; const f = (1 - l / (7 * size)) * 11; b.body.setLinvel({ x: b.v.x + dx / l * f, y: b.v.y + f * .7, z: b.v.z + dz / l * f }, true); }
    }
  }
  keepSky() { const rt = this.rt(); if (this.env0 === null) this.env0 = rt && rt.time0 !== undefined ? rt.time0 : this.a.env.p.time; }

  // ---------- what the player reads ----------
  title(text, under, secs) {
    this.titleEl?.remove(); const el = this.titleEl = document.createElement('div'); el.className = 'st-title'; const b = document.createElement('b'); b.textContent = text; el.append(b); if (under) { const s = document.createElement('span'); s.textContent = under; el.append(s); }
    el.setAttribute('role', 'status'); document.body.append(el); requestAnimationFrame(() => el.classList.add('on')); el.left = secs;
  }
  fade(way, secs, color) {
    if (!this.fadeEl) { this.fadeEl = document.createElement('div'); this.fadeEl.className = 'st-fade'; document.body.append(this.fadeEl); this.fadeEl.style.opacity = way === 'in' ? 1 : 0; this.fadeEl.offsetWidth; }
    const el = this.fadeEl; if (/^#[0-9a-f]{6}$/i.test(color || '')) el.style.background = color; el.style.transition = `opacity ${secs}s ease`; el.style.opacity = way === 'out' ? 1 : 0;
  }

  // ---------- fixed step ----------
  // `holds`: rules waiting for a conversation go on when it ends
  release(kind, id) { this.rules.resume(kind, id); }
  tick(dt) {
    if (!this.ready) { this.ready = true; const q = this.queue; this.queue = []; for (const [m, a, ev] of q) this.act(m, a, ev); }
    if (!this.hooked) this.advance(dt);
    for (const t of this.tweens.filter(t => t.done)) this.finish(t);
    if (!this.tweens.length && this.hooked) { const l = this.a.phys.pre, i = l.indexOf(this.pre); if (i >= 0) l.splice(i, 1); this.hooked = false; }
    if (this.dirty) { this.dirty = false; this.a.refreshColliders(); }
    if (this.mood) { const m = this.mood; m.t += dt; if (m.t >= m.secs) { this.a.env.set(m.to); this.mood = null; } else { const v = blendLook(m.from, m.to, m.t / m.secs); this.a.env.set(v); } }
    if (this.sky) { const s = this.sky; s.t += dt; let d = s.to - s.from; if (d < 0) d += 24; this.a.env.set({ time: (s.from + d * Math.min(1, s.t / s.secs)) % 24 }); if (s.t >= s.secs) this.sky = null; }
    if (this.titleEl && this.titleEl.left > 0 && (this.titleEl.left -= dt) <= 0) { const el = this.titleEl; el.classList.remove('on'); setTimeout(() => el.remove(), 600); this.titleEl = null; }
    this.talk.tick(dt);
  }

  // ---------- saving ----------
  // the state of objects the story changed, in their own parent space; something still moving is saved where it is going
  checkpoint() {
    const out = []; for (const h of this.live.values()) { if (h.loose) continue; const e = h.tween ? h.tween.end : { p: h.o.position, q: h.o.quaternion, s: h.o.scale }; out.push({ id: h.id, hidden: h.hidden, p: e.p.toArray().map(r3), q: [e.q.x, e.q.y, e.q.z, e.q.w].map(r3), s: e.s.toArray().map(r3) }); }
    for (const e of this.actors()) if (e.storyHidden && e.fromEntity) out.push({ id: e.fromEntity, hidden: true, person: true });
    return out;
  }
  restore(list) { for (const o of list) { if (o.person) { this.queue.push([null, { hide: o.id }, null]); continue; } const h = this.hold(o.id); if (!h || h.loose) continue; h.o.position.fromArray(o.p); h.o.quaternion.set(...o.q); h.o.scale.fromArray(o.s); h.o.updateMatrixWorld(true); if (o.hidden) this.visible(o.id, false); else this.dirty = true; } }

  dispose() {
    this.off = true; if (this.hooked) { const l = this.a.phys.pre, i = l.indexOf(this.pre); if (i >= 0) l.splice(i, 1); } this.tweens = []; if (this.a.sequence?.film) this.a.sequence.stop(); this.talk.dispose();
    for (const h of this.live.values()) { if (h.body) this.a.phys.world.removeRigidBody(h.body); for (const id of this.family(h.id)) { const rt = this.E.rt.get(id); if (rt) delete rt.storyOff; } if (h.loose) { h.loose.body?.setEnabled(true); h.loose.body?.setBodyType(this.a.phys.R.RigidBodyType.Dynamic, true); h.o.visible = h.base.v; continue; } h.o.position.copy(h.base.p); h.o.quaternion.copy(h.base.q); h.o.scale.copy(h.base.s); h.o.visible = h.base.v; h.o.updateMatrixWorld(true); }
    this.live.clear(); for (const w of this.walks.values()) w.act.sentry = w.keep; this.walks.clear(); for (const id of this.made) if (this.E.recs.has(id)) this.E.remove(id); this.made = [];
    if (this.playerHidden !== undefined) this.a.player.character.root.visible = this.playerHidden;
    if (this.look0) { const { time, ...l } = this.look0; this.a.env.set(l); this.look0 = null; }
    if (this.env0 !== null) { const rt = this.rt(); if (rt && rt.time0 === undefined) this.a.env.set({ time: this.env0 }); } if (this.rain0 !== null) this.a.weather.set(this.rain0);
    this.a.slow.until = 0; this.titleEl?.remove(); this.fadeEl?.remove(); this.titleEl = this.fadeEl = null;
  }
}
export const isStoryAct = a => Object.keys(a).some(k => MORE_ACT[k] && k !== 'wait');
export const isStoryCond = c => Object.keys(c).some(k => MORE_COND[k]);
