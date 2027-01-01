import * as THREE from 'three';
import { SomaRig, bodyDef } from './rig.js';
import { Limp, REACH, STOPS } from './limp.js';

// Standing actors use the controller. A hard impact temporarily trades one capsule
// for a bounded number of articulated bodies in the same Rapier world.
const MAX_FALLS = 8;
const PARTS = (4 << 16) | 0xffff;   // a body is solid to itself and to the next one: an arm lies on the chest and not in it, and two people who go down end up on top of each other
const TOP = 13, SPIN = 24;   // the fastest a part of a falling body may go (m/s, rad/s)
const forward = new THREE.Vector3(0, 0, 1);
const pos = new THREE.Vector3(), axis = new THREE.Vector3(), inv = new THREE.Quaternion();
const STEP = [
  ['pelvis', c => c.body], ['torso', c => c.chest], ['head', c => c.headG],
  ['upperArmR', c => c.armR.up], ['forearmR', c => c.armR.lo],
  ['upperArmL', c => c.armL.up], ['forearmL', c => c.armL.lo],
  ['thighR', c => c.legR.up], ['shinR', c => c.legR.lo], ['footR', c => c.legR.end],
  ['thighL', c => c.legL.up], ['shinL', c => c.legL.lo], ['footL', c => c.legL.end],
];

export function startPhysicalFall(actor, direction, speed, opts = {}) {
  const ph = actor.app.phys;
  if (!ph.ready || !actor.col || actor.fall) return false;
  if (ph.falls.size >= MAX_FALLS) {   // the oldest body that is not the player's gives way: it lies down the scripted way
    const old = [...ph.falls].filter(x => !x.isPlayer && x !== actor).sort((a, b) => b.stateT - a.stateT)[0];
    if (!old) return false; const was = old.state; old.clearFall(); if (was === 'dead') old.state = 'dead'; else old.state = 'down';
  }
  if (!actor.isPlayer && actor.pos.distanceToSquared(actor.app.player.pos) > 42 ** 2) return false;
  const character = actor.character;
  const facing = actor.yaw;
  const d = bodyDef({ height: 1.65 * actor.scale, mass: (actor.soma?.profile.mass ?? 70) * actor.scale ** 3, arms: true });
  const rig = new SomaRig(ph.R, ph.world, d, actor.pos.toArray(), facing, { collisionGroups: PARTS, damping: 1.1, sleep: true, reach: STOPS, solid: true });
  actor.col.setEnabled(false);
  ph.falls.add(actor);
  for (const body of Object.values(rig.parts)) body.enableCcd(true);   // a thin wall stops a hard throw
  /* it starts from exactly how they stood: the same bones, in the same place */
  character.root.updateMatrixWorld(true); const turns = {}; for (const [name, bone] of STEP) turns[name] = bone(character).getWorldQuaternion(new THREE.Quaternion());
  { const at = character.body.getWorldPosition(new THREE.Vector3()); if (at.distanceTo(actor.pos) < 2.2) rig.pose(at, turns.pelvis, turns, REACH); }
  for (const body of Object.values(rig.parts)) body.setLinvel({
    x: direction.x * speed + actor.vel.x * .8,
    y: Math.min(2, speed * .18) + Math.max(0, actor.vel.y) * .35,
    z: direction.z * speed + actor.vel.z * .8,
  }, true);

  const headroom = .58 * d.height;
  rig.parts.torso.applyTorqueImpulse({ x: direction.z * speed * 1.9, y: 0, z: -direction.x * speed * 1.9 }, true);
  const targets = rig.target;
  for (const [name, bone] of STEP) {
    if (name === 'pelvis') continue;
    // Match the current pose briefly while momentum carries through the torso.
    targets[name] = turns[name];
  }
  const part = opts.point ? nearest(rig, opts.point) : opts.dead ? 'torso' : '';
  if (opts.point && opts.impulse) pushRagdoll(actor, opts.point, opts.dir || direction, opts.impulse, rig);
  const limp = new Limp(rig, { dead: !!opts.dead, part }), arms = n => /Arm|forearm/.test(n) ? 1 : 0;   // how this one goes down is decided here, once
  const bracing = dt => {
    tame(rig);
    if (limp.t < 1.4) rig.drive(dt, n => limp.strength(n));                                       // each part holds the pose it had until its strength goes
    if (actor.soma && !opts.dead && actor.stateT > .1 && actor.stateT < .75) actor.soma.protect(rig, dt, arms);   // awake: hands out towards the ground
    limp.step(dt);
  };
  ph.pre.push(bracing);
  actor.fall = { rig, limp, bracing, headroom, facing, dead: !!opts.dead, rest: actor.isPlayer ? .9 : 1.35 + Math.random() * 1.3 };   // rest: nobody bounces straight back up
  actor.state = opts.dead ? 'dead' : 'down';
  actor.stateT = 0;
  actor.blocking = false;
  actor.onGround = false;
  actor.speed = actor.vf = actor.vs = 0;
  return true;
}

