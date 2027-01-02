// What a bullet runs into. Containers, yard walls, parked cars, benches and the houses on the plots stop a shot, yours and theirs, so anything solid is cover. Where it lands it leaves a hole, a puff of what the thing is made of, and glass or splinters; brass falls out of the gun.
// Pools: 140 holes, 40 cases, 90 specks. Nothing is allocated while you shoot.
import * as THREE from 'three';
import {softPointMap} from './soft-point.js';
import { FIRM } from './stage.js';
import { BREAKS } from './smash.js';
import { wallHit } from './graffiti.js';

/* a ray against one solid { c, h, q }: where it goes in, and which way that face looks, or null. A ray that starts inside does not count: you can shoot over what you lean on */
export function rayBox(o, d, b, max = 1e9) {
  const a = 2 * Math.atan2(b.q[1], b.q[3]), c = Math.cos(a), s = Math.sin(a), X = o.x - b.c[0], Z = o.z - b.c[2], p = [X * c - Z * s, o.y - b.c[1], X * s + Z * c], v = [d.x * c - d.z * s, d.y, d.x * s + d.z * c]; let t0 = -1e9, t1 = 1e9, ax = -1;
  for (let i = 0; i < 3; i++) { const h = b.h[i]; if (Math.abs(v[i]) < 1e-9) { if (Math.abs(p[i]) > h) return null; continue; } let lo = (-h - p[i]) / v[i], hi = (h - p[i]) / v[i]; if (lo > hi) [lo, hi] = [hi, lo]; if (lo > t0) { t0 = lo; ax = i; } t1 = Math.min(t1, hi); if (t0 > t1) return null; }
  if (t0 <= 0 || t0 > max || ax < 0) return null; const n = [0, 0, 0]; n[ax] = v[ax] > 0 ? -1 : 1; return { t: t0, n: [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c] };
}
/* the first solid along a ray between `from` and `max` metres */
export function firstBox(boxes, o, d, max, from = 0) { let best = null; for (const b of boxes) { if (b.gone) continue; const r = rayBox({ x: o.x + d.x * from, y: o.y + d.y * from, z: o.z + d.z * from }, d, b, (best ? best.t : max) - from); if (r) best = { t: r.t + from, n: r.n, b }; } return best; }
/* what a thing is made of, from its name: it decides the sound, the colour of the puff and whether it leaves a hole */
export function madeOf(name = '') { if (/container|skip|tank|jojo|drum|barrel|locker|cabinet|fridge|stillage|AUTO|FR\d|rail|palisade|fence|bin|trolley|crane|car$/i.test(name)) return 'metal'; if (/crate|pallet|timber|bench|table|wood|carton|stall|counter|shelf|bed|settee|kiosk/i.test(name)) return 'wood'; if (/tree|V\d\d|shrub|hedge|plant/i.test(name)) return 'leaf'; return 'stone'; }
const PUFF = { metal: 0xffd9a0, wood: 0xb08a5c, stone: 0xb9b2a6, leaf: 0x7f9a58, earth: 0x8d7a5e, glass: 0xcfe6ee }, SOUND = { metal: 'barrel', wood: 'crate', stone: 'rock', leaf: 'stepSand', earth: 'stepSand', glass: 'glass' };
const HOLES = 140, CASES = 40, SPECKS = 90;

