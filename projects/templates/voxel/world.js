// Voxel terrain on the page: the Rust sparse SDF world (n0-scene/voxel.rs) plus its three.js meshes, Rapier trimesh colliders, distance streaming and undoable brushes.
// Rust owns the data and the meshing; this file owns the glue. Chunks are 16 samples of 0.5 m (8 m). Honest limits: meshing runs on the main thread with a per-frame budget,
// one level of detail (no seams to solve), streaming is a plain distance ring.
import * as THREE from 'three';
import { rust } from '../../../src/core/rustcore.js';

const PALETTE = [0x8a9276, 0x6a5d50, 0x55585d, 0xe4e4e4, 0x16181b, 0xa89a7c, 0x7a8591, 0x9c7a62];   // grass, soil, rock, white, black, sand, slate, clay: muted, no neon
export const OPS = { add: 0, dig: 1, paint: 2 }, SHAPES = { sphere: 0, box: 1, capsule: 2 };

// Far field: nested square rings of a coarse height grid (cell 2, 4, 8, 16 m; 48 cells across) around the focus, heights from the same base field the voxel ring was cut from.
// Each level snaps to its own cell size and only refills when it moves a cell; the cells under the voxel ring (level 0) or under the finer level are left out of the index buffer.
// Edits are not shown out here (it is the original ground), no colliders.
class FarField {
  constructor(vox, scene, levels = 4, n = 48) {
    this.vox = vox; this.n = n; this.group = new THREE.Group(); this.group.name = 'voxel-far'; scene.add(this.group); this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    this.lv = []; for (let i = 0; i < levels; i++) {
      const cell = 2 * (1 << i), g = new THREE.BufferGeometry(), V = (n + 1) * (n + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(n * n * 6), 1)); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.group.add(m); this.lv.push({ cell, g, m, cx: NaN, cz: NaN, tris: 0 });
    }
    this.fill = new THREE.Color(PALETTE[0]); this.rock = new THREE.Color(PALETTE[2]); this.stats = { refills: 0, ms: 0 };
  }
  update(focus, holeR) {
    const n = this.n, t0 = performance.now();
    this.lv.forEach((L, i) => {
      const snap = L.cell * 2, cx = Math.round(focus.x / snap) * snap, cz = Math.round(focus.z / snap) * snap; if (cx === L.cx && cz === L.cz) return; L.cx = cx; L.cz = cz;
      const x0 = cx - n * L.cell / 2, z0 = cz - n * L.cell / 2, h = this.vox.v.far_heights(x0, z0, L.cell, n + 1), pos = L.g.attributes.position.array, nrm = L.g.attributes.normal.array, col = L.g.attributes.color.array, W = n + 1, c = new THREE.Color();
      for (let j = 0; j < W; j++) for (let k = 0; k < W; k++) {
        const q = j * W + k, y = h[q] - (i === 0 ? 0.2 : 0.2 + 0.1 * i); pos[q * 3] = x0 + k * L.cell; pos[q * 3 + 1] = y; pos[q * 3 + 2] = z0 + j * L.cell;
        const hl = h[j * W + Math.max(0, k - 1)], hr = h[j * W + Math.min(n, k + 1)], hd = h[Math.max(0, j - 1) * W + k], hu = h[Math.min(n, j + 1) * W + k], dx = hr - hl, dz = hu - hd, l = Math.hypot(dx, 2 * L.cell, dz) || 1;
        nrm[q * 3] = -dx / l; nrm[q * 3 + 1] = 2 * L.cell / l; nrm[q * 3 + 2] = -dz / l; c.copy(this.fill).lerp(this.rock, Math.min(1, Math.max(0, (Math.abs(dx) + Math.abs(dz)) / (2 * L.cell) * 1.4 - 0.15)));
        col[q * 3] = c.r; col[q * 3 + 1] = c.g; col[q * 3 + 2] = c.b;
      }
      const idx = L.g.index.array; let t = 0; const prev = i > 0 ? this.lv[i - 1] : null;
      for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
        const mx = x0 + (k + 0.5) * L.cell, mz = z0 + (j + 0.5) * L.cell;
        if (i === 0 ? Math.hypot(mx - focus.x, mz - focus.z) < holeR : (prev && Math.abs(mx - prev.cx) < n * prev.cell / 2 - 0.01 && Math.abs(mz - prev.cz) < n * prev.cell / 2 - 0.01)) continue;
        const a = j * W + k, b = a + 1, d = a + W, e = d + 1; idx[t++] = a; idx[t++] = d; idx[t++] = b; idx[t++] = b; idx[t++] = d; idx[t++] = e;
      }
      L.g.setDrawRange(0, t); L.g.index.needsUpdate = true; L.g.attributes.position.needsUpdate = true; L.g.attributes.normal.needsUpdate = true; L.g.attributes.color.needsUpdate = true; L.tris = t / 3; this.stats.refills++;
    });
    this.stats.ms += performance.now() - t0;
  }
  get tris() { return this.lv.reduce((s, l) => s + l.tris, 0); }
  dispose() { for (const L of this.lv) L.g.dispose(); this.mat.dispose(); this.group.parent && this.group.parent.remove(this.group); }
}

