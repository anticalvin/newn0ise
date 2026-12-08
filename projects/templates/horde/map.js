// The Horde map: a walled yard around a concrete house. Data first (boxes, gates, spawn points, buy spots), then the static meshes built from it,
// then collision, bullet raycasts and the navigation grid, all from the same box list so what you see is what blocks you.
// Units are metres. +x east, -z north. Yaw 0 faces -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NavGrid } from '../../../src/core/navgrid.js';

export const BOUNDS = { minX: -24, maxX: 24, minZ: -18, maxZ: 18 };
const T = 0.5, WH = 3.2;      // wall thickness and height
export function buildLayout() {
  const boxes = [], gates = [], push = (b) => { boxes.push({ y0: 0, y1: WH, collide: true, kind: 'wall', ...b }); return b; };
  // perimeter
  push({ x: 0, z: -18, hx: 24.4, hz: 0.4, y1: 3.4 }); push({ x: 0, z: 18, hx: 24.4, hz: 0.4, y1: 3.4 }); push({ x: -24, z: 0, hx: 0.4, hz: 18, y1: 3.4 }); push({ x: 24, z: 0, hx: 0.4, hz: 18, y1: 3.4 });
  // the house: x -10..10, z -6..6. Wall run with openings (windows) cut out of it.
  const run = (axis, fixed, a, b, openings, out) => {   // axis 'x': the wall runs along x at z=fixed
    let cur = a; for (const o of openings) {
      const lo = o - 1, hi = o + 1;
      if (lo > cur) { const c = (cur + lo) / 2, h = (lo - cur) / 2; push(axis === 'x' ? { x: c, z: fixed, hx: h, hz: T / 2 } : { x: fixed, z: c, hx: T / 2, hz: h }); }
      // lintel above and sill below the opening: visual only (the gate blocks the opening itself)
      push(axis === 'x' ? { x: o, z: fixed, hx: 1, hz: T / 2, y0: 2.2, kind: 'lintel', collide: false } : { x: fixed, z: o, hx: T / 2, hz: 1, y0: 2.2, kind: 'lintel', collide: false });
      push(axis === 'x' ? { x: o, z: fixed, hx: 1, hz: T / 2, y1: 0.9, kind: 'sill', collide: false } : { x: fixed, z: o, hx: T / 2, hz: 1, y1: 0.9, kind: 'sill', collide: false });
      gates.push({ id: out + gates.length, x: axis === 'x' ? o : fixed, z: axis === 'x' ? fixed : o, w: 2, axis, nx: out === 'N' ? 0 : out === 'S' ? 0 : out === 'W' ? -1 : 1, nz: out === 'N' ? -1 : out === 'S' ? 1 : 0, boards: 6, max: 6 });
      cur = hi;
    }
    if (b > cur) { const c = (cur + b) / 2, h = (b - cur) / 2; push(axis === 'x' ? { x: c, z: fixed, hx: h, hz: T / 2 } : { x: fixed, z: c, hx: T / 2, hz: h }); }
  };
  run('x', -6, -10.25, 10.25, [-6, 6], 'N'); run('x', 6, -10.25, 10.25, [-6, 6], 'S'); run('z', -10, -6, 6, [0], 'W'); run('z', 10, -6, 6, [0], 'E');
  // inside: two pillars and a few crates; outside: low cover and tall props
  push({ x: -3.2, z: -1.6, hx: 0.3, hz: 0.3, kind: 'pillar' }); push({ x: 3.2, z: 1.6, hx: 0.3, hz: 0.3, kind: 'pillar' });
  push({ x: -8.2, z: 4.4, hx: 0.7, hz: 0.5, y1: 1.0, kind: 'low' }); push({ x: 8.3, z: -4.2, hx: 0.5, hz: 0.7, y1: 1.0, kind: 'low' });
  for (const [x, z, hx, hz] of [[-15, -8, 1.8, 0.4], [-14.2, -7.2, 0.4, 1.2], [14, -10, 2, 0.4], [-14, 10, 0.4, 1.8], [15, 9, 1.6, 0.4], [0, -12.5, 1.2, 0.4], [0, 12.6, 1.2, 0.4], [-19, 3, 0.5, 0.5], [19, -3, 0.5, 0.5]]) push({ x, z, hx, hz, y1: 1.05, kind: 'low' });
  for (const [x, z] of [[-7, -11], [8, 12], [-20, -12], [20, 12]]) push({ x, z, hx: 0.55, hz: 0.55, y1: 2.4, kind: 'prop' });
  return {
    boxes, gates,
    spawns: [[-21, -15], [0, -15.5], [21, -15], [-22, 0], [22, 0], [-21, 15], [0, 15.5], [21, 15]],
    player: { x: 0, z: 3, yaw: 0 },
    lamps: [[-6, -3, 2.9], [6, 3, 2.9], [0, 0, 2.9]],
    buys: [{ id: 'smg', weapon: 'smg', cost: 800, x: -6.4, z: -5.72, nx: 0, nz: 1 }, { id: 'rifle', weapon: 'rifle', cost: 1200, x: 6.4, z: 5.72, nx: 0, nz: -1 }, { id: 'shotgun', weapon: 'shotgun', cost: 1000, x: -9.72, z: -3.4, nx: 1, nz: 0 }],
    box: { x: 9.2, z: 2.6, cost: 950, nx: -1, nz: 0 },
  };
}

