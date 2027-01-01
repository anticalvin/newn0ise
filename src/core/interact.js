// Interaction foundation: affordances.
// An AFFORDANCE says what an entity lets an actor do (open, sit, carry, consume ...). Prefabs DECLARE them as data (`affordances(rec)` -> [{type, anchor, reach, ...}]);
// this module is the one runtime that executes them, for the player, fighters/NPCs (any Actor) and Core commands (`interact.discover`, `interact.perform`).
// No chair, door or cup has code of its own here. A door is a hinged part + an `open` affordance; a cup is a `carry` + a `consume`.
//
// Lifecycle of one interaction: discover -> availability -> reserve -> execute -> (animate in tick) -> finish/release. Each step publishes an event on app.events.
// State split (see docs/INTERACTION.md): the authored record (rec.state, rec.transform) is NEVER written. Runtime state lives in this world and dies on Stop.
import * as THREE from 'three';

export class Events {
  constructor() { this.h = new Map(); this.log = []; }
  on(type, fn) { (this.h.get(type) || this.h.set(type, []).get(type)).push(fn); return () => this.off(type, fn); }
  off(type, fn) { const l = this.h.get(type); if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } }
  emit(type, data) { this.log.push({ type, ...data }); if (this.log.length > 200) this.log.shift(); for (const f of this.h.get(type) || []) f(data); for (const f of this.h.get('*') || []) f({ type, ...data }); }
}

const D2R = Math.PI / 180, V = new THREE.Vector3(), V2 = new THREE.Vector3();
const fwd = yaw => [Math.sin(yaw), Math.cos(yaw)];

