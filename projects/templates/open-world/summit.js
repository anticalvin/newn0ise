import {gameStorage} from '../../../src/core/game-storage.js';
// Table Mountain hike, in the world. Owns: the mapped trail (data/world/za/capetown/summit.json), the tread and its steps, stations, photo spots, scramble ladders and chains,
// the cableway, the tablecloth cloud, mountain plants and rocks, wildlife, the weather cycle and the hiking HUD. The rules live in summitlogic.js (tested in node).
// Everything is built from the world's own height field, so it follows the terrain tiles as they stream in and out. Designed objects (stations, photo spots, ladders, cableway) are
// placed on the surveyed route but are game design, not survey data; docs/SUMMIT.md lists what is surveyed, inferred and generated.
import { cabin, dock, ropes, HANG, TRACK } from './cableway.js';
import * as THREE from 'three';
import { BASE } from './data.js';
import { MOTION } from '../../../src/core/charmotion.js';
import { mountainDetail } from './terrain.js';
import { Trail, STATIONS, SUMMIT as SUMMIT_INFO, resolveViewpoints, photoHit, findScrambles, Stamina, WeatherCycle, Dassie, Baboon, birdPos, Run, blankProgress, titlesFor, fmtTime, medalFor, MEDALS, plantAllowed, compassDeg, compassName, clamp, sm, WEATHER } from './summitlogic.js';

