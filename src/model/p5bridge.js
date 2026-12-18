// n0ise modeling kit: the p5 <-> model bridge. Pure data in, pure data out (no DOM, no p5), so Lab, the 3D page and the CLI all share it.
//
//   p5 side (inside the sandboxed iframe, or the headless runner)            model side
//   publishMesh("blob", geometry) -> payload {name, positions, indices} -->  evaluate('b = mesh("blob")', {meshes:{blob: payload}})
//   buildModel('box(1,1,1) | bevel(0.1)') <-- {positions, indices} <------   evaluate(script)
//
// Units: p5 draws in pixels with Y pointing down. The model kit is metres with Y up. toPayload() flips Y (and the winding) and scales by `unit`
// (default 0.01: 100 px is one metre); fromResult() goes the other way, so a model that goes to p5 and back comes out where it started.
import { evaluate, functionTable } from './eval.js';
import { MAX_IMPORT } from './lib.js';

export const P5_UNIT = 0.01;
export const NAME_RE = /^[A-Za-z0-9_][A-Za-z0-9_ .-]{0,39}$/;
const MAX_MESHES = 24;

const num = v => typeof v === 'number' && Number.isFinite(v);
const vec = v => Array.isArray(v) ? v : v && typeof v === 'object' && 'x' in v ? [v.x, v.y, v.z || 0] : null;
export const safeName = (s, fallback = 'mesh') => { const t = String(s == null ? '' : s).trim().replace(/[^A-Za-z0-9_ .-]/g, '_').slice(0, 40); return NAME_RE.test(t) ? t : fallback; };

