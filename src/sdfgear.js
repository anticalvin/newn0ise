/* SDF gear for the character builder: armour and gear modelled as signed-distance recipes (src/sdf) that are fitted to the character's own skeleton,
   baked to a mesh, and then skinned onto the EXISTING rig by copying skin weights from the nearest body vertices. The skinned human is not replaced:
   the gear is one more SkinnedMesh bound to the same skeleton, so it poses, animates and exports with the character.
   Fitting: every piece is placed from the rest-pose bone positions (so it follows height, build and proportions) and scaled by stature.
   Honest limits: weights come from the nearest body vertices (blended from the three closest), so gear moves with the body but does not simulate; it
   does not collide with cloth; and when the body is reshaped the recipe is rebuilt and re-baked (about 0.1 to 0.6 s), not morphed. */
import { normalize, bakeRecipe, LIMITS } from './sdf/index.js';

export const GEAR_KEY = 'n0.gear';
export const PRESETS = ['none', 'guardian', 'shoulders', 'helmet'];
export const LABELS = { none: 'None', guardian: 'Guardian Mark I', shoulders: 'Shoulders and chest', helmet: 'Helmet' };
const D = 180 / Math.PI;

/* bone rest positions (metres, in the body's own space) from the skeleton's inverse bind matrices */
export function anchorsOf(THREE, skeleton) {
  const at = new Map(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  skeleton.bones.forEach((b, i) => { m.copy(skeleton.boneInverses[i]).invert(); v.setFromMatrixPosition(m); at.set(b.name, v.toArray()); });
  return at;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], len = a => Math.hypot(a[0], a[1], a[2]);
const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/* Euler XYZ degrees that turn the +y axis onto the direction a -> b (what a capsule or cylinder needs to lie along a limb) */
export function aimY(THREE, a, b) {
  const d = new THREE.Vector3(...sub(b, a)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return [e.x * D, e.y * D, e.z * D].map(x => +x.toFixed(3));
}

/* Measure the body so plates sit outside it: radius of a limb slab, front/back/half-width of the torso, half-width of the head. Percentiles, so stray verts do not matter. */
export function fitBody(pos, A) {
  const n = pos.length / 3, pct = (a, q) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * q))]; };
  const limb = (a, b, t0, t1, cap) => { const d = sub(b, a), L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, r = [];
    for (let i = 0; i < n; i++) { const x = pos[i * 3] - a[0], y = pos[i * 3 + 1] - a[1], z = pos[i * 3 + 2] - a[2], t = (x * d[0] + y * d[1] + z * d[2]) / L2; if (t < t0 || t > t1) continue;
      const px = x - d[0] * t, py = y - d[1] * t, pz = z - d[2] * t, rr = Math.hypot(px, py, pz); if (rr < cap) r.push(rr); } return pct(r, 0.9); };
  const torso = (y0, y1) => { const zs = [], xs = [], zb = []; for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (y < y0 || y > y1 || Math.abs(x) > 0.24) continue; xs.push(Math.abs(x)); zs.push(z); zb.push(z); }
    return { zf: pct(zs, 0.98), zb: pct(zb, 0.02), hw: pct(xs, 0.95) }; };
  const ch = mid(A.get('spine03'), A.get('spine01'), 0.4), ey = A.get('eye.L'), head = [];
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]; if (Math.abs(y - ey[1]) < 0.06 && Math.abs(pos[i * 3 + 2] - ey[2]) < 0.14) head.push(Math.abs(pos[i * 3])); }
  return { chest: torso(ch[1] - 0.12, ch[1] + 0.12), head: { hw: pct(head, 0.95) },
    fore: limb(A.get('lowerarm01.L'), A.get('wrist.L'), 0.1, 0.9, 0.12), shin: limb(A.get('lowerleg01.L'), A.get('foot.L'), 0.1, 0.9, 0.12) };
}

