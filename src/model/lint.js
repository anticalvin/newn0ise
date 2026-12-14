// n0ise modeling kit, layer 8: inspect and lint. Dimensions, watertightness, wall thickness, and how parts relate (overlap, touch, near miss, floating).
import * as G from './geom.js';
import { buildBVH, rayFirst, closestDist, meshesCross, insideMesh } from './bvh.js';

const UNIT_M = { m: 1, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048 };
const r4 = v => Math.round(v * 1e4) / 1e4;
export function wallThickness(mesh, bvh, samples = 240) {
  const nt = G.triCount(mesh); if (!nt) return null; const step = Math.max(1, Math.floor(nt / samples)), out = [], size = Math.max(...G.bbox(mesh).size, 1e-9);
  for (let t = 0; t < nt; t += step) {
    const a = G.vtx(mesh, mesh.idx[t * 3]), b = G.vtx(mesh, mesh.idx[t * 3 + 1]), c = G.vtx(mesh, mesh.idx[t * 3 + 2]), cr = G.cross(G.sub(b, a), G.sub(c, a)), l = G.len(cr); if (l < 1e-14) continue;
    const n = [cr[0] / l, cr[1] / l, cr[2] / l], o = [(a[0] + b[0] + c[0]) / 3 - n[0] * size * 1e-6, (a[1] + b[1] + c[1]) / 3 - n[1] * size * 1e-6, (a[2] + b[2] + c[2]) / 3 - n[2] * size * 1e-6];
    const h = rayFirst(bvh, o, [-n[0], -n[1], -n[2]], Infinity, t); if (h) out.push(h.t);
  }
  if (!out.length) return null; out.sort((x, y) => x - y);
  return { min: out[0], p01: out[Math.floor(out.length * 0.01)], med: out[Math.floor(out.length / 2)], samples: out.length };
}
function sampleVerts(mesh, n) { const nv = mesh.pos.length / 3, step = Math.max(1, Math.floor(nv / n)), out = []; for (let i = 0; i < nv; i += step) out.push(G.vtx(mesh, i)); return out; }
const gapBetween = (A, B) => { let g = Infinity; for (const p of sampleVerts(A.m.pos ? A.m : A, 300)) g = Math.min(g, closestDist(B.bvh, p, g)); for (const p of sampleVerts(B.m, 300)) g = Math.min(g, closestDist(A.bvh, p, g)); return g; };