// ---- affordance types: label, availability and execution live here, once ----
// ctx: {w: world, actor, st: actor state, e: entry, aff}. `reason` strings are what the player sees when something is unavailable.
export const TYPES = {
  open: {
    verb: ctx => ctx.e.st.open ? 'Close' : 'Open',
    can: () => null,
    run({ w, actor, e, aff }) {
      const part = e.rt.parts && e.rt.parts[aff.part || 'leaf']; if (!part) return 'This door has no moving part.';
      if (!e.st.open) { const local = e.obj.worldToLocal(V.set(actor.pos.x, actor.pos.y, actor.pos.z)); e.st.side = local.z >= 0 ? 1 : -1; }   // swing away from the person opening it
      e.st.open = !e.st.open; e.st.target = e.st.open ? e.st.side * (aff.angle ?? 100) * D2R : 0; e.moving = e.rt.moving = true; w.refresh();
      w.emit(e.st.open ? 'opened' : 'closed', { entity: e.id, actor: actor.id }); return null;
    },
    tick(w, e, aff, dt) {
      const part = e.rt.parts[aff.part || 'leaf']; if (!e.moving) return;
      e.st.angle += (e.st.target - e.st.angle) * (1 - Math.exp(-9 * dt)); part.rotation.y = e.st.angle;
      if (Math.abs(e.st.target - e.st.angle) < 0.004) { e.st.angle = e.st.target; part.rotation.y = e.st.angle; e.moving = e.rt.moving = false; w.refresh(); w.emit('settled', { entity: e.id, open: e.st.open }); }
    },
  },
  sit: {
    verb: () => 'Sit',
    can: ({ st, e }) => st.seat ? 'Already sitting.' : st.carrying ? 'Put that down first.' : e.by ? 'Someone is sitting there.' : null,
    run({ w, actor, st, e, aff }) {
      const a = w.world(e, aff.anchor || [0, 0.45, 0]), face = e.obj.rotation.y + (aff.facing ?? 0) * D2R;
      st.seat = { id: e.id, aff, back: { x: actor.pos.x, y: actor.pos.y, z: actor.pos.z, frozen: !!actor.frozen } }; e.by = actor.id;
      actor.frozen = true; actor.pos.set(a.x, a.y - (aff.anchor ? aff.anchor[1] : 0.45), a.z); actor.prev.copy(actor.pos); actor.vel.set(0, 0, 0); actor.yaw = actor.prevYaw = face; actor.poseOverride = { act: 'sit', t: 1, hold: true }; actor.speed = 0; w.teleport(actor);   // feet on the floor under the chair; the sit pose lowers the pelvis onto the seat
      w.emit('sat', { entity: e.id, actor: actor.id }); return null;
    },
  },
  carry: {
    verb: () => 'Pick up',
    can: ({ st, e, aff }) => st.carrying ? 'Your hands are full.' : st.seat ? 'Stand up first.' : e.by ? 'Someone has that.' : null,
    run({ w, actor, st, e, aff }) {
      { const it = w.a.economy && w.a.economy.items.get(e.id); if (it) it.pickUp(actor.id); }   // the Item follows the entity: held again, same contents, same owner
      const p = aff.profile || {}; st.carrying = { id: e.id, aff, profile: { mass: 1, hands: 1, upright: true, ...p }, pos: new THREE.Vector3() }; e.by = actor.id;
      actor.carryPose = st.carrying.profile.hands >= 2 ? 'carry2' : 'carry1'; st.speed0 = actor.speedMul; actor.speedMul = st.speed0 * (1 - Math.min(0.4, st.carrying.profile.mass * 0.05));   // heavier things slow you down, up to 40%
      e.obj.getWorldPosition(st.carrying.pos);
      if (actor.soma && actor.character) {
        const offset=st.carrying.pos.clone().sub(actor.pos);
        actor.character.pickup={time:actor.soma.time,side:Math.max(-1,Math.min(1,offset.x*Math.cos(actor.yaw)-offset.z*Math.sin(actor.yaw))),height:offset.y};
      }
      const pb = e.rt.liveBody; /* held in the hands: sensors, so it cannot shove the player's own controller */ if (pb && pb.body) { pb.held = true; pb.body.setBodyType(w.a.phys.R.RigidBodyType.KinematicPositionBased, true); for (let i = 0; i < pb.body.numColliders(); i++) pb.body.collider(i).setSensor(true); pb.v && pb.v.set(0, 0, 0); } w.emit('picked', { entity: e.id, actor: actor.id, mass: st.carrying.profile.mass }); return null;
    },
  },
  move: {   // furniture: T picks the whole piece up, it follows in front of you (turn to turn it), T or F sets it down; its collider is released while you hold it and rebuilt where it lands
    verb: () => 'Move',
    can: ({ st, e }) => st.carrying ? 'Your hands are full.' : st.seat ? 'Stand up first.' : e.by ? 'Someone is using that.' : null,
    run({ w, actor, st, e, aff }) {
      st.carrying = { id: e.id, aff, furniture: true, profile: { mass: 0, hands: 2, upright: true, out: aff.out ?? 1.9, height: 1.12 }, pos: new THREE.Vector3() }; e.by = actor.id; e.rt.held = true; e.obj.getWorldPosition(st.carrying.pos); st.carrying.off = e.obj.rotation.y - actor.yaw;
      actor.carryPose = 'carry2'; st.speed0 = actor.speedMul; actor.speedMul = st.speed0 * 0.7; w.a.refreshColliders(); w.emit('picked', { entity: e.id, actor: actor.id }); return null;
    },
  },
  consume: {
    verb: ({ aff }) => aff.verb || 'Drink',
    needsHeld: true,
    can: ({ w, e, aff }) => { const it = w.a.economy && w.a.economy.items.get(e.id); return it && !it.paid ? 'Pay for it first.' : e.st.left <= 0 ? (aff.verb === 'Eat' ? 'Nothing left to eat.' : 'It is empty.') : null; },
    run({ w, actor, e, aff }) {
      const it = w.a.economy && w.a.economy.items.get(e.id);
      if (it) { const r = it.use(); if (!r.ok) return r.reason; e.st.left = it.left; } else { e.st.left = e.st.left - 1 / (aff.sips || 3); if (e.st.left < 1e-6) e.st.left = 0; }   // snap float dust so the last sip really empties it
      w.emit('consumed', { entity: e.id, actor: actor.id, left: +e.st.left.toFixed(3) }); if (e.st.left <= 0) w.emit('emptied', { entity: e.id, actor: actor.id }); return null; },
  },
};

