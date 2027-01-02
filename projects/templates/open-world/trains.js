// Trains on the mapped railway lines outside the three cities. The line, its bends and its bridges are OpenStreetMap; the timetable, the operator, the locomotives and the wagons are invented.
// One train at a time: it enters far off, runs the line past you, sounds its horn for level crossings, and leaves. Traffic waits for it at a crossing. It will not stop for you.
import * as THREE from 'three';
import { kit, h1 } from './stalls.js';
import { levelAt } from './railbridges.js';

const RAIL = .36, FAR = 650, REACH = 3200, key = (x, z) => Math.round(x) + ',' + Math.round(z);
/* Vehicles, metres: length over couplers, half the distance between bogies. */
export const CARS = { loco: [19.4, 6.1], hopper: [13.2, 4.4], box: [14.4, 4.9], tank: [13.6, 4.6], coach: [21.4, 7.1] };

/* The run of line nearest (x, z), joined end to end through ways that meet nearly straight on. lines: [{ id, p: [x, z, ...], bridge }] */
export function chain(lines, x, z, reach = REACH, skip = null) {
  let best = null, bd = 1500; for (const l of lines) if (!skip?.has(l.id)) for (let i = 0; i + 1 < l.p.length; i += 2) { const d = Math.hypot(l.p[i] - x, l.p[i + 1] - z); if (d < bd) { bd = d; best = l; } } if (!best) return null;
  const C = { pts: [], seg: [], s: [], used: new Set() }; add(C, best, false, false); grow(C, lines, x, z, reach, false); grow(C, lines, x, z, reach, true); measure(C); return C;
}
function add(C, l, back, front) {   // back: run the way in reverse. front: put it before what is there
  const q = []; for (let i = 0; i + 1 < l.p.length; i += 2) q.push({ x: l.p[i], z: l.p[i + 1] }); if (back) q.reverse(); C.used.add(l.id); const w = Array(q.length - 1).fill(l);
  if (front) { q.pop(); C.pts.unshift(...q); C.seg.unshift(...w); } else { if (C.pts.length) q.shift(); C.pts.push(...q); C.seg.push(...w); }
}
/* front: grow at the start instead of the end. Returns how many ways were added. */
export function grow(C, lines, x, z, reach, front) {
  const ends = new Map(); for (const l of lines) for (const e of [0, l.p.length - 2]) { const k = key(l.p[e], l.p[e + 1]); (ends.get(k) || ends.set(k, []).get(k)).push([l, e > 0]); }
  let n = 0; for (; n < 80; n++) {
    const a = front ? C.pts[0] : C.pts.at(-1), b = front ? C.pts[1] : C.pts.at(-2); if (!b || Math.hypot(a.x - x, a.z - z) > reach) break; const hx = a.x - b.x, hz = a.z - b.z, H = Math.hypot(hx, hz) || 1; let pick = null, pc = .82;
    for (const [l, back] of ends.get(key(a.x, a.z)) || []) { if (C.used.has(l.id) || l.p.length < 4) continue; const m = l.p.length, i = back ? m - 4 : 2, j = back ? m - 2 : 0, dx = l.p[i] - l.p[j], dz = l.p[i + 1] - l.p[j + 1], c = (dx * hx + dz * hz) / (Math.hypot(dx, dz) * H || 1); if (c > pc) { pc = c; pick = [l, back]; } }
    if (!pick) break; add(C, pick[0], front ? !pick[1] : pick[1], front);
  } return n;
}
export function measure(C) { C.s = [0]; for (let i = 1; i < C.pts.length; i++) C.s.push(C.s[i - 1] + Math.hypot(C.pts[i].x - C.pts[i - 1].x, C.pts[i].z - C.pts[i - 1].z)); C.len = C.s.at(-1); return C; }
export function flip(C) { C.pts.reverse(); C.seg.reverse(); return measure(C); }
/* a point d metres along: { x, z, dx, dz, way } */
export function at(C, d) { d = Math.max(0, Math.min(C.len, d)); let lo = 1, hi = C.pts.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (C.s[m] < d) lo = m + 1; else hi = m; } const a = C.pts[lo - 1], b = C.pts[lo], L = C.s[lo] - C.s[lo - 1] || 1, u = (d - C.s[lo - 1]) / L; return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, dx: (b.x - a.x) / L, dz: (b.z - a.z) / L, way: C.seg[lo - 1] }; }
/* metres along the line of the place nearest (x, z), and how far off it is */
export function along(C, x, z, from = 0, to = C.len) { let best = 1e9, d = 0; for (let i = 1; i < C.pts.length; i++) { if (C.s[i] < from || C.s[i - 1] > to) continue; const a = C.pts[i - 1], b = C.pts[i], L = C.s[i] - C.s[i - 1] || 1, dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, u = Math.max(0, Math.min(L, (x - a.x) * dx + (z - a.z) * dz)), q = Math.hypot(x - a.x - dx * u, z - a.z - dz * u); if (q < best) { best = q; d = C.s[i - 1] + u; } } return { d, off: best }; }
/* what makes up train number n: its vehicles with the distance of each middle behind the front, its top speed */
export function consist(n) {
  const coach = h1(n, 5) < .3, k = [], kind = ['hopper', 'box', 'tank', 'box', 'hopper'][Math.floor(h1(n, 7) * 5)], N = coach ? 7 + Math.floor(h1(n, 9) * 4) : 15 + Math.floor(h1(n, 9) * 10); for (let i = 0; i < (coach ? 1 : 2); i++) k.push('loco'); for (let i = 0; i < N; i++) k.push(coach ? 'coach' : kind);
  let d = 0; const cars = k.map((t, i) => { const L = CARS[t][0]; d += L / 2; const c = { t, back: d, turn: t === 'loco' && i > 0, tint: Math.floor(h1(n, i, 11) * 5) }; d += L / 2; return c; }); return { cars, len: d, v: coach ? 25 : 17, coach };
}