export class Cover {
  constructor(world) { this.w = world; this.n = this.k = this.s = 0; this.stats = { stopped: 0, holes: 0, broken: 0, cases: 0 }; this.v = new THREE.Vector3(); }
  /* everything solid beside a line, region metres */
  solids(ax, az, bx, bz) { const w = this.w, x = (ax + bx) / 2, z = (az + bz) / 2, r = Math.hypot(bx - ax, bz - az) / 2 + 4, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1; return [...(w.stage?.boxes(x, z, r) || []), ...(w.clutter?.boxes(x, z, r) || []), ...(w.shopWalls?.(x, z, r) || [])].filter(b => !b.gone && Math.abs((b.c[0] - ax) * dz - (b.c[2] - az) * dx) / L < Math.hypot(b.h[0], b.h[2]) + .1); }
  /* does something stand between two points? { x, y, z } in region metres */
  between(a, b) { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, L = Math.hypot(d.x, d.y, d.z); if (L < .6) return null; d.x /= L; d.y /= L; d.z /= L; return firstBox(this.solids(a.x, a.z, b.x, b.z), a, d, L - .35, .2); }
  /* a shot of yours from `o` along `d`: the first solid it meets after `from` metres */
  meets(o, d, from, range, list) { const r = Math.min(range, 90); return firstBox(list || this.solids(o.x, o.z, o.x + d.x * r, o.z + d.z * r), o, d, r, from); }
  make() {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(8,8,9,1)'); r.addColorStop(.28, 'rgba(14,13,12,.95)'); r.addColorStop(.42, 'rgba(150,143,132,.6)'); r.addColorStop(1, 'rgba(150,143,132,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0), pool = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, zero); return m; };
    this.holes = pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), HOLES); this.holes.name = 'bullet holes'; this.hole = Array.from({ length: HOLES }, () => null);
    this.cases = pool(new THREE.CylinderGeometry(.0065, .0065, .026, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .85, roughness: .32 }), CASES); this.cases.name = 'cases'; for (let i = 0; i < CASES; i++) this.cases.setColorAt(i, new THREE.Color(0xd9a441)); this.cs = Array.from({ length: CASES }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, w: 0, big: 1 }));
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPECKS * 3).fill(-9999), 3)); pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPECKS * 3), 3)); this.dust = new THREE.Points(pg, new THREE.PointsMaterial({ map:softPointMap(), size: .085, vertexColors: true, transparent: true, opacity: .85, depthWrite: false })); this.dust.frustumCulled = false; this.dv = new Float32Array(SPECKS * 3); this.dl = new Float32Array(SPECKS);
    this.group = new THREE.Group(); this.group.name = 'shots'; this.group.add(this.holes, this.cases, this.dust); this.w.group.add(this.group); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(); this.Z = new THREE.Vector3(0, 0, 1); this.ox = this.w.origin.x; this.oz = this.w.origin.z;
  }
  puff(x, y, z, n, of, k = 7) { if (!this.group) this.make(); const P = this.dust.geometry.attributes, c = this.col ||= new THREE.Color(); c.setHex(PUFF[of] || PUFF.stone); for (let i = 0; i < k; i++) { const j = this.s++ % SPECKS, u = () => Math.random() - .5; P.position.setXYZ(j, x - this.w.origin.x, y, z - this.w.origin.z); P.color.setXYZ(j, c.r, c.g, c.b); this.dv.set([n[0] * 1.8 + u() * 1.6, n[1] * 1.8 + 1 + u() * 1.4, n[2] * 1.8 + u() * 1.6], j * 3); this.dl[j] = .35 + Math.random() * .3; } P.color.needsUpdate = P.position.needsUpdate = true; }
  /* a round lands here. n: which way the surface looks; of: what it is made of */
  mark(x, y, z, n, of, own = true) {
    if (!this.group) this.make(); this.puff(x, y, z, n, of); if ((this.quiet || 0) < performance.now()) { this.quiet = performance.now() + 70; this.w.a.fx?.play?.(SOUND[of] || 'rock', own ? .3 : .45, { x: x - this.w.origin.x, y, z: z - this.w.origin.z }); }
    if (of === 'leaf' || of === 'glass') return; const i = this.n++ % HOLES, size = of === 'earth' ? .16 : of === 'metal' ? .075 : .11; this.hole[i] = { x: x + n[0] * .012, y: y + n[1] * .012, z: z + n[2] * .012, q: new THREE.Quaternion().setFromUnitVectors(this.Z, this.v.set(...n)), s: size * (.8 + Math.random() * .5) }; this.set(i); this.stats.holes++;
  }
  set(i) { const h = this.hole[i]; this.holes.setMatrixAt(i, h ? this.M.compose(this.v.set(h.x - this.w.origin.x, h.y, h.z - this.w.origin.z), h.q, this.S.setScalar(h.s)) : this.M.makeScale(0, 0, 0)); this.holes.instanceMatrix.needsUpdate = true; }
  /* your round met solid `b`: light things of a scene go to pieces, the rest take a hole */
  hit(q, o, d) {
    const w = this.w, b = q.b, x = o.x + d.x * q.t, y = o.y + d.y * q.t, z = o.z + d.z * q.t, name = b.of?.[0] || (b.h[0] === .86 ? 'car' : ''); this.stats.stopped++; let of = madeOf(name); if (name === 'car' && y > b.c[1] + b.h[1] * .2) of = 'glass'; this.mark(x, y, z, q.n, of);
    if (of === 'glass') w.smash?.burst(x, y - .4, z, 5, .05, [0xcfe6ee, 0xa8c8d4], d.x * 1.5, d.z * 1.5, 1.4, true);
    if (b.of && !b.wall && !b.of[7] && !FIRM.test(name) && b.h[0] * b.h[1] * b.h[2] < .16) { b.hurt = (b.hurt || 0) + 1; if (b.hurt > 1) for (const S of w.stage.sets.values()) if (S.L.items.includes(b.of)) { w.smash?.scene(S, b.of, d.x * 2.6, d.z * 2.6, .5); this.stats.broken++; break; } }
    return [x, y, z];
  }
  /* bins, crates of fruit and hydrants are not solid, but they burst when a round goes through them */
  small(o, d, max) {
    const w = this.w, t = w.tileAt(o.x, o.z), S = t && w.clutter?.sets.get(t.key); if (!S || !w.smash) return; const h = Math.hypot(d.x, d.z) || 1;
    for (const c of S.cells.values()) { if (Math.abs(c.x - o.x) > 130 || Math.abs(c.z - o.z) > 130) continue; for (const q of c.small) { if (q.gone || !BREAKS[q[4]]) continue; const X = q[0] + t.ox - o.x, Z = q[2] + t.oz - o.z, f = (X * d.x + Z * d.z) / h, e = Math.abs(X * d.z - Z * d.x) / h; if (f < .8 || f / h > Math.min(max, 45) || e > .38) continue; const y = o.y + d.y * f / h - q[1]; if (y < 0 || y > 1.05) continue; w.smash.break(S, q, d.x * 3, d.z * 3, .35); this.stats.broken++; return; } }
  }
  /* a mapped building or the ground took it: the hole lies on its wall */
  shell(p, o, d) { const w = this.w; if (p[1] <= w.groundAt(p[0], p[2], p[1] + 1) + .12) return this.mark(p[0], p[1], p[2], [0, 1, 0], 'earth'); const L = Math.hypot(p[0] - o.x, p[1] - o.y, p[2] - o.z), q = wallHit(w.bi.near(p[0], p[2], 2), o, d, L + .6); if (q && w.panes?.hit(q, d, true)) return this.mark(q.x, q.y, q.z, [q.nx, 0, q.nz], 'glass'); if (q) this.mark(q.x, q.y, q.z, [q.nx ?? -d.x, 0, q.nz ?? -d.z], 'stone'); else this.puff(p[0], p[1], p[2], [-d.x, .2, -d.z], 'stone'); }
  /* brass: out of the right side of the gun, one bounce, and it lies there */
  brass(m, yaw, kind, foot) { if (kind === 'revolver') return; if (!this.group) this.make(); const i = this.k++ % CASES, c = this.cs[i], s = Math.sin(yaw), o = Math.cos(yaw), r = 1.5 + Math.random() * .8; c.t = 9; c.foot = foot; c.p.set(m.x - s * .3, m.y + .02, m.z - o * .3); c.v.set(-o * r - s * .5, 1.7 + Math.random() * .7, s * r - o * .5); c.r = Math.random() * 6; c.w = 14 + Math.random() * 14; c.big = kind === 'shotgun' ? 2.4 : kind === 'rifle' ? 1.7 : 1; c.rang = 0; this.cases.setColorAt(i, (this.col ||= new THREE.Color()).setHex(kind === 'shotgun' ? 0xb8332a : 0xd9a441)); this.cases.instanceColor.needsUpdate = true; this.stats.cases++; }
  update(dt) {
    if (!this.group) return; const w = this.w; if (this.group.parent !== w.group) w.group.add(this.group); if (this.ox !== w.origin.x || this.oz !== w.origin.z) { const dx = this.ox - w.origin.x, dz = this.oz - w.origin.z; this.ox = w.origin.x; this.oz = w.origin.z; for (let i = 0; i < HOLES; i++) if (this.hole[i]) this.set(i); for (const c of this.cs) { c.p.x += dx; c.p.z += dz; } }
    let any = false; this.cs.forEach((c, i) => { if (c.t <= 0) return; any = true; c.t -= dt; if (c.v.lengthSq() > .0004) { c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.r += c.w * dt; if (c.p.y < c.foot + .01) { c.p.y = c.foot + .01; if (!c.rang++) w.a.fx?.play?.('shell', .25, c.p); c.v.y = Math.abs(c.v.y) > .7 ? -c.v.y * .35 : 0; c.v.x *= .5; c.v.z *= .5; c.w *= .4; if (!c.v.y) c.v.set(0, 0, 0); } } const f = Math.min(1, c.t) * c.big; this.cases.setMatrixAt(i, this.M.compose(c.p, this.Q.setFromEuler(this.E.set(c.v.lengthSq() ? c.r : 1.57, c.r * .7, 0)), this.S.set(c.t <= 0 ? 0 : f, c.t <= 0 ? 0 : f, c.t <= 0 ? 0 : f))); }); if (any) this.cases.instanceMatrix.needsUpdate = true;
    const P = this.dust.geometry.attributes.position; let live = false; for (let i = 0; i < SPECKS; i++) if (this.dl[i] > 0) { live = true; this.dl[i] -= dt; const j = i * 3; this.dv[j + 1] -= 5 * dt; if (this.dl[i] <= 0) P.setXYZ(i, 0, -9999, 0); else P.setXYZ(i, P.getX(i) + this.dv[j] * dt, P.getY(i) + this.dv[j + 1] * dt, P.getZ(i) + this.dv[j + 2] * dt); } if (live) P.needsUpdate = true;
  }
  clear() { if (!this.group) return; this.hole.fill(null); for (let i = 0; i < HOLES; i++) this.set(i); }
}
