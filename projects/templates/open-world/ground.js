// The ground's real textures, and the light the mountains take away. Two things every outdoor material shares:
//  - surfaces: five generated, tiling layers (tools/world/surfaces.py) in two texture arrays. Rock is projected from the sides, everything else from above, each at two scales so nothing visibly repeats.
//  - field: one height map of the whole city region with how enclosed each place is (kloofs are dark) and, redrawn as the sun moves, the height the mountains' shadow reaches there. One lookup says whether the sun gets in.
import { grassSurface } from '../../../src/core/grass-surface.js';
import * as THREE from 'three';
import {NIGHT_OCCUPANCY} from './night-cycle.js';
export const LAYER = { rock: 0, scree: 1, fynbos: 2, veld: 3, tar: 4 };
const N = 1024, L = 5, MEAN = [[128, 116, 100], [112, 102, 88], [86, 90, 56], [146, 124, 84], [72, 72, 72]];
const array = (data, n, srgb, deep = L) => { const t = new THREE.DataArrayTexture(data, n, n, deep); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = n > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = n > 1; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const flat = () => new THREE.DataTexture(new Float32Array([-9999, 0]), 1, 1, THREE.RGFormat, THREE.FloatType);
const empty = flat(); empty.needsUpdate = true; const dark = new THREE.DataTexture(new Float32Array([-9999]), 1, 1, THREE.RedFormat, THREE.FloatType); dark.needsUpdate = true;
export const GROUND = {
 uTurf:{value:grassSurface()},
  uSurfC: { value: array(new Uint8Array(MEAN.flatMap(c => [...c, 255])), 1, true) }, uSurfR: { value: array(new Uint8Array(MEAN.flatMap(() => [128, 128, 128, 255])), 1, false) },
  uCity: { value: array(new Uint8Array([0, 1, 2, 3].flatMap(() => [128, 128, 128, 255])), 1, false, 4) },   // plaster, brick, concrete, sheet metal (tools/world/city.py): slope in r and g, light and dark in b
  uField: { value: empty }, uShade: { value: dark }, uFieldBox: { value: new THREE.Vector4(0, 0, 0, 0) },   // region metres: west, north, 1 / width, 1 / height; zero width = no field
  uNight: { value: 0 }, uNightEpoch:NIGHT_OCCUPANCY, uFlood: { value: 0 },   // uFlood: the lights at the foot of Table Mountain (Cape Town only)
  uLampNear: { value: empty }, uLampBox: { value: new THREE.Vector4(0, 0, 0, 0) },   // the street lamps' light round the player, for everything that is not the ground (LampWindow)
  uDrift: { value: new THREE.Vector4(0, 0, 0, 0) },   // cloud shadows: how far they have drifted (metres), how much of the ground they cover, how deep they are (daylight.js)
  uOrg: { value: new THREE.Vector2() }, uRock: { value: new THREE.Vector4(1, 1, 1, 1) }, uHigh: { value: new THREE.Vector2(110, 230) },   // rock tint and how much of the scrub is fynbos; height where mountain ground begins and is complete
};
let loading = null;
/* 20 MB each, and the graphics card has its own copy after the first frame. If the card ever loses it, they are fetched again. */
const letGo = t => { t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; return t; };
globalThis.document?.addEventListener?.('webglcontextlost', () => { if (!loading) return; loading = null; for (const [k, c] of [['uSurfC', true], ['uSurfR', false]]) { const t = GROUND[k].value; GROUND[k].value = array(new Uint8Array(MEAN.flatMap(m => c ? [...m, 255] : [128, 128, 128, 255])), 1, c); t.dispose(); } const t = GROUND.uCity.value; GROUND.uCity.value = array(new Uint8Array([0, 1, 2, 3].flatMap(() => [128, 128, 128, 255])), 1, false, 4); t.dispose(); loadSurfaces(); }, true);
/** Fetch and unpack the texture arrays once. The world is playable before they arrive: until then each layer is its own average colour. */
export function loadSurfaces(url = 'assets/world/surfaces-') {
  return loading ||= (async () => {
    const read = async (name, L = 5, at = url + name) => { const r = await fetch(at + '.webp'); if (!r.ok) throw Error(name + ' ' + r.status); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(N, N), x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(N * N * 4 * L);
      for (let i = 0; i < L; i++) { x.drawImage(b, 0, i * N, N, N, 0, 0, N, N); out.set(x.getImageData(0, 0, N, N).data, i * N * N * 4); await new Promise(r => setTimeout(r, 0)); } b.close(); return out; };
    const [c, r, k] = await Promise.all([read('color'), read('relief'), read('city', 4, url.replace(/surfaces-$/, 'city')).catch(e => { console.warn('city surfaces', e); return null; })]); if (k) { GROUND.uCity.value.dispose(); GROUND.uCity.value = letGo(array(k, N, false, 4)); GROUND.uCity.value.anisotropy = 4; } GROUND.uSurfC.value.dispose(); GROUND.uSurfR.value.dispose(); GROUND.uSurfC.value = letGo(array(c, N, true)); GROUND.uSurfR.value = letGo(array(r, N, false)); return true;
  })().catch(e => { loading = null; console.warn('ground textures', e); return false; });
}

/* ---- the field: heights, enclosure and mountain shadow ---- */
export class SunField {
  /** `at(x, z)` gives region heights; the box is in metres. */
  constructor(x0, z0, x1, z1, at, step = 1000 / 24) {
    this.x0 = x0; this.z0 = z0; this.step = step; const w = this.w = Math.round((x1 - x0) / step) + 1, h = this.h = Math.round((z1 - z0) / step) + 1, H = this.H = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = at(x0 + i * step, z0 + j * step); this.hi = H.reduce((a, b) => Math.max(a, b), -1e9);
    const D = new Float32Array(w * h * 2), at2 = (i, j) => H[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))], ring = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const y = H[j * w + i]; let shut = 0; if (y > 20) for (const [a, b] of ring) { let m = 0; for (const r of [1.4, 4, 9, 18]) m = Math.max(m, (at2(i + Math.round(a * r), j + Math.round(b * r)) - y) / (r * step)); shut += m / Math.sqrt(1 + m * m); } D[(j * w + i) * 2] = y; D[(j * w + i) * 2 + 1] = Math.min(1, shut / 8 * 1.5); }
    this.field = new THREE.DataTexture(D, w, h, THREE.RGFormat, THREE.FloatType); this.data = new Float32Array(w * h).fill(-9999); this.shade = new THREE.DataTexture(this.data, w, h, THREE.RedFormat, THREE.FloatType);
    for (const t of [this.field, this.shade]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; } this.sun = new THREE.Vector3(0, 9, 0); this.job = null;
  }
  use() { GROUND.uField.value = this.field; GROUND.uShade.value = this.shade; GROUND.uFieldBox.value.set(this.x0 - this.step / 2, this.z0 - this.step / 2, 1 / (this.w * this.step), 1 / (this.h * this.step)); }
  /* march away from the sun one row (or column) at a time: a place is reached by the shadow of the row before it, lowered by the slope of the light */
  *cast(s) {
    const { w, h, H, step } = this, out = H.map(v => v - 60), flat = Math.hypot(s.x, s.z), alongX = Math.abs(s.x) > Math.abs(s.z), n = alongX ? w : h, m = alongX ? h : w, d = alongX ? s.x : s.z, side = (alongX ? s.z : s.x) / Math.abs(d), drop = step * Math.hypot(1, side) * s.y / flat, dir = d > 0 ? -1 : 1, first = dir > 0 ? 0 : n - 1;
    const k = alongX ? (a, b) => b * w + a : (a, b) => a * w + b;
    for (let c = 1; c < n; c++) { const a = first + dir * c, p = a - dir;
      for (let b = 0; b < m; b++) { const q = b + side, q0 = Math.floor(q), f = q - q0; if (q0 < 0 || q0 + 1 >= m) continue; const u = k(p, q0), v = k(p, q0 + 1), y = Math.max(H[u], out[u]) * (1 - f) + Math.max(H[v], out[v]) * f - drop; const o = k(a, b); out[o] = Math.max(y, H[o] - 60); }
      if (c % 48 === 0) yield; }
    return out;
  }
  /** call every frame with the sun's direction; it redraws over several frames, only when the sun has moved enough to see */
  update(sun, now = false) {
    if (!this.job) { if (sun.y < .012 || this.sun.angleTo(sun) < .006) return; this.sun.copy(sun); this.job = this.cast(sun.clone()); }
    for (let r; ;) { r = this.job.next(); if (r.done) { this.data.set(r.value); this.shade.needsUpdate = true; this.job = null; return; } if (!now) return; }
  }
  /** shadow height over a place, for tests and gameplay */
  at(x, z) { const i = Math.round((x - this.x0) / this.step), j = Math.round((z - this.z0) / this.step); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -9999 : this.data[j * this.w + i]; }
  dispose() { this.field.dispose(); this.shade.dispose(); if (GROUND.uField.value === this.field) { GROUND.uField.value = empty; GROUND.uShade.value = dark; GROUND.uFieldBox.value.set(0, 0, 0, 0); } }
}

