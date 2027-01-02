// Bring your own character: a skinned glb / gltf / vrm becomes a Core character with no hand rigging.
//   1. find the skeleton and map its bones to a humanoid (VRM's own humanoid table, then bone-name variants: Mixamo, Unreal, Unity, Blender, Daz, 3ds Max biped, MakeHuman, rigify;
//      then a structural guess from the bone tree). Left side is +x, the model faces +z; a model that faces -z (VRM 0.x, some exporters) is turned round automatically.
//   2. scale it to a real height (default 1.7 m) and stand its feet on y = 0.
//   3. remove poke-through: layers (eyes, body, clothes, hair) are told apart by name; body vertices that lie outside or right under a clothes or hair layer are sunk below it,
//      eyes are pushed behind the skin in depth, and skinned bounds culling is switched off (the bind-pose bounds make a moving figure vanish at the screen edge).
//   4. retarget: every frame the procedural locomotion/combat rig (character.js: walk, run, stance, punches, knock down, get up) is read and copied onto the imported bones. Limbs are aimed
//      (so T-pose and A-pose models both work), torso, head and feet take the full rotation, hips follow the body height.
//   No skeleton, or a skeleton that cannot be mapped: a plain fallback moves the whole mesh like a rigid doll (bob, lean, fall over) and says why.
// Honest limits: no twist bones, fingers or toes are driven (they stay as authored), no foot IK (feet can slide a little on turns), embedded animation clips are not played,
// the clip solver works on the vertices in the bind pose and does not know morph targets or cloth.
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { VIS } from './character.js';
import { twoBone, footAnkle } from './soma/gait.js';
import { fingerStep } from './soma/fingers.js';
import { measureWalkTorso, importedWalkArms } from './soma/walk-arms.js';

const V = THREE.Vector3, Q = THREE.Quaternion, M = THREE.Matrix4;
export const ROLES = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'upArm.L', 'lowArm.L', 'hand.L', 'upArm.R', 'lowArm.R', 'hand.R', 'upLeg.L', 'lowLeg.L', 'foot.L', 'upLeg.R', 'lowLeg.R', 'foot.R'];
const REQUIRED = ['hips', 'head', 'upArm.L', 'lowArm.L', 'upArm.R', 'lowArm.R', 'upLeg.L', 'lowLeg.L', 'foot.L', 'upLeg.R', 'lowLeg.R', 'foot.R'];
const FINGER = /thumb|index|middle|ring|pinky|pinkie|little|finger/;
const SKIP = /twist|roll|helper|corrective|pole|ik$|^ik|jiggle|hair|skirt|cloth|cape|tail|breast|^ears?$|eye|jaw|tongue|teeth|toe|ball$|nub|end$|weapon|^prop|socket|attach|^root$|world|^master|^cog$/;

const VRM_NAMES = { hips: 'hips', spine: 'spine', chest: 'chest', upperChest: 'upperChest', neck: 'neck', head: 'head', leftUpperArm: 'upArm.L', leftLowerArm: 'lowArm.L', leftHand: 'hand.L', rightUpperArm: 'upArm.R', rightLowerArm: 'lowArm.R', rightHand: 'hand.R', leftUpperLeg: 'upLeg.L', leftLowerLeg: 'lowLeg.L', leftFoot: 'foot.L', rightUpperLeg: 'upLeg.R', rightLowerLeg: 'lowLeg.R', rightFoot: 'foot.R' };

const tokens = n => String(n).replace(/^.*[:|]/, '').split(/[^A-Za-z0-9]+|(?<=[a-z0-9])(?=[A-Z])/).filter(Boolean).map(t => t.toLowerCase());
function classify(name) {
  let t = tokens(name); if (!t.length) return null;
  t = t.filter(x => !['mixamorig', 'bip01', 'bip001', 'bip', 'def', 'org', 'cc', 'base', 'j', 'rig', 'bone', 'armature', 'metarig', 'mch', 'tweak'].includes(x));
  let side = null; const rest = [];
  for (let x of t) { if (x === 'left' || x === 'l' || x === 'lft') side = side || 'L'; else if (x === 'right' || x === 'r' || x === 'rgt') side = side || 'R'; else rest.push(x); }
  let key = rest.join('').replace(/\d+$/, ''), idx = +((rest.join('').match(/(\d+)$/) || [, 0])[1]);
  // "lthigh" / "rshin" style (Daz) where the side letter is glued on
  if (!side) { const m = key.match(/^([lr])(thigh|shin|foot|hand|collar|shldr|forearm|abdomen|chest|neck|head|pelvis|uparm|lowarm|upleg|lowleg|calf|toe)/); if (m) { side = m[1].toUpperCase(); key = key.slice(1); } }
  if (FINGER.test(key) || SKIP.test(key)) return null;
  const R = { hips: 'hips', hip: 'hips', pelvis: 'hips', spine: 'spine', abdomen: 'spine', torso: 'spine', chest: 'chest', upperchest: 'upperChest', spine2: 'chest', neck: 'neck', head: 'head',
    upleg: 'upLeg', upperleg: 'upLeg', thigh: 'upLeg', femur: 'upLeg', calf: 'lowLeg', shin: 'lowLeg', lowerleg: 'lowLeg', lowleg: 'lowLeg', foot: 'foot', ankle: 'foot',
    arm: 'upArm', uparm: 'upArm', upperarm: 'upArm', shldr: 'upArm', forearm: 'lowArm', lowerarm: 'lowArm', lowarm: 'lowArm', hand: 'hand', wrist: 'hand', leg: 'leg', shoulder: 'shoulder', clavicle: 'shoulder', collar: 'shoulder' };
  const role = R[key]; if (!role) return null; return { role, side, idx };
}

