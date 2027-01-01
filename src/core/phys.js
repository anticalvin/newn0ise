import { MATERIALS } from './physmaterials.js';
import { Impacts } from './impacts.js';
// Rapier physics for Core: a heightfield collider that mirrors the sculpted terrain, a kinematic character controller,
// dynamic boulders (balls) and static props. Rapier is the same lazy, pinned build the Studio simulation uses (src/sim.js),
// so it is only fetched when Core opens. Until it is ready (or if it cannot load) simlite.js keeps things walkable.
import RAPIER from '@dimforge/rapier3d-compat';   // vendored: bundled by tools/build.mjs, wasm embedded, no network
import { W, S, N } from './terrain.js';
import { clamp } from './util.js';

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const HALF = 0.5, RAD = 0.35, LOW_HALF = 0.12, FOOT = HALF + RAD;      // capsule: half-segment .5 + radius .35 = 1.7 m tall, centre .85 above the feet
const WATER_DRAG = 2.4, BUOY = 6.0;

let rapierP = null;
export function loadRapier() {
  return rapierP || (rapierP = RAPIER.init().then(() => RAPIER));
}

export const LEVEL_HALF = 500;
// Only solid things stop or push a body: without this flag the controller also collides with sensors, and a crate in the hands shoves its carrier along.
const SOLID = R => R.QueryFilterFlags.EXCLUDE_SENSORS;
const WALKS = (1 << 16) | 0xfff7;   // everything but the walls that only falling bodies feel (cage.js)
// a vector turned by a quaternion
const turn = (q, v) => { const x = 2 * (q.y * v.z - q.z * v.y), y = 2 * (q.z * v.x - q.x * v.z), z = 2 * (q.x * v.y - q.y * v.x); return { x: v.x + q.w * x + q.y * z - q.z * y, y: v.y + q.w * y + q.z * x - q.x * z, z: v.z + q.w * z + q.x * y - q.y * x }; };
export class Phys {
  constructor(app) {
    this.a = app; this.ready = false; this.failed = false; this.R = null; this.world = null; this.hf = null; this.hfRev = -1; this.hfAt = 0;
    this.static = []; this.actors = []; this.pre = []; this.post = []; this.afterStep = []; this.eq = null; this.falls = new Set(); this.impacts = new Impacts(this); this.splash = null; this.onImpact = null; this.stats = { bodies: 0 };
  }
  async init() {
    try {
      const R = this.R = await loadRapier(), a = this.a;
      this.world = new R.World({ x: 0, y: -9.81, z: 0 }); this.eq = new R.EventQueue(true);
      this.cameraProbe = new R.Ball(.15);
      this.buildHeightfield();
      this.cc = this.world.createCharacterController(0.02);
      this.cc.setUp({ x: 0, y: 1, z: 0 }); this.cc.enableAutostep(0.38, 0.18, true); this.cc.enableSnapToGround(0.4);
      this.cc.setMaxSlopeClimbAngle(56 * Math.PI / 180); this.cc.setMinSlopeSlideAngle(64 * Math.PI / 180);
      this.cc.setApplyImpulsesToDynamicBodies(true); this.cc.setCharacterMass(70);
      this.setProps(this.propDefs || []);
      a.boulders.items.forEach(b => this.addBoulder(b));
      a.boulders.phys = this; this.ready = true; this.actors.forEach(x => this.makeActorBody(x)); this.refreshQueries();
      return true;
    } catch (e) { this.failed = true; this.error = String(e && e.message || e); return false; }
  }
  // ray casts see new colliders only after the scene queries are rebuilt; do it right away instead of waiting for the next step
  refreshQueries() { try { if (this.world.updateSceneQueries) this.world.updateSceneQueries(); else this.world.step(); } catch (e) { /* the next step rebuilds them */ } }
  // ---- terrain ----
  buildHeightfield() {
    if (this.noHf) { if (this.hf) { this.world.removeCollider(this.hf, false); this.hf = null; } this.hfRev = this.a.terrain.rev; return; }   // diggable voxel ground owns the floor (voxel/ground.js)
    const R = this.R, T = this.a.terrain, h = new Float32Array(W * W);
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) h[z + x * W] = T.h[z * W + x];      // Rapier wants column-major: rows run along z, columns along x
    if (this.hf) this.world.removeCollider(this.hf, false);
    this.hf = this.world.createCollider(R.ColliderDesc.heightfield(N, N, h, { x: S, y: 1, z: S }).setFriction(0.9).setRestitution(0.1));
    // a level is a kilometre of floor, not a 256 m tile: four slabs carry on from the sculptable middle, so a car or a runner never drops off the edge of the grid
    for (const c of this.apron || []) this.world.removeCollider(c, false); this.apron = [];
    if (this.a.level) { const e = S / 2, r = LEVEL_HALF, w = (r - e) / 2; for (const [x, z, hx, hz] of [[e + w, 0, w, r], [-e - w, 0, w, r], [0, e + w, e, w], [0, -e - w, e, w]]) this.apron.push(this.world.createCollider(R.ColliderDesc.cuboid(hx, 2, hz).setTranslation(x, -2, z).setFriction(0.9).setRestitution(0.1))); }
    T.hb.set(T.h); this.hfRev = T.rev; this.hfAt = 0; if (this.ready) this.refreshQueries();
  }
  // called every frame: rebuilds the collider shortly after sculpting stops (a rebuild is ~66k heights, so not once per brush tick)
  syncTerrain(stroking) {
    if (!this.ready) return;
    const T = this.a.terrain;
    if (T.rev === this.hfRev) { this.hfAt = 0; return; }
    if (stroking) return;
    const now = performance.now(); if (!this.hfAt) { this.hfAt = now + 120; return; }
    if (now < this.hfAt) return;
    this.buildHeightfield(); this.wakeAll();
    // a heightfield has no volume: anything now below the new surface would fall through, so lift props (and actors, below) onto it
    for (const b of this.a.boulders.items) {
      if (!b.body) continue; const t = b.body.translation(), g = T.hAt(t.x, t.z), ext = b.ext || ((b.kind === 'boulder' || !b.kind) ? b.r : b.r * 1.05);
      if (t.y - ext < g - 0.02) { const y = g + ext + 0.02, v = b.body.linvel(); b.body.setTranslation({ x: t.x, y, z: t.z }, true); b.body.setLinvel({ x: v.x, y: Math.max(0, v.y), z: v.z }, true); if (b.cp) { b.cp.set(t.x, y, t.z); b.pp.copy(b.cp); } }
    }
    for (const a of this.actors) { const g = T.hAt(a.pos.x, a.pos.z); if (a.pos.y < g - 0.2) a.pos.y = g; }
  }
  setProps(defs) {
    this.propDefs = defs; if (!this.ready) return;
    const R = this.R, G = this.a.glass; this.static.forEach(c => this.world.removeCollider(c, false)); this.static = []; this.glassCols = new Map();
    for (const d of defs) {
      if (d.glass && G && G.isGone(d.glass)) continue;   // a pane that is already broken must not come back as an invisible wall
      // d.type: undefined/'box' = cuboid (h = half extents); 'cyl' (h[1] = half height, h[0] = radius); 'ball' (h[0] = radius); 'hull' (pts = flat [x,y,z...] in the collider's local frame)
      let desc = d.type === 'cyl' ? R.ColliderDesc.cylinder(d.h[1], d.h[0]) : d.type === 'ball' ? R.ColliderDesc.ball(d.h[0]) : d.type === 'hull' ? R.ColliderDesc.convexHull(new Float32Array(d.pts)) : R.ColliderDesc.cuboid(d.h[0], d.h[1], d.h[2]);
      if (!desc) continue; desc.setTranslation(d.c[0], d.c[1], d.c[2]).setFriction(0.8);
      if (d.q) desc.setRotation({ x: d.q[0], y: d.q[1], z: d.q[2], w: d.q[3] });
      const col = this.world.createCollider(desc); this.static.push(col);
      if (d.glass) { col.userData = { glass: d.glass }; col.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS); col.setContactForceEventThreshold(260); this.glassCols.set(d.glass, col); if (G) G.adopt(d.glass, col); }
    }
  }
  // a single extra static collider (level pieces and the like); remove it with removeStatic
  addStatic(desc) { return this.world.createCollider(desc); }
  removeStatic(c) { try { this.world.removeCollider(c, false); } catch (e) { /* already gone */ } }
  // camera boom: distance to the first fixed (non-dynamic, non-kinematic) collider along a ray, or null
  /** Height of the fixed surface under (x,z), looking down from `fromY` for at most `drop` metres: stairs, floors, roofs, paving, terrain colliders. null when nothing is there (callers fall back to the heightfield). */
  groundAt(x, z, fromY, drop = 1.6) { if (!this.ready) return null; const R = this.R, h = this.world.castRay(new R.Ray({ x, y: fromY, z }, { x: 0, y: -1, z: 0 }), drop, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC | R.QueryFilterFlags.EXCLUDE_SENSORS, WALKS); return h ? fromY - h.timeOfImpact : null; }
  castBoom(o, dx, dy, dz, max) { if (!this.ready) return null; const R = this.R, h = this.world.castRay(new R.Ray({ x: o.x, y: o.y, z: o.z }, { x: dx, y: dy, z: dz }), max, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC); return h ? h.timeOfImpact : null; }
  cameraClearance(origin, offset) {
    const flags = this.R.QueryFilterFlags.EXCLUDE_DYNAMIC | this.R.QueryFilterFlags.EXCLUDE_KINEMATIC | this.R.QueryFilterFlags.EXCLUDE_SENSORS;
    const hit = this.world.castShape(origin, IDENTITY, offset, this.cameraProbe, 0, 1, false, flags);
    return hit ? Math.max(0, hit.time_of_impact - .025) : 1;
  }
  // ---- dynamic props: boulder (ball), crate (cuboid), barrel (cylinder), all with explicit masses and CCD ----
  addBoulder(b) {
    const R = this.R, boul = b.kind === 'boulder' || !b.kind, body = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(b.p.x, b.p.y, b.p.z).setRotation({ x: b.q.x, y: b.q.y, z: b.q.z, w: b.q.w })
      .setLinearDamping(boul ? 0.05 : 0.12).setAngularDamping(boul ? 0.35 : 0.5).setCcdEnabled(b.ccd ?? true));
    let desc; const mass = b.mass || 45 * b.r ** 3;
    if (b.kind === 'model') desc = R.ColliderDesc.cuboid(b.h[0], b.h[1], b.h[2]).setFriction(0.8).setRestitution(0.1);
    else if (b.kind === 'crate') desc = R.ColliderDesc.cuboid(b.r, b.r, b.r).setFriction(0.8).setRestitution(0.12);
    else if (b.kind === 'barrel') desc = R.ColliderDesc.cylinder(b.r * 1.05, b.r * 0.78).setFriction(0.7).setRestitution(0.18);
    else desc = R.ColliderDesc.ball(b.r * 0.92).setFriction(0.9).setRestitution(0.16);
    const material = MATERIALS[b.material];
    if (material) desc.setFriction(material.friction).setRestitution(material.bounce)
      .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(1000);
    desc.setMass(mass);
    b.col = this.world.createCollider(desc, body);
    b.col.userData = { prop: b, material: b.material }; b.body = body; b.mass = mass; b.wasWet = false; b.lastSp = 0;
    if (b.cp) { b.cp.copy(b.p); b.pp.copy(b.p); b.cq.copy(b.q); b.pq.copy(b.q); }
  }
  removeBoulder(b) { if (b.body) { this.world.removeRigidBody(b.body); b.body = null; } }
  wakeAll() { this.a.boulders.items.forEach(b => b.body && b.body.wakeUp()); }
  // ---- actors: the player and every fighter share one kinematic capsule + the one CharacterController ----
  addActor(a, scale = 1) { a.footY = (a.isLow ? LOW_HALF + RAD : FOOT) * scale; a.fscale = scale; if (!this.actors.includes(a)) this.actors.push(a); if (this.ready) this.makeActorBody(a); }
  makeActorBody(a) {
    if (!this.ready || a.body) return; const R = this.R, sc = a.fscale || 1, h = (a.isLow ? LOW_HALF : HALF) * sc;
    a.footY = h + RAD * sc;
    a.body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(a.pos.x, a.pos.y + a.footY, a.pos.z));
    const desc = R.ColliderDesc.capsule(h, RAD * sc).setFriction(0)
      .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(700);
    a.col = this.world.createCollider(desc, a.body);
    a.col.userData = { actor: a, material: 'fabric' };
  }
  suspendActor(a) {
    if (a.body && this.world) this.world.removeRigidBody(a.body);
    a.body = a.col = null;
  }
  // crouching and sliding halve the capsule: the feet stay where they are and the head comes down, so a body really fits under what it looks like it fits under
  setActorLow(a, on) {
    const sc = a.fscale || 1, h = (on ? LOW_HALF : HALF) * sc;
    a.footY = h + RAD * sc;
    if (!a.col || !a.body) return;
    // A parent-relative collider offset does not update its world-space query
    // transform immediately. Changing shape and offset together leaves a stale
    // centre for the character controller; a crouch may fall through the floor,
    // briefly lose ground, then expand again. Anchor the *body centre* at the
    // actual feet instead. Keep both handles and collider settings intact.
    a.col.setHalfHeight(h);
    const centre = { x: a.pos.x, y: a.pos.y + a.footY, z: a.pos.z };
    a.body.setTranslation(centre, true);
    a.body.setNextKinematicTranslation(centre);
    this.world.propagateModifiedBodyPositionsToColliders();
    this.world.updateSceneQueries();
  }
  removeActor(a) {
    const i = this.actors.indexOf(a);
    if (i >= 0) this.actors.splice(i, 1);
    this.suspendActor(a);
  }
  // a.vel is a full velocity (gravity included). Updates a.pos and ground contact. Without Rapier it falls back to the sculpted ground plus decks (no solid props).
  moveActor(a, dt) {
    if (a.frozen) return;   // riding in a car: no controller movement, so the capsule never shoves the chassis
    const T = this.a.terrain;
    // Walking city pedestrians more than 9 m from the player (and all of sim tier 1+) follow the ground analytically: the character controller costs ~0.3 ms per actor per step and nobody can see the difference at 24 m+. They keep their collider so shots still hit.
    let cheap = false;
    if (a.cityLod && !a.isPlayer) { if (a.cityLod.tier >= 1) cheap = true; else if (a.state === 'free' && !a.fall) { const P = this.a.player; cheap = !!P && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) > 9; } }
    const led = !!a.guided && !a.fall && a.state === 'free' && a.vel.y <= 0;   // somebody on a route that already keeps clear of walls (the streamed world, rig.js): the pavement under them is all that matters
    if (led) cheap = true; else if (cheap && Math.abs(a.pos.y - T.hAt(a.pos.x, a.pos.z)) > 0.7) cheap = false;   // not on the terrain (a roof, a stair, a fall): the analytic ground would snap it down, so it gets the real controller
    if (!this.ready || !a.body || cheap) {
      a.wasGround = a.onGround; const nx = a.pos.x + a.vel.x * dt, nz = a.pos.z + a.vel.z * dt; a.pos.x = nx; a.pos.z = nz; a.pos.y += a.vel.y * dt;
      const g = led ? a.streetFloor(a.pos.x, a.pos.z) : a.groundAt ? a.groundAt(a.pos.x, a.pos.z) : T.hAt(a.pos.x, a.pos.z);   // (the no-Rapier fallback: flat ground only, even with voxel ground on)
      if (a.pos.y <= g + 0.01 || (a.onGround && g - a.pos.y < 0.75 && a.vel.y <= 0)) { a.pos.y = g; a.vel.y = 0; a.onGround = true; } else a.onGround = false;
      for (const c of a.circles || []) { const dx = a.pos.x - c.x, dz = a.pos.z - c.z, L = Math.hypot(dx, dz), m = c.r + 0.4; if (L < m && L > 1e-4) { a.pos.x = c.x + dx / L * m; a.pos.z = c.z + dz / L * m; } }
      if (cheap && a.body) a.body.setNextKinematicTranslation({ x: a.pos.x, y: a.pos.y + a.footY, z: a.pos.z });
      return;
    }
    const want = { x: a.vel.x * dt, y: a.vel.y * dt, z: a.vel.z * dt }, ride = a.onGround && a.vel.y <= 0 && this.pre.length && this.a.lv?.rt && !this.a.geo?.active ? this.rideOn(a) : null;
    if (ride) this.carry(a, ride); else if (a.ride) a.ride = null;
    const carried = a.soma?.move(this.cc, want, dt);
    if (!carried) {
      this.cc.computeColliderMovement(a.col, want, SOLID(this.R), WALKS);
      a.soma?.contacts(this.cc);
    }
    let m = carried || this.cc.computedMovement(), grounded = !!carried || this.cc.computedGrounded();
    // The controller's own auto-step needs a fair push, so at a stroll it stopped dead at a kerb. Feet blocked by something low: climb it at a natural rate.
    const wantH = Math.hypot(want.x, want.z);
    if (!carried && wantH > 2e-3 && a.vel.y <= 0 && (a.onGround || grounded) && Math.hypot(m.x, m.z) < wantH * 0.85) {
      const r = (RAD * (a.fscale || 1) + 0.09) / wantH, top = this.groundAt(a.pos.x + want.x * r, a.pos.z + want.z * r, a.pos.y + 0.42, 0.44), rise = top === null ? 0 : top - a.pos.y;
      if (rise > 0.015 && rise < 0.4) { this.cc.computeColliderMovement(a.col, { x: want.x, y: Math.min(rise + 0.03, dt * 2.4), z: want.z }, SOLID(this.R), WALKS); const up = this.cc.computedMovement(); if (up.y > 1e-3) { m = up; grounded = true; } }
    }
    if (ride && wantH < 1e-5) m = { x: 0, y: m.y, z: 0 };   // standing still on something that moves: only it moves you
    a.pos.x += m.x; a.pos.y += m.y; a.pos.z += m.z; a.wasGround = a.onGround;
    if (grounded && a.vel.y <= 0) { a.vel.y = 0; a.onGround = true; } else if (!grounded) a.onGround = false;
    if (a.vel.y > 0 && m.y < want.y - 1e-3) a.vel.y = 0;                       // bumped a ceiling
    const vg = this.a.voxelGround; if (vg && vg.active) { if (a.pos.y < -30) { a.pos.y = vg.service.heightAt(a.pos.x, a.pos.z) + 1; a.vel.y = 0; } }   // voxel ground has real colliders (tunnels and caves: no floor clamp), only a fall out of the world is caught
    else { const f = a.streetFloor?.(a.pos.x, a.pos.z), g = Number.isFinite(f) ? f : T.hAt(a.pos.x, a.pos.z);   /* somebody in a house has the floor of that house, not the hill over it */ if (a.pos.y < g - 0.6) { a.pos.y = g; a.vel.y = 0; } else if (Number.isFinite(f) && !a.isPlayer && !a.fall && !(a.swim > .01) && a.vel.y <= 0 && a.pos.y < g - 0.05) { a.pos.y = Math.min(g, a.pos.y + dt * 2.4); a.vel.y = 0; a.onGround = true; } }   // onto a kerb or a slab that has no collider of its own; and a safety net while the heightfield is rebuilding
    if (ride) this.stand(a, ride);
    a.body.setNextKinematicTranslation({ x: a.pos.x, y: a.pos.y + a.footY, z: a.pos.z });
  }
  // the moving thing under somebody's feet (a lift, a raft, a block a story moves), or null. MovingPlatform has its own stance (soma/response.js)
  rideOn(a) {
    const R = this.R, hit = this.world.castRay(new R.Ray({ x: a.pos.x, y: a.pos.y + 0.3, z: a.pos.z }, { x: 0, y: -1, z: 0 }), 0.75, true, undefined, undefined, a.col, a.body), b = hit && hit.collider.parent();
    return b && b.isKinematic() && !hit.collider.userData?.actor && !hit.collider.userData?.platform ? b : null;
  }
  // go where it goes. The spot somebody stands on is remembered on the thing itself, so nothing is lost when a step runs twice or is missed
  carry(a, b) {
    const r = a.ride; if (!r || r.b !== b) return; const c = b.translation(), q = b.rotation(), p = turn(q, r.l), dx = c.x + p.x - r.x, dy = c.y + p.y - r.y, dz = c.z + p.z - r.z; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 2) return;
    const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)), d = Math.atan2(Math.sin(yaw - r.yaw), Math.cos(yaw - r.yaw)); if (Math.abs(d) > 1e-5) a.yaw += d;
    // walls still stop a rider; the thing itself is left out, because touching it bends the controller's answer
    this.cc.computeColliderMovement(a.col, { x: dx, y: 0, z: dz }, SOLID(this.R), WALKS, h => h.parent() !== b); const m = this.cc.computedMovement();
    a.pos.x += m.x; a.pos.y += dy; a.pos.z += m.z; a.body.setTranslation({ x: a.pos.x, y: a.pos.y + a.footY, z: a.pos.z }, true); this.world.propagateModifiedBodyPositionsToColliders();
  }
  stand(a, b) { const c = b.translation(), q = b.rotation(), i = { x: -q.x, y: -q.y, z: -q.z, w: q.w }; a.ride = { b, x: a.pos.x, y: a.pos.y, z: a.pos.z, l: turn(i, { x: a.pos.x - c.x, y: a.pos.y - c.y, z: a.pos.z - c.z }), yaw: Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)) }; }
  teleport(a) { if (a && a.body) a.body.setTranslation({ x: a.pos.x, y: a.pos.y + a.footY, z: a.pos.z }, true); }
  // Vehicles are stiff, so they want 2 sub-steps; but only while one is awake near the player, being driven or under power (on one step the tyres of a car pulling away only spin). Parked cars do fine on one (checked every 15 steps).
  needSubsteps() {
    if (!this.pre.length) return false;
    if ((this._subChk = (this._subChk || 0) - 1) > 0) return this._subOn;
    this._subChk = 15; const p = this.a.player, cars = this.a.lv && this.a.lv.rt && this.a.lv.rt.cars; if (!cars || !p) return this._subOn = true;
    if (this.a.driving) return this._subOn = true;
    for (const c of cars) { if (!c.body || c.body.isSleeping()) continue; if (c.driven || c.ai || Math.abs(c.input.thr) > 0.05 || c.speed > 3 || Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 45) return this._subOn = true; }
    return this._subOn = this.pre.length > 0 && !cars.length;   // platforms and other hooks outside the car list keep the finer step
  }
  // ---- step ----
  step(dt, level) {
    if (!this.ready) return;
    const items = this.a.boulders.items;
    for (const b of items) {
      if (!b.body || b.held || b.body.isSleeping()) continue;
      const t = b.body.translation(), v = b.body.linvel(), ext = b.r, sub = clamp((level - (t.y - ext)) / (2 * ext), 0, 1), sp = Math.hypot(v.x, v.y, v.z);
      if (sub > 0) {
        const k = 1 - Math.min(0.9, sub * WATER_DRAG * dt), m = b.body.mass();
        b.body.setLinvel({ x: v.x * k, y: v.y * k + (b.kind === 'boulder' || !b.kind ? BUOY : BUOY * 1.35) * sub * dt, z: v.z * k }, true);
        if (!b.wasWet && sp > 1.8 && this.splash) this.splash(t.x, t.z, clamp(b.r * 0.9 + sp * 0.06, 0.5, 2.5));
        void m;
      }
      b.wasWet = sub > 0;
    }
    // vehicles are stiff (springs, tyres): run them at 2 sub-steps per frame; everything else keeps one world step per frame
    const subs = this.subs = this.needSubsteps() ? 2 : 1, h = dt / subs;
    for (this.sub = 0; this.sub < subs; this.sub++) { for (const f of this.pre) f(h); this.world.timestep = h; this.world.step(this.eq); this.impacts.collect(h); for (const f of this.afterStep) f(h); for (const f of this.post) f(h); }
    this.sub = 0;
    this.impacts.dispatch(dt);
    for (const b of items) {
      if (!b.body) continue; if (b.pp) { b.pp.copy(b.cp); b.pq.copy(b.cq); }
      let t = b.body.translation(); const q = b.body.rotation(), v = b.body.linvel(), sp = Math.hypot(v.x, v.y, v.z);
      if (!this.noHf) { const g = this.a.terrain.hAt(t.x, t.z), ext = b.ext || ((b.kind === 'boulder' || !b.kind) ? b.r : b.r * 1.05);   // safety net: a prop that tunnelled below the ground is put back on it
        const out = Math.abs(t.x) > 126 || Math.abs(t.z) > 126 || t.y < -25;   // thrown off the edge of the world, or fell below it
        if (out || t.y + ext < g - 0.3) { const x = clamp(t.x, -120, 120), z = clamp(t.z, -120, 120), gg = out ? this.a.terrain.hAt(x, z) : g; b.body.setTranslation({ x, y: gg + ext + 0.05, z }, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); t = b.body.translation(); if (b.cp) { b.cp.set(t.x, t.y, t.z); b.pp.copy(b.cp); } } }
      if (b.cp) { b.cp.set(t.x, t.y, t.z); b.cq.set(q.x, q.y, q.z, q.w); } else { b.p.set(t.x, t.y, t.z); b.q.set(q.x, q.y, q.z, q.w); }
      b.v.set(v.x, v.y, v.z); b.sp = sp;
      // a hard landing on dry ground kicks up grains
      if (this.onImpact) { const near = t.y - b.r - this.a.terrain.hAt(t.x, t.z) < 0.3; if (near && sp > 2.2 && (b.lastSp || 0) - sp > 1.4 && t.y > level + 0.1) this.onImpact(t.x, t.y - b.r, t.z, Math.min(14, (b.lastSp || 0) * 1.1), b); }
      b.lastSp = sp;
    }
  }
  // render: blend the last two fixed-step transforms so motion is smooth at any refresh rate
  interp(alpha) { if (!this.ready) return; for (const b of this.a.boulders.items) { if (!b.body || !b.cp) continue; b.p.lerpVectors(b.pp, b.cp, alpha); b.q.slerpQuaternions(b.pq, b.cq, alpha); } }
  // sample the physics surface straight down; used by the self-check
  castDown(x, z) {
    if (!this.ready) return null; const R = this.R, ray = new R.Ray({ x, y: 300, z }, { x: 0, y: -1, z: 0 });
    const pl = this.a.player, hit = this.world.castRay(ray, 700, true, undefined, undefined, undefined, pl && pl.body || undefined); return hit ? 300 - hit.timeOfImpact : null;
  }
}
