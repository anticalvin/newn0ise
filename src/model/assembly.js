// n0ise modeling kit: assemblies. A named group of parts with a local origin and named anchors, instanced by reference.
//   asm  = { kind:'asm', def, matrix }          matrix: 4x4 column-major, this assembly's place in its parent's frame
//   def  = { id, label, parts:[{name, mesh}], subs:[{name, asm}], anchors:{name: matrix4} }   shared by every instance
// Parts keep their mesh in the definition's own frame, so ten instances of one chair share ten meshes, not a hundred.
// World geometry is only built on demand (flatten), and the GLB writer uses the same tree, so instances stay grouped and shared there too.
import * as G from './geom.js';

export const isAsm = v => !!v && v.kind === 'asm';
export const isAnchor = v => !!v && v.kind === 'anchor';
export const isIdentity = m => { const I = G.ident(); for (let i = 0; i < 16; i++) if (Math.abs(m[i] - I[i]) > 1e-12) return false; return true; };
const solid = mesh => ({ kind: 'solid', mesh });

// a four-point mesh: pushing it through any move / rot / scale gives back that transform as a matrix
export const probe = () => ({ pos: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]), idx: Uint32Array.from([0, 1, 2]), mat: Uint16Array.from([0]) });
export function matrixFromProbe(mesh) {
  const p = i => [mesh.pos[i * 3], mesh.pos[i * 3 + 1], mesh.pos[i * 3 + 2]], o = p(0), x = G.sub(p(1), o), y = G.sub(p(2), o), z = G.sub(p(3), o);
  return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, o[0], o[1], o[2], 1];
}

export function inverse(m) {   // affine inverse
  const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); if (Math.abs(det) < 1e-14) return G.ident();
  const r = [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det, (f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det, (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det];   // row-major 3x3 inverse
  const t = [m[12], m[13], m[14]];
  return [r[0], r[3], r[6], 0, r[1], r[4], r[7], 0, r[2], r[5], r[8], 0, -(r[0] * t[0] + r[1] * t[1] + r[2] * t[2]), -(r[3] * t[0] + r[4] * t[1] + r[5] * t[2]), -(r[6] * t[0] + r[7] * t[1] + r[8] * t[2]), 1];
}

// ---- building ----
let SEQ = 0;
export const resetIds = () => { SEQ = 0; };
let UID = 0;
export function makeDef(label, parts, subs, anchors, rels) { return { id: ++SEQ, label, parts, subs, anchors: anchors || {}, rels: rels || [] }; }
export const instance = (def, matrix = G.ident()) => ({ kind: 'asm', def, matrix, uid: ++UID });   // uid follows an assembly through moves, so attach() can say which things it connected
export const withMatrix = (asm, T) => ({ kind: 'asm', def: asm.def, matrix: G.matMul(T, asm.matrix), uid: asm.uid });   // T applied in the parent's frame

// ---- flattening: the tree the GLB writer, the 3D page and the checks all walk ----
const FLAT = new WeakMap();   // asm object -> its flatten at identity parent
export function flatten(asm, name, parentM = G.ident(), prefix = '', rels = []) {
  const W = G.matMul(parentM, asm.matrix), full = prefix ? prefix + '.' + name : name, parts = [], node = { kind: 'group', name, matrix: asm.matrix, children: [] };
  const ident = isIdentity(W);
  for (const p of asm.def.parts) {
    const part = { name: full + '.' + p.name, short: p.name, label: asm.def.label, mesh: ident ? p.mesh : G.transformMesh(p.mesh, W), local: p.mesh, matrix: W, group: full };
    parts.push(part); node.children.push({ kind: 'part', name: p.name, mesh: p.mesh, part });
  }
  for (const s of asm.def.subs) { const r = flatten(s.asm, s.name, W, full, rels); parts.push(...r.parts); node.children.push(r.node); }
  for (const r of asm.def.rels) rels.push({ ...r, a: r.a.map(x => full + '.' + x), b: r.b.map(x => full + '.' + x) });
  return { node, parts, rels };
}
export function worldParts(asm, name = 'asm') {
  let f = FLAT.get(asm); if (!f) { f = flatten(asm, name); FLAT.set(asm, f); } return f.parts;
}
const PROXY = new WeakMap();
export function asSolid(asm) {   // one merged world mesh: for sizes, alignment and cut tools
  let s = PROXY.get(asm); if (!s) { const ps = worldParts(asm); s = solid(ps.length ? G.mergeMeshes(ps.map(p => p.mesh)) : G.emptyMesh()); PROXY.set(asm, s); } return s;
}
export function anchorWorld(asm, name) { const m = asm.def.anchors[name]; return m ? G.matMul(asm.matrix, m) : null; }
export function anchorList(asm) { return Object.keys(asm.def.anchors).map(k => ({ name: k, m: G.matMul(asm.matrix, asm.def.anchors[k]) })); }

// recolour every part (new definition: painted copies do not share meshes with the original)
export function recolor(asm, mi) {
  const re = d => makeDef(d.label, d.parts.map(p => ({ name: p.name, mesh: G.setMaterial(p.mesh, mi) })), d.subs.map(s => ({ name: s.name, asm: { kind: 'asm', def: re(s.asm.def), matrix: s.asm.matrix, uid: s.asm.uid } })), d.anchors, d.rels);
  return { kind: 'asm', def: re(asm.def), matrix: asm.matrix, uid: asm.uid };
}

// the centre of a named face of a bounding box
export function facePoint(mesh, face) {
  const b = G.bbox(mesh), c = b.center, f = String(face || 'center');
  switch (f) {
    case 'center': return c; case 'origin': return [0, 0, 0];
    case 'top': return [c[0], b.max[1], c[2]]; case 'bottom': return [c[0], b.min[1], c[2]];
    case 'left': return [b.min[0], c[1], c[2]]; case 'right': return [b.max[0], c[1], c[2]];
    case 'front': return [c[0], c[1], b.max[2]]; case 'back': return [c[0], c[1], b.min[2]];
  }
  return null;
}
export const FACES = ['center', 'origin', 'top', 'bottom', 'left', 'right', 'front', 'back'];
export const frameAt = p => G.matTranslate(p[0], p[1], p[2]);
export const originOf = m => [m[12], m[13], m[14]];