// what the `talk` and `use` components give an object, whatever its prefab
TYPES.speak = { verb: ({ aff }) => aff.verb || 'Talk', can: ({ w, e }) => { const t = w.story?.talk; return t && t.open ? 'They are already talking.' : null; },
  run({ w, actor, e, aff }) { w.emit('talked', { entity: e.id, actor: actor.id }); if (aff.talk && w.story && actor.isPlayer) w.story.talk.begin(aff.talk, { with: e.id }); return null; } };
TYPES.press = { verb: ({ aff }) => aff.verb || 'Use', can: ({ w, e }) => e.st.used === true || e.st.ready > w.t ? ' ' : null,
  run({ w, actor, e, aff }) { if (aff.once) e.st.used = true; else e.st.ready = w.t + (aff.wait ?? .5); w.a.fx?.play?.('click', .7); w.emit('used', { entity: e.id, actor: actor.id }); return null; } };
const fromComponents = rec => { const c = rec.components || {}; return [...(c.talk ? [{ type: 'speak', reach: c.talk.reach, anchor: [0, 1, 0], verb: c.talk.prompt || 'Talk', talk: c.talk.conversation }] : []), ...(c.use ? [{ type: 'press', reach: c.use.reach, anchor: [0, .9, 0], verb: c.use.prompt || 'Use', once: c.use.once, wait: c.use.wait }] : [])]; };

// ---- the world: every interactive entity in the running scene ----
export class InteractWorld {
  constructor(app, people = []) {
    this.a = app; this.t = 0; this.people = people; this.entries = new Map(); this.actors = new WeakMap(); this.touched = new Set(); this.hint = null;
    this.events = app.events || (app.events = new Events());
    const E = app.entities; E.recs.forEach((r, id) => { const def = E.prefabs.get(r.prefab); if (!def || !(def.affordances || r.components.talk || r.components.use)) return; const rt = E.rt.get(id); if (rt) this.add(r, def, rt); });
  }
  add(rec, def, rt) {
    const affs = [...(def.affordances ? def.affordances(rec) : []), ...fromComponents(rec)].map(a => ({ reach: 1.8, ...a }));
    // runtime state starts from the authored record and is never copied back
    const st = { open: !!(rec.state && rec.state.open), side: 1, angle: 0, target: 0, left: rec.state && rec.state.left != null ? rec.state.left : 1 };
    if (st.open) { const a = (affs.find(x => x.type === 'open') || {}).angle ?? 100; st.angle = st.target = a * D2R; }
    const person = this.people.find(x => x.fromEntity === rec.id) || null;
    const e = { id: rec.id, rec, rt, person, get obj() { return this.person ? this.person.character.root : this.rt.liveObject || this.rt.object; }, affs, st, by: null, moving: false, home: { pos: rt.object.position.clone(), quat: rt.object.quaternion.clone() } };
    this.entries.set(rec.id, e); e.st.k = e.st.kt = 0; e.st.on = !!(rec.state && rec.state.on); this.applyVisual(e); for (const a of affs) { const T = TYPES[a.type]; if (T && T.apply) T.apply(e, a); }
  }
  applyVisual(e) { const a = e.affs.find(x => x.type === 'open'), part = a && e.rt.parts && e.rt.parts[a.part || 'leaf']; if (part) part.rotation.y = e.st.angle; if (e.rt.setLevel) e.rt.setLevel(e.st.left); }
  state(actor) { let s = this.actors.get(actor); if (!s) { s = { carrying: null, seat: null }; this.actors.set(actor, s); this.touched.add(actor); } return s; }
  emit(type, data) { this.events.emit('interaction.' + type, data); }
  refresh() { this.a.entities.changed(); }
  teleport(actor) { if (this.a.phys && this.a.phys.ready) this.a.phys.teleport(actor); }
  world(e, local, of) { if (e.person) { const p = e.person.pos; return V2.set(p.x + local[0], p.y + local[1], p.z + local[2]).clone(); } e.obj.updateMatrixWorld(true); const o = (of && e.rt.parts && e.rt.parts[of]) || e.obj; return V2.set(...local).applyMatrix4(o.matrixWorld).clone(); }   // `of`: an anchor can ride a moving part (the lift cabin)

