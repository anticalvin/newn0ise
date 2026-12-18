// Native n0ise 3D project files, made and edited without a browser. A project is a stored (uncompressed) zip whose project.json lists the objects.
// The CLI uses this to turn a model bundle into an editable project, or to update one named object inside an existing project while leaving its
// place, look and every other object alone. The 3D page reads and writes the same format (src/studio3d.js projectFiles / loadProject).
import { evaluateMeshes, readBundle } from './p5bridge.js';
import { evaluate } from './eval.js';
import * as G from './geom.js';

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export const crc32 = u8 => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

export function zipStore(files) {
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0, n = 0;
  for (const [name, data] of Object.entries(files)) {
    const nb = enc.encode(name), crc = crc32(data), lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(lh.buffer), nb, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cd.push(new Uint8Array(ch.buffer), nb); off += 30 + nb.length + data.length; n++;
  }
  const cds = cd.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, cds, true); e.setUint32(16, off, true);
  const all = [...parts, ...cd, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let p = 0; for (const x of all) { out.set(x, p); p += x.length; } return out;
}
export function zipRead(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('That is not a zip file.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {}, dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('The zip is damaged.');
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    if (method !== 0) throw new Error('This project zip was compressed by another tool. Use the project file saved by n0ise 3D.');
    const ln = dv.getUint16(lo + 26, true), lx = dv.getUint16(lo + 28, true), st = lo + 30 + ln + lx; out[name] = u8.subarray(st, st + size); p += 46 + nl + xl + cl;
  }
  return out;
}

const J = x => JSON.parse(JSON.stringify(x));
const emptyProject = () => ({ n0ise: 'studio', v: 1, items: [], skipped: [] });
const TR = () => ({ p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1] });

// Build the item for one editable object. `link` is the Lab sketch id that keeps Update linked object attached to it.
export function modelItem({ name, script, meshes, link, partMap }) {
  const it = { kind: 'modelkit', name: String(name || 'Model').slice(0, 40), tr: TR(), vis: true, script, meshes: meshes && Object.keys(meshes).length ? meshes : undefined };
  if (link) it.link = String(link); if (partMap) it.partMap = partMap; return it;
}
export function newProject(items) { const pj = emptyProject(); pj.items = items; return zipStore({ 'project.json': new TextEncoder().encode(JSON.stringify(pj)) }); }
export function readProject(u8) { const F = zipRead(u8); if (!F['project.json']) throw new Error('That zip has no n0ise project in it.'); const pj = JSON.parse(new TextDecoder().decode(F['project.json'])); if (pj.n0ise !== 'studio') throw new Error('That zip is not an n0ise 3D project.'); return { pj, files: F }; }
export function writeProject({ pj, files }) { return zipStore({ ...files, 'project.json': new TextEncoder().encode(JSON.stringify(pj)) }); }
export const listObjects = pj => pj.items.map((it, i) => ({ index: i, name: it.name, kind: it.kind, editable: it.kind === 'modelkit', link: it.link || null }));

// Replace one named object's geometry source and keep everything else about it (place, scale, visibility, look, paint, link).
export function updateObject(project, name, { script, meshes, partMap }) {
  const hits = project.pj.items.map((it, i) => ({ it, i })).filter(x => x.it.kind === 'modelkit' && x.it.name === name);
  if (!hits.length) return { ok: false, stage: 'find', reason: `No editable model object called "${name}" in this project. Editable objects: ${project.pj.items.filter(x => x.kind === 'modelkit').map(x => '"' + x.name + '"').join(', ') || 'none'}.`, next: 'Pick one of those names with --object.' };
  if (hits.length > 1) return { ok: false, stage: 'find', reason: `${hits.length} objects are called "${name}".`, next: 'Rename them in 3D so each name is unique, then try again.' };
  const it = hits[0].it, before = { script: it.script, meshes: it.meshes };
  it.script = script; it.meshes = meshes && Object.keys(meshes).length ? meshes : undefined; if (partMap) it.partMap = partMap;
  return { ok: true, before, object: it.name };
}

// ---- diagnostics: one compact, machine-readable answer ----
// Works from an evaluate()/evaluateMeshes() result so the same evaluated geometry serves the checks, the preview and the export.
export function diagnose(r, extra = {}) {
  if (!r || !r.ok) { const e = (r && r.errors && r.errors[0]) || {}; return { success: false, stage: extra.stage || 'build', part: e.part || null, line: e.line || null, message: e.message || 'The model did not build.', next: e.hint || 'Fix the line named above and run it again.', ...extra.base }; }
  const parts = r.parts.map(p => {
    const rep = r.report && r.report.parts.find(x => x.name === p.name), id = (r.ids || []).find(x => x.id === p.name);
    return { id: p.name, name: id ? id.name : p.label || p.name, material: r.materials[p.mesh.mat[0]] ? r.materials[p.mesh.mat[0]].name : null, color: r.materials[p.mesh.mat[0]] ? hex(r.materials[p.mesh.mat[0]].color) : null, size: rep ? rep.size : null, triangles: rep ? rep.triangles : G.triCount(p.mesh), openEdges: rep ? rep.openEdges : null, nonManifoldEdges: rep ? rep.overloadedEdges : null };
  });
  const rep = r.report, warns = (rep ? rep.warnings : []).filter(w => w.level !== 'info');
  const open = parts.reduce((s, p) => s + (p.openEdges || 0), 0), nm = parts.reduce((s, p) => s + (p.nonManifoldEdges || 0), 0);
  return { success: true, unit: r.unit, dimensions: rep ? rep.size : null, triangles: parts.reduce((s, p) => s + p.triangles, 0), parts, openEdges: open, nonManifoldEdges: nm, warnings: warns.map(w => ({ code: w.code, part: w.part, other: w.other, message: w.message, fix: w.fix })), next: warns.length ? warns[0].fix || 'Review the warnings above.' : null, ...extra.base };
}
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');

// A bundle -> an evaluated result, the same way the browser does it: a bundle with meshes goes through evaluateMeshes' validation (names, ids, one part per mesh);
// a plain script bundle goes straight to evaluate().
export function buildBundle(text, opts = {}) {
  const b = typeof text === 'string' || !text.format ? readBundle(text) : readBundle(text);
  if (!b.ok) return { ok: false, errors: [{ message: b.reason, hint: 'Export a bundle from Lab (Bundle button) or the CLI (--bundle).' }], stage: 'read' };
  let r;
  if (b.meshes && Object.keys(b.meshes).length) { r = evaluateMeshes(b.meshes, opts); const same = r.script.trim() === b.script.trim(); r.scriptMatches = same; if (r.ok && !same) { const r2 = evaluate(b.script, { ...opts, meshes: b.meshes }); if (r2.ok) { r2.ids = r.ids; r2.scriptMatches = false; r = r2; } } }
  else r = evaluate(b.script, opts);
  r.bundle = b; return r;
}