// map: {role -> THREE.Bone}. Returns {map, missing, how}
// role -> bone NAME from a VRM humanoid table (kept in the asset record, because re-saving as a plain glb drops the extension)
export async function vrmNames(gltf) {
  const J = gltf && gltf.parser && gltf.parser.json, hb = J && ((J.extensions && J.extensions.VRMC_vrm && J.extensions.VRMC_vrm.humanoid && J.extensions.VRMC_vrm.humanoid.humanBones) || (J.extensions && J.extensions.VRM && J.extensions.VRM.humanoid && J.extensions.VRM.humanoid.humanBones)); if (!hb) return null;
  const list = Array.isArray(hb) ? hb.map(b => [b.bone, b.node]) : Object.entries(hb).map(([k, v]) => [k, v.node]), out = {};
  for (const [k, node] of list) { const role = VRM_NAMES[k]; if (!role || node == null) continue; try { const n = await gltf.parser.getDependency('node', node); if (n && n.name) out[role] = n.name; } catch (e) { /* skip */ } }
  return Object.keys(out).length ? out : null;
}
export async function mapBones(root, gltf, humanMap) {
  const bones = []; root.traverse(o => { if (o.isBone) bones.push(o); }); if (!bones.length) return { map: {}, missing: REQUIRED, how: 'none', bones: 0 };
  // 1. VRM humanoid table (names the nodes; also fixes VRM's quirky bone names)
  if (humanMap) { const map = {}; for (const [r, n] of Object.entries(humanMap)) { const o = root.getObjectByName(n); if (o) map[r] = o; } const missing = REQUIRED.filter(r => !map[r]); if (!missing.length) return { map, missing, how: 'vrm', bones: bones.length }; }
  const J = gltf && gltf.parser && gltf.parser.json, hb = J && ((J.extensions && J.extensions.VRMC_vrm && J.extensions.VRMC_vrm.humanoid && J.extensions.VRMC_vrm.humanoid.humanBones) || (J.extensions && J.extensions.VRM && J.extensions.VRM.humanoid && J.extensions.VRM.humanoid.humanBones));
  if (hb) {
    const map = {}; const list = Array.isArray(hb) ? hb.map(b => [b.bone, b.node]) : Object.entries(hb).map(([k, v]) => [k, v.node]);
    for (const [k, node] of list) { const role = VRM_NAMES[k]; if (!role || node == null) continue; try { const n = await gltf.parser.getDependency('node', node); if (n) map[role] = n; } catch (e) { /* skip */ } }
    const missing = REQUIRED.filter(r => !map[r]); if (!missing.length) return { map, missing, how: 'vrm', bones: bones.length };
  }
  // 2. bone names
  const depth = b => { let d = 0; for (let p = b.parent; p; p = p.parent) d++; return d; };
  const cands = {}; for (const b of bones) { const c = classify(b.name); if (!c) continue; const k = c.role + '|' + (c.side || ''); (cands[k] = cands[k] || []).push({ b, c, d: depth(b) }); }
  const map = {}, pick = (role, side) => { const l = cands[role + '|' + (side || '')]; return l && l.sort((x, y) => x.d - y.d || x.c.idx - y.c.idx)[0].b; };
  map.hips = pick('hips'); map.head = pick('head'); map.neck = pick('neck');
  const spines = (cands['spine|'] || []).concat(cands['chest|'] || []).concat(cands['upperChest|'] || []).sort((x, y) => x.d - y.d);
  const sp = spines.filter(s => s.c.role === 'spine'), ch = spines.filter(s => s.c.role === 'chest'), up = spines.filter(s => s.c.role === 'upperChest');
  const chain = [...sp.map(s => s.b), ...ch.map(s => s.b), ...up.map(s => s.b)].filter((b, i, a) => a.indexOf(b) === i);
  if (chain.length) { map.spine = chain[0]; if (chain.length > 1) map.chest = chain[1]; if (chain.length > 2) map.upperChest = chain[chain.length - 1]; }
  for (const s of ['L', 'R']) {
    map['upArm.' + s] = pick('upArm', s); map['lowArm.' + s] = pick('lowArm', s); map['hand.' + s] = pick('hand', s);
    map['upLeg.' + s] = pick('upLeg', s); map['lowLeg.' + s] = pick('lowLeg', s); map['foot.' + s] = pick('foot', s);
    if (!map['lowLeg.' + s]) { const l = (cands['leg|' + s] || []).sort((x, y) => x.d - y.d); if (l.length) { if (map['upLeg.' + s]) map['lowLeg.' + s] = l[0].b; else { map['upLeg.' + s] = l[0].b; if (l[1]) map['lowLeg.' + s] = l[1].b; } } }
  }
  for (const k of Object.keys(map)) if (!map[k]) delete map[k];
  let missing = REQUIRED.filter(r => !map[r]); if (!missing.length) return { map, missing, how: 'names', bones: bones.length };
  // 3. structure: a hips bone with two descending chains (legs) and an ascending one (spine), arms branching off the spine chain
  const guess = structural(bones, depth);
  if (guess) { for (const k of Object.keys(guess)) if (!map[k]) map[k] = guess[k]; missing = REQUIRED.filter(r => !map[r]); if (!missing.length) return { map, missing, how: 'structure', bones: bones.length }; }
  return { map, missing, how: 'failed', bones: bones.length };
}
function structural(bones, depth) {
  root: for (const h of bones.slice().sort((a, b) => depth(a) - depth(b))) {
    const wp = o => o.getWorldPosition(new V()), kids = h.children.filter(c => c.isBone); if (kids.length < 3) continue;
    const y0 = wp(h).y, chainOf = b => { const c = [b]; for (let n = b; ;) { const k = n.children.filter(x => x.isBone); if (!k.length) break; n = k.sort((p, q) => q.children.length - p.children.length || wp(q).y - wp(p).y)[0]; c.push(n); if (c.length > 12) break; } return c; };
    const ch = kids.map(chainOf), down = ch.filter(c => wp(c[c.length - 1]).y < y0 - 0.1 && c.length >= 3), upc = ch.filter(c => wp(c[c.length - 1]).y > y0 + 0.2);
    if (down.length < 2 || !upc.length) continue;
    const legs = down.slice(0, 2).sort((a, b) => wp(b[0]).x - wp(a[0]).x), spine = upc.sort((a, b) => b.length - a.length)[0], out = { hips: h, 'upLeg.L': legs[0][0], 'lowLeg.L': legs[0][1], 'foot.L': legs[0][2], 'upLeg.R': legs[1][0], 'lowLeg.R': legs[1][1], 'foot.R': legs[1][2] };
    out.spine = spine[0]; out.head = spine[spine.length - 1].isBone && spine.length > 3 ? spine.filter(b => !/end$/i.test(b.name)).pop() : spine[spine.length - 1];
    // arms: the spine-chain bone with the most side branches
    let best = null, bn = 0; for (const b of spine) { const side = b.children.filter(c => c.isBone && !spine.includes(c)); if (side.length >= 2 && side.length > bn) { best = b; bn = side.length; } }
    if (!best) continue root; const side = best.children.filter(c => c.isBone && !spine.includes(c)).map(c => chainOf(c)).filter(c => c.length >= 3).sort((a, b) => wp(b[0]).x - wp(a[0]).x);
    if (side.length < 2) continue root; const a = side[0], b = side[side.length - 1], sk = c => (c.length > 3 ? c.slice(1) : c); const A = sk(a), B = sk(b);
    Object.assign(out, { 'upArm.L': A[0], 'lowArm.L': A[1], 'hand.L': A[2], 'upArm.R': B[0], 'lowArm.R': B[1], 'hand.R': B[2] }); if (spine.length > 2) out.chest = spine[Math.floor(spine.length / 2)]; return out;
  }
  return null;
}

