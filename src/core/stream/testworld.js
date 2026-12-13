// A synthetic streamed city used to exercise (and prove) the streaming systems: a plateau of sectors, each with ground, towers, mid-rise buildings with detailed facades, a few
// bridges and cranes, parked cars and pedestrians. The same world builds in two modes: STREAMED (this file as a provider) and EAGER (every sector fully built up front, no
// unloading: how a naive loader behaves), which is the "before" in the benchmark.
//   node-free: needs three.js and (for colliders) the Rapier world on app.phys
import * as THREE from 'three';
import { mergeBoxes, proxyMaterial } from './proxy.js';
import { fadeClone, setFade } from './fadeshader.js';
import { PRIO } from './pools.js';
export const TEST_GROUND_Y = 40;   // the plateau sits well above Core's own terrain, so falling through unbuilt ground is a real fall
const hash = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function sectorContent(sx, sz, size = 64) {
  const R = (k) => hash(sx, sz, k), boxes = [], big = [], x0 = sx * size, z0 = sz * size, road = 9;   // 9 m roads along the sector edges
  const n = 3 + Math.floor(R(1) * 4), lot = (size - 2 * road) / 3;
  for (let i = 0; i < n; i++) {
    const gi = i % 3, gj = Math.floor(i / 3) % 3, cx = x0 + road + lot * (gi + 0.5), cz = z0 + road + lot * (gj + 0.5), w = lot * (0.55 + R(10 + i) * 0.3), d = lot * (0.55 + R(20 + i) * 0.3), tall = R(30 + i) < 0.28, h = tall ? 40 + R(40 + i) * 90 : 8 + R(40 + i) * 22;
    const b = { x: cx, z: cz, w, d, h, floors: Math.max(2, Math.round(h / 3.2)), color: new THREE.Color().setHSL(0.08 + R(50 + i) * 0.1, 0.07, 0.45 + R(60 + i) * 0.25).getHex(), big: tall }; boxes.push(b); if (tall) big.push(b);
  }
  const bridge = R(70) < 0.18 ? { x: x0 + size / 2, z: z0 + size / 2, w: size * 0.95, d: 5, h: 2, y: 14, color: 0x9aa0a6 } : null, crane = R(80) < 0.12 ? { x: x0 + 10, z: z0 + size - 10, w: 1.6, d: 1.6, h: 70, color: 0xd9a21b } : null;
  const cars = [], peds = [], types = ['coupe', 'compact', 'utility', 'taxi', 'police', 'van', 'truck', 'bus'];
  for (let i = 0; i < 2 + Math.floor(R(90) * 3); i++) cars.push({ x: x0 + 4.5 + R(100 + i) * (size - 9), z: z0 + (i % 2 ? 3 : size - 3), type: types[Math.floor(R(110 + i) * types.length)], yaw: i % 2 ? 0 : Math.PI });
  for (let i = 0; i < 3 + Math.floor(R(120) * 4); i++) peds.push({ x: x0 + 5 + R(130 + i) * (size - 10), z: z0 + 4 + R(140 + i) * (size - 8), variant: Math.floor(R(150 + i) * 12) });
  return { boxes, big, bridge, crane, cars, peds };
}
// facade detail: floors x columns of window frames + ledges, as extra boxes; this is what makes the full model cost real triangles, memory and build time
function facade(b, ground) {
  const out = [], fl = b.floors, cols = Math.max(2, Math.round(b.w / 3)), colsD = Math.max(2, Math.round(b.d / 3));
  out.push({ x: b.x, y: ground, z: b.z, w: b.w, d: b.d, h: b.h, color: b.color });
  for (let f = 1; f < fl; f++) { const y = ground + f * (b.h / fl); out.push({ x: b.x, y, z: b.z, w: b.w + 0.5, d: b.d + 0.5, h: 0.25, color: 0xc9c4ba }); }
  for (let f = 0; f < fl; f++) { const y = ground + f * (b.h / fl) + 0.8; for (let c = 0; c < cols; c++) { const px = b.x - b.w / 2 + (c + 0.5) * b.w / cols; out.push({ x: px, y, z: b.z + b.d / 2 + 0.02, w: 1.1, d: 0.12, h: 1.5, color: 0x2b3a4a }, { x: px, y, z: b.z - b.d / 2 - 0.02, w: 1.1, d: 0.12, h: 1.5, color: 0x2b3a4a }); } for (let c = 0; c < colsD; c++) { const pz = b.z - b.d / 2 + (c + 0.5) * b.d / colsD; out.push({ x: b.x + b.w / 2 + 0.02, y, z: pz, w: 0.12, d: 1.1, h: 1.5, color: 0x2b3a4a }, { x: b.x - b.w / 2 - 0.02, y, z: pz, w: 0.12, d: 1.1, h: 1.5, color: 0x2b3a4a }); } }
  return out;
}
function windowTexture(seed) {   // a small per-sector atlas: real texture memory per sector, freed on unload
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(128, 128) : Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
  g.fillStyle = '#888'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = hash(seed, x * 8 + y) > 0.35 ? '#c8d6e0' : '#3a4654'; g.fillRect(x * 16 + 3, y * 16 + 3, 10, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function carGeometry(type) { const dims = { coupe: [4.4, 1.3], compact: [3.6, 1.45], utility: [4.8, 1.8], taxi: [4.5, 1.45], police: [4.7, 1.5], van: [5.2, 2.1], truck: [7.5, 3], bus: [11, 3.1] }[type] || [4.5, 1.5]; return mergeBoxes([{ x: 0, y: 0.35, z: 0, w: 1.9, d: dims[0], h: dims[1] * 0.55, color: 0xffffff }, { x: 0, y: 0.35 + dims[1] * 0.55, z: -0.2, w: 1.7, d: dims[0] * 0.5, h: dims[1] * 0.4, color: 0xdde6ee }]); }
const CAR_COL = { coupe: 0x9c2a2a, compact: 0x2b4f7a, utility: 0x3d5a3a, taxi: 0xd8b21b, police: 0x1a1d22, van: 0xc9c9c9, truck: 0x8a6d3b, bus: 0xd8d2c4 };

export function createTestWorld(app, { extent = 1536, size = 64, eager = false, density = 1 } = {}) {
  const half = extent / 2, S = app.streaming, G = TEST_GROUND_Y, phys = app.phys, R = phys && phys.ready ? phys.R : null;
  const carMat = new THREE.MeshLambertMaterial({ vertexColors: true }), pedGeo = new THREE.CapsuleGeometry(0.3, 1.1, 2, 6), pedMats = Array.from({ length: 12 }, (_, i) => new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(i / 12, 0.4, 0.5) })); carMat.userData.shared = true; pedGeo.userData.shared = true; pedMats.forEach(m => { m.userData.shared = true; });
  const world = { id: eager ? 'testworld-eager' : 'testworld', size, bounds: [-half, -half, half, half], colliderFloor: true, voidDepth: 6, noFade: eager, ground: () => G, extent, groundY: G };
  // shared car "models": loaded when a type becomes resident, freed when it is evicted
  const carModel = type => ({ geometry: Object.assign(carGeometry(type), { userData: { shared: true } }), dispose() { this.geometry.dispose(); } });
  if (S) { S.pools.cars.load = t => carModel(t); S.pools.cars.unload = (t, d) => d && d.dispose(); S.pools.cars.slots = 4; S.pools.peds.slots = 6; }
  const meshes = { cars: [], peds: [] };
  const buildProxy = (sx, sz) => {
    const c = sectorContent(sx, sz, size), list = c.big.map(b => ({ x: b.x, y: G, z: b.z, w: b.w, d: b.d, h: b.h, color: b.color })); if (c.bridge) list.push({ ...c.bridge, y: G + c.bridge.y }); if (c.crane) list.push({ ...c.crane, y: G });
    list.push({ x: sx * size + size / 2, y: G - 1, z: sz * size + size / 2, w: size, d: size, h: 1, color: 0x6b6f66 });   // the ground itself, one slab
    const geo = mergeBoxes(list, { inset: 0.15 }), mat = fadeClone(proxyMaterial(), true), m = new THREE.Mesh(geo, mat); m.frustumCulled = true; m.name = 'proxy:' + sx + ',' + sz; m.matrixAutoUpdate = false; m.updateMatrix();
    return { obj: m, setFade: f => setFade(mat, f), dispose() { mat.dispose(); } };
  };
  function* buildFull(sx, sz, done) {
    const c = sectorContent(sx, sz, size), grp = new THREE.Group(), cols = []; grp.name = 'sector:' + sx + ',' + sz; grp.visible = false;
    const tex = windowTexture(sx * 131 + sz), mat = fadable_(new THREE.MeshLambertMaterial({ vertexColors: true, map: tex })), mats = [mat];
    const parts = []; for (const b of c.boxes) { for (const p of facade(b, G)) parts.push(p); if (R) cols.push(phys.addStatic(R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setTranslation(b.x, G + b.h / 2, b.z))); yield; }
    if (c.bridge) parts.push({ ...c.bridge, y: G + c.bridge.y }); if (c.crane) parts.push({ ...c.crane, y: G });
    const bg = mergeBoxes(parts), uv = new Float32Array(bg.attributes.position.count * 2); for (let i = 0; i < uv.length; i += 2) { uv[i] = hash(i, sx) * 0.5; uv[i + 1] = hash(i, sz) * 0.5; } bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); yield;
    const bm = new THREE.Mesh(bg, mat); bm.castShadow = false; grp.add(bm);
    const gm = fadable_(new THREE.MeshLambertMaterial({ color: 0x6b6f66 })); mats.push(gm); { const gp = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), gm); gp.position.set(sx * size + size / 2, G, sz * size + size / 2); grp.add(gp); } yield;
    if (R) cols.push(phys.addStatic(R.ColliderDesc.cuboid(size / 2, 1, size / 2).setTranslation(sx * size + size / 2, G - 1, sz * size + size / 2).setFriction(0.9)));
    // cars and pedestrians come from pools: model types are resident in a few slots, meshes are reused
    const used = [];
    for (const car of c.cars) { const prio = car.type === 'police' ? PRIO.police : car.type === 'taxi' ? PRIO.taxi : PRIO.parked, t = S ? S.pools.cars.use(car.type, prio) : car.type, d = S ? S.pools.cars.data(t) : carModel(t); if (!d) continue;
      const m = acquire(meshes.cars, () => new THREE.Mesh(d.geometry, carMat)); m.geometry = d.geometry; m.position.set(car.x, G + 0.05, car.z); m.rotation.y = car.yaw; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.pooled = true; m.userData.type = t; m.visible = true; grp.add(m); used.push(['cars', m, t]); yield; }
    for (const p of c.peds) { const m = acquire(meshes.peds, () => new THREE.Mesh(pedGeo, pedMats[0])); m.material = pedMats[p.variant % 12]; m.position.set(p.x, G + 0.9, p.z); m.updateMatrix(); m.matrixAutoUpdate = false; m.userData.pooled = true; m.visible = true; grp.add(m); used.push(['peds', m]); }
    done({ obj: grp, setFade: f => { for (const m of mats) setFade(m, f); }, dispose() { for (const col of cols) { try { phys.world.removeCollider(col, false); } catch (e) { /* gone */ } } for (const [kind, m, t] of used) { m.removeFromParent(); m.visible = false; meshes[kind].push(m); if (kind === 'cars' && S) S.pools.cars.release(t); } used.length = 0; }, tex });
  }
  function fadable_(m) { return fadeClone(m); }
  function acquire(pool, make) { let m = pool.find(x => !x.parent && !x.visible); if (m) { pool.splice(pool.indexOf(m), 1); world.reused = (world.reused || 0) + 1; return m; } world.created = (world.created || 0) + 1; return make(); }
  world.buildProxy = eager ? null : buildProxy;
  world.buildFull = buildFull;
  // pooled meshes must not be disposed with the sector (their geometry/material belongs to the pool): mark them shared
  world.meshes = meshes;
  // compile every shader variant the sectors use once, now, so the first real sector does not cost a 100 ms+ (software GL: seconds) compile in the middle of a frame
  world.onAttach = () => {
    try {
      const g = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1), ms = [fadeClone(new THREE.MeshLambertMaterial({ vertexColors: true, map: windowTexture(1) })), fadeClone(new THREE.MeshLambertMaterial({ color: 0x6b6f66 })), fadeClone(proxyMaterial(), true), carMat, pedMats[0]];
      for (const m of ms) { const o = new THREE.Mesh(geo, m); o.position.copy(app.camera.position); g.add(o); } if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
      app.scene.add(g); app.renderer.compile(app.scene, app.camera); app.scene.remove(g); geo.dispose(); for (const m of ms) { if (m.map) m.map.dispose(); if (m !== carMat && m !== pedMats[0]) m.dispose(); }
    } catch (e) { console.warn('stream warm-up skipped: ' + e.message); }
  };
  world.onDetach = () => { carMat.dispose(); pedGeo.dispose(); pedMats.forEach(m => m.dispose()); };
    return world;
}
