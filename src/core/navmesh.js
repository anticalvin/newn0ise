// Navigation mesh service (Recast / Detour via recast-navigation-js, MIT, wasm; loaded lazily from assets/nav.js on the first nav.* command).
// The mesh is built from the scene's REAL solid geometry: every fixed collider (boxes, cylinders, spheres, convex hulls such as ramps) plus the ground.
// Stairs, ramps, floors and landings are walkable where Recast says the slope and step height allow it; walls, furniture and closed building shells are not.
// Doors are NOT solid in the mesh: a door is a gate. The walker opens a closed door before it crosses (interact `open`) and waits while the leaf swings.
// Off-mesh links (jump, climb, drop) are authored as `nav.link` entities and compiled into the mesh as Detour off-mesh connections.
// Pure geometry (collectNavSources / buildNavGeometry) has no DOM and runs in node for tests. Honest limits: dynamic obstacles are handled by rebuilding
// (debounced, solo mesh up to ~90 m, tiled above); crowd avoidance is Detour's, one agent size profile per mesh; no hierarchical planner yet.
import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { stream } from './rng.js';
import { NavWalker } from './navwalk.js';
import { seeded } from './navcmd.js';

const R32 = a => Math.round(a * 1e3) / 1e3;
export const NAV_DEFAULTS = { agentRadius: 0.38, agentHeight: 1.7, maxClimb: 0.45, maxSlope: 48, cellSize: 0.1, cellHeight: 0.1, margin: 10, maxExtent: 260 };
/** cheap content hash of what the mesh depends on: a door swinging or a prop being picked up does not change the mesh, a wall moving does */
export function sourceHash(src) { let h = 2166136261 >>> 0; const mix = v => { h = Math.imul(h ^ (Math.round(v * 100) | 0), 16777619) >>> 0; }; for (const k of src.colliders) { k.c.forEach(mix); (k.h || []).forEach(mix); if (k.q) k.q.forEach(mix); if (k.pts) mix(k.pts.length); } for (const l of src.links) { l.from.forEach(mix); l.to.forEach(mix); } for (const d of src.doors) { mix(d.x); mix(d.z); } return h; }
export const AREA = { ground: 1, door: 2, link: 3 };