// ---- clip solver: stop layers showing through each other ----
const LAYER = [[/eye(?!lash|brow|lid)|iris|pupil|cornea|sclera/, 'eyes', 0], [/lash|brow|lid\b/, 'detail', 2], [/hat|cap|helmet|beanie|crown/, 'hat', 5], [/hair|fur|bang|ponytail|beard|mustache|moustache/, 'hair', 4],
  [/cloth|shirt|jacket|coat|dress|pants|trouser|jean|skirt|shoe|boot|sock|glove|top\b|bottom|sleeve|outfit|uniform|vest|hoodie|sweater|tshirt|t-shirt|suit|scarf|armor|armour|belt|bra\b|underwear|shorts/, 'clothes', 3], [/body|skin|head|face|torso|hand|foot|arm\b|leg\b|base|naked|nude|mouth|teeth|tongue|nail/, 'body', 1]];
export function layerOf(mesh) {
  const names = [mesh.name, ...(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(m => m && m.name)].join(' ').toLowerCase();
  for (const [re, name, rank] of LAYER) if (re.test(names)) return { name, rank };
  return null;
}
export function solveClipping(root, o = {}) {
  root.updateMatrixWorld(true); const meshes = []; root.traverse(n => { if (n.isMesh && n.geometry && n.geometry.attributes.position) meshes.push(n); });
  const info = meshes.map(m => ({ m, L: layerOf(m) })); let unknown = info.filter(i => !i.L);
  // meshes with no recognisable name: with several meshes, the biggest unknown is the body, the rest are clothes; a lone mesh is the body
  if (unknown.length && info.length > 1) { const size = i => { i.m.geometry.computeBoundingBox(); return i.m.geometry.boundingBox.getSize(new V()).length(); }; unknown.sort((a, b) => size(b) - size(a)); if (!info.some(i => i.L && i.L.name === 'body')) unknown[0].L = { name: 'body', rank: 1 }; for (const i of unknown) if (!i.L) i.L = { name: 'clothes', rank: 3 }; }
  else for (const i of unknown) i.L = { name: 'body', rank: 1 };
  const margin = o.margin ?? 0.004, reach = o.reach ?? 0.03, maxPush = o.maxPush ?? 0.04, report = { layers: info.map(i => i.m.name + ':' + i.L.name), pushed: 0, eyes: 0 };
  const worldVerts = m => { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal || (m.geometry.computeVertexNormals(), m.geometry.attributes.normal), W = [], N = [], nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld); for (let i = 0; i < p.count; i++) { W.push(new V().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); N.push(new V().fromBufferAttribute(n, i).applyMatrix3(nm).normalize()); } return { W, N }; };
  const hash = (verts, cell) => { const h = new Map(), key = (x, y, z) => x + ',' + y + ',' + z; verts.W.forEach((v, i) => { const k = key(Math.floor(v.x / cell), Math.floor(v.y / cell), Math.floor(v.z / cell)); (h.get(k) || h.set(k, []).get(k)).push(i); }); return { h, key, cell }; };
  const outers = info.filter(i => i.L.rank >= 2 && i.L.name !== 'eyes').map(i => ({ ...i, V: worldVerts(i.m) })); for (const o2 of outers) o2.H = hash(o2.V, reach);
  const inv = new THREE.Matrix4();
  for (const inner of info.filter(i => i.L.name === 'body')) {
    const iv = worldVerts(inner.m), pos = inner.m.geometry.attributes.position; let pushed = 0; inv.copy(inner.m.matrixWorld).invert();
    const cover = outers.filter(x => x.L.rank > inner.L.rank); if (!cover.length) continue;
    for (let i = 0; i < iv.W.length; i++) {
      const v = iv.W[i], nv = iv.N[i]; let best = null, bd = 1e9;
      for (const c of cover) { const cx = Math.floor(v.x / c.H.cell), cy = Math.floor(v.y / c.H.cell), cz = Math.floor(v.z / c.H.cell);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = c.H.h.get(c.H.key(cx + dx, cy + dy, cz + dz)); if (!l) continue; for (const j of l) { const q = c.V.W[j], d = q.distanceToSquared(v); if (d < bd && c.V.N[j].dot(nv) > 0.2) { bd = d; best = c.V.N[j]; best = { n: c.V.N[j], q }; } } } }
      if (!best || bd > reach * reach) continue;
      const d = new V().subVectors(v, best.q).dot(best.n);   // > 0: outside the covering surface; between -margin and 0: closer than the margin
      if (d > -margin) { const move = Math.min(maxPush, d + margin); v.addScaledVector(best.n, -move); const l = v.clone().applyMatrix4(inv); pos.setXYZ(i, l.x, l.y, l.z); pushed++; }
    }
    if (pushed) { pos.needsUpdate = true; inner.m.geometry.computeBoundingSphere(); inner.m.geometry.computeBoundingBox(); } report.pushed += pushed;
  }
  // eyes: sit them slightly behind the skin in depth so lids and sockets win where they overlap
  for (const e of info.filter(i => i.L.name === 'eyes')) for (const m of (Array.isArray(e.m.material) ? e.m.material : [e.m.material])) { m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 2; report.eyes++; }
  for (const i of info) i.m.frustumCulled = false;
  return report;
}