/* Every tile bakes its own lamp light (lighting.js). People, cars, stalls and trees do not know which tile they are on, so one window of those maps follows the player and lights them all. */
export class LampWindow {
  constructor(n = 320) { this.n = n; this.data = new Uint8Array(n * n * 4); this.row = new Uint32Array(this.data.buffer); this.tex = new THREE.DataTexture(this.data, n, n); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true; this.stamp = ''; }
  update(w, x, z) {
    const n = this.n, snap = 64, x0 = Math.round(x / snap) * snap - n, z0 = Math.round(z / snap) * snap - n; let stamp = x0 + ',' + z0; const near = [];   // 2 m to a texel, so the window is 2n metres wide
    for (const t of w.tiles.values()) if (t.lampTex && t.ox < x0 + 2 * n && t.oz < z0 + 2 * n && t.ox + 1000 > x0 && t.oz + 1000 > z0) { near.push(t); stamp += '|' + t.key + ':' + t.lampTex.id + ':' + t.lampTex.version; }
    if (stamp === this.stamp) return false; this.stamp = stamp; this.row.fill(0);
    for (const t of near) { const src = new Uint32Array(t.lampTex.image.data.buffer), i0 = Math.max(0, (t.ox - x0) / 2), i1 = Math.min(n, (t.ox + 1000 - x0) / 2), j0 = Math.max(0, (t.oz - z0) / 2), j1 = Math.min(n, (t.oz + 1000 - z0) / 2); for (let j = j0; j < j1; j++) { const a = (j - (t.oz - z0) / 2) * 500 + i0 - (t.ox - x0) / 2; this.row.set(src.subarray(a, a + i1 - i0), j * n + i0); } }
    this.tex.needsUpdate = true; GROUND.uLampNear.value = this.tex; GROUND.uLampBox.value.set(x0, z0, 1 / (2 * n), 1 / (2 * n)); return true;
  }
  /** warm + white light on a spot, 0..2, for tests */
  at(x, z) { const b = GROUND.uLampBox.value, i = Math.floor((x - b.x) / 2), j = Math.floor((z - b.y) / 2); return i < 0 || j < 0 || i >= this.n || j >= this.n ? 0 : (this.data[(j * this.n + i) * 4] + this.data[(j * this.n + i) * 4 + 1]) / 255; }
  dispose() { this.tex.dispose(); if (GROUND.uLampNear.value === this.tex) { GROUND.uLampNear.value = empty; GROUND.uLampBox.value.set(0, 0, 0, 0); } }
}