// ---------- textures ----------
function canvasTex(size, paint, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); paint(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function noise(g, s, base, amp, n = 3500) { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const v = (Math.random() - 0.5) * amp; g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 255})`; const w = 1 + Math.random() * 3; g.fillRect(Math.random() * s, Math.random() * s, w, w); } }
export function makeTextures() {
  return {
    concrete: canvasTex(256, (g, s) => { noise(g, s, '#6e6c68', 70, 5000); g.strokeStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 7; i++) { g.beginPath(); const x = Math.random() * s; g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 30, s); g.stroke(); } }),
    floor: canvasTex(256, (g, s) => { noise(g, s, '#4a4743', 50, 4000); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); g.strokeRect(s / 2, 0, 0, s); g.strokeRect(0, s / 2, s, 0); }),
    ground: canvasTex(512, (g, s) => { noise(g, s, '#3a3a34', 60, 9000); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,24,12,${Math.random() * 0.18})`; g.beginPath(); g.arc(Math.random() * s, Math.random() * s, 6 + Math.random() * 26, 0, 7); g.fill(); } }),
    wood: canvasTex(128, (g, s) => { noise(g, s, '#6a4e32', 40, 900); g.strokeStyle = 'rgba(30,18,8,.5)'; for (let i = 0; i < 9; i++) { const y = Math.random() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + (Math.random() - 0.5) * 8); g.stroke(); } }),
  };
}

function boxGeo(b) {
  const w = b.hx * 2, h = b.y1 - b.y0, d = b.hz * 2, g = new THREE.BoxGeometry(w, h, d); g.translate(b.x, (b.y0 + b.y1) / 2, b.z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); if (ax > 0.5) uv.setXY(i, p.getZ(i) / 2, p.getY(i) / 2); else if (ay > 0.5) uv.setXY(i, p.getX(i) / 2, p.getZ(i) / 2); else uv.setXY(i, p.getX(i) / 2, p.getY(i) / 2); }
  return g;
}