// A limb that starts inside a wall or a table is pushed out by the solver, sometimes at hundreds of metres a second, and takes the person with it. Nothing a body does is that fast.
export function tame(rig) {
  const p = rig.parts.pelvis.translation();
  for (const b of Object.values(rig.parts)) {
    const v = b.linvel(), w = b.angvel(), s = Math.hypot(v.x, v.y, v.z), r = Math.hypot(w.x, w.y, w.z);
    if (!(s < TOP)) { const k = Number.isFinite(s) ? TOP / s : 0; b.setLinvel({ x: k && v.x * k, y: k && v.y * k, z: k && v.z * k }, true); }
    if (!(r < SPIN)) { const k = Number.isFinite(r) ? SPIN / r : 0; b.setAngvel({ x: k && w.x * k, y: k && w.y * k, z: k && w.z * k }, true); }
    const t = b.translation(), d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z);
    if (d > 1.7) { const k = .6 / d; b.setTranslation({ x: p.x + (t.x - p.x) * k, y: p.y + (t.y - p.y) * k, z: p.z + (t.z - p.z) * k }, true); b.setLinvel(rig.parts.pelvis.linvel(), true); }
  }
}

// the whole body, moved in one piece (back to the side of a wall it came from): what drove it that way is spent
export function shiftFall(actor, dx, dz) { const rig = actor.fall?.rig; if (!rig) return false; const L = Math.hypot(dx, dz) || 1, x = dx / L, z = dz / L; for (const b of Object.values(rig.parts)) { const t = b.translation(), v = b.linvel(), k = Math.min(0, v.x * x + v.z * z); b.setTranslation({ x: t.x + dx, y: t.y, z: t.z + dz }, true); b.setLinvel({ x: v.x - k * x, y: v.y, z: v.z - k * z }, true); } return true; }

function nearest(rig, p) { let best = '', bd = 9; for (const [n, b] of Object.entries(rig.parts)) { const t = b.translation(), d = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z); if (d < bd) { bd = d; best = n; } } return best; }
// the blow itself: an impulse at the contact point, on the body part nearest to it (a punch to the head turns the head, a shot to the leg takes the leg)
export function pushRagdoll(actor, point, dir, impulse, rig = actor.fall && actor.fall.rig) {
  if (!rig) return false; const best = rig.parts[nearest(rig, point)]; if (actor.fall?.limp) actor.fall.limp.idle = 0;
  const k = Math.min(impulse, 70 * actor.scale ** 3 * 9) * .5; if (!best) return false;
  best.applyImpulseAtPoint({ x: dir.x * k, y: (dir.y || 0) * k + k * .12, z: dir.z * k }, { x: point.x, y: point.y, z: point.z }, true); return true;
}