// ---- template: everything done once per model ----
export async function prepareTemplate(loaded, o = {}) {
  const warnings = [...(loaded.warnings || [])], height = +o.height > 0 ? +o.height : 1.7;
  const root = loaded.root; root.updateMatrixWorld(true);
  const m = await mapBones(root, loaded.gltf, o.humanMap), rigged = !m.missing.length;
  let facing = 0;
  if (rigged) { const L = new V(), R = new V(); m.map['upArm.L'].getWorldPosition(L); m.map['upArm.R'].getWorldPosition(R); if (L.x < R.x - 1e-4) facing = Math.PI;   // left arm on -x: the model looks down -z
    const hd = new V(), hp = new V(); m.map.head.getWorldPosition(hd); m.map.hips.getWorldPosition(hp); if (hd.y < hp.y) warnings.push('The head is below the hips. Is the model Z-up? Re-export with Y up.'); }
  else if (m.bones) warnings.push(`The skeleton has ${m.bones} bones but these could not be matched to a humanoid: ${m.missing.join(', ')}. It moves as a plain rigid model instead. Rename the bones (Mixamo or VRM names work) or pass a VRM file.`);
  else warnings.push('The model has no skeleton, so it moves as a plain rigid model (it bobs, leans and falls over, but limbs do not swing).');
  const clip = o.solve === false ? null : solveClipping(root, o.clip || {});
  const flat = []; root.traverse(o => flat.push(o)); const idx = {}; for (const k of Object.keys(m.map)) idx[k] = flat.indexOf(m.map[k]);
  return { root, map: m.map, idx, how: m.how, rigged, facing, height, warnings, clip, gltf: loaded.gltf, name: loaded.name };
}

