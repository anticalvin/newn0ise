// Things break into their own pieces: a bench into its planks and legs, a cactus into its arms, a stall into its poles. A light knock only tips the thing over.
// The pieces are cut from the model itself, once per model, along the parts it was built from. They fall, slide, lie down on their flat side and stay there while you are near. At most 120 lie about at a time; the oldest go first.
import * as THREE from 'three';
import { inShadow } from './ground.js';

export const MOST = 120, AWAY = 95;
/* cut a model into parts that hang together, at most `n` of them. g: { p, n, c, i? } arrays, c 0..65535 linear. Returns [{ p, n, c, at, half }] each about its own middle. */
export function split(g, n = 6) {
  const T = (g.i ? g.i.length : g.p.length / 3) / 3, ix = k => g.i ? g.i[k] : k, V = g.p.length / 3, up = new Int32Array(V).map((_, k) => k), root = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, seen = new Map();
  for (let k = 0; k < V; k++) { const h = Math.round(g.p[k * 3] * 250) + ',' + Math.round(g.p[k * 3 + 1] * 250) + ',' + Math.round(g.p[k * 3 + 2] * 250), o = seen.get(h); if (o === undefined) seen.set(h, k); else up[root(k)] = root(o); }
  for (let t = 0; t < T; t++) { const a = root(ix(t * 3)); up[root(ix(t * 3 + 1))] = a; up[root(ix(t * 3 + 2))] = a; }
  const parts = new Map(), mid = t => [0, 1, 2].map(a => (g.p[ix(t * 3) * 3 + a] + g.p[ix(t * 3 + 1) * 3 + a] + g.p[ix(t * 3 + 2) * 3 + a]) / 3); for (let t = 0; t < T; t++) { const r = root(ix(t * 3)); (parts.get(r) || parts.set(r, []).get(r)).push(t); }
  let L = [...parts.values()].map(t => { const s = [0, 0, 0]; for (const k of t) mid(k).forEach((v, a) => { s[a] += v / t.length; }); return { t, m: s }; });
  if (n > 1 && L.length < 3) { const all = L.flatMap(q => q.t), M = all.map(mid), lo = [0, 1, 2].map(a => Math.min(...M.map(m => m[a]))), hi = [0, 1, 2].map(a => Math.max(...M.map(m => m[a]))), ax = [0, 1, 2].sort((a, b) => hi[b] - lo[b] - hi[a] + lo[a])[0], B = Array.from({ length: Math.min(4, n) }, () => []); all.forEach((t, k) => B[Math.min(B.length - 1, Math.floor((M[k][ax] - lo[ax]) / (hi[ax] - lo[ax] || 1) * B.length))].push(t)); L = B.filter(t => t.length).map(t => ({ t, m: mid(t[0]) })); }
  if (n === 1) L = [{ t: L.flatMap(q => q.t), m: [0, 0, 0] }];
  while (L.length > n) { L.sort((a, b) => b.t.length - a.t.length); const q = L.pop(); let best = null, bd = 1e9; for (const o of L) { const d = Math.hypot(o.m[0] - q.m[0], o.m[1] - q.m[1], o.m[2] - q.m[2]) + o.t.length * 1e-3; if (d < bd) { bd = d; best = o; } } const w = q.t.length / (q.t.length + best.t.length); best.m = best.m.map((v, a) => v + (q.m[a] - v) * w); best.t.push(...q.t); }
  return L.map(({ t }) => { const p = new Float32Array(t.length * 9), nn = new Float32Array(t.length * 9), c = new Uint16Array(t.length * 9), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; t.forEach((k, j) => { for (let v = 0; v < 3; v++) { const s = ix(k * 3 + v) * 3; for (let a = 0; a < 3; a++) { const o = j * 9 + v * 3 + a; p[o] = g.p[s + a]; nn[o] = g.n[s + a]; c[o] = g.c[s + a]; lo[a] = Math.min(lo[a], p[o]); hi[a] = Math.max(hi[a], p[o]); } } }); const at = lo.map((v, a) => (v + hi[a]) / 2); for (let o = 0; o < p.length; o++) p[o] -= at[o % 3]; return { p, n: nn, c, at, half: hi.map((v, a) => (v - lo[a]) / 2) }; });
}
/* a three geometry as those arrays, or null when it has no colours of its own */
export function plain(g) { const a = g?.attributes, C = a?.color; if (!a?.position || !a.normal || !C) return null; const k = C.array instanceof Float32Array ? 65535 : C.array instanceof Uint8Array ? 257 : 1, c = new Uint16Array(C.count * 3), n = C.count; for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) c[i * 3 + e] = Math.min(65535, C.array[i * C.itemSize + e] * k); return { p: a.position.array, n: a.normal.array, c, i: g.index?.array }; }

