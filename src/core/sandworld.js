// SandWorld: connects the granular SandSim (sandsim.js) to the rest of Core. One system, no second terrain:
//  - the sim's surface is mirrored into terrain.h (1 m, box-averaged) so physics, placement and the mesh follow dunes and heaps,
//  - the fine 0.25 m surface goes to the terrain shader as a texture, so ruts, footprints and heap faces are lit at full detail,
//  - wheels and feet press into it (sinkage, drag, traction, ruts, berms), a pour tool and the `sand.*` commands add and remove sand,
//  - "is this sand" for audio, traction and vegetation is the sim's loose-sand thickness (surface class `sand`).
import * as THREE from 'three';
import { SandSim, SAND } from './sandsim.js';
import { clamp, smooth } from './util.js';
import { W as TW, S as TS, PN } from './terrain.js';


const DEPTH = 1.25;   // metres of loose sand over bedrock where the terrain is sandy

export class SandWorld {
  constructor(app) {
    this.a = app; this.sim = new SandSim({ seed: 7 }); this.G = this.sim.G; this.on = true; this.ready = false; this.rev = -1; this.pendingTerrainRev = -1; this.stale = true; this.extAt = 0; this.sources = []; this.lastBump = 0;
    this.budgetMs = 4; this.iters = 8; this.t = 0; this.ms = 0; this.frames = 0;
    const T = SAND.tile;
    this.tex = new THREE.DataTexture(this.sim.F, this.G, this.G, THREE.RedFormat, THREE.FloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping; this.tex.generateMipmaps = false;
    this.tileBuf = new Float32Array(T * T); this.tileTex = new THREE.DataTexture(this.tileBuf, T, T, THREE.RedFormat, THREE.FloatType); this.tileTex.minFilter = this.tileTex.magFilter = THREE.NearestFilter;
    this.out = { active: false, y: 0, mu: 1, drag: 0, sink: 0, nx: 0, ny: 1, nz: 0, thick: 0 }; this.nv = { x: 0, y: 1, z: 0 };
  }
  get uniforms() { return this.a.terrain.uniforms; }

  /** Rebuild the sim from the terrain (after a new scene, load, undo or sculpt). Loose sand lives where the terrain is sand: painted sand, or low gently sloped beach. */
  rebuild() {
    const a = this.a, T = a.terrain, P = T.paint, wl = a.water.level, biome = ['city', 'desert', 'highlands'].includes(T.preset), S = TS, reactive=a.level&&a.levelSurface==='reactive-sand',road=reactive?a.surface?.():null;this.roadRev=a.entities?.rev;
    this.sim.load((x, z) => T.hAt(x, z), (x, z) => {
      const h = T.hAt(x, z); if (!reactive&&h < wl + 0.04 || road?.driveRoadAt(x,z,h)) return 0;
      { const sc = T.hasSurf ? T.surfAt(x, z) : 0; if (sc > 0 && sc < 15) return 0; }   // developed ground (roads, pavements, plots, planters) is never loose sand: the granular system stays out of city worlds
      const pi = clamp(((x / S + 0.5) * PN) | 0, 0, PN - 1), pj = clamp(((z / S + 0.5) * PN) | 0, 0, PN - 1), o = (pj * PN + pi) * 4;
      let w = reactive?1:P[o + 2] / 255; if (!biome&&!reactive) w = Math.max(w, smooth(2.6, 2.1, h)); w -= P[o] / 255 + P[o + 1] / 255; if (w <= 0.25) return 0;
      const e = 1.0, ny = 2 * e / Math.hypot(T.hAt(x - e, z) - T.hAt(x + e, z), 2 * e, T.hAt(x, z - e) - T.hAt(x, z + e)); if (ny < 0.87) return 0;   // steeper than ~29 deg is rock or hard-pack, not loose sand
      return DEPTH * smooth(0.25, 0.6, w);
    });
    this.rev = T.rev; this.pendingTerrainRev = T.rev; this.stale = false; this.ready = true; this.sources.length = 0; this.sim.dirty.fill(0);
    this.syncAll(false);
  }
  /** Poured dune field for the desert biome (replaces the noise ripples): seeded heaps, relaxed to their angle of repose, written into the terrain. */
  buildDesert(seed = 31) {
    this.rebuild(); const sim = this.sim, T = this.a.terrain;
    const ok = (x, z) => Math.hypot(x, z) > 24 && Math.hypot(x, z) < 96 && sim.thick(x, z) > 0.6;
    const r = (n) => { let s = seed * 9301 + n * 49297; s = (s ^ (s << 13)) >>> 0; return (s % 100000) / 100000; };
    let placed = 0;
    for (let n = 0; n < 160 && placed < 20; n++) {
      const x = (r(n * 3) - 0.5) * 190, z = (r(n * 3 + 1) - 0.5) * 190; if (!ok(x, z)) continue;
      const vol = 70 + 110 * r(n * 3 + 2), L = 5 + 5 * r(n + 900); placed++;
      for (let k = 0; k < 12; k++) { const t = (k / 11 - 0.5) * L, px = x + Math.cos(0.5) * t, pz = z + Math.sin(0.5) * t; if (ok(px, pz)) sim.deposit(px, pz, vol / 12, 1.1); }
    }
    const it = sim.settle(700); this.syncAll(true); this.a.afterTerrain && this.a.afterTerrain(true); return { dunes: placed, iterations: it, volume: sim.volume() };
  }

  /** Mirror sim tiles into terrain.h (box average of the 4x4 cells under each 1 m node) and the shader texture. */
  syncAll(bump) { this.sim.dirty.fill(1); this.syncDirty(bump, true); }
  syncDirty(bump = true, full = false) {
    const sim = this.sim, T = this.a.terrain, G = this.G, F = sim.F, TL = sim.T, TG = sim.TG, per = TL / 4, h = T.h; let dev = 0, any = false, tiles = 0;
    const rn = this.a.renderer, tex = this.tex;
    sim.eachDirty((tx, tz) => {
      any = true; tiles++;
      const n0 = tx * per, n1 = Math.min(TW - 1, tx * per + per), m0 = tz * per, m1 = Math.min(TW - 1, tz * per + per);
      for (let nj = m0; nj <= m1; nj++) for (let ni = n0; ni <= n1; ni++) {
        let s = 0, c = 0; for (let dj = -2; dj <= 1; dj++) { const j = nj * 4 + dj; if (j < 0 || j >= G) continue; for (let di = -2; di <= 1; di++) { const i = ni * 4 + di; if (i < 0 || i >= G) continue; s += F[j * G + i]; c++; } }
        const v = s / c, id = nj * TW + ni, d = Math.abs(v - T.hb[id]); if (d > dev) dev = d; h[id] = v;
      }
      if (!full && this.texLive) {   // upload only this tile
        const x0 = tx * TL, z0 = tz * TL, w = Math.min(TL, G - x0), hh = Math.min(TL, G - z0), b = this.tileBuf;
        if (w === TL && hh === TL) { for (let j = 0; j < TL; j++) b.set(F.subarray((z0 + j) * G + x0, (z0 + j) * G + x0 + TL), j * TL); const v2 = this._v2 || (this._v2 = new THREE.Vector2()); v2.set(x0, z0); rn.copyTextureToTexture(this.tileTex, tex, null, v2); }
      }
    });
    if (!any) return; T.dirtyH = true;
    if (full || !this.texLive) { tex.needsUpdate = true; if (rn) { try { rn.initTexture(tex); this.texLive = true; } catch (e) { this.texLive = false; } } }
    const now = performance.now();
    if (bump && dev > 0.02 && now - this.lastBump > 350 || bump && full) { T.rev++; this.lastBump = now; }   // physics rebuilds its heightfield shortly after
    this.rev = T.rev; this.uniforms.uSandH.value = tex; this.uniforms.uSandOn.value = this.on ? 1 : 0;
  }

  /** Per frame. External terrain edits (brush, undo, load) mark the sim stale; it reloads once they stop. */
  update(dt) {
    if (!this.on) { this.uniforms.uSandOn.value = 0; return; }
    const a = this.a, T = a.terrain, t0 = performance.now(); this.t += dt;
    if(a.level&&a.levelSurface==='reactive-sand'&&this.roadRev!==a.entities?.rev&&!this.stale){this.stale=true;this.extAt=t0;}
    if (T.rev !== this.rev && T.rev !== this.pendingTerrainRev) { this.pendingTerrainRev = T.rev; this.stale = true; this.extAt = t0; this.uniforms.uSandOn.value = 0; }
    if (this.stale) { if (a.stroking || t0 - this.extAt < 200) return; this.rebuild(); }
    for (let i = this.sources.length - 1; i >= 0; i--) {
      const s = this.sources[i], v = Math.min(s.rate * dt, s.left); s.left -= v; this.sim.deposit(s.x, s.z, v, s.r);
      if (a.sand) { const y = this.sim.at(s.x, s.z) + s.h, n = Math.max(1, Math.round(v * 2400)); a.sand.burst(s.x, y, s.z, n, 0.35, 0, 0.12); }
      if (s.left <= 1e-6) this.sources.splice(i, 1);
    }
    let u = 0; while (u < this.iters && this.sim.anyActive()) { this.sim.step(); u++; if (performance.now() - t0 > this.budgetMs) break; }
    this.syncDirty(true); this.uniforms.uSandOn.value = 1;
    this.ms += performance.now() - t0; this.frames++;
  }
  get activeTiles() { return this.sim.stats.tiles; }

  // ---- queries (surface class `sand`) ----
  thick(x, z) { return this.ready && !this.stale ? this.sim.thick(x, z) : 0; }
  isSand(x, z) { return this.thick(x, z) > 0.08; }
  surface(x, z) { return this.isSand(x, z) ? 'sand' : null; }

  // ---- tools ----
  /** Pour `volume` m^3 (default 4) from `height` m above the surface at (x, z) at `rate` m^3/s. */
  pour(x, z, o = {}) {
    if (!this.ready) this.rebuild(); const vol = clamp(+o.volume || 4, 0.01, 400), rate = clamp(+o.rate || 1.2, 0.05, 25);
    this.sources.push({ x, z, rate, left: vol, h: clamp(+o.height || 2.5, 0.3, 12), r: clamp(+o.radius || 0.35, 0.15, 3) }); return { volume: vol, rate, seconds: vol / rate };
  }
  /** Held pour (the tool): adds sand this frame only. */
  pourNow(x, z, dt, rate = 1.4) { if (!this.ready || this.stale) return; const v = rate * dt; this.sim.deposit(x, z, v, 0.4); const a = this.a; if (a.sand) a.sand.burst(x, this.sim.at(x, z) + 2.2, z, Math.max(1, Math.round(v * 2400)), 0.35, 0, 0.14); }
  dig(x, z, dt, rate = 1.4) { if (!this.ready || this.stale) return 0; return this.sim.scoop(x, z, rate * dt, 0.6); }
  clearSources() { this.sources.length = 0; }

  // ---- feet ----
  foot(x, z, yaw, scale = 1, speed = 0) {
    if (!this.ready || this.stale || !this.on) return false; const sim = this.sim; if (sim.thick(x, z) < 0.06) return false;
    const ref = sim.at(x, z), s = Math.min(1.4, scale); sim.press(x, z, 0.17 * s, 0.26 * s, yaw, 0.032 + Math.min(0.02, speed * 0.003), ref, 0.15); return true;
  }

  // ---- wheels ----
  /**
   * One wheel contact for one physics step. `st` is the wheel's own state object (kept by the car). P = contact point, (vx, vz) = patch velocity,
   * load = vertical force (N), kappa = longitudinal slip, width = tyre width (m). Returns {active, y, mu, drag, nx, ny, nz, sink} (shared object):
   * y is the height the wheel should rest on (surface less sinkage), drag the rolling resistance in N along -velocity, mu the traction factor vs. tarmac.
   * Presses the rut into the sand as a side effect.
   */
  wheel(st, px, pz, vx, vz, load, kappa, width, dt) {
    if (!this.ready || this.stale || !this.on) { this.out.active = false; return this.out; }
    const o = this.sim.contact(st, px, pz, vx, vz, load, kappa, width, dt, this.out);
    if (o.active && o.sink > 0.012) this.a.terrain.stamp(px, pz, width * 0.6, Math.min(1, 0.55 + o.sink * 8));   // compacted track: darker, smoother
    return o;
  }
}