/* Build a recipe for a preset from the anchors. `opts`: blend (smooth join, metres), thick (plate thickness, metres), scale override. The model is built on the
   character's left/right (x) symmetry: parts are modelled on the left and mirrored. Returns a recipe or null for 'none'. */
export function gearRecipe(THREE, preset, A, opts = {}) {
  if (!preset || preset === 'none') return null;
  const P = n => A.get(n); for (const n of ['head', 'neck01', 'spine03', 'spine01', 'upperarm01.L', 'lowerarm01.L', 'wrist.L', 'upperleg01.L', 'lowerleg01.L', 'foot.L', 'clavicle.L', 'eye.L']) if (!P(n)) return null;
  const k = Math.max(0.6, Math.min(1.5, opts.scale || 1)), blend = opts.blend == null ? 0.018 : opts.blend, th = opts.thick == null ? 0.012 : opts.thick;
  const sh = P('upperarm01.L'), el = P('lowerarm01.L'), wr = P('wrist.L'), kn = P('lowerleg01.L'), fo = P('foot.L'), hp = P('upperleg01.L'), hd = P('head'), ey = P('eye.L'), ch = mid(P('spine03'), P('spine01'), 0.4), nk = P('neck01');
  const F = opts.fit || null, L = (n, node) => ({ name: n, ...node }), ARM = 0, TRIM = 1, DARK = 2;
  const parts = [];
  const helmet = () => {
    const hw = F && F.head.hw > 0.04 ? F.head.hw : 0.08 * k, r = hw + 0.02, c = [0, ey[1] + 0.012 * k, ey[2] - 0.012 * k];
    return { t: 'subtract', k: 0.006, name: 'Helmet', mat: ARM, children: [
      { t: 'union', k: 0.014, children: [{ t: 'sphere', r, pos: c, scale: [0.93, 1.06, 1.08] }, { t: 'roundbox', size: [(hw + 0.012) * 2, 0.09 * k, 0.15 * k], r: 0.03, pos: [0, c[1] - 0.07 * k, c[2] + 0.005], mat: ARM }] },
      { t: 'box', size: [(hw + 0.03) * 2, 0.034 * k, 0.12 * k], pos: [0, ey[1] + 0.004, ey[2] + 0.095 * k], rot: [-6, 0, 0] },
      { t: 'sphere', r: 0.085 * k, pos: [0, c[1] - 0.045 * k, c[2] - 0.01 * k], scale: [0.9, 0.7, 1] }] };
  };
  const pauldron = () => ({ ...L('Pauldron', { t: 'union', k: blend * 2, mat: ARM, mirror: 'x', children: [
    { t: 'sphere', r: 0.082 * k, pos: add(sh, [0.012, 0.028 * k, 0]), scale: [1.12, 0.74, 1] },
    { t: 'cylinder', r: 0.07 * k, h: 0.012, pos: add(sh, [0.0, 0.052 * k, 0]), mat: TRIM }] }) });
  const chest = () => { const C = F && F.chest.hw > 0.08 ? F.chest : { zf: ch[2] + 0.1 * k, zb: ch[2] - 0.1 * k, hw: 0.16 * k }, zc = (C.zf + C.zb) / 2 + 0.012, dz = C.zf - C.zb + 0.05;
    return L('Chest plate', { t: 'union', k: blend * 2, mat: ARM, children: [
      { t: 'roundbox', size: [C.hw * 2 + 0.04, 0.27 * k, dz], r: 0.06 * k, pos: [0, ch[1] + 0.01, zc] },
      { t: 'cylinder', r: 0.1 * k, h: 0.012, pos: [0, ch[1] + 0.09 * k, C.zf + 0.04], rot: [90, 0, 0], mat: TRIM },
      { t: 'roundbox', size: [0.17 * k, 0.1 * k, 0.012], r: 0.01, pos: [0, ch[1] - 0.06 * k, C.zf + 0.05], mat: DARK }] }); };
  const gorget = () => L('Gorget', { t: 'cylinder', r: 0.062 * k, h: 0.06 * k, pos: [nk[0], nk[1] + 0.012, nk[2]], mat: TRIM });
  const rB = (F && F.fore > 0.02 ? F.fore : 0.04 * k) + 0.014, rG = (F && F.shin > 0.02 ? F.shin : 0.055 * k) + 0.014;
  /* solid sleeves: the body is inside them, and a shell thinner than a mesh cell would tear into holes */
  const bracer = () => L('Bracer', { t: 'cylinder', r: rB, h: len(sub(wr, el)) * 0.62, pos: mid(el, wr, 0.55), rot: aimY(THREE, el, wr), mirror: 'x', mat: ARM });
  const greave = () => L('Greave', { t: 'cylinder', r: rG, h: len(sub(fo, kn)) * 0.7, pos: mid(kn, fo, 0.45), rot: aimY(THREE, kn, fo), mirror: 'x', mat: ARM });
  const kneecap = () => L('Knee guard', { t: 'sphere', r: 0.05 * k, pos: add(kn, [0, 0.01, 0.045 * k]), scale: [1, 0.9, 0.7], mirror: 'x', mat: TRIM });
  const belt = () => L('Belt', { t: 'cylinder', r: 0.145 * k, h: 0.045 * k, pos: [0, hp[1] + 0.07 * k, hp[2]], scale: [1, 1, 0.72], mat: DARK });
  if (preset === 'helmet') parts.push(helmet());
  else if (preset === 'shoulders') parts.push(pauldron(), chest(), gorget());
  else parts.push(helmet(), gorget(), pauldron(), chest(), belt(), bracer(), greave(), kneecap());
  // the pauldron mirrors about x = 0 from its left-side position; the model must be left-positive in x, which holds for the rig (left bones have x > 0)
  const rec = { sdf: 1, res: 96, crease: 55, materials: [{ name: 'armour', color: '#b9b4ac' }, { name: 'trim', color: '#3a3a3e' }, { name: 'dark', color: '#1c1c1f' }],
    tree: { t: 'union', k: 0, children: parts } };
  return rec;
}