export function tickPhysicalFall(actor, dt) {
  const { rig, headroom } = actor.fall, ph = actor.app.phys;
  actor.stateT += dt; tame(rig);
  const center = rig.parts.pelvis.translation(), v = rig.parts.pelvis.linvel();
  const floor = actor.soma?.floor(center) ?? ph.groundAt(center.x, center.z, center.y + .12, 3);
  // safety net: a body that got below the ground (a huge frame step, a world that was rebuilt under it) is lifted back onto it instead of falling forever
  if (floor == null) { const vg = actor.app.voxelGround, own = actor.streetFloor?.(center.x, center.z), th = vg && vg.active ? null : Number.isFinite(own) ? own : actor.app.terrain.hAt(center.x, center.z); if (th != null && center.y < th - 1.2) { const up = th + .4 - center.y; for (const b of Object.values(rig.parts)) { const t = b.translation(); b.setTranslation({ x: t.x, y: t.y + up, z: t.z }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); } } }
  actor.pos.set(center.x, Math.max(floor ?? -80, center.y - headroom), center.z);
  actor.vel.set(v.x, v.y, v.z);
  const still = Math.hypot(v.x, v.y, v.z) < .75;
  if (!actor.fall.dead && actor.downFor > 3 && actor.stateT > 1.5) actor.fall.limp.stir(dt);   // hurt, and awake
  if (actor.fall.dead) { if (!actor.isPlayer && actor.stateT > 150 || center.y < -70) { clearPhysicalFall(actor); if (!actor.isPlayer) actor.state = 'dead'; } }   // a body stays a body until it respawns
  else if (floor != null && center.y - floor < .7 * actor.scale && actor.stateT >= Math.max(actor.fall.rest, actor.downFor || 0) && (still || actor.stateT > actor.fall.rest + 1.6)) {
    actor.downFor = 0;
    const torso = rig.q('torso');
    const front = axis.copy(forward).applyQuaternion(torso);
    const faceDown = front.y < -.35;
    const head = rig.p('head').sub(rig.p('pelvis'));
    // Face-down landings rise toward the feet after bringing the knees under the body.
    const yaw = Math.hypot(head.x, head.z) > .1 ? Math.atan2(head.x, head.z) + (faceDown ? 0 : Math.PI) : actor.fall.facing;
    actor.pos.y = floor + .02;
    actor.prev.copy(actor.pos);
    actor.yaw = actor.prevYaw = yaw;
    actor.state = 'getup';
    actor.stateT = 0;
    actor.recoveryPose = faceDown ? 'getupFront' : 'getup';
    actor.onGround = true;
    actor.vel.set(0, 0, 0);
    clearPhysicalFall(actor);
    ph.teleport(actor);
    ph.refreshQueries();
  } else if (actor.stateT > 5 + (actor.downFor || 0) || center.y < -70) {
    clearPhysicalFall(actor);
    if (actor.isPlayer && actor.app.geo?.active) {   // in the open world you get up where you fell, never at the island's start point
      const g = actor.app.geo; actor.pos.y = g.groundAt(actor.pos.x + g.origin.x, actor.pos.z + g.origin.z); actor.prev.copy(actor.pos); actor.vel.set(0, 0, 0); actor.state = 'getup'; actor.stateT = 0; actor.recoveryPose = 'getup'; actor.onGround = true; ph.teleport(actor);
    } else if (actor.isPlayer) actor.respawn(...actor.app.spawn);
    else {
      actor.pos.set(actor.prev.x, actor.groundAt(actor.prev.x, actor.prev.z), actor.prev.z);
      actor.vel.set(0, 0, 0);
      actor.state = 'free';
      ph.teleport(actor);
    }
  }
}

