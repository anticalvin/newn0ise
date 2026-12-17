// n0ise modeling kit, layer 9: turning parts into something to look at or hand on.
//   renderGeometry()  smooth-shaded vertex data (positions, normals, indices per material) that three.js or a GLB file can take as is
//   toGLB()           binary glTF 2.0 with named parts and PBR materials
//   toSTL() toOBJ()   plain geometry for printing and other tools
import { triCount, vtx, sub, cross, norm, dot, len } from './geom.js';

const UNIT_M = { m: 1, cm: 0.01, mm: 0.001, in: 0.0254, ft: 0.3048 };

// Per-corner smooth normals: for every triangle corner, the area-weighted average of the neighbouring faces that bend away by less than `crease` degrees.
// Returns {face: Float64Array(nt*3) unit face normals, corner: Float64Array(nt*9)}. renderGeometry, the sheet renderer and the 3D page all shade from this.
export function cornerNormals(mesh, crease = 38) {
  const nt = triCount(mesh), nv = mesh.pos.length / 3, cs = Math.cos(crease * Math.PI / 180), N = new Float64Array(nt * 3), A = new Float64Array(nt), corner = new Float64Array(nt * 9);
  for (let t = 0; t < nt; t++) { const c = cross(sub(vtx(mesh, mesh.idx[t * 3 + 1]), vtx(mesh, mesh.idx[t * 3])), sub(vtx(mesh, mesh.idx[t * 3 + 2]), vtx(mesh, mesh.idx[t * 3]))), l = len(c); A[t] = l; if (l > 0) { N[t * 3] = c[0] / l; N[t * 3 + 1] = c[1] / l; N[t * 3 + 2] = c[2] / l; } }
  const around = Array.from({ length: nv }, () => []); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) around[mesh.idx[t * 3 + k]].push(t);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    let sx = 0, sy = 0, sz = 0; for (const u of around[mesh.idx[t * 3 + k]]) if (N[u * 3] * N[t * 3] + N[u * 3 + 1] * N[t * 3 + 1] + N[u * 3 + 2] * N[t * 3 + 2] >= cs) { sx += N[u * 3] * A[u]; sy += N[u * 3 + 1] * A[u]; sz += N[u * 3 + 2] * A[u]; }
    const l = Math.hypot(sx, sy, sz) || 1; corner[t * 9 + k * 3] = sx / l; corner[t * 9 + k * 3 + 1] = sy / l; corner[t * 9 + k * 3 + 2] = sz / l;
  }
  return { face: N, corner };
}

// Smooth where the surface bends gently, crisp where it creases (angle in degrees).
export function renderGeometry(mesh, crease = 38) {
  const nt = triCount(mesh), nv = mesh.pos.length / 3, cs = Math.cos(crease * Math.PI / 180), N = new Float64Array(nt * 3), A = new Float64Array(nt);
  for (let t = 0; t < nt; t++) { const c = cross(sub(vtx(mesh, mesh.idx[t * 3 + 1]), vtx(mesh, mesh.idx[t * 3])), sub(vtx(mesh, mesh.idx[t * 3 + 2]), vtx(mesh, mesh.idx[t * 3]))), l = len(c); A[t] = l; if (l > 0) { N[t * 3] = c[0] / l; N[t * 3 + 1] = c[1] / l; N[t * 3 + 2] = c[2] / l; } }
  const around = Array.from({ length: nv }, () => []); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) around[mesh.idx[t * 3 + k]].push(t);
  const groups = new Map(), pos = [], nor = [], idxByMat = new Map(); let count = 0;
  for (let t = 0; t < nt; t++) {
    const tri = []; const mt = mesh.mat[t];
    for (let k = 0; k < 3; k++) {
      const v = mesh.idx[t * 3 + k]; let sx = 0, sy = 0, sz = 0;
      for (const u of around[v]) { if (N[u * 3] * N[t * 3] + N[u * 3 + 1] * N[t * 3 + 1] + N[u * 3 + 2] * N[t * 3 + 2] >= cs) { sx += N[u * 3] * A[u]; sy += N[u * 3 + 1] * A[u]; sz += N[u * 3 + 2] * A[u]; } }
      const l = Math.hypot(sx, sy, sz) || 1, nx = sx / l, ny = sy / l, nz = sz / l, key = v + ':' + Math.round(nx * 500) + ',' + Math.round(ny * 500) + ',' + Math.round(nz * 500);
      let id = groups.get(key); if (id == null) { id = count++; groups.set(key, id); pos.push(mesh.pos[v * 3], mesh.pos[v * 3 + 1], mesh.pos[v * 3 + 2]); nor.push(nx, ny, nz); }
      tri.push(id);
    }
    if (!idxByMat.has(mt)) idxByMat.set(mt, []); idxByMat.get(mt).push(...tri);
  }
  return { positions: Float32Array.from(pos), normals: Float32Array.from(nor), groups: [...idxByMat].map(([material, idx]) => ({ material, indices: Uint32Array.from(idx) })) };
}

