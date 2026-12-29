/* Reads a three.js scene for the renderer: every mesh once in its own space, a list of copies, and real materials with their pictures.
   The result is the same bundle the film layer makes (src/film/load.js), so the page, workers and tests load both the same way. */
import {bakeFn} from './matbake.js';
import {surfBakeFn} from './surfbake.js';
import {plan} from './oddlight.js';

export const MAT = 32;
const el12 = m => { const e = m.elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], e[12], e[13], e[14]]; };

/* a growing Float32Array: plain arrays of millions of numbers run a phone out of memory */
function floats() {
  let a = new Float32Array(4096), n = 0;
  return {push(...v) { if (n + v.length > a.length) { const b = new Float32Array(Math.max(a.length * 2, n + v.length)); b.set(a); a = b; } for (const x of v) a[n++] = x; }, get length() { return n; }, done: () => a.slice(0, n)};
}

/* pictures become RGBA rows in the order the texture coordinates count, so flipped and unflipped ones read the same */
export function readTexture(tex, {max = 2048, green = false, rough = null} = {}) {
  const read = t => {
    const im = t && t.image; if (!im) return null;
    if (im.data && im.width && im.data.length === im.width * im.height * 4 && im.data.BYTES_PER_ELEMENT === 1) return {w: im.width, h: im.height, d: new Uint8Array(im.data), flip: t.flipY === true};
    const w = im.videoWidth || im.naturalWidth || im.width, h = im.videoHeight || im.naturalHeight || im.height;
    if (!w || !h || im.data || typeof document === 'undefined') return null;
    const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    /* pictures that were decoded for the graphics card are already the right way up for it */
    const bitmap = typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap;
    return {w: c.width, h: c.height, d: new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer), flip: !bitmap && t.flipY !== false};
  };
  try {
    const r = read(tex); if (!r) return null;
    const {w, h} = r; let d = r.d;
    if (r.flip) { const o = new Uint8Array(d.length); for (let y = 0; y < h; y++) o.set(d.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4); d = o; }
    if (green) { if (d === r.d) d = d.slice(); for (let i = 1; i < d.length; i += 4) d[i] = 255 - d[i]; }
    if (rough) { /* roughness and metalness from two different pictures, or only one of them, become one: green and blue */
      const m = rough.metal ? read(rough.metal) : null; if (d === r.d) d = d.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (rough.only === 'metal') d[i + 1] = 255; if (!rough.metal) { if (rough.only !== 'metal') d[i + 2] = 255; } else if (m) { const my = Math.floor(y / h * m.h); d[i + 2] = m.d[((m.flip ? m.h - 1 - my : my) * m.w + Math.floor(x / w * m.w)) * 4 + 2]; } }
    }
    return {w, h, rgba: d};
  } catch (e) { return null; }
}