// ---------- geometry ----------
const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
function put(G, v) { G.pos.push(v.x, v.y, v.z); return G.pos.length / 3 - 1; }
function boxInto(G, c, h, q) {
  _q.set(q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : 0, q ? q[3] : 1); const b = G.pos.length / 3;
  for (const sy of [-1, 1]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(G, _v.set(sx * h[0], sy * h[1], sz * h[2]).applyQuaternion(_q).add({ x: c[0], y: c[1], z: c[2] }));
  const f = (a, bb, cc, d) => G.idx.push(b + a, b + bb, b + cc, b + a, b + cc, b + d); f(0, 1, 2, 3); f(7, 6, 5, 4); f(0, 4, 5, 1); f(1, 5, 6, 2); f(2, 6, 7, 3); f(3, 7, 4, 0);
}
function prismInto(G, c, r, hh, q, n = 12) {
  _q.set(q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : 0, q ? q[3] : 1); const b = G.pos.length / 3;
  for (const y of [-hh, hh]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; put(G, _v.set(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(_q).add({ x: c[0], y: c[1], z: c[2] })); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; G.idx.push(b + i, b + n + i, b + n + j, b + i, b + n + j, b + j); }
  for (let i = 1; i < n - 1; i++) { G.idx.push(b, b + i + 1, b + i); G.idx.push(b + n, b + n + i, b + n + i + 1); }
}
function hullInto(G, c, pts, q) {
  const P = []; for (let i = 0; i + 2 < pts.length; i += 3) P.push(new THREE.Vector3(pts[i], pts[i + 1], pts[i + 2]));
  if (P.length < 4) return; const ch = new ConvexHull().setFromPoints(P); _q.set(q ? q[0] : 0, q ? q[1] : 0, q ? q[2] : 0, q ? q[3] : 1);
  const map = new Map(), vtx = p => { let k = map.get(p); if (k === undefined) { k = put(G, new THREE.Vector3().copy(p).applyQuaternion(_q).add({ x: c[0], y: c[1], z: c[2] })); map.set(p, k); } return k; };
  for (const f of ch.faces) { let e = f.edge; const first = vtx(e.head().point); e = e.next; let prev = vtx(e.head().point); for (e = e.next; e !== f.edge; e = e.next) { const cur = vtx(e.head().point); G.idx.push(first, prev, cur); prev = cur; } }
}
/** Colliders ({c, h, q, type, pts}) become one triangle soup; `ground(x,z)` is sampled on a grid inside `bounds` ([x0,z0,x1,z1]). Returns {positions, indices, bounds, tris}. */
export function buildNavGeometry({ colliders = [], ground = () => 0, bounds, step = 2 }) {
  const G = { pos: [], idx: [] };
  let [x0, z0, x1, z1] = bounds;
  const nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step)), H = new Float32Array((nx + 1) * (nz + 1));
  let flat = true, h00 = ground(x0, z0);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const h = ground(x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz); H[j * (nx + 1) + i] = h; if (Math.abs(h - h00) > 0.01) flat = false; }
  if (flat) { const b = put(G, { x: x0, y: h00, z: z0 }); put(G, { x: x1, y: h00, z: z0 }); put(G, { x: x1, y: h00, z: z1 }); put(G, { x: x0, y: h00, z: z1 }); G.idx.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  else { const base = G.pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) put(G, { x: x0 + (x1 - x0) * i / nx, y: H[j * (nx + 1) + i], z: z0 + (z1 - z0) * j / nz });
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; G.idx.push(a, d, b, a, c, d); } }
  for (const k of colliders) {
    if (!k || !k.c) continue;
    if (k.type === 'cyl') prismInto(G, k.c, k.h[0], k.h[1], k.q); else if (k.type === 'ball') prismInto(G, k.c, k.h[0], k.h[0], k.q, 8);
    else if (k.type === 'hull') hullInto(G, k.c, k.pts || [], k.q); else if (k.h) boxInto(G, k.c, k.h, k.q);
  }
  return { positions: new Float32Array(G.pos), indices: new Uint32Array(G.idx), bounds: [x0, z0, x1, z1], tris: G.idx.length / 3 };
}
/** Bounds around every collider, padded, at least `min` wide, clamped to the world. */
export function navBounds(colliders, o = {}) {
  const m = o.margin ?? NAV_DEFAULTS.margin, lim = o.maxExtent ?? NAV_DEFAULTS.maxExtent / 2, min = o.min ?? 24; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const k of colliders) { if (!k || !k.c) continue; const r = k.type === 'hull' ? 4 : Math.hypot(k.h[0], k.h[1], k.h[2] ?? 0); x0 = Math.min(x0, k.c[0] - r); x1 = Math.max(x1, k.c[0] + r); z0 = Math.min(z0, k.c[2] - r); z1 = Math.max(z1, k.c[2] + r); }
  if (!isFinite(x0)) { x0 = z0 = -min / 2; x1 = z1 = min / 2; }
  x0 -= m; z0 -= m; x1 += m; z1 += m; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = Math.max(min / 2, (x1 - x0) / 2), hd = Math.max(min / 2, (z1 - z0) / 2);
  const cl = v => Math.max(-lim, Math.min(lim, v));
  return [cl(cx - hw), cl(cz - hd), cl(cx + hw), cl(cz + hd)];
}
/** The app's fixed solids and doors. Dynamic props, vehicles and held items are excluded: they are obstacles for the crowd, not for the mesh. */
export function collectNavSources(app) {
  const E = app.entities, cols = [], doors = [], links = [];
  if (E) E.rt.forEach((rt, id) => {
    const rec = E.recs.get(id); if (!rec || rec.visible === false || rt.held) return;
    if (rec.prefab === 'interact.door') { const p = rec.transform.position, w = +rec.parameters.width || 1; doors.push({ id, x: p[0], y: p[1], z: p[2], yaw: rec.transform.rotation[1] || 0, width: w });
      // a closed door is a gate (crossable: the walker opens it); an open, settled leaf is a solid slab beside the doorway and stays in the mesh as an obstacle
      const iw = app.lv && app.lv.rt ? app.lv.rt.interact : app._iw, e = iw && iw.entries.get(id); if (e && e.st.open && !e.moving) { try { cols.push(...rt.colliders()); } catch (er) { /* no leaf */ } } return; }
    if (rec.prefab === 'nav.link') { const p = rec.transform.position, dl = rec.parameters.delta || [0, 0, 3], to = [p[0] + dl[0], p[1] + dl[1], p[2] + dl[2]]; links.push({ id, from: p.slice(), to: to.slice(), kind: rec.parameters.kind || 'jump', bidirectional: rec.parameters.bidirectional !== false }); return; }
    if (rec.components.collider && rec.components.collider.type === 'dynamic') return;
    try { cols.push(...rt.colliders()); } catch (e) { /* a prefab without colliders */ }
  });
  if (app.propCols) cols.push(...app.propCols); if (app.worlds) for (const w of app.worlds) if (w.colliders) cols.push(...w.colliders);
  return { colliders: cols, doors, links };
}

