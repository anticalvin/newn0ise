// Breakable glass: every `glass`, `window` and `windowlit` box a district compiles (boxbatch.js) is a pane. A bullet, a punch, a car or a thrown body breaks the
// part of the pane it hit: a hole opens at the impact point, the rest of the pane stays as smaller panes (each one breakable again), the collider of a solid pane
// is replaced by colliders for the remaining pieces (no phantom wall in the hole) and the broken part becomes physical shards.
// Shards are one pooled InstancedMesh with a hard cap (96 on phones, 220 elsewhere). The nearest 24 are small Rapier bodies that land on floors, props and bodies;
// the rest fall ballistically and stop on the first fixed surface. Nothing is allocated per hit once the pools exist.
import { media, COARSE } from './media.js';
import * as THREE from 'three';
import { GRP_DEBRIS } from './vehicle.js';
import { stream } from './rng.js';
const RND = stream('core/glass');

const BODY_SHARDS = 24, MIN_SIDE = 0.14, MAX_PANES = 192;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const M4 = new THREE.Matrix4(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), IDQ = new THREE.Quaternion();
const V0 = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const lowTier = () => media(COARSE).matches || typeof innerWidth === 'number' && innerWidth < 700;

// pane = { id, src, mat, mesh, slot, c:[x,y,z] (local centre), h:[hx,hy,hz] (local half size), t: thin axis 0|1|2, solid, col, dead, from }
export class GlassField {
  constructor(app) {
    this.a = app; this.sources = new Set(); this.byId = new Map(); this.gone = new Set(); this.nextId = 1e6; this.stats = { broken: 0, holes: 0, shards: 0, sounds: 0, last: 0 };
    this.cap = lowTier() ? 96 : 220; this.free = []; this.live = 0; this.ready = false; this.unsub = null; this.cd = 0;
  }
  // ---- registration (called by the district runtime) ----
  register(object, panes) {
    if (!panes || !panes.length) return null;
    const src = { object, panes: [], extra: new Map(), center: new THREE.Vector3(), r: 0, inv: new THREE.Matrix4(), invAt: -1 }, box = new THREE.Box3();
    for (const p of panes) {
      const b = { id: p.id, src, mat: p.mat, mesh: p.mesh, slot: p.slot, c: p.c.slice(), h: p.h.slice(), solid: !!p.solid, col: null, dead: false, from: null };
      b.t = b.h[0] <= b.h[1] && b.h[0] <= b.h[2] ? 0 : b.h[1] <= b.h[2] ? 1 : 2;
      src.panes.push(b); this.byId.set(b.id, b); box.expandByPoint(P3.set(b.c[0] - b.h[0], b.c[1] - b.h[1], b.c[2] - b.h[2])); box.expandByPoint(P3.set(b.c[0] + b.h[0], b.c[1] + b.h[1], b.c[2] + b.h[2]));
    }
    box.getCenter(src.center); src.r = box.getSize(P3).length() * 0.5 + 0.2; this.sources.add(src); this.grabColliders(src); return src;
  }
  unregister(object) {
    for (const s of [...this.sources]) if (s.object === object) { for (const p of s.panes) { if (p.col && p.from) { try { this.a.phys.world.removeCollider(p.col, false); } catch (e) { /* gone */ } } this.byId.delete(p.id); } for (const m of s.extra.values()) { m.mesh.removeFromParent(); m.mesh.dispose(); } this.sources.delete(s); }
  }
  // colliders are created by phys.setProps; it reports each glass collider here so a pane can drop its own
  grabColliders(src) { const ph = this.a.phys; if (!ph || !ph.glassCols) return; for (const p of src.panes) { const c = ph.glassCols.get(p.id); if (c) p.col = c; } }
  adopt(id, collider) { const p = this.byId.get(id); if (p && !p.dead) p.col = collider; }
  isGone(id) { return this.gone.has(id); }
  count() { let n = 0; for (const s of this.sources) for (const p of s.panes) if (!p.dead) n++; return n; }
  init() {
    if (this.ready) return; const R = this.a.phys.R; if (!R) return; this.ready = true;
    this.initShards();
    this.unsub = this.a.phys.impacts.on(pair => this.contact(pair));
  }

