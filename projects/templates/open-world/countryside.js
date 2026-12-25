// What the country tiles have that the cities do not: dams and rivers with water in them, railway lines, vineyard rows and orchards. Plain meshes built from the tile record (country.js).
import * as THREE from 'three';
import { acc, ribbon, toGeometry, resample } from './roads.js';
import { levelAt } from './railbridges.js';

const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f5560, roughness: 0.09, metalness: 0.35, side: THREE.DoubleSide }), railMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), vineMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
waterMat.userData.shared = railMat.userData.shared = vineMat.userData.shared = true;
const pairs = p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / 10, p[i + 1] / 10]); return o; };

/* dams lie flat at their own level; rivers follow their bed */
export function waters(d, H, river) {
  const pos = [], idx = []; const flat = (pts, y) => { const v = pts.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(v)) v.reverse(); const b = pos.length / 3; for (const p of v) pos.push(p.x, y, p.y); try { const inside = (x, y) => { let c = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i].y > y) !== (v[j].y > y) && x < (v[j].x - v[i].x) * (y - v[i].y) / (v[j].y - v[i].y) + v[i].x) c = !c; return c; }; for (const t of THREE.ShapeUtils.triangulateShape(v, [])) if (inside((v[t[0]].x + v[t[1]].x + v[t[2]].x) / 3, (v[t[0]].y + v[t[1]].y + v[t[2]].y) / 3)) idx.push(b + t[0], b + t[2], b + t[1]); } catch { /* a knotted outline: leave it dry */ } };
  for (const a of d.areas) if (a.k === 'water' && a.y !== undefined) flat(pairs(a.p), a.y);
  for (const r of d.rivers || []) { const pts = resample(pairs(r.p), 9), b = pos.length / 3; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / L * 10, nz = (c[0] - a[0]) / L * 10, y = river ? river(p[0], p[1]) : H(p[0], p[1]) + 0.75; pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz); if (i) idx.push(b + i * 2 - 2, b + i * 2, b + i * 2 - 1, b + i * 2 - 1, b + i * 2, b + i * 2 + 1); }); }
  if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; m.userData.kind = 'water'; return m;
}
export function rails(d, H) {
  if (!d.rails?.length) return null; const a = acc(), stone = new THREE.Color(0x7d756a), steel = new THREE.Color(0x9a938a), wood = new THREE.Color(0x4d453c);
  for (const r of d.rails) { const pts = resample(pairs(r.p), 6), on = (x, z) => (r.span ? levelAt(r.span, x, z) : H(x, z)) + 0.12, ys = pts.map(p => on(p[0], p[1])); if (pts.length < 2) continue; if (r.span) ribbon(a, pts, ys, 4.4, 0, stone, 0.06); else ribbon(a, pts, ys, 3.6, 0, stone, 0.06, H); for (const s of [-0.53, 0.53]) ribbon(a, pts, ys, 0.09, s, steel, 0.24); const tie = resample(pts, 1.4); for (let i = 0; i + 1 < tie.length; i++) { const [x, z] = tie[i], [u, v] = tie[i + 1], L = Math.hypot(u - x, v - z) || 1, nx = -(v - z) / L, nz = (u - x) / L, y = on(x, z); ribbon(a, [[x - nx * 1.2, z - nz * 1.2], [x + nx * 1.2, z + nz * 1.2]], [y, y], 0.24, 0, wood, 0.16); } }
  const g = toGeometry(a); if (!g) return null; const m = new THREE.Mesh(g, railMat); m.receiveShadow = true; m.userData.kind = 'rail'; return m;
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