  // ---- 1. discovery + 2. availability ----
  // `wide`: ignore reach, height and facing, so an NPC can plan (which free chair is nearest?) before it walks there
  discover(actor, wide = false) {
    const st = this.state(actor), out = [], [fx, fz] = fwd(actor.yaw);
    if (st.seat) {   // seated: switch the television on from the sofa (F), then F again stands you up
      const stand = { entity: st.seat.id, type: 'stand', verb: 'Stand', dist: 0, available: true, reason: null }, tv = [...this.entries.values()].find(e => e.affs.some(a => a.type === 'toggle' && a.what === 'television') && !e.st.on && Math.hypot(e.obj.position.x - actor.pos.x, e.obj.position.z - actor.pos.z) < 7);
      return tv ? [{ entity: tv.id, type: 'toggle', verb: 'Turn on the television', dist: -1, available: true, reason: null, aff: tv.affs.find(a => a.type === 'toggle') }, stand] : [stand];
    }
    const consider = (e, aff) => {
      const T = TYPES[aff.type]; if (!T || e.storyHidden || (e.person && (!e.person.alive || e.person === actor || e.person.brain?.aggro))) return;
      const held = st.carrying && st.carrying.id === e.id; if (T.needsHeld ? !held : held) return;
      const a = this.world(e, aff.anchor || [0, 0.5, 0], aff.of), dx = a.x - actor.pos.x, dz = a.z - actor.pos.z, dist = Math.hypot(dx, dz), dy = Math.abs(a.y - (actor.pos.y + 0.9));
      if (!wide && !held && (dist > aff.reach || dy > 1.8)) return;   // what is in your hand is always in reach
      const facing = dist < 0.01 ? 1 : (dx * fx + dz * fz) / dist;   // 1 = straight ahead; things beside you still count, things behind you do not
      if (!wide && !held && facing < -0.1 && dist > 0.8) return;
      const reason = e.locked || T.can({ w: this, actor, st, e, aff }); if (reason === ' ') return;   // nothing to say about it: not there right now
      out.push({ entity: e.id, type: aff.type, verb: T.verb({ e, aff }), dist: +(dist - facing * 0.3).toFixed(3), available: !reason, reason, aff });
    };
    if (st.carrying) { const e = this.entries.get(st.carrying.id); out.push({ entity: e.id, type: 'place', verb: 'Put down', dist: -1, available: true, reason: null }); e.affs.forEach(aff => consider(e, aff)); }
    this.entries.forEach(e => { if (e.by === actor.id) return; e.affs.forEach(aff => consider(e, aff)); });   // other things stay listed (unavailable, with the reason) so the actor is told why
    return out.sort((a, b) => a.dist - b.dist);
  }

  // ---- 3..10. reserve, execute, release, publish ----
  perform(actor, entityId, type) {
    const st = this.state(actor);
    if (type === 'stand') return this.stand(actor);
    if (type === 'place') return this.place(actor);
    const e = this.entries.get(entityId); if (!e) return { ok: false, code: 'interact.unknown', msg: `No interactive entity "${entityId}" in the running scene. Press Play first.` };
    const d = this.discover(actor).find(x => x.entity === entityId && x.type === type);
    if (!d) return { ok: false, code: 'interact.range', msg: `Too far from ${entityId} to ${type}. Walk up to it and face it.` };
    if (!d.available) { this.emit('refused', { entity: entityId, actor: actor.id, type, reason: d.reason }); return { ok: false, code: 'interact.busy', msg: d.reason }; }
    this.emit('started', { entity: entityId, actor: actor.id, type });
    const err = TYPES[type].run({ w: this, actor, st, e, aff: d.aff });
    if (err) { this.emit('failed', { entity: entityId, actor: actor.id, type, reason: err }); return { ok: false, code: 'interact.failed', msg: err }; }
    return { ok: true, msg: d.verb };
  }
  // What the Use key does right now. Things in the world (a door, a seat, a pump) come first, then using what is in your hand (drink, eat), then putting it down.
  best(actor) {
    const all = this.discover(actor), ok = all.filter(x => x.available);
    return ok.find(x => x.type !== 'place' && x.type !== 'consume' && x.type !== 'move') || ok.find(x => x.type === 'consume') || ok.find(x => x.type === 'place') || all.find(x => x.type !== 'place' && x.type !== 'move') || all[0] || null;
  }
  // T: pick up (or put down) the piece of furniture in front of you
  useMove(actor) { const st = this.state(actor); if (st.carrying) return st.carrying.furniture ? this.place(actor) : { ok: false, msg: 'Your hands are full.' }; const d = this.discover(actor).find(x => x.type === 'move' && x.available); return d ? this.perform(actor, d.entity, 'move') : { ok: false, msg: 'Nothing to move here.' }; }
  use(actor) { const d = this.best(actor); return d && d.available ? this.perform(actor, d.entity, d.type) : { ok: false, code: 'interact.none', msg: d && d.reason || 'Nothing to use here.' }; }
  drop(actor) { return this.place(actor); }