export class HordeMap {
  constructor(opt = {}) {
    this.L = buildLayout(); this.group = new THREE.Group(); this.group.name = 'hordeMap'; this.tex = null; this.opt = opt;
    this.colliders = this.L.boxes.filter(b => b.collide); this.gates = this.L.gates;
    // navigation: walls grown by the zombie radius, windows opened as costly gates
    this.nav = new NavGrid(BOUNDS.minX, BOUNDS.minZ, BOUNDS.maxX, BOUNDS.maxZ, 0.5);
    for (const b of this.colliders) this.nav.addBox(b.x, b.z, b.hx, b.hz, 0.38);
    for (const g of this.gates) { const hx = g.axis === 'x' ? 1 : 0.55, hz = g.axis === 'x' ? 0.55 : 1; this.nav.openBox(g.x, g.z, hx, hz, 5); g.spotOut = { x: g.x + g.nx * 0.95, z: g.z + g.nz * 0.95 }; g.spotIn = { x: g.x - g.nx * 0.8, z: g.z - g.nz * 0.8 }; g.hold = 0; g.flash = 0; }
    this.boxList = this.L.boxes;
    if (typeof document !== 'undefined') this.build();
  }
  build() {
    const tex = this.tex = makeTextures(), G = this.group, mats = {
      wall: new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.95, color: 0xb9b6b0 }), trim: new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.9, color: 0x6f6d69 }),
      low: new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.95, color: 0x8a8782 }), prop: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.85, color: 0x9a7a52 }),
      floor: new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.8, color: 0xffffff }), ground: new THREE.MeshStandardMaterial({ map: tex.ground, roughness: 1, color: 0xffffff }),
    };
    this.mats = mats; const groups = { wall: [], trim: [], low: [], prop: [] };
    for (const b of this.L.boxes) groups[b.kind === 'low' ? 'low' : b.kind === 'prop' ? 'prop' : b.kind === 'lintel' || b.kind === 'sill' ? 'trim' : 'wall'].push(boxGeo(b));
    for (const [k, gs] of Object.entries(groups)) if (gs.length) { const m = new THREE.Mesh(mergeGeometries(gs), mats[k]); m.castShadow = k !== 'trim'; m.receiveShadow = true; m.name = 'map.' + k; G.add(m); }
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mats.ground); gnd.rotation.x = -Math.PI / 2; gnd.receiveShadow = true; tex.ground.repeat.set(28, 28); G.add(gnd); this.ground = gnd;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), mats.floor); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; tex.floor.repeat.set(10, 6); fl.receiveShadow = true; G.add(fl);
    // ceiling inside so the house reads as a room from the yard
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(20.5, 12.5), mats.trim); ce.rotation.x = Math.PI / 2; ce.position.y = WH; G.add(ce);
    // boards: one instanced mesh, 6 planks per gate; a plank is shown while its index is below the gate's board count
    const plank = new THREE.BoxGeometry(2.1, 0.2, 0.07), pm = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.9, color: 0xb59468 });
    this.planks = new THREE.InstancedMesh(plank, pm, this.gates.length * 6); this.planks.castShadow = true; this.planks.frustumCulled = false; G.add(this.planks);
    this.plankSeed = this.gates.map((g, gi) => Array.from({ length: 6 }, (_, k) => ({ rz: (Math.sin(gi * 7.3 + k * 2.1)) * 0.07, dy: Math.sin(gi * 3.1 + k * 5.7) * 0.015, ox: Math.sin(gi + k * 1.7) * 0.06, fall: 0 })));
    this.refreshBoards();
    // lamp fittings (the lights themselves belong to the game, so they follow the quality preset)
    const bulb = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }); this.bulbs = [];
    for (const [x, z, y] of this.L.lamps) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), bulb.clone()); b.position.set(x, y, z); G.add(b); this.bulbs.push(b); const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), mats.trim); cord.position.set(x, y + 0.2, z); G.add(cord); }
  }
  refreshBoards(dt = 0) {
    if (!this.planks) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    this.gates.forEach((g, gi) => {
      for (let k = 0; k < 6; k++) {
        const sd = this.plankSeed[gi][k], on = k < g.boards; if (!on && sd.fall <= 0) { this.planks.setMatrixAt(gi * 6 + k, Z); continue; }
        if (!on) sd.fall = Math.max(0, sd.fall - dt * 2.4); else sd.fall = 1;
        const out = (on ? 1 : 0), f = 1 - sd.fall;   // a torn plank drops and spins away for a moment
        const y = 0.98 + k * 0.215 + sd.dy - (on ? 0 : f * 0.8), side = g.axis === 'x' ? 0 : Math.PI / 2;
        e.set(0, side, sd.rz + (on ? 0 : f * 1.2)); q.setFromEuler(e); p.set(g.x + g.nx * (T / 2 + 0.05) + (g.axis === 'x' ? sd.ox : 0), y, g.z + g.nz * (T / 2 + 0.05) + (g.axis === 'z' ? sd.ox : 0)); if (!on) p.addScaledVector(new THREE.Vector3(g.nx, 0, g.nz), f * 0.6);
        m.compose(p, q, s); this.planks.setMatrixAt(gi * 6 + k, out || sd.fall > 0 ? m : Z);
      }
    }); this.planks.instanceMatrix.needsUpdate = true;
  }
  // ---------- collision ----------
  // push a circle (x,z,r) out of every solid box. forPlayer: windows always block the player; zombies pass an open window (boards 0).
  resolve(p, r, forPlayer) {
    for (let it = 0; it < 2; it++) {
      for (const b of this.colliders) this._push(p, r, b);
      for (const g of this.gates) if (forPlayer || g.boards > 0) this._push(p, r, g.axis === 'x' ? { x: g.x, z: g.z, hx: 1.02, hz: 0.28 } : { x: g.x, z: g.z, hx: 0.28, hz: 1.02 });
      p.x = Math.min(BOUNDS.maxX - r, Math.max(BOUNDS.minX + r, p.x)); p.z = Math.min(BOUNDS.maxZ - r, Math.max(BOUNDS.minZ + r, p.z));
    }
  }
  _push(p, r, b) {
    const dx = p.x - b.x, dz = p.z - b.z, cx = Math.max(-b.hx, Math.min(b.hx, dx)), cz = Math.max(-b.hz, Math.min(b.hz, dz)), ex = dx - cx, ez = dz - cz, d2 = ex * ex + ez * ez;
    if (d2 >= r * r) return;
    if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += ex * k; p.z += ez * k; }
    else { const px = b.hx - Math.abs(dx), pz = b.hz - Math.abs(dz); if (px < pz) p.x += (dx >= 0 ? 1 : -1) * (px + r); else p.z += (dz >= 0 ? 1 : -1) * (pz + r); }
  }
  insideHouse(x, z) { return x > -9.75 && x < 9.75 && z > -5.75 && z < 5.75; }
  // nearest gate to a point (for zombies choosing where to tear boards) within `d`
  gateNear(x, z, d) { let best = null, bd = d; for (const g of this.gates) { const dd = Math.hypot(g.x - x, g.z - z); if (dd < bd) { bd = dd; best = g; } } return best; }
  // ray vs boxes: returns {t, nx, ny, nz} or null. Solid boxes, boarded gates (the plank band) and the ground.
  raycast(o, d, maxT = 200) {
    let bestT = maxT, nx = 0, ny = 0, nz = 0, hit = null;
    if (d.y < -1e-6) { const t = -o.y / d.y; if (t > 0 && t < bestT) { bestT = t; nx = 0; ny = 1; nz = 0; hit = 'ground'; } }
    const test = (x0, x1, y0, y1, z0, z1, tag) => {
      let tmin = 0, tmax = bestT, ax = 0, ay = 0, az = 0;
      const slab = (oo, dd, lo, hi, axis) => { if (Math.abs(dd) < 1e-9) return oo >= lo && oo <= hi; let t1 = (lo - oo) / dd, t2 = (hi - oo) / dd, s = -1; if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; } if (t1 > tmin) { tmin = t1; ax = ay = az = 0; if (axis === 0) ax = s; else if (axis === 1) ay = s; else az = s; } if (t2 < tmax) tmax = t2; return tmin <= tmax; };
      if (!slab(o.x, d.x, x0, x1, 0) || !slab(o.y, d.y, y0, y1, 1) || !slab(o.z, d.z, z0, z1, 2)) return; if (tmin > 0 && tmin < bestT) { bestT = tmin; nx = ax; ny = ay; nz = az; hit = tag; }
    };
    for (const b of this.colliders) test(b.x - b.hx, b.x + b.hx, b.y0, b.y1, b.z - b.hz, b.z + b.hz, b.kind);
    for (const b of this.boxList) if (!b.collide && b.kind === 'lintel') test(b.x - b.hx, b.x + b.hx, b.y0, b.y1, b.z - b.hz, b.z + b.hz, 'wall');
    for (const b of this.boxList) if (!b.collide && b.kind === 'sill') test(b.x - b.hx, b.x + b.hx, b.y0, b.y1, b.z - b.hz, b.z + b.hz, 'wall');
    for (const g of this.gates) if (g.boards > 0) { const hy0 = 0.9, hy1 = 0.9 + g.boards * 0.215 + 0.1; test(g.x - (g.axis === 'x' ? 1 : 0.1), g.x + (g.axis === 'x' ? 1 : 0.1), hy0, hy1, g.z - (g.axis === 'x' ? 0.1 : 1), g.z + (g.axis === 'x' ? 0.1 : 1), 'boards'); }
    return hit ? { t: bestT, nx, ny, nz, kind: hit } : null;
  }
  // camera collision: how far from `o` along unit `d` before a wall (for the third-person camera)
  rayDist(o, d, maxT) { const r = this.raycast(o, d, maxT); return r ? r.t : maxT; }
  // is a low cover box within reach in front of (x,z) facing (fx,fz)? returns the box and the outward normal or null
  coverAt(x, z, fx, fz, reach = 0.95) {
    for (const b of this.colliders) { if (b.kind !== 'low' && b.kind !== 'pillar' && b.kind !== 'prop') continue; if (b.y1 > 1.3 && b.kind === 'low') continue; const px = Math.max(b.x - b.hx, Math.min(b.x + b.hx, x)), pz = Math.max(b.z - b.hz, Math.min(b.z + b.hz, z)), dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d < reach && d > 1e-4 && (dx * fx + dz * fz) / d > 0.35) return { box: b, nx: -dx / d, nz: -dz / d, dist: d }; }
    return null;
  }
  dispose() { this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); if (this.tex) Object.values(this.tex).forEach(t => t.dispose()); }
}
