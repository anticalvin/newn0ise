// Pylons: the real high-voltage lines of South Africa. tools/world/power.py takes every mapped line of 88 kV and up with its mapped towers out of OpenStreetMap; this draws the ones
// near you. Positions and voltages are mapped data. Tower shapes, heights and the sag of the wires are drawn to suit the voltage, not surveyed.
import * as THREE from 'three';

const NEAR = 2600, MOVE = 220, CELL = .05, SPAN = 420;

/* [height, half base, half waist, cross-arms [y, half width], wire points across [x, y]] by size */
const KIND = [
  { h: 22, base: 1.5, top: .55, arms: [[15.2, 3.1], [18.2, 2.7], [21, 2.3]], wires: [[-3, 14.2], [3, 14.2], [-2.6, 17.2], [2.6, 17.2], [-2.2, 20], [2.2, 20], [0, 22]] },
  { h: 38, base: 4.1, top: 1.15, arms: [[27, 10.5], [36.5, 6.6]], wires: [[-10, 24], [0, 24], [10, 24], [-9.3, 24], [.7, 24], [9.3, 24], [-6.4, 37.6], [6.4, 37.6]] },
];
const size = kv => kv >= 220 ? 1 : 0;

/* angle-iron lattice: four tapering legs, a cross on every face of every panel, trussed arms and hanging insulators */
export function tower(K) {
  const P = [], N = [], C = [], a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  const bar = (x0, y0, z0, x1, y1, z1, w, shade = 1) => { a.set(x0, y0, z0); b.set(x1, y1, z1); d.copy(b).sub(a).normalize(); u.crossVectors(d, Math.abs(d.y) > .9 ? side : up).normalize(); v.crossVectors(d, u); const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [u.x * p * w + v.x * q * w, u.y * p * w + v.y * q * w, u.z * p * w + v.z * q * w]);
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], n = [p[0] + q[0], p[1] + q[1], p[2] + q[2]], L = Math.hypot(...n) || 1; for (const [e, o] of [[a, p], [b, p], [b, q], [a, p], [b, q], [a, q]]) { P.push(e.x + o[0], e.y + o[1], e.z + o[2]); N.push(n[0] / L, n[1] / L, n[2] / L); C.push(shade, shade, shade); } } };
  const waist = K.arms[0][0] - 1.5, r = y => y < waist ? K.base + (K.top - K.base) * Math.pow(y / waist, .8) : K.top, big = K.h > 30, w = big ? .085 : .055, levels = [0]; for (let y = 0; y < K.h - .5;) { y = Math.min(K.h, y + Math.max(big ? 1.9 : 1.2, r(y) * 1.75)); levels.push(y); }
  for (let i = 1; i < levels.length; i++) { const y0 = levels[i - 1], y1 = levels[i], p = r(y0), q = r(y1); for (const [sx, sz, tx, tz] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) { bar(sx * p, y0, sz * p, sx * q, y1, sz * q, w * 1.35); bar(sx * p, y0, sz * p, tx * q, y1, tz * q, w * .6); bar(tx * p, y0, tz * p, sx * q, y1, sz * q, w * .6); if (i % 2) bar(sx * q, y1, sz * q, tx * q, y1, tz * q, w * .6); } }
  for (const [y, half] of K.arms) for (const s of [-1, 1]) { const q = r(y), rise = big ? 1.7 : .9, n = big ? 5 : 3; for (const z of [-1, 1]) { bar(s * q, y, z * q, s * half, y, 0, w * .9); bar(s * q, y + rise, z * q, s * half, y, 0, w * .75); for (let i = 1; i < n; i++) { const t = i / n, t2 = (i - .5) / n; bar(s * (q + (half - q) * t), y, z * q * (1 - t), s * (q + (half - q) * t2), y + rise * (1 - t2), z * q * (1 - t2), w * .5); } } }
  for (const [x, y] of K.wires) { const arm = K.arms.reduce((m, q) => q[0] >= y - .01 && (!m || q[0] < m[0]) ? q : m, null); if (arm && arm[0] - y > .3) bar(x, y, 0, x, arm[0], 0, w * 1.5, .42); }
  const g = new THREE.BufferGeometry(); for (const [k, x] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(x), 3)); g.computeBoundingSphere(); return g;
}

