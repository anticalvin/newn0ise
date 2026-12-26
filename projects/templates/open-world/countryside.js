// What the country tiles have that the cities do not: dams and rivers with water in them, railway lines, vineyard rows and orchards. Plain meshes built from the tile record (country.js).
import * as THREE from 'three';
import { resample } from './roads.js';
import { levelAt } from './railbridges.js';

const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f5560, roughness: 0.09, metalness: 0.35, side: THREE.DoubleSide }), vineMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
waterMat.userData.shared = vineMat.userData.shared = true;
const pairs = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / 10, p[i + 1] / 10]); return o; };

/* dams lie flat at their own level; rivers follow their bed */
export function waters(d, H, river) {
  const pos = [], idx = []; const flat = (pts, y) => { const v = pts.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(v)) v.reverse(); const b = pos.length / 3; for (const p of v) pos.push(p.x, y, p.y); try { const inside = (x, y) => { let c = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i].y > y) !== (v[j].y > y) && x < (v[j].x - v[i].x) * (y - v[i].y) / (v[j].y - v[i].y) + v[i].x) c = !c; return c; }; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) if (inside((v[t[0]].x + v[t[1]].x + v[t[2]].x) / 3, (v[t[0]].y + v[t[1]].y + v[t[2]].y) / 3)) idx.push(b + t[0], b + t[2], b + t[1]); } catch { /* a knotted outline: leave it dry */ } };
  for (const a of d.areas) if (a.k === 'water' && a.y !== undefined) flat(pairs(a.p), a.y);
  for (const r of d.rivers || []) { const pts = resample(pairs(r.p), 9), b = pos.length / 3; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / L * 10, nz = (c[0] - a[0]) / L * 10, y = river ? river(p[0], p[1]) : H(p[0], p[1]) + 0.75; pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz); if (i) idx.push(b + i * 2 - 2, b + i * 2, b + i * 2 - 1, b + i * 2 - 1, b + i * 2, b + i * 2 + 1); }); }
  if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; m.userData.kind = 'water'; return m;
}
/* A track: a bank of ballast whose shoulders run down into the ground on both sides, sleepers in it, and two steel rails standing on them. Rail tops are .36 above the ground (trains.js).
   profile(c, l, r): what the bank does over a slope, from the ground at its middle, its left and its right edge: [left foot, left top, right top, right foot] */
