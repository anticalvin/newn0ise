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

// ---- relationships: what the author said is intended ----
// A relation is { kind, a: [pattern], b: [pattern], tol, source }. A pattern is a part name, an assembly name (all its parts), or a glob where * stands for any run of characters but a dot.
const RELATION_KINDS = ['joint', 'rests_on', 'inset_in', 'layered', 'fixed_to', 'allow_overlap', 'attached'];
const NEEDS_CONTACT = new Set(['joint', 'rests_on', 'fixed_to']);
const globRe = pat => new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^.]*').replace(/\u0000/g, '.*') + '(\\..*)?$');
function matchParts(patterns, names) { const out = new Set(); for (const p of patterns) { const re = globRe(p); names.forEach((n, i) => { if (re.test(n)) out.add(i); }); } return out; }
const SEVERITY = { ZERO_AREA: 0, DUPLICATE_TRI: 1, NOT_WATERTIGHT: 2, INTERSECTING: 3, DECLARED_GAP: 4, RELATION_UNMATCHED: 5, FLOATING: 6, STRAY_PART: 7, NEAR_GAP: 8, THIN_WALL: 9, MULTI_PIECE: 10 };

function triangleFaults(mesh, size) {   // zero-area and duplicate triangles
  const nt = G.triCount(mesh), tiny = 1e-10 * size * size, q = Math.max(size * 1e-7, 1e-12), seen = new Set(); let zero = 0, dup = 0;
  const key = i => Math.round(mesh.pos[i * 3] / q) + ',' + Math.round(mesh.pos[i * 3 + 1] / q) + ',' + Math.round(mesh.pos[i * 3 + 2] / q);
  for (let t = 0; t < nt; t++) {
    const i0 = mesh.idx[t * 3], i1 = mesh.idx[t * 3 + 1], i2 = mesh.idx[t * 3 + 2];
    const ax = mesh.pos[i1 * 3] - mesh.pos[i0 * 3], ay = mesh.pos[i1 * 3 + 1] - mesh.pos[i0 * 3 + 1], az = mesh.pos[i1 * 3 + 2] - mesh.pos[i0 * 3 + 2], bx = mesh.pos[i2 * 3] - mesh.pos[i0 * 3], by = mesh.pos[i2 * 3 + 1] - mesh.pos[i0 * 3 + 1], bz = mesh.pos[i2 * 3 + 2] - mesh.pos[i0 * 3 + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if ((cx * cx + cy * cy + cz * cz) < tiny * tiny * 4) { zero++; continue; }
    const k = [key(i0), key(i1), key(i2)].sort().join('|'); if (seen.has(k)) dup++; else seen.add(k);
  }
  return { zero, dup };
}
function overlapDepth(ba, bb) {   // how far two boxes interpenetrate, along the axis where they overlap least
  let d = Infinity; for (let k = 0; k < 3; k++) d = Math.min(d, Math.min(ba.max[k], bb.max[k]) - Math.max(ba.min[k], bb.min[k])); return Math.max(0, d);
}

export function lintParts(parts, opts = {}) {
  const T0 = Date.now(), unit = opts.unit || 'm', toM = UNIT_M[unit] || 1, minWall = opts.minWall != null ? opts.minWall : 0.001 / toM, clearance = opts.clearance != null ? opts.clearance : 0.005 / toM;
  const relations = (opts.relations || []).filter(r => RELATION_KINDS.includes(r.kind)), grouped = parts.some(p => p.group);
  const warnings = [], infos = [], timings = {};
  const lap = (k, t) => { timings[k] = (timings[k] || 0) + (Date.now() - t); };
  let t1 = Date.now();
  for (const p of parts) {
    const st = G.analyze(p.mesh), bb = G.bbox(p.mesh); p.bvh = buildBVH(p.mesh); p._bb = bb;
    const info = { name: p.name, size: bb.size.map(r4), min: bb.min.map(r4), max: bb.max.map(r4), triangles: st.triangles, watertight: st.watertight, openEdges: st.boundaryEdges, overloadedEdges: st.nonManifoldEdges, pieces: st.components, genus: st.genus, volume: r4(Math.abs(st.volume)), area: r4(G.area(p.mesh)), wall: null };
    const size = Math.max(...bb.size, 1e-9), tf = triangleFaults(p.mesh, size);
    if (tf.zero) warnings.push({ level: 'error', code: 'ZERO_AREA', part: p.name, count: tf.zero, message: `${p.name} has ${tf.zero} zero-area triangle${tf.zero === 1 ? '' : 's'}.`, fix: 'A cut or loft left a sliver. Nudge the tool off the shared face, or change the segment counts.' });
    if (tf.dup) warnings.push({ level: 'error', code: 'DUPLICATE_TRI', part: p.name, count: tf.dup, message: `${p.name} has ${tf.dup} duplicate triangle${tf.dup === 1 ? '' : 's'} (two faces on top of each other).`, fix: 'Two shapes were joined with a shared face, or a shape was patterned onto itself. Union them or move one.' });
    if (!st.watertight) warnings.push({ level: 'error', code: 'NOT_WATERTIGHT', part: p.name, message: `${p.name} is not a closed solid (${st.boundaryEdges} open edge${st.boundaryEdges === 1 ? '' : 's'}${st.nonManifoldEdges ? ', ' + st.nonManifoldEdges + ' overloaded' : ''}), so it cannot be 3D printed or combined.` });
    else {
      const w = wallThickness(p.mesh, p.bvh); if (w) { info.wall = { min: r4(w.min), p01: r4(w.p01), med: r4(w.med) }; if (w.p01 < minWall) warnings.push({ level: 'warn', code: 'THIN_WALL', part: p.name, message: `${p.name} has walls as thin as ${r4(w.p01)} ${unit}; below about ${r4(minWall)} ${unit} they may not print or render well.` }); }
    }
    if (st.pieces > 1) warnings.push({ level: 'info', code: 'MULTI_PIECE', part: p.name, message: `${p.name} is ${st.pieces} separate pieces. Split them into parts if that is not intended.` });
    infos.push(info);
  }
  lap('parts', t1); t1 = Date.now();

  // which pairs of boxes could possibly interact: sweep along x, then compare y and z
  const n = parts.length, names = parts.map(p => p.name), order = parts.map((_, i) => i).sort((i, j) => parts[i]._bb.min[0] - parts[j]._bb.min[0]), cand = [];
  const close = (i, j) => { const a = parts[i]._bb, b = parts[j]._bb; for (let k = 1; k < 3; k++) if (a.min[k] - clearance > b.max[k] || b.min[k] - clearance > a.max[k]) return false; return true; };
  let active = [];
  for (const i of order) {
    const lo = parts[i]._bb.min[0] - clearance; active = active.filter(j => parts[j]._bb.max[0] >= lo);
    for (const j of active) if (close(i, j)) cand.push(i < j ? [i, j] : [j, i]);
    active.push(i);
  }
  const small = n <= 40; if (small) { cand.length = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) cand.push([i, j]); }   // small scenes: every pair is listed, as before
  lap('broadphase', t1); t1 = Date.now();

  // relations -> index sets
  const rel = relations.map(r => ({ ...r, A: matchParts(r.a, names), B: matchParts(r.b, names), used: false }));
  const relOf = (i, j) => rel.filter(r => (r.A.has(i) && r.B.has(j)) || (r.A.has(j) && r.B.has(i)));
  const pairState = (i, j) => {
    const A = parts[i], B = parts[j], ba = A._bb, bb = B._bb; let gap, sep = 0;
    for (let k = 0; k < 3; k++) { const d = Math.max(ba.min[k] - bb.max[k], bb.min[k] - ba.max[k], 0); sep += d * d; }
    if (Math.sqrt(sep) > 0) gap = gapBetween({ m: A.mesh, bvh: A.bvh }, { m: B.mesh, bvh: B.bvh });
    else if (meshesCross(A.bvh, B.bvh) || (A.mesh.pos.length && insideMesh(B.bvh, G.vtx(A.mesh, 0))) || (B.mesh.pos.length && insideMesh(A.bvh, G.vtx(B.mesh, 0)))) gap = -1;
    else gap = gapBetween({ m: A.mesh, bvh: A.bvh }, { m: B.mesh, bvh: B.bvh });
    const tiny = Math.max(...ba.size, ...bb.size, 1e-9) * 1e-6;
    return { state: gap < 0 ? 'INTERSECTING' : gap <= tiny + 1e-7 ? 'CONTACT' : gap < clearance ? 'NEAR_GAP' : 'DISJOINT', gap: gap < 0 ? 0 : gap };
  };
  const unitOf = parts.map(p => p.group ? p.name.split('.')[0] : p.name), pairs = [], touching = new Set(), related = new Set(), declared = { total: 0, byKind: {}, pairs: 0 }, seenPair = new Set();
  const link = (set, i, j) => { if (unitOf[i] !== unitOf[j]) { set.add(unitOf[i]); set.add(unitOf[j]); } };   // only contacts between different things count as being connected
  const note = (r, i, j) => { r.used = true; link(related, i, j); declared.total++; declared.byKind[r.kind] = (declared.byKind[r.kind] || 0) + 1; };
  let checked = 0;
  for (const [i, j] of cand) {
    const A = parts[i], B = parts[j]; let { state, gap } = pairState(i, j); checked++; seenPair.add(i + '|' + j);
    if (state === 'INTERSECTING' && overlapDepth(A._bb, B._bb) <= Math.max(...A._bb.size, ...B._bb.size, 1e-9) * 1e-6 + 1e-7) { state = 'CONTACT'; gap = 0; }   // boxes that only share a face are touching, not overlapping
    const rs = relOf(i, j);
    if (state === 'DISJOINT') { if (small) pairs.push({ a: A.name, b: B.name, state, gap: r4(gap) }); for (const r of rs) { r.used = true; link(related, i, j); } continue; }
    pairs.push({ a: A.name, b: B.name, state, gap: r4(gap) });
    if (state === 'INTERSECTING' || state === 'CONTACT') link(touching, i, j);
    const depth = overlapDepth(A._bb, B._bb);
    const accepted = rs.filter(r => r.kind !== 'allow_overlap' || state !== 'INTERSECTING' || depth <= (r.tol != null ? r.tol : clearance));
    if (accepted.length) { for (const r of accepted) note(r, i, j); continue; }
    if (state === 'INTERSECTING') warnings.push({ level: 'warn', code: 'INTERSECTING', part: A.name, other: B.name, depth: r4(depth), message: `${A.name} and ${B.name} overlap (about ${r4(depth)} ${unit} deep). If they should be one piece use union(); if they are separate, move one so they only touch.`, fix: `If it is meant: joint("${A.name}", "${B.name}") (or layered / inset_in). Otherwise move one so they only touch.` });
    if (state === 'NEAR_GAP') warnings.push({ level: 'warn', code: 'NEAR_GAP', part: A.name, other: B.name, message: `${A.name} and ${B.name} are only ${r4(gap)} ${unit} apart. Close the gap, or leave at least ${r4(clearance)} ${unit} so they do not fuse when printed.`, fix: `Close the gap, or declare it: joint("${A.name}", "${B.name}").` });
  }
  // declared relationships between boxes that are far apart: a joint that is nowhere near a joint
  for (const r of rel) {
    if (!r.A.size || !r.B.size) { warnings.push({ level: 'warn', code: 'RELATION_UNMATCHED', part: (r.a || []).join(', '), other: (r.b || []).join(', '), message: `${r.kind}("${(r.a || []).join(', ')}", "${(r.b || []).join(', ')}") matches no ${!r.A.size ? 'part for the first name' : 'part for the second name'}.`, fix: 'Check the names with the report, or use a * wildcard such as "chair_*.seat".' }); continue; }
    if (!NEEDS_CONTACT.has(r.kind) && r.kind !== 'inset_in') continue;
    let any = false, nearest = null;
    for (const i of r.A) for (const j of r.B) {
      if (i === j) continue; const key = i < j ? i + '|' + j : j + '|' + i; if (seenPair.has(key)) { any = true; continue; }
      const gp = gapBetween({ m: parts[i].mesh, bvh: parts[i].bvh }, { m: parts[j].mesh, bvh: parts[j].bvh });
      if (nearest == null || gp < nearest.gap) nearest = { gap: gp, a: names[i], b: names[j] };
      if (gp < (r.tol != null ? r.tol : clearance)) any = true;
    }
    if (!any && nearest && r.kind !== 'inset_in') warnings.push({ level: 'warn', code: 'DECLARED_GAP', part: nearest.a, other: nearest.b, gap: r4(nearest.gap), message: `${r.kind}("${(r.a || []).join(', ')}", "${(r.b || []).join(', ')}") says they are connected, but ${nearest.a} and ${nearest.b} are ${r4(nearest.gap)} ${unit} apart.`, fix: 'Move one so they touch, or remove the declaration.' });
    if (any) for (const i of r.A) for (const j of r.B) link(related, i, j);
  }
  lap('pairs', t1); t1 = Date.now();

  // floating: nothing outside it touches it, nothing is declared about it. Judged per assembly: a lamp is floating if the whole lamp is.
  if (n > 1) {
    const units = [...new Set(unitOf)];
    if (units.length > 1) for (const u of units) if (!touching.has(u) && !related.has(u)) {
      const mine = []; unitOf.forEach((x, i) => { if (x === u) mine.push(i); });
      let best = null; for (const i of mine) for (let j = 0; j < n; j++) if (unitOf[j] !== u) {
        let sep = 0; for (let k = 0; k < 3; k++) { const d = Math.max(parts[i]._bb.min[k] - parts[j]._bb.max[k], parts[j]._bb.min[k] - parts[i]._bb.max[k], 0); sep += d * d; }
        if (!best || sep < best.sep) best = { sep, other: names[j] };
      }
      const dist = best ? r4(Math.sqrt(best.sep)) : null, near = best && dist < 0.1 / toM;
      const hover = near ? ` It hangs ${dist} ${unit} from ${best.other}.` : '';
      warnings.push({ level: grouped || relations.length ? 'warn' : 'info', code: 'FLOATING', part: u, other: near ? best.other : undefined, gap: near ? dist : undefined, message: `${u} does not touch anything else.${hover} Use on() or attach() to rest it on something.`, fix: near ? `Move ${u} ${dist} ${unit} toward ${best.other}, or declare it: rests_on("${u}", "${best.other}").` : `Rest it with on() / attach(), or declare it: rests_on("${u}", "<what it sits on>").` });
    }
  }
  // stray: a part far from the rest of its own assembly
  const byGroup = new Map(); parts.forEach((p, i) => { if (p.group) { if (!byGroup.has(p.group)) byGroup.set(p.group, []); byGroup.get(p.group).push(i); } });
  for (const [g, idx] of byGroup) if (idx.length > 2) {
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const i of idx) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], parts[i]._bb.min[k]); hi[k] = Math.max(hi[k], parts[i]._bb.max[k]); }
    const diag = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    for (const i of idx) {
      let best = Infinity; for (const j of idx) if (j !== i) { let sep = 0; for (let k = 0; k < 3; k++) { const d = Math.max(parts[i]._bb.min[k] - parts[j]._bb.max[k], parts[j]._bb.min[k] - parts[i]._bb.max[k], 0); sep += d * d; } best = Math.min(best, Math.sqrt(sep)); }
      if (best > Math.max(0.3 * diag, 20 * clearance)) warnings.push({ level: 'warn', code: 'STRAY_PART', part: names[i], message: `${names[i]} is ${r4(best)} ${unit} from the rest of ${g}, which spans ${r4(diag)} ${unit}. Is it in the right place?`, fix: `Check its move() or attach(); it sits outside the box of ${g}.` });
    }
  }
  for (const p of parts) { delete p.bvh; delete p._bb; }
  // one finding per pair of assemblies, not one per pair of parts: a chair pushed into a table is one mistake
  const topOf = nm => nm.split('.')[0], merged = new Map(), keep = [];
  for (const w of warnings) {
    if ((w.code === 'INTERSECTING' || w.code === 'NEAR_GAP') && w.other) {
      const ta = topOf(w.part), tb = topOf(w.other), key = w.code + '|' + [ta, tb].sort().join('|');
      if (ta !== tb) {
        const m = merged.get(key); if (!m) { merged.set(key, { ...w, parts: [[w.part, w.other]], top: [ta, tb] }); keep.push(merged.get(key)); } else { m.parts.push([w.part, w.other]); if ((w.depth || 0) > (m.depth || 0)) { m.depth = w.depth; m.part = w.part; m.other = w.other; } }
        continue;
      }
    }
    keep.push(w);
  }
  warnings.length = 0;
  for (const w of keep) {
    if (w.parts && w.parts.length > 1) {
      const [ta, tb] = w.top, n = w.parts.length, what = w.code === 'INTERSECTING' ? 'overlap' : 'are nearly touching';
      w.message = `${ta} and ${tb} ${what} in ${n} places${w.depth ? ' (deepest about ' + w.depth + ' ' + unit + ', ' + w.part + ' and ' + w.other + ')' : ''}: ${w.parts.slice(0, 4).map(q => q[0] + ' × ' + q[1]).join(', ')}${n > 4 ? ', …' : ''}.`;
      w.fix = w.code === 'INTERSECTING' ? `If it is meant: joint("${ta}", "${tb}") (or layered / inset_in). Otherwise move one so they only touch.` : `Close the gap, or declare it: joint("${ta}", "${tb}").`;
    }
    warnings.push(w);
  }
  // rank: broken geometry first, then collisions (deepest first), then the rest
  warnings.sort((x, y) => (SEVERITY[x.code] ?? 20) - (SEVERITY[y.code] ?? 20) || (y.depth || 0) - (x.depth || 0) || (y.count || 0) - (x.count || 0));
  warnings.forEach((w, k) => { w.rank = k + 1; });
  const all = parts.length ? G.mergeMeshes(parts.map(p => p.mesh)) : G.emptyMesh(), bb = G.bbox(all);
  const unexpected = warnings.filter(w => w.level !== 'info').length;
  timings.total = Date.now() - T0; timings.candidatePairs = cand.length; timings.pairsChecked = checked; timings.triangles = parts.reduce((s, p) => s + G.triCount(p.mesh), 0);
  const unused = rel.filter(r => !r.used && r.A.size && r.B.size).length;
  return { unit, size: bb.size.map(r4), min: bb.min.map(r4), max: bb.max.map(r4), parts: infos, pairs, warnings, clean: unexpected === 0, declared: { ...declared, relations: rel.length, unused }, summary: { parts: n, triangles: timings.triangles, unexpected, info: warnings.length - unexpected, declared: declared.total, byCode: warnings.reduce((o, w) => (o[w.code] = (o[w.code] || 0) + 1, o), {}) }, timings };
}
export function formatReport(rep) {
  if (!rep) return [];
  const u = rep.unit, L = [`Size ${rep.size.join(' × ')} ${u}`];
  for (const p of rep.parts) L.push(`${p.name}: ${p.size.join(' × ')} ${u}, ${p.watertight ? 'watertight' : 'OPEN'}, volume ${p.volume}${p.wall ? ', thinnest wall ' + p.wall.p01 : ''}${p.pieces > 1 ? ', ' + p.pieces + ' pieces' : ''}${p.genus ? ', ' + p.genus + ' hole' + (p.genus > 1 ? 's' : '') : ''}`);
  const max = rep.parts.length > 40 ? 12 : 1e9;   // a big model gets the worst few; the full list is in the JSON
  const unexpected = rep.warnings.filter(w => w.level !== 'info'), top = [...unexpected, ...rep.warnings.filter(w => w.level === 'info')].slice(0, max);
  for (const w of top) L.push((w.level === 'error' ? 'Problem: ' : w.level === 'warn' ? 'Check: ' : 'Note: ') + w.message);
  if (rep.warnings.length > top.length) L.push(`… and ${rep.warnings.length - top.length} more, ranked lower (use --json for all of them).`);
  if (rep.declared && rep.declared.total) L.push(`Declared and fine: ${rep.declared.total} contact${rep.declared.total === 1 ? '' : 's'} (${Object.entries(rep.declared.byKind).map(([k, v]) => v + ' ' + k).join(', ')}).`);
  if (rep.clean) L.push('No problems found.');
  return L;
}