/* ---- shader pieces ---- */
/** haze that lies low: a mountain or a tower stands out of it, its foot does not. Needs `vP` (region position). */
export const AIR = `
#ifdef USE_FOG
  float thin = fogDensity * mix(1., .46, smoothstep(30., 420., vP.y)), airF = 1. - exp(-thin * thin * vFogDepth * vFogDepth);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, airF);
#endif
`;
export const FIELD_GLSL = `
uniform sampler2D uField, uShade; uniform vec4 uFieldBox, uDrift;
float ch1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch1(i), ch1(i + vec2(1., 0.)), f.x), mix(ch1(i + vec2(0., 1.)), ch1(i + 1.), f.x), f.y); }
/* the shadow of a drifting cloud (daylight.js shadeAt is the same sum) */
float cloudSun(vec2 p){ if (uDrift.z <= 0.) return 1.; vec2 u = (p + uDrift.xy) / 430.; float n = cn2(u) * .68 + cn2(u * 2.7 + 5.) * .32; return 1. - uDrift.w * smoothstep(1. - uDrift.z - .02, 1. - uDrift.z + .16, n * .86 + .07); }
vec2 fieldUV(vec2 p){ return (p - uFieldBox.xy) * uFieldBox.zw; }
bool inField(vec2 u){ return uFieldBox.z > 0. && u.x > .001 && u.y > .001 && u.x < .999 && u.y < .999; }
float mountainSun(vec3 p){ float k = cloudSun(p.xz); vec2 u = fieldUV(p.xz); if (!inField(u)) return k; return k * smoothstep(-5., 11., p.y - texture2D(uShade, u).r); }
float enclosed(vec2 p){ vec2 u = fieldUV(p); return inField(u) ? texture2D(uField, u).g : 0.; }
`;
const DIR_TAIL = /RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);(?![\s\S]*RE_Direct\( directLight)/;
/** multiply the sun (never lamps) by the mountains' shadow. `where` is a GLSL expression for the region position. */
export function gateSun(fragment, where) {
  /* the loop is unrolled once for every sun light, so nothing may be declared inside it */
  /* the moon shows shapes; it does not polish them. Its highlight is taken off again, while lamps and headlights keep theirs */
  if (!/uniform float uNight;/.test(fragment)) fragment = fragment.replace('#include <common>', '#include <common>\nuniform float uNight;');
  return fragment.replace('#include <lights_fragment_begin>', 'float mtnSun = mountainSun(' + where + '); vec3 shineWas = vec3(0.);\n' + (THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= mtnSun; shineWas = reflectedLight.directSpecular;').replace(DIR_TAIL, m => m + '\n reflectedLight.directSpecular = mix( reflectedLight.directSpecular, shineWas, .92 * uNight );')));
}
/** Where a lit fragment stands, in region metres, for any standard material: rebuilt from the view, so the vertex shader need not know. */
const HERE = 'cameraPosition - vViewPosition * mat3(viewMatrix) + vec3(uOrg.x, 0., uOrg.y)';
export function shadeFragment(fragment) {
  return gateSun(fragment.replace('#include <common>', '#include <common>\nuniform float uNight; uniform sampler2D uLampNear; uniform vec4 uLampBox;\n' + (/uniform vec2 uOrg/.test(fragment) ? '' : 'uniform vec2 uOrg;\n') + FIELD_GLSL)
    // Shape indirect daylight without altering headlights or direct sunlight.
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      float skyFacing = dot(normal, viewMatrix[1].xyz) * .5 + .5;
      vec3 bounceTint = mix(vec3(.84, .75, .68), vec3(.98, 1.045, 1.13), skyFacing);
      reflectedLight.indirectDiffuse *= mix(bounceTint, vec3(1.), uNight);
      float edgeSky = 1. - clamp(dot(normal, geometryViewDir), 0., 1.);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.055, .076, .11)
        * edgeSky * edgeSky * skyFacing * (1. - uNight);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uNight > .01 && uLampBox.z > 0.) { vec3 lp = ${HERE}; vec2 lu = (lp.xz - uLampBox.xy) * uLampBox.zw, le = abs(lu - .5); if (max(le.x, le.y) < .499) { vec3 ll = texture2D(uLampNear, lu).rgb; float over = dot(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz) * .5 + .5;
        totalEmissiveRadiance += (diffuseColor.rgb + .006) * (vec3(1., .63, .3) * ll.r + vec3(.86, .93, 1.) * ll.g + vec3(1., .76, .48) * ll.b * .8) * (.16 + .58 * over) * .8 * uNight * (1. - smoothstep(.38, .499, max(le.x, le.y))); } }`), HERE);
}
/** People, trees, stalls and everything else that stands on the ground: the mountains take the sun from it too. Returns the material. */
const shaded = new WeakSet();   // not a flag on the material: a clone would copy the flag but not the shader
export function inShadow(m) {
  if (!m?.isMeshStandardMaterial || shaded.has(m)) return m; shaded.add(m); const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = function (sh, r) { before?.call(m, sh, r); Object.assign(sh.uniforms, GROUND); sh.fragmentShader = shadeFragment(sh.fragmentShader); };
  m.customProgramCacheKey = () => (key ? key() : '') + '|mountain' + (before ? before.toString().length : 0); m.needsUpdate = true; return m;
}
/* the box of the room you are standing in, in the world as it is drawn: middle x and z, half width, half depth. Rooms are bigger than the house looks from outside, so what stands in the yard is left out inside the box */
export const HOLE = { uHole: { value: new THREE.Vector4() }, uHoleYaw: { value: 0 }, uHoleY: { value: new THREE.Vector2() } };
const pierced = new WeakSet();
export function pierce(m) {
  if (!m?.isMeshStandardMaterial || pierced.has(m)) return m; pierced.add(m); inShadow(m); const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (sh, r) { before.call(m, sh, r); Object.assign(sh.uniforms, HOLE); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHole; uniform float uHoleYaw; uniform vec2 uHoleY;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uHole.z > 0.) { vec3 hp = cameraPosition - vViewPosition * mat3(viewMatrix); vec2 hd = hp.xz - uHole.xy; float hc = cos(uHoleYaw), hs = sin(uHoleYaw); if (hp.y > uHoleY.x && hp.y < uHoleY.y && abs(hd.x * hc - hd.y * hs) < uHole.z && abs(hd.x * hs + hd.y * hc) < uHole.w) discard; }`); };
  m.customProgramCacheKey = () => key() + '|room'; m.needsUpdate = true; return m;
}
export const inShadowAll = root => { root.traverse(o => { for (const m of [].concat(o.material || [])) inShadow(m); }); return root; };
/* what a wall, a roof or a slab is made of. p metres on the surface, s how many metres one picture covers. Returns which way it leans along p (xy) and how light the spot is (z, 1 = as painted): a near copy for the grain, a wide turned one so no wall repeats */
export const CITY_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uCity; vec3 bumpW = vec3(0.);
vec3 cityAt(float l, vec2 p, float s){
  vec2 dx = dFdx(p), dy = dFdy(p); mat2 turn = mat2(.8, .6, -.6, .8); float w = s * 4.7; vec3 a = textureGrad(uCity, vec3(p / s, l), dx / s, dy / s).rgb, b = textureGrad(uCity, vec3(turn * p / w + .37, l), turn * dx / w, turn * dy / w).rgb;
  vec2 up = vec2(1., -1.), bn = (b.rg * 2. - 1.) * up * turn; return vec3((a.rg * 2. - 1.) * up + bn * .45, a.b * 2. * mix(1., b.b * 2., .75)); }