export class VoxelTerrain {
  constructor({ scene, R, physics, seed = 7, level = 0, amp = 3, freq = 0.04, h = 0.5, radius = 3, budget = 4, useWorker = true, far = true }) {
    if (!rust.ok || !rust.Voxel) throw new Error('The voxel world needs WebAssembly (the Rust engine did not load: ' + (rust.error || 'unknown') + ')');
    this.v = new rust.Voxel(seed, level, amp, freq, h); this.h = h; this.cs = h * rust.Voxel.chunk_size(); this.scene = scene; this.R = R; this.phys = physics;
    this.group = new THREE.Group(); this.group.name = 'voxel'; scene.add(this.group);
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    this.args = [seed, level, amp, freq, h]; this.ver = new Map(); this.inflight = new Set(); this.stats = { meshed: 0, remeshed: 0, ms: 0, tris: 0, worker: 0 }; this.worker = null; this.workerReady = false; this.useWorker = useWorker && typeof Worker !== 'undefined';
    if (this.useWorker) this.startWorker();
    this.far = far ? new FarField(this, scene) : null; this.chunks = new Map(); this.pending = new Set(); this.radius = radius; this.budget = budget; this.focus = [0, 0, 0];
  }
  startWorker() {
    try {
      const w = this.worker = new Worker(new URL('voxelworker.js', rust.engineURL), { type: 'module' });
      w.onmessage = e => { const m = e.data; if (m.t === 'ready') this.workerReady = true; else if (m.t === 'error') { console.warn('voxel worker:', m.msg); this.stopWorker(); } else if (m.t === 'mesh') this.onMesh(m); };
      w.onerror = () => this.stopWorker(); w.postMessage({ t: 'init', args: this.args });
    } catch (e) { this.worker = null; this.useWorker = false; }
  }
  stopWorker() { if (this.worker) this.worker.terminate(); this.worker = null; this.workerReady = false; this.useWorker = false; this.inflight.clear(); }
  post(m) { if (this.worker) this.worker.postMessage(m); }
  bump(k) { this.ver.set(k, (this.ver.get(k) || 0) + 1); this.inflight.delete(k); }
  // a worker mesh arrives: apply it only if nothing newer was asked for or built since
  onMesh(m) {
    this.inflight.delete(m.key); if ((this.ver.get(m.key) || 0) !== m.ver) return;
    const [cx, cy, cz] = m.key.split(',').map(Number); this.stats.worker++; this.drop(m.key); if (m.tris) this.attach(m.key, m.pos, m.nrm, m.mat, m.idx, m.tris);
  }
  key(c) { return c[0] + ',' + c[1] + ',' + c[2]; }
  // ---- editing: every brush returns an undo entry for Core's one history stack ----
  brush(op, shape, { a, b = a, r = 1.5, k = 0, mat = 1 }) {
    const v = Float64Array.of(a[0], a[1], a[2], b[0], b[1], b[2], r, k), keys = this.v.brush_keys(shape, v), before = this.v.snapshot(keys);
    const n = this.v.brush(op, shape, v, mat); if (!n) return { n: 0 }; this.post({ t: 'brush', op, shape, v, mat }); const after = this.v.snapshot(keys);
    const swap = bytes => () => { this.v.restore(bytes); this.post({ t: 'restore', bytes }); this.collectDirty(); };
    this.collectDirty(); return { n, undo: swap(before), redo: swap(after) };
  }
  collectDirty() { const d = this.v.take_dirty(); for (let i = 0; i < d.length; i += 3) { const k = this.key([d[i], d[i + 1], d[i + 2]]); this.pending.add(k); this.bump(k); } }
  raycast(o, d, max = 60) { const t = this.v.raycast(o.x, o.y, o.z, d.x, d.y, d.z, max); return t < 0 ? null : { t, point: new THREE.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t) }; }
  heightAt(x, z) { const r = this.v.raycast(x, 40, z, 0, -1, 0, 80); return r < 0 ? null : 40 - r; }
  // ---- meshing and colliders ----
  build(cx, cy, cz) {
    const k = cx + ',' + cy + ',' + cz, old = this.chunks.get(k); if (old) this.drop(k);
    const t0 = performance.now(), tris = this.v.mesh_chunk(cx, cy, cz); if (!tris) { this.bump(k); this.stats.ms += performance.now() - t0; return false; }
    const pos = rust.f32(this.v.pos_ptr(), this.v.pos_len()).slice(), nrm = rust.f32(this.v.nrm_ptr(), this.v.pos_len()).slice(), idx = new Uint32Array(rust.mem.buffer, this.v.idx_ptr(), this.v.idx_len()).slice();
    this.bump(k); this.attach(k, pos, nrm, rust.u8(this.v.mat_ptr(), pos.length / 3).slice(), idx, tris); this.stats.ms += performance.now() - t0; return true;
  }
  // geometry, colours and the Rapier trimesh from mesh arrays (made here or by the worker)
  attach(k, pos, nrm, mats, idx, tris) {
    const t0 = performance.now(), col = new Float32Array(pos.length), c = new THREE.Color();
    for (let i = 0; i < mats.length; i++) { c.setHex(PALETTE[mats[i] % PALETTE.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = true; this.group.add(mesh);
    let collider = null; if (this.phys) { collider = this.phys.createCollider(this.R.ColliderDesc.trimesh(pos, idx).setFriction(1.0).setRestitution(0.05)); }
    this.chunks.set(k, { mesh, collider, tris }); this.stats.tris += tris; this.stats.ms += performance.now() - t0;
  }
  drop(k) { const c = this.chunks.get(k); if (!c) return; this.group.remove(c.mesh); c.mesh.geometry.dispose(); if (c.collider && this.phys) this.phys.removeCollider(c.collider, false); this.stats.tris -= c.tris; this.chunks.delete(k); }
  // stream: remesh dirty chunks first (the edit the player just made), then fill the ring around the focus point, nearest first, within the per-frame budget
  update(focus, budget = this.budget, sync = false) {
    this.focus = [Math.floor(focus.x / this.cs), Math.floor(focus.y / this.cs), Math.floor(focus.z / this.cs)];
    this.collectDirty(); let n = 0; const [fx, fy, fz] = this.focus, R = this.radius, viaWorker = !sync && this.workerReady, reqs = [];
    // one chunk, either meshed here now or queued for the worker (its answer is applied in onMesh)
    const take = (key, x, y, z) => { if (viaWorker) { if (this.inflight.has(key) || this.inflight.size + reqs.length >= 16) return false; this.inflight.add(key); reqs.push({ key, ver: this.ver.get(key) || 0, k: [x, y, z] }); } else this.build(x, y, z); return true; };
    for (const k of [...this.pending]) { if (n >= budget * 2) break; const [x, y, z] = k.split(',').map(Number); if (!take(k, x, y, z)) continue; this.pending.delete(k); this.stats.remeshed++; n++; }
    if (n < budget) {
      const want = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= R * R + 1) for (let dy = -2; dy <= 1; dy++) { const x = fx + dx, y = dy, z = fz + dz, k = x + ',' + y + ',' + z; if (!this.chunks.has(k) && !this.seen?.has(k)) want.push([dx * dx + dz * dz, x, y, z, k]); }
      want.sort((a, b) => a[0] - b[0]);
      this.seen ||= new Set();
      for (const [, x, y, z, k] of want) { if (n >= budget) break; if (!take(k, x, y, z)) continue; this.seen.add(k); this.stats.meshed++; n++; }
    }
    if (reqs.length) this.post({ t: 'mesh', reqs });
    if (this.far) this.far.update({ x: (fx + 0.5) * this.cs, z: (fz + 0.5) * this.cs }, (R - 0.5) * this.cs);
    for (const [k] of this.chunks) { const [x, , z] = k.split(',').map(Number); if (Math.abs(x - fx) > R + 2 || Math.abs(z - fz) > R + 2) { this.drop(k); this.seen && this.seen.delete(k); } }
    return n;
  }
  // mesh everything pending and in range now (tests and commands)
  flush() { let t = 0, n; do { n = this.update(this.focusPoint(), 64, true); t += n; } while (n > 0 && t < 4000); return t; }
  focusPoint() { return new THREE.Vector3((this.focus[0] + 0.5) * this.cs, 0, (this.focus[2] + 0.5) * this.cs); }
  save() { return this.v.save(); }
  load(bytes) { const n = this.v.load(bytes); this.post({ t: 'load', bytes }); this.inflight.clear(); for (const k of [...this.chunks.keys()]) this.drop(k); this.seen = new Set(); this.pending.clear(); this.collectDirty(); return n; }
  dispose() { this.stopWorker(); if (this.far) this.far.dispose(); for (const k of [...this.chunks.keys()]) this.drop(k); this.scene.remove(this.group); this.mat.dispose(); try { this.v.free(); } catch (_) { /* ignore */ } }
}