export function lintParts(parts, opts = {}) {
  const unit = opts.unit || 'm', toM = UNIT_M[unit] || 1, minWall = opts.minWall != null ? opts.minWall : 0.001 / toM, clearance = opts.clearance != null ? opts.clearance : 0.005 / toM;
  const warnings = [], infos = [];
  for (const p of parts) {
    const st = G.analyze(p.mesh), bb = G.bbox(p.mesh); p.bvh = buildBVH(p.mesh);
    const info = { name: p.name, size: bb.size.map(r4), min: bb.min.map(r4), max: bb.max.map(r4), triangles: st.triangles, watertight: st.watertight, openEdges: st.boundaryEdges, overloadedEdges: st.nonManifoldEdges, pieces: st.components, genus: st.genus, volume: r4(Math.abs(st.volume)), area: r4(G.area(p.mesh)), wall: null };
    if (!st.watertight) warnings.push({ level: 'error', code: 'NOT_WATERTIGHT', part: p.name, message: `${p.name} is not a closed solid (${st.boundaryEdges} open edge${st.boundaryEdges === 1 ? '' : 's'}${st.nonManifoldEdges ? ', ' + st.nonManifoldEdges + ' overloaded' : ''}), so it cannot be 3D printed or combined.` });
    else {
      const w = wallThickness(p.mesh, p.bvh); if (w) { info.wall = { min: r4(w.min), p01: r4(w.p01), med: r4(w.med) }; if (w.p01 < minWall) warnings.push({ level: 'warn', code: 'THIN_WALL', part: p.name, message: `${p.name} has walls as thin as ${r4(w.p01)} ${unit}; below about ${r4(minWall)} ${unit} they may not print or render well.` }); }
    }
    if (st.pieces > 1) warnings.push({ level: 'info', code: 'MULTI_PIECE', part: p.name, message: `${p.name} is ${st.pieces} separate pieces. Split them into parts if that is not intended.` });
    infos.push(info);
  }
  // how parts relate
  const pairs = [], touching = new Set();
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const A = parts[i], B = parts[j], ba = G.bbox(A.mesh), bb = G.bbox(B.mesh); let sep = 0;
    for (let k = 0; k < 3; k++) { const d = Math.max(ba.min[k] - bb.max[k], bb.min[k] - ba.max[k], 0); sep += d * d; }
    let state, gap;
    if (Math.sqrt(sep) > 0) { gap = gapBetween({ m: A.mesh, bvh: A.bvh }, { m: B.mesh, bvh: B.bvh }); }
    else if (meshesCross(A.bvh, B.bvh) || (A.mesh.pos.length && insideMesh(B.bvh, G.vtx(A.mesh, 0))) || (B.mesh.pos.length && insideMesh(A.bvh, G.vtx(B.mesh, 0)))) gap = -1;
    else gap = gapBetween({ m: A.mesh, bvh: A.bvh }, { m: B.mesh, bvh: B.bvh });
    const tiny = Math.max(...ba.size, ...bb.size, 1e-9) * 1e-6;
    state = gap < 0 ? 'INTERSECTING' : gap <= tiny + 1e-7 ? 'CONTACT' : gap < clearance ? 'NEAR_GAP' : 'DISJOINT';
    pairs.push({ a: A.name, b: B.name, state, gap: gap < 0 ? 0 : r4(gap) });
    if (state === 'INTERSECTING' || state === 'CONTACT') { touching.add(A.name); touching.add(B.name); }
    if (state === 'INTERSECTING') warnings.push({ level: 'warn', code: 'INTERSECTING', part: A.name, message: `${A.name} and ${B.name} overlap. If they should be one piece use union(); if they are separate, move one so they only touch.` });
    if (state === 'NEAR_GAP') warnings.push({ level: 'warn', code: 'NEAR_GAP', part: A.name, message: `${A.name} and ${B.name} are only ${r4(gap)} ${unit} apart. Close the gap, or leave at least ${r4(clearance)} ${unit} so they do not fuse when printed.` });
  }
  if (parts.length > 1) for (const p of parts) if (!touching.has(p.name)) {
    const near = pairs.filter(q => (q.a === p.name || q.b === p.name) && q.state === 'NEAR_GAP').length;
    if (!near) warnings.push({ level: 'info', code: 'FLOATING', part: p.name, message: `${p.name} does not touch any other part. Use on() or align() to rest it on something.` });
  }
  for (const p of parts) delete p.bvh;
  const all = parts.length ? G.mergeMeshes(parts.map(p => p.mesh)) : G.emptyMesh(), bb = G.bbox(all);
  return { unit, size: bb.size.map(r4), min: bb.min.map(r4), max: bb.max.map(r4), parts: infos, pairs, warnings, clean: !warnings.some(w => w.level !== 'info') };
}
export function formatReport(rep) {
  if (!rep) return [];
  const u = rep.unit, L = [`Size ${rep.size.join(' × ')} ${u}`];
  for (const p of rep.parts) L.push(`${p.name}: ${p.size.join(' × ')} ${u}, ${p.watertight ? 'watertight' : 'OPEN'}, volume ${p.volume}${p.wall ? ', thinnest wall ' + p.wall.p01 : ''}${p.pieces > 1 ? ', ' + p.pieces + ' pieces' : ''}${p.genus ? ', ' + p.genus + ' hole' + (p.genus > 1 ? 's' : '') : ''}`);
  for (const w of rep.warnings) L.push((w.level === 'error' ? 'Problem: ' : w.level === 'warn' ? 'Check: ' : 'Note: ') + w.message);
  if (rep.clean) L.push('No problems found.');
  return L;
}