const UP = new THREE.Vector3(0, 1, 0);
export class Debris {
  constructor(world) { this.w = world; this.l = []; this.cut = new Map(); this.group = new THREE.Group(); this.group.name = 'pieces of things'; this.mat = inShadow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide })); this.stats = { broken: 0, lying: 0 }; this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); }
  pieces(key, src, n) { const k = key + '/' + n; let l = this.cut.get(k); if (l !== undefined) return l; const g = src && (src.p ? src : plain(src)); l = null; if (g && g.p.length / 9 < 24000) l = split(g, n).map(q => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(q.n, 3)); G.setAttribute('color', new THREE.BufferAttribute(q.c, 3, true)); return { g: G, at: q.at, half: q.half }; }); this.cut.set(k, l); return l; }
  /* a thing at region (x, y, z), turned by yaw, pushed by (vx, vz). force 0..1: under .4 it only goes over. False when the model cannot be cut. */
  shatter(key, src, x, y, z, yaw, vx, vz, force = 1, scale = 1) {
    const P = this.pieces(key, src, force < .4 ? 1 : 6); if (!P) return false; const s = Math.sin(yaw), c = Math.cos(yaw), v = Math.hypot(vx, vz) || 1, u = () => Math.random() - .5;
    for (const q of P) { const [a, b, e] = q.at.map(k => k * scale), m = new THREE.Mesh(q.g, this.mat); m.castShadow = m.receiveShadow = true; m.scale.setScalar(scale); m.quaternion.setFromAxisAngle(UP, yaw); this.group.add(m); const spread = P.length > 1 ? 1.4 : .2;
      this.l.push({ m, p: [x + a * c + e * s, y + b, z - a * s + e * c], v: [vx * (.4 + Math.random() * .35) + u() * spread * 2, 1 + force * 2.4 * Math.random(), vz * (.4 + Math.random() * .35) + u() * spread * 2], w: [vz / v * (1.5 + force * 5) + u() * 4 * spread, u() * 5 * spread, -vx / v * (1.5 + force * 5) + u() * 4 * spread], half: q.half.map(k => k * scale), still: 0, t: 0 }); }
    while (this.l.length > MOST) this.off(this.l.shift()); this.stats.broken++; return true;
  }
  off(o) { o.m.removeFromParent(); }
  update(dt) {
    const w = this.w; if (!this.l.length) { this.stats.lying = 0; return; } if (!this.group.parent) w.group.add(this.group); const f = w.focus(), ox = w.origin.x, oz = w.origin.z, car = w.driving ? w.car : null, fast = car ? Math.abs(car.speed) : 0;
    this.l = this.l.filter(o => { if (Math.hypot(o.p[0] - f.x, o.p[2] - f.z) < AWAY) return true; this.off(o); return false; });
    for (const o of this.l) {
      if (o.still > .5) { if (fast > 2.5 && Math.abs(o.p[0] - car.x) < 2.2 && Math.abs(o.p[2] - car.z) < 2.2) { const s = Math.sign(car.speed) * fast; o.v = [Math.sin(car.yaw) * s * .5 + Math.random() - .5, 1 + fast * .06, Math.cos(car.yaw) * s * .5 + Math.random() - .5]; o.w = [Math.random() * 6 - 3, 2, Math.random() * 6 - 3]; o.still = 0; o.t = 0; } else { o.m.position.set(o.p[0] - ox, o.p[1], o.p[2] - oz); continue; } }
      o.t += dt; o.v[1] -= 9.8 * dt; for (let a = 0; a < 3; a++) o.p[a] += o.v[a] * dt; const W = Math.hypot(...o.w); if (W > .01) o.m.quaternion.premultiply(this.q.setFromAxisAngle(this.a.set(o.w[0] / W, o.w[1] / W, o.w[2] / W), W * dt));
      /* how far its lowest corner hangs under its middle, as it is turned now */
      const e = o.m.matrix.makeRotationFromQuaternion(o.m.quaternion).elements, low = Math.abs(e[1]) * o.half[0] + Math.abs(e[5]) * o.half[1] + Math.abs(e[9]) * o.half[2], g = w.groundAt(o.p[0], o.p[2], o.p[1] + .6) + low;
      if (o.p[1] < g) { o.p[1] = g; const hard = o.v[1] < -1.6; o.v[1] = hard ? -o.v[1] * .28 : 0; const k = Math.exp(-dt * (hard ? 12 : 5)); o.v[0] *= k; o.v[2] *= k; const thin = o.half.indexOf(Math.min(...o.half)); this.a.set(e[thin * 4], e[thin * 4 + 1], e[thin * 4 + 2]); if (this.a.y < 0) this.a.negate(); const lie = this.q.setFromUnitVectors(this.a, UP); for (let a = 0; a < 3; a++) o.w[a] *= Math.exp(-dt * 7); if (!hard) o.m.quaternion.premultiply(new THREE.Quaternion().slerp(lie, 1 - Math.exp(-dt * 6))).normalize(); if (!hard && Math.hypot(o.v[0], o.v[2]) < .25) o.still += dt; }
      if (o.t > 9) o.still = 1; o.m.position.set(o.p[0] - ox, o.p[1], o.p[2] - oz);
    }
    this.stats.lying = this.l.length;
  }
  clear() { for (const o of this.l) this.off(o); this.l = []; }
}