  stand(actor) {
    const st = this.state(actor), s = st.seat; if (!s) return { ok: false, code: 'interact.none', msg: 'Not sitting.' };
    const e = this.entries.get(s.id), x = this.world(e, s.aff.exit || [0, 0, 0.8]); st.seat = null; e.by = null; if (actor.poseOverride && actor.poseOverride.act === 'sit') actor.poseOverride = null;
    actor.pos.set(x.x, s.back.y, x.z); actor.prev.copy(actor.pos); actor.vel.set(0, 0, 0); actor.frozen = s.back.frozen; this.teleport(actor);
    this.emit('stood', { entity: s.id, actor: actor.id }); return { ok: true, msg: 'Stood up' };
  }
  place(actor) {
    const st = this.state(actor), c = st.carrying; if (!c) return { ok: false, code: 'interact.none', msg: 'Not carrying anything.' };
    if (c.furniture) { const e = this.entries.get(c.id), p = e.obj.position; this.setWorld(e, c.pos.x, actor.pos.y, c.pos.z, e.obj.rotation.y); e.rt.held = false; actor.speedMul = st.speed0; actor.carryPose = null; st.carrying = null; e.by = null; this.a.refreshColliders(); this.refresh(); this.emit('placed', { entity: c.id, actor: actor.id, at: [+c.pos.x.toFixed(2), +actor.pos.y.toFixed(2), +c.pos.z.toFixed(2)] }); void p; return { ok: true, msg: 'Put down' }; }
    const e = this.entries.get(c.id), [fx, fz] = fwd(actor.yaw), x = actor.pos.x + fx * 0.75, z = actor.pos.z + fz * 0.75, y = this.surfaceY(x, z, actor.pos.y + 1.5, actor.pos.y, e.rt.liveBody && e.rt.liveBody.body);
    this.setWorld(e, x, y + (e.rt.liveBody ? e.rt.liveBody.r * 1.05 + 0.02 : 0), z, e.obj.rotation.y); this.dropBody(e, actor); actor.speedMul = st.speed0; actor.carryPose = null; st.carrying = null; e.by = null; this.refresh(); { const it = this.a.economy && this.a.economy.items.get(e.id); if (it) it.drop(); }
    this.emit('placed', { entity: c.id, actor: actor.id, at: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)] }); return { ok: true, msg: 'Put down' };
  }
  // top of whatever is under (x,z), found with a Rapier ray from `from`; falls back to `floor`
  surfaceY(x, z, from, floor, skip) {
    const P = this.a.phys; if (!P || !P.ready) return floor;
    const R = P.R, ray = new R.Ray({ x, y: from, z }, { x: 0, y: -1, z: 0 }), pl = this.a.player, hit = P.world.castRay(ray, 6, true, undefined, undefined, undefined, undefined, c => { const rb = c.parent(); return rb !== (pl && pl.body) && rb !== skip; });
    return hit ? from - hit.timeOfImpact : floor;
  }
  // a carried physics prop: back to a dynamic body at the hands, moving with the player (so you can set it down or drop it running)
  dropBody(e, actor, throwSpeed = 0) {
    const b = e.rt.liveBody; if (!b || !b.body) return; const R = this.a.phys.R, t = e.obj.position, [fx, fz] = fwd(actor.yaw), v = actor.vel || { x: 0, y: 0, z: 0 };
    b.body.setBodyType(R.RigidBodyType.Dynamic, true); for (let i = 0; i < b.body.numColliders(); i++) b.body.collider(i).setSensor(false); b.body.setTranslation({ x: t.x, y: t.y, z: t.z }, true); b.body.setRotation({ x: b.q.x, y: b.q.y, z: b.q.z, w: b.q.w }, true);
    b.body.setLinvel({ x: v.x + fx * throwSpeed, y: v.y + (throwSpeed ? throwSpeed * 0.35 : 0), z: v.z + fz * throwSpeed }, true); b.body.setAngvel({ x: 0, y: 0, z: 0 }, true); b.body.wakeUp(); b.held = false; b.sleep = 0;
  }
  // throw: the carried thing leaves the hands forward and up (speed falls with mass)
  throwHeld(actor) {
    const st = this.state(actor), c = st.carrying; if (!c) return { ok: false, code: 'interact.none', msg: 'Not carrying anything.' };
    const e = this.entries.get(c.id), P = c.profile;
    if (!e.rt.liveBody) {   // small items without a rigid body fly ballistically, then land as world objects (the Item flips from held to world)
      const [fx, fz] = fwd(actor.yaw), sp = Math.max(4, 11 - P.mass * 0.9), v = actor.vel || { x: 0, y: 0, z: 0 }; (this.flying || (this.flying = new Map())).set(e.id, { e, v: new THREE.Vector3(v.x + fx * sp, sp * 0.35 + 1.5, v.z + fz * sp), spin: (Math.random() - 0.5) * 12, t: 0 });
      actor.speedMul = st.speed0; actor.carryPose = null; st.carrying = null; e.by = null; const it = this.a.economy && this.a.economy.items.get(e.id); if (it) it.throw();
      this.emit('thrown', { entity: c.id, actor: actor.id }); return { ok: true, msg: 'Thrown' };
    }
    this.dropBody(e, actor, Math.max(4, 11 - P.mass * 0.9)); actor.speedMul = st.speed0; actor.carryPose = null; st.carrying = null; e.by = null; this.refresh();
    this.emit('thrown', { entity: c.id, actor: actor.id }); return { ok: true, msg: 'Thrown' };
  }
  setWorld(e, x, y, z, yaw) { const o = e.obj; V.set(x, y, z); if (o.parent) o.parent.worldToLocal(V); o.position.copy(V); o.rotation.set(0, yaw, 0); o.updateMatrixWorld(true); const lb = e.rt.liveBody; if (lb && lb.body && lb.held) { lb.q.copy(o.quaternion); lb.cp.copy(o.position); lb.pp.copy(o.position); lb.cq.copy(o.quaternion); lb.pq.copy(o.quaternion); lb.body.setNextKinematicTranslation({ x: V.x, y: V.y, z: V.z }); lb.body.setNextKinematicRotation({ x: o.quaternion.x, y: o.quaternion.y, z: o.quaternion.z, w: o.quaternion.w }); } }
  release(actor) { const st = this.state(actor); if (st.seat) this.stand(actor); if (st.carrying) this.place(actor); }   // interruption: dying, being teleported, Stop

  // ---- fixed step: animate moving parts, keep carried things in the hands ----
  tick(dt) {
    this.t += dt; this.entries.forEach(e => { for (const aff of e.affs) { const T = TYPES[aff.type]; if (T && T.tick && e.moving) T.tick(this, e, aff, dt); } if (e.rt.setLevel) e.rt.setLevel(e.st.left); });
    for (const actor of this.touched) {
      const st = this.actors.get(actor), c = st && st.carrying; if (!c) continue; const e = this.entries.get(c.id), P = c.profile, [fx, fz] = fwd(actor.yaw);
      const side = P.hands === 1 ? -0.26 : 0, up = P.hands === 1 ? 1.0 : 1.12, out = P.out ?? (P.hands === 1 ? 0.28 : 0.5), rx = Math.cos(actor.yaw), rz = -Math.sin(actor.yaw);   // one hand: beside the hip; two hands: hugged at the chest
      const tx = actor.pos.x + fx * out + rx * side, ty = actor.pos.y + up - (P.height || 0.1), tz = actor.pos.z + fz * out + rz * side, k = 1 - Math.exp(-18 * dt);
      c.pos.x += (tx - c.pos.x) * k; c.pos.y += (ty - c.pos.y) * k; c.pos.z += (tz - c.pos.z) * k;
      this.setWorld(e, c.pos.x, c.furniture ? actor.pos.y : c.pos.y, c.pos.z, c.furniture ? actor.yaw + c.off : actor.yaw);   // the profile's `upright` flag is for tilt under physics (later); today every carried thing stays level
    }
    if (this.flying && this.flying.size) for (const [id, f] of this.flying) {
      f.t += dt; f.v.y -= 20 * dt; const o = f.e.obj, p = o.position; V.copy(p).addScaledVector(f.v, dt); const floor = this.surfaceY(V.x, V.z, V.y + 1.2, this.a.terrain.hAt(V.x, V.z), null) + 0.04;
      if (V.y <= floor) { if (f.v.y < -3 && f.t < 3) { V.y = floor; f.v.y *= -0.32; f.v.x *= 0.6; f.v.z *= 0.6; f.spin *= 0.5; } else { V.y = floor; this.setWorld(f.e, V.x, V.y, V.z, o.rotation.y); this.flying.delete(id); this.emit('landed', { entity: id, at: [+V.x.toFixed(2), +V.y.toFixed(2), +V.z.toFixed(2)] }); continue; } }
      this.setWorld(f.e, V.x, V.y, V.z, o.rotation.y + f.spin * dt);
    }
    // the on-screen prompt for the player
    const pl = this.a.player; if (pl && (this.a.driving || this.a.cinematic || (this.a.phone && this.a.phone.open) || (this.a.seats && this.a.seats.busy()))) { this.hint = null; this.showHint(null); } else if (pl) { const d = this.best(pl); this.hint = d || null; this.showHint(d); }
  }
  nameOf(d) { const r = this.a.entities.recs.get(d.entity); if (r && r.name) return ' · ' + r.name; return d.type === 'press' || d.type === 'speak' ? '' : ' · ' + d.entity.replace(/_\d+$/, '').replace(/^(interact|prop|pickup)[._]/, '').replace(/_/g, ' '); }
  showHint(d) {
    if (!this.el) { const el = this.el = document.createElement('div'); el.className = 'ix-hint'; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:9px 16px;border-radius:999px;font:600 13px/1 system-ui,sans-serif;color:#f4efe6;background:rgba(18,18,20,.62);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);pointer-events:none;transition:opacity .15s;opacity:0;z-index:30;white-space:nowrap'; document.body.appendChild(el); }
    const mv = d && d.type !== 'place' && this.entries.get(d.entity) && this.entries.get(d.entity).affs.some(a => a.type === 'move'); const txt = d ? (d.available ? (mv ? 'T  Move · ' : '') + `F  ${d.verb}${d.type === 'place' ? '' : this.nameOf(d)}` : d.reason) : ''; if (txt !== this.lastTxt) { this.el.textContent = txt; this.lastTxt = txt; } this.el.style.opacity = txt ? 1 : 0;
  }
  // Stop: give everything back exactly as authored
  dispose() {
    for (const actor of [...this.touched]) this.release(actor);
    this.entries.forEach(e => { if (e.rt.lift) { e.rt.lift.reset(); e.moving = false; e.by = null; } if (e.st.sleep) { e.st.sleep = null; } if (e.rt.liveBody || e.person) return; e.obj.position.copy(e.home.pos); e.obj.quaternion.copy(e.home.quat); e.st.angle = 0; e.st.open = !!(e.rec.state && e.rec.state.open); e.st.left = e.rec.state && e.rec.state.left != null ? e.rec.state.left : 1; const a = e.affs.find(x => x.type === 'open'); if (e.st.open && a) e.st.angle = (a.angle ?? 100) * D2R; this.applyVisual(e); e.moving = false; if (e.rt.moving) e.rt.moving = false; for (const af of e.affs) { const T = TYPES[af.type]; if (T && T.apply) T.apply(e, af); } });
    this.refresh(); this.entries.clear(); if (this.el) { this.el.remove(); this.el = null; }
  }
  describe() { const out = []; this.entries.forEach(e => out.push({ entity: e.id, affordances: e.affs.map(a => a.type), open: e.st.open, by: e.by, left: e.st.left })); return out; }
}