/* copy skin weights from the nearest body vertices (the three closest, weighted by 1/distance) */
export function transferSkin(bodyPos, bodyIdx, bodyW, pos, cell = 0.05) {
  const grid = new Map(), key = (x, y, z) => (x + 512) + 1024 * ((y + 512) + 1024 * (z + 512));
  const n = bodyPos.length / 3; for (let i = 0; i < n; i++) { const k = key(Math.floor(bodyPos[i * 3] / cell), Math.floor(bodyPos[i * 3 + 1] / cell), Math.floor(bodyPos[i * 3 + 2] / cell)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
  const m = pos.length / 3, idx = new Uint16Array(m * 4), w = new Float32Array(m * 4);
  for (let v = 0; v < m; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let best = [];
    for (let r = 1; r <= 6 && best.length < 3; r++) {
      best = [];
      for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const l = grid.get(key(cx + dx, cy + dy, cz + dz)); if (!l) continue; for (const i of l) { const d = Math.hypot(bodyPos[i * 3] - x, bodyPos[i * 3 + 1] - y, bodyPos[i * 3 + 2] - z); best.push([d, i]); } }
    }
    best.sort((a, b) => a[0] - b[0]); best = best.slice(0, 3);
    const acc = new Map();
    for (const [d, i] of best) { const f = 1 / (d + 1e-3); for (let c = 0; c < 4; c++) { const wt = bodyW[i * 4 + c]; if (wt > 0) acc.set(bodyIdx[i * 4 + c], (acc.get(bodyIdx[i * 4 + c]) || 0) + wt * f); } }
    const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, q) => s + q[1], 0) || 1;
    top.forEach(([bone, wt], c) => { idx[v * 4 + c] = bone; w[v * 4 + c] = wt / sum; });
    if (!top.length) { idx[v * 4] = 0; w[v * 4] = 1; }
  }
  return { skinIndex: idx, skinWeight: w };
}

