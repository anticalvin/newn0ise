// GeoOcean: reuses Core's Water (Gerstner waves, shoaling, foam, swash, CPU heightAt) for GeoWorld.
// Water reads ground height from a texture; here that texture is a camera-centred window sampled from GeoWorld.heightAt (the authoritative terrain),
// so coast, shoaling and foam follow the real DEM. Wind/sea/tide come from the shared Environment. Beyond the window, the cheap far plane in the manager takes over.
import * as THREE from 'three';
import { Water } from '../../../src/core/water.js';
import { GROUND } from './ground.js';

const N = 384, S = 4000, W = N + 1, REBUILD = 720, ROWS = 48;   // 10.4 m texels over a 4 km window; rebuilt after 720 m of travel, 48 rows per frame

/* low ground with a street or a building on it: the waves stop short of it. A pier or a bridge stands over water that is deeper than this, and keeps its sea */
const dry = (g, x, z) => { if (!g.surfaceOn || !g.surface) return false; const c = g.surface.classAt(x, z); return c === 4 || c === 6 || c === 7 || c === 8 || c === 9; };
export class GeoOcean {
  constructor(geo) {
    this.geo = geo; this.cx = 0; this.cz = 0; this.job = null; this.ready = false; this.gen = -1; this.genT = 0;
    this.h = new Float32Array(W * W).fill(-50);
    this.tex = new THREE.DataTexture(this.h, W, W, THREE.RedFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true;
    this.src = { uniforms: { uHeight: { value: this.tex }, uN: { value: N }, uS: { value: S }, uTC: { value: new THREE.Vector2() } }, hAt: (x, z) => this.seen(x, z) };
    const a = geo.a; this.water = new Water(a.shared, this.src, a.env); this.water.renderer = a.renderer; this.mesh = this.water.mesh; geo.group.add(this.mesh); this.mesh.visible = true;
    this.water.u.uDrift = GROUND.uDrift; this.water.mat.depthWrite = true;   /* the air, the clouds and the mirrors ask how far off a thing is: without this the open sea was as far as the sky, and hazed like it */ this.stats = { rebuilds: 0 };   // the clouds that shade the land shade the sea
  }
  /* render-space ground height (same space the shader uses); window is stored in world metres so floating-origin rebases never invalidate it */
  hAt(x, z) { return this.geo.heightAt(x + this.geo.origin.x, z + this.geo.origin.z); }
  /* the sea bed as the shader reads it, coarse texels and all, so what floats agrees with what is drawn */
  seen(x, z) {
    const u = ((x + this.geo.origin.x - this.cx) / S + .5) * N, v = ((z + this.geo.origin.z - this.cz) / S + .5) * N; if (!this.ready || !(u >= 0 && v >= 0 && u < N && v < N)) return this.hAt(x, z);
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = this.h, k = j * W + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + W] * (1 - a) + h[k + W + 1] * a) * b;
  }
  /* CPU wave height at world metres, for buoyancy/physics: the same query the shader mirrors */
  heightAt(x, z, t = this.geo.a.shared.uTime.value) { return this.water.heightAt(x - this.geo.origin.x, z - this.geo.origin.z, t); }
  start(wx, wz) { this.job = { gen: this.geo.heightGen, cx: Math.round(wx / (S/N)) * (S/N), cz: Math.round(wz / (S/N)) * (S/N), row: 0, h: new Float32Array(W * W) }; }
  step() {
    const j = this.job, g = this.geo, cell = S / N, x0 = j.cx - S / 2, z0 = j.cz - S / 2, end = Math.min(W, j.row + ROWS);
    for (let r = j.row; r < end; r++) for (let c = 0; c < W; c++) { const x = x0 + c * cell, z = z0 + r * cell, h = g.heightAt(x, z); j.h[r * W + c] = h > -.4 && h < 2.4 && dry(g, x, z) ? 2.4 : h === -12 ? -25 : h; }   // -12 is only what stands in where nobody has mapped the sea bed: next to charted deep water it would show as a pale square
    j.row = end;
    if (end >= W) { this.h.set(j.h); this.tex.needsUpdate = true; this.cx = j.cx; this.cz = j.cz; this.gen = j.gen; this.job = null; this.ready = true; this.stats.rebuilds++; }
  }
  update(dt, cam) {
    const g = this.geo, o = g.origin, wx = cam.position.x + o.x, wz = cam.position.z + o.z;
    // rebuild after 720 m of travel, or when streamed terrain changed what heightAt returns (tiles load after the first window); stale rebuilds are rate-limited to one per second
    const now = performance.now(), stale = this.gen !== g.heightGen && now >= this.genT;
    const far = Math.hypot(wx - this.cx, wz - this.cz) > REBUILD;   // far wins over stale: ground that keeps streaming must never pin the window to where the player used to be
    if (!this.job && (!this.ready || stale || far)) { if (stale) this.genT = now + 1000; const keep = this.ready && !far; this.start(keep ? this.cx : wx, keep ? this.cz : wz); }
    if (this.job) this.step();
    this.src.uniforms.uTC.value.set(this.cx - o.x, this.cz - o.z);
    this.water.u.uTC.value.copy(this.src.uniforms.uTC.value); this.water.u.uOff.value.set(o.x, o.z);
    const env = g.a.env, f = g.focus(); this.water.rain = g.a.weather?.rain || 0; (this.water.focus ||= { x: 0, z: 0 }).x = f.x - o.x; this.water.focus.z = f.z - o.z; this.water.update(dt, cam, env.p, env);
  }
  dispose() { this.water.wake.dispose(); this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