const TINT = [0xb5452f, 0x2f6d9c, 0xd9a03a, 0x4a7f5a, 0xe4ddcc];
/* every model runs along z with its front to +z, y = 0 at the top of the rail */
function model(t) {
  const k = kit(), [L, B] = CARS[t], H = L / 2, dark = 0x2b2d2f, steel = 0x55595c;
  for (const s of [-1, 1]) { k.box(0, .62, s * B, 1.9, .34, 3.1, dark); for (const a of [-1, 1]) for (const x of [-.55, .55]) { k.cyl(x, .47, s * B + a * .98, .47, .13, 0x8b8f91, Math.PI / 2, 14); k.cyl(x * 1.14, .47, s * B + a * .98, .2, .04, dark, Math.PI / 2, 10); } for (const x of [-.95, .95]) k.box(x, .66, s * B, .12, .36, 2.7, steel); k.box(0, .86, s * (H - .12), .34, .3, .5, dark); }
  if (t === 'loco') {
    const g = 0x1f4a45, c = 0xe9dfc4, r = 0xc8552f; k.box(0, 1.12, 0, 2.86, .42, L - .7, dark); k.box(0, 1.42, 0, 2.9, .2, L - .8, r); k.box(0, .62, 0, 2.2, .72, 5, 0x3a3d3f);
    k.box(0, 2.45, -1.7, 2.1, 1.9, 13.6, g); k.box(0, 3.45, -1.7, 1.8, .16, 13.4, 0x2a3331); k.box(0, 2.1, -1.7, 2.14, .22, 13.5, c); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { k.box(s * 1.06, 2.75, -7.2 + i * 1.25, .04, .95, .92, 0x173632); for (let j = 0; j < 5; j++) k.box(s * 1.085, 2.42 + j * .17, -7.2 + i * 1.25, .02, .05, .84, 0x2f5a54); }
    for (const z of [-6.4, -3.4]) { k.cyl(0, 3.56, z, .72, .16, dark, 0, 16); } k.box(0, 3.72, .8, .7, .4, .9, dark);
    k.box(0, 2.72, 6.5, 2.82, 2.5, 2.9, g); k.box(0, 4.02, 6.5, 2.9, .16, 3.2, 0x2a3331); k.box(0, 3.3, 7.97, 2.3, .78, .06, 0x1c262b); k.box(0, 3.3, 8.01, .07, .8, .04, g); for (const s of [-1, 1]) { k.box(s * 1.42, 3.25, 6.5, .04, .76, 1.7, 0x1c262b); k.box(s * 1.42, 3.25, 6.5, .06, .8, .08, g); }
    k.box(0, 2.1, 8.5, 2.3, 1.25, 1.1, g); k.box(0, 2.1, 9.07, 2.32, 1.2, .05, c); for (let i = -3; i <= 3; i++) k.box(i * .34, 1.9, 9.1, .15, .75, .02, r, 0, 0); k.box(0, 1.02, 9.3, 2.6, .62, .16, r);
    for (const s of [-1, 1]) { k.cyl(s * 1.38, 1.95, 8.9, .03, 1.1, 0xe4d9b0, 0, 6); for (let i = 0; i <= 8; i++) k.cyl(s * 1.38, 1.98, -8.6 + i * 1.7, .025, .95, 0xe4d9b0, 0, 5); k.box(s * 1.38, 2.45, -1.8, .04, .04, 13.7, 0xe4d9b0); k.cyl(s * .3, 4.22, 6.4, .06, .22, 0xc9a45c, 0, 6); } k.box(0, 2.1, -9.0, 2, 1.1, .5, g); return k.done();
  }
  k.box(0, 1.08, 0, 2.5, .3, L - .6, steel);
  if (t === 'hopper') { const c = 0x6c4a3a; for (const s of [-1, 1]) { k.box(s * 1.36, 2.45, 0, .1, 2.3, L - 1.6, c); for (let i = 0; i < 8; i++) k.box(s * 1.44, 2.4, -5 + i * 1.43, .1, 2.3, .13, 0x573b2e); k.box(0, 2.45, s * (H - .85), 2.8, 2.3, .1, c); k.box(0, 1.6, s * 3, 2.3, .9, 2.4, c); } for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.box((j - .5) * 1.25, 3.42 + .14 * h1(i, j, 3), -5.1 + i * 1.28, 1.3, .55, 1.32, [0x1d1c1c, 0x252322, 0x181818][(i + j) % 3], .1 - .2 * h1(i, j, 5), h1(i, j, 8)); }
  if (t === 'box') { k.box(0, 2.62, 0, 2.5, 2.62, 12.3, 0xffffff); for (let i = 0; i < 30; i++) for (const s of [-1, 1]) k.box(s * 1.265, 2.62, -5.95 + i * .41, .03, 2.4, .17, 0xe2e2e2); for (const s of [-1, 1]) for (const y of [1.36, 3.9]) k.box(s * 1.24, y, 0, .1, .12, 12.36, 0xcfcfcf); for (const x of [-.8, -.3, .3, .8]) k.cyl(x, 2.6, 6.19, .025, 2.4, 0xbdbdbd, 0, 5); k.box(0, 2.6, -6.17, 2.3, 2.4, .02, 0xd2d2d2); }
  if (t === 'tank') { const g = new THREE.CylinderGeometry(1.28, 1.28, 11.4, 20).rotateX(Math.PI / 2).translate(0, 2.55, 0); k.add(g, 0xd4d2c8); for (const s of [-1, 1]) { k.add(new THREE.SphereGeometry(1.28, 18, 8).scale(1, 1, .3).translate(0, 2.55, s * 5.7), 0xc4c2b8); k.box(0, 1.5, s * 4.4, 2.1, .7, .3, steel); } k.cyl(0, 3.92, 0, .42, .34, 0x9a9c9c, 0, 14); k.box(0, 3.86, 0, .6, .05, 8, 0x7d8182); for (let i = 0; i < 8; i++) k.box(1.32, 1.5 + i * .3, .5, .04, .04, .5, 0x6d7173); k.box(0, 2.3, 0, 2.6, .28, 11.3, 0xc8552f); }
  if (t === 'coach') { const c = 0xe8dcc0, r = 0x7a2a24; k.box(0, 2.45, 0, 2.8, 2.5, L - .5, c); k.box(0, 1.6, 0, 2.84, .82, L - .48, r); k.box(0, 3.78, 0, 2.62, .24, L - .5, 0x7f8587); k.box(0, 3.92, 0, 1.9, .14, L - .7, 0x8d9294); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { k.box(s * 1.41, 2.75, -7.9 + i * 1.98, .04, 1.02, 1.5, 0xb39a68); k.box(s * 1.42, 2.75, -7.9 + i * 1.98, .04, .9, 1.36, 0x1d282e); } for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(s * 1.42, 2.3, e * 9.65, .04, 2, .8, r); k.box(0, .75, 0, 2.2, .5, 5, 0x3a3d3f); for (const e of [-1, 1]) k.box(0, 2.3, e * (H - .18), 1.3, 2.3, .34, dark); }
  return k.done();
}
function lit(t) { const k = kit(); if (t === 'loco') { for (const s of [-1, 1]) k.box(s * .72, 1.72, 9.12, .3, .2, .04, 0xffffff); k.box(0, 3.84, 8.0, .44, .2, .06, 0xffffff); } else for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(s * 1.445, 2.75, -7.9 + i * 1.98, .01, .84, 1.3, 0xffffff); return k.done(); }

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), F = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), C3 = new THREE.Color();
export class Trains {
  constructor(world) { this.w = world; this.train = null; this.wait = 9; this.n = 1; this.look = 0; this.box = []; this.group = new THREE.Group(); this.group.name = 'trains'; this.stats = { ran: 0, seen: null }; }
  clear() { this.train = null; this.box.length = 0; this.group.visible = false; this.wait = Math.min(this.wait, 9); this.hush(); }
  meshes() {
    if (this.m) return; this.paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .12 }); this.glow = new THREE.MeshStandardMaterial({ color: 0x9a978a, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .4 }); this.m = {};
    for (const t in CARS) { const m = this.m[t] = new THREE.InstancedMesh(model(t), this.paint, 26); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; if (t === 'box') m.setColorAt(0, C3.set(0xffffff)); this.group.add(m); } for (const t of ['loco', 'coach']) { const m = this.m[t + '+'] = new THREE.InstancedMesh(lit(t), this.glow, 26); m.frustumCulled = false; m.count = 0; this.group.add(m); }
  }
  lines(x, z, r) { return this.w.land.lines(x - r, z - r, x + r, z + r, k => k === 16).filter(l => !l.tunnel); }   // an underground line has no train you could see, and none may run over the ground above it
  /* rail height over a place on the line: the bridge as it is drawn where one stands, the ground otherwise */
  y(o) {
    const w = this.w, l = o.way; if (l.bridge) { const t = w.tileAt(o.x, o.z), r = t?.data?.rails?.find(q => q.span?.id === l.id); if (r) return levelAt(r.span, o.x - t.ox, o.z - t.oz) + RAIL; }
    return w.heightAt(o.x, o.z) + RAIL;
  }
  /* put a train on the line near you, with both ends of the run out of sight */
  call(n = this.n++) {
    const w = this.w, f = w.focus(), L = this.lines(f.x, f.z, 4200), T = consist(n), short = new Set(); let C, me;
    for (let i = 0; ; i++) { C = i < 12 ? chain(L, f.x, f.z, REACH, short) : null; if (!C) return false; if (h1(n, 13) > .5) flip(C); me = along(C, f.x, f.z); if (me.d - T.len >= FAR && C.len - me.d >= FAR) break; for (const id of C.used) short.add(id); }   // a yard siding is too short for a run: try the next line out
    // start where the last wagon is still out of sight, but no further off than a minute's run
    const d = Math.max(T.len, me.d - Math.max(FAR, T.v * 55)); this.train = { ...T, C, d, speed: T.v, me: me.d, horn: 0, n }; this.meshes(); this.group.visible = true; for (const k in this.m) this.m[k].count = 0; this.stats.ran++; this.crossings(); return true;
  }
  /* where roads cross the line, found once a run: metres along it */
  crossings() { const T = this.train, w = this.w, out = []; for (let d = 0; d < T.C.len; d += 60) { const p = at(T.C, d); if (Math.hypot(p.x - w.walker.x, p.z - w.walker.z) > 1600) continue; for (const e of w.graph.cells?.size ? [w.graph.nearest(p.x, p.z, 45, true)] : []) if (e) { const q = along(T.C, e.x, e.z, d - 60, d + 60); if (q.off < 5 && !out.some(o => Math.abs(o - q.d) < 80)) out.push(q.d); } } T.cross = out; }
  update(dt) {
    const w = this.w; if (!w.ready || !w.land?.on || !w.frame) return; const f = w.focus();
    if (!this.train) { this.hush(); if (this.group.visible) this.group.visible = false; if ((this.wait -= dt) > 0) return; this.wait = this.call() ? 0 : 6; if (!this.train) return; }
    const T = this.train; if (T.frame && T.frame !== w.frame) { this.clear(); return; } T.frame = w.frame;
    if ((this.look -= dt) < 0) { this.look = 2.5; const e = T.C.pts.at(-1); if (T.C.len - T.d < 1800 && Math.hypot(e.x - f.x, e.z - f.z) < 5000 && grow(T.C, this.lines(e.x, e.z, 1500), f.x, f.z, 5200, false)) measure(T.C); this.crossings(); }
    const left = T.C.len - T.d - 4, want = Math.min(T.v, Math.sqrt(Math.max(0, .9 * left))); T.speed += Math.max(-3 * dt, Math.min(.5 * dt, want - T.speed)); T.d += T.speed * dt; const nose = at(T.C, T.d), tail = at(T.C, T.d - T.len), dn = Math.hypot(nose.x - f.x, nose.z - f.z), dt2 = Math.hypot(tail.x - f.x, tail.z - f.z), me = along(T.C, f.x, f.z, T.d - T.len - 400, T.d + 400);
    if ((T.speed < .3 || T.d - T.len > me.d) && Math.min(dn, dt2) > (T.speed < .3 ? FAR : 1500) || Math.min(dn, dt2, me.off + 1) > 5600) { this.clear(); this.wait = 50 + 70 * h1(this.n, 17); return; }
    this.place(T); this.meet(T, dt); this.stop(T); this.sound(T, f, dt, dn);
  }
  place(T) {
    const w = this.w, n = {}; this.box.length = 0; this.group.position.set(0, 0, 0); if (this.group.parent !== w.group) w.group.add(this.group); const f = w.focus();
    for (const c of T.cars) { const mid = T.d - c.back; if (mid < 0) continue; const B = CARS[c.t][1], a = at(T.C, mid + B), b = at(T.C, mid - B); if (Math.hypot(a.x - f.x, a.z - f.z) > 4200) continue; P0.set(a.x - w.origin.x, this.y(a), a.z - w.origin.z); P1.set(b.x - w.origin.x, this.y(b), b.z - w.origin.z); F.subVectors(P0, P1); if (F.lengthSq() < .5) continue; F.normalize(); if (c.turn) F.negate(); X.set(F.z, 0, -F.x).normalize(); Y.crossVectors(F, X); M.makeBasis(X, Y, F); Q.setFromRotationMatrix(M); P0.add(P1).multiplyScalar(.5); M.compose(P0, Q, ONE);
      const m = this.m[c.t], i = n[c.t] = (n[c.t] ?? -1) + 1; m.setMatrixAt(i, M); if (c.t === 'box') m.setColorAt(i, C3.setHex(TINT[c.tint])); const g = this.m[c.t + '+']; if (g) g.setMatrixAt(i, M);
      if (Math.hypot(P0.x + w.origin.x - f.x, P0.z + w.origin.z - f.z) < 60) this.box.push({ x: P0.x + w.origin.x, y: P0.y, z: P0.z + w.origin.z, dx: c.turn ? -F.x : F.x, dz: c.turn ? -F.z : F.z, h: CARS[c.t][0] / 2, first: c === T.cars[0] }); }
    for (const k in this.m) { const m = this.m[k], c = (n[k.replace('+', '')] ?? -1) + 1; m.count = c; if (!k.endsWith('+')) { const f = w.focus(), e = m.instanceMatrix.array; let d = 1e9; for (let i = 0; i < c; i++) d = Math.min(d, Math.hypot(e[i * 16 + 12] + w.origin.x - f.x, e[i * 16 + 14] + w.origin.z - f.z)); m.visible = d < 2600; m.castShadow = d < 180; }   /* a train across town throws no shadow you can see */ if (c) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } } this.glow.emissiveIntensity = Math.max(.25, Math.min(1, (.5 - w.a.env.day) * 3)) * 2.6;
  }
  /* the wagon at a place: { b, side, on } with side the signed distance from its middle line */
  touch(x, z, y, r) { for (const b of this.box) { const ex = x - b.x, ez = z - b.z, l = ex * b.dx + ez * b.dz, s = ex * b.dz - ez * b.dx; if (Math.abs(l) < b.h + r && Math.abs(s) < 1.5 + r && Math.abs(y - b.y) < 3.6) return { b, l, s }; } return null; }
  /* walls: slide along a standing or passing train */
  push(x, z, r, y) { const t = this.box.length ? this.touch(x, z, y, r) : null; if (!t) return null; const e = (t.s < 0 ? -1 : 1) * (1.5 + r) - t.s; return { x: x + t.b.dz * e, z: z - t.b.dx * e }; }
  meet(T) {
    const w = this.w; if (!this.box.length || w.god || w.home || w.tour.mode || w.launch.root.visible) return; const c = w.car, d = w.driving, o = d ? c : w.walker, t = this.touch(o.x, o.z, o.y, d ? .9 : .35); if (!t) return; const e = (t.s < 0 ? -1 : 1) * (1.5 + (d ? 1.1 : .4)) - t.s;
    if (T.speed > 3 && t.b.first && t.l > t.b.h - 3.2 && !d) { w.hitPlayer({ yaw: Math.atan2(t.b.dx, t.b.dz) + (t.s < 0 ? -.7 : .7) }, T.speed, 'a train'); return; }
    o.x += t.b.dz * e; o.z -= t.b.dx * e; if (d) { if (T.speed > 3 && !(this.bump > w.sim.time)) { this.bump = w.sim.time + 1.5; w.sim.events.emit('crash', c.x, c.z, { strength: .9, radius: 60, ttl: 25, by: 'traffic' }); w.a.player.hp = Math.max(1, (w.a.player.hp || 120) - Math.round(T.speed * 1.4)); w.say('Hit by a train · ' + Math.round(w.a.player.hp) + ' HP left', 2600); c.x += t.b.dz * Math.sign(e) * 1.6; c.z -= t.b.dx * Math.sign(e) * 1.6; } c.speed *= .8; }
  }
  /* traffic waits short of the rails from ten seconds before the train until it has gone */
  stop(T) {
    const w = this.w, now = w.sim.time; if (this.gate > now && this.gate < now + 1) return; this.gate = now + .25; if (!T.cross?.length) return; const live = T.cross.filter(d => d > T.d - T.len - 6 && d < T.d + T.speed * 10); if (!live.length) return; const at0 = live.map(d => at(T.C, d));
    for (const a of w.sim.actors.values()) { if (a.gone) continue; for (const p of at0) { const ex = a.x - p.x, ez = a.z - p.z; if (ex * ex + ez * ez > 900) continue; const s = Math.abs(ex * p.dz - ez * p.dx); if (s > 4.2 && s < (a.kind === 'car' ? 11 : 6.5) && (a.railGap === undefined || s <= a.railGap + .02)) a.stopT = Math.max(a.stopT || 0, now + .6); a.railGap = s; } }
  }
  // ---- sound: a rolling rumble with the beat of the rail joints, and a two-tone horn ----
  hush() { if (this.snd) this.snd.g.gain.setTargetAtTime(0, this.snd.c.currentTime, .3); }
  sound(T, f, dt, dn) {
    const fx = this.w.a.fx, c = fx?.sound && fx.audio?.state === 'running' ? fx.audio : null; if (!c) { this.hush(); return; }
    if (!this.snd) { const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = (Math.random() * 2 - 1) * .25 + l * 7; } const s = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 240; g.gain.value = 0; s.connect(lp); lp.connect(g); g.connect(fx.out); s.start(); this.snd = { c, g, lp }; }
    const near = along(T.C, f.x, f.z, T.d - T.len, T.d).off, v = Math.min(1, T.speed / 17) / (1 + (near / 38) ** 2), t = c.currentTime; this.snd.g.gain.setTargetAtTime(v * .5, t, .15); this.snd.lp.frequency.setTargetAtTime(160 + 520 * v, t, .15);
    T.beat = (T.beat || 0) + T.speed * dt; if (T.beat > 13.2) { T.beat %= 13.2; if (near < 70) fx.play?.('thud', .3 * v, this.spot(T, f)); }
    T.horn -= dt; const ahead = T.cross?.some(d => d > T.d + 40 && d < T.d + T.speed * 9), me = along(T.C, f.x, f.z, T.d, T.d + 260); if (T.horn < 0 && T.speed > 4 && dn < 1500 && (ahead || me.off < 6 && me.d > T.d)) { T.horn = me.off < 6 ? 3.5 : 14; this.horn(c, fx, dn); }
  }
  spot(T, f) { const p = at(T.C, along(T.C, f.x, f.z, T.d - T.len, T.d).d), w = this.w; return { x: p.x - w.origin.x, y: w.walker.y + 1, z: p.z - w.origin.z }; }
  horn(c, fx, d) { this.stats.horn = (this.stats.horn || 0) + 1; const v = .16 / (1 + (d / 170) ** 2), t0 = c.currentTime + Math.min(3, d / 343); for (const [a, len] of [[0, 1.1], [1.45, 1.7]]) for (const hz of [277, 329, 415]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(), t = t0 + a; o.type = 'sawtooth'; o.frequency.value = hz; l.type = 'lowpass'; l.frequency.value = Math.max(500, 1700 - d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .08); g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + .22); o.connect(l); l.connect(g); g.connect(fx.out); o.start(t); o.stop(t + len + .3); } }
}