/* the gear manager for one character (H = the human from src/human.js) */
export function createGear({ THREE, H, toast, bump, save }) {
  const G = { preset: 'none', blend: 0.018, thick: 0.012, mesh: null, info: { state: 'off', vertices: 0, ms: 0 } };
  try { const s = JSON.parse(localStorage.getItem(GEAR_KEY) || 'null'); if (s && PRESETS.includes(s.preset)) { G.preset = s.preset; G.blend = +s.blend || G.blend; G.thick = +s.thick || G.thick; } } catch (e) { /* keep defaults */ }
  const state = () => ({ preset: G.preset, blend: G.blend, thick: G.thick });
  const persist = () => { try { localStorage.setItem(GEAR_KEY, JSON.stringify(state())); } catch (e) { /* private mode */ } save && save(); };
  const clear = () => { if (G.mesh) { H.root.remove(G.mesh); G.mesh.geometry.dispose(); (Array.isArray(G.mesh.material) ? G.mesh.material : [G.mesh.material]).forEach(m => m.dispose()); G.mesh = null; } };
  G.refresh = () => {
    clear(); if (G.preset === 'none') { G.info = { state: 'off', vertices: 0, ms: 0 }; bump && bump(); return G.info; }
    const t0 = performance.now(), body = H.body, sk = body.skeleton, A = anchorsOf(THREE, sk);
    const stature = (H.measure && H.measure.stature) || 1.75, rec = gearRecipe(THREE, G.preset, A, { scale: stature / 1.75, blend: G.blend, thick: G.thick, fit: fitBody(body.geometry.attributes.position.array, A) });
    if (!rec) { G.info = { state: 'unfitted', vertices: 0, ms: 0 }; return G.info; }
    let m; try { m = bakeRecipe(normalize(rec), { maxVertices: 120000 }); } catch (e) { G.info = { state: 'error', message: e.message, vertices: 0, ms: 0 }; toast && toast('Couldn’t build the gear: ' + e.message, 4000); return G.info; }
    if (!m.positions.length) { G.info = { state: 'empty', vertices: 0, ms: 0 }; return G.info; }
    const bg = body.geometry.attributes, sw = transferSkin(bg.position.array, bg.skinIndex.array, bg.skinWeight.array, m.positions);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3)); g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(sw.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw.skinWeight, 4)); g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    const used = [...new Set(m.groups.map(q => q.mat))], slot = new Map(used.map((v, i) => [v, i]));
    const mats = used.map(v => { const c = rec.materials[v] || rec.materials[0]; return new THREE.MeshStandardMaterial({ color: c.color, roughness: v === 0 ? 0.38 : 0.55, metalness: v === 0 ? 0.55 : 0.4 }); });
    m.groups.forEach(q => g.addGroup(q.start, q.count, slot.get(q.mat)));
    const mesh = new THREE.SkinnedMesh(g, mats.length === 1 ? mats[0] : mats); mesh.name = 'Gear'; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.bind(sk, new THREE.Matrix4()); H.root.add(mesh); G.mesh = mesh;
    G.info = { state: 'on', vertices: m.stats.vertices, ms: Math.round(performance.now() - t0), hash: m.stats.hash }; bump && bump(); return G.info;
  };
  G.set = (patch) => { if (patch.preset && PRESETS.includes(patch.preset)) G.preset = patch.preset; if (patch.blend != null) G.blend = Math.max(0, Math.min(0.06, +patch.blend)); if (patch.thick != null) G.thick = Math.max(0.004, Math.min(0.03, +patch.thick)); persist(); return G.refresh(); };
  G.state = state;
  G.onBody = () => { if (G.preset !== 'none') G.refresh(); };
  G.exportState = () => (G.preset === 'none' ? null : state());
  G.importState = s => { if (s && PRESETS.includes(s.preset)) { G.preset = s.preset; G.blend = +s.blend || G.blend; G.thick = +s.thick || G.thick; } else G.preset = 'none'; persist(); return G.refresh(); };
  return G;
}