// geometry: a p5.Geometry ({vertices:[p5.Vector|[x,y,z]], faces:[[a,b,c]]}), or already flat ({positions, indices}).
// Returns a payload in model units (metres, Y up), or throws a plain-language Error.
export function toPayload(geometry, o = {}) {
  const unit = num(o.unit) ? o.unit : P5_UNIT, flip = o.flip !== false, name = safeName(o.name, 'mesh');
  if (!geometry || typeof geometry !== 'object') throw new Error('publishMesh: give it a p5.Geometry (buildGeometry(() => …)) or {vertices, faces}.');
  let pos = [], idx = [];
  if (geometry.positions && geometry.indices) { pos = Array.from(geometry.positions); idx = Array.from(geometry.indices); }
  else {
    const V = geometry.vertices, F = geometry.faces;
    if (!Array.isArray(V) || !Array.isArray(F)) throw new Error('publishMesh: the geometry has no vertices and faces. Build it with buildGeometry(() => …) or new p5.Geometry().');
    for (const v of V) { const q = vec(v); if (!q || !q.slice(0, 3).every(num)) throw new Error('publishMesh: a vertex is not a finite x, y, z.'); pos.push(q[0], q[1], q[2]); }
    for (const f of F) { if (!Array.isArray(f) || f.length < 3) throw new Error('publishMesh: a face needs three vertex numbers.'); for (let k = 1; k + 1 < f.length; k++) idx.push(f[0], f[k], f[k + 1]); }
  }
  if (pos.length / 3 > MAX_IMPORT.verts || idx.length / 3 > MAX_IMPORT.tris) throw new Error(`publishMesh: "${name}" is too big (${pos.length / 3} points, ${idx.length / 3} triangles). The limit is ${MAX_IMPORT.verts} points and ${MAX_IMPORT.tris} triangles; lower the detail.`);
  if (!pos.length || !idx.length) throw new Error(`publishMesh: "${name}" is empty.`);
  const out = new Array(pos.length); for (let i = 0; i < pos.length; i += 3) { out[i] = pos[i] * unit; out[i + 1] = (flip ? -1 : 1) * pos[i + 1] * unit; out[i + 2] = pos[i + 2] * unit; }
  if (flip) for (let i = 0; i + 2 < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const r = x => Math.round(x * 1e6) / 1e6 + 0, p = { name, positions: out.map(r), indices: idx };
  if (o.color != null) p.color = normColor(o.color);
  return p;
}
function normColor(c) {
  if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase();
  if (Array.isArray(c) && c.length >= 3 && c.slice(0, 3).every(num)) { const big = c.some(v => v > 1), h = v => Math.max(0, Math.min(255, Math.round(big ? v : v * 255))).toString(16).padStart(2, '0'); return '#' + h(c[0]) + h(c[1]) + h(c[2]); }
  return undefined;
}

// A message from a sandboxed iframe is data from an untrusted page. Accept only exactly this shape, copy it, and refuse the rest.
//   {n0ise:true, type:'mesh', meshes:[{name, positions:[…], indices:[…], color?}]}
export function validateMeshMessage(msg) {
  if (!msg || typeof msg !== 'object' || msg.n0ise !== true || msg.type !== 'mesh') return { ok: false, reason: 'not a mesh message' };
  if (!Array.isArray(msg.meshes) || !msg.meshes.length || msg.meshes.length > MAX_MESHES) return { ok: false, reason: `a mesh message carries 1 to ${MAX_MESHES} meshes` };
  const meshes = [], seenNames = new Set(); let tris = 0;
  for (const m of msg.meshes) {
    if (!m || typeof m !== 'object' || typeof m.name !== 'string' || !NAME_RE.test(m.name)) return { ok: false, reason: 'a mesh needs a plain name (letters, digits, space, _ . -)' };
    if (!Array.isArray(m.positions) || !Array.isArray(m.indices)) return { ok: false, reason: `"${m.name}" needs positions and indices lists` };
    if (m.positions.length % 3 || m.indices.length % 3 || !m.positions.length || !m.indices.length) return { ok: false, reason: `"${m.name}": lists must come in threes` };
    if (m.positions.length / 3 > MAX_IMPORT.verts || m.indices.length / 3 > MAX_IMPORT.tris) return { ok: false, reason: `"${m.name}" is too big` };
    const nv = m.positions.length / 3;
    for (let i = 0; i < m.positions.length; i++) if (!num(m.positions[i]) || Math.abs(m.positions[i]) > 1e6) return { ok: false, reason: `"${m.name}": a position is not a sensible number` };
    for (let i = 0; i < m.indices.length; i++) { const v = m.indices[i]; if (!Number.isInteger(v) || v < 0 || v >= nv) return { ok: false, reason: `"${m.name}": a triangle points at a vertex that does not exist` }; }
    tris += m.indices.length / 3; if (tris > MAX_IMPORT.tris) return { ok: false, reason: 'the meshes together are too big' };
    let nm = m.name, dupe = 2; while (seenNames.has(nm)) nm = (m.name.slice(0, 36) + ' ' + dupe++);   // two parts called the same: the second becomes "name 2"
    seenNames.add(nm);
    meshes.push({ name: nm, positions: m.positions.slice(), indices: m.indices.slice(), ...(m.color != null && normColor(m.color) ? { color: normColor(m.color) } : {}) });
  }
  return { ok: true, meshes, triangles: tris };
}

// A display name ("01 Draped ivory") is for people; the script needs an identifier. partId() makes a valid one that cannot collide with a function, a
// keyword, a constant or another part, and cannot start with "_" (those are hidden helper variables, which silently dropped the part).
const KEYWORDS = new Set(['assembly', 'end', 'pi', 'true', 'false', 'null', 'if', 'else', 'for', 'in', 'let', 'return', 'result', 'part', 'parts', 'mesh', 'mat']);
let reservedNames = null;
const reserved = () => reservedNames || (reservedNames = new Set([...KEYWORDS, ...functionTable().map(f => f.name)]));
export function partId(name, taken = new Set()) {
  let id = String(name == null ? '' : name).normalize('NFKD').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'part';
  if (/^[0-9]/.test(id)) id = 'p_' + id;
  if (reserved().has(id)) id = id + '_part';
  let n = id, k = 2; while (taken.has(n)) n = id + '_' + k++; taken.add(n); return n;
}
// meshes: {name: payload} or [payload]. Returns the little script that makes each one a named part, the map the evaluator wants, and ids: [{id, name}]
// (the identifier the script uses, and the name people see). Every mesh is a part or the build fails: see evaluateMeshes.
export function scriptForMeshes(list) {
  const arr = Array.isArray(list) ? list : Object.values(list), meshes = {}, ids = [], lines = ['# meshes from a p5 sketch; each is a part. Edit freely: mesh("name") is a solid like any other.'];
  const taken = new Set();
  for (const p of arr) {
    const id = partId(p.name, taken); meshes[p.name] = p; ids.push({ id, name: p.name });
    lines.push(`${id} = mesh(${JSON.stringify(p.name)})${p.color ? ` | mat(${JSON.stringify(id)}, ${JSON.stringify(p.color)})` : ''}`);
  }
  return { script: lines.join('\n') + '\n', meshes, ids };
}
// Builds the meshes and checks the result is really what was asked for: one part per mesh, with triangles. A build that "worked" but lost a part is an error that names the part.
export function evaluateMeshes(list, options = {}) {
  const { script, meshes, ids } = scriptForMeshes(list), r = evaluate(script, { ...options, meshes }); r.script = script; r.meshes = meshes; r.ids = ids;
  if (r.ok) {
    const have = new Set(r.parts.map(x => x.name)), missing = ids.filter(x => !have.has(x.id));
    if (missing.length || r.parts.length !== ids.length) {
      const m = missing[0] || ids[0], line = script.split('\n').findIndex(l => l.startsWith(m.id + ' =')) + 1;
      r.ok = false; r.errors = [{ code: 'PART_LOST', line, col: 1, part: m.name, message: `The part "${m.name}" did not become an object part (script line ${line}: ${(script.split('\n')[line - 1] || '').slice(0, 80)}).`, hint: 'Rename the part in the sketch using letters and digits, then run it again. Nothing was placed; your last good object is unchanged.' }];
    }
  }
  return r;
}

// An evaluate() result -> a payload per part, flipped into p5 space (Y down, pixels), ready for buildModel().
export function fromResult(r, o = {}) {
  const k = 1 / (num(o.unit) ? o.unit : P5_UNIT) * ({ m: 1, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048 }[r.unit] || 1), out = [];
  for (const part of r.parts) {
    const m = part.mesh, pos = new Array(m.pos.length), idx = Array.from(m.idx);
    for (let i = 0; i < pos.length; i += 3) { pos[i] = Math.round(m.pos[i] * k * 1e4) / 1e4 + 0; pos[i + 1] = Math.round(-m.pos[i + 1] * k * 1e4) / 1e4 + 0; pos[i + 2] = Math.round(m.pos[i + 2] * k * 1e4) / 1e4 + 0; }
    for (let i = 0; i + 2 < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    const col = r.materials[m.mat[0]] || r.materials[0];
    out.push({ name: part.name, positions: pos, indices: idx, color: normColor(col.color) });
  }
  return out;
}
// Merge parts into one flat {positions, indices} (what a sketch wants for one p5.Geometry).
export function mergePayloads(list) {
  const positions = [], indices = []; for (const p of list) { const base = positions.length / 3; for (let i = 0; i < p.positions.length; i++) positions.push(p.positions[i]); for (let i = 0; i < p.indices.length; i++) indices.push(p.indices[i] + base); } return { positions, indices };
}

// ---- the bundle: one JSON file that carries a model between the CLI, the 3D page and Lab ----
//   {format:'n0ise-model/1', name, script, meshes?:{name:payload}, sketch?:'p5 source'}
// `script` is always the thing the 3D page rebuilds from; `meshes` are what mesh("…") reads; `sketch` is kept so a p5 model can be edited again.
export const BUNDLE_FORMAT = 'n0ise-model/1';
export function makeBundle({ name = 'Model', script, meshes, sketch } = {}) {
  const b = { format: BUNDLE_FORMAT, name: safeName(name, 'Model'), script: String(script || '') };
  if (meshes && Object.keys(meshes).length) b.meshes = meshes; if (sketch) b.sketch = String(sketch); return b;
}
export function readBundle(text) {
  let j; try { j = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return { ok: false, reason: 'That file is not JSON.' }; }
  if (!j || j.format !== BUNDLE_FORMAT || typeof j.script !== 'string') return { ok: false, reason: `Not a model bundle (expected format "${BUNDLE_FORMAT}" and a script).` };
  if (j.script.length > 400000) return { ok: false, reason: 'The script is too long.' };
  let meshes; if (j.meshes != null) {
    if (typeof j.meshes !== 'object' || Array.isArray(j.meshes)) return { ok: false, reason: 'meshes should be an object of name: {positions, indices}.' };
    const v = validateMeshMessage({ n0ise: true, type: 'mesh', meshes: Object.entries(j.meshes).map(([k, m]) => ({ ...m, name: k })) }); if (!v.ok) return { ok: false, reason: 'Bad mesh in bundle: ' + v.reason };
    meshes = {}; for (const m of v.meshes) meshes[m.name] = m;
  }
  return { ok: true, name: safeName(j.name, 'Model'), script: j.script, meshes, sketch: typeof j.sketch === 'string' ? j.sketch.slice(0, 400000) : undefined };
}
