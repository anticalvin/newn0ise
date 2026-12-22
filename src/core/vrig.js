// User vehicles: turn any loaded 3D object (a GLB, or a THREE group) into a model + physics profile that Car (vehicle.js) can drive and vdamage.js can wreck.
// Nothing is hand-tuned per model. The rig finds the wheels (by node/material name, else by disc shape and position, else it adds generic ones),
// the body size, glass, and detachable parts (hood, doors, bumpers, mirrors, spoiler: by name, else by size and position), and reports what it found.
// The setup panel (createRig) lets the user fix what the guess got wrong: mass, drive, length, power, grip, flip direction.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GROUND } from './carmodel.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const NAME = {
  wheel: /wheel|tyre|tire|\brim\b|rueda|roue|felge|hubcap/i, notWheel: /steer|arch|well|spare|cover|housing|liner|brake.?disc.?cover/i,
  glass: /glass|window|windshield|windscreen|vitre|cristal|scheibe/i, lamp: /head.?l|tail.?l|brake.?l|lamp|light|blinker|indicator|lens/i,
  hood: /hood|bonnet|capot|motorhaube/i, door: /door|portiere|puerta|\btuer/i, bumper: /bumper|pare.?choc|stossf/i, mirror: /mirror|retrovis|spiegel/i, spoiler: /spoiler|aileron|rear.?wing/i,
};
const CAP = { hood: 1, door: 4, bumper: 2, mirror: 2, spoiler: 1 };
const nameOf = (o, stop) => { let s = ''; for (let n = o; n && n !== stop; n = n.parent) s += ' ' + (n.name || ''); const m = o.material && (Array.isArray(o.material) ? o.material[0] : o.material); return s + ' ' + ((m && m.name) || ''); };
const boxOf = o => new THREE.Box3().setFromObject(o);

// cylinder wheels for a model that has none we can separate (a merged mesh): visible, so the user sees it and can fix the model
function genericWheel(r, w, tyreMat, rimMat) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 24).rotateZ(Math.PI / 2), tyreMat), rm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 16).rotateZ(Math.PI / 2), rimMat); t.castShadow = true; return [t, rm];
}

