// Streaming runtime: the one place every world plugs into. A WORLD (provider) describes how to build its sectors; the runtime decides which sectors exist, in what detail, and
// when, with a per-frame time budget, so nothing hitches and memory stays bounded however fast you travel. See docs/STREAMING.md.
//
// A world provider is a plain object:
//   { id, size, bounds?, ground(x,z), 
//     buildProxy?(sx,sz) -> res | null            cheap, synchronous: impostor of the big structures only
//     *buildFull?(sx,sz, done)  OR  buildFull?(sx,sz) -> res    real models. A generator is stepped under the frame budget; call done(res) (or return res) when finished
//     colliderFloor?: true                         sectors hold their own ground colliders (so the safe floor matters)
//     foci?(): extra foci [{x,z,vx,vz}]            e.g. a cinematic camera }
// A res (resource) is { obj?: THREE.Object3D, bytes?, dispose?(), setFade?(f) }. obj is added to the world group when ready and disposed (geometry, materials, textures) on unload.
import * as THREE from 'three';
import { SectorGrid, planWindow, capPlan, pickProfile, PROFILES, sectorKey } from './grid.js';
import { LoadQueue } from './queue.js';
import { ModelSlots, InstancePool, PRIO } from './pools.js';
import { OutrunGuard } from './outrun.js';
import { stepFade } from './fade.js';
import { setFade, disposeTree, bytesOf } from './fadeshader.js';
import { createOverlay } from './overlay.js';
import { createTestWorld, TEST_GROUND_Y } from './testworld.js';

