// Real weapon models (CC0, see docs/CORE_THIRD_PARTY.md): one small glTF per weapon in assets/core/weapons/, normalised here into ONE convention every view shares.
//   Normalised: metres, barrel toward -Z, up +Y, origin at the right-hand grip, centred on X. `makeGun(id)` returns
//   { group, parts:{muzzle, eject, mag?, slide?, pump?, cylinder?}, rhand, lhand, lmag, hip, ads, sight, len, style, id }, the interface the Horde models already used,
//   so the third-person guns, the first-person viewmodel and Horde all hold the same model.
//   The authoring is in fractions of the model (u: 0 = rear .. 1 = muzzle, v: 0 = bottom .. 1 = top) so it survives rescaling.
//   Moving parts (magazine, slide, pump forend, cylinder) are cut out of the single merged mesh by region; the cut is by triangle centre, so a region must sit on a clean seam.
import * as THREE from 'three';

const DIR = 'assets/core/weapons/';
// axis: the model's long axis in glTF space ('x' muzzle at +X, 'y' blade tip at +Y); len: length in metres; hand: right-hand grip [u,v]; fore: support hand [u,v] (+ x offset m);
// muz, sight: [u,v]; cut: regions to split into moving parts; style: reload family; melee: no ammo
export const SPECS = {
  pistol:   { file: 'pistol',   axis: 'x', len: 0.22, hand: [0.17, 0.40], fore: [0.24, 0.26, -0.030], muz: [1, 0.83], sight: [0.1, 1.0], style: 'pistol', cut: { slide: [0, 1, 0.6, 1] }, proxyMag: { at: [0.16, 0.30], size: [0.024, 0.085, 0.034] } },
  revolver: { file: 'revolver', axis: 'x', len: 0.27, hand: [0.14, 0.45], fore: [0.22, 0.26, -0.030], muz: [1, 0.9], sight: [0.2, 1.0], style: 'revolver', cut: { cylinder: [0.27, 0.5, 0.48, 0.92] } },
  smg:      { file: 'smg',      axis: 'x', len: 0.46, hand: [0.39, 0.45], fore: [0.60, 0.60, 0], muz: [1, 0.79], sight: [0.58, 1.0], style: 'mag', cut: { mag: [0.59, 0.70, 0, 0.52] } },
  rifle:    { file: 'rifle',    axis: 'x', len: 0.85, hand: [0.315, 0.47], fore: [0.68, 0.70, 0], muz: [1, 0.78], sight: [0.40, 1.0], style: 'mag', cut: { mag: [0.39, 0.53, 0, 0.56] } },
  repeater: { file: 'repeater', axis: 'x', len: 0.88, hand: [0.31, 0.45], fore: [0.70, 0.62, 0], muz: [1, 0.88], sight: [0.49, 1.0], style: 'mag', cut: { mag: [0.45, 0.60, 0, 0.5] } },
  shotgun:  { file: 'shotgun',  axis: 'x', len: 1.0, hand: [0.33, 0.45], fore: [0.56, 0.4, 0], muz: [1, 0.8], sight: [0.30, 1.0], style: 'pump', cut: { pump: [0.46, 0.66, 0, 0.5] } },
  machete:  { file: 'machete',  axis: 'y', len: 0.5, hand: [0.12, 0.5], fore: null, muz: [1, 0.5], sight: [0.5, 1], style: 'melee', cut: {} },
};
export const GUN_IDS = Object.keys(SPECS);
// built-in weapon id -> model (the Horde and third-person names map here)
export const MODEL_OF = { pistol: 'pistol', revolver: 'revolver', smg: 'smg', rifle: 'rifle', repeater: 'repeater', shotgun: 'shotgun', machete: 'machete', melee: 'machete' };

const cache = new Map(), pending = new Map();
export const gunReady = id => cache.has(MODEL_OF[id] || id);
export function loadGun(id) {
  id = MODEL_OF[id] || id; const spec = SPECS[id]; if (!spec) return Promise.resolve(null);
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  if (!pending.has(id)) pending.set(id, import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync(DIR + spec.file + '.glb')).then(g => { const t = bake(id, spec, g.scene); cache.set(id, t); return t; }).catch(e => { console.warn('gun model failed', id, e); pending.delete(id); return null; }));
  return pending.get(id);
}
export const preloadGuns = (ids = GUN_IDS) => Promise.all(ids.map(loadGun));