const pad4 = (n) => (n + 3) & ~3;
export function toGLB(result, opts = {}) {
  const scale = opts.scale != null ? opts.scale : (UNIT_M[result.unit] || 1), mats = result.materials, bins = [], views = [], accessors = [], meshes = [], nodes = [];
  const addView = (arr, target) => { const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), off = bins.reduce((s, b) => s + pad4(b.length), 0); bins.push(bytes); views.push({ buffer: 0, byteOffset: off, byteLength: bytes.length, ...(target ? { target } : {}) }); return views.length - 1; };
  const used = new Map();   // material index -> glTF material index
  const gm = [];
  const lin = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);   // material colours are sRGB; glTF wants linear
  const matOf = (i) => { if (used.has(i)) return used.get(i); const m = mats[i] || mats[0]; const o = { name: m.name, pbrMetallicRoughness: { baseColorFactor: [...m.color.map(lin), m.opacity], metallicFactor: m.metallic, roughnessFactor: m.roughness } }; if (m.emissive && m.emissive.some(v => v > 0)) o.emissiveFactor = m.emissive.map(lin); if (m.opacity < 1) o.alphaMode = 'BLEND'; gm.push(o); used.set(i, gm.length - 1); return gm.length - 1; };
  const meshOf = new Map();   // mesh object -> glTF mesh index: instances of one definition share their geometry
  const addMesh = (mesh, name) => {
    if (meshOf.has(mesh)) return meshOf.get(mesh);
    const g = renderGeometry(mesh), pos = new Float32Array(g.positions.length); for (let i = 0; i < pos.length; i++) pos[i] = g.positions[i] * scale;
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
    const pv = addView(pos, 34962), nv2 = addView(g.normals, 34962);
    accessors.push({ bufferView: pv, componentType: 5126, count: pos.length / 3, type: 'VEC3', min: mn, max: mx }); const pa = accessors.length - 1;
    accessors.push({ bufferView: nv2, componentType: 5126, count: g.normals.length / 3, type: 'VEC3' }); const na = accessors.length - 1;
    const prims = g.groups.map(gr => { const iv = addView(gr.indices, 34963); accessors.push({ bufferView: iv, componentType: 5125, count: gr.indices.length, type: 'SCALAR' }); return { attributes: { POSITION: pa, NORMAL: na }, indices: accessors.length - 1, material: matOf(gr.material), mode: 4 }; });
    meshes.push({ name, primitives: prims }); meshOf.set(mesh, meshes.length - 1); return meshes.length - 1;
  };
  const rnd = x => Math.round(x * 1e9) / 1e9 + 0;
  const roots = [];
  if (result.hasGroups && result.tree) {   // assemblies: a node per group (with its matrix), a node per part, shared meshes
    const addNode = t => {
      if (t.kind === 'part') { nodes.push({ name: t.name, mesh: addMesh(t.mesh, t.part && t.part.label ? t.part.label + '.' + t.name : t.name) }); return nodes.length - 1; }
      const node = { name: t.name }; const at = nodes.push(node) - 1;
      const m = t.matrix; if (m && !(m.every((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-12))) node.matrix = m.map((v, i) => rnd(i >= 12 && i < 15 ? v * scale : v));
      node.children = t.children.map(addNode); return at;
    };
    for (const t of result.tree) roots.push(addNode(t));
  } else {
    for (const part of result.parts) { nodes.push({ name: part.name, mesh: addMesh(part.mesh, part.name) }); roots.push(nodes.length - 1); }
  }
  const json = { asset: { version: '2.0', generator: 'n0ise model kit' }, scene: 0, scenes: [{ name: 'model', nodes: roots }], nodes, meshes, materials: gm, accessors, bufferViews: views, buffers: [{ byteLength: bins.reduce((s, b) => s + pad4(b.length), 0) }], extras: { unit: 'm', sourceUnit: result.unit } };
  const jb = new TextEncoder().encode(JSON.stringify(json)), jl = pad4(jb.length), bl = json.buffers[0].byteLength, total = 12 + 8 + jl + 8 + bl, out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true); dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true); out.set(jb, 20); out.fill(0x20, 20 + jb.length, 20 + jl);
  const bo = 20 + jl; dv.setUint32(bo, bl, true); dv.setUint32(bo + 4, 0x004e4942, true); let o = bo + 8; for (const b of bins) { out.set(b, o); o += pad4(b.length); }
  return out;
}
export function toSTL(result, name = 'model') {
  const scale = UNIT_M[result.unit] || 1, tris = result.parts.reduce((s, p) => s + triCount(p.mesh), 0), out = new Uint8Array(84 + tris * 50), dv = new DataView(out.buffer);
  out.set(new TextEncoder().encode(('n0ise ' + name).slice(0, 79)), 0); dv.setUint32(80, tris, true); let o = 84;
  for (const p of result.parts) for (let t = 0; t < triCount(p.mesh); t++) {
    const a = vtx(p.mesh, p.mesh.idx[t * 3]), b = vtx(p.mesh, p.mesh.idx[t * 3 + 1]), c = vtx(p.mesh, p.mesh.idx[t * 3 + 2]), n = norm(cross(sub(b, a), sub(c, a)));
    for (const v of [n, a, b, c]) for (let k = 0; k < 3; k++) { dv.setFloat32(o, v[k] * (v === n ? 1 : scale * 1000), true); o += 4; }   // STL has no unit; millimetres is what slicers expect
    dv.setUint16(o, 0, true); o += 2;
  }
  return out;
}
export function toOBJ(result, name = 'model') {
  const scale = UNIT_M[result.unit] || 1, L = [`# n0ise model kit`, `mtllib ${name}.mtl`], M = ['# n0ise model kit']; let base = 1;
  result.materials.forEach(m => { M.push(`newmtl ${m.name}`, `Kd ${m.color.map(v => +v.toFixed(4)).join(' ')}`, `d ${m.opacity}`); });
  for (const p of result.parts) {
    L.push(`o ${p.name}`); const mesh = p.mesh;
    for (let i = 0; i < mesh.pos.length; i += 3) L.push(`v ${(mesh.pos[i] * scale).toFixed(6)} ${(mesh.pos[i + 1] * scale).toFixed(6)} ${(mesh.pos[i + 2] * scale).toFixed(6)}`);
    let cur = -1; for (let t = 0; t < triCount(mesh); t++) { if (mesh.mat[t] !== cur) { cur = mesh.mat[t]; L.push('usemtl ' + (result.materials[cur] || result.materials[0]).name); } L.push(`f ${mesh.idx[t * 3] + base} ${mesh.idx[t * 3 + 1] + base} ${mesh.idx[t * 3 + 2] + base}`); }
    base += mesh.pos.length / 3;
  }
  return { obj: L.join('\n') + '\n', mtl: M.join('\n') + '\n' };
}