`;
export const ROAD_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uSurfC, uSurfR;
`;
export const SURFACE_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uSurfC, uSurfR; uniform sampler2D uTurf; uniform vec4 uRock; uniform vec2 uHigh; uniform float uFlood;
vec3 gX, gY; float hG = .5, awayG = 0.;   // gX, gY: how far the ground moves per pixel, taken once outside every branch
float sh1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sh1(i), sh1(i + vec2(1., 0.)), f.x), mix(sh1(i + vec2(0., 1.)), sh1(i + 1.), f.x), f.y); }
float lum(vec3 c){ return dot(c, vec3(.3, .55, .15)); }
/* one layer from above: a near scale carries the detail, a wide one the variety */
vec3 over(float l, vec2 p, float s, float mean, float k, inout vec3 b){
  vec2 a = p / s, w = mat2(.8, .6, -.6, .8) * p / (s * 6.7) + .37; vec3 c = textureGrad(uSurfC, vec3(a, l), gX.xz / s, gY.xz / s).rgb, d = textureGrad(uSurfC, vec3(w, l), gX.xz / (s * 6.7), gY.xz / (s * 6.7)).rgb; vec4 r = textureGrad(uSurfR, vec3(a, l), gX.xz / s, gY.xz / s); vec2 r2 = textureGrad(uSurfR, vec3(w, l), gX.xz / (s * 6.7), gY.xz / (s * 6.7)).rg;
  hG = r.b; vec2 n = (r.rg * 2. - 1.) + .7 * (r2 * 2. - 1.); b += k * vec3(n.x, 0., -n.y); return c * mix(1., clamp(lum(d) / mean, .5, 1.4), .5);
}
vec3 wallAt(vec2 q, float s, vec3 T, float w, inout vec3 b){ vec2 u = vec2(q.x, -q.y) / s, ux = vec2(dot(gX, T), -gX.y) / s, uy = vec2(dot(gY, T), -gY.y) / s; vec2 n = textureGrad(uSurfR, vec3(u, 0.), ux, uy).rg * 2. - 1.; b += w * (T * n.x + vec3(0., n.y, 0.)); return textureGrad(uSurfC, vec3(u, 0.), ux, uy).rgb; }
/* bedded rock from the sides, blended where the face turns; beds dip gently and the big scale gives the buttresses */
vec3 wall(vec3 P, vec3 N, out vec3 b){
  b = vec3(0.); vec2 w = pow(abs(N.xz) + 1e-4, vec2(5.)); w /= w.x + w.y; float y = P.y + sn(P.xz * .0031) * 46. + sn(P.xz * .017) * 7.; vec3 c = vec3(0.);
  if (w.x > .03) { vec3 T = vec3(0., 0., 1.); vec3 d = wallAt(vec2(P.z, y), 26., T, w.x, b); vec3 e = wallAt(vec2(P.z + 90., y), 171., T, w.x * 1.1, b); float g = sn(vec2(P.z * .021, y * .0035)) * .6 + sn(vec2(P.z * .075, y * .009)) * .4; c += w.x * e * mix(1., clamp(lum(d) / .2, .3, 2.), .75) * (1. - .5 * smoothstep(.5, .78, g)); }
  if (w.y > .03) { vec3 T = vec3(1., 0., 0.); vec3 d = wallAt(vec2(P.x + 13., y), 26., T, w.y, b); vec3 e = wallAt(vec2(P.x, y), 171., T, w.y * 1.1, b); float g = sn(vec2(P.x * .021 + 7., y * .0035)) * .6 + sn(vec2(P.x * .075, y * .009)) * .4; c += w.y * e * mix(1., clamp(lum(d) / .2, .3, 2.), .75) * (1. - .5 * smoothstep(.5, .78, g)); }
  return c * 1.12 * uRock.rgb;
}
/* bushes and trees seen from too far off to plant: round, lit on one side by their own bump, dark at the foot. s the spacing in metres, more 0..1 how many. Smaller than a pixel they become the shade they would add up to */
void clumps(vec2 p, float s, float more, vec3 leaf, float k, inout vec3 c, inout vec3 b){
  vec2 q = p / s, i = floor(q); float a = sh1(i), e = sh1(i + 17.), here = step(1. - more, sh1(i + 5.)), r = .24 + .2 * a; vec2 d = fract(q) - vec2(mix(r, 1. - r, a), mix(r, 1. - r, e)); float l = length(d) * (1. + .22 * (sn(p * 3.1 / s * 2.) - .5)), px = max(length(gX.xz), length(gY.xz)) / s, w = clamp(px, .02, .5), in1 = here * (1. - smoothstep(r - w, r + w, l)), foot = here * (1. - smoothstep(r, r * 1.7 + w, l)), lost = smoothstep(.35, .9, px);
  vec3 g = leaf * (.7 + .6 * e) * (.72 + .56 * sn(p * 1.9)); c *= 1. - .42 * k * foot * (1. - in1) * (1. - lost); c = mix(c, g, k * mix(in1, more * .3, lost) * .94); b += vec3(d.x, 0., d.y) / r * 1.15 * in1 * k * (1. - lost); }
