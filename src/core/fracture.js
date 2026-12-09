// Destruction tier (b): Voronoi prefracture of props (used by the voxel template and by Core's Play runtime for Breakable level pieces). A prop is one intact box; hitting it asks the Rust fracturer (n0-scene fracture.rs) for convex pieces, which become pooled
// Rapier bodies with convex-hull colliders. Debris sleeps, shrinks away after a few seconds asleep, and the oldest goes first when the pool is full. Every break is undoable:
// undo removes the pieces and puts the intact prop back.
import * as THREE from 'three';
import { rust } from './rustcore.js';
import { GRP_DEBRIS } from './vehicle.js';
import { stream } from './rng.js';
const RND = stream('core/fracture');

export const PROP_KINDS = {   // colour of the outer faces, density (kg/m3), pieces by default
  concrete: { color: 0xb9bcc0, density: 600, count: 22 }, brick: { color: 0xa86a52, density: 450, count: 30 }, wood: { color: 0xb8925f, density: 250, count: 16 }, glass: { color: 0xa9d4e6, density: 300, count: 36 },
};
const BUDGET = { debris: 140, sleepSecs: 3.5, fadeSecs: 0.6, maxLife: 40 };

export class Props {
  constructor({ scene, R, world, terrain }) {
    this.scene = scene; this.R = R; this.world = world; this.terrain = terrain; this.items = []; this.debris = []; this.nextId = 1; this.stats = { spawned: 0, broken: 0, pieces: 0, despawned: 0, reused: 0 };
    this.group = new THREE.Group(); scene.add(this.group); this.free = []; this.mats = {};
    this.inner = new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.95, flatShading: true });
  }
  mat(kind) { return this.mats[kind] || (this.mats[kind] = new THREE.MeshStandardMaterial({ color: (PROP_KINDS[kind] || PROP_KINDS.concrete).color, roughness: 0.85, flatShading: true })); }
  /** A static box prop standing on the ground at (x, z). size = [w, h, d]; yaw in radians. */
  spawn({ at, size = [3, 2, 0.5], kind = 'concrete', yaw = 0, count, seed }) {
    const R = this.R, k = PROP_KINDS[kind] || PROP_KINDS.concrete, id = this.nextId++, h = size.map(s => s / 2);
    const y = at[1] ?? ((this.terrain.heightAt(at[0], at[2]) ?? 0) + h[1] - 0.02), pos = new THREE.Vector3(at[0], y, at[2]), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), this.mat(kind)); mesh.position.copy(pos); mesh.quaternion.copy(q); this.group.add(mesh);
    const col = this.world.createCollider(R.ColliderDesc.cuboid(h[0], h[1], h[2]).setTranslation(pos.x, pos.y, pos.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setFriction(0.8).setCollisionGroups(0x0001_ffff));
    const it = { id, kind, size, h, pos, q, mesh, col, broken: false, count: count || k.count, seed: seed ?? id * 7919, pieces: [] }; this.items.push(it); this.stats.spawned++; return it;
  }
  get(id) { return this.items.find(i => i.id === id); }
  /** Closest intact prop whose box contains (or is within `pad` of) the world point. */
  near(p, pad = 0) { let best = null, bd = Infinity; const v = new THREE.Vector3(); for (const it of this.items) { if (it.broken) continue; v.copy(p).sub(it.pos).applyQuaternion(it.q.clone().invert()); const dx = Math.max(Math.abs(v.x) - it.h[0], 0), dy = Math.max(Math.abs(v.y) - it.h[1], 0), dz = Math.max(Math.abs(v.z) - it.h[2], 0), d = Math.hypot(dx, dy, dz); if (d <= pad && d < bd) { bd = d; best = it; } } return best; }
  raycast(ray, max = 70) { let best = null, bd = max; const inv = new THREE.Matrix4(), r = new THREE.Ray(), box = new THREE.Box3(), hit = new THREE.Vector3(); for (const it of this.items) { if (it.broken) continue; inv.compose(it.pos, it.q, new THREE.Vector3(1, 1, 1)).invert(); r.copy(ray).applyMatrix4(inv); box.min.set(-it.h[0], -it.h[1], -it.h[2]); box.max.set(it.h[0], it.h[1], it.h[2]); if (r.intersectBox(box, hit)) { const d = hit.applyMatrix4(inv.invert()).distanceTo(ray.origin); if (d < bd) { bd = d; best = { it, dist: d, point: hit.clone() }; } } } return best; }

  /** Break a prop. `at` is the world impact point, `dir` the push direction (unit), `power` a speed in m/s the pieces fly outward at. Returns the piece count (0 if nothing broke). */
  break(it, at, dir, power = 6) {
    if (it.broken) return 0; const R = this.R, k = PROP_KINDS[it.kind] || PROP_KINDS.concrete;
    const local = new THREE.Vector3().copy(at).sub(it.pos).applyQuaternion(it.q.clone().invert());
    const enc = rust.fractureBox(it.h[0], it.h[1], it.h[2], it.count, it.seed, local.x, local.y, local.z); let o = 1; const np = enc[0]; const mat = this.mat(it.kind); const made = [];
    for (let p = 0; p < np; p++) {
      const cx = enc[o], cy = enc[o + 1], cz = enc[o + 2], vol = enc[o + 3], nh = enc[o + 4], nv = enc[o + 5], ni = enc[o + 6]; o += 7;
      const hull = enc.slice(o, o + nh * 3); o += nh * 3; const verts = enc.slice(o, o + nv * 7); o += nv * 7; const idx = new Uint32Array(ni); for (let i = 0; i < ni; i++) idx[i] = enc[o + i]; o += ni;
      const wp = new THREE.Vector3(cx, cy, cz).applyQuaternion(it.q).add(it.pos), d = this.piece(wp, it.q, hull, verts, idx, vol * k.density, mat, it.kind); if (!d) continue;
      const out = new THREE.Vector3().copy(wp).sub(at); const dist = Math.max(0.3, out.length()); out.normalize().multiplyScalar(power * 0.45 / (1 + dist * 0.4)).addScaledVector(dir, power * 0.55 * Math.max(0.2, 1 - dist / (Math.max(...it.size) * 1.2)));
      d.body.setLinvel({ x: out.x, y: out.y + power * 0.12, z: out.z }, true); d.body.setAngvel({ x: (RND() - 0.5) * power * 0.6, y: (RND() - 0.5) * power * 0.6, z: (RND() - 0.5) * power * 0.6 }, true); d.item = it.id; made.push(d);
    }
    if (!made.length) return 0;
    it.broken = true; it.pieces = made; it.mesh.visible = false; this.world.removeCollider(it.col, true); it.col = null; this.stats.broken++; this.stats.pieces += made.length; this.trim(); return made.length;
  }
  piece(wp, q, hull, verts, idx, mass, mat, kind) {
    const R = this.R, g = new THREE.BufferGeometry(), n = verts.length / 7, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3), base = new THREE.Color((PROP_KINDS[kind] || PROP_KINDS.concrete).color), inner = new THREE.Color(0x55585d);
    for (let i = 0; i < n; i++) { pos.set(verts.subarray(i * 7, i * 7 + 3), i * 3); nrm.set(verts.subarray(i * 7 + 3, i * 7 + 6), i * 3); const c = verts[i * 7 + 6] > 0.5 ? base : inner; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, this.pieceMat || (this.pieceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }))); m.castShadow = false; this.group.add(m);
    let body = this.free.pop(); if (body) this.stats.reused++;
    if (!body) body = this.world.createRigidBody(this.R.RigidBodyDesc.dynamic().setCcdEnabled(true).setLinearDamping(0.05).setAngularDamping(0.25)); else { body.setEnabled(true); }
    body.setTranslation({ x: wp.x, y: wp.y, z: wp.z }, true); body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); body.wakeUp();
    const desc = R.ColliderDesc.convexHull(hull); if (!desc) { this.group.remove(m); g.dispose(); this.free.push(body); return null; }
    const col2 = this.world.createCollider(desc.setMass(Math.max(0.05, mass)).setFriction(0.75).setRestitution(0.15).setCollisionGroups(GRP_DEBRIS), body);
    const d = { body, col: col2, mesh: m, sleepT: 0, age: 0, fade: 0, item: 0, dead: false }; this.debris.push(d); return d;
  }
  kill(d) { if (d.dead) return; d.dead = true; try { this.world.removeCollider(d.col, false); } catch (e) { /* gone */ } d.body.setEnabled(false); this.free.push(d.body); this.group.remove(d.mesh); d.mesh.geometry.dispose(); this.stats.despawned++; }
  trim() { while (this.debris.filter(d => !d.dead).length > BUDGET.debris) { const d = this.debris.find(x => !x.dead && x.fade === 0); if (!d) break; d.fade = 0.001; d.sleepT = BUDGET.sleepSecs; } }
  /** Put a broken prop back (undo): drop its pieces, restore the box. */
  restore(it) { if (!it.broken) return; for (const d of it.pieces) { if (!d.dead) this.kill(d); } this.debris = this.debris.filter(d => !d.dead); it.pieces = []; it.broken = false; it.mesh.visible = true; const R = this.R; it.col = this.world.createCollider(R.ColliderDesc.cuboid(it.h[0], it.h[1], it.h[2]).setTranslation(it.pos.x, it.pos.y, it.pos.z).setRotation({ x: it.q.x, y: it.q.y, z: it.q.z, w: it.q.w }).setFriction(0.8).setCollisionGroups(0x0001_ffff)); this.stats.broken--; }
  remove(it) { this.restore(it); if (it.col) this.world.removeCollider(it.col, false); this.group.remove(it.mesh); it.mesh.geometry.dispose(); this.items = this.items.filter(i => i !== it); }
  update(dt) {
    this.tick = (this.tick || 0) + 1;
    for (const d of this.debris) {
      if (d.dead) continue; d.age += dt; const t = d.body.translation(), r = d.body.rotation(); d.mesh.position.set(t.x, t.y, t.z); d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      if (d.fade === 0 && (this.tick + d.body.handle) % 30 === 0) { const gy = this.terrain.heightAt(t.x, t.z); if (gy !== null && gy !== undefined && t.y < gy - 3) d.fade = 0.001; }   // fell out of the loaded ground
      if (d.body.isSleeping()) d.sleepT += dt; else if (d.fade === 0) d.sleepT = 0;
      if (d.sleepT > BUDGET.sleepSecs || d.age > BUDGET.maxLife || t.y < -60) { if (d.fade === 0) d.fade = 0.001; }
      if (d.fade > 0) { d.fade += dt; const s = Math.max(0, 1 - d.fade / BUDGET.fadeSecs); d.mesh.scale.setScalar(s); if (s <= 0) this.kill(d); }
    }
    if (this.debris.length > 64 && this.debris.some(d => d.dead)) this.debris = this.debris.filter(d => !d.dead);
  }
  live() { return this.debris.filter(d => !d.dead).length; }
  sleeping() { return this.debris.filter(d => !d.dead && d.body.isSleeping()).length; }
  dispose() { for (const d of this.debris) this.kill(d); this.scene.remove(this.group); }
}
