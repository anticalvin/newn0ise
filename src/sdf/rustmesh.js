/* Bridge from an SDF recipe to the Rust surface-nets core (engine/crates/n0-scene/src/sdfmesh.rs).
   The visible tree is flattened to f64 records (STRIDE per node, preorder, `end` = index after the subtree). The core is used only
   when the Rust engine is loaded (window-level `rust.ok`); otherwise rustCoreFor returns null and the JS mesher runs as before. */
import { stripHidden, eulerMatrix, cullBox, PRIMS } from './eval.js';
import { rust } from '../core/rustcore.js';

const STRIDE = 40, D2R = Math.PI / 180, KIND = { sphere: 0, box: 1, roundbox: 2, capsule: 3, cylinder: 4, cone: 5, torus: 6, plane: 7, union: 10, subtract: 11, intersect: 12 };

export function flatten(tree, minShell = 0) {
  const out = [];
  const put = (n, box) => {
    const at = out.length; out.length += STRIDE; out.fill(0, at, at + STRIDE);
    const r = out; let flags = 0;
    r[at] = KIND[n.t]; r[at + 1] = n.mat != null ? n.mat : -1; r[at + 3] = n.k || 0;
    const mir = n.mirror || '', sh = n.shell ? Math.max(n.shell, minShell) : 0, tw = (n.twist || 0) * D2R, bd = (n.bend || 0) * D2R;
    if (n.pos || n.rot || n.scale || mir || tw || bd || sh || n.noise) flags |= 1;
    if (mir.includes('x')) flags |= 2; if (mir.includes('y')) flags |= 4; if (mir.includes('z')) flags |= 8;
    if (n.pos) { r[at + 5] = n.pos[0]; r[at + 6] = n.pos[1]; r[at + 7] = n.pos[2]; }
    if (n.rot) { flags |= 16; const m = eulerMatrix(n.rot[0], n.rot[1], n.rot[2]); const T = [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; for (let i = 0; i < 9; i++) r[at + 8 + i] = T[i]; }
    const sc = n.scale; r[at + 17] = sc ? 1 / sc[0] : 1; r[at + 18] = sc ? 1 / sc[1] : 1; r[at + 19] = sc ? 1 / sc[2] : 1; r[at + 20] = sc ? Math.min(sc[0], sc[1], sc[2]) : 1;
    r[at + 21] = tw; r[at + 22] = bd; r[at + 23] = sh;
    if (n.noise) { flags |= 32; r[at + 24] = n.noise.amp; r[at + 25] = n.noise.freq; r[at + 26] = n.noise.seed; }
    r[at + 4] = flags;
    if (PRIMS.includes(n.t)) {
      const P = at + 27;
      switch (n.t) {
        case 'sphere': r[P] = n.r; break;
        case 'box': r[P] = n.size[0] / 2; r[P + 1] = n.size[1] / 2; r[P + 2] = n.size[2] / 2; break;
        case 'roundbox': r[P] = n.r; r[P + 1] = Math.max(0, n.size[0] / 2 - n.r); r[P + 2] = Math.max(0, n.size[1] / 2 - n.r); r[P + 3] = Math.max(0, n.size[2] / 2 - n.r); break;
        case 'capsule': r[P] = n.h / 2; r[P + 1] = n.r; break;
        case 'cylinder': r[P] = n.r; r[P + 1] = n.h / 2; break;
        case 'cone': r[P] = n.r; r[P + 1] = n.h; r[P + 2] = n.h / 2; r[P + 3] = n.r * n.r + n.h * n.h; break;
        case 'torus': r[P] = n.R; r[P + 1] = n.r; break;
        case 'plane': r[P] = n.n[0]; r[P + 1] = n.n[1]; r[P + 2] = n.n[2]; r[P + 3] = n.d; break;
      }
    } else {
      r[at + 2] = n.children.length;
      const useBox = n.children.length > 3 && n.t !== 'intersect';
      for (const c of n.children) put(c, useBox ? cullBox(c) : null);
    }
    if (box) { r[at + 31] = 1; for (let i = 0; i < 6; i++) r[at + 32 + i] = box[i]; }
    r[at + 38] = out.length / STRIDE;
  };
  if (tree) put(tree, null);
  return Float64Array.from(out);
}

/* returns (o, n, h, params) -> {P, tris} | null, or null when the Rust engine is not available */
export function rustCoreFor(fn, rec, minShell) {
  if (!rust.ok || !rust.eng || !rust.eng.sdf_mesh) return null;
  const vis = stripHidden(rec.tree); if (!vis) return null;
  const nodes = flatten(vis, minShell);
  return (o, n, h, p) => {
    try {
      const e = rust.eng, nv = e.sdf_mesh(nodes, Float64Array.from(o), Uint32Array.from(n), h, p.lipschitz, p.sharp, p.refine, p.maxVertices);
      if (nv < 0) return null;
      const buf = rust.mem.buffer, P = new Float32Array(buf, e.mesh_p_ptr(), nv * 3).slice(), tris = new Uint32Array(buf, e.mesh_t_ptr(), e.mesh_t_len()).slice();
      return { P, tris };
    } catch (err) { rust.fail(err); return null; }
  };
}