export const BANK = 2.15, CROWN = 1.5, STEEL = .53, HIGH = .36;
export function profile(c, l, r) { const top = c + .13, L = Math.max(top, c + (l - c) * CROWN / BANK + .05), R = Math.max(top, c + (r - c) * CROWN / BANK + .05); return [l - .12, L, R, r - .12]; }
let _track; const trackMats = () => {
  if (_track) return _track; const W = 384, V = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = V; const x = cv.getContext('2d'), R = (() => { let q = 71; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), px = W / (BANK * 2);   // 2.8 m of track with four sleepers
  x.fillStyle = '#6f685e'; x.fillRect(0, 0, W, V); const stones = (n, a, b, k) => { for (let i = 0; i < n; i++) { const v = 70 + R() * 95, r = 1.3 + R() * 2.2, X = a + R() * (b - a), Y = R() * V; for (const o of [0, -V, V]) { x.fillStyle = 'rgba(20,18,15,.5)'; x.beginPath(); x.ellipse(X + .8, Y + o + 1, r, r * .8, R() * 3, 0, 7); x.fill(); x.fillStyle = `rgb(${v * k + 8 | 0},${v * k | 0},${v * k * .9 | 0})`; x.beginPath(); x.ellipse(X, Y + o, r, r * .8, R() * 3, 0, 7); x.fill(); } } };
  stones(5200, 0, W, 1); x.fillStyle = 'rgba(70,44,26,.2)'; for (const s of [-1, 1]) x.fillRect(W / 2 + s * STEEL * px - 11, 0, 22, V);   // rust off the rails
  for (let i = 0; i < 4; i++) { const y = (i + .5) * V / 4, h = V * .23 / 2.8, w = 2.1 * px; x.fillStyle = 'rgba(14,12,10,.6)'; x.fillRect(W / 2 - w / 2 - 2, y - h / 2 - 2, w + 5, h + 6); x.fillStyle = ['#8d877c', '#857f74', '#918a7d', '#7f796f'][i]; x.fillRect(W / 2 - w / 2, y - h / 2, w, h); x.fillStyle = 'rgba(255,250,235,.16)'; x.fillRect(W / 2 - w / 2, y - h / 2, w, 2.5); x.fillStyle = 'rgba(40,34,28,.22)'; for (let k = 0; k < 26; k++) x.fillRect(W / 2 - w / 2 + R() * w, y - h / 2 + R() * h, 3 + R() * 12, 1); x.fillStyle = '#4a3d33'; for (const s of [-1, 1]) x.fillRect(W / 2 + s * STEEL * px - 8, y - h / 2 + 2, 16, h - 4); }
  stones(500, 0, W, .92); const map = new THREE.CanvasTexture(cv); map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  _track = [new THREE.MeshStandardMaterial({ map, roughness: .96, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: 0x8b8581, roughness: .38, metalness: .75, side: THREE.DoubleSide })]; for (const m of _track) m.userData.shared = true; return _track;
};
/* the numbers of both, without a material: { bank: { p, u, i }, steel: { p, i } } */
export function lay(d, H) {
  const B = { p: [], u: [], i: [] }, S = { p: [], i: [] };
  for (const r of d.rails || []) { const pts = resample(pairs(r.p), r.span ? 6 : 4); if (pts.length < 2) continue; let far = 0, was = false;
    pts.forEach(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; if (i) far += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      const c = r.span ? levelAt(r.span, x, z) : H(x, z), Y = r.span ? [c - .02, c + .13, c + .13, c - .02] : profile(c, H(x - nx * BANK, z - nz * BANK), H(x + nx * BANK, z + nz * BANK)), k = B.p.length / 3, q = S.p.length / 3;
      [-BANK, -CROWN, CROWN, BANK].forEach((o, e) => { B.p.push(x + nx * o, Y[e], z + nz * o); B.u.push(.5 + o / BANK / 2, far / 2.8); });
      for (const s of [-STEEL, STEEL]) { const y = Math.max(c + HIGH, Y[1] + .1, Y[2] + .1); for (const [o, h] of [[-.045, -.17], [-.036, 0], [.036, 0], [.045, -.17]]) S.p.push(x + nx * (s + o), y + h, z + nz * (s + o)); }
      if (was) { for (let e = 0; e < 3; e++) B.i.push(k - 4 + e, k + e, k - 3 + e, k - 3 + e, k + e, k + 1 + e); for (const v of [0, 4]) for (let e = 0; e < 3; e++) S.i.push(q - 8 + v + e, q + v + e, q - 7 + v + e, q - 7 + v + e, q + v + e, q + v + 1 + e); } was = true; }); }
  return { bank: B, steel: S };
}
export function rails(d, H) {
  if (!d.rails?.length) return []; const L = lay(d, H); if (!L.bank.i.length) return []; const M = trackMats(), out = [];
  for (const [i, k] of [L.bank, L.steel].entries()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); if (k.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2)); g.setIndex(k.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, M[i]); m.receiveShadow = true; m.name = i ? 'steel' : 'ballast'; m.userData.kind = 'rail'; out.push(m); }
  return out;
}
/* vines on wires in straight rows, orchards as round trees on a grid; both run with the longest side of the mapped block */
export function vines(d, H) {
  const pos = [], col = [], idx = [], leaf = [new THREE.Color(0x5d7a35), new THREE.Color(0x6d8a3c), new THREE.Color(0x4c6a2f)], dark = new THREE.Color(0x3b4a26), trees = []; let rows = 0;
  for (const a of d.areas) {
    if (a.k !== 'vineyard' && a.k !== 'orchard') continue; const P = pairs(a.p); let best = 0, ux = 1, uz = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best && !(p[0] === q[0] && (p[0] <= 0 || p[0] >= 1000)) && !(p[1] === q[1] && (p[1] <= 0 || p[1] >= 1000))) { best = L; ux = (q[0] - p[0]) / L; uz = (q[1] - p[1]) / L; } });
    if (ux < 0) { ux = -ux; uz = -uz; } const gap = a.k === 'vineyard' ? 3.2 : 6, vs = P.map(p => -p[0] * uz + p[1] * ux), v1 = Math.max(...vs);
    for (let v = Math.ceil(Math.min(...vs) / gap) * gap; v < v1 && rows < 900; v += gap) {
      const cuts = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a0 = vs[i] - v, b0 = vs[(i + 1) % P.length] - v; if ((a0 > 0) !== (b0 > 0)) { const t = a0 / (a0 - b0); cuts.push((p[0] + (q[0] - p[0]) * t) * ux + (p[1] + (q[1] - p[1]) * t) * uz); } }); cuts.sort((p, q) => p - q); rows++;
      for (let c = 0; c + 1 < cuts.length; c += 2) { const s0 = cuts[c] + 3, s1 = cuts[c + 1] - 3; if (s1 - s0 < 6) continue;
        if (a.k === 'orchard') { for (let s = s0; s < s1; s += 5) trees.push([s * ux - v * uz, s * uz + v * ux]); continue; }
        const n = Math.ceil((s1 - s0) / 16); let last = -1; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, x = s * ux - v * uz, z = s * uz + v * ux; if (x < 0 || z < 0 || x > 1000 || z > 1000) { last = -1; continue; } const y = H(x, z), b = pos.length / 3, L = leaf[(rows + i) % 3]; pos.push(x - uz * 0.3, y + 0.45, z + ux * 0.3, x - uz * 0.22, y + 1.65, z + ux * 0.22, x + uz * 0.22, y + 1.65, z - ux * 0.22, x + uz * 0.3, y + 0.45, z - ux * 0.3); for (const q of [dark, L, L, dark]) col.push(q.r, q.g, q.b); if (last >= 0) for (const k of [0, 1, 2]) idx.push(last + k, last + k + 1, b + k, b + k, last + k + 1, b + k + 1); last = b; } }
    }
  }
  const group = new THREE.Group(); if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, vineMat); m.castShadow = m.receiveShadow = true; group.add(m); }
  if (trees.length) { const g = new THREE.IcosahedronGeometry(1.7, 1).scale(1, 0.95, 1).translate(0, 2.1, 0), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x4c6a34, roughness: 0.95 }), Math.min(6000, trees.length)), M = new THREE.Matrix4(); for (let i = 0; i < im.count; i++) im.setMatrixAt(i, M.makeTranslation(trees[i][0], H(trees[i][0], trees[i][1]), trees[i][1])); im.castShadow = true; im.computeBoundingSphere(); group.add(im); }
  if (!group.children.length) return null; group.geometry = { dispose: () => group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }) }; group.userData.kind = 'vines'; return group;
}
