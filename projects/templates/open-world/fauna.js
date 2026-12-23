// Animals. Each species is one instanced mesh built from a handful of numbers (body, legs, neck, colours); legs swing in the vertex shader, so a herd costs one draw call. Groups live near the
// player where that species really lives, on open ground only, graze, wander, and run or fly from people, cars and shots. Ranges are simplified from general knowledge, not a survey.
import * as THREE from 'three';
import { kit, h1 } from './stalls.js';

// s: shoulder height m, l: body length, w: width, n: neck length, na: neck lean, h: head length, c: coat, b: belly, leg: leg colour. run m/s. fly: takes off instead of running
export const SPECIES = {
  dog: { s: 0.52, l: 0.62, w: 0.2, n: 0.2, na: 0.7, h: 0.24, c: 0xa87a4a, b: 0xcfb48c, run: 6, tail: 0.28, group: [1, 3], bold: 1 }, goat: { s: 0.68, l: 0.75, w: 0.28, n: 0.24, na: 0.6, h: 0.24, c: 0xe6ddcb, b: 0xf1ebdf, run: 5, horn: 0.14, group: [3, 7] },
  cow: { s: 1.35, l: 1.7, w: 0.62, n: 0.5, na: 1.1, h: 0.5, c: 0x7b4a30, b: 0xe8dfd0, run: 4, horn: 0.34, patch: 0xefe8da, group: [3, 8] }, sheep: { s: 0.7, l: 0.85, w: 0.44, n: 0.16, na: 0.9, h: 0.24, c: 0xe4dcc8, b: 0xe4dcc8, leg: 0x2b2724, run: 5, group: [6, 14] },
  springbok: { s: 0.78, l: 0.85, w: 0.27, n: 0.42, na: 0.45, h: 0.24, c: 0xb5763f, b: 0xf4efe4, stripe: 0x4a2a1a, run: 15, horn: 0.3, group: [5, 12] }, zebra: { s: 1.3, l: 1.5, w: 0.5, n: 0.62, na: 0.6, h: 0.5, c: 0xf0ece2, b: 0xf0ece2, bars: 0x1b1a19, run: 13, group: [3, 8] },
  impala: { s: 0.9, l: 0.95, w: 0.29, n: 0.46, na: 0.45, h: 0.26, c: 0xa9653a, b: 0xeadccb, run: 14, horn: 0.42, group: [5, 12] }, giraffe: { s: 2.9, l: 1.9, w: 0.75, n: 2.1, na: 0.22, h: 0.62, c: 0xc98b46, b: 0xe8d3a8, spots: 0x7a4a22, run: 11, horn: 0.14, group: [2, 5] },
  elephant: { s: 2.9, l: 3.1, w: 1.5, n: 0.35, na: 1.2, h: 1.0, c: 0x77716b, b: 0x6b655f, thick: 2.2, trunk: 1.7, ears: 0.95, run: 7, group: [3, 7] }, warthog: { s: 0.62, l: 0.85, w: 0.34, n: 0.14, na: 1.2, h: 0.4, c: 0x6e5a4a, b: 0x5b4a3e, run: 9, horn: 0.1, tail: 0.3, group: [2, 5] },
  baboon: { s: 0.62, l: 0.55, w: 0.28, n: 0.12, na: 0.8, h: 0.26, c: 0x6d5f44, b: 0x8a7a5a, run: 7, tail: 0.5, group: [4, 9], bold: 1 }, vervet: { s: 0.4, l: 0.36, w: 0.16, n: 0.08, na: 0.6, h: 0.14, c: 0x9a9a88, b: 0xe8e6da, leg: 0x3a3632, run: 7, tail: 0.5, group: [4, 8], bold: 1 },
  ostrich: { bird: 1, s: 1.25, l: 0.95, w: 0.55, n: 1.05, na: 0.1, h: 0.22, c: 0x1e1c1b, b: 0xf0ece2, leg: 0xc9a894, neck: 0xcdb0a0, run: 16, group: [2, 6] }, guinea: { bird: 1, s: 0.26, l: 0.34, w: 0.2, n: 0.12, na: 0.2, h: 0.08, c: 0x3a3e4a, b: 0x4a5060, neck: 0x4c7fae, run: 6, group: [6, 14] },
  hadeda: { bird: 1, s: 0.3, l: 0.42, w: 0.18, n: 0.18, na: 0.5, h: 0.24, c: 0x5e5a4e, b: 0x6b6658, run: 7, fly: 1, group: [2, 5] }, gull: { bird: 1, s: 0.2, l: 0.34, w: 0.14, n: 0.06, na: 0.5, h: 0.1, c: 0xf2f2ef, b: 0xffffff, back: 0x6a7076, leg: 0xd2a23a, run: 9, fly: 1, group: [5, 12] },
  penguin: { bird: 1, s: 0.22, l: 0.2, w: 0.2, n: 0.16, na: 0.1, h: 0.09, up: 1, c: 0x191b1e, b: 0xf4f3ee, run: 1.6, group: [8, 16], bold: 1 }, flamingo: { bird: 1, s: 0.75, l: 0.42, w: 0.2, n: 0.7, na: 0.2, h: 0.14, c: 0xf0a8a4, b: 0xf6cfc8, leg: 0xd9838a, run: 8, fly: 1, group: [8, 20] }
};
export function animalGeometry(q) {
  const k = kit(), leg = q.leg ?? new THREE.Color(q.c).multiplyScalar(0.72).getHex(), L = q.l, W = q.w, S = q.s, T = (q.thick || 1), bh = Math.max(W * 1.05, S * 0.34), by = S + bh * 0.08; let n = 0; const legs = [], mark = v => { while (n < k.parts.length) { legs.push(v); n++; } };
  const shape = (x, y, z, w, h, d, c, rx = 0) => { const g = new THREE.SphereGeometry(0.5, 12, 9).toNonIndexed(); g.scale(w, h, d); g.rotateX(rx); g.translate(x, y, z); g.deleteAttribute('uv'); const C = new THREE.Color(c), B = new THREE.Color(q.b), a = new Float32Array(g.attributes.position.count * 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) (P.getY(i) < y - h * 0.2 ? B : C).toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); k.parts.push(g); };
  if (q.up) { shape(0, S + 0.2, 0, W, 0.5, W * 0.9, q.c); shape(0, S + 0.17, W * 0.12, W * 0.82, 0.42, W * 0.82, q.b); shape(0, S + 0.5, 0.02, 0.13, 0.14, 0.15, q.c); k.box(0, S + 0.49, 0.12, 0.025, 0.03, 0.09, 0x1c1a19); for (const s of [-1, 1]) k.box(s * W * 0.52, S + 0.2, 0, 0.025, 0.28, 0.09, q.c); mark(0); for (const s of [-1, 1]) { k.box(s * 0.05, 0.1, 0.02, 0.05, 0.2, 0.06, 0x2a2725); mark(s); } }
  else {
    shape(0, by, 0, W * 1.05, bh * 1.12, L * 1.18, q.c); if (!q.bird) { shape(0, by + bh * 0.05, L * 0.34, W * 1.02, bh * 1.16, L * 0.56, q.c); shape(0, by + bh * 0.02, -L * 0.36, W * 1.06, bh * 1.1, L * 0.54, q.c); }
    if (q.back) shape(0, by + bh * 0.2, -L * 0.05, W * 1.1, bh * 0.85, L * 1.1, q.back); if (q.patch) for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1; shape(s * W * 0.4, by + (h1(i, 3) - 0.4) * bh * 0.6, (h1(i, 5) - 0.5) * L, W * 0.4, bh * 0.5, L * 0.3, q.patch); }
    if (q.stripe) for (const s of [-1, 1]) k.box(s * W * 0.52, by - bh * 0.16, 0, 0.02, bh * 0.16, L * 0.85, q.stripe); if (q.bars) for (let i = 0; i < 11; i++) { const z = (i / 10 - 0.5) * L * 1.12, r = Math.sqrt(Math.max(0.05, 1 - (z / (L * 0.66)) ** 2)); for (const s of [-1, 1]) k.box(s * W * 0.5 * r, by + bh * 0.06, z, 0.03, bh * 0.9 * r, 0.055, q.bars, 0.12); }
    if (q.spots) for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = (h1(i, 7) - 0.5) * L * 1.0; k.box(s * W * 0.51 * Math.sqrt(Math.max(0.1, 1 - (z / (L * 0.68)) ** 2)), by + (h1(i, 9) - 0.42) * bh * 0.8, z, 0.03, 0.24, 0.24, q.spots); }
    const nz = L * 0.52, ny = by + bh * 0.25, ex = nz + Math.sin(q.na) * q.n, ey = ny + Math.cos(q.na) * q.n, nw = Math.max(W * (q.bird ? 0.2 : 0.42), 0.05) * (q.thick ? 1.4 : 1);
    { const g = new THREE.CylinderGeometry(nw * 0.42, nw * 0.72, q.n + nw, 8); g.rotateX(q.na).translate(0, (ny + ey) / 2, (nz + ex) / 2); const C = new THREE.Color(q.neck ?? q.c), o = g.toNonIndexed(); o.deleteAttribute('uv'); const a = new Float32Array(o.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) C.toArray(a, i); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); k.parts.push(o); if (q.bars || q.spots) for (let i = 0; i < 6; i++) { const f = i / 6; k.box(0, ny + (ey - ny) * f, nz + (ex - nz) * f, nw * 1.25 * (1 - f * 0.3), 0.06, nw * 1.25 * (1 - f * 0.3), q.bars || q.spots, q.na); } }
    const hw = q.bird ? q.h * 0.42 : q.h * 0.42 * T; shape(0, ey + hw * 0.2, ex + (q.bird ? 0 : q.h * 0.2), hw, hw * 1.05, q.bird ? hw * 1.2 : q.h, q.neck ?? q.c); if (q.bird) k.box(0, ey + hw * 0.1, ex + q.h * 0.55, hw * 0.22, hw * 0.24, q.h, 0x4a4038, 0.12); else if (!q.trunk) for (const s of [-1, 1]) k.box(s * hw * 0.5, ey + hw * 0.72, ex - q.h * 0.06, hw * 0.16, hw * 0.5, hw * 0.2, q.c);
    if (q.horn) for (const s of [-1, 1]) k.box(s * hw * 0.32, ey + hw * 0.6 + q.horn * 0.45, ex - q.h * 0.12, 0.025 + S * 0.012, q.horn, 0.025 + S * 0.012, 0x3b332b, -0.35); if (q.ears) for (const s of [-1, 1]) k.box(s * 0.78, ey - 0.1, ex - 0.35, 0.05, q.ears, q.ears * 0.85, q.b, 0, s * 0.5); if (q.trunk) { k.cyl(0, ey - q.trunk * 0.45, ex + 0.52, 0.16, q.trunk, q.c); for (const s of [-1, 1]) k.box(s * 0.3, ey - 0.5, ex + 0.62, 0.09, 0.09, 0.75, 0xf0e8d2, 0.35); }
    if (q.tail || !q.bird) k.box(0, by + bh * 0.05 - (q.tail ? 0 : S * 0.18), -L * 0.62 - (q.tail || 0) * 0.4, 0.03 + S * 0.02, q.tail ? 0.04 : S * 0.42, q.tail || 0.04, q.c, q.tail ? 0.5 : 0); else k.box(0, by, -L * 0.62, W * 0.6, 0.05, L * 0.4, q.b, 0.3); mark(0);
    const lw = (q.bird ? 0.05 : 0.13) * Math.sqrt(S) * T; for (const s of [-1, 1]) for (const z of q.bird ? [0] : [L * 0.4, -L * 0.42]) { k.cyl(s * W * 0.32, S * 0.5, z, lw * 0.5, S, leg, 0, 7); mark(q.bird ? s : s * (z > 0 ? 1 : -1)); }
  }
  const g = k.done(), a = new Float32Array(g.attributes.position.count); let o = 0; k.parts.forEach((p, i) => { a.fill(legs[i], o, o + p.attributes.position.count); o += p.attributes.position.count; }); g.setAttribute('leg', new THREE.BufferAttribute(a, 1)); g.computeVertexNormals(); return g;
}
/* what lives here. lat/lon in degrees, h in metres above the sea, green: open ground share, city: inside a detailed region */
export function habitat({ lat, lon, h, city, region, coast }) {
  if (city) { const out = region === 'capetown' ? ['guinea', 'dog', 'gull', 'hadeda'] : region === 'durban' ? ['vervet', 'hadeda', 'dog', 'goat'] : ['hadeda', 'guinea', 'dog', 'goat']; if (coast) return region === 'capetown' ? ['gull', 'penguin', 'gull'] : ['gull', 'gull', 'vervet']; if (region === 'capetown' && h > 130) return ['baboon', 'guinea', 'baboon']; return out; }
  if (coast) return ['gull', 'gull', 'flamingo']; if (lon > 30.8 && lat > -25.7) return ['impala', 'elephant', 'giraffe', 'zebra', 'warthog', 'impala']; if (lon > 31.5 && lat > -28.6) return ['zebra', 'giraffe', 'warthog', 'impala', 'cow'];
  if (lon < 25 && lat < -28) return ['sheep', 'springbok', 'ostrich', 'springbok', 'sheep']; if (lon > 28.5) return ['cow', 'goat', 'sheep', 'hadeda']; return ['cow', 'springbok', 'sheep', 'guinea', 'zebra'];
}
const MAX = 40;
export class Fauna {
  constructor(world) {
    this.w = world; this.group = new THREE.Group(); this.group.name = 'fauna'; this.herds = []; this.batches = new Map(); this.t = 0; this.cool = 0; this.n = 0;
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
    this.mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float leg; attribute vec3 gait;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float a = leg * sin(gait.x) * gait.y; float k = gait.z - transformed.y; if (leg != 0.0) { transformed.z += sin(a) * k; transformed.y += (1.0 - cos(a)) * k; } else transformed.y += abs(sin(gait.x)) * gait.y * .05 * gait.z; }`); };
  }
  batch(id) { let b = this.batches.get(id); if (!b) { const g = animalGeometry(SPECIES[id]); g.setAttribute('gait', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)); b = new THREE.InstancedMesh(g, this.mat, MAX); b.count = 0; b.frustumCulled = false; b.castShadow = true; this.batches.set(id, b); this.group.add(b); } return b; }
  free(x, z) { const w = this.w; if (w.heightAt(x, z) < 1.1) return false; if (w.tilePending(x, z)) return false; if (w.tileAt(x, z)) return w.surface.vegetationOk(x, z, 1.2) && !w.bi.inside(x, z); return w.wilds.surface(x, z) === undefined; }
  spawn(id, x, z) { const q = SPECIES[id], n = q.group[0] + Math.floor(Math.random() * (q.group[1] - q.group[0] + 1)), R = Math.sqrt(n) * (0.8 + q.l * 1.3), list = []; for (let i = 0; i < n * 3 && list.length < n; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * R, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (this.free(X, Z)) list.push({ x: X, z: Z, y: 0, yaw: Math.random() * 6.28, v: 0, ph: Math.random() * 6, k: 0.86 + Math.random() * 0.26, t: Math.random() * 6, up: 0, want: 0 }); } if (list.length) this.herds.push({ id, x, z, list, scare: 0 }); return list.length; }
  update(dt) {
    const w = this.w, f = w.focus(), T = w.sim.time; this.t += dt; this.cool -= dt; const day = w.a.env.day;
    if (this.cool < 0 && !w.god) { this.cool = 1.6; this.herds = this.herds.filter(h => Math.hypot(h.x - f.x, h.z - f.z) < 260 && h.list.length);
      if (this.herds.length < (w.regionKey ? 3 : 4)) { const a = Math.random() * 6.28, d = 45 + Math.random() * 110, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (this.free(x, z)) { const ll = w.frame.toLatLon(x, z), h = w.heightAt(x, z), l = habitat({ ...ll, h, city: !!w.regionKey || !!w.tileAt(x, z)?.data?.town, region: w.regionKey, coast: h < 5 }), id = l[Math.floor(Math.random() * l.length)]; if (!this.herds.some(q => q.id === id) && !(id === 'penguin' && ll.lat > -33.95)) this.spawn(id, x, z); } } }
    const speed = w.driving ? Math.abs(w.car.speed) : w.walker.speed, loud = w.sim.events.near(f.x, f.z, ['shot', 'crash']); for (const b of this.batches.values()) b.count = 0; const M = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(); this.n = 0;
    for (const herd of this.herds) { const q = SPECIES[herd.id], b = this.batch(herd.id), g = b.geometry.attributes.gait;
      for (const o of herd.list) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, fear = (q.bold ? 4 : 13) + speed * (w.driving ? 1.2 : 1.6);
        if (d < fear || (loud && loud.d < 90 && d < 90)) { o.flee = T + 2.5 + Math.random() * 2; o.want = Math.atan2(dx, dz) + (h1(Math.round(o.ph * 1e3)) - 0.5) * 0.9; }
        const run = o.flee > T; o.t -= dt; if (!run && o.t < 0) { o.t = 2 + Math.random() * 6; const back = Math.hypot(o.x - herd.x, o.z - herd.z) > 22; o.want = back ? Math.atan2(herd.x - o.x, herd.z - o.z) : Math.random() * 6.28; o.walk = Math.random() < (day < 0.15 ? 0.15 : 0.45); }
        const vt = run ? q.run * (0.8 + o.k * 0.2) : o.walk ? Math.min(1.1, 0.35 + q.s * 0.4) : 0; o.v += (vt - o.v) * (1 - Math.exp(-3 * dt)); let dy = ((o.want - o.yaw + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; if (o.v > 0.05) o.yaw += dy * (1 - Math.exp(-(run ? 6 : 2) * dt));
        if (q.fly) o.up = run ? Math.min(14, o.up + dt * 4.5) : Math.max(0, o.up - dt * 2.4);
        const nx = o.x + Math.sin(o.yaw) * o.v * dt, nz = o.z + Math.cos(o.yaw) * o.v * dt; if (o.up > 0.4 || o.v < 0.02 || this.free(nx, nz)) { o.x = nx; o.z = nz; } else { o.want = o.yaw + 1.8 + Math.random(); o.v *= 0.5; }
        if (d > 210 || b.count >= MAX) continue; o.ph += dt * (o.up > 0.3 ? 16 : 2 + o.v * 3.2 / Math.max(0.35, q.s)); const y = w.heightAt(o.x, o.z) + o.up, graze = !run && !o.walk && !q.up ? 0.05 : 0;
        M.compose(p.set(o.x - w.origin.x, y, o.z - w.origin.z), q4.setFromEuler(e.set(graze, o.yaw, o.up > 0.3 ? Math.sin(o.ph) * 0.25 : 0, 'YXZ')), s.setScalar(o.k)); b.setMatrixAt(b.count, M); g.setXYZ(b.count, o.ph, Math.min(0.75, o.v * 0.28 / Math.sqrt(q.s)), q.s); b.count++; this.n++; }
    }
    for (const b of this.batches.values()) { b.visible = b.count > 0; b.instanceMatrix.needsUpdate = true; b.geometry.attributes.gait.needsUpdate = true; }
  }
  clear() { this.herds.length = 0; for (const b of this.batches.values()) b.count = 0; }
}
