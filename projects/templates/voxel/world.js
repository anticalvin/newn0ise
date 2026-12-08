// Voxel terrain on the page: the Rust sparse SDF world (n0-scene/voxel.rs) plus its three.js meshes, Rapier trimesh colliders, distance streaming and undoable brushes.
// Rust owns the data and the meshing; this file owns the glue. Chunks are 16 samples of 0.5 m (8 m). Honest limits: meshing runs on the main thread with a per-frame budget,
// one level of detail (no seams to solve), streaming is a plain distance ring.
import * as THREE from 'three';
import { rust } from '../../../src/core/rustcore.js';

const PALETTE = [0x8a9276, 0x6a5d50, 0x55585d, 0xe4e4e4, 0x16181b, 0xa89a7c, 0x7a8591, 0x9c7a62];   // grass, soil, rock, white, black, sand, slate, clay: muted, no neon
export const OPS = { add: 0, dig: 1, paint: 2 }, SHAPES = { sphere: 0, box: 1, capsule: 2 };

export class VoxelTerrain {
  constructor({ scene, R, physics, seed = 7, level = 0, amp = 3, freq = 0.04, h = 0.5, radius = 3, budget = 4 }) {
    if (!rust.ok || !rust.Voxel) throw new Error('The voxel world needs WebAssembly (the Rust engine did not load: ' + (rust.error || 'unknown') + ')');
    this.v = new rust.Voxel(seed, level, amp, freq, h); this.h = h; this.cs = h * rust.Voxel.chunk_size(); this.scene = scene; this.R = R; this.phys = physics;
    this.group = new THREE.Group(); this.group.name = 'voxel'; scene.add(this.group);
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    this.chunks = new Map(); this.pending = new Set(); this.radius = radius; this.budget = budget; this.focus = [0, 0, 0]; this.stats = { meshed: 0, remeshed: 0, ms: 0, tris: 0 };
  }
  key(c) { return c[0] + ',' + c[1] + ',' + c[2]; }
  // ---- editing: every brush returns an undo entry for Core's one history stack ----
  brush(op, shape, { a, b = a, r = 1.5, k = 0, mat = 1 }) {
    const v = Float64Array.of(a[0], a[1], a[2], b[0], b[1], b[2], r, k), keys = this.v.brush_keys(shape, v), before = this.v.snapshot(keys);
    const n = this.v.brush(op, shape, v, mat); if (!n) return { n: 0 }; const after = this.v.snapshot(keys);
    const swap = bytes => () => { this.v.restore(bytes); this.collectDirty(); };
    this.collectDirty(); return { n, undo: swap(before), redo: swap(after) };
  }
  collectDirty() { const d = this.v.take_dirty(); for (let i = 0; i < d.length; i += 3) this.pending.add(this.key([d[i], d[i + 1], d[i + 2]])); }
  raycast(o, d, max = 60) { const t = this.v.raycast(o.x, o.y, o.z, d.x, d.y, d.z, max); return t < 0 ? null : { t, point: new THREE.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) }; }
  heightAt(x, z) { const r = this.v.raycast(x, 40, z, 0, -1, 0, 80); return r < 0 ? null : 40 - r; }
  // ---- meshing and colliders ----
  build(cx, cy, cz) {
    const k = cx + ',' + cy + ',' + cz, old = this.chunks.get(k); if (old) this.drop(k);
    const t0 = performance.now(), tris = this.v.mesh_chunk(cx, cy, cz); if (!tris) { this.stats.ms += performance.now() - t0; return false; }
    const pos = rust.f32(this.v.pos_ptr(), this.v.pos_len()).slice(), nrm = rust.f32(this.v.nrm_ptr(), this.v.pos_len()).slice(), idx = new Uint32Array(rust.mem.buffer, this.v.idx_ptr(), this.v.idx_len()).slice();
    const mats = rust.u8(this.v.mat_ptr(), pos.length / 3), col = new Float32Array(pos.length), c = new THREE.Color();
    for (let i = 0; i < mats.length; i++) { c.setHex(PALETTE[mats[i] % PALETTE.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = true; this.group.add(mesh);
    let collider = null; if (this.phys) { collider = this.phys.createCollider(this.R.ColliderDesc.trimesh(pos, idx).setFriction(1.0).setRestitution(0.05)); }
    this.chunks.set(k, { mesh, collider, tris }); this.stats.tris += tris; this.stats.ms += performance.now() - t0; return true;
  }
  drop(k) { const c = this.chunks.get(k); if (!c) return; this.group.remove(c.mesh); c.mesh.geometry.dispose(); if (c.collider && this.phys) this.phys.removeCollider(c.collider, false); this.stats.tris -= c.tris; this.chunks.delete(k); }
  // stream: remesh dirty chunks first (the edit the player just made), then fill the ring around the focus point, nearest first, within the per-frame budget
  update(focus, budget = this.budget) {
    this.focus = [Math.floor(focus.x / this.cs), Math.floor(focus.y / this.cs), Math.floor(focus.z / this.cs)];
    this.collectDirty(); let n = 0; const [fx, fy, fz] = this.focus, R = this.radius;
    for (const k of this.pending) { if (n >= budget * 2) break; const [x, y, z] = k.split(',').map(Number); this.pending.delete(k); this.build(x, y, z); this.stats.remeshed++; n++; }
    if (n < budget) {
      const want = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= R * R + 1) for (let dy = -2; dy <= 1; dy++) { const x = fx + dx, y = dy, z = fz + dz, k = x + ',' + y + ',' + z; if (!this.chunks.has(k) && !this.seen?.has(k)) want.push([dx * dx + dz * dz, x, y, z, k]); }
      want.sort((a, b) => a[0] - b[0]);
      this.seen ||= new Set();
      for (const [, x, y, z, k] of want) { if (n >= budget) break; this.seen.add(k); this.build(x, y, z); this.stats.meshed++; n++; }
    }
    for (const [k] of this.chunks) { const [x, , z] = k.split(',').map(Number); if (Math.abs(x - fx) > R + 2 || Math.abs(z - fz) > R + 2) { this.drop(k); this.seen && this.seen.delete(k); } }
    return n;
  }
  // mesh everything pending and in range now (tests and commands)
  flush() { let t = 0, n; do { n = this.update(this.focusPoint(), 64); t += n; } while (n > 0 && t < 4000); return t; }
  focusPoint() { return new THREE.Vector3((this.focus[0] + 0.5) * this.cs, 0, (this.focus[2] + 0.5) * this.cs); }
  save() { return this.v.save(); }
  load(bytes) { const n = this.v.load(bytes); for (const k of [...this.chunks.keys()]) this.drop(k); this.seen = new Set(); this.pending.clear(); this.collectDirty(); return n; }
  dispose() { for (const k of [...this.chunks.keys()]) this.drop(k); this.scene.remove(this.group); this.mat.dispose(); try { this.v.free(); } catch (_) { /* ignore */ } }
}