// ---------- the service ----------
export class NavService {
  /** loader: () => Promise<module with init, generateSoloNavMesh, ...>. Default: the lazily loaded browser bundle next to core.js. */
  constructor(app, { loader } = {}) {
    this.a = app; this.loader = loader || (() => import(/* @vite-ignore */ new URL('./nav.js', import.meta.url).href)); this.R = null; this.navMesh = null; this.query = null; this.crowd = null;
    this.info = null; this.doors = []; this.links = []; this.walkers = new Set(); this.rev = 0; this.builtRev = -1; this.dirtyAt = 0; this.auto = true; this.autoBuild = true; this.debugGroup = null; this.building = null; this.rng = stream('core/nav');
  }
  async load() { if (this.R) return this.R; const m = await this.loader(); await m.init(); this.R = m; return m; }
  get ready() { return !!this.navMesh; }
  dirty() { this.rev++; this.dirtyAt = performance.now(); }
  async build(o = {}) {
    if (this.building) return this.building; return this.building = (async () => { try { return await this._build(o); } finally { this.building = null; } })();
  }
  async _build(o) {
    const R = await this.load(), P = { ...NAV_DEFAULTS, ...(this.last || {}), ...o }, t0 = performance.now(), src = o.sources || collectNavSources(this.a);
    const bounds = o.bounds || navBounds(src.colliders, P), a = this.a, ground = o.ground || ((x, z) => { try { return a.ground ? a.ground.heightAt(x, z) : 0; } catch (e) { return 0; } });
    const geo = buildNavGeometry({ colliders: src.colliders, ground, bounds, step: 2 }), ext = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]);
    const cs = ext > 200 ? Math.max(P.cellSize, 0.2) : ext > 100 ? Math.max(P.cellSize, 0.15) : P.cellSize, ch = P.cellHeight;
    const cfg = { cs, ch, walkableSlopeAngle: P.maxSlope, walkableHeight: Math.ceil(P.agentHeight / ch - 1e-6), walkableClimb: Math.floor(P.maxClimb / ch + 1e-6), walkableRadius: Math.ceil(P.agentRadius / cs - 1e-6), maxEdgeLen: Math.floor(12 / cs), minRegionArea: 8, mergeRegionArea: 20, maxSimplificationError: 0.5, detailSampleDist: Math.max(1, cs * 6), detailSampleMaxError: ch * 1 };
    const offMeshConnections = src.links.map(l => ({ startPosition: { x: l.from[0], y: l.from[1], z: l.from[2] }, endPosition: { x: l.to[0], y: l.to[1], z: l.to[2] }, radius: 0.5, bidirectional: l.bidirectional, area: AREA.link, flags: 1 }));
    let res; const tiled = ext > 90;
    if (tiled) res = R.generateTiledNavMesh(geo.positions, geo.indices, { ...cfg, tileSize: 64, offMeshConnections }); else res = R.generateSoloNavMesh(geo.positions, geo.indices, { ...cfg, offMeshConnections });
    if (!res.success) { this.info = { ok: false, error: res.error || 'Recast could not build a mesh from this scene.' }; return { ok: false, code: 'nav.build', msg: this.info.error + ' Add a floor or ground and try again.' }; }
    this.dispose(false); this.navMesh = res.navMesh; this.query = new R.NavMeshQuery(this.navMesh); this.last = { agentRadius: P.agentRadius, agentHeight: P.agentHeight, maxClimb: P.maxClimb, maxSlope: P.maxSlope, cellSize: P.cellSize };
    this.doors = src.doors; this.links = src.links; this.builtRev = this.rev; this.hash = sourceHash(src); const pm = R.getNavMeshPositionsAndIndices(this.navMesh), ms = performance.now() - t0;
    this.polyTris = { positions: pm[0], indices: pm[1] }; this.area = this._area(pm[0], pm[1]);
    this.info = { ok: true, tiled, cellSize: cs, bounds: bounds.map(R32), sourceTris: geo.tris, colliders: src.colliders.length, navTris: pm[1].length / 3, walkableArea: +this.area.toFixed(1), doors: this.doors.length, links: this.links.length, buildMs: +ms.toFixed(1), agent: { radius: P.agentRadius, height: P.agentHeight, maxClimb: P.maxClimb, maxSlope: P.maxSlope } };
    if (this.debugGroup) this.debug(true); this.rebuildCrowd();
    return { ok: true, msg: `Navigation built: ${this.info.navTris} triangles, ${this.info.walkableArea} m² walkable, ${this.info.buildMs} ms`, ...this.info };
  }
  _area(p, ix) { let s = 0; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; s += Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2])) / 2; } return s; }
  /** true when the scene's solid geometry changed since the last build (a swinging door or a moved prop does not count) */
  stale() { if (!this.ready) return false; if (this.builtRev === this.rev) return false; if (sourceHash(collectNavSources(this.a)) === this.hash) { this.builtRev = this.rev; return false; } return true; }
  status() { return { ok: true, msg: this.ready ? 'Navigation ready' : 'No navigation mesh yet. Run {"cmd":"nav.build"}.', ready: this.ready, stale: this.stale(), library: this.R ? 'recast-navigation 0.44.0 (wasm)' : 'not loaded', walkers: this.walkers.size, ...(this.info || {}) }; }
  // ----- queries -----
  P3(p) { return Array.isArray(p) ? { x: +p[0], y: +p[1], z: +p[2] } : { x: +p.x, y: +p.y, z: +p.z }; }
  nearest(p, ext = { x: 1.5, y: 2.5, z: 1.5 }) { if (!this.query) return null; const r = this.query.findNearestPoly(this.P3(p), { halfExtents: ext }); return r.success && r.nearestRef ? { ref: r.nearestRef, point: [r.nearestPoint.x, r.nearestPoint.y, r.nearestPoint.z] } : null; }
  path(from, to, ext) {
    if (!this.query) return { ok: false, code: 'nav.none', msg: 'Build navigation first: {"cmd":"nav.build"}.' };
    const s = this.nearest(from, ext), e = this.nearest(to, ext); if (!s) return { ok: false, code: 'nav.off', msg: 'The start is not near walkable ground.' }; if (!e) return { ok: false, code: 'nav.off', msg: 'The destination is not near walkable ground.' };
    const r = this.query.computePath({ x: s.point[0], y: s.point[1], z: s.point[2] }, { x: e.point[0], y: e.point[1], z: e.point[2] }, { halfExtents: ext || { x: 1.5, y: 2.5, z: 1.5 } });
    if (!r.success || !r.path.length) return { ok: false, code: 'nav.nopath', msg: 'No walkable route between those points (a wall, gap or closed shell is in the way).' };
    const pts = r.path.map(v => [R32(v.x), R32(v.y), R32(v.z)]); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    const end = pts[pts.length - 1], partial = Math.hypot(end[0] - e.point[0], end[2] - e.point[2]) > 0.6;
    return { ok: true, msg: partial ? 'Partial route (destination not reachable)' : 'Route found', points: pts, length: +len.toFixed(2), partial, doors: this.doorsAlong(pts).map(d => d.id) };
  }
  doorsAlong(pts) { const out = []; for (const d of this.doors) { let best = 9; for (let i = 1; i < pts.length; i++) best = Math.min(best, segDist(pts[i - 1], pts[i], d)); if (best < 0.9) out.push(d); } return out; }
  /** deterministic random walkable point (area-weighted over the mesh triangles) from a seeded rng function */
  randomPoint(rnd = this.rng) {
    const T = this.polyTris; if (!T) return null; const ix = T.indices, p = T.positions, n = ix.length / 3; if (!n) return null;
    if (!this.cum || this.cum.length !== n) { this.cum = new Float64Array(n); let s = 0; for (let i = 0; i < n; i++) { const a = ix[i * 3] * 3, b = ix[i * 3 + 1] * 3, c = ix[i * 3 + 2] * 3; s += Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2])) / 2; this.cum[i] = s; } }
    const r = rnd() * this.cum[n - 1]; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] < r) lo = m + 1; else hi = m; }
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const a = ix[lo * 3] * 3, b = ix[lo * 3 + 1] * 3, c = ix[lo * 3 + 2] * 3, w = 1 - u - v;
    return [p[a] * w + p[b] * u + p[c] * v, p[a + 1] * w + p[b + 1] * u + p[c + 1] * v, p[a + 2] * w + p[b + 2] * u + p[c + 2] * v];
  }
  walker(actor, o = {}) { return new NavWalker(this, actor, { ...o, rnd: seeded(o.seed || 1) }); }
  // ----- crowd -----
  rebuildCrowd() { if (!this.R || !this.navMesh) return; this.crowd && this.crowd.destroy(); this.crowd = new this.R.Crowd(this.navMesh, { maxAgents: 64, maxAgentRadius: 0.6 }); for (const w of this.walkers) w.agent = null; }
  addAgent(pos, o = {}) { if (!this.crowd) return null; return this.crowd.addAgent({ x: pos[0], y: pos[1], z: pos[2] }, { radius: 0.35, height: 1.7, maxAcceleration: 6, maxSpeed: 1.4, collisionQueryRange: 2.5, pathOptimizationRange: 8, separationWeight: 2, ...o }); }
  tick(dt) {
    if (this.ready && this.auto && this.builtRev !== this.rev && !this.building && performance.now() - this.dirtyAt > 400 && this.walkers.size && this.stale()) this.build().catch(() => {});   // doors, walls and furniture changed: refresh while people are walking
    if (this.crowd && this.walkers.size) this.crowd.update(Math.min(dt, 0.1));
  }
  // ----- debug view: the navmesh as a translucent overlay, current paths as lines -----
  debug(on = true) {
    if (this.debugGroup) { this.a.scene.remove(this.debugGroup); this.debugGroup.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); this.debugGroup = null; }
    if (!on || !this.polyTris) return { ok: true, msg: 'Navigation view off', on: false };
    const g = new THREE.Group(); g.name = 'nav-debug'; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.polyTris.positions), 3)); geo.setIndex(Array.from(this.polyTris.indices));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x3fd0b4, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.y = 0.04; m.renderOrder = 5;
    const w = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0x9ff4e0, transparent: true, opacity: 0.5, depthWrite: false })); w.position.y = 0.05; g.add(m, w);
    for (const d of this.doors) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), new THREE.MeshBasicMaterial({ color: 0xffc857 })); s.position.set(d.x, d.y + 1.1, d.z); g.add(s); }
    for (const l of this.links) { const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...l.from), new THREE.Vector3(...l.to)]), new THREE.LineBasicMaterial({ color: 0xff7ad9 })); g.add(ln); }
    this.debugGroup = g; this.a.scene.add(g); return { ok: true, msg: 'Navigation view on', on: true, triangles: this.info.navTris };
  }
  drawPath(points) { if (!this.debugGroup) return; if (this.pathLine) { this.debugGroup.remove(this.pathLine); this.pathLine.geometry.dispose(); } const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p[0], p[1] + 0.12, p[2]))), new THREE.LineBasicMaterial({ color: 0xffffff })); ln.renderOrder = 9; this.pathLine = ln; this.debugGroup.add(ln); }
  dispose(all = true) { if (this.debugGroup) this.debug(false); this.crowd && this.crowd.destroy(); this.crowd = null; if (this.navMesh) { this.navMesh.destroy(); this.navMesh = null; } this.query = null; this.cum = null; this.polyTris = null; if (all) { this.walkers.clear(); this.R = null; } }
}
function segDist(a, b, d) { const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1e-9; let t = ((d.x - a[0]) * dx + (d.z - a[2]) * dz) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(a[0] + dx * t - d.x, a[2] + dz * t - d.z); }
