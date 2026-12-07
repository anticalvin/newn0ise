// Test fixture (runs in the page): builds a skinned humanoid with three.js and exports it as a .glb or .gltf, so import tests need no binary files.
// window.makeHumanoid({style:'mixamo'|'ue'|'daz'|'gibberish', pose:'T'|'A', facing:'+z'|'-z', unit:1|100, shirt:true, skeleton:true, vrm:false, format:'glb'|'gltf'})
// -> {b64, name, bytes:Uint8Array, shirtR, bodyR}
window.makeHumanoid = async (o = {}) => {
  const THREE = await import('three'), { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const style = o.style || 'mixamo', U = o.unit || 1, A = o.pose === 'A', flip = o.facing === '-z';
  const N = {
    mixamo: s => ({ hips: 'mixamorig:Hips', spine: 'mixamorig:Spine', chest: 'mixamorig:Spine1', upper: 'mixamorig:Spine2', neck: 'mixamorig:Neck', head: 'mixamorig:Head', sh: 'mixamorig:' + s.n + 'Shoulder', ua: 'mixamorig:' + s.n + 'Arm', la: 'mixamorig:' + s.n + 'ForeArm', hand: 'mixamorig:' + s.n + 'Hand', ul: 'mixamorig:' + s.n + 'UpLeg', ll: 'mixamorig:' + s.n + 'Leg', foot: 'mixamorig:' + s.n + 'Foot', toe: 'mixamorig:' + s.n + 'ToeBase' }),
    ue: s => ({ hips: 'pelvis', spine: 'spine_01', chest: 'spine_02', upper: 'spine_03', neck: 'neck_01', head: 'head', sh: 'clavicle_' + s.l, ua: 'upperarm_' + s.l, la: 'lowerarm_' + s.l, hand: 'hand_' + s.l, ul: 'thigh_' + s.l, ll: 'calf_' + s.l, foot: 'foot_' + s.l, toe: 'ball_' + s.l }),
    daz: s => ({ hips: 'hip', spine: 'abdomen', chest: 'chest', upper: 'chestUpper', neck: 'neck', head: 'head', sh: s.l + 'Collar', ua: s.l + 'Shldr', la: s.l + 'ForeArm', hand: s.l + 'Hand', ul: s.l + 'Thigh', ll: s.l + 'Shin', foot: s.l + 'Foot', toe: s.l + 'Toe' }),
    gibberish: s => ({ hips: 'b01', spine: 'b02', chest: 'b03', upper: 'b04', neck: 'b05', head: 'b06', sh: 'b0' + (s.n === 'Left' ? 7 : 8), ua: 'b' + (s.n === 'Left' ? 10 : 20), la: 'b' + (s.n === 'Left' ? 11 : 21), hand: 'b' + (s.n === 'Left' ? 12 : 22), ul: 'b' + (s.n === 'Left' ? 30 : 40), ll: 'b' + (s.n === 'Left' ? 31 : 41), foot: 'b' + (s.n === 'Left' ? 32 : 42), toe: 'b' + (s.n === 'Left' ? 33 : 43) }),
  }[style];
  const bones = [], byRole = {}, mk = (role, name, p, parent) => { const b = new THREE.Bone(); b.name = name; b.position.set(p[0] * U, p[1] * U, p[2] * U); if (parent) parent.add(b); bones.push(b); byRole[role] = b; return b; };
  const sf = flip ? -1 : 1;   // a model that faces -z has its left arm at -x
  const nm = N({ n: 'Left', l: 'l' }), hips = mk('hips', nm.hips, [0, 0.98, 0]), spine = mk('spine', nm.spine, [0, 0.08, 0], hips), chest = mk('chest', nm.chest, [0, 0.14, 0], spine), upper = mk('upper', nm.upper, [0, 0.14, 0], chest), neck = mk('neck', nm.neck, [0, 0.14, 0], upper), head = mk('head', nm.head, [0, 0.1, 0], neck);
  const arms = o.pose === 'A' ? [0.28, -0.2] : [0.29, 0], sides = [];
  for (const [n, l, sx] of [['Left', 'l', 1], ['Right', 'r', -1]]) {
    const q = N({ n, l }), x = sx * sf;
    const sh = mk('sh' + l, q.sh, [x * 0.04, 0.1, 0], upper), ua = mk('ua' + l, q.ua, [x * 0.1, 0.02, 0], sh);
    const dir = o.pose === 'A' ? [x * 0.7, -0.7] : [x, 0], len = [0.28, 0.25, 0.08];
    const la = mk('la' + l, q.la, [dir[0] * len[0], dir[1] * len[0], 0], ua), hand = mk('hand' + l, q.hand, [dir[0] * len[1], dir[1] * len[1], 0], la);
    const ul = mk('ul' + l, q.ul, [x * 0.09, -0.04, 0], hips), ll = mk('ll' + l, q.ll, [0, -0.44, 0], ul), foot = mk('foot' + l, q.foot, [0, -0.42, 0], ll), toe = mk('toe' + l, q.toe, [0, -0.06, 0.12 * sf], foot);
    sides.push({ sh, ua, la, hand, ul, ll, foot, toe, x });
  }
  const IDX = b => bones.indexOf(b), parts = [];
  const cyl = (r, from, to, bone, name) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b), g = new THREE.CylinderGeometry(r * U, r * U, len * U, 20, 4); g.translate(0, len * U / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate(a.x * U, a.y * U, a.z * U); parts.push({ g, bone, name }); };
  const w = b => b.getWorldPosition(new THREE.Vector3()).divideScalar(U).toArray();
  hips.updateMatrixWorld(true);
  const bodyR = 0.17, shirtR = 0.155;
  cyl(bodyR, [0, 1.0, 0], [0, 1.5, 0], chest, 'Body');
  cyl(0.06, w(neck), w(head), head, 'Body'); { const g = new THREE.SphereGeometry(0.11 * U, 20, 14); const p = w(head); g.translate(p[0] * U, (p[1] + 0.12) * U, p[2] * U); parts.push({ g, bone: head, name: 'Body' }); }
  for (const s of sides) { cyl(0.05, w(s.ua), w(s.la), s.ua, 'Body'); cyl(0.045, w(s.la), w(s.hand), s.la, 'Body'); cyl(0.085, w(s.ul), w(s.ll), s.ul, 'Body'); cyl(0.065, w(s.ll), w(s.foot), s.ll, 'Body'); const f = w(s.foot), t = w(s.toe); cyl(0.05, [f[0], f[1], f[2]], [t[0], 0.02, t[2]], s.foot, 'Body'); }
  if (o.shirt !== false) cyl(shirtR, [0, 1.02, 0], [0, 1.46, 0], chest, 'Shirt');
  const eye = (x) => { const g = new THREE.SphereGeometry(0.018 * U, 10, 8); const p = w(head); g.translate((p[0] + x * 0.035) * U, (p[1] + 0.13) * U, (p[2] + 0.09 * sf) * U); parts.push({ g, bone: head, name: 'Eye' }); }; eye(1); eye(-1);
  const root = new THREE.Group(); root.name = 'Scene'; const arm = new THREE.Group(); arm.name = 'Armature'; arm.add(hips); root.add(arm);
  const skeleton = new THREE.Skeleton(bones), mats = { Body: new THREE.MeshStandardMaterial({ color: 0xc89a7a, name: 'skin' }), Shirt: new THREE.MeshStandardMaterial({ color: 0x3a6ea5, name: 'shirt' }), Eye: new THREE.MeshStandardMaterial({ color: 0xffffff, name: 'eye' }) };
  const byName = {}; for (const p of parts) (byName[p.name] = byName[p.name] || []).push(p);
  for (const [name, list] of Object.entries(byName)) {
    const geos = list.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g, n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = IDX(p.bone); sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; });
    const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'); const g = mergeGeometries(geos);
    if (o.skeleton === false) { const m = new THREE.Mesh(g, mats[name]); m.name = name; root.add(m); continue; }
    const m = new THREE.SkinnedMesh(g, mats[name]); m.name = name; m.bind(skeleton); root.add(m);
  }
  if (o.skeleton === false) { root.remove(arm); }
  root.updateMatrixWorld(true);
  if (flip) { root.rotation.y = Math.PI; root.updateMatrixWorld(true); }
  const wrap = new THREE.Scene(); wrap.add(root);
  const bin = o.format !== 'gltf', buf = await new GLTFExporter().parseAsync(wrap, { binary: bin });
  let bytes, name;
  if (bin) { bytes = new Uint8Array(buf); name = 'hero.glb'; }
  else {
    const j = buf; if (o.vrm) { const idx = r => j.nodes.findIndex(n => n.name === byRole[r].name), m = { hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', ual: 'leftUpperArm', lal: 'leftLowerArm', handl: 'leftHand', uar: 'rightUpperArm', lar: 'rightLowerArm', handr: 'rightHand', ull: 'leftUpperLeg', lll: 'leftLowerLeg', footl: 'leftFoot', ulr: 'rightUpperLeg', llr: 'rightLowerLeg', footr: 'rightFoot' }; const hb = {}; for (const [k, v] of Object.entries(m)) hb[v] = { node: idx(k) }; j.extensions = { ...(j.extensions || {}), VRM: { specVersion: '0.0', humanoid: { humanBones: Object.entries(hb).map(([bone, v]) => ({ bone, node: v.node })) } } }; j.extensionsUsed = [...(j.extensionsUsed || []), 'VRM']; }
    bytes = new TextEncoder().encode(JSON.stringify(j)); name = 'hero.gltf';
  }
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { b64: btoa(s), name, bytes, shirtR, bodyR };
};

// a small static prop (a table) in any unit, optionally with a texture kept as a separate file next to a .gltf
// window.makeProp({unit:100, texture:true}) -> {files:[{name,bytes}], b64?}
window.makeProp = async (o = {}) => {
  const THREE = await import('three'), { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'), U = o.unit || 1;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.fillStyle = '#a86'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#531'; for (let i = 0; i < 64; i += 8) x.fillRect(0, i, 64, 3);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshStandardMaterial({ map: o.texture ? tex : null, color: 0xffffff });
  const g = new THREE.Group(), top = new THREE.Mesh(new THREE.BoxGeometry(1.4 * U, 0.05 * U, 0.8 * U), mat); top.position.y = 0.74 * U; g.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06 * U, 0.72 * U, 0.06 * U), mat); l.position.set(sx * 0.65 * U, 0.36 * U, sz * 0.35 * U); g.add(l); }
  g.name = o.name || 'table';
  const sc = new THREE.Scene(); sc.add(g); const j = await new GLTFExporter().parseAsync(sc, { binary: false });
  const files = [];
  if (o.texture && j.images && j.images.length) { const uri = j.images[0].uri, bin = Uint8Array.from(atob(uri.split(',')[1]), c => c.charCodeAt(0)); j.images[0].uri = 'textures/' + (o.texName || 'Wood.PNG'); if (!o.missingTexture) files.push({ name: 'textures/wood.png', bytes: bin }); }
  files.unshift({ name: 'table.gltf', bytes: new TextEncoder().encode(JSON.stringify(j)) });
  return { files };
};
