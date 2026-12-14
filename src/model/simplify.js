// n0ise modeling kit: merge flat regions back into clean polygons.
// Cutting leaves flat faces chopped into hundreds of slivers. Here every flat region (triangles in one plane that touch) is re-triangulated from its
// outline alone, keeping every outline vertex, so neighbouring faces still match exactly and watertightness cannot change.
import { cleanSoup, vtx, sub, cross, dot, norm, triCount, analyze, orient } from './geom.js';
import { faceClusters } from './select.js';
import { ear } from './shapes.js';

export function simplifyPlanar(mesh) {
  const nt = triCount(mesh); if (nt < 8) return mesh;
  const { faces, triFace } = faceClusters(mesh), nv = mesh.pos.length / 3, outT = [], outM = [];
  const bigEnough = faces.some(f => f.tris.length > 2); if (!bigEnough) return mesh;
  const eligible = faces.map(f => f.tris.length > 2 && new Set(f.tris.map(t => mesh.mat[t])).size === 1);
  const R = straightVertices(mesh, faces, triFace, eligible);
  for (const f of faces) {
    const mats = new Set(f.tris.map(t => mesh.mat[t]));
    const keep = () => { for (const t of f.tris) { outT.push([mesh.idx[t * 3], mesh.idx[t * 3 + 1], mesh.idx[t * 3 + 2]]); outM.push(mesh.mat[t]); } };
    if (f.tris.length <= 2 || mats.size > 1) { keep(); continue; }
    // boundary: directed edges whose reverse belongs to another face
    const inF = new Set(f.tris), dirIn = new Map(); for (const t of f.tris) for (let k = 0; k < 3; k++) dirIn.set(mesh.idx[t * 3 + k] * nv + mesh.idx[t * 3 + (k + 1) % 3], true);
    const next = new Map(); let ok = true;
    for (const key of dirIn.keys()) { const a = Math.floor(key / nv), b = key - a * nv; if (dirIn.has(b * nv + a)) continue; if (next.has(a)) { ok = false; break; } next.set(a, b); }
    if (!ok || !next.size) { keep(); continue; }
    const loops = [], seen = new Set();
    for (const a0 of next.keys()) { if (seen.has(a0)) continue; const lp = []; let a = a0, guard = 0; while (!seen.has(a) && guard++ < 1e6) { seen.add(a); lp.push(a); const b = next.get(a); if (b == null) { ok = false; break; } a = b; } if (!ok || a !== a0) { ok = false; break; } loops.push(lp); }
    if (!ok) { keep(); continue; }
    if (R.size) for (let i = 0; i < loops.length; i++) loops[i] = loops[i].filter(v => !R.has(v));
    if (loops.some(l => l.length < 3)) { keep(); continue; }
    const N = f.n, ax = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], U = norm(cross(ax, N)), V = cross(N, U), P2 = i => { const p = vtx(mesh, i); return [dot(p, U), dot(p, V)]; };
    const area = lp => { let s = 0; for (let i = 0; i < lp.length; i++) { const a = P2(lp[i]), b = P2(lp[(i + 1) % lp.length]); s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
    const outer = loops.filter(l => area(l) > 0), holes = loops.filter(l => area(l) < 0);
    if (outer.length !== 1) { keep(); continue; }
    const poly = bridgeHoles(outer[0], holes, P2); if (!poly) { keep(); continue; }
    const pts = poly.map(P2), tris = ear(pts);
    if (tris.length !== poly.length - 2) { keep(); continue; }
    for (const t of tris) { outT.push([poly[t[0]], poly[t[1]], poly[t[2]]]); outM.push([...mats][0]); }
  }
  const p = [], m = []; outT.forEach((t, i) => { for (const v of t) p.push(mesh.pos[v * 3], mesh.pos[v * 3 + 1], mesh.pos[v * 3 + 2]); m.push(outM[i]); });
  const res = cleanSoup({ p, m });
  const a = analyze(res), b = analyze(mesh);
  return a.watertight === b.watertight && Math.abs(a.volume - b.volume) <= 1e-9 * Math.max(1, Math.abs(b.volume)) + 1e-7 && res.idx.length < mesh.idx.length ? res : mesh;
}
// merge each hole into the outer loop with a zero-width bridge so the whole face becomes one simple polygon
function bridgeHoles(outer, holes, P2) {
  let poly = outer.slice();
  const segHit = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return d1 * d2 < -1e-18 && d3 * d4 < -1e-18; };
  holes = holes.slice().sort((x, y) => Math.max(...y.map(i => P2(i)[0])) - Math.max(...x.map(i => P2(i)[0])));
  for (const h of holes) {
    let best = null;
    for (let hi = 0; hi < h.length; hi++) {
      const hp = P2(h[hi]);
      for (let oi = 0; oi < poly.length; oi++) {
        const op = P2(poly[oi]), d = (hp[0] - op[0]) ** 2 + (hp[1] - op[1]) ** 2; if (best && d >= best.d) continue;
        let clear = true;
        for (let k = 0; k < poly.length && clear; k++) { const a = P2(poly[k]), b = P2(poly[(k + 1) % poly.length]); if (k === oi || (k + 1) % poly.length === oi) continue; if (segHit(hp, op, a, b)) clear = false; }
        for (const g of holes) { if (!clear) break; for (let k = 0; k < g.length && clear; k++) { const a = P2(g[k]), b = P2(g[(k + 1) % g.length]); if (g === h && (k === hi || (k + 1) % g.length === hi)) continue; if (segHit(hp, op, a, b)) clear = false; } }
        if (clear) best = { d, hi, oi };
      }
    }
    if (!best) return null;
    const rot = h.slice(best.hi).concat(h.slice(0, best.hi));
    poly = poly.slice(0, best.oi + 1).concat(rot, [rot[0]], poly.slice(best.oi));
  }
  return poly;
}

// vertices that sit in the middle of a straight seam between exactly two flat faces: both faces can forget them together
function straightVertices(mesh, faces, triFace, eligible) {
  const nt = triCount(mesh), nv = mesh.pos.length / 3, around = new Map(), out = new Set();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const v = mesh.idx[t * 3 + k]; if (!around.has(v)) around.set(v, []); around.get(v).push(t); }
  const em = new Map(); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = mesh.idx[t * 3 + k], b = mesh.idx[t * 3 + (k + 1) % 3], key = a < b ? a * nv + b : b * nv + a; if (!em.has(key)) em.set(key, []); em.get(key).push(t); }
  for (const [v, ts] of around) {
    const fs = new Set(ts.map(t => triFace[t])); if (fs.size !== 2) continue; const [f1, f2] = [...fs]; if (!eligible[f1] || !eligible[f2]) continue;
    const seam = new Set();
    for (const t of ts) for (let k = 0; k < 3; k++) { const a = mesh.idx[t * 3 + k], b = mesh.idx[t * 3 + (k + 1) % 3]; if (a !== v && b !== v) continue; const x = a === v ? b : a, l = em.get(a < b ? a * nv + b : b * nv + a); if (l.length === 2 && triFace[l[0]] !== triFace[l[1]]) seam.add(x); }
    if (seam.size !== 2) continue; const [p, n] = [...seam].map(x => sub(vtx(mesh, x), vtx(mesh, v))), c = cross(p, n), lp = Math.hypot(...p), ln = Math.hypot(...n);
    if (lp > 1e-12 && ln > 1e-12 && Math.hypot(...c) / (lp * ln) < 1e-7 && dot(p, n) < 0) out.add(v);
  }
  return out;
}