export function gatherScene({THREE, S, camera}, {floor = false, matte = false, floorColor = null, maxTexture = 2048, textureBytes = 160e6, maxSplit = 400000} = {}) {
  const rows = [], matIx = new Map(), textures = [], texIx = new Map(), meshes = [], copies = [], shared = new Map(), box = new THREE.Box3();
  let bytes = 0, groups = 0;
  /* copies of one mesh that the same rays may meet travel together */
  const lists = new Map(), listOf = (at, rays) => { const k = at + '/' + rays; let l = lists.get(k); if (!l) { lists.set(k, l = []); copies.push({mesh: at, list: l, rays}); } return l; };
  const texture = (tex, key, opt, colour) => {
    if (!tex) return -1;
    const id = tex.uuid + key; if (texIx.has(id)) return texIx.get(id);
    /* when the pictures of a big scene fill the budget, the rest come in smaller instead of failing */
    const left = textureBytes - bytes, max = Math.max(256, Math.min(maxTexture, Math.floor(Math.sqrt(Math.max(0, left) / 4 / 3))));
    const t = readTexture(tex, {max, ...opt}); let i = -1;
    if (t) { i = textures.length; bytes += t.rgba.length; textures.push({w: t.w, h: t.h, rgba: t.rgba, srgb: colour}); }
    texIx.set(id, i); return i;
  };
  const matId = (m, tinted) => {
    const key = m.uuid + (tinted ? '+' : ''); if (matIx.has(key)) return matIx.get(key);
    const c = m.color || new THREE.Color(1, 1, 1), basic = m.isMeshBasicMaterial;
    const em = basic ? c.clone() : m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1) : new THREE.Color(0, 0, 0);
    const trans = Math.max(m.transmission || 0, m.transparent && m.opacity < 0.6 ? 1 - m.opacity : 0);
    const map = texture(m.map, '|c', {}, true), nrm = texture(m.normalMap, '|n' + ((m.normalScale?.y ?? 1) > 0), {green: (m.normalScale?.y ?? 1) > 0}, false);
    const rm = m.roughnessMap, mm = m.metalnessMap;
    const orm = rm && rm === mm ? texture(rm, '|r', {}, false) : rm ? texture(rm, '|r' + (mm?.uuid || ''), {rough: {metal: mm}}, false) : mm ? texture(mm, '|m', {rough: {only: 'metal', metal: null}}, false) : -1;
    const glow = m.emissiveMap ? texture(m.emissiveMap, '|c', {}, true) : basic ? map : -1;
    const row = new Array(MAT).fill(0), i = rows.length / MAT;
    [c.r, c.g, c.b, m.metalness ?? 0, m.roughness ?? 0.6, em.r, em.g, em.b, Math.min(1, trans), m.clearcoat || 0, m.ior || 1.5].forEach((v, k) => { row[k] = v; });
    if (basic) { row[0] = row[1] = row[2] = 0; row[4] = 1; }
    row[15] = 1; row[18] = map; row[19] = nrm; row[20] = orm; row[21] = glow; row[22] = 1; row[23] = Math.abs(m.normalScale?.x ?? 1);
    if (map >= 0 && (m.alphaTest > 0 || m.transparent && !trans)) row[29] = m.alphaTest || 0.5;
    rows.push(...row); matIx.set(key, i); return i;
  };
  const v = new THREE.Vector3(), n = new THREE.Vector3(), w4 = new THREE.Matrix4(), inst = new THREE.Matrix4(), uv2 = new THREE.Vector2();
  const visible = (o, top) => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === top) return true; } return true; };
  /* a hidden object can still lend its shadow: only its parts have to be showing */
  const lends = (m, top) => { for (let p = m; p && p !== top; p = p.parent) if (!p.visible) return false; return true; };
  const cp = [camera.position.x, camera.position.y, camera.position.z];

  for (const o of S.objs) {
    if (!o.holder || !o.holder.visible) continue;
    for (const {o: from, rays, pre} of plan(THREE, S, o, o.odd ? ++groups : 0)) read(from, rays, pre);
  }
  function read(o, rays, pre) {
    o.holder.updateMatrixWorld(true);
    const bake = bakeFn(o.mat), sbAll = surfBakeFn(o.surf);
    const ob = bake || sbAll ? new THREE.Box3().setFromObject(o.holder) : null, oc = ob ? ob.getCenter(new THREE.Vector3()) : null, oh = ob ? Math.max(1e-6, ob.getSize(new THREE.Vector3()).length() / 1.73 / 2) : 1;
    const variants = new Map();
    const variant = (mi, r) => {
      const metal = r.metal != null ? Math.round(r.metal * 8) / 8 : null, rough = r.rough != null ? Math.round(r.rough * 12) / 12 : null, glow = r.glow ? Math.min(3, Math.round(r.glow[0] + r.glow[1] + r.glow[2])) : 0, alpha = r.alpha != null && r.alpha > 0 && r.alpha < 0.6 ? 1 : 0;
      if (metal == null && rough == null && !glow && !alpha) return mi;
      const key = mi + '|' + metal + '|' + rough + '|' + glow + '|' + alpha;
      if (variants.has(key)) return variants.get(key);
      const row = rows.slice(mi * MAT, mi * MAT + MAT), id = rows.length / MAT;
      if (metal != null) row[3] = metal; if (rough != null) row[4] = Math.max(0.03, rough);
      if (glow) { row[5] = r.glow[0] * 3; row[6] = r.glow[1] * 3; row[7] = r.glow[2] * 3; }
      if (alpha) { row[8] = 1; row[4] = 0.04; }
      rows.push(...row); variants.set(key, id); return id;
    };
    o.holder.traverse(mesh => {
      if (!mesh.isMesh || !mesh.geometry || mesh.userData.noRender || !(pre ? lends(mesh, o.holder) : visible(mesh, o.holder))) return;
      const g = mesh.geometry, p = g.attributes.position; if (!p) return;
      const nrmA = g.attributes.normal, uv = g.attributes.uv, idx = g.index, count = idx ? idx.count : p.count, mw = mesh.matrixWorld;
      const mlist = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      /* a look chosen for some parts only (Surface shader, Applies to) is kept to those parts here too */
      const sb = sbAll && (!o.surf.parts || !o.surf.parts.length || !mesh.userData.modelPart || o.surf.parts.includes(mesh.userData.modelPart)) ? sbAll : null;
      const painted = !!(bake || sb), posed = (mesh.isSkinnedMesh || g.morphAttributes?.position?.length) && mesh.getVertexPosition;
      const from = Math.max(0, g.drawRange?.start || 0), to = Math.min(count, from + (g.drawRange?.count ?? Infinity));
      const groups = g.groups && g.groups.length && mlist.length > 1 ? g.groups : [{start: from, count: to - from, materialIndex: 0}];
      const places = mesh.isInstancedMesh && !painted ? mesh.count : 1, key = painted || posed ? null : [g.uuid, from, to, ...mlist.map(m => m?.uuid)].join();
      let at = key ? shared.get(key) : undefined;
      if (at === undefined) {
        const P = floats(), N = floats(), U = floats(), C = floats(), M = []; let hasCol = painted;
        for (const grp of groups) {
          const m = mlist[grp.materialIndex] || mlist[0]; if (!m || m.visible === false) continue;
          const col = m.vertexColors ? g.attributes.color : null, mi = matId(m, painted); if (col) hasCol = true;
          const map = m.map || m.normalMap || m.roughnessMap || m.emissiveMap; if (map?.matrixAutoUpdate) map.updateMatrix();
          const corner = id => {
            if (posed) mesh.getVertexPosition(id, v); else v.fromBufferAttribute(p, id);
            if (nrmA) { if (mesh.isSkinnedMesh && mesh.applyBoneTransform) { /* a direction: move two points and take the difference */ n.fromBufferAttribute(nrmA, id); const a = v.clone(), b = new THREE.Vector3().fromBufferAttribute(p, id); mesh.applyBoneTransform(id, b); const c = new THREE.Vector3().fromBufferAttribute(p, id).addScaledVector(n, 1e-2); mesh.applyBoneTransform(id, c); n.copy(c.sub(b)).normalize(); v.copy(a); } else n.fromBufferAttribute(nrmA, id); } else n.set(0, 0, 0);
            if (painted) { v.applyMatrix4(mw); n.transformDirection(mw); }
            if (uv) { uv2.fromBufferAttribute(uv, id); if (map) uv2.applyMatrix3(map.matrix); } else uv2.set(0, 0);
            return [v.x, v.y, v.z, n.x, n.y, n.z, uv2.x, uv2.y, col ? col.getX(id) : 1, col ? col.getY(id) : 1, col ? col.getZ(id) : 1];
          };
          const put = (T, id, tint) => { for (const c of T) { P.push(c[0], c[1], c[2]); N.push(c[3], c[4], c[5]); U.push(c[6], c[7]); } T.forEach((c, k) => { const t = tint ? tint[k] : c.slice(8); C.push(t[0], t[1], t[2]); }); M.push(id); };
          const base = rows.slice(mi * MAT, mi * MAT + 3), light = N3 => 0.4 + 0.6 * Math.max(0, N3[0] * 0.42 + N3[1] * 0.78 + N3[2] * 0.46), unit = c => { const l = Math.hypot(c[3], c[4], c[5]) || 1; return [c[3] / l, c[4] / l, c[5] / l]; };
          const local = c => [(c[0] - oc.x) / oh, (c[1] - oc.y) / oh, (c[2] - oc.z) / oh], view = c => { const q = cp.map((x, k) => x - c[k]), l = Math.hypot(...q) || 1; return q.map(x => x / l); };
          const facing = c => { const N3 = unit(c), V = view(c); return Math.pow(1 - Math.min(1, Math.abs(N3[0] * V[0] + N3[1] * V[1] + N3[2] * V[2])), 2); };
          /* procedural looks are read at every corner. A surface shader gets the lit colour and its answer is divided by the same light, so the renderer lights it once */
          const paint = T => {
            const mid = T[0].map((x, k) => (x + T[1][k] + T[2][k]) / 3); let rv = bake ? bake(...local(mid), facing(mid)) : {}, id = mi;
            const tint = c => { let t = [1, 1, 1]; if (bake) { const r = bake(...local(c), facing(c)); if (r.col) t = r.col.map((x, k) => Math.min(40, x / Math.max(0.02, base[k]))); } return t.map((x, k) => x * c[8 + k]); };
            const surf = (c, t) => { const N3 = unit(c), s = light(N3); return sb(t.map((x, k) => x * base[k] * s), N3, view(c), local(c)); };
            if (sb) { const r = surf(mid, tint(mid)); if (r.drop) return; if (r.glow) rv = {...rv, glow: r.glow}; }
            if (bake || rv.glow) id = variant(mi, rv);
            put(T, id, T.map(c => { const t = tint(c); if (!sb) return t; const r = surf(c, t), s = light(unit(c)); return r.col ? r.col.map((x, k) => Math.min(40, x / s / Math.max(0.02, base[k]))) : t; }));
          };
          const split = (T, depth) => { const e = [0, 1, 2].map(k => Math.hypot(...[0, 1, 2].map(j => T[k][j] - T[(k + 1) % 3][j]))), long = Math.max(...e); if (depth > 9 || M.length > maxSplit || long < oh * 0.03) return paint(T); const k = e.indexOf(long), A = T[k], B = T[(k + 1) % 3], E = T[(k + 2) % 3], X = A.map((x, i) => (x + B[i]) / 2), l = Math.hypot(X[3], X[4], X[5]) || 1; X[3] /= l; X[4] /= l; X[5] /= l; split([A, X, E], depth + 1); split([X, B, E], depth + 1); };
          const end = Math.min(to, grp.start + grp.count);
          for (let f = Math.max(from, grp.start); f + 2 < end; f += 3) { const T = [f, f + 1, f + 2].map(k => corner(idx ? idx.getX(k) : k)); painted ? split(T, 0) : put(T, mi); }
        }
        at = -1; if (M.length) { at = meshes.length; meshes.push({pos: P.done(), nrm: N.done(), uv: uv ? U.done() : new Float32Array(0), col: hasCol ? C.done() : new Float32Array(0), mat: new Uint32Array(M)}); }
        if (key) shared.set(key, at);
      }
      if (at < 0) return;
      const pos = meshes[at].pos, exact = pos.length * places < 6e6; if (!exact && !g.boundingBox) g.computeBoundingBox();
      for (let k = 0; k < places; k++) {
        if (painted) w4.identity(); else { w4.copy(mw); if (mesh.isInstancedMesh) { mesh.getMatrixAt(k, inst); w4.multiply(inst); } }
        if (pre) w4.premultiply(pre);
        listOf(at, rays).push(...el12(w4)); if (pre) continue;
        if (exact) for (let i = 0; i < pos.length; i += 3) box.expandByPoint(v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(w4)); else box.union(g.boundingBox.clone().applyMatrix4(w4));
      }
    });
  }
  if (!meshes.length) return null;
  /* a floor so things stand on something and cast soft shadows */
  if (floor) {
    const y = Math.abs(box.min.y) < 0.08 ? 0 : box.min.y, r = Math.max(30, box.getSize(new THREE.Vector3()).length() * 8), row = new Array(MAT).fill(0), id = rows.length / MAT;
    [...(floorColor || [0.3, 0.3, 0.3]), 0, floorColor ? 1 : matte ? 0.85 : 0.5, 0, 0, 0, 0, matte || floorColor ? 0 : 0.35, floorColor ? 1.15 : 1.5].forEach((x, k) => { row[k] = x; }); row[15] = row[22] = 1; row[18] = row[19] = row[20] = row[21] = -1; rows.push(...row);
    meshes.push({pos: new Float32Array([-r, y, -r, r, y, r, r, y, -r, -r, y, -r, -r, y, r, r, y, r]), nrm: new Float32Array(18).map((_, k) => (k % 3 === 1 ? 1 : 0)), uv: new Float32Array(0), col: new Float32Array(0), mat: new Uint32Array([id, id])}); copies.push({mesh: meshes.length - 1, list: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], rays: 15});
  }
  return {mats: new Float32Array(rows), textures, meshes, copies: copies.map(c => ({mesh: c.mesh, m: new Float32Array(c.list), look: new Float32Array(0), ...(c.rays !== 15 ? {rays: c.rays} : {})})), box, triangles: copies.reduce((a, c) => a + meshes[c.mesh].mat.length * c.list.length / 12, 0)};
}