  // ---- queries ----
  worldBox(p, out) { const m = p.src.object.matrixWorld; out.center.set(p.c[0], p.c[1], p.c[2]).applyMatrix4(m); return out; }
  /** Nearest pane hit by a ray (origin o, unit direction d) within `max` metres: { pane, t, point } or null. */
  ray(o, d, max = 60) {
    let best = null, bt = max; const inv = M4, lo = V0, ld = V1;
    for (const s of this.sources) {
      const obj = s.object; if (!obj.parent && obj !== this.a.scene) continue; const mw = obj.matrixWorld;
      P3.copy(s.center).applyMatrix4(mw); const rr = s.r;   // districts are rigidly placed (scale 1)
      V2.copy(P3).sub(o); const tc = V2.dot(d); if (tc < -rr || tc > max + rr || V2.lengthSq() - tc * tc > rr * rr) continue;
      inv.copy(mw).invert(); lo.copy(o).applyMatrix4(inv); ld.copy(d).transformDirection(inv);
      for (const p of s.panes) {
        if (p.dead) continue; const tn = this.slab(lo, ld, p); if (tn !== null && tn < bt && tn >= 0) { bt = tn; best = p; }
      }
    }
    if (!best) return null; const point = o.clone().addScaledVector(d, bt); return { pane: best, t: bt, point };
  }
  slab(lo, ld, p) {   // ray (local) against the pane's local box; returns the entry distance in the ray's own units (local dir is unit-ish: object scale is 1 for districts)
    let t0 = -1e9, t1 = 1e9; const O = [lo.x, lo.y, lo.z], D = [ld.x, ld.y, ld.z];
    for (let i = 0; i < 3; i++) { const lo2 = p.c[i] - p.h[i] - 0.01, hi2 = p.c[i] + p.h[i] + 0.01; if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo2 || O[i] > hi2) return null; continue; } let a = (lo2 - O[i]) / D[i], b = (hi2 - O[i]) / D[i]; if (a > b) [a, b] = [b, a]; if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return null; }
    return t1 < 0 ? null : Math.max(0, t0);
  }
  /** Panes near a world point (for a punch or a body): the closest pane within `reach` of p. */
  near(p, reach = 0.6) {
    let best = null, bd = reach; const inv = M4, lp = V0;
    for (const s of this.sources) {
      const mw = s.object.matrixWorld; P3.copy(s.center).applyMatrix4(mw); if (P3.distanceTo(p) > s.r + reach + 0.5) continue;
      inv.copy(mw).invert(); lp.copy(p).applyMatrix4(inv);
      for (const q of s.panes) { if (q.dead) continue; const dx = Math.max(Math.abs(lp.x - q.c[0]) - q.h[0], 0), dy = Math.max(Math.abs(lp.y - q.c[1]) - q.h[1], 0), dz = Math.max(Math.abs(lp.z - q.c[2]) - q.h[2], 0), d = Math.hypot(dx, dy, dz); if (d < bd) { bd = d; best = q; } }
    }
    return best;
  }

  // ---- breaking ----
  /** Break the part of a pane around world point `at`. power: hole half size in metres (0.2 bullet, 0.4 punch, 99 whole pane). dir: world direction the force travels. Returns the number of shards made. */
  breakAt(pane, at, dir, power = 0.22, speed = 4) {
    if (!pane || pane.dead) return 0; const src = pane.src, mw = src.object.matrixWorld;
    const lp = V0.copy(at).applyMatrix4(M4.copy(mw).invert()), t = pane.t, u = (t + 1) % 3, v = (t + 2) % 3;
    const hu = pane.h[u], hv = pane.h[v], whole = power >= Math.max(hu, hv) * 0.9 || Math.min(hu, hv) < MIN_SIDE * 1.4 || Math.max(hu, hv) < 0.5;
    // hole rectangle in the pane's plane, kept inside the pane
    const R = whole ? 1e3 : power * (0.85 + RND() * 0.4), cu = clampTo(lp.getComponent(u), pane.c[u] - hu + Math.min(R, hu), pane.c[u] + hu - Math.min(R, hu)), cv = clampTo(lp.getComponent(v), pane.c[v] - hv + Math.min(R, hv), pane.c[v] + hv - Math.min(R, hv));
    const u0 = Math.max(pane.c[u] - hu, cu - R), u1 = Math.min(pane.c[u] + hu, cu + R), v0 = Math.max(pane.c[v] - hv, cv - R), v1 = Math.min(pane.c[v] + hv, cv + R);
    // shards: the hole's area, in world space
    const area = (u1 - u0) * (v1 - v0), count = Math.round(Math.min(46, Math.max(8, 14 + area * 22)) * (lowTier() ? 0.55 : 1));
    this.killPane(pane); if (src.onBreak) src.onBreak(pane);
    if (!whole) {
      const rest = [[pane.c[u] - hu, u0, pane.c[v] - hv, pane.c[v] + hv], [u1, pane.c[u] + hu, pane.c[v] - hv, pane.c[v] + hv], [u0, u1, pane.c[v] - hv, v0], [u0, u1, v1, pane.c[v] + hv]];
      for (const [a0, a1, b0, b1] of rest) {
        if (a1 - a0 < MIN_SIDE || b1 - b0 < MIN_SIDE) continue; const c = pane.c.slice(), h = pane.h.slice(); c[u] = (a0 + a1) / 2; h[u] = (a1 - a0) / 2; c[v] = (b0 + b1) / 2; h[v] = (b1 - b0) / 2; this.addPane(pane, c, h);
      }
      this.stats.holes++;
    }
    const ctr = new THREE.Vector3(); ctr.setComponent(t, pane.c[t]); ctr.setComponent(u, (u0 + u1) / 2); ctr.setComponent(v, (v0 + v1) / 2); ctr.applyMatrix4(mw);
    const n = whole ? this.burst(ctr, dir, speed, count, hu, hv, mw, t, u, v, pane) : this.burst(ctr, dir, speed, count, (u1 - u0) / 2, (v1 - v0) / 2, mw, t, u, v, pane);
    this.stats.broken++; this.stats.shards += n; this.sound(ctr, Math.min(1, 0.45 + area * 0.5)); this.a.phys && this.a.phys.refreshQueries();
    if (this.a.events) this.a.events.emit('glass.broken', { at: ctr.toArray(), whole, shards: n });
    return n;
  }
  killPane(p) {
    p.dead = true; this.gone.add(p.id); p.mesh.setMatrixAt(p.slot, ZERO); p.mesh.instanceMatrix.needsUpdate = true;
    if (p.col) { try { this.a.phys.world.removeCollider(p.col, true); } catch (e) { /* gone */ } p.col = null; }
  }
  addPane(from, c, h) {
    const src = from.src; let ex = src.extra.get(from.mat); const tmpl = from.mesh;
    if (!ex) { const im = new THREE.InstancedMesh(tmpl.geometry, tmpl.material, MAX_PANES); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.name = 'glassrest:' + from.mat; for (let i = 0; i < MAX_PANES; i++) im.setMatrixAt(i, ZERO); tmpl.parent && tmpl.parent.add(im); ex = { mesh: im, n: 0 }; src.extra.set(from.mat, ex); }
    if (ex.n >= MAX_PANES) return null;
    const slot = ex.n++; ex.mesh.count = ex.n; ex.mesh.setMatrixAt(slot, M4.compose(P3.set(c[0], c[1], c[2]), IDQ, S3.set(h[0] * 2, h[1] * 2, h[2] * 2))); ex.mesh.instanceMatrix.needsUpdate = true;
    const p = { id: this.nextId++, src, mat: from.mat, mesh: ex.mesh, slot, c, h, t: from.t, solid: from.solid, col: null, dead: false, from: from.id };
    src.panes.push(p); this.byId.set(p.id, p);
    if (p.solid && this.a.phys && this.a.phys.ready) { const R = this.a.phys.R, w = src.object.matrixWorld, wp = new THREE.Vector3(...c).applyMatrix4(w), q = new THREE.Quaternion().setFromRotationMatrix(M4.extractRotation(w)), sc = new THREE.Vector3().setFromMatrixScale(w);
      const d = R.ColliderDesc.cuboid(Math.max(.01, h[0] * sc.x), Math.max(.01, h[1] * sc.y), Math.max(.01, h[2] * sc.z)).setTranslation(wp.x, wp.y, wp.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setFriction(0.5);
      p.col = this.a.phys.world.createCollider(d); p.col.userData = { glass: p.id }; p.col.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS); p.col.setContactForceEventThreshold(260); }
    return p;
  }

  // ---- shards (one InstancedMesh; the first BODY_SHARDS are Rapier bodies) ----
  initShards() {
    if (this.mesh) return; const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, -0.35, 0.5, 0, -0.2, 0.05, 0, 0.55]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    const mat = new THREE.MeshStandardMaterial({ color: 0xcfe6ee, roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, emissive: 0x2a3c44, emissiveIntensity: 0.4 });
    const im = new THREE.InstancedMesh(g, mat, this.cap); im.count = this.cap; im.frustumCulled = false; im.name = 'glass:shards'; im.castShadow = false; this.mesh = im; this.a.scene.add(im);
    this.sh = Array.from({ length: this.cap }, (_, i) => ({ on: false, age: 0, life: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, s: 0.1, body: null, col: null, body_i: i < BODY_SHARDS, rest: 0 }));
    for (let i = 0; i < this.cap; i++) im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true; this.cursor = 0;
  }
  burst(ctr, dir, speed, count, hu, hv, mw, t, u, v, pane) {
    this.initShards(); if (!this.mesh) return 0; let made = 0; const w = pane.src.object.matrixWorld, nrm = V2.set(0, 0, 0); nrm.setComponent(t, 1); nrm.transformDirection(w);
    const side = dir && dir.dot(nrm) < 0 ? -1 : 1, push = dir ? V1.copy(dir).normalize() : V1.copy(nrm).multiplyScalar(side);
    for (let i = 0; i < count; i++) {
      const s = this.take(); if (!s) break; const du = (RND() * 2 - 1) * hu, dv = (RND() * 2 - 1) * hv;
      // offset from the hole centre: (du along u, dv along v) rotated into the world
      V0.set(0, 0, 0); V0.setComponent(u, du); V0.setComponent(v, dv); V0.applyMatrix4(M4.extractRotation(w));
      s.on = true; s.age = 0; s.life = 5 + RND() * 4; s.x = ctr.x + V0.x; s.y = ctr.y + V0.y; s.z = ctr.z + V0.z; s.s = 0.07 + RND() * 0.16; s.rest = 0;
      const sp = speed * (0.4 + RND() * 0.8); s.vx = push.x * sp + (RND() - 0.5) * 2.2; s.vy = push.y * sp + RND() * 1.6; s.vz = push.z * sp + (RND() - 0.5) * 2.2;
      s.rx = RND() * 6.28; s.ry = RND() * 6.28; s.rz = RND() * 6.28; s.wx = (RND() - 0.5) * 14; s.wy = (RND() - 0.5) * 14; s.wz = (RND() - 0.5) * 14;
      if (s.body_i) this.attachBody(s); made++;
    }
    return made;
  }
  take() {   // a free slot, else recycle the oldest (the cap is hard)
    let best = null; for (let k = 0; k < this.cap; k++) { const s = this.sh[(this.cursor + k) % this.cap]; if (!s.on) { this.cursor = (this.cursor + k + 1) % this.cap; return this.reset(s); } if (!best || s.age > best.age) best = s; }
    return best ? this.reset(best) : null;
  }
  reset(s) { this.releaseBody(s); return s; }
  attachBody(s) {
    const ph = this.a.phys; if (!ph.ready) { s.body = null; return; } const R = ph.R;
    if (!s.body) { s.body = ph.world.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(0.15).setAngularDamping(0.6).setCanSleep(true)); s.col = ph.world.createCollider(R.ColliderDesc.cuboid(0.07, 0.012, 0.07).setMass(0.012).setFriction(0.55).setRestitution(0.35).setCollisionGroups(GRP_DEBRIS), s.body); }
    s.body.setEnabled(true); s.body.setTranslation({ x: s.x, y: s.y, z: s.z }, true); Q4.setFromEuler(E4.set(s.rx, s.ry, s.rz)); s.body.setRotation({ x: Q4.x, y: Q4.y, z: Q4.z, w: Q4.w }, true);
    s.body.setLinvel({ x: s.vx, y: s.vy, z: s.vz }, true); s.body.setAngvel({ x: s.wx, y: s.wy, z: s.wz }, true); s.body.wakeUp(); s.body.userData = { glassShard: true };
  }
  releaseBody(s) { if (s.body) s.body.setEnabled(false); }
  step(dt) {
    if (!this.ready) { if (this.a.phys && this.a.phys.ready) this.init(); return; }
    this.cd = Math.max(0, this.cd - dt); if (!this.mesh) return; let any = false; const ph = this.a.phys, T = this.a.terrain;
    for (let i = 0; i < this.cap; i++) {
      const s = this.sh[i]; if (!s.on) continue; any = true; s.age += dt;
      if (s.body && s.body.isEnabled()) { const p = s.body.translation(), r = s.body.rotation(); s.x = p.x; s.y = p.y; s.z = p.z; Q4.set(r.x, r.y, r.z, r.w); s.rest = s.body.isSleeping() ? s.rest + dt : 0; if (p.y < -40) s.age = s.life; }
      else {
        s.vy -= 9.81 * dt; s.vx *= 1 - dt * 0.4; s.vz *= 1 - dt * 0.4; const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt, nz = s.z + s.vz * dt;
        let gy = null; if (s.vy < 0 && ph && ph.ready) gy = ph.groundAt(nx, nz, s.y + 0.25, Math.max(0.3, -s.vy * dt + 0.4)); if (gy == null && s.vy < 0 && T && ny < T.hAt(nx, nz) + 0.01) gy = T.hAt(nx, nz);
        if (gy != null && ny <= gy + 0.02) { s.y = gy + 0.015; s.vy = Math.abs(s.vy) > 1.6 ? -s.vy * 0.25 : 0; s.vx *= 0.5; s.vz *= 0.5; s.wx *= 0.4; s.wy *= 0.4; s.wz *= 0.4; if (s.vy === 0) s.rest += dt; s.x = nx; s.z = nz; } else { s.x = nx; s.y = ny; s.z = nz; s.rest = 0; }
        s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt; Q4.setFromEuler(E4.set(s.rx, s.ry, s.rz));
      }
      const fade = s.age > s.life || s.rest > 2.5 ? Math.max(0, 1 - (Math.max(s.age - s.life, s.rest - 2.5)) / 0.7) : 1;
      if (fade <= 0) { s.on = false; this.releaseBody(s); this.mesh.setMatrixAt(i, ZERO); continue; }
      this.mesh.setMatrixAt(i, M4.compose(P3.set(s.x, s.y, s.z), Q4, S3.setScalar(s.s * fade)));
    }
    this.live = this.sh.reduce((n, s) => n + (s.on ? 1 : 0), 0); if (any || this.dirty) { this.mesh.instanceMatrix.needsUpdate = true; this.dirty = any; }
  }
  sound(at, vol) { const fx = this.a.fx; if (!fx) return; this.stats.sounds++; this.stats.last = performance.now(); fx.play('glass', vol, at); if (this.cd <= 0) { this.cd = 0.05; fx.play('glass2', vol * 0.6, at); } }

  // ---- ways in ----
  /** A bullet: breaks every pane along the ray before the first solid that is not glass; returns the distance to the first non-glass hit (or max). */
  shoot(o, d, max, power = 0.22) {
    const ph = this.a.phys; let wall = max;   // first thing that is not glass (a decorative window sits ~4 cm in front of its wall, so allow that much)
    if (ph && ph.ready) { const h = ph.world.castRay(new ph.R.Ray({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z }), max, true, ph.R.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, undefined, undefined, c => !(c.userData && c.userData.glass)); if (h) wall = h.timeOfImpact; }
    let used = 0, n = 0; const from = o.clone();
    for (let k = 0; k < 3; k++) {
      const h = this.ray(from, d, Math.min(max, wall + 0.12) - used); if (!h) break; this.breakAt(h.pane, h.point, d, power, 6); n++; used += h.t + 0.02; from.copy(h.point).addScaledVector(d, 0.02);
    }
    return n;
  }
  /** A punch or kick: the pane in front of the striker. */
  melee(att, def, handPos) {
    const p = this.near(handPos, 0.5); if (!p) return false; V1.set(Math.sin(att.yaw), 0, Math.cos(att.yaw)); return !!this.breakAt(p, handPos, V1, /foot/.test(def.limb) ? 0.55 : 0.4, 3.5);
  }
  contact(pair) {
    const a = pair.a, b = pair.b, ga = a.userData && a.userData.glass, gb = b.userData && b.userData.glass; if (!ga && !gb) return; const g = ga ? a : b, o = ga ? b : a, pane = this.byId.get(g.userData.glass);
    if (!pane || pane.dead) return; const body = o.parent(); if (!body || !body.isDynamic() || (o.userData && o.userData.glassShard)) return;
    const mass = body.mass(), sp = Math.hypot(body.linvel().x, body.linvel().y, body.linvel().z), need = 55 + mass * 0.4; if (pair.impulse < need && pair.peak < need) return;
    const pt = pair.point ? V0.set(pair.point.x, pair.point.y, pair.point.z) : this.worldBox(pane, { center: V0 }).center, dir = pair.direction ? V1.set(pair.direction.x, pair.direction.y, pair.direction.z).normalize() : V1.set(0, 0, 1);
    this.breakAt(pane, pt.clone(), dir.clone(), Math.min(1.2, 0.3 + sp * 0.06 + mass * 0.003), Math.max(2, Math.min(9, sp * 0.5)));
  }
  /** A car's windscreen: crack or knock out the glass of a vehicle at a world point. */
  car(car, at, dir, power = 0.5) {
    const m = car && car.model; if (!m || !m.glass) return false; const gl = m.glass; car.glassHits = (car.glassHits || 0) + power;
    if (!gl.userData.cracked) { gl.userData.cracked = true; gl.userData.base = { o: gl.opacity, c: gl.color.getHex() }; gl.map = crackTexture(); gl.needsUpdate = true; }
    const k = Math.min(1, car.glassHits / 1.6); gl.opacity = 0.72 - k * 0.38; gl.color.setHex(0x0e1a20).lerp(new THREE.Color(0x9fb8c0), k * 0.5);
    this.initShards(); this.burst(at.clone(), dir, 3, Math.round((lowTier() ? 5 : 11) * (0.5 + power)), 0.25, 0.25, car.model.root.matrixWorld, 1, 0, 2, { src: { object: car.model.root } });
    this.sound(at, 0.8); this.stats.broken++; return true;
  }
  state() { return { panes: this.count(), live: this.live, cap: this.cap, ...this.stats }; }
  dispose() { this.unsub && this.unsub(); this.sources.clear(); this.byId.clear(); if (this.mesh) { this.mesh.removeFromParent(); this.mesh.dispose(); this.mesh = null; } for (const s of this.sh || []) if (s.body) { try { this.a.phys.world.removeRigidBody(s.body); } catch (e) { /* gone */ } } this.sh = null; this.ready = false; }
}
const clampTo = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));
let crack = null;
function crackTexture() {
  if (crack) return crack; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(60,70,80,.9)'; g.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) { const cx = 40 + RND() * 176, cy = 40 + RND() * 176; for (let r = 0; r < 11; r++) { const a = r / 11 * 6.283 + RND() * 0.4; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 5; s++) { const l = 14 + RND() * 30; x += Math.cos(a + (RND() - 0.5) * 0.6) * l; y += Math.sin(a + (RND() - 0.5) * 0.6) * l; g.lineTo(x, y); } g.stroke(); } }
  crack = new THREE.CanvasTexture(c); crack.colorSpace = THREE.SRGBColorSpace; return crack;
}
export default GlassField;