// bake: world transforms into the geometry, rotate so the barrel is -Z, scale to the real length, move the grip to the origin
function bake(id, spec, scene) {
  scene.updateMatrixWorld(true);
  const rot = new THREE.Matrix4(); if (spec.axis === 'x') rot.makeRotationY(Math.PI / 2); else rot.makeRotationX(-Math.PI / 2);
  const raw = new THREE.Box3().setFromObject(scene), rawSize = raw.getSize(new THREE.Vector3()), long = spec.axis === 'x' ? rawSize.x : rawSize.y, k = spec.len / long;
  const M = new THREE.Matrix4().makeScale(k, k, k).multiply(rot);
  // materials: the source uses full metal, which is black without an environment map; keep the colour, make it a satin painted metal
  const tame = m => { const c = m.clone(); if ('metalness' in c) c.metalness = Math.min(c.metalness, 0.35); if ('roughness' in c) c.roughness = Math.max(c.roughness, 0.5); c.side = THREE.FrontSide; return c; };
  const meshes = []; scene.traverse(o => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.applyMatrix4(M); meshes.push({ g, mat: Array.isArray(o.material) ? o.material.map(tame) : tame(o.material) }); } });
  const box = new THREE.Box3(); for (const m of meshes) { m.g.computeBoundingBox(); box.union(m.g.boundingBox); }
  const cx = (box.min.x + box.max.x) / 2, at = (u, v, x = 0) => new THREE.Vector3(cx + x, box.min.y + v * (box.max.y - box.min.y), box.max.z - u * (box.max.z - box.min.z));
  const grip = at(...spec.hand), T = new THREE.Matrix4().makeTranslation(-grip.x, -grip.y, -grip.z);
  for (const m of meshes) { m.g.applyMatrix4(T); m.g.computeBoundingBox(); m.g.computeBoundingSphere(); }
  const frac = (p, c) => { const q = at(...p.slice(0, 2), p[2] || 0).sub(grip); return q.toArray().map(v => +v.toFixed(4)); };
  const regions = {}; for (const [name, [u0, u1, v0, v1]] of Object.entries(spec.cut)) { const a = at(u0, v0).sub(grip), b = at(u1, v1).sub(grip); regions[name] = new THREE.Box3(new THREE.Vector3(-1, Math.min(a.y, b.y), Math.min(a.z, b.z)), new THREE.Vector3(1, Math.max(a.y, b.y), Math.max(a.z, b.z))); }
  return { id, spec, meshes, regions, anchors: { hand: [0, 0, 0], fore: spec.fore ? frac(spec.fore) : null, muz: frac(spec.muz), sight: frac(spec.sight), box: [box.min.clone().sub(grip), box.max.clone().sub(grip)] } };
}

// split a geometry's triangles by region (first match wins; the rest are 'rest'): returns {name: [[i0,i1,i2,materialIndex], ...]}
function carve(g, regions) {
  const pos = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : pos.count, groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
  const out = { rest: [] }, c = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (const grp of groups) for (let i = grp.start; i < grp.start + grp.count; i += 3) {
    const i0 = idx ? idx[i] : i, i1 = idx ? idx[i + 1] : i + 1, i2 = idx ? idx[i + 2] : i + 2; a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); d.fromBufferAttribute(pos, i2); c.copy(a).add(b).add(d).multiplyScalar(1 / 3);
    let name = 'rest'; for (const [k, r] of Object.entries(regions)) if (r.containsPoint(c)) { name = k; break; }
    (out[name] || (out[name] = [])).push([i0, i1, i2, grp.materialIndex || 0]);
  }
  return out;
}
// triangles -> a Mesh: non-indexed copy of the attributes, one group per source material
function meshOf(g, tris, mats) {
  tris = tris.slice().sort((x, y) => x[3] - y[3]); const ge = new THREE.BufferGeometry(), used = [];
  for (const name of Object.keys(g.attributes)) { const src = g.attributes[name], arr = new src.array.constructor(tris.length * 3 * src.itemSize); tris.forEach((t, k) => { for (let j = 0; j < 3; j++) for (let q = 0; q < src.itemSize; q++) arr[(k * 3 + j) * src.itemSize + q] = src.array[t[j] * src.itemSize + q]; }); ge.setAttribute(name, new THREE.BufferAttribute(arr, src.itemSize, src.normalized)); }
  let start = 0; while (start < tris.length) { let end = start; while (end < tris.length && tris[end][3] === tris[start][3]) end++; ge.addGroup(start * 3, (end - start) * 3, used.length); used.push(Array.isArray(mats) ? mats[tris[start][3]] : mats); start = end; }
  const me = new THREE.Mesh(ge, used.length === 1 ? used[0] : used); me.frustumCulled = false; me.castShadow = false; return me;
}