/* dress a piece of land. P region metres, N world normal, base the mapped ground colour; k 0..1 fades the whole thing out (towns, sand) */
vec3 dress(vec3 P, vec3 N, vec3 base, float k){
  float shut = enclosed(P.xz), n1 = sn(P.xz * .031), n2 = sn(P.xz * .0083 + 3.), n3 = sn(P.xz * .11 + 9.), high = max(smoothstep(uHigh.x, uHigh.y, P.y + (n1 - .5) * 60.), step(9e4, uHigh.x) * smoothstep(.012, .075, 1. - N.y + (n1 - .5) * .03 + (n2 - .5) * .03)), ny = N.y + (n1 - .5) * .1 + (n3 - .5) * .07;
  float cliff = 1. - smoothstep(.60, .74, ny), steep = 1. - smoothstep(.74, .93, ny); vec3 b = vec3(0.), c = base;
  if (cliff < .995) {
    vec3 v = over(3., P.xz, 6., .2, .42, b); c = base * mix(1., clamp(lum(v) / .2, .45, 1.7), .55);
    float turf = (1.-smoothstep(9.,35.,awayG))*smoothstep(.68,.94,N.y)*smoothstep(-.018,.025,base.g - base.r*.94);
    if(turf>.004){
      vec2 p=P.xz/.64;vec3 t=textureGrad(uTurf,p,gX.xz/.64,gY.xz/.64).rgb;
      // Preserve regional ground pigment and broad patches, but give the
      // near land the directional microstructure of actual overlapping blades.
      c *= mix(1.,.54+t.r*.72,turf*.95);b += vec3(t.g*2.-1.,0.,t.b*2.-1.)*.28*turf;
    }
    if (high > .004) {
      vec3 bf = vec3(0.), f = over(2., P.xz, 17., .08, 1., bf); float hf = hG; f = mix(f * 1.05, base * clamp(lum(f) / .08, .2, 2.2), 1. - uRock.w); f *= vec3(1.12, .98, .98) * clamp(lum(base) / .17, .42, 1.12);
      float runs = smoothstep(.42, .66, n2 * .55 + n1 * .3 + n3 * .15 + steep * .16 - shut * .12), top = smoothstep(780., 960., P.y) * smoothstep(.86, .96, N.y); float s = clamp(max(steep * runs, top * smoothstep(.45, .7, n1 * .6 + n3 * .4)), 0., 1.);
      if (s > .01) { vec3 bs = vec3(0.), r = over(1., P.xz, 13., .15, 1., bs) * uRock.rgb; s = smoothstep(.0, .5, s * 1.5 - hf * .55); f = mix(f, r, s); bf = mix(bf, bs, s); }
      c = mix(c, f, high); b = mix(b, bf, high);
    }
  }
  { float grows = k * (1. - cliff) * (1. - smoothstep(620., 900., P.y)) * smoothstep(.007, .035, 1. - N.y) * smoothstep(-.03, .03, base.g * 1.02 - base.r) * smoothstep(60., 150., awayG); if (grows > .01) { float damp = smoothstep(.3, .72, n2 * .6 + n1 * .25 + shut * .5); vec3 leaf = mix(vec3(.060, .078, .026), vec3(.024, .050, .017), damp) * mix(1., 1.25, 1. - uRock.w); clumps(P.xz, 4.6, .35 + .4 * damp, leaf * 1.25, grows, c, b); clumps(P.xz * mat2(.8, .6, -.6, .8) + 31., 10.5, .12 + .75 * damp * damp, leaf, grows, c, b); } }
  if (cliff > .005) { vec3 bw, r = wall(P, N, bw); float moss = smoothstep(.55, .75, n3 * .5 + n1 * .5 + shut * .25) * smoothstep(.42, .66, ny) * high; r = mix(r, vec3(.075, .085, .035) * (.6 + n3), moss * .75); float t = smoothstep(.15, .7, cliff + (lum(r) - .18) * .8); c = mix(c, r, t); b = mix(b, bw, t); }
  c *= 1. - .62 * smoothstep(.12, .85, shut); bumpW += b * k; return mix(base, c, k);
}
/* the floodlights under Table Mountain's front: blue-white pools climbing the cliffs, strongest low down */
vec3 mountainLights(vec3 P, vec3 N, float night){
  float on = uFlood * night; if (on < .01 || P.y < 300. || P.z < 6900. || P.z > 9400. || P.x < -5000. || P.x > -1100.) return vec3(0.);
  float face = smoothstep(.10, .55, -N.z) * smoothstep(-5000., -4300., P.x) * (1. - smoothstep(-1700., -1100., P.x)) * smoothstep(6900., 7400., P.z) * (1. - smoothstep(9000., 9400., P.z));
  return vec3(.13, .36, 1.) * on * face * smoothstep(320., 500., P.y) * mix(1., .22, smoothstep(500., 1080., P.y)) * (.45 + .8 * sn(vec2(P.x * .0055, 3.)));
}
`;
export const BUMP = 'normal = normalize(normal + (viewMatrix * vec4(bumpW, 0.)).xyz * .85);\n';
/** loose stone and boulders: the same rock as the cliffs, laid in world space, so a boulder and the face it fell from match */
export function rockMaterial(far = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); m.customProgramCacheKey = () => 'geo-rock-2' + (far ? '-far' : '');
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, GROUND, HOLE, far && { uCut: far });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vRP, vRN; ${far ? 'uniform vec3 uCut;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      ${far ? '{ vec2 rootAt = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xz; if (distance(rootAt, uCut.xy) < uCut.z) transformed *= 0.; }' : ''}   // the full boulder stands there (flora.js near)
      mat4 rm = modelMatrix;
      #ifdef USE_INSTANCING
        rm = modelMatrix * instanceMatrix;
      #endif
      vRP = (rm * vec4(position, 1.)).xyz; vRN = normalize(mat3(rm) * normal);`);
    sh.fragmentShader = gateSun(sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uOrg; uniform vec4 uHole; uniform float uHoleYaw; uniform vec2 uHoleY; varying vec3 vRP, vRN;\n' + FIELD_GLSL + CITY_GLSL + SURFACE_GLSL).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uHole.z > 0.) { vec2 hd = vRP.xz - uHole.xy; float hc = cos(uHoleYaw), hs = sin(uHoleYaw); if (vRP.y > uHoleY.x && vRP.y < uHoleY.y && abs(hd.x * hc - hd.y * hs) < uHole.z && abs(hd.x * hs + hd.y * hc) < uHole.w) discard; }   // no boulder in the room you are in`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 P = vec3(vRP.x + uOrg.x, vRP.y, vRP.z + uOrg.y), N = normalize(vRN), n = pow(abs(N), vec3(4.)); n /= n.x + n.y + n.z; gX = dFdx(vRP); gY = dFdy(vRP); float s = 7.; vec3 c = vec3(0.), T = vec3(0., 0., 1.);
        c += n.x * wallAt(vec2(P.z, P.y), s, T, n.x, bumpW); T = vec3(1., 0., 0.); c += n.z * wallAt(vec2(P.x, P.y), s, T, n.z, bumpW);
        vec3 bt = vec3(0.), t = over(4., P.xz, 4., .07, 1., bt); c += n.y * vec3(.25, .215, .165) * clamp(lum(t) / .07, .4, 1.6); bumpW += bt * n.y * .7;
        float li = smoothstep(.55, .78, sn(P.xz * 1.7 + P.y) * .6 + sn(P.zx * 5.1) * .4) * smoothstep(-.2, .6, N.y); c = mix(c, vec3(.17, .19, .11), li * .6);
        diffuseColor.rgb *= c * uRock.rgb * 1.5 * (1. - .5 * enclosed(P.xz)); }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP), 'vec3(vRP.x + uOrg.x, vRP.y, vRP.z + uOrg.y)'); };
  return m;
}