// ---- the main entry: object in, { def, model, report } out. opts: name, mass, drive, power, grip, top, length (m), scale, flip, axis ('auto'|'x'|'z'), wheelR ----
export function rigVehicle(source, opts = {}) {
  const root = new THREE.Group(), src = source.clone(true), report = { wheels: 'named', parts: {}, glass: 0, scale: 1, notes: [] }; // Vehicle damage and disposal must never touch the import cache.
  src.traverse(o => { if (o.geometry) o.geometry = o.geometry.clone(); });
  root.add(src); root.updateMatrixWorld(true);
  // 1. orientation: the long horizontal axis becomes +Z (front is +Z); `flip` turns it around
  let b = boxOf(src), s = b.getSize(new THREE.Vector3());
  const axis = opts.axis || 'auto'; if (axis === 'x' || (axis === 'auto' && s.x > s.z * 1.15)) src.rotation.y += Math.PI / 2; if (opts.flip) src.rotation.y += Math.PI;
  root.updateMatrixWorld(true); b = boxOf(src); s = b.getSize(new THREE.Vector3());
  // 2. size: a real car is about 4.4 m; anything wildly off is scaled to that unless the user sets a length or scale
  const k = opts.scale || (opts.length ? opts.length / s.z : (s.z < 2.5 || s.z > 7.5 ? 4.4 / s.z : 1)); src.scale.multiplyScalar(k); report.scale = k; root.updateMatrixWorld(true); b = boxOf(src); s = b.getSize(new THREE.Vector3());
  const meshes = []; src.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position && !o.isSkinnedMesh) meshes.push(o); });
  const bm = meshes.map(m => boxOf(m)), mid = b.getCenter(new THREE.Vector3()); if (!meshes.length) throw new Error('This file has no meshes to drive');

  // 3. wheels
  const quad = c => (c.x > mid.x ? 1 : 0) + (c.z > mid.z ? 2 : 0), centre = i => bm[i].getCenter(new THREE.Vector3()), size = i => bm[i].getSize(new THREE.Vector3());
  let groups = [[], [], [], []], found = false;
  { const cand = meshes.map((m, i) => i).filter(i => NAME.wheel.test(nameOf(meshes[i], src)) && !NAME.notWheel.test(nameOf(meshes[i], src)) && size(i).y < s.y * 0.7);
    if (cand.length >= 4) { const zs = cand.map(i => centre(i).z), zm = (Math.min(...zs) + Math.max(...zs)) / 2; for (const i of cand) { const c = centre(i); groups[(c.x > mid.x ? 1 : 0) + (c.z > zm ? 2 : 0)].push(i); } found = groups.every(g => g.length); } }
  if (!found) {   // by shape: round in the Y-Z plane, narrow in X, wheel-sized, low, out at the corners
    groups = [[], [], [], []]; report.wheels = 'shape'; const disc = [];
    meshes.forEach((m, i) => { const z = size(i), d = Math.max(z.y, z.z), lo = Math.min(z.y, z.z); if (d < 0.35 || d > 1.3 || lo < d * 0.72 || z.x > d * 0.85) return; const c = centre(i); if (c.y - b.min.y > d * 0.9 + 0.2) return; if (Math.abs(c.x - mid.x) < s.x * 0.22) return; disc.push(i); });
    const by = [[], [], [], []]; for (const i of disc) by[quad(centre(i))].push(i);
    by.forEach((list, q) => { if (!list.length) return; list.sort((a, c) => Math.max(size(c).y, size(c).z) - Math.max(size(a).y, size(a).z)); const a = centre(list[0]), d = Math.max(size(list[0]).y, size(list[0]).z); groups[q] = list.filter(i => centre(i).distanceTo(a) < d * 0.45); });
    found = groups.every(g => g.length);
  }
  const wheelSet = new Set(); let wheels = [];
  if (found) {
    wheels = groups.map(g => { const bb = new THREE.Box3(); g.forEach(i => { bb.union(bm[i]); wheelSet.add(i); }); const sz = bb.getSize(new THREE.Vector3()); return { idx: g, c: bb.getCenter(new THREE.Vector3()), r: opts.wheelR || Math.max(sz.y, sz.z) / 2, w: sz.x }; });
  } else {
    report.wheels = 'generic'; report.notes.push('No wheels could be told apart from the body, so four generic wheels were added. Split the wheels into their own meshes (or name them "wheel") for a better match.');
    const r = opts.wheelR || clamp(s.y * 0.24, 0.26, 0.46), wb = s.z * 0.6, tr = Math.max(s.x - 0.3, s.x * 0.8); for (const [sx, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) wheels.push({ idx: [], c: new THREE.Vector3(mid.x + sx * tr / 2, 0, mid.z + z * wb / 2), r, w: 0.24, gen: true });
  }
  const wr = wheels.reduce((a, w) => a + w.r, 0) / 4;
  // 4. body box (everything that is not a wheel), then move the whole model so the body is centred on the origin and the wheels touch the ground line
  const body = new THREE.Box3(); meshes.forEach((m, i) => { if (!wheelSet.has(i)) body.union(bm[i]); }); if (body.isEmpty()) body.copy(b);
  const bs = body.getSize(new THREE.Vector3()), bc = body.getCenter(new THREE.Vector3()), wy = wheels.reduce((a, w) => a + w.c.y, 0) / 4;
  const dy = wheels.some(w => w.gen) ? GROUND + wr * 0.55 - body.min.y : GROUND + wr - wy, dv = new THREE.Vector3(-bc.x, dy, -bc.z); src.position.add(dv); root.updateMatrixWorld(true);
  for (const w of wheels) { w.c.add(dv); if (w.gen) w.c.y = GROUND + wr; } body.translate(dv);
  const W = bs.x, L = bs.z, H = Math.max(0.8, body.max.y - GROUND), zs = wheels.map(w => w.c.z), midZ = (Math.min(...zs) + Math.max(...zs)) / 2;
  // 5. wheel pivots: [tyre group, rim group] under a steering pivot, as vehicle.js expects
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x121314, roughness: 0.92 }), rimMat = new THREE.MeshStandardMaterial({ color: 0xb9bcbc, roughness: 0.35, metalness: 0.8 }), pivots = [];
  const wheelObjs = wheels.map((w, n) => {
    const pv = new THREE.Group(), tyre = new THREE.Group(), rim = new THREE.Group(); pv.position.copy(w.c); root.add(pv); pv.updateMatrixWorld(true); pv.add(tyre, rim);
    if (w.gen) { const [t, rm] = genericWheel(w.r, w.w, tyreMat, rimMat); tyre.add(t); rim.add(rm); if (w.c.x < 0) { /* symmetric cylinders */ } }
    else { const big = w.idx.slice().sort((a, c) => { const x = size(a), y = size(c); return y.x * y.y * y.z - x.x * x.y * x.z; })[0]; for (const i of w.idx) (i === big ? tyre : rim).attach(meshes[i]); }
    pivots.push(pv); return { pivot: pv, tyre, rim, front: w.c.z > midZ, side: w.c.x < 0 ? -1 : 1, rest: [w.c.x, w.c.y, w.c.z], n };
  });
  wheelObjs.sort((a, c) => (c.front - a.front) || (a.side - c.side));
  // 6. glass and parts (by name; by size and position when the names say nothing)
  const glass = meshes.filter((m, i) => !wheelSet.has(i) && (NAME.glass.test(nameOf(m, src)) || (m.material && !Array.isArray(m.material) && m.material.transparent && m.material.opacity < 0.85 && !NAME.lamp.test(nameOf(m, src))))); glass.forEach(g => { g.userData.noDent = true; }); report.glass = glass.length;
  const isWheelMesh = o => { let hit = false; o.traverse(x => { if (x.isMesh && wheelSet.has(meshes.indexOf(x))) hit = true; }); return hit; }, meshCount = o => { let n = 0; o.traverse(x => { if (x.isMesh) n++; }); return n; }, partsFound = [], claimed = new Set();
  const take = (node, kind) => { if (claimed.has(node)) return; if ((report.parts[kind] || 0) >= CAP[kind]) return; if (isWheelMesh(node) || !meshCount(node) || (meshes.length > 3 && meshCount(node) > meshes.length * 0.5)) return; if (node.isMesh && glass.includes(node)) return; node.traverse(x => claimed.add(x)); partsFound.push({ node, kind }); report.parts[kind] = (report.parts[kind] || 0) + 1; };
  src.traverse(o => { if (o === src || claimed.has(o)) return; for (const kind of Object.keys(CAP)) if (NAME[kind].test(o.name || '')) { take(o, kind); break; } });
  if (!partsFound.length) {   // size and position guess for unnamed models: bumpers at the ends, a bonnet on top at the front, mirrors at the sides
    meshes.forEach((m, i) => { if (wheelSet.has(i) || glass.includes(m) || claimed.has(m)) return; const bb = bm[i].clone().translate(dv), z = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), hh = bb.max.y - GROUND;
      if (z.x > W * 0.55 && z.z < L * 0.2 && z.y < H * 0.45 && hh < H * 0.6 && (bb.max.z > body.max.z - L * 0.14 || bb.min.z < body.min.z + L * 0.14)) take(m, 'bumper');
      else if (z.x > W * 0.45 && z.z > L * 0.14 && z.y < H * 0.22 && c.z > L * 0.12 && bb.min.y - GROUND > H * 0.35) take(m, 'hood');
      else if (Math.max(z.x, z.y, z.z) < 0.34 && Math.abs(c.x) > W * 0.42 && hh > H * 0.45 && hh < H * 0.85) take(m, 'mirror'); });
    if (Object.keys(report.parts).length) report.notes.push('Parts were guessed from size and position, since the names said nothing.');
  }
  const parts = [], doors = []; let hoodWrap = null;
  for (const { node, kind } of partsFound) {
    const bb = boxOf(node), c = bb.getCenter(new THREE.Vector3()), at = c.clone(); if (kind === 'hood') at.set(c.x, bb.max.y - 0.03, bb.min.z); else if (kind === 'door') at.set(Math.sign(c.x || 1) * Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)), c.y, bb.max.z);
    const wrap = new THREE.Group(); wrap.position.copy(at); root.add(wrap); wrap.updateMatrixWorld(true); wrap.attach(node); parts.push({ obj: wrap, kind });
    if (kind === 'door') doors.push({ pivot: wrap, side: Math.sign(c.x) || 1, open: 0, target: 0, hang: 0 }); if (kind === 'hood') hoodWrap = wrap;
  }
  // 7. what damage may dent: everything that is not a wheel or glass
  const dent = meshes.filter((m, i) => !wheelSet.has(i) && !glass.includes(m)); root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const mass = opts.mass || clamp(Math.round(1000 * Math.pow(Math.max(0.3, L * W * H / 5.6), 0.9) / 10) * 10, 500, 6000);
  const def = { name: opts.name || 'Your vehicle', custom: true, L, W, H, wb: Math.max(...zs) - Math.min(...zs), track: Math.max(...wheels.map(w => w.c.x)) - Math.min(...wheels.map(w => w.c.x)), wr, belt: H * 0.66, cabin: [-L * 0.2, L * 0.17], mass, drive: opts.drive || 'rwd', power: opts.power ?? 1, top: opts.top || 55, steer: 0.5, grip: opts.grip ?? 1, stiff: 22, damp: 2.0, color: '#888888' };
  const seatZ = (def.cabin[0] + def.cabin[1]) / 2, hl = body.max.z - 0.1, lamps = []; meshes.forEach(m => { if (NAME.lamp.test(nameOf(m, src)) && m.material && !Array.isArray(m.material) && m.material.emissive) { m.material = m.material.clone(); lamps.push({ m, head: !/tail|brake|rear/i.test(nameOf(m, src)) }); } });
  const model = {
    root, body: root, paint: null, glass: null, wheels: wheelObjs, doors, dentMeshes: dent, glassMeshes: glass, hood: { pivot: hoodWrap, hang: 0 }, hoodHinge: null, lights: { heads: [], tails: [] }, dims: def, seats: [], parts,
    anchors: { seat: [-0.4, def.belt - 0.9 + GROUND + 0.6, seatZ], doorD: [-(W / 2 + 0.55), GROUND + 0.9, seatZ], doorP: [W / 2 + 0.55, GROUND + 0.9, seatZ], exitD: [-(W / 2 + 0.95), GROUND, seatZ], exitP: [W / 2 + 0.95, GROUND, seatZ], headL: [-W * 0.33, GROUND + H * 0.45, hl], headR: [W * 0.33, GROUND + H * 0.45, hl] },
    setLamps(head, brake) { for (const l of lamps) l.m.material.emissiveIntensity = l.head ? (head ? 2.4 : 0.15) : (brake ? 3.2 : head ? 0.9 : 0.25); },
    setDoor(i, open) {
      const d = doors.find(d => d.side === (i ? 1 : -1)) || doors[i];
      if (d) d.target = open ? 1 : 0;
    },
    togglePanel(i) {
      const d = doors.find(d => d.side === (i ? 1 : -1)) || doors[i];
      if (i < 2 && d) this.setDoor(i,!d.target);
    },
    update(dt) { for (const d of doors) { d.open += (d.target - d.open) * (1 - Math.exp(-9 * dt)); d.pivot.rotation.y = -d.side * (d.open + d.hang * 0.55); } },
    dispose() { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); tyreMat.dispose(); rimMat.dispose(); },
  };
  root.userData = { wheels: pivots, profile: 'custom', model }; report.dims = { L, W, H, wr, mass }; return { def, model, report };
}

