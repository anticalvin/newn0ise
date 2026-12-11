// The generated city as a streaming world. The city is small (about 250 m) and its colliders and entities live in one scene, so nothing is unloaded here; what streaming adds is
// LEVEL OF DETAIL with a fade: sectors beyond the cull distance keep only their tall buildings as one merged impostor (so the skyline stays), and the real merged chunks dither in
// over the impostor as you approach (and out as you leave), instead of popping at the cull distance. citycull.js hands the per-cell hard cull over to this (`cull.ext`).
import * as THREE from 'three';
import { mergeBoxes, proxyMaterial } from './proxy.js';
import { fadeClone, setFade } from './fadeshader.js';
const CELL = 48, BAND = 18;   // the fade happens over this many metres inside the cull distance
export function createCityWorld(app, cull) {
  const plan = app.cityPlan, T = app.terrain, half = plan ? Math.max(...plan.lines.map(l => Math.abs(l.pos))) + 40 : 160, cells = new Map(), key = (cx, cz) => cx + ',' + cz;
  const world = { id: 'city', size: CELL, bounds: [-half - CELL, -half - CELL, half + CELL, half + CELL], colliderFloor: false, ground: (x, z) => T.hAt(x, z), voidDepth: 25, noFade: true };
  const byCell = new Map();   // parcels grouped per sector
  if (plan) for (const b of plan.blocks) for (const p of b.parcels) { if (p.kind !== 'building' || p.h < 9) continue; const k = key(Math.floor(p.cx / CELL), Math.floor(p.cz / CELL)); (byCell.get(k) || byCell.set(k, []).get(k)).push(p); }
  world.buildProxy = (sx, sz) => {
    const list = byCell.get(key(sx, sz)); if (!list) return null; const boxes = list.map(p => ({ x: p.cx, y: T.hAt(p.cx, p.cz), z: p.cz, w: p.w, d: p.d, h: p.h, yaw: p.yaw && p.yaw % Math.PI ? p.yaw : 0, color: 0x8d9097 }));
    const mat = fadeClone(proxyMaterial(), true), m = new THREE.Mesh(mergeBoxes(boxes, { inset: 0.25 }), mat); m.name = 'cityproxy:' + sx + ',' + sz; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false;
    return { obj: m, setFade: f => setFade(mat, f), dispose() { mat.dispose(); } };
  };
  // chunks: one fadable material clone each (used only while a chunk is mid-fade: a discard in the shader costs early-z on tile GPUs), indexed by cell
  const chunks = cull.batch ? cull.batch.chunks : []; const cellOf = k => key(Math.floor(k.c.x / CELL), Math.floor(k.c.z / CELL));
  for (const k of chunks) { k.m0 = k.im.material; k.mF = fadeClone(k.m0); k.cell = cellOf(k); (cells.get(k.cell) || cells.set(k.cell, []).get(k.cell)).push(k); }
  let n = 0;
  world.tick = (S, dt) => {
    if (++n % 2) return; const c = app.camera.position, far = cull.far; let hid = 0;
    for (const k of chunks) { const d = Math.hypot(k.c.x - c.x, k.c.z - c.z) - k.r, f = Math.max(0, Math.min(1, (far - d) / BAND)); const m = f >= 1 ? k.m0 : k.mF; if (k.im.material !== m) k.im.material = m; if (f < 1) setFade(m, f); const v = f > 0; if (k.im.visible !== v) k.im.visible = v; if (!v) hid++; k.f = f; }
    cull.hid = hid;
    for (const [cell, list] of cells) { let f = 0; for (const k of list) if (k.f > f) f = k.f; const s = S.sectors.get(cell); if (!s) continue; s.f = f; s.fullReady = true; if (s.proxy) { s.proxy.setFade(f); s.proxy.obj.visible = f < 1; } }
  };
  world.onDetach = () => { for (const k of chunks) { if (k.mF) { k.im.material = k.m0; k.mF.dispose(); k.mF = null; } } };
  world.chunkMaterialsFaded = chunks.length;
  return world;
}
