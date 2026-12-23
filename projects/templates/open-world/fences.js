// Farm fences: posts and wire along both sides of a country road, a timber rail fence on some farms, and gaps where a gate or a track goes through. The roads are mapped; the fences are not.
// They are not a wall. Drive through one and its posts go down.
import * as THREE from 'three';
import { CLASSES, carriageWidth } from './roads.js';
import { h1 } from './stalls.js';

const KIND = /^(primary|secondary|tertiary|unclassified|trunk)$/, STEP = 7.5, RUN = 26, T = 1000, WIRES = [.38, .68, .98, 1.28];
/* fence posts of one square, in tile metres: runs of [x, z, dirx, dirz]. free(x, z): dry and out of buildings. */
export function plan(d, free = () => true) {
  if (!d.country || d.town) return []; const segs = [], out = []; for (const r of d.roads) { const c = CLASSES[r.c]; if (!c || r.tunnel) continue; const w = carriageWidth(r) / 2; for (let i = 0; i + 3 < r.p.length; i += 2) segs.push([r.p[i] / 10, r.p[i + 1] / 10, r.p[i + 2] / 10, r.p[i + 3] / 10, w, r.id]); }
  const cells = new Map(), C = 40; for (const s of segs) for (let i = Math.floor((Math.min(s[0], s[2]) - 14) / C); i <= Math.floor((Math.max(s[0], s[2]) + 14) / C); i++) for (let j = Math.floor((Math.min(s[1], s[3]) - 14) / C); j <= Math.floor((Math.max(s[1], s[3]) + 14) / C); j++) { const k = i * 1e4 + j; (cells.get(k) || cells.set(k, []).get(k)).push(s); }
  const gap = (x, z) => { let m = 99; for (const s of cells.get(Math.floor(x / C) * 1e4 + Math.floor(z / C)) || []) { const dx = s[2] - s[0], dz = s[3] - s[1], u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) - s[4]); } return m; };
  for (const r of d.roads) {
    if (!KIND.test(r.c) || r.bridge || r.tunnel || r.deck) continue; const off = carriageWidth(r) / 2 + 8, seed = r.id % 1000003, P = []; let L = 0; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i] / 10, z = r.p[i + 1] / 10; if (i) L += Math.hypot(x - P.at(-1)[0], z - P.at(-1)[1]); P.push([x, z, L]); } if (L < 40) continue;
    for (const e of [-1, 1]) { let run = null, k = 0; const end = () => { if (run && run.p.length > 2) out.push(run); run = null; };
      for (let s = STEP / 2, n = 0; s < L; s += STEP, n++) {
        while (k < P.length - 2 && P[k + 1][2] < s) k++; const a = P[k], b = P[k + 1], l = b[2] - a[2] || 1, u = (s - a[2]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, x = a[0] + (b[0] - a[0]) * u - dz * off * e, z = a[1] + (b[1] - a[1]) * u + dx * off * e, part = Math.floor(n / RUN);
        if (h1(seed, part, 211 + e) < .22 || n % RUN === RUN - 1 || x < 1 || z < 1 || x > T - 1 || z > T - 1 || gap(x, z) < 6.5 || !free(x, z)) { end(); continue; }   // some land is open, and every stretch has a way through
        const last = run?.p.at(-1); if (last && Math.hypot(last[0] - x, last[1] - z) > STEP * 1.6) end(); (run ||= { rail: h1(seed, 223 + e) < .16, p: [] }).p.push([x, z, dx, dz]);
      } end(); }
  } return out;
}
let G; const geo = () => G ||= { wire: new THREE.CylinderGeometry(.055, .07, 1.62, 6).translate(0, .6, 0), rail: new THREE.BoxGeometry(.15, 1.6, .15).translate(0, .55, 0), bar: new THREE.BoxGeometry(1, .13, .05) };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1), AX = new THREE.Vector3();
export class Fences {
  constructor(world) { this.w = world; this.sets = new Map(); this.post = new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: .95 }); this.timber = new THREE.MeshStandardMaterial({ color: 0x8d7355, roughness: .95 }); this.line = new THREE.LineBasicMaterial({ color: 0x55585a, transparent: true, opacity: .75 }); }
  build(t, H) {
    const w = this.w, runs = plan(t.data, (x, z) => !w.clutter?.sets.get(t.key)?.taken?.(x, z) && !w.bi.resolve(x + t.ox, z + t.oz, 1.2).moved && w.surface.classAt(x + t.ox, z + t.oz) !== 2); if (!runs.length) return; const g = new THREE.Group(), S = { t, g, posts: [], own: [], lines: null }; g.name = 'fences';
    for (const rail of [false, true]) { const l = runs.filter(r => r.rail === rail), n = l.reduce((a, r) => a + r.p.length, 0); if (!n) continue; const m = new THREE.InstancedMesh(rail ? geo().rail : geo().wire, rail ? this.timber : this.post, n), bars = rail ? new THREE.InstancedMesh(geo().bar, this.timber, (n - l.length) * 3) : null, seg = []; let i = 0, b = 0;
      for (const r of l) { let last = null; for (const [x, z, dx, dz] of r.p) { const y = H(x, z), lean = (h1(Math.round(x * 7), Math.round(z * 7)) - .5) * .09, q = { x, y, z, m, i, spans: [], down: false }; m.setMatrixAt(i++, M.compose(V.set(x, y, z), Q.setFromAxisAngle(AX.set(dx, 0, dz), lean), O)); S.posts.push(q);
          if (last) { const L = Math.hypot(x - last.x, y - last.y, z - last.z); if (rail) for (const h of [.42, .8, 1.18]) { Q.setFromUnitVectors(AX.set(1, 0, 0), W.set((x - last.x) / L, (y - last.y) / L, (z - last.z) / L)); bars.setMatrixAt(b, M.compose(V.set((x + last.x) / 2, (y + last.y) / 2 + h, (z + last.z) / 2), Q, W.set(L + .1, 1, 1))); const s = [bars, b++]; q.spans.push(s); last.spans.push(s); } else { const s = [null, seg.length / 3]; for (const h of WIRES) seg.push(last.x, last.y + h, last.z, x, y + h, z); q.spans.push(s); last.spans.push(s); } } last = q; } }
      m.castShadow = m.userData.shared = true; g.add(m); if (bars) { bars.castShadow = bars.userData.shared = true; g.add(bars); } if (seg.length) { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); S.lines = e; S.own.push(e); g.add(new THREE.LineSegments(e, this.line)); } }
    t.props.add(g); this.sets.set(t.key, S);
  }
  drop(t) { const S = this.sets.get(t.key); if (!S) return; this.sets.delete(t.key); for (const g of S.own) g.dispose(); S.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
  /* a post goes over the way the car is going, and its wires go with it */
  fell(S, q, vx, vz) {
    q.down = true; const L = Math.hypot(vx, vz) || 1; q.m.setMatrixAt(q.i, M.compose(V.set(q.x, q.y + .06, q.z), Q.setFromAxisAngle(AX.set(vz / L, 0, -vx / L), 1.42), O)); q.m.instanceMatrix.needsUpdate = true;
    for (const [bars, at] of q.spans) if (bars) { bars.setMatrixAt(at, M.makeScale(0, 0, 0)); bars.instanceMatrix.needsUpdate = true; } else { const p = S.lines.attributes.position; for (let k = at; k < at + WIRES.length * 2; k++) p.setY(k, -1e4); p.needsUpdate = true; }
  }
  update() {
    const w = this.w, f = w.focus(), c = w.car; for (const S of this.sets.values()) S.g.visible = Math.hypot(Math.max(0, S.t.ox - f.x, f.x - S.t.ox - T), Math.max(0, S.t.oz - f.z, f.z - S.t.oz - T)) < 420;
    if (!w.driving || !c || Math.abs(c.speed) < 2) return; const S = this.sets.get(w.tileAt(c.x, c.z)?.key); if (!S) return; const x = c.x - S.t.ox, z = c.z - S.t.oz, s = Math.sin(c.yaw), k = Math.cos(c.yaw), sg = Math.sign(c.speed), long = (c.cls?.len || 4.4) / 2 + .3; let hit = 0;
    for (const q of S.posts) { if (q.down) continue; const dx = q.x - x, dz = q.z - z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5 || Math.abs(dx * k - dz * s) > 1.15) continue; const a = dx * s + dz * k; if (Math.abs(a) < long) { this.fell(S, q, s * sg, k * sg); hit++; } }
    // between two posts the car still takes the wire: the nearer post goes
    if (!hit) for (const q of S.posts) { if (q.down) continue; const dx = q.x - x, dz = q.z - z; if (dx * dx + dz * dz > 17) continue; const d = S.posts[S.posts.indexOf(q) + 1]; if (!d || d.down || Math.hypot(d.x - q.x, d.z - q.z) > STEP * 1.6) continue; const ex = d.x - q.x, ez = d.z - q.z, L = ex * ex + ez * ez, u = -(dx * ex + dz * ez) / L; if (u > 0 && u < 1 && Math.hypot(dx + ex * u, dz + ez * u) < 1) { this.fell(S, u < .5 ? q : d, s * sg, k * sg); hit++; break; } }
    if (hit) { w.a.fx?.play?.('thud', .55); c.speed *= .96; }
  }
}