// Loose parts: eyes, teeth, hair cards or whole arms exported as plain meshes that hang off the scene root (or an unrelated node) instead of a bone. They are not skinned, so when the bones
// move they stay behind and float outside the body. Each one is re-parented (world transform kept) to the humanoid bone it belongs to: eyes, lashes, teeth and hair to the head, anything else to
// the nearest limb segment. Meshes that are skinned, already under a bone, or about as big as the whole figure (a rigid one-piece model) are left alone.
const HEADISH = /eye|iris|pupil|cornea|sclera|lash|brow|teeth|tooth|tongue|gum|hair|bang|beard|mustache|moustache|hat|cap\b|helmet|glasses|ear/i;
export function adoptLooseParts(scene, bones, figureH) {
  scene.updateMatrixWorld(true); const segs = [], A = new V(), B = new V(), box = new THREE.Box3(), c = new V(), sz = new V();
  const pos = (b, o) => b.getWorldPosition(o), kids = { 'upArm.L': 'lowArm.L', 'lowArm.L': 'hand.L', 'upArm.R': 'lowArm.R', 'lowArm.R': 'hand.R', 'upLeg.L': 'lowLeg.L', 'lowLeg.L': 'foot.L', 'upLeg.R': 'lowLeg.R', 'lowLeg.R': 'foot.R', hips: 'spine', spine: 'chest', chest: 'head' };
  for (const [r, b] of Object.entries(bones)) { const k = bones[kids[r]]; pos(b, A); if (k) pos(k, B); else B.copy(A).add(new V(0, r === 'head' ? 0.12 : 0, 0)); segs.push({ r, b, a: A.clone(), z: B.clone() }); }
  const bonesIn = o => { for (let p = o.parent; p; p = p.parent) if (p.isBone) return true; return false; };
  const loose = []; scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !bonesIn(o)) loose.push(o); });
  const res = [], hb = bones.head; let big = 0; const fy = Math.min(...['foot.L', 'foot.R'].filter(k => bones[k]).map(k => pos(bones[k], A).y)), hgt = hb && Number.isFinite(fy) ? pos(hb, B).y - fy : figureH;
  for (const m of loose) {
    box.setFromObject(m); if (box.isEmpty()) continue; box.getSize(sz); box.getCenter(c);
    if (Math.max(sz.x, sz.y, sz.z) > 0.6 * hgt) { big++; continue; }
    let target = null;
    if (hb && HEADISH.test(m.name || '') ) target = hb;
    else { let best = 1e9; for (const g of segs) { const ab = B.copy(g.z).sub(g.a), t = Math.max(0, Math.min(1, A.copy(c).sub(g.a).dot(ab) / (ab.lengthSq() || 1))), d = A.copy(c).sub(g.a).addScaledVector(ab, -t).length(); if (d < best) { best = d; target = g.b; } } }
    if (target) { target.attach(m); res.push(m.name + ' -> ' + target.name); }
  }
  void big; return res;
}
// a driver for one Character. `ch` is the procedural Character the actor owns (its nodes are the animation source).
const lerp0 = (a, b, t) => a + (b - a) * t;
/* cloning a body gives every garment a skeleton of its own over the very same bones, and each of those is worked out again every frame. Where the bones and their rest pose agree, they share one. Returns how many were saved. */
export function shareSkeletons(root) {
  const kept = []; let saved = 0; root.traverse(m => { const k = m.isSkinnedMesh && m.skeleton; if (!k) return;
    const twin = kept.find(q => q !== k && q.bones.length === k.bones.length && q.bones.every((b, i) => b === k.bones[i]) && q.boneInverses.every((v, i) => v.elements.every((e, j) => Math.abs(e - k.boneInverses[i].elements[j]) < 1e-5)));
    if (twin) { m.skeleton = twin; k.dispose(); saved++; } else if (!kept.includes(k)) kept.push(k); });
  return saved;
}
export function instantiate(T, ch) {
  const scene = skClone(T.root), wrapper = new THREE.Group(), fit = new THREE.Group(); fit.add(scene); wrapper.add(fit); wrapper.name = 'importedCharacter'; wrapper.userData.imported = true;
  shareSkeletons(scene); scene.traverse(n => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } });
  wrapper.rotation.set(0, 0, 0);
  fit.rotation.y = T.facing; fit.updateMatrixWorld(true);
  // measuring every skinned point of a body takes 10 to 25 ms, and it comes out the same for everybody who wears this template
  const fk = T.facing + '|' + T.height; if (T.fit?.k !== fk) {
    const box = new THREE.Box3().setFromObject(fit, true), h = box.max.y - box.min.y, s = T.height / Math.max(1e-4, h);
    fit.scale.setScalar(s); fit.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(fit, true), c = b2.getCenter(new V()); T.fit = { k: fk, s, x: -c.x, y: -b2.min.y, z: -c.z };
  }
  const s = T.fit.s; fit.scale.setScalar(s); fit.position.set(T.fit.x, T.fit.y, T.fit.z);
  // measured on its own (detached), now hang it on the character: the character root carries the block figure's VIS scale, which the model does not want
  wrapper.scale.setScalar(1 / VIS); ch.root.add(wrapper); ch.root.updateMatrixWorld(true);
  const drv = { group: wrapper, rigged: T.rigged, how: T.how, scale: s, height: T.height, warnings: T.warnings, clip: T.clip, name: T.name, bones: {} };
  const flat = []; scene.traverse(o => flat.push(o));
  if (T.rigged) drv.attached = adoptLooseParts(scene, Object.fromEntries(Object.entries(T.idx).map(([r, i]) => [r, flat[i]]).filter(([, b]) => b)), T.height / VIS);
  // materials that can flash
  drv.flash = []; scene.traverse(n => { if (n.isMesh) for (const mt of (Array.isArray(n.material) ? n.material : [n.material])) if (mt && mt.emissive && !drv.flash.some(f => f.m === mt)) drv.flash.push({ m: mt, e: mt.emissive.clone() }); });
  const rootInv = new M(), tmp = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q();
  if (!T.rigged) {
    const hipH = 0.53 * T.height / VIS, P = new V(0, hipH, 0), R = new Q(), gm = new M();
    drv.sync = () => { const b = ch.body; wrapper.position.set(b.position.x, b.position.y - 0.96, b.position.z); R.setFromEuler(b.rotation); wrapper.quaternion.copy(R); tmp.copy(P).applyQuaternion(R); wrapper.position.add(P).sub(tmp); void gm; };
    drv.dispose = () => { wrapper.removeFromParent(); }; return drv;
  }
  // rigged: rest data in character-root space
  wrapper.updateMatrixWorld(true);
  const proc = { hips: ch.hips, spine: ch.spine, chest: ch.chest, head: ch.headG, 'upArm.L': ch.armL.up, 'lowArm.L': ch.armL.lo, 'hand.L': ch.armL.end, 'upArm.R': ch.armR.up, 'lowArm.R': ch.armR.lo, 'hand.R': ch.armR.end, 'upLeg.L': ch.legL.up, 'lowLeg.L': ch.legL.lo, 'foot.L': ch.legL.end, 'upLeg.R': ch.legR.up, 'lowLeg.R': ch.legR.lo, 'foot.R': ch.legR.end };
  const FULL = new Set(['hips', 'chest', 'head', 'foot.L', 'foot.R', 'hand.L', 'hand.R']), AIM = { 'upArm.L': ['lowArm.L'], 'lowArm.L': ['hand.L'], 'upArm.R': ['lowArm.R'], 'lowArm.R': ['hand.R'], 'upLeg.L': ['lowLeg.L'], 'lowLeg.L': ['foot.L'], 'upLeg.R': ['lowLeg.R'], 'lowLeg.R': ['foot.R'] };
  const procChild = { 'upArm.L': ch.armL.lo, 'lowArm.L': ch.armL.end, 'upArm.R': ch.armR.lo, 'lowArm.R': ch.armR.end, 'upLeg.L': ch.legL.lo, 'lowLeg.L': ch.legL.end, 'upLeg.R': ch.legR.lo, 'lowLeg.R': ch.legR.end };
  const roles = Object.keys(T.idx).map(r => ({ role: r, bone: flat[T.idx[r]] })).filter(x => x.bone);
  const depth = b => { let d = 0; for (let p = b.parent; p; p = p.parent) d++; return d; };
  roles.sort((a, b) => depth(a.bone) - depth(b.bone));
  const rinv = new M().copy(ch.root.matrixWorld).invert(), at = (b, out) => out.setFromMatrixPosition(b.matrixWorld).applyMatrix4(rinv);
  drv.boneOf = r => { const x = roles.find(z => z.role === r); return x ? x.bone : null; };   // for marks that must follow the skin (hitphys.js)
  const rest = new Map(); const bonePos = r => { const x = roles.find(z => z.role === r); return x ? at(x.bone, new V()) : null; };
  for (const x of roles) { const m4 = new M().multiplyMatrices(rinv, x.bone.matrixWorld), q = new Q().setFromRotationMatrix(new M().extractRotation(m4)); let dir = null; if (AIM[x.role]) { let c = bonePos(AIM[x.role][0]); if (!c) { const k = x.bone.children.find(z => z.isBone); if (k) c = at(k, new V()); } if (c) dir = c.sub(at(x.bone, new V())).normalize(); } rest.set(x.role, { q, dir, local: x.bone.position.clone() }); drv.bones[x.role] = x.bone.name; }
  // fingers (MakeHuman-style finger1-1.L ... finger5-3.R): curl about the hand's across axis so a held gun or a guard closes the hand. Rigs without these bones keep their authored fingers.
  const fing = { L: [], R: [] }, fingAxis = { L: null, R: null }, handAx = { L: null, R: null };
  scene.traverse(n => { if (!n.isBone) return; const m = /^finger([1-5])-([1-3])\.?([LR])$/i.exec(String(n.name).replace(/\s/g, '')); if (m) fing[m[3].toUpperCase()].push({ b: n, f: +m[1], j: +m[2], q: n.quaternion.clone(), ax: null }); });
  for (const sd of ['L', 'R']) {
    const F = fing[sd], pick = (f, j) => { const x = F.find(z => z.f === f && z.j === j); return x ? x.b : null; }, wr = bonePos('hand.' + sd), m1 = pick(3, 1) && at(pick(3, 1), new V()), th = pick(1, 1) && at(pick(1, 1), new V());
    if (!wr || !m1 || !th) { fing[sd] = []; continue; }
    const f = m1.clone().sub(wr).normalize(), t = th.clone().sub(m1); t.addScaledVector(f, -t.dot(f)).normalize();
    const n = sd === 'R' ? new V().crossVectors(t, f) : new V().crossVectors(f, t), axW = new V().crossVectors(f, n).normalize();   // a right hand pointing forward with the thumb toward the body has its palm facing down: n = t x f
    for (const z of F) { const m4 = new M().multiplyMatrices(rinv, z.b.matrixWorld), q = new Q().setFromRotationMatrix(new M().extractRotation(m4)), qi = q.clone().invert(); z.ax = axW.clone().applyQuaternion(qi); z.sx = n.clone().normalize().applyQuaternion(qi); }
    fingAxis[sd] = axW; handAx[sd] = { f: f.clone(), n: n.clone().addScaledVector(f, -n.dot(f)).normalize(), palm: wr.distanceTo(m1) * .88 };
  }
  const CURLJ = [[0.55, 0.6, 0.5], [0.95, 1.25, 0.8], [1.0, 1.3, 0.85], [1.0, 1.3, 0.85], [1.05, 1.3, 0.8]], qc = new Q();
  drv.fingers = { L: fing.L.length, R: fing.R.length };
  // Read-only actual fitted palm frame for ordinary carry props. Use the
  // wrist's own rotation, not actor yaw or a guessed forearm endpoint.
  drv.palmFrame = sd => {
    const A=handAx[sd],r=rest.get('hand.'+sd),hand=drv.boneOf('hand.'+sd);if(!A||!r||!hand)return null;
    const q=hand.getWorldQuaternion(new Q()).multiply(r.q.clone().invert()),f=A.f.clone().applyQuaternion(q).normalize(),n=A.n.clone().applyQuaternion(q).normalize();
    const scale=ch.root.getWorldScale(new V()).x,palm=A.palm*scale;
    return {position:hand.getWorldPosition(new V()).addScaledVector(f,palm*.60),forward:f,normal:n,across:new V().crossVectors(f,n).normalize(),palm};
  };
  const armIK = {}, clav = {};   // clav: the shoulder/clavicle bone above each upper arm; it follows part of the arm's swing so the sleeve does not collapse when the arm lifts
  for (const sd of ['L', 'R']) { const ub = roles.find(r => r.role === 'upArm.' + sd); const pb = ub && ub.bone.parent; if (pb && pb.isBone && /shoulder|clavic/i.test(pb.name)) { const m4 = new M().multiplyMatrices(rinv, pb.matrixWorld); clav[sd] = { b: pb, q: new Q().setFromRotationMatrix(new M().extractRotation(m4)), local: pb.quaternion.clone() }; } }
  const qs = new Q(), qw2 = new Q(), qp2 = new Q(), cm = new M(), cv = new V(), ce = new THREE.Euler();
  for (const sd of ['L', 'R']) { const u = bonePos('upArm.' + sd), l = bonePos('lowArm.' + sd), h = bonePos('hand.' + sd); if (u && l && h) armIK[sd] = { a: u.distanceTo(l), c: l.distanceTo(h), S: new V(), E: new V(), E0: new V(), W: new V(), L: new V(), pole: new V() }; }
  // the legs' real geometry for the foot planner (soma/gait.js): thigh and shin length, ankle height above the sole, hip half width and hip-joint height, all in root units
  { const uL = bonePos('upLeg.L'), uR = bonePos('upLeg.R'), kL = bonePos('lowLeg.L'), fL = bonePos('foot.L'), kR = bonePos('lowLeg.R'), fR = bonePos('foot.R');
    if (uL && kL && fL && uR && kR && fR) drv.legGeom = { L1: (uL.distanceTo(kL) + uR.distanceTo(kR)) / 2, L2: (kL.distanceTo(fL) + kR.distanceTo(fR)) / 2, ankle: Math.max(0.02, (fL.y + fR.y) / 2), hipX: Math.abs(uL.x - uR.x) / 2, hipY: (uL.y + uR.y) / 2 }; }
  const legIK = { L: { K: new V(), A: new V(), on: false }, R: { K: new V(), A: new V(), on: false } }, gHip = new V(), gTg = new V(), gPole = new V(), gAnk = new V(), gKnee = new V();
  const hipsRest = at(roles.find(r => r.role === 'hips').bone, new V()), procHipsRestY = 0.96, hs = Math.max(0.2, hipsRest.y / procHipsRestY);
  const rootQ = new Q(), pq = new Q(), d1 = new V(), d2 = new V(), pp = new V(), cp = new V();
  const procQ = (node, out) => { const m4 = new M().multiplyMatrices(rinv, node.matrixWorld); return out.setFromRotationMatrix(new M().extractRotation(m4)); };
  // A hand on a gun (weaponpose.js): the palm faces the grip and the fingers lie along the barrel. gW: where the wrist has to be, gQ: the turn from rest, both in root space; gK: how much.
  const gW = new V(), gQ = new Q(), gF = new V(), gN = new V(), gX = new V(), gM = new M(), gI = new Q(); let gK = 0;
  const hold = sd => { const P = ch.carryGrips?.[sd] || ch.grips?.[sd], A = handAx[sd]; if (!P || !A || !(P.w > .01)) return false; gK = Math.min(1, P.w); gI.copy(rootQ).invert(); gF.copy(P.f).applyQuaternion(gI).normalize(); gN.copy(P.n).applyQuaternion(gI); gN.addScaledVector(gF, -gN.dot(gF)).normalize();
    gQ.setFromRotationMatrix(gM.makeBasis(gF, gN, gX.crossVectors(gF, gN))); gM.makeBasis(A.f, A.n, gX.crossVectors(A.f, A.n)); gQ.multiply(gI.setFromRotationMatrix(gM).invert()); gW.copy(P.p).applyMatrix4(rinv).addScaledVector(gF, -A.palm).addScaledVector(gN, -.028); return true; };
  // The native torso profile is derived from this fitted body's weighted
  // vertices and garments once; each instance has its own animated volumes.
  T.walkTorso ||= measureWalkTorso(scene,roles,rinv);
  drv.walkArmClearance=importedWalkArms(T.walkTorso,roles,rinv);
  for(const sd of ['L','R'])if(handAx[sd]&&rest.has('hand.'+sd))drv.walkArmClearance[sd].tipLocal=handAx[sd].f.clone().applyQuaternion(rest.get('hand.'+sd).q.clone().invert());
  drv.walkTorso=T.walkTorso;
  drv.sync = () => {
    ch.root.updateMatrixWorld(); rinv.copy(ch.root.matrixWorld).invert(); ch.root.matrixWorld.decompose(tmp, rootQ, d1);
    // hips height: follow the procedural pelvis (crouch, bob, knockdown) in proportion
    const hb = roles.find(r => r.role === 'hips').bone; at(proc.hips, pp); const dy = ch.skateContact && drv.legGeom ? (ch.skateContact.hipY-ch.root.position.y)/ch.root.scale.x-drv.legGeom.hipY : ch.gait && ch.gait.live && (ch.gaitLegW || 0) > 0.01 ? lerp0((pp.y - 0.96) * hs, ch.gait.dropW / ch.root.scale.x, ch.gaitLegW) : (pp.y - 0.96) * hs, dxz = new V(pp.x, 0, pp.z); const par = hb.parent; par.updateWorldMatrix(true, false);
    const target = new V(0, dy, 0).add(dxz).multiplyScalar(ch.root.scale.x).applyQuaternion(rootQ); hb.position.copy(par.worldToLocal(par.localToWorld(rest.get('hips').local.clone()).add(target)));
    for (const { role, bone } of roles) {
      const r = rest.get(role); let want;
      if (AIM[role] && !r.dir) continue;
      if (AIM[role]) {
        at(proc[role], pp); at(procChild[role], cp); d2.subVectors(cp, pp).normalize();
        // legs: while the foot planner owns them, aim the real bones at its two-bone solution for THIS skeleton's lengths and the planner's world ankle target
        const lk = role.startsWith('upLeg.') ? role.slice(6) : role.startsWith('lowLeg.') ? role.slice(7) : null, gw = ch.skateContact ? 1 : ch.gaitLegW || 0;
        if (lk && (ch.skateContact || ch.gait?.live) && gw > 0.01 && drv.legGeom) {
          const I = legIK[lk], G = drv.legGeom, f = (ch.skateContact || ch.gait).f[lk === 'R' ? 0 : 1], rs = ch.root.scale.x;
          if (role.startsWith('upLeg.')) {
            bone.parent.updateWorldMatrix(true, false); gHip.copy(bone.position).applyMatrix4(bone.parent.matrixWorld).applyMatrix4(rinv);
            footAnkle(f, G.ankle * rs, gTg).applyMatrix4(rinv);
            const ry = ch.root.rotation.y, sgn = lk === 'R' ? -1 : 1; gPole.set(sgn * 0.12, 0.35, 1);
            const rr = rest.get(role), la = G.L1, lb = G.L2; void ry; void rr;
            twoBone(gHip, gTg, la, lb, gPole, I.K.set(0, 0, 0), I.A); I.on = true;
            d2.lerp(tmp.copy(I.K).sub(gHip).normalize(), gw).normalize();
          } else if (I.on) { d2.lerp(tmp.copy(I.A).sub(I.K).normalize(), gw).normalize(); }
        }
        // arms: reach the procedural hand (where the gun and the guard are) with this skeleton's own bone lengths instead of copying the block figure's segment directions, which
        // leaves a hand short of its gun when the arms differ in length. Two-bone IK from the real shoulder, elbow toward the block figure's elbow side.
        const ak = role.startsWith('upArm.') ? role.slice(6) : role.startsWith('lowArm.') ? role.slice(7) : null;
        // Free gait follows the segment directions with the fitted limb lengths.
        // Reach IK is only needed when the hand has a task.
        const reach = ak && Math.max(ch.rig?.[ak==='R'?0:1] || 0,ch.actW || 0,ch.handW || 0,ch.gun ? ch.aimW || 0 : 0);
        // the collarbone goes with the arm, a third of the way when it reaches and less when it swings, and carries the roll and the shrug of the walk (character.js)
        if (role.startsWith('upArm.') && clav[ak]) { const C = clav[ak], u = ch.shrug?.[ak], sg = ak === 'R' ? -1 : 1; pq.setFromRotationMatrix(cm.extractRotation(cm.multiplyMatrices(rinv, proc.chest.matrixWorld))); qs.setFromUnitVectors(cv.copy(r.dir).applyQuaternion(pq), d2); qw2.copy(pq).premultiply(q2.identity().slerp(qs, .16 + .14 * Math.min(1, reach)));
          if (u) qw2.premultiply(q2.setFromEuler(ce.set(0, -sg * u[0], sg * u[1]))); qw2.multiply(C.q); C.b.parent.updateWorldMatrix(true, false); C.b.parent.matrixWorld.decompose(tmp, pq, cv); qw2.premultiply(rootQ); C.b.quaternion.copy(qp2.copy(pq).invert().multiply(qw2)); C.b.updateMatrixWorld(true); }
        if (ak && armIK[ak] && reach>.01) { const natural = d2.clone(), I = armIK[ak], hd = ch['arm' + ak].end;
          if (role.startsWith('upArm.')) {
            bone.getWorldPosition(tmp); I.S.copy(tmp).applyMatrix4(rinv); at(hd, I.W); at(ch['arm' + ak].lo, I.E0); if (hold(ak)) I.W.lerp(gW, gK);
            const dv = tmp.copy(I.W).sub(I.S), len = Math.max(Math.abs(I.a-I.c)+.001,Math.min(dv.length(), I.a + I.c - .002)); dv.normalize();
            I.pole.copy(I.E0).sub(I.S); I.pole.addScaledVector(dv, -I.pole.dot(dv)); if (I.pole.lengthSq() < 1e-8) I.pole.set(0, -1, 0); I.pole.normalize();
            const along = (I.a * I.a + len * len - I.c * I.c) / (2 * len), h = Math.sqrt(Math.max(0, I.a * I.a - along * along));
            I.E.copy(I.S).addScaledVector(dv, along).addScaledVector(I.pole, h); d2.copy(I.E).sub(I.S).normalize();
          } else { bone.getWorldPosition(tmp); I.L.copy(tmp).applyMatrix4(rinv); d2.copy(I.W).sub(I.L); if (d2.lengthSq() < 1e-10) d2.set(0, -1, 0); d2.normalize(); }
          d2.lerp(natural, 1-Math.min(1,reach)).normalize();
        }
        want = q1.setFromUnitVectors(r.dir, d2).multiply(r.q);
        // half of the wrist's turn is made by the forearm, as it is in an arm: the skin does not wring at the wrist
        if (role.startsWith('lowArm.') && hold(ak)) { q2.setFromUnitVectors(r.dir, d2); q3.copy(gQ).multiply(q2.invert()); const tw = 2 * Math.atan2(q3.x * d2.x + q3.y * d2.y + q3.z * d2.z, q3.w), a = Math.atan2(Math.sin(tw), Math.cos(tw)); want.premultiply(q3.setFromAxisAngle(d2, a * .55 * gK)); }
      }
      else if (role.startsWith('hand.')) {
        // Keep the wrist in the forearm frame rather than applying the
        // relaxed hand's world rotation a second time at a bent elbow.
        const fore=rest.get('lowArm.'+role.slice(-1));
        if (!fore) continue;
        const parent=roles.find(x=>x.role==='lowArm.'+role.slice(-1)).bone;
        parent.getWorldQuaternion(q2);
        want=q1.copy(rootQ).invert().multiply(q2).multiply(q3.copy(fore.q).invert()).multiply(r.q);
        if (hold(role.slice(-1))) want.slerp(q3.copy(gQ).multiply(r.q), gK);
        else if(!ch.gun&&role==='hand.R'&&ch.foodTrayW>.01&&handAx.R){
          // Supinate only the ordinary dish hand. Keep the existing arm
          // reach and use the actual fitted palm frame, so bowls sit upright.
          const A=handAx.R,turn=want.clone().multiply(r.q.clone().invert()),f=A.f.clone().applyQuaternion(turn);f.y=0;
          if(f.lengthSq()<.01)f.set(0,0,1);f.normalize();
          const n=new V(0,1,0),to=new Q().setFromRotationMatrix(new M().makeBasis(f,n,new V().crossVectors(f,n))),from=new Q().setFromRotationMatrix(new M().makeBasis(A.f,A.n,new V().crossVectors(A.f,A.n)));
          want.slerp(to.multiply(from.invert()).multiply(r.q),ch.foodTrayW);
        }
      }
      else if (FULL.has(role)) { want = procQ(proc[role] || proc.chest, q1).multiply(r.q); }
      else if (role === 'spine') want = q1.copy(procQ(proc.spine, q2)).slerp(procQ(proc.chest, q3), rest.has('chest') ? 0 : 0.7).multiply(r.q);
      else if (role === 'neck') want = q1.copy(procQ(proc.head, q2)).slerp(q3.identity(), 0.5).multiply(r.q);
      else if (role === 'upperChest') want = procQ(proc.chest, q1).multiply(r.q);
      else continue;
      bone.parent.updateWorldMatrix(true, false); bone.parent.matrixWorld.decompose(tmp, pq, d1);
      const worldWant = new Q().multiplyQuaternions(rootQ, want); bone.quaternion.copy(pq.invert().multiply(worldWant));
    }
    if(ch.freeArmSwing){const {guard,R,L}=drv.walkArmClearance;guard.prepare();guard.apply(R,ch.root,-1);guard.apply(L,ch.root,1);}
    // fingers: each finger has its own curl and spread (soma/fingers.js): relaxed, fist in a guard, wrapped round a grip with the index on the trigger
    for (const sd of ['R', 'L']) { const F = fing[sd]; if (!F.length) continue; const st = fingerStep(ch, sd, Math.min(0.1, ch.dtLast || 0.016));
      for (const z of F) { z.b.parent.updateWorldMatrix(true, false); const f = z.f - 1, j = z.j - 1; qc.setFromAxisAngle(z.ax, st.curl[f * 3 + j] * (z.f === 1 ? 0.8 : 1)); z.b.quaternion.copy(z.q).multiply(qc); if (j === 0 && z.sx) { qc.setFromAxisAngle(z.sx, st.spread[f] * (sd === 'R' ? -1 : 1)); z.b.quaternion.multiply(qc); } } }
    wrapper.updateMatrixWorld(true);
  };
  drv.dispose = () => { wrapper.removeFromParent(); }; return drv;
}