// The fitted mesh is not exactly the same shape as its physical proxy. Keep
// visible skin and clothing on the mapped ground, without moving the bodies.
// Cache a sparse set of rest-space surface extrema per dominant skin bone.
const supportSamples = new WeakMap(), supportPoint = new THREE.Vector3();
function skinSamples(geo) {
  let result = supportSamples.get(geo); if (result) return result;
  const p = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const groups = new Map(), stride = Math.max(1, Math.floor(p.count / 1500));
  for (let i = 0; i < p.count; i += stride) {
    let bone = 0;
    if (si && sw) { const w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)]; bone = [si.getX(i), si.getY(i), si.getZ(i), si.getW(i)][w.indexOf(Math.max(...w))]; }
    let g = groups.get(bone); if (!g) groups.set(bone, g = { lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity], a: [], b: [] });
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    for (let j = 0; j < 3; j++) { if (v[j] < g.lo[j]) { g.lo[j] = v[j]; g.a[j] = i; } if (v[j] > g.hi[j]) { g.hi[j] = v[j]; g.b[j] = i; } }
  }
  result = [...new Set([...groups.values()].flatMap(g => [...g.a, ...g.b]))];
  supportSamples.set(geo, result); return result;
}
function supportFittedSkin(actor) {
  const c = actor.character, group = c.model?.group, floor = actor.streetFloor;
  if (!c.model?.rigged || !group || !floor) return;
  c.root.updateMatrixWorld(true); let lift = 0, samples = 0;
  group.traverseVisible(m => {
    if (!m.isSkinnedMesh || !m.geometry.attributes.position) return;
    for (const i of skinSamples(m.geometry)) {
      samples++; m.getVertexPosition(i, supportPoint).applyMatrix4(m.matrixWorld);
      const h = floor(supportPoint.x, supportPoint.z);
      if (Number.isFinite(h)) lift = Math.max(lift, h - supportPoint.y + .012);
    }
  });
  // No snap to another storey or distant surface; the physical rig owns position.
  lift = Math.min(.45, lift); c.root.position.y += lift; c.root.updateMatrixWorld(true);
  actor.fall.visualLift = lift; actor.fall.visualSamples = samples;
}

export function renderPhysicalFall(actor) {
  // Nobody is walking: without this the foot planner's last weight held a dressed character's hips at standing height, and the body lay in the air.
  actor.character.gaitLegW = 0;
  const { rig } = actor.fall, c = actor.character;
  c.root.position.copy(actor.rpos);
  c.root.rotation.set(0, actor.ryaw, 0);
  c.root.updateMatrixWorld(true);
  c.body.position.copy(c.root.worldToLocal(pos.copy(rig.parts.pelvis.translation())));
  for (const [name, bone] of STEP) {
    const object = bone(c);
    const parent = object.parent.getWorldQuaternion(inv).invert();
    object.quaternion.copy(parent.multiply(rig.q(name)));
    object.updateMatrixWorld();
  }
  c.model?.sync();
  supportFittedSkin(actor);
}

export function clearPhysicalFall(actor) {
  if (!actor.fall) return;
  const ph = actor.app.phys, { rig, bracing } = actor.fall;
  const index = ph.pre.indexOf(bracing);
  if (index >= 0) ph.pre.splice(index, 1);
  ph.falls.delete(actor);
  // Getting up turns the person round to the way they lie. Say where the body is in that new frame, or it spins and jumps in the first frame on its way up.
  const last = rig.q('pelvis'), lie = rig.p('pelvis'), turned = actor.state === 'getup';
  // Carry the visible contact into the get-up spring, not an underground pose.
  if (turned) lie.y += actor.fall.visualLift || 0;
  rig.dispose(); actor.fall = null;
  if (turned) { const r = actor.character.root, b = actor.character.body; r.position.copy(actor.pos); r.rotation.set(0, actor.yaw, 0); r.updateMatrixWorld(true); b.position.copy(r.worldToLocal(lie)); b.quaternion.copy(r.getWorldQuaternion(inv).invert().multiply(last)); actor.rpos.copy(actor.pos); actor.ryaw = actor.yaw; }
  actor.col?.setEnabled(true);
  // The last physical pose is carried into the animation spring.
  const c = actor.character, p = c.body.position;
  c.cur.set([c.body.rotation.x, c.body.rotation.y, c.body.rotation.z, p.x, p.y - .96, p.z]);
  for (let i = 2; i < c.nodes.length; i++) {
    const r = c.nodes[i].rotation;
    c.cur.set([r.x, r.y, r.z], i * 3);
  }
  c.vel.fill(0);
}