export class Streaming {
  constructor(app, opts = {}) {
    this.a = app; const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
    this.hw = { mobile: !!(typeof navigator !== 'undefined' && (navigator.userAgentData ? navigator.userAgentData.mobile : /Android|iPhone|iPad/i.test(navigator.userAgent || ''))), memGB: typeof navigator !== 'undefined' ? navigator.deviceMemory || 8 : 8, cores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8 };
    this.profName = q.get('stream') && PROFILES[q.get('stream')] ? q.get('stream') : null; this.prof = this.profName ? PROFILES[this.profName] : pickProfile(this.hw); if (!this.profName) this.profName = Object.keys(PROFILES).find(k => PROFILES[k] === this.prof);
    this.queue = new LoadQueue(); this.sectors = new Map(); this.world = null; this.grid = null; this.plan = null; this.root = new THREE.Group(); this.root.name = 'stream'; app.scene.add(this.root);
    this.pools = { cars: new ModelSlots({ slots: 5, load: t => ({ type: t }), unload: (t, d) => d && d.dispose && d.dispose() }), peds: new ModelSlots({ slots: 6 }), props: new ModelSlots({ slots: 8 }) };
    this.meshPool = new InstancePool({ create: () => null, max: 0 });
    this.guard = null; this.floor = null; this.t = 0; this.lastPlanT = -1; this.lastCell = ''; this.vel = new Map(); this.prevF = new Map(); this.cap = { ms: 0, frames: 0 };
    this.stats = { loadedFull: 0, loadedProxy: 0, unloaded: 0, built: 0, bytes: 0, voidRescues: 0, floorFrames: 0, dragFrames: 0, maxFrameMs: 0, builtMs: 0, popIns: 0 };
    this.enabled = true; this.overlay = createOverlay(this); if (q.get('stream_overlay') === '1' || q.get('debug') === '1') this.overlay.show(true);
  }
  setProfile(name) { if (!PROFILES[name]) return false; this.profName = name; this.prof = PROFILES[name]; this.lastPlanT = -1; return true; }
  // ---- attaching a world ----
  attach(world) {
    this.detach(); this.world = world; this.grid = new SectorGrid({ size: world.size || 64, bounds: world.bounds || null }); this.sectors.clear(); this.plan = null; this.lastPlanT = -1;
    const a = this.a, P = a.player;
    this.guard = new OutrunGuard({ ready: (x, z) => this.isReady(x, z), ground: (x, z) => world.ground(x, z), voidDepth: world.voidDepth ?? 6, spawn: P ? [P.pos.x, P.pos.y, P.pos.z] : null });
    if (world.onAttach) world.onAttach(this); return world;
  }
  detach() {
    for (const s of [...this.sectors.values()]) this.dropAll(s); this.sectors.clear(); this.queue = new LoadQueue();
    if (this.floor) { try { this.a.phys.world.removeCollider(this.floor, false); } catch (e) { /* world already gone */ } this.floor = null; }
    if (this.world && this.world.onDetach) this.world.onDetach(this); this.world = null; this.guard = null; this.plan = null;
  }
  isReady(x, z) { if (!this.world) return true; if (!this.world.colliderFloor) return true; const [sx, sz] = this.grid.at(x, z); if (!this.grid.inside(sx, sz)) return true; const s = this.sectors.get(sectorKey(sx, sz)); return !!(s && s.full && s.fullReady); }
  // Every world without its own sectors still gets outrun protection: a void rescue (fell far below the ground: back to the last safe spot) and the debug overlay.
  attachGeneric(id = 'world') {
    const a = this.a; return this.attach({ id, size: 128, colliderFloor: false, voidDepth: 30, noFade: true, ground: (x, z) => a.ground.heightAt(x, z), suspend: () => !!(a.geo && a.geo.active) || !!(a.voxelGround && a.voxelGround.active) });   // the streamed country and diggable ground own their own floor
  }
  // The synthetic streamed city (testworld.js): used by the benchmark and the smoke test, and by anyone who wants to see streaming work. eager:true builds everything up front (the naive baseline).
  startTestWorld({ eager = false, extent = 1536, profile = null, density = 1 } = {}) {
    const a = this.a, P = a.player; if (profile) { if (profile === 'eager') { this.profName = 'eager'; this.prof = PROFILES.eager; } else this.setProfile(profile); } else if (eager) { this.profName = 'eager'; this.prof = PROFILES.eager; } else if (this.profName === 'eager') this.setProfile(pickProfile(this.hw) === PROFILES.phone ? 'phone' : 'desktop');
    this.attach(createTestWorld(a, { eager, extent, density })); P.respawn(0, 0, 0, TEST_GROUND_Y + 0.3); if (a.rig) { a.rig.setView(0, 0.2, 6); a.rig.snap(); } return { ok: true, world: this.world.id, profile: this.profName, extent, groundY: TEST_GROUND_Y };
  }
  // ---- foci: the camera, the player (or the car being driven), plus anything the world adds ----
  foci(dt) {
    const a = this.a, out = [], seen = (id, p) => { const o = this.prevF.get(id); let vx = 0, vz = 0; if (o && dt > 0) { vx = (p.x - o.x) / dt; vz = (p.z - o.z) / dt; if (Math.hypot(vx, vz) > 400) { vx = vz = 0; } const k = this.vel.get(id) || { x: 0, z: 0 }; vx = k.x + (vx - k.x) * 0.25; vz = k.z + (vz - k.z) * 0.25; } this.vel.set(id, { x: vx, z: vz }); this.prevF.set(id, { x: p.x, z: p.z }); return { x: p.x, z: p.z, vx, vz }; };
    const P = a.driving ? a.driving.cp || a.driving.pos : a.player && a.player.pos; if (P) out.push({ ...seen('player', P), id: 'player' });
    if (a.camera) out.push({ ...seen('camera', a.camera.position), id: 'camera', radiusScale: 1 });
    if (this.world && this.world.foci) for (const f of this.world.foci()) out.push(f);
    return out;
  }
  // ---- per-frame ----
  tick(dt) {
    if (!this.enabled || !this.world || (this.world.suspend && this.world.suspend())) return; const t0 = performance.now(); this.t += dt; const w = this.world, g = this.grid, foci = this.foci(dt);
    const key = foci.map(f => g.at(f.x, f.z).join(',')).join('|'), moving = foci.some(f => Math.hypot(f.vx || 0, f.vz || 0) > 4);
    if (key !== this.lastCell || this.t - this.lastPlanT > (moving ? 0.1 : 0.4)) { this.lastCell = key; this.lastPlanT = this.t; this.replan(foci); }
    this.queue.pump(this.budgetMs());
    if (w.tick) w.tick(this, dt); else this.fades(dt); this.protect(dt);
    this.pools.cars.decay(); this.pools.peds.decay(); this.pools.props.decay();
    if (this.overlay.on) this.overlay.update();
    const ms = performance.now() - t0; this.cap.ms += ms; this.cap.frames++; if (ms > this.stats.maxFrameMs) this.stats.maxFrameMs = ms;
  }
  budgetMs() { const fps = this.a.fps || 60; return this.prof.budgetMs * (fps < 30 ? 0.5 : 1) * (this.queue.length > 40 ? 1.5 : 1); }   // lower when the frame is already slow, a little more when far behind
  replan(foci) {
    const prof = this.prof, plan = capPlan(planWindow(this.grid, foci, prof, this.plan), prof); this.plan = plan; const q = this.queue, w = this.world;
    for (const [key, p] of plan) {
      let s = this.sectors.get(key); if (!s) { if (p.want === 'none') continue; s = { key, sx: p.sx, sz: p.sz, state: 'none', proxy: null, full: null, f: 0, fullReady: false, want: p.want, d: p.d }; this.sectors.set(key, s); }
      s.want = p.want; s.d = p.d;
      const lo = p.prio, wantProxy = p.want !== 'none' && w.buildProxy;
      if (wantProxy && !s.proxy && !q.has(key, 'proxy')) q.add({ key, kind: 'proxy', prio: lo - 5000, run: () => this.buildProxy(s) });
      if (p.want === 'full' && w.buildFull && !s.full && !q.has(key, 'full')) q.add({ key, kind: 'full', prio: lo, run: () => this.buildFull(s) });
      if (p.want === 'full') q.cancel(key, 'dropfull');
      if (p.want !== 'full' && s.full) q.add({ key, kind: 'dropfull', prio: lo, run: () => { if (s.want !== 'full') this.dropFull(s); } });
      if (p.want === 'none') { q.cancel(key, 'full'); q.cancel(key, 'proxy'); q.add({ key, kind: 'unload', prio: lo, run: () => { if (s.want === 'none') this.dropAll(s); } }); } else q.cancel(key, 'unload');
    }
    // sectors that left the planning area altogether
    for (const [key, s] of this.sectors) if (!plan.has(key)) { s.want = 'none'; this.queue.cancel(key, 'full'); this.queue.cancel(key, 'proxy'); this.queue.add({ key, kind: 'unload', prio: 1e6, run: () => { if (s.want === 'none') this.dropAll(s); } }); }
  }
  attachRes(s, res, kind) { if (!res) return null; if (res.obj) { res.obj.userData.sector = s.key; this.root.add(res.obj); } if (res.bytes == null && res.obj) res.bytes = bytesOf(res.obj); this.stats.bytes += res.bytes || 0; res.kind = kind; return res; }
  buildProxy(s) { const t = performance.now(); const r = this.world.buildProxy(s.sx, s.sz); s.proxy = r ? this.attachRes(s, r, 'proxy') : null; if (s.proxy) { s.proxyVisible = true; this.stats.loadedProxy++; if (s.proxy.setFade) s.proxy.setFade(s.full && s.fullReady ? s.f : 0); } this.stats.builtMs += performance.now() - t; }
  *buildFull(s) {
    const t0 = performance.now(), w = this.world; let res = null; const done = r => { res = r; };
    const it = w.buildFull(s.sx, s.sz, done);
    if (it && typeof it.next === 'function') { for (;;) { const r = it.next(); if (r.done) { if (r.value) res = r.value; break; } if (s.want !== 'full' && !res) { /* sector no longer wanted: abandon */ it.return && it.return(); this.queue.cancelled++; return; } yield; } }
    else if (it) res = it;
    if (s.want === 'none' && res) { this.disposeRes(res, false); return; }
    s.full = res ? this.attachRes(s, res, 'full') : null; if (s.full) { s.fullReady = true; s.f = this.world.noFade ? 1 : 0; if (s.full.setFade) s.full.setFade(s.f); if (s.full.obj) s.full.obj.visible = true; this.stats.loadedFull++; this.stats.built++; }
    this.stats.builtMs += performance.now() - t0;
  }
  disposeRes(r, count = true) { if (!r) return; this.stats.bytes -= r.bytes || 0; if (r.dispose) r.dispose(); if (r.obj) { r.obj.removeFromParent(); disposeTree(r.obj); } if (count) this.stats.unloaded++; }
  dropFull(s) { if (!s.full) return; this.disposeRes(s.full); s.full = null; s.fullReady = false; s.f = 0; if (s.proxy && s.proxy.setFade) s.proxy.setFade(0); if (s.proxy && s.proxy.obj) s.proxy.obj.visible = true; }
  dropAll(s) { this.dropFull(s); if (s.proxy) { this.disposeRes(s.proxy, false); s.proxy = null; } this.sectors.delete(s.key); }
  // ---- fades: the real model dithers in over the impostor, the impostor goes once it is complete ----
  fades(dt) {
    const secs = this.prof.fade;
    for (const s of this.sectors.values()) {
      if (!s.full || !s.fullReady) continue; const was = s.f; s.f = stepFade(s.f, dt, 1, secs); if (s.f === was) continue;
      if (s.full.setFade) s.full.setFade(s.f);
      if (s.proxy) { if (s.proxy.setFade) s.proxy.setFade(s.f); if (s.proxy.obj) s.proxy.obj.visible = s.f < 1; }
    }
  }
  // ---- outrun protection ----
  protect(dt) {
    const a = this.a, P = a.player, g = this.guard; if (!P || !g || !P.alive) return; const car = a.driving, body = car && car.body, pos = car ? (car.cp || car.pos) : P.pos;
    let vx, vz; if (car && body) { const v = body.linvel(); vx = v.x; vz = v.z; } else { vx = P.vel.x; vz = P.vel.z; }
    const r = g.update({ x: pos.x, y: pos.y, z: pos.z }, { x: vx, z: vz }, this.t);
    if (r.drag > 0) { const k = Math.exp(-r.drag * dt); if (car && body) { const v = body.linvel(); body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); } else { P.vel.x *= k; P.vel.z *= k; } this.stats.dragFrames++; }
    this.moveFloor(r.floorY, pos); if (r.floorY !== null) this.stats.floorFrames++;
    if (r.rescue) { this.stats.voidRescues++; const s = r.rescue; if (car && car.reset) car.reset(s.x, s.y, s.z, car.yaw ? car.yaw() : 0); else { P.respawn(s.x, s.z, P.yaw || 0, s.y); } if (a.rig) a.rig.snap && a.rig.snap(); }
  }
  // the safe floor: one big static slab that follows the player at the last known ground height while the real ground is still loading
  moveFloor(y, pos) {
    const ph = this.a.phys; if (!ph || !ph.ready) return;
    if (!this.floor) { try { this.floor = ph.world.createCollider(ph.R.ColliderDesc.cuboid(14, 0.5, 14).setTranslation(0, -1000, 0).setFriction(0.9)); } catch (e) { return; } }
    this.floor.setTranslation(y === null ? { x: 0, y: -1000, z: 0 } : { x: pos.x, y: y - 0.5, z: pos.z });
  }
  // ---- reports ----
  report() {
    const info = this.a.renderer.info, byState = { full: 0, proxy: 0, none: 0 }; for (const s of this.sectors.values()) byState[s.full ? 'full' : s.proxy ? 'proxy' : 'none']++;
    const pool = o => ({ resident: o.resident.length, slots: o.slots, loads: o.loads, evictions: o.evictions, misses: o.misses });
    return { world: this.world && this.world.id, profile: this.profName, sectors: { ...byState, total: this.sectors.size }, queue: this.queue.length, queueDone: this.queue.done, queueCancelled: this.queue.cancelled, maxStepMs: +this.queue.maxStepMs.toFixed(2),
      memoryMB: +(this.stats.bytes / 1048576).toFixed(2), geometries: info.memory.geometries, textures: info.memory.textures, calls: info.render.calls, triangles: info.render.triangles,
      pools: { cars: pool(this.pools.cars), peds: pool(this.pools.peds), props: pool(this.pools.props) }, guard: this.guard ? { rescues: this.guard.rescues, floorFrames: this.guard.floorFrames, drag: +this.guard.drag.toFixed(2) } : null,
      stats: { ...this.stats, bytes: undefined }, avgMsPerFrame: +(this.cap.ms / Math.max(1, this.cap.frames)).toFixed(3) };
  }
}
export { PRIO };