const flat = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.6, metalness: 0.4 });
export function makeGun(id) {
  const key = MODEL_OF[id] || id, T = cache.get(key); if (!T) return null; const spec = T.spec;
  const group = new THREE.Group(); group.name = 'gun.' + key; const parts = {}, inner = new THREE.Group(); group.add(inner);
  for (const { g, mat } of T.meshes) {
    const tris = carve(g, T.regions);
    for (const [name, list] of Object.entries(tris)) { if (!list.length) continue; const m = meshOf(g, list, mat); if (name === 'rest') inner.add(m); else (parts[name] || (parts[name] = new THREE.Group())).add(m); }
  }
  for (const h of Object.values(parts)) inner.add(h);
  // pivots: the cylinder swings about its own axis position, the pump and slide translate along Z, the magazine along Y (set by the animation)
  if (parts.cylinder) { const c = new THREE.Box3().setFromObject(parts.cylinder).getCenter(new THREE.Vector3()); const pivot = new THREE.Group(); pivot.position.copy(c); parts.cylinder.children.forEach(m => { m.position.sub(c); }); pivot.add(...parts.cylinder.children); parts.cylinder.add(pivot); parts.cylinder.userData.center = c.clone(); parts.cylinder.position.set(0, 0, 0); parts.cylinderPivot = pivot; }
  if (spec.proxyMag && !parts.mag) { const [w, h, d] = spec.proxyMag.size, g = new THREE.Group(), mm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat), bas = new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, h * 0.12, d * 1.1), new THREE.MeshStandardMaterial({ color: 0x777b80, roughness: 0.5, metalness: 0.7 })); mm.position.y = -h / 2; bas.position.y = -h; const body = new THREE.Group(); body.add(mm, bas); const p = T.anchors.box, at = new THREE.Vector3(0, p[0].y + (p[1].y - p[0].y) * spec.proxyMag.at[1], p[1].z - spec.proxyMag.at[0] * (p[1].z - p[0].z)); body.position.copy(at.setX(0)); g.add(body); g.userData.proxy = true;   // the group stays at the origin so the animation can move it as an offset
    g.visible = false; inner.add(g); parts.mag = g; parts.proxyMag = true; }
  const muz = T.anchors.muz, mo = new THREE.Object3D(); mo.position.set(muz[0], muz[1], muz[2]); group.add(mo); parts.muzzle = mo;
  const ej = new THREE.Object3D(); ej.position.set(0.02, Math.max(0.01, muz[1] - 0.03), (T.anchors.sight[2] || 0) * 0.5); group.add(ej); parts.eject = ej;
  const sight = T.anchors.sight, fore = T.anchors.fore || [0, 0, 0], magBox = parts.mag ? new THREE.Box3().setFromObject(parts.mag) : null, lmag = magBox && !parts.proxyMag ? magBox.getCenter(new THREE.Vector3()).setY(magBox.min.y).toArray() : [0, -0.14, 0.02];
  group.updateMatrixWorld(true);
  const out = { id: key, style: spec.style, melee: spec.style === 'melee', group, parts, rhand: [0, 0, 0.012], lhand: [fore[0] + (spec.fore ? spec.fore[2] : 0), fore[1] - 0.026, fore[2]], lmag, len: spec.len, butt: spec.hand[0] * spec.len, sight: [sight[0], sight[1] + 0.006, sight[2]], sightY: sight[1],
    hip: [0.14, -0.12, -0.42], ads: [0, -(sight[1] + 0.012), -0.28 - sight[2] * 0 ], shell: { color: key === 'shotgun' ? 0xb23a2a : 0xc9a24a, len: key === 'shotgun' ? 0.07 : key === 'revolver' ? 0.04 : 0.03, r: key === 'shotgun' ? 0.01 : 0.005 }, proxyMag: !!parts.proxyMag };
  // ADS: the sight line over the camera axis, a comfortable distance behind the near plane
  out.ads = [-sight[0], -(sight[1] + 0.012), -0.3 - sight[2]];
  return out;
}
