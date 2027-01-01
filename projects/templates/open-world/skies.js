// What the sky over the streamed world is doing: hands the cloud pass (src/core/cloudpass.js) its light, its wind and its height, and works out the tablecloth on Table Mountain from the shape of the mountain.
// drape() is pure and tested in node: damp air comes in over False Bay, is pushed up the back of the mountain, turns to cloud when it is high enough, and dries out again as it falls down the front.
import * as THREE from 'three';
import {opticalCloudLight} from '../../../src/core/atmosphere-state.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const DEW = 700;   // metres: above this the south-easter's damp air is cloud
/* ground(x, z) → metres. Columns run with the wind, from the south (large z) to the north. Returns Float32 rgba: height the air lies at, wetness, thickness, 1 */
export function drape(ground, [x0, z0, x1, z1], nx, nz) {
  const out = new Float32Array(nx * nz * 4), dz = (z1 - z0) / (nz - 1), dx = (x1 - x0) / (nx - 1);
  for (let i = 0; i < nx; i++) { let air = 0, wet = 0; for (let j = nz - 1; j >= 0; j--) {
    const h = ground(x0 + i * dx, z0 + j * dz), up = h > air; air = up ? h : Math.max(h, air - dz * (.8 + .7 * (1 - wet)));   // climbs with the ground, falls behind it, faster as it dries
    const want = sm(DEW, DEW + 210, air); wet += (want - wet) * Math.min(1, dz / (want > wet ? 260 : 620)); const k = (j * nx + i) * 4; out[k] = air; out[k + 1] = wet; out[k + 2] = 45 + 125 * wet; out[k + 3] = 1; } }
  return out;
}
const BOX = [-6200, 5200, 1800, 13200], NX = 112, NZ = 112;   // Lion's Head to Devil's Peak and back to Constantia Nek, in Cape Town region metres
export class Skies {
  constructor(world) { this.w = world; this.S = { sun: new THREE.Vector3(), cover: 0, base: 1300, top: 3300, drift: [0, 0], origin: [0, 0], lit: [1, 1, 1], shade: [.3, .4, .5], storm: 0, flash: 0, hole: null, cloth: null, clock: 0 }; this.wind = null; }
  /* the height map of the cloth, once per visit to the Cape */
  cape() {
    const w = this.w; if (w.regionKey !== 'capetown' || !w.horizon) return null; if (this.made) return this.made;
    const d = drape((x, z) => w.horizon.height(x, z) ?? w.heightAt(x, z) ?? 0, BOX, NX, NZ), half = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) half[i] = THREE.DataUtils.toHalfFloat(d[i]);
    const tex = new THREE.DataTexture(half, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return this.made = { tex, box: BOX, y0: 420, y1: 1290, amount: 0 };
  }
  // Weather lives in absolute region coordinates. Movement can rebase the world
  // after breathe() has advanced the sky, so also synchronize at that boundary.
  align() { const w = this.w, S = this.S; S.origin[0] = w.origin.x; S.origin[1] = w.origin.z; S.hole = w.god ? [w.god.x - w.origin.x, w.god.z - w.origin.z, 1500 + (w.a.cam.dist || 0) * 1.6] : null; }
  update(dt) {
    const w = this.w, E = w.a.env, u = E.sky.material.uniforms.uVol;
    // A governor rung is a sampling budget, not a different weather field.
    // The roof/depth of real interiors masks the volume; a camera near a shop
    // threshold must not change the clouds outside the window. Keep deliberate
    // overview and non-composed quality modes on their existing dome fallback.
    if(!w.a.post.on||w.god?.high||!w.a.graphicsFine?.()){w.a.post.clouds=null;if(u)u.value=0;return;}
    const S = this.S, p = E.p, up = E.shared.uSun.value.y, day = E.day, gold = Math.exp(-((up / .22) ** 2)) * sm(-.12, .04, up), night = 1 - sm(-.14, .02, up), town = E.shared.uTown?.value || 0, gloom = E.gloom || 0, over = sm(.6, 1, p.cloud);
    S.sun.copy(up < -.05 ? E.lightDir : E.shared.uSun.value).normalize(); S.cover = p.cloud; S.storm = Math.max(over * .55, gloom); S.flash = w.climate?.flash || 0; S.clock += dt * (.5 + p.wind);
    const high = w.regionKey === 'capetown' || w.regionKey === 'durban' ? 1500 : Math.max(1500, Math.round(((w.air?.floor || 0) + 1500) / 400) * 400); if (!this.set || Math.abs(high - S.base) > 1500) { S.base = high; this.set = true; } else S.base += clamp(high - S.base, -30 * dt, 30 * dt); S.top = S.base + 1500 + 900 * over;
    S.drift[0] = w.daylight?.x || 0; S.drift[1] = w.daylight?.z || 0; this.align();
    const L = [1.62 * day + 1.25 * gold + .10 * night, 1.5 * day + .22 * gold + .125 * night, 1.36 * day - .42 * gold + .18 * night], H = [.40 * day + .16 * gold, .50 * day + .06 * gold, .66 * day + .10 * gold], N = [.012 + .075 * town, .016 + .046 * town, .028 + .030 * town], dim = (1 - .72 * over) * (1 - .5 * gloom);
    for (let i = 0; i < 3; i++) { S.lit[i] = Math.max(.02, L[i]) * dim; S.shade[i] = Math.max(.008, mix(H[i], (H[0] + H[1] + H[2]) / 3, over * .7) * (1 - .46 * over) * (1 - .4 * gloom) + N[i] * night); }
    if(E.shared.uSkyPhoto?.value>.5){const q=opticalCloudLight({sunY:up,moonY:E.shared.uMoon.value.y,phase:E.shared.uMoonPhase.value,cover:p.cloud,town,gloom});S.lit=q.lit;S.shade=q.shade;}
    const C = S.cloth = this.cape(); if (C) { const want = w.god ? 0 : sm(.36, .8, p.wind) * (1 - .8 * over); this.pour = this.pour === undefined ? want : this.pour + (want - this.pour) * Math.min(1, dt * .12); C.amount = this.pour; }
    w.a.post.clouds = S; if(u)u.value=1;
  }
  leave() { const a = this.w.a; if (a.post) a.post.clouds = null; const u = a.env.sky.material.uniforms.uVol; if (u) u.value = 0; this.made?.tex.dispose(); this.made = null; this.set = false; }
}
