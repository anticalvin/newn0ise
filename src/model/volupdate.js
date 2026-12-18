// Preview of a source update: a new outline arrives for a body that already has inserts on it. Nothing is built into the scene here.
// Answers: does the outline work, how does the size change, and which attachments no longer fit (by name, with why), so the person can
// decide and fix them. Nothing is moved to make an insert fit.
import { buildVolume, effectiveInsert, suspendedIds } from './volume.js';
import { placeOnSurface } from './inserts.js';

const size = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
const opts = (i, target) => ({ name: i.name || i.id, shape: i.shape || 'circle', svg: i.svg, at: i.at || [0, 0], size: i.size, mode: i.mode || 'conform', height: i.height || (i.mode !== 'inset' ? i.size * 0.06 : undefined), depth: i.depth || (i.mode === 'inset' ? i.size * 0.12 : undefined), rot: i.rot || 0, aspect: i.aspect || 1, flip: !!i.flip, face: i.face || 'front', target });

export function planUpdate(spec, newPts, { detail = 0.5 } = {}) {
  const before = size(spec.pts), after = size(newPts);
  const base = { before: { ...before, area: area(spec.pts), points: spec.pts.length }, after: { ...after, area: area(newPts), points: newPts.length } };
  const nb = buildVolume(newPts, { mode: spec.mode, depth: spec.depth, roundness: spec.roundness, bias: spec.bias, folds: spec.folds, detail, unit: spec.unit });
  if (!nb.ok) return { ok: false, reason: nb.reason, next: nb.next, ...base, inserts: [] };
  const all = spec.inserts || [], held = suspendedIds(all), meshes = { cloth: nb.mesh }, report = [], bad = new Set(), next = { ...spec, pts: newPts };
  for (const i of all) {
    if (held.has(i.id)) { report.push({ id: i.id, name: i.name, status: 'held', message: i.suspendedWhy || 'Already held out of the build.' }); continue; }
    const par = i.parent && i.parent !== 'cloth' ? i.parent : 'cloth';
    if (bad.has(par) || bad.has(i.mirrorOf)) { bad.add(i.id); report.push({ id: i.id, name: i.name, status: 'blocked', message: `sits on “${(all.find(x => x.id === (bad.has(par) ? par : i.mirrorOf)) || {}).name}”, which no longer fits.` }); continue; }
    const host = meshes[par] || meshes.cloth, r = placeOnSurface(host, opts(effectiveInsert(next, i), 200));
    if (!r.ok) { bad.add(i.id); report.push({ id: i.id, name: i.name, status: 'misses', message: r.reason.replace(/^"[^"]*" /, ''), next: r.next, at: r.at }); continue; }
    meshes[i.id] = r.mesh; report.push({ id: i.id, name: i.name, status: 'ok' });
  }
  return { ok: true, ...base, triangles: nb.mesh.idx.length / 3, inserts: report, fits: report.every(r => r.status === 'ok' || r.status === 'held'), broken: report.filter(r => r.status === 'misses' || r.status === 'blocked').map(r => r.id) };
}
/* Apply the new outline: inserts that fit are rebuilt where they were; the ones that do not are held (kept in the list with the reason, not built, not moved). */
export function applyUpdate(spec, newPts, plan) {
  const out = JSON.parse(JSON.stringify(spec)); out.pts = newPts.map(p => [p[0], p[1]]);
  for (const i of out.inserts || []) { const r = plan.inserts.find(x => x.id === i.id); if (r && (r.status === 'misses' || r.status === 'blocked')) { i.suspended = true; i.suspendedWhy = r.message; } }
  return out;
}