export async function parseVehicleFile(file) {
  const buf = await file.arrayBuffer(); return parseVehicleBuffer(buf);
}
export async function parseVehicleBuffer(buf) { const g = await new GLTFLoader().parseAsync(buf, ''); return g.scene; }

const CSS = `.vr-note{font-size:12px;opacity:.7;margin:4px 0 8px;line-height:1.35}.vr-seg{display:flex;gap:6px;margin:6px 0}.vr-seg button{flex:1}.vr-seg button.on{background:rgba(255,255,255,.22)}`;

// ---- lab integration: an "Add your own" button, drag-and-drop, and the setup panel ----
export function createRig(app, lab) {
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rig = { src: null, name: '', car: null, settings: { mass: 0, drive: 'rwd', length: 0, power: 1, grip: 1, flip: false }, report: null, panel: null }; lab.rig = rig;
  rig.use = (obj, name = 'Your vehicle', fresh = true) => { rig.src = obj; rig.name = name; if (fresh) Object.assign(rig.settings, { mass: 0, drive: 'rwd', length: 0, power: 1, grip: 1, flip: false }); return rig.spawn(); };
  rig.spawn = () => {
    if (!rig.src) return null; const old = rig.car, at = old && lab.cars.includes(old) ? old.labSpawn : null; if (at) lab.remove(old);
    const r = rigVehicle(rig.src, { ...rig.settings, mass: rig.settings.mass || undefined, length: rig.settings.length || undefined, name: rig.name }); const car = lab.spawn('custom', { def: r.def, model: r.model, name: rig.name, ...(at ? { x: at.x, z: at.z, yaw: at.yaw } : {}) });
    rig.car = car; rig.report = r.report; lab.drive(car); rig.show(); return car;
  };
  rig.load = async file => { try { const obj = await parseVehicleFile(file); return rig.use(obj, file.name.replace(/\.[^.]+$/, '')); } catch (e) { rig.lastError = e; rig.error('Could not read ' + file.name + ': ' + (e && e.message || e) + '. Use a .glb file.'); return null; } };
  rig.error = msg => { rig.show(); rig.panel.innerHTML = ''; rig.panel.append(el('h4', '', 'Your vehicle'), el('div', 'vr-note', msg)); };
  rig.show = () => {
    if (!lab.root) return; if (!document.getElementById('vr-css')) { const s = el('style'); s.id = 'vr-css'; s.textContent = CSS; document.head.appendChild(s); }
    if (!rig.panel || !rig.panel.isConnected) { rig.panel = el('div', 'vl-sheet on'); lab.root.appendChild(rig.panel); } const P = rig.panel, R = rig.report, S = rig.settings; P.innerHTML = ''; P.classList.add('on');
    P.appendChild(el('h4', '', rig.name || 'Your vehicle')); if (R) {
      const parts = Object.entries(R.parts).map(([k, n]) => n + ' ' + k + (n > 1 ? 's' : '')).join(', ') || 'none found';
      P.appendChild(el('div', 'vr-note', `Wheels: ${{ named: 'found by name', shape: 'found by shape', generic: 'added (not found in the model)' }[R.wheels]}. Parts that can break off: ${parts}. Glass: ${R.glass}. ${R.dims.L.toFixed(1)} m long, ${Math.round(R.dims.mass)} kg.`)); for (const n of R.notes) P.appendChild(el('div', 'vr-note', n)); }
    const seg = el('div', 'vr-seg'); for (const d of ['rwd', 'fwd', 'awd']) { const b = el('button', S.drive === d ? 'on' : '', d.toUpperCase()); b.onclick = () => { S.drive = d; rig.spawn(); }; seg.appendChild(b); } P.appendChild(seg);
    const sl = (label, key, lo, hi, st, fmt) => { const w = el('div', 'vl-sl'), l = el('label', '', label), i = el('input'), o = el('output'); i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = S[key] || (R && key === 'mass' ? R.dims.mass : R && key === 'length' ? R.dims.L : lo); o.textContent = fmt(+i.value); i.oninput = () => { o.textContent = fmt(+i.value); }; i.onchange = () => { S[key] = +i.value; rig.spawn(); }; w.append(l, i, o); P.appendChild(w); };
    sl('Mass', 'mass', 500, 6000, 50, v => Math.round(v) + ' kg'); sl('Length', 'length', 2.5, 8, 0.1, v => v.toFixed(1) + ' m'); sl('Power', 'power', 0.4, 2, 0.05, v => v.toFixed(2)); sl('Grip', 'grip', 0.6, 1.4, 0.05, v => v.toFixed(2));
    const row = el('div', 'vl-row'), fl = el('button', '', 'Flip direction'), cl = el('button', '', 'Close'); fl.onclick = () => { S.flip = !S.flip; rig.spawn(); }; cl.onclick = () => P.classList.remove('on'); row.append(fl, cl); P.appendChild(row);
  };
  // "Add your own" button in the Cars sheet, plus dropping a file anywhere on the lab
  const inp = el('input'); inp.type = 'file'; inp.accept = '.glb,.gltf,model/gltf-binary'; inp.style.display = 'none'; inp.onchange = () => { if (inp.files[0]) rig.load(inp.files[0]); inp.value = ''; };
  lab.addButtons = lab.addButtons || []; lab.addButtons.push(() => { const b = el('button', '', 'Add your own…'); b.onclick = () => inp.click(); return b; });
  addEventListener('dragover', e => { if (lab.active && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { if (!lab.active || !e.dataTransfer || !e.dataTransfer.files.length) return; const f = e.dataTransfer.files[0]; if (/\.(glb|gltf)$/i.test(f.name)) { e.preventDefault(); rig.load(f); } });
  return rig;
}