const KEY = 'n0ise.summit.v1';
/* quality tier: phones and small laptops get a shorter plant ring, no mesh subdivision and fewer cloud sprites. ?q=low or ?q=high overrides. */
export function tierOf() { try { const q = new URLSearchParams(location.search).get('q'); if (q === 'low' || q === 'high') return q; return (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900) || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 'low' : 'high'; } catch { return 'high'; } }
const h2 = (x, z, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const blob = (() => { let tex = null; return () => { if (tex) return tex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.95)'); r.addColorStop(0.45, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); tex = new THREE.CanvasTexture(c); return tex; }; })();
function label(text, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(20,24,28,0.78)'; g.beginPath(); g.roundRect(4, 4, 504, 120, 22); g.fill();
  g.fillStyle = '#fff'; g.font = '600 46px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(text, 26, sub ? 46 : 64); if (sub) { g.fillStyle = '#e8c9a0'; g.font = '30px system-ui,sans-serif'; g.fillText(sub, 26, 94); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); s.scale.set(5.2, 1.3, 1); return s;
}

export class Summit {
  constructor(world) {
    this.w = world; this.a = world.app || world.a; this.group = new THREE.Group(); this.group.name = 'summit'; world.group.add(this.group);
    this.trail = null; this.data = null; this.active = false; this.cells = null; this.progress = this.loadProgress(); this.stamina = new Stamina(); this.weather = new WeatherCycle(2026, 'clear');
    this.run = null; this.chunks = new Map(); this.built = new Set(); this.vp = []; this.scrambles = []; this.dassies = []; this.baboons = []; this.birds = []; this.clouds = null;
    this.tier = tierOf(); this.t = 0; this.tAcc = { build: 0, veg: 0, env: 0, hud: 0 }; this.mode = 'idle'; this.mantle = null; this.toastT = 0; this.flash = 0; this.fogMul = 1; this.cable = null; this.keyP = false; this.keyF = false;
    this.detail = mountainDetail((x, z) => this.calm(x, z));
    this.env = this.weather.at(0); this.vegCenter = null; this.vegGen = -1; this.climbing = null; this.stagger = 0;
  }
  /* ----- data ----- */
  async setRegion(key) {
    this.clear(); this.active = false; this.trail = null; if (key !== 'capetown') return;
    try {
      const r = await fetch(BASE + 'capetown/summit.json'); if (!r.ok) throw new Error(r.status); this.data = await r.json();
    } catch (e) { this.w.say('Table Mountain hike data unavailable: ' + e.message, 4000); return; }
    this.trail = new Trail(this.data.pts); this.cells = new Map();
    this.trail.p.forEach((q, i) => { const k = Math.floor(q.x / 32) + ',' + Math.floor(q.z / 32); (this.cells.get(k) || this.cells.set(k, []).get(k)).push(i); });
    this.active = true; this.run = new Run(this.trail, STATIONS, this.progress); this.stamina = new Stamina();
    this.res = resolveViewpoints(this.trail, this.w.frame);
    this.bbox = { x0: Math.min(...this.data.pts.map(p => p[0])) - 60, x1: Math.max(...this.data.pts.map(p => p[0])) + 60, z0: Math.min(...this.data.pts.map(p => p[1])) - 60, z1: Math.max(...this.data.pts.map(p => p[1])) + 60 };
    this.buildStatic();
  }
  /* distance from (x, z) to the trail: spatial hash over trail vertices, then exact segments */
  trailDist(x, z) {
    if (!this.cells) return 1e9; const cx = Math.floor(x / 32), cz = Math.floor(z / 32); let best = 1e9, any = false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.cells.get((cx + i) + ',' + (cz + j)); if (!l) continue; any = true; for (const k of l) { const p = this.trail.p; for (let q = Math.max(0, k - 1); q < Math.min(p.length - 1, k + 1); q++) { const a = p[q], b = p[q + 1], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < best) best = d; } } }
    return any ? best : 1e9;
  }
  calm(x, z) { if (!this.cells) return 0; const d = this.trailDist(x, z); return d > 8 ? 0 : 1 - sm(1.4, 7, d); }
  loadProgress() { try { const p = JSON.parse(gameStorage.getItem(KEY) || 'null'); return p && p.v === 1 ? { ...blankProgress(), ...p } : blankProgress(); } catch { return blankProgress(); } }
  saveProgress() { try { gameStorage.setItem(KEY, JSON.stringify(this.progress)); } catch { /* storage full or blocked */ } }

  /* ----- scene objects that do not depend on streaming ----- */
  mat(c, o = {}) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o }); }
  buildStatic() {
    const G = this.group; this.stationObjs = [];
    const post = new THREE.CylinderGeometry(0.09, 0.11, 2.6, 6).translate(0, 1.3, 0), beacon = new THREE.BoxGeometry(1.5, 0.55, 0.09).translate(0, 2.35, 0);
    for (const st of STATIONS) {
      const s = st.s === 'end' ? this.trail.length : st.s, q = this.trail.at(s), g = new THREE.Group(); g.position.set(q.x, 0, q.z); g.userData = { x: q.x, z: q.z, id: st.id };
      g.add(new THREE.Mesh(post, this.mat(0x5a4632))); const b = new THREE.Mesh(beacon, this.mat(0xe8873a, { emissive: 0x7a3a10, emissiveIntensity: 0.7 })); g.add(b); g.userData.beacon = b; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 2.75, 0), this.mat(0xe8873a, { emissive: 0x7a3a10 })); g.add(cap);
      const lab = label(st.name, st.s === 'end' ? 'End of the gorge' : Math.round(s) + ' m along the route'); lab.position.y = 4.2; lab.scale.set(3.4, 0.85, 1); g.add(lab); G.add(g); this.stationObjs.push(g);
    }
    this.vp = this.res.viewpoints.map(v => { const g = new THREE.Group(); g.userData = { x: v.x, z: v.z, id: v.id }; const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 6, 24).rotateX(Math.PI / 2), this.mat(0xffffff, { emissive: 0xffe0a0, emissiveIntensity: 0.9 })); g.add(ring); const cam = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.4), this.mat(0xf4efe6, { emissive: 0x403020 })); cam.position.y = 2.2; g.add(cam); g.userData.cam = cam; g.userData.ring = ring; G.add(g); return { ...v, obj: g, taken: this.progress.viewpoints.includes(v.id) }; });
    this.beaconObj = new THREE.Group(); { const b = this.beaconObj, d = this.data.summit; b.userData = { x: d.x, z: d.z }; b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 2.4, 6).translate(0, 1.2, 0), this.mat(0xb9ac98))); const lab = label(SUMMIT_INFO.name, '1 084 m on the DEM'); lab.scale.set(3.4, 0.85, 1); lab.position.y = 4.2; b.add(lab); const bm = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 8).translate(0, 3.1, 0), this.mat(0xffd27a, { emissive: 0x8a5a10, emissiveIntensity: 0.9 })); b.add(bm); G.add(b); }
    this.buildCableway(); this.buildWildlife(); this.buildClouds();
  }
  buildCableway() {
    const w0 = p => p.y - p.dock.y;   // where you board, against the deck
    const c = this.data.cableway, G = this.group; this.cab = { pts: [c.lower, c.upper], cabins: [], t: 0, objs: [] };
    const [D0, D1] = this.cab.docks = [c.lower.dock, c.upper.dock], dx = D1.x - D0.x, dz = D1.z - D0.z, L = Math.hypot(dx, dz); Object.assign(this.cab, { nx: -dz / L, nz: dx / L, yaw: Math.atan2(dx, dz) });   // the two tracks lie either side of the line between the stations
    for (const [i, p] of [c.lower, c.upper].entries()) { const g = new THREE.Group(); g.userData = { x: p.x, z: p.z, id: i ? 'cable-upper' : 'cable-lower' }; const d = dock(!!i); d.rotation.y = this.cab.yaw + (i ? Math.PI : 0); g.add(d); const lab = label(p.name, 'Press F to ride'); lab.position.set(p.x - p.dock.x, w0(p) + 3.2, p.z - p.dock.z); g.add(lab); G.add(g); this.cab.objs.push(g); }
    const rope = this.mat(0x33373a, { roughness: .5, metalness: .6 }); this.cab.lines = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), rope); m.frustumCulled = false; G.add(m); return m; });
    for (let i = 0; i < 2; i++) { const m = cabin(); m.rotation.y = this.cab.yaw; G.add(m); this.cab.cabins.push(m); }
    this.cab.live = false;
  }
  buildWildlife() {
    const G = this.group, P = this.res.viewpoints, tr = this.trail;
    const dm = this.mat(0x6a5a48), dgeo = new THREE.BoxGeometry(0.28, 0.2, 0.5).translate(0, 0.14, 0), dhead = new THREE.BoxGeometry(0.18, 0.16, 0.18).translate(0, 0.22, 0.3);
    for (let i = 0; i < 9; i++) { const s = 120 + i * 210 + h2(i, 4) * 90, q = tr.at(Math.min(tr.length - 20, s)), nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw), side = (i % 2 ? 1 : -1) * (7 + h2(i, 5) * 9); const d = new Dassie('dassie-' + i, q.x + nx * side, q.z + nz * side, 100 + i); d.mesh = new THREE.Group(); d.mesh.add(new THREE.Mesh(dgeo, dm), new THREE.Mesh(dhead, dm)); G.add(d.mesh); this.dassies.push(d); }
    const bm = this.mat(0x5b5143), bg = new THREE.BoxGeometry(0.4, 0.38, 0.9).translate(0, 0.55, 0), bh = new THREE.BoxGeometry(0.26, 0.26, 0.3).translate(0, 0.75, 0.55), bt = new THREE.BoxGeometry(0.05, 0.05, 0.7).translate(0, 0.7, -0.75);
    const at = [[1450, 12], [1750, -14], [2000, 18]];   // troops near the gorge and the plateau edge
    at.forEach(([s, off], k) => { const q = tr.at(s), nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw); for (let i = 0; i < 4; i++) { const b = new Baboon('baboon-' + k + '-' + i, q.x + nx * off + (i - 1.5) * 3, q.z + nz * off + (i % 2) * 4, 300 + k * 10 + i); b.mesh = new THREE.Group(); b.mesh.add(new THREE.Mesh(bg, bm), new THREE.Mesh(bh, bm), new THREE.Mesh(bt, bm)); G.add(b.mesh); this.baboons.push(b); } });
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.4, -2.2, 0.15, -0.2, 0, 0, -0.5, 0, 0, 0.4, 2.2, 0.15, -0.2, 0, 0, -0.5], 3)); wing.computeVertexNormals();
    const bmat = new THREE.MeshBasicMaterial({ color: 0x25221f, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) { const b = { cx: this.data.summit.x - 280 + h2(i, 1) * 800, cz: this.data.summit.z - 230 + h2(i, 2) * 500, cy: 1180 + h2(i, 3) * 120, r: 90 + h2(i, 4) * 120, w: 0.12 + h2(i, 5) * 0.06, phase: i * 1.3 }; b.mesh = new THREE.Mesh(wing, bmat); G.add(b.mesh); this.birds.push(b); }
    void P;
  }
  buildClouds() {
    const g = new THREE.Group(), mat = new THREE.SpriteMaterial({ map: blob(), transparent: true, depthWrite: false, opacity: 0, color: 0xffffff, fog: false });
    this.cloudSprites = []; for (let i = 0; i < (this.tier === 'low' ? 28 : 70); i++) { const s = new THREE.Sprite(mat.clone()); const a = h2(i, 7), b = h2(i, 8); s.userData = { u: a, v: b, sz: 160 + h2(i, 9) * 240, sp: 4 + h2(i, 10) * 6 }; s.scale.set(s.userData.sz, s.userData.sz * 0.35, 1); g.add(s); this.cloudSprites.push(s); }
    this.clouds = g; this.group.add(g);
  }

  /* ----- streaming-dependent geometry: tread, steps, ladders, per-chunk ----- */
  tick_build() {
    const w = this.w, N = Math.ceil(this.trail.length / 200);
    for (let c = 0; c < N; c++) {
      const s0 = c * 200, s1 = Math.min(this.trail.length, s0 + 200); let ok = true;
      for (let s = s0; s <= s1 && ok; s += 20) { const q = this.trail.at(s), t = w.tileAt(q.x, q.z); if (!t || !t.hf) ok = false; }
      const key = 'c' + c, has = this.chunks.has(key);
      if (ok && !has) this.chunks.set(key, this.buildChunk(s0, s1)); else if (!ok && has) { this.disposeObj(this.chunks.get(key)); this.chunks.delete(key); }
    }
    if (!this.scramblesReady && [...this.chunks.keys()].length === N) { this.scrambles = findScrambles(this.trail, (x, z) => w.heightAt(x, z)); this.scramblesReady = true; this.buildScrambles(); }
    this.placeCable();
  }
  disposeObj(o) { o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); this.group.remove(o); }
  buildChunk(s0, s1) {
    const w = this.w, g = new THREE.Group(), pos = [], idx = [], col = [], steps = [], step = 1.4, hw = 0.85;
    let n = 0; const base = new THREE.Color(0x7a6448), edge = new THREE.Color(0x5a4a38), c = new THREE.Color();
    for (let s = s0; s <= s1 + 0.01; s += step) {
      const q = this.trail.at(s), nx = Math.cos(q.yaw), nz = -Math.sin(q.yaw), y = w.heightAt(q.x, q.z);
      for (const f of [-1, -0.45, 0.45, 1]) { const x = q.x + nx * hw * f, z = q.z + nz * hw * f; pos.push(x, w.heightAt(x, z) + 0.035, z); c.copy(Math.abs(f) > 0.9 ? edge : base).multiplyScalar(0.9 + h2(Math.round(x * 3), Math.round(z * 3)) * 0.2); col.push(c.r, c.g, c.b); }
      if (n) { const a = (n - 1) * 4; for (let k = 0; k < 3; k++) idx.push(a + k, a + k + 4, a + k + 1, a + k + 1, a + k + 4, a + k + 5); }
      n++;
      const q2 = this.trail.at(Math.min(this.trail.length, s + 3)), grade = (w.heightAt(q2.x, q2.z) - y) / 3; if (grade > 0.22 && Math.round(s / step) % 2 === 0) steps.push([q.x, y, q.z, q.yaw, grade]);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const tread = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); tread.receiveShadow = true; tread.userData.kind = 'tread'; g.add(tread);
    if (steps.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.22, 0.55), this.mat(0x8f8574), steps.length), M = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(); steps.forEach(([x, y, z, yaw, gr], i) => { e.set(-Math.atan(gr) * 0.5, yaw, 0, 'YXZ'); qq.setFromEuler(e); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y - 0.065, z), qq, new THREE.Vector3(1, 1, 1))); }); im.castShadow = true; im.userData.kind = 'steps'; g.add(im); }
    this.group.add(g); g.userData = { s0, s1, steps: steps.length }; return g;
  }
  buildScrambles() {
    const w = this.w, g = new THREE.Group(), rails = [], rungs = [];
    for (const sc of this.scrambles) {
      const a = this.trail.at(sc.s0), b = this.trail.at(sc.s1), nx = Math.cos(a.yaw), nz = -Math.sin(a.yaw);
      for (const side of [-0.55, 0.55]) rails.push([a.x + nx * side, w.heightAt(a.x, a.z), a.z + nz * side, b.x + nx * side, w.heightAt(b.x, b.z) + 0.1, b.z + nz * side]);
      const n = Math.floor((sc.s1 - sc.s0) / 0.7); for (let i = 0; i <= n; i++) { const q = this.trail.at(sc.s0 + i * 0.7); rungs.push([q.x, w.heightAt(q.x, q.z) + 0.35, q.z, q.yaw, sc.kind]); }
      const lab = label(sc.kind === 'ladder' ? 'Ladder' : 'Chain', 'Scramble · hold forward'); lab.position.set(a.x, w.heightAt(a.x, a.z) + 3, a.z); g.add(lab);
    }
    const lm = new THREE.MeshStandardMaterial({ color: 0x4a4f55, metalness: 0.7, roughness: 0.4 });
    for (const [x0, y0, z0, x1, y1, z1] of rails) { const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 5), lm); m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.55, (z0 + z1) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize()); g.add(m); }
    if (rungs.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.05, 0.05), lm, rungs.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(); rungs.forEach(([x, y, z, yaw], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1))); }); g.add(im); }
    this.scrambleGroup = g; this.group.add(g);
  }
  placeCable() {
    const c = this.cab; if (!c) return; const w = this.w, [lo, up] = c.docks;
    const okL = w.tileAt(lo.x, lo.z) && w.tileAt(lo.x, lo.z).hf, okU = w.tileAt(up.x, up.z) && w.tileAt(up.x, up.z).hf; c.live = !!(okL && okU); for (const o of [...c.objs, ...c.lines, ...c.cabins]) o.visible = c.live;
    if (!c.live) return; c.yl = lo.y + HANG; c.yu = up.y + HANG; c.objs[0].position.set(lo.x, lo.y, lo.z); c.objs[1].position.set(up.x, up.y, up.z);
    for (const [k, off] of [[0, -TRACK], [2, TRACK]]) { const pts = []; for (let i = 0; i <= 24; i++) { const p = this.cabPos(i / 24, off); p.y += HANG; pts.push(p); } ropes(pts, c.nx, c.nz).forEach((g, i) => { c.lines[k + i].geometry.dispose(); c.lines[k + i].geometry = g; }); }
  }
  cabPos(t, off) { const c = this.cab, [lo, up] = c.docks, sag = Math.sin(t * Math.PI) * 14; return new THREE.Vector3(lo.x + (up.x - lo.x) * t + off * c.nx, c.yl + (c.yu - c.yl) * t - sag - HANG, lo.z + (up.z - lo.z) * t + off * c.nz); }   // the middle of a car's floor

  /* ----- plants and rocks near the player (instanced, rebuilt as you walk) ----- */
  ensureVeg() {
    if (!this.vegMeshes) {
      const F = this.w.flora, mk = (sp, max) => { const m = new THREE.InstancedMesh(F.S[sp].geo, sp === 'rock' ? F.stone : F.mat, max); m.userData.shared = true; m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; this.group.add(m); return m; };   // the world's own plants and stones
      this.vegMeshes = { shrub: mk('shrub', 1600), tuft: mk('tuft', 1600), flower: mk('protea', 400), rock: mk('rock', 700) };
    }
  }
  buildVeg(px, pz) {
    this.ensureVeg(); const w = this.w, V = this.vegMeshes, R = this.tier === 'low' ? 62 : 105, C = 6, M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color(); const n = { shrub: 0, tuft: 0, flower: 0, rock: 0 };
    const x0 = Math.floor((px - R) / C), x1 = Math.floor((px + R) / C), z0 = Math.floor((pz - R) / C), z1 = Math.floor((pz + R) / C);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const x = (cx + h2(cx, cz, 1)) * C, z = (cz + h2(cx, cz, 2)) * C, d = Math.hypot(x - px, z - pz); if (d > R) continue;
      const t = w.tileAt(x, z); if (!t || !t.hf) continue; const h = w.heightAt(x, z); if (h < 130) continue;
      const hx = w.heightAt(x + 2, z) - w.heightAt(x - 2, z), hz = w.heightAt(x, z + 2) - w.heightAt(x, z - 2), slope = Math.hypot(hx, hz) / 4, asp = Math.atan2(-hx, -hz);   // downhill direction
      const road = w.surfaceOn && w.surface && !w.surface.vegetationOk(x, z, 1); if (road) continue;
      if (this.trail && !plantAllowed(this.trail, x, z, 0, 4.2)) continue;   // nothing grows within 4 m of the tread (jitter below moves a plant by up to 1.5 m)
      const plateau = h > 940 && slope < 0.25, south = Math.cos(asp - Math.PI / 2) * 0.5 + 0.5;   // south- and east-facing ravines are wetter
      const fy = (1 - sm(0.5, 0.85, slope)) * sm(130, 260, h) * (plateau ? 0.55 : 1) * (0.55 + 0.45 * south), r = h2(cx, cz, 3);
      const place = (k, y, s, rot, c, sy = 1) => { const m = V[k]; if (n[k] >= m.instanceMatrix.count) return; e.set(0, rot, 0); q.setFromEuler(e); m.setMatrixAt(n[k], M.compose(p.set(x + (h2(cx, cz, 9) - 0.5) * 3, y, z + (h2(cx, cz, 10) - 0.5) * 3), q, sc.set(s, s * sy, s))); if (c !== undefined) m.setColorAt(n[k], col.setHex(c).multiplyScalar(.95 / Math.max(col.r, col.g, col.b))); n[k]++; };
      if (r < fy * 0.9) { const k = h2(cx, cz, 4), bloom = h2(cx, cz, 6) < 0.18; if (!bloom) place('shrub', w.heightAt(x, z), 0.45 + k * 0.75, k * 6.28, [0x6f7340, 0x7d7a47, 0x5d6a3b, 0x8a8650][Math.floor(k * 4) % 4], 0.8 + h2(cx, cz, 5) * 0.5); else place('flower', w.heightAt(x, z) - .04, 0.5 + k * 0.6, k * 6.28); }
      else if (r < fy * 1.3) place('tuft', w.heightAt(x, z), 0.5 + h2(cx, cz, 7) * 0.8, h2(cx, cz, 8) * 6.28, [0x8d8a52, 0x9a8f5a, 0x78774a][Math.floor(h2(cx, cz, 11) * 3)]);
      const rr = h2(cx, cz, 12), rp = 0.07 + 0.55 * sm(0.4, 1.1, slope) + (plateau ? 0.25 : 0);
      if (rr < rp && n.rock < 700) { const k = h2(cx, cz, 13), s = 0.3 + k * k * k * (plateau ? 2.6 : 1.8); place('rock', w.heightAt(x, z) + s * 0.2, s, h2(cx, cz, 14) * 6.28, [0xffffff, 0xf2ede4, 0xe6e4e0, 0xffeedd][Math.floor(k * 4) % 4], 0.55 + h2(cx, cz, 15) * 0.5); }
    }
    for (const k in V) { V[k].count = n[k]; V[k].instanceMatrix.needsUpdate = true; if (V[k].instanceColor) V[k].instanceColor.needsUpdate = true; }
    this.vegCenter = { x: px, z: pz }; this.vegGen = w.heightGen; this.vegCount = n;
  }

  /* ----- per frame ----- */
  update(dt, inp) {
    const w = this.w, wk = w.walker; this.group.position.set(-w.origin.x, 0, -w.origin.z);
    if (!this.active || !w.ready) { if (this.hud) this.hud.hidden = true; return; }
    this.t += dt; const A = this.tAcc; for (const k in A) A[k] += dt;
    if (A.build > 0.8) { A.build = 0; this.tick_build(); }
    const h = wk.y, near = this.nearMountain(wk.x, wk.z);
    // vegetation ring follows the player on high ground
    if (near && (!this.vegCenter || Math.hypot(wk.x - this.vegCenter.x, wk.z - this.vegCenter.z) > 28 || this.vegGen !== w.heightGen) && A.veg > 0.4) { A.veg = 0; this.buildVeg(wk.x, wk.z); }
    else if (!near && this.vegMeshes && this.vegCenter) { for (const k in this.vegMeshes) this.vegMeshes[k].count = 0; this.vegCenter = null; }
    // weather
    this.weather.tick(dt); this.env = this.weather.at(h); this.stamina.tick(0, {});
    const tn = this.trail.nearest(wk.x, wk.z); this.near = tn; this.onTrail = tn.d < 6;
    const spd = Math.hypot(wk.vx, wk.vz), g0 = this.lastY == null ? 0 : (wk.y - this.lastY) / Math.max(1e-3, spd * dt); this.lastY = wk.y; this.grade = isFinite(g0) ? clamp(g0, -1.5, 1.5) * 0.3 + (this.grade || 0) * 0.7 : 0;
    const sc = this.scrambles.find(s => tn.d < 3.5 && tn.s >= s.s0 && tn.s <= s.s1); this.scramble = sc || null;
    const climbing = !!sc && (spd > 0.2 || (this.climbing && this.climbing.id === sc.id));
    if (sc && !this.climbing) this.toast((sc.kind === 'ladder' ? 'Ladder' : 'Chain') + ' ahead. Hold forward to climb.', 2500); this.climbing = sc || null;
    this.stamina.tick(dt, { speed: spd, grade: this.grade, run: wk.running, scrambling: climbing && spd > 0.2, env: this.env });
    this.wind(dt, wk); this.wildlife(dt, wk); this.birdsClouds(dt);
    // the run: timer, stations, summit
    if (this.cable) this.rideCable(dt); else if (this.run.phase === 'ascent') this.runTick(dt, wk);
    this.photoKey(); this.markers(dt); this.hudTick(dt); this.envTick(dt);
  }
  get ownsSky() { const k = this.w.walker; return this.active && !!(this.run?.phase === 'ascent' || this.cable || this.weather.forced || this.w.groundAt(k.x, k.z) > 220); }
  nearMountain(x, z) { const b = this.bbox; return !!b && x > b.x0 - 1400 && x < b.x1 + 1400 && z > b.z0 - 1600 && z < b.z1 + 900 || this.w.groundAt(x, z) > 140; }
  ownsWay(id) { return this.active && this.data.source.osmWays.includes(id); }
  climbAllowed(x, z) { if (!this.active) return false; const n = this.trail.nearest(x, z); return n.d < 3.2; }   // the mapped path is always walkable; off it, steep rock blocks
  inScramble(x, z) { if (!this.active || !this.scrambles.length) return false; const n = this.trail.nearest(x, z); return n.d < 4.5 && this.scrambles.some(c => n.s >= c.s0 - 3 && n.s <= c.s1 + 3); }
  /* what the walker reads: speed multiplier and whether running is allowed */
  walkMul() { if (!this.active) return 1; let m = this.stamina.speedMul(); if (this.climbing) m *= 0.6; if (this.env && this.env.inCloud && this.env.state === 'tablecloth') m *= 0.92; if (this.stagger > 0) m *= 0.6; return m; }
  canRun() { return !this.active || (this.stamina.canRun() && !this.climbing && !this.cable); }
  wind(dt, wk) {
    this.stagger = Math.max(0, this.stagger - dt); const e = this.env, exposed = wk.y > 900;
    if (exposed && e.gust > 0.5 && this.stagger <= 0 && !this.gustHit && wk.onGround) { this.gustHit = true; this.stagger = 1.4; const dir = (this.a.env.p.windAng || 0) + 1.2; wk.x += Math.sin(dir) * 0.6 * e.gust; wk.z += Math.cos(dir) * 0.6 * e.gust; this.toast('Gust. Brace and keep walking.', 1800); this.a.cam && (this.a.cam.shake = 0.3); }
    if (e.gust <= 0.5) this.gustHit = false;
    if (this.stagger > 0) { const dir = (this.a.env.p.windAng || 0) + 1.2; wk.x += Math.sin(dir) * 0.8 * dt; wk.z += Math.cos(dir) * 0.8 * dt; }
    if (e.rain > 0.5 && wk.onGround && this.grade > 0.35 && wk.running) { wk.vx *= 0.9; wk.vz *= 0.9; if (!this.slipT || this.t - this.slipT > 6) { this.slipT = this.t; this.toast('Wet rock. Slow down on steep ground.', 2200); } }
  }
  wildlife(dt, wk) {
    const spd = Math.hypot(wk.vx, wk.vz), w = this.w;
    for (const d of this.dassies) { d.tick(dt, wk.x, wk.z, spd); const y = w.heightAt(d.x, d.z); d.mesh.visible = !d.hidden && w.tileAt(d.x, d.z) && true; d.mesh.position.set(d.x, y, d.z); d.mesh.rotation.y = d.yaw; d.mesh.scale.setScalar(d.state === 'alert' ? 1.1 : 1); }
    for (const b of this.baboons) {
      const to = Math.atan2(b.x - wk.x, b.z - wk.z), facing = Math.abs(((wk.yaw - to + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) < 0.8;
      const ev = b.tick(dt, wk.x, wk.z, spd, facing); const y = w.heightAt(b.x, b.z); b.mesh.position.set(b.x, y, b.z); b.mesh.rotation.y = b.yaw;
      if (ev === 'steal') { this.stamina.snatch(25); this.run.snacks++; this.toast('A baboon took your snack. Run at them to scare them off next time.', 3500); this.a.hap && this.a.hap(); }
      if (ev === 'scared') this.toast('You scared the baboon off.', 1800);
    }
  }
  birdsClouds(dt) {
    for (const b of this.birds) { const p = birdPos(b, this.t); b.mesh.position.set(p.x, Math.max(p.y, this.w.heightAt(p.x, p.z) + 25), p.z); b.mesh.rotation.set(0, p.yaw, Math.sin(this.t * 0.6 + b.phase) * 0.35); }
    // the tablecloth: a bank of soft sprites over the table that spills toward the city side
    const e = this.env, cover = e.state === 'tablecloth' ? 1 : e.state === 'rain' ? 0.8 : e.state === 'breezy' ? 0.15 : 0.05, d = this.data.summit, cam = this.a.camera;
    this.cloudCover = (this.cloudCover == null ? cover : this.cloudCover + (cover - this.cloudCover) * Math.min(1, dt * 0.25));
    for (const s of this.cloudSprites) { const u = s.userData; u.v = (u.v + dt * u.sp / 900) % 1; const x = d.x - 680 + u.u * 1500 + Math.sin(this.t * 0.03 + u.u * 9) * 30, z = d.z - 680 + u.v * 900 + (u.u - 0.5) * 120, y = 1000 + (1 - u.v) * 80 + Math.sin(u.u * 20) * 25;
      s.position.set(x, y, z); const edge = Math.min(sm(0, 0.12, u.v), 1 - sm(0.7, 1, u.v)); s.material.opacity = 0.55 * this.cloudCover * edge; s.visible = s.material.opacity > 0.01; }
    void d; void cam;
  }
  runTick(dt, wk) {
    const r = this.run, before = r.reached.size; r.tick(dt, wk.x, wk.z);
    if (r.reached.size > before) { const id = [...r.reached].at(-1), st = STATIONS.find(s => s.id === id), line = st.blurb; this.toast(st.name + ' · ' + fmtTime(r.t) + ' · ' + line, 4000); this.a.hap && this.a.hap(); if (st.water && this.stamina.drink(st.id, this.t)) this.toast(st.name + ' · you drink at the tap. Stamina restored.', 3500); this.saveProgress(); }
    const sm = this.data.summit; if (Math.hypot(wk.x - sm.x, wk.z - sm.z) < 18 && r.reached.has('plateau')) this.finish();
    else if (Math.hypot(wk.x - sm.x, wk.z - sm.z) < 18 && !r.reached.has('plateau') && !r.cable) this.toast('Walk the route to the top of the gorge first. The timed ascent counts the trail.', 3000);
  }
  finish() {
    const hour = this.a.env.p.time, res = this.run.summit(this.env, hour); if (!res) return; this.saveProgress(); this.result = res; this.hapDone();
    this.toast(res.foot ? `Summit in ${fmtTime(res.secs)} · ${res.medal.toUpperCase()} · score ${res.score}` : `Summit by cableway · score ${res.score}`, 8000); this.mode = 'done';
  }
  hapDone() { this.a.hap && this.a.hap(); }
  start() { if (!this.active) return { ok: false, msg: 'Table Mountain hike is only in Cape Town.' }; this.run.start(); this.result = null; this.cable = null; this.stamina = new Stamina(); this.mode = 'ascent'; this.toast('Timer running. Follow the marked route to the top of the gorge, then cross the table to Maclear\'s Beacon.', 5000); return { ok: true, msg: 'Ascent started' }; }
  /* walk-up start: crossing the trailhead begins the timer */
  autoStart(wk) { if (this.run.phase === 'idle' || this.run.phase === 'summit') { const t = this.trail.nearest(wk.x, wk.z); if (t.d < 25 && t.s < 40 && wk.vx * wk.vx + wk.vz * wk.vz > 0.5 && this.t - (this.lastAuto || -99) > 1) { this.lastAuto = this.t; if (this.run.phase === 'idle') this.start(); } } }
  gotoStation(id) { if (id === 'beacon') return this.gotoBeacon(); const st = STATIONS.find(s => s.id === id); if (!st) return { ok: false, code: 'summit.station', msg: 'Unknown station. One of ' + STATIONS.map(s => s.id).join(', ') + ', beacon.', path: 'station' }; const wk = this.w.walker; let x, z; if (id === 'beacon') { x = this.data.summit.x; z = this.data.summit.z; } else { const q = this.trail.at(st.s === 'end' ? this.trail.length : st.s); x = q.x - Math.sin(q.yaw) * 0 + Math.cos(q.yaw) * 1.5; z = q.z - Math.sin(q.yaw) * 1.5; } wk.x = x; wk.z = z; wk.vx = wk.vz = 0; wk.y = this.w.groundAt(x, z); this.w.heightGen++; return { ok: true, msg: 'At ' + st.name }; }
  gotoBeacon() { const d = this.data.summit, wk = this.w.walker; wk.x = d.x - 3; wk.z = d.z + 3; wk.vx = wk.vz = 0; wk.y = this.w.groundAt(wk.x, wk.z); return { ok: true, msg: "At Maclear's Beacon" }; }
  /* cableway: ride between the two stations. Disqualifies the foot medal. */
  nearCable() { const wk = this.w.walker, c = this.cab; if (!c || !c.live) return null; for (const [i, p] of c.pts.entries()) if (Math.hypot(wk.x - p.x, wk.z - p.z) < 14) return i; return null; }
  startCable(dir) { const c = this.cab; if (!c || !c.live || this.cable) return { ok: false, msg: 'No cableway here' }; const d = dir == null ? this.nearCable() : dir; if (d == null) return { ok: false, code: 'summit.cable', msg: 'Walk to a cableway station first.' }; this.cable = { t: 0, up: d === 0, dur: 42 }; if (d === 0 && this.run.phase === 'ascent') this.run.useCable(); else if (d === 0) { this.run.useCable(); } this.toast('The floor turns once on the way. Stand still and the whole city comes past.', 3600); return { ok: true, msg: this.cable.up ? 'Riding up' : 'Riding down' }; }
  rideCable(dt) {
    const k = this.cable, c = this.cab, wk = this.w.walker; k.t += dt / k.dur; const t = clamp(k.up ? k.t : 1 - k.t, 0, 1), p = this.cabPos(t, -TRACK), turn = c.yaw + 1.2 + t * Math.PI * 2; k.at = p; c.cabins[0].position.copy(p); c.cabins[0].userData.floor.rotation.y = t * Math.PI * 2; c.t = k.up ? t : 2 - t;
    wk.x = p.x + Math.sin(turn) * 1.55; wk.z = p.z + Math.cos(turn) * 1.55; wk.y = p.y + .06; wk.vx = wk.vz = 0; wk.vy = 0; wk.onGround = true; if (k.t >= 1) { this.cable = null; const end = k.up ? c.pts[1] : c.pts[0]; wk.x = end.x + (k.up ? 8 : 8); wk.z = end.z + 8; wk.y = this.w.groundAt(wk.x, wk.z); if (k.up && this.run.phase === 'ascent') this.toast('Top station. Now walk to Maclear\'s Beacon.', 4000); }
  }
  photoKey() {
    const k = this.a.input.keys; const p = k.has('p'), f = k.has('f');
    if (p && !this.keyP) this.photo(); this.keyP = p;
    if (f && !this.keyF && this.nearCable() != null && !this.w.driving) this.startCable(); this.keyF = f;
  }
  /* P: take a photo. Counts a viewpoint (close, facing it) or a dassie (visible, in view). */
  photo() {
    const wk = this.w.walker, cam = this.a.cam, yaw = Math.PI + cam.yaw - Math.PI;   // camera looks along -boom: walker-facing yaw of the camera
    const look = cam.yaw + Math.PI, out = { ok: false, msg: 'Nothing worth a photo here. Face a landmark at a photo spot, or a dassie.' }; this.flash = 1;
    for (const v of this.vp) { const r = photoHit(v, wk.x, wk.z, look); if (r.ok) { if (this.run.collectViewpoint(v.id)) { v.taken = true; this.saveProgress(); this.toast('Photo: ' + v.title + ' · +50', 3500); this.a.hap && this.a.hap(); return { ok: true, msg: v.title, id: v.id }; } return { ok: true, msg: 'Already in your album: ' + v.title }; } else if (r.why !== 'too far') out.msg = 'Not quite: ' + r.why; }
    for (const d of this.dassies) { if (d.photographable(wk.x, wk.z)) { const to = Math.atan2(d.x - wk.x, d.z - wk.z), df = Math.abs(((look - to + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI); if (df < 0.5) { if (this.run.photoDassie(d.id)) { this.saveProgress(); this.toast('Photo: rock dassie · +30', 3000); return { ok: true, msg: 'dassie' }; } return { ok: true, msg: 'Already photographed' }; } } }
    this.toast(out.msg, 2500); void yaw; return out;
  }
  markers(dt) {
    const wk = this.w.walker, t = this.t;
    for (const g of this.stationObjs) { const x = g.userData.x, z = g.userData.z, ok = this.w.tileAt(x, z) && this.w.tileAt(x, z).hf; g.visible = !!ok; if (ok) { g.position.y = this.w.heightAt(x, z); g.userData.beacon.rotation.y = Math.sin(t * 0.6 + x) * 0.35; const hit = this.run.reached.has(g.userData.id); g.userData.beacon.material.emissiveIntensity = hit ? 0.1 : 0.8; g.userData.beacon.material.color.setHex(hit ? 0x7a8a5a : 0xe8873a); } }
    for (const v of this.vp) { const g = v.obj, ok = this.w.tileAt(v.x, v.z) && this.w.tileAt(v.x, v.z).hf; g.visible = !!ok; if (!ok) continue; g.position.set(v.x, this.w.heightAt(v.x, v.z) + 0.1, v.z); g.userData.cam.rotation.y = t; g.userData.ring.material.emissiveIntensity = v.taken ? 0.05 : 0.9; g.userData.ring.material.color.setHex(v.taken ? 0x7a8a5a : 0xffffff); g.userData.cam.visible = !v.taken; }
    const b = this.beaconObj, d = this.data.summit, ok = this.w.tileAt(d.x, d.z) && this.w.tileAt(d.x, d.z).hf; b.visible = !!ok; if (ok) b.position.set(d.x, this.w.heightAt(d.x, d.z), d.z);
    const c = this.cab; if (c && c.live) { c.t = (c.t + dt / 90) % 2; const t = c.t < 1 ? c.t : 2 - c.t; if (!this.cable) { c.cabins[0].position.copy(this.cabPos(t, -TRACK)); c.cabins[0].userData.floor.rotation.y = t * Math.PI * 2; } c.cabins[1].position.copy(this.cabPos(1 - t, TRACK)); c.cabins[1].userData.floor.rotation.y = -t * Math.PI * 2; }
    this.autoStart(wk);
  }
  envTick(dt) {
    const A = this.tAcc; if (A.env < 0.5) return; A.env = 0; const e = this.env, a = this.a, wk = this.w.walker; if (!this.ownsSky) { this.fogMul = 1; this.rainSet = 0; return; }
    a.core.exec({ cmd: 'environment.set', cloud: clamp(0.15 + e.vis < 1 ? 0.8 : 0.2, 0, 1), wind: clamp(e.wind, 0, 1) }); const rain = e.rain; if (Math.abs((this.rainSet || 0) - rain) > 0.05) { this.rainSet = rain; a.core.exec({ cmd: 'weather.set', rain }); }
    this.fogMul = e.inCloud ? 1 + (1 - e.vis) * 26 : 1 + (1 - e.vis) * 1.5;
  }
  /* applied after env.update each frame: cloud pulls the fog toward milky white */
  late() { const f = this.a.scene.fog; if (!f || !this.active) return; if (this.env && this.env.inCloud && this.env.vis < 0.9) f.color.lerp(new THREE.Color(0xdfe4e6), 0.5 * (1 - this.env.vis)); }
  toast(msg, ms = 3000) { if (this.lastToast === msg && this.t - this.toastT < 6) return; this.lastToast = msg; this.toastT = this.t; this.w.say(msg, ms); if (this.toastEl) { this.toastEl.textContent = msg; this.toastEl.dataset.on = '1'; clearTimeout(this._tt); this._tt = setTimeout(() => { this.toastEl.dataset.on = '0'; }, ms); } }

  /* ----- HUD: progress strip, stamina, compass, objective ----- */
  ensureHud() {
    if (this.hud) return; const el = document.createElement('div'); el.className = 'summit-hud'; el.hidden = true;
    el.innerHTML = `<style>
.summit-hud{position:fixed;top:68px;left:50%;transform:translateX(-50%);width:min(560px,calc(100vw - 24px));z-index:30;color:#fff;font:500 12px/1.3 system-ui,sans-serif;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.summit-hud .sp{background:rgba(24,28,32,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:8px 12px}
.summit-hud .r1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.summit-hud b{font-weight:650}.summit-hud .big{font-size:18px;font-variant-numeric:tabular-nums}
.summit-hud .trk{position:relative;height:10px;margin:8px 4px 4px;border-radius:6px;background:rgba(255,255,255,.16)}.summit-hud .fil{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#e8873a}
.summit-hud .tick{position:absolute;top:-3px;width:2px;height:16px;background:#fff;opacity:.7}.summit-hud .me{position:absolute;top:-4px;width:12px;height:18px;margin-left:-6px;border-radius:6px;background:#fff;box-shadow:0 0 0 2px #e8873a}
.summit-hud .st{height:5px;margin-top:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}.summit-hud .st i{display:block;height:100%;background:#7ccf8a}.summit-hud .st i.low{background:#e8873a}.summit-hud .st i.out{background:#d85a4a}
.summit-hud .cmp{display:flex;justify-content:space-between;margin-top:6px;opacity:.9}.summit-hud .btns{display:flex;gap:6px;margin-top:6px;pointer-events:auto;flex-wrap:wrap}
.summit-hud button{min-height:44px;min-width:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.12);color:#fff;font:600 13px system-ui;cursor:pointer}.summit-hud button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.summit-hud .toast{margin-top:6px;padding:8px 12px;border-radius:12px;background:rgba(20,24,28,.7);opacity:0;transition:opacity .25s;pointer-events:none}.summit-hud .toast[data-on="1"]{opacity:1}
.summit-hud .cr{margin-top:6px;font-size:11px;opacity:.75}.summit-hud .flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}
@media (max-width:640px){.summit-hud{top:60px}.summit-hud .hint{display:none}}
</style><div class="sp"><div class="r1"><span><b id="smt-title">Platteklip Gorge</b> · <span id="smt-wx"></span></span><span class="big" id="smt-time">0:00</span></div>
<div class="trk"><div class="fil" id="smt-fil"></div><div id="smt-ticks"></div><div class="me" id="smt-me"></div></div>
<div class="r1"><span id="smt-obj"></span><span id="smt-elev"></span></div><div class="st" aria-label="Stamina"><i id="smt-st"></i></div>
<div class="cmp"><span id="smt-cmp"></span><span id="smt-cnt"></span></div>
<div class="btns"><button id="smt-start">Start timed ascent</button><button id="smt-photo" aria-label="Take a photo">Photo</button><button id="smt-cable">Cableway</button><button id="smt-tp">To trailhead</button></div></div>
<div class="cr">Route: © OpenStreetMap contributors (ODbL) · elevation: AWS Terrain Tiles (SRTM) · rock detail, plants, treads and stations are generated or designed, not surveyed</div>
<div class="toast" id="smt-toast" role="status" aria-live="polite"></div><div class="flash" id="smt-flash"></div>`;
    document.body.appendChild(el); this.hud = el; this.toastEl = el.querySelector('#smt-toast');
    const ticks = el.querySelector('#smt-ticks'); for (const st of STATIONS) { const t = document.createElement('div'); t.className = 'tick'; t.style.left = ((st.s === 'end' ? 1 : st.s / this.trail.length) * 100) + '%'; ticks.appendChild(t); }
    el.querySelector('#smt-start').onclick = () => { this.start(); };
    el.querySelector('#smt-photo').onclick = () => this.photo();
    el.querySelector('#smt-cable').onclick = () => { const r = this.startCable(); if (!r.ok) { this.toast(r.msg, 2500); } };
    el.querySelector('#smt-tp').onclick = () => { this.gotoStation('trailhead'); };
    for (const b of el.querySelectorAll('button')) b.addEventListener('pointerdown', e => e.stopPropagation());
  }
  hudTick(dt) {
    if (this.tAcc.hud < 0.12) return; this.tAcc.hud = 0; this.ensureHud(); const h = this.hud, wk = this.w.walker, n = this.near || this.trail.nearest(wk.x, wk.z), near = this.nearMountain(wk.x, wk.z);
    h.hidden = !near || this.run.phase === 'idle' && n.d > 700 || !!this.w.god || this.w.mode === 'edit' || !!this.w.tour?.mode || this.w.driving || this.w.launch.root.visible; if (h.hidden) return;
    const r = this.run, $ = s => h.querySelector(s), prog = clamp(Math.max(r.maxS, 0) / this.trail.length, 0, 1), here = clamp(n.s / this.trail.length, 0, 1);
    $('#smt-fil').style.width = (prog * 100) + '%'; $('#smt-me').style.left = (here * 100) + '%';
    $('#smt-time').textContent = r.phase === 'idle' ? '--:--' : fmtTime(r.t); const e = this.env;
    $('#smt-wx').textContent = ({ clear: 'Clear', breezy: 'Breezy', tablecloth: 'Tablecloth', rain: 'Rain' })[e.state] + ' · wind ' + Math.round(e.wind * 100) + '%' + (e.inCloud ? ' · in cloud' : '');
    const st = this.stamina; const bar = $('#smt-st'); bar.style.width = st.v + '%'; bar.className = st.exhausted ? 'out' : st.v < 30 ? 'low' : '';
    const next = this.nextObjective(); $('#smt-obj').textContent = next.text; $('#smt-elev').textContent = Math.round(wk.y) + ' m · ' + (this.onTrail ? Math.round(n.s) + ' / ' + Math.round(this.trail.length) + ' m' : Math.round(n.d) + ' m off route');
    const cd = compassDeg(this.a.cam.yaw + Math.PI); $('#smt-cmp').textContent = 'Facing ' + compassName(cd) + ' ' + Math.round(cd) + '°' + (next.bearing != null ? ' · ' + next.dist + ' m to ' + next.short : '');
    $('#smt-cnt').textContent = `Photos ${this.progress.viewpoints.length}/${this.vp.length} · Dassies ${this.progress.dassies}/${this.dassies.length} · ${this.progress.summits} summit${this.progress.summits === 1 ? '' : 's'}`;
    const sb = $('#smt-start'); sb.textContent = r.phase === 'ascent' ? 'Restart' : 'Start timed ascent'; $('#smt-cable').style.display = this.nearCable() != null ? '' : 'none';
    const fl = h.querySelector('.flash'); if (this.flash > 0) { fl.style.opacity = this.flash; this.flash = Math.max(0, this.flash - 0.5); } else fl.style.opacity = 0;
  }
  nextObjective() {
    const wk = this.w.walker, r = this.run, sm = this.data.summit; for (const st of STATIONS) { if (r.reached.has(st.id)) continue; const s = st.s === 'end' ? this.trail.length : st.s, q = this.trail.at(s), d = Math.round(Math.hypot(q.x - wk.x, q.z - wk.z)); return { text: (r.phase === 'ascent' ? 'Next: ' : 'Station: ') + st.name, short: st.name, dist: d, bearing: Math.atan2(q.x - wk.x, q.z - wk.z) }; }
    return { text: r.phase === 'summit' ? 'Summit reached' : "Cross the table to Maclear's Beacon", short: "the Beacon", dist: Math.round(Math.hypot(sm.x - wk.x, sm.z - wk.z)), bearing: Math.atan2(sm.x - wk.x, sm.z - wk.z) };
  }

  status() {
    const r = this.run, wk = this.w.walker, n = this.trail ? this.trail.nearest(wk.x, wk.z) : null;
    return { ok: true, active: this.active, phase: r && r.phase, timeSecs: r && +r.t.toFixed(1), stations: r && [...r.reached], onFoot: r && r.onFoot(), trailLength: this.trail && +this.trail.length.toFixed(1), progressM: n && +n.s.toFixed(1), offRouteM: n && +n.d.toFixed(1), stamina: +this.stamina.v.toFixed(1), exhausted: this.stamina.exhausted, weather: this.env && { ...this.env }, scrambles: this.scrambles.map(s => ({ id: s.id, kind: s.kind, s0: Math.round(s.s0), s1: Math.round(s.s1) })), photos: this.progress.viewpoints, dassies: this.progress.dassies, progress: { ...this.progress }, titles: titlesFor(this.progress).map(t => t.name), result: this.result || null, tread: [...this.chunks.keys()].length, climbing: this.climbing && this.climbing.id, cable: !!this.cable, veg: this.vegCount, detail: 'synthesised rock detail on surveyed DEM above ~110 m' };
  }
  command(c) {
    if (!this.active) return { ok: false, code: 'summit.region', msg: 'The Table Mountain hike is in the Cape Town region. Run {"cmd":"world.goto","place":"Cape Town"}.' };
    switch (c.cmd) {
      case 'world.summit.status': return this.status();
      case 'world.summit.start': return this.start();
      case 'world.summit.goto': return c.station === 'beacon' ? this.gotoBeacon() : this.gotoStation(c.station);
      case 'world.summit.photo': return this.photo();
      case 'world.summit.cable': return this.startCable(c.up === false ? 1 : c.up === true ? 0 : undefined);
      case 'world.summit.weather': { if (!WEATHER[c.state]) return { ok: false, code: 'summit.weather', msg: 'state must be one of ' + Object.keys(WEATHER).join(', '), path: 'state' }; this.weather.force(c.state); this.weather.forced = true; this.weather.blend = 1; return { ok: true, msg: 'Weather: ' + c.state }; }
      case 'world.summit.reset': { this.progress = blankProgress(); this.saveProgress(); this.run = new Run(this.trail, STATIONS, this.progress); this.vp.forEach(v => { v.taken = false; }); return { ok: true, msg: 'Progress cleared' }; }
      case 'world.summit.stamina': { this.stamina.v = clamp(+c.value, 0, 100); if (this.stamina.v > 25) this.stamina.exhausted = false; else if (this.stamina.v <= 0) this.stamina.exhausted = true; return { ok: true, stamina: this.stamina.v }; }
    }
    return { ok: false, code: 'summit.unknown', msg: 'Unknown summit command' };
  }
  clear() {
    for (const o of [...this.group.children]) { this.group.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
    this.chunks.clear(); this.vp = []; this.scrambles = []; this.dassies = []; this.baboons = []; this.birds = []; this.scramblesReady = false; this.vegMeshes = null; this.vegCenter = null; this.stationObjs = []; this.cab = null; if (this.hud) this.hud.hidden = true;
  }
  dispose() { this.clear(); if (this.hud) { this.hud.remove(); this.hud = null; } }
}
void MOTION; void medalFor; void MEDALS;