/* one line of the file as points: [lon, lat, stands] in degrees. Where nobody mapped a tower, bends carry one and long gaps are filled every 420 m. */
export function expand([kv, d, flags], q) {
  const out = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; out.push([x / q, y / q, flags ? flags[i / 2] === '1' : true]); } if (flags) return out;
  const full = []; for (let i = 0; i < out.length; i++) { if (i) { const [ax, ay] = out[i - 1], [bx, by] = out[i], n = Math.ceil(Math.hypot((bx - ax) * Math.cos(ay * Math.PI / 180), by - ay) * 111320 / SPAN); for (let k = 1; k < n; k++) full.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n, true]); } full.push(out[i]); } return full;
}

export class Pylons {
  constructor(world, url = 'data/world/za/power.json') {
    this.w = world; this.url = url; this.group = new THREE.Group(); this.group.name = 'pylons'; this.at = null; this.state = 'idle'; this.near = []; this.stats = { lines: 0, towers: 0, spans: 0 };
    this.mat = new THREE.MeshStandardMaterial({ color: 0x9aa0a2, roughness: .55, metalness: .45, vertexColors: true }); this.wire = new THREE.LineBasicMaterial({ color: 0x23272a, transparent: true, opacity: .8, depthWrite: false }); this.wire.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvFar = -mvPosition.z;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFar;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= clamp(110. / max(vFar, 1.), .035, 1.);'); };   // a cable is 3 cm thick and a pixel is not: far ones cover less of it
    this.tm = KIND.map(K => { const m = new THREE.InstancedMesh(tower(K), this.mat, 1); m.count = 0; return m; });
  }
  async load() {
    if (this.state !== 'idle') return; this.state = 'loading';
    try { const r = await fetch(this.url); if (!r.ok) throw new Error('HTTP ' + r.status); const f = await r.json(), cells = this.cells = new Map(); this.lines = f.lines.map(l => ({ k: size(l[0]), kv: l[0], p: expand(l, f.q) }));
      this.lines.forEach((l, i) => { const seen = new Set(); l.p.forEach(([x, y], n) => { const k = Math.floor(x / CELL) + ',' + Math.floor(y / CELL); let c = cells.get(k); if (!c) cells.set(k, c = new Map()); const e = c.get(i); if (!e) c.set(i, [n, n]); else e[1] = n; seen.add(k); }); }); this.stats.lines = this.lines.length; this.state = 'ready'; this.at = null; }
    catch (e) { this.state = 'failed'; console.warn('power lines', e.message); }
  }
  update(f) {
    const w = this.w; if (!w.frame) return; if (this.state === 'idle') { if (!w.settling) this.load(); return; } if (this.state !== 'ready') return;
    const A = this.at; if (A && A.frame === w.frame && A.gen === w.heightGen && Math.hypot(f.x - A.x, f.z - A.z) < MOVE) { this.group.position.set(A.ox - w.origin.x, 0, A.oz - w.origin.z); return; }
    if (A && A.frame === w.frame && Math.hypot(f.x - A.x, f.z - A.z) < MOVE && performance.now() - A.t < 2500) { this.group.position.set(A.ox - w.origin.x, 0, A.oz - w.origin.z); return; }   // ground still streaming: settle the feet at most every few seconds
    this.build(f);
  }
  build(f) {
    const w = this.w, q = w.frame.toLatLon(f.x, f.z), ox = w.origin.x, oz = w.origin.z, i0 = Math.floor(q.lon / CELL), j0 = Math.floor(q.lat / CELL), found = new Map(); this.at = { x: f.x, z: f.z, ox, oz, frame: w.frame, gen: w.heightGen, t: performance.now() };
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [l, [a, b]] of this.cells.get((i0 + i) + ',' + (j0 + j)) || []) { const e = found.get(l); if (e) { e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], b); } else found.set(l, [a, b]); }
    const list = [[], []], V = []; this.near = [];
    for (const [l, [a, b]] of found) { const L = this.lines[l], K = KIND[L.k], pts = []; for (let n = Math.max(0, a - 1); n <= Math.min(L.p.length - 1, b + 1); n++) { const [lon, lat, up] = L.p[n], p = w.frame.toLocal(lat, lon); if (up || !n || n === L.p.length - 1) pts.push({ x: p.x, z: p.z, up }); }
      const R = pts.map(p => Math.hypot(p.x - f.x, p.z - f.z) < NEAR); pts.forEach((p, i) => { if (!R[i] && !R[i - 1] && !R[i + 1]) return; p.y = w.heightAt(p.x, p.z); const s = pts[i - 1] || p, e = pts[i + 1] || p; p.yaw = Math.atan2(e.x - s.x, e.z - s.z); });
      pts.forEach((p, i) => { if (R[i] && p.up) { list[L.k].push(p); if (Math.hypot(p.x - f.x, p.z - f.z) < 400) this.near.push({ x: p.x, z: p.z, r: K.base }); } const e = pts[i + 1]; if (!e || !(R[i] || R[i + 1])) return; const span = Math.hypot(e.x - p.x, e.z - p.z); if (span > 1400 || span < 5) return; this.stats.spans++;
        const sag = Math.min(K.h * .24, span * span * .000045 + .4), M = 8, turn = Math.cos(e.yaw - p.yaw) < 0 ? -1 : 1; for (const [wx, wy] of K.wires) { const A = [p.x + Math.cos(p.yaw) * wx, p.y + wy, p.z - Math.sin(p.yaw) * wx], B = [e.x + Math.cos(e.yaw) * wx * turn, e.y + wy, e.z - Math.sin(e.yaw) * wx * turn], at = t => { V.push(A[0] + (B[0] - A[0]) * t - ox, A[1] + (B[1] - A[1]) * t - sag * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t - oz); }; for (let m = 0; m < M; m++) { at(m / M); at((m + 1) / M); } } }); }
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(); this.stats.towers = 0;
    list.forEach((T, k) => { let m = this.tm[k]; if (m.instanceMatrix.count < T.length || !m.parent) { const g = m.geometry; m.removeFromParent(); m.dispose(); m = this.tm[k] = new THREE.InstancedMesh(g, this.mat, Math.ceil(T.length * 1.3) + 6); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; this.group.add(m); } T.forEach((p, i) => m.setMatrixAt(i, M4.compose(v.set(p.x - ox, p.y - .25, p.z - oz), Q.setFromAxisAngle(Y, p.yaw), one))); m.count = T.length; m.instanceMatrix.needsUpdate = true; this.stats.towers += T.length; });
    this.lineMesh?.geometry.dispose(); this.lineMesh?.removeFromParent(); this.lineMesh = null; if (V.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); this.lineMesh = new THREE.LineSegments(g, this.wire); this.lineMesh.frustumCulled = false; this.group.add(this.lineMesh); }
    this.group.position.set(0, 0, 0);
  }
  /* a leg you can walk or drive into: pushes a circle out of the foot of a tower, or returns null */
  push(x, z, r) { for (const t of this.near) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), R = t.r + r; if (d < R) { const k = R / (d || 1); return { x: t.x + (dx || .01) * k, z: t.z + dz * k }; } } return null; }
  dispose() { this.lineMesh?.geometry.dispose(); for (const m of this.tm) { m.geometry.dispose(); m.dispose(); } this.mat.dispose(); this.wire.dispose(); this.group.removeFromParent(); }
}
