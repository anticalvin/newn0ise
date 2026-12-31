// TerrainService: editable 256 x 256 m heightfield (1 m cells) + paint masks + footprints.
// Single source of truth for rendering, collision, placement and (later) navmesh queries.
import * as THREE from 'three';
import { patchStandard } from './glsl.js';
import { makeNoise, clamp, lerp, smooth, zip, unzip, b64, unb64 } from './util.js';
import { rust } from './rustcore.js';   // Rust kernels (engine/); every use below keeps the JS path as the fallback

export const BIOMES = ['city', 'desert', 'highlands'];
import { SURF, SURF_NAMES } from './surf.js';
import { grassSurface } from './grass-surface.js';
import { realTexture } from './flmaterials.js';
export { SURF, SURF_NAMES };
const SURF_GREEN = new Set([SURF.LANDSCAPED, SURF.PARK, SURF.LAWN]);
export const N = 256, S = 256, PN = 512, FN = 1024, W = N + 1, BLANK_H = 1.2;

const VHEAD = `uniform sampler2D uHeight; uniform float uN; uniform float uS; varying vec3 vWP; varying vec3 vONorm;
float n0H(ivec2 p){ return texelFetch(uHeight, clamp(p, ivec2(0), ivec2(int(uN))), 0).r; }`;
const VNORMAL = `
vec2 n0g = (position.xz / uS + 0.5) * uN; ivec2 n0i = ivec2(floor(n0g + 0.5));
float n0c = n0H(n0i);
float n0l = n0H(n0i + ivec2(-1,0)), n0r = n0H(n0i + ivec2(1,0)), n0d = n0H(n0i + ivec2(0,-1)), n0u = n0H(n0i + ivec2(0,1));
vec3 objectNormal = normalize(vec3(n0l - n0r, 2.0 * uS / uN, n0d - n0u));`;
const VBEGIN = `vec3 transformed = vec3(position.x, n0c, position.z); vWP = transformed; vONorm = objectNormal;`;

const FHEAD = `vec2 n0bump(sampler2D t, vec2 uv, vec2 gx, vec2 gy, vec2 e) { return vec2(textureGrad(t, uv + vec2(e.x, 0.0), gx, gy).b - textureGrad(t, uv - vec2(e.x, 0.0), gx, gy).b, textureGrad(t, uv + vec2(0.0, e.y), gx, gy).b - textureGrad(t, uv - vec2(0.0, e.y), gx, gy).b); }
uniform sampler2D uTurf; uniform sampler2D uSandH; uniform float uSandOn; uniform sampler2D uPaint; uniform sampler2D uSurf; uniform float uSurfOn; uniform sampler2D uDetA; uniform sampler2D uDetC; uniform float uDetOn; uniform sampler2D uPrints; uniform float uS; uniform float uTime; uniform float uWater; uniform float uSwash;
varying vec3 vWP; varying vec3 vONorm;`;
const FCOLOR = `
vec3 n0N = normalize(vONorm);
vec2 n0uv = vWP.xz / uS + 0.5;
vec4 n0p = texture2D(uPaint, n0uv);
float n0pr = texture2D(uPrints, n0uv).r;
float n0slope = 1.0 - n0N.y;
float n0h = vWP.y;
float n0dist = length(vViewPosition);
float n0near = 1.0 - smoothstep(18.0, 70.0, n0dist);
float n0nz = n0fbm(vWP.xz * 0.35);
float n0nz2 = n0fbm(vWP.xz * 2.3 + 11.0);
float n0run = uWater + uSwash * (0.5 + 0.5 * sin(uTime * 0.55 + n0nz * 4.0));
float n0wet = 1.0 - smoothstep(n0run - 0.02, n0run + 0.30 + 0.30 * n0nz, n0h);
float n0sub = 1.0 - smoothstep(uWater - 0.15, uWater + 0.02, n0h);
vec3 n0sandD = mix(vec3(0.50, 0.38, 0.22), vec3(0.66, 0.53, 0.33), n0nz) * (0.90 + 0.20 * n0nz2);
float n0ph = (vWP.x * 0.9 + vWP.z * 0.35) * 3.0 + n0nz * 9.0;
float n0rip = sin(n0ph) * 0.5 + 0.5;
n0sandD *= 0.94 + 0.09 * n0rip * (1.0 - n0wet) * n0near;
vec3 n0sandW = n0sandD * vec3(0.50, 0.46, 0.43);
vec3 n0col = mix(n0sandD, n0sandW, n0wet);
float n0gn = 1.0 - smoothstep(3.0, 14.0, n0dist);
float n0gr = n0hash(floor(vWP.xz * 140.0)), n0gr2 = n0hash(floor(vWP.xz * 55.0) + 3.7);
n0col *= 1.0 + ((n0gr - 0.5) * 0.30 + (n0gr2 - 0.5) * 0.12) * n0gn * (1.0 - n0wet * 0.6);
n0col += vec3(1.0, 0.86, 0.62) * step(0.9935, n0gr) * 0.16 * n0gn * (1.0 - n0wet);
vec3 n0rock = mix(vec3(0.09, 0.085, 0.08), vec3(0.24, 0.21, 0.18), n0fbm(vWP.xz * 0.9 + vWP.y * 0.8)) * (0.75 + 0.5 * n0nz2);
vec3 n0grass = mix(vec3(0.040, 0.075, 0.020), vec3(0.115, 0.150, 0.040), n0nz) * (0.8 + 0.4 * n0nz2);
float n0force = n0p.b;
float n0rockW = clamp(smoothstep(0.30, 0.48, n0slope + n0p.r * 0.7 - n0force * 0.7 + (n0nz - 0.5) * 0.12), 0.0, 1.0);
float n0grassW = clamp(smoothstep(1.5, 2.8, n0h + (n0nz - 0.5) * 1.8) * (1.0 - smoothstep(0.20, 0.34, n0slope)) + n0p.g, 0.0, 1.0) * (1.0 - n0force);
n0grassW *= 1.0 - n0rockW;
n0col = mix(n0col, n0grass, n0grassW);
n0col = mix(n0col, n0rock, n0rockW);
float n0foamL = exp(-pow((n0h - n0run) / 0.07, 2.0)) * (0.35 + 0.65 * n0fbm(vWP.xz * 1.7 + uTime * 0.1));
n0col = mix(n0col, vec3(0.85, 0.88, 0.86), clamp(n0foamL * 0.5, 0.0, 0.6) * (1.0 - n0rockW));
n0col = mix(n0col, n0col * vec3(0.55, 0.74, 0.72), n0sub * 0.6);
n0col *= 1.0 - 0.40 * n0pr * (1.0 - n0wet * 0.5) * (1.0 - n0rockW) * (1.0 - n0grassW);
diffuseColor.rgb = n0col;
float n0rough = mix(mix(0.97, 0.38, n0wet), 0.9, n0rockW);
n0rough = mix(n0rough, 0.95, n0grassW);
// ---- developed ground: one classified surface per cell (nearest sampled, so class edges stay crisp) ----
float n0hk = 0.0; vec2 n0hd = vec2(0.0);
vec2 n0gx = dFdx(vWP.xz), n0gy = dFdy(vWP.xz);   // taken outside the class branches so the detail textures keep their mip level
float n0s = uSurfOn > 0.5 ? floor(texture2D(uSurf, n0uv).r * 255.0 + 0.5) : 0.0;
if (n0s > 0.5 && n0s < 14.5) {
  vec2 q = vWP.xz;
  float fine = n0hash(floor(q * 40.0)) - 0.5, mid = n0fbm(q * 0.8) - 0.5;
  vec3 uc = vec3(0.4); float ur = 0.92;
  vec4 dA = vec4(0.8, 0.8, 0.5, 0.0), dC = dA; if (uDetOn > 0.5 && n0near > 0.0) { if (n0s < 1.5 || (n0s > 5.5 && n0s < 6.5)) dA = textureGrad(uDetA, q / 1.5, n0gx / 1.5, n0gy / 1.5); else if (n0s < 8.5 && n0s != 5.0) dC = textureGrad(uDetC, q / 3.0 * vec2(1.0, 2.0), n0gx / 3.0 * vec2(1.0, 2.0), n0gy / 3.0 * vec2(1.0, 2.0)); }
  float dmac = 0.85 + 0.3 * n0fbm(q * 0.09);
  if (n0s < 1.5) { uc = vec3(0.052, 0.054, 0.058) * (1.0 + mid * 0.35) * mix(1.0 + fine * 0.35, pow(dA.r, 2.2) * 1.64 * dmac, n0near * uDetOn); ur = mix(0.86, clamp(0.86 + (dA.g - 0.8) * 0.5, 0.5, 1.0), n0near * uDetOn); n0hd = n0bump(uDetA, q / 1.5, n0gx / 1.5, n0gy / 1.5, vec2(1.0 / 1024.0)); n0hk = 5.0 * n0near * uDetOn; }
  else if (n0s < 2.5) { uc = vec3(0.56, 0.55, 0.52) * mix(1.0 + fine * 0.12, pow(dC.r, 2.2) * 1.64 * dmac, n0near * uDetOn); n0hd = n0bump(uDetC, q / 3.0 * vec2(1.0, 2.0), n0gx / 3.0 * vec2(1.0, 2.0), n0gy / 3.0 * vec2(1.0, 2.0), vec2(1.0 / 1024.0, 1.0 / 512.0)); n0hk = 2.5 * n0near * uDetOn; }
  else if (n0s < 3.5) { vec2 g = abs(fract(q / 1.5) - 0.5); float joint = smoothstep(0.47, 0.5, max(g.x, g.y)); uc = vec3(0.43, 0.425, 0.405) * (1.0 + mid * 0.18) * mix(1.0 + fine * 0.1, pow(dC.r, 2.2) * 1.64 * dmac, n0near * uDetOn) * (1.0 - 0.28 * joint); n0hd = n0bump(uDetC, q / 3.0 * vec2(1.0, 2.0), n0gx / 3.0 * vec2(1.0, 2.0), n0gy / 3.0 * vec2(1.0, 2.0), vec2(1.0 / 1024.0, 1.0 / 512.0)); n0hk = 2.5 * n0near * uDetOn; }
  else if (n0s < 4.5) { uc = vec3(0.33, 0.325, 0.31) * (1.0 + fine * 0.1 + mid * 0.2); }
  else if (n0s < 5.5) { vec2 g = abs(fract(q / 0.9) - 0.5); float joint = smoothstep(0.46, 0.5, max(g.x, g.y)); uc = vec3(0.40, 0.37, 0.33) * (1.0 + fine * 0.1 + mid * 0.25) * (1.0 - 0.3 * joint); }
  else if (n0s < 6.5) { uc = vec3(0.075, 0.076, 0.08) * (1.0 + fine * 0.3 + mid * 0.4); ur = 0.88;
    float bay = abs(fract(q.x / 2.8) - 0.5), edge = smoothstep(0.482, 0.495, bay); uc = mix(uc, vec3(0.62), edge * 0.7); }
  else if (n0s < 7.5) { uc = vec3(0.30, 0.295, 0.285) * (1.0 + fine * 0.14 + mid * 0.3); }
  else if (n0s < 8.5) { vec2 g = abs(fract(q / 2.4) - 0.5); float joint = smoothstep(0.475, 0.5, max(g.x, g.y)); uc = mix(vec3(0.52, 0.48, 0.42), vec3(0.47, 0.43, 0.37), step(0.5, n0hash(floor(q / 2.4)))) * (1.0 - 0.25 * joint) * (1.0 + fine * 0.08); }
  else if (n0s < 9.5) { uc = vec3(0.47, 0.42, 0.34) * (1.0 + fine * 0.22 + mid * 0.3); ur = 0.97; }
  else if (n0s < 10.5) { uc = mix(vec3(0.05, 0.09, 0.03), vec3(0.14, 0.12, 0.07), smoothstep(0.0, 0.3, mid + 0.1)) * (1.0 + fine * 0.3); ur = 0.97; }
  else if (n0s < 12.5) { uc = mix(vec3(0.040, 0.075, 0.020), vec3(0.115, 0.150, 0.040), n0nz) * (0.85 + 0.35 * n0nz2) * (1.0 + fine * 0.12); ur = 0.97; }
  else if (n0s < 13.5) { uc = vec3(0.24, 0.165, 0.10) * (1.0 + fine * 0.25 + mid * 0.45); ur = 0.98; }
  else { uc = vec3(0.34, 0.30, 0.25) * (1.0 + fine * 0.2 + mid * 0.35); ur = 0.98; }
  diffuseColor.rgb = uc; n0rough = ur;
}
float n0turf = (n0s>9.5 && n0s<12.5 ? 1. : n0s<.5 ? n0grassW*(1.-n0sub) : 0.) * (1.-smoothstep(9.,35.,n0dist));
vec2 n0tn=vec2(0.);
if(n0turf>.004){vec3 t=textureGrad(uTurf,vWP.xz/.64,n0gx/.64,n0gy/.64).rgb;diffuseColor.rgb*=mix(1.,.54+t.r*.72,n0turf*.95);n0tn=(t.gb*2.-1.)*.24*n0turf;}
`;
const FROUGH = `float roughnessFactor = n0rough;`;
const FNORMAL = `{
  vec3 dn = vec3(n0tn.x,0.,n0tn.y);
  if (uSandOn > 0.5) {   // granular sand sim: light the 0.25 m surface (ruts, footprints, heap faces), not the 1 m mesh
    float se = 1.0 / 1024.0; vec2 sg = n0uv;
    float sc = texture2D(uSandH, sg).r, sl = texture2D(uSandH, sg - vec2(se, 0.0)).r, sr = texture2D(uSandH, sg + vec2(se, 0.0)).r, sd = texture2D(uSandH, sg - vec2(0.0, se)).r, su = texture2D(uSandH, sg + vec2(0.0, se)).r;
    vec3 sn = normalize(vec3(sl - sr, 0.5, sd - su)); normal = normalize((viewMatrix * vec4(sn, 0.0)).xyz);
    float lap = sl + sr + sd + su - 4.0 * sc;   // concave rut floors darken, berm crests catch light
    diffuseColor.rgb *= 1.0 - clamp(lap * 4.5, 0.0, 0.42) * (1.0 - n0wet) + clamp(-lap * 1.6, 0.0, 0.12) * (1.0 - n0wet);
  }
  float sandOnly = (1.0 - n0wet) * (1.0 - n0rockW) * (1.0 - n0grassW) * (n0s > 0.5 && n0s < 14.5 ? 0.0 : 1.0);
  dn += vec3(0.9, 0.0, 0.35) * cos(n0ph) * 3.0 * 0.04 * sandOnly * n0near;
  dn += vec3(n0noise(vWP.xz * 14.0) - 0.5, 0.0, n0noise(vWP.xz * 14.0 + 31.0) - 0.5) * 0.22 * n0near * (n0s > 0.5 && n0s < 14.5 ? 0.12 : 1.0);
  dn += vec3(n0noise(vWP.xz * 3.1) - 0.5, 0.0, n0noise(vWP.xz * 3.1 + 7.0) - 0.5) * 0.9 * n0rockW;
  vec2 pe = vec2(1.0 / 1024.0, 0.0);
  float fa = texture2D(uPrints, n0uv - pe.xy).r, fb = texture2D(uPrints, n0uv + pe.xy).r, fc = texture2D(uPrints, n0uv - pe.yx).r, fd = texture2D(uPrints, n0uv + pe.yx).r;
  dn += vec3(fa - fb, 0.0, fc - fd) * 3.0;
  dn += vec3(-n0hd.x, 0.0, -n0hd.y) * n0hk;   // detail relief: tilt against the height gradient (taps in the colour block, mip-filtered, so it fades with distance)
  normal = normalize(normal + (viewMatrix * vec4(dn, 0.0)).xyz);
}`;

export class Terrain {
  constructor(shared) {
    this.shared = shared;
    this.h = new Float32Array(W * W); this.base = new Float32Array(W * W); this.hb = new Float32Array(W * W);   // hb: heights the physics collider was last built from
    this.paint = new Uint8Array(PN * PN * 4); this.p32 = new Uint32Array(this.paint.buffer);
    this.prints = new Uint8Array(FN * FN);
    this.surf = new Uint8Array(PN * PN); this.hasSurf = false;   // urban surface classes (SURF)
    this.sTex = new THREE.DataTexture(this.surf, PN, PN, THREE.RedFormat, THREE.UnsignedByteType); this.sTex.minFilter = this.sTex.magFilter = THREE.NearestFilter;
    this.hTex = new THREE.DataTexture(this.h, W, W, THREE.RedFormat, THREE.FloatType);
    this.hTex.minFilter = this.hTex.magFilter = THREE.NearestFilter;
    this.pTex = new THREE.DataTexture(this.paint, PN, PN, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.pTex.minFilter = this.pTex.magFilter = THREE.LinearFilter;
    this.fTex = new THREE.DataTexture(this.prints, FN, FN, THREE.RedFormat, THREE.UnsignedByteType);
    this.fTex.minFilter = this.fTex.magFilter = THREE.LinearFilter;
    this.uniforms = { uTurf:{value:grassSurface()}, uHeight: { value: this.hTex }, uPaint: { value: this.pTex }, uPrints: { value: this.fTex }, uSurf: { value: this.sTex }, uSurfOn: { value: 0 }, uN: { value: N }, uS: { value: S }, uSandH: { value: new THREE.DataTexture(new Float32Array(1), 1, 1, THREE.RedFormat, THREE.FloatType) }, uSandOn: { value: 0 }, uDetA: { value: null }, uDetC: { value: null }, uDetOn: { value: 0 } };
    if (typeof document !== 'undefined' && document.documentElement.dataset.quality !== 'low') { const ta = realTexture('asphalt'), tc = realTexture('concrete'); this.uniforms.uDetA.value = ta; this.uniforms.uDetC.value = tc; Promise.all([ta.userData.ready, tc.userData.ready]).then(([a, c]) => { if (a && c) this.uniforms.uDetOn.value = 1; }); }
    // grid geometry: vertex positions only, height is displaced in the shader from uHeight
    const pos = new Float32Array(W * W * 3); let k = 0;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { pos[k++] = (i / N - 0.5) * S; pos[k++] = 0; pos[k++] = (j / N - 0.5) * S; }
    const idx = new Uint32Array(N * N * 6); k = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.set([a, c, b, b, c, d], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
    const mat = patchStandard(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }), shared,
      { uniforms: this.uniforms, vHead: VHEAD, vNormal: VNORMAL, vBegin: VBEGIN, fHead: FHEAD, fColor: FCOLOR, fRough: FROUGH, fNormal: FNORMAL }, 'terrain');
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.castShadow = true;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    dm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHeight; uniform float uN; uniform float uS;')
        .replace('#include <begin_vertex>', `ivec2 ti = ivec2(floor((position.xz / uS + 0.5) * uN + 0.5));
         vec3 transformed = vec3(position.x, texelFetch(uHeight, clamp(ti, ivec2(0), ivec2(int(uN))), 0).r, position.z);`); };
    dm.customProgramCacheKey = () => 'n0_terrain_depth';
    this.mesh.customDepthMaterial = dm;
    this.stroke = null; this.dirtyH = false; this.dirtyP = false; this.dirtyF = false; this.dirtyS = true; this.rev = 0;
    this.generate(101, 'coast');
  }

  // ---- generation: island with a west-facing cove, sandy beach, dunes, hills and rocky flanks ----
  // preset 'coast': the COAST_001 island. preset 'blank': a round flat island at BLANK_H with a shore all round, so sculpting down reaches the sea.
  /** Every island gets a proper beach: the shore profile is eased (slopes inside +-3.2 m of the waterline roughly halve, so the wet-to-dry run is 2x wider), a band of
   *  sand is painted from just under the surface to a little above the swash line, with a wobbling edge so it does not read as a ring, and the grass is cleared off it. */
  beachify(level = 0) {
    const h = this.h, nzb = makeNoise(this.seed + 4242);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, d = h[j * W + i] - level, f = 0.5 + 0.5 * smooth(2.4, 4.8, Math.abs(d));
      if (Math.hypot(x, z) < 110) h[j * W + i] = level + d * f;
    }
    this.base.set(h); const P = this.paint, n = new THREE.Vector3();
    for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) {
      const x = (i / PN - 0.5) * S, z = (j / PN - 0.5) * S, y = this.hAt(x, z) - level, o = (j * PN + i) * 4, edge = 1.25 + 0.55 * nzb.fbm(x * 0.05, z * 0.05, 2) + 0.25 * nzb.fbm(x * 0.3, z * 0.3, 2);
      if (y < edge) { const k = y < edge - 0.5 ? 1 : (edge - y) / 0.5; P[o + 2] = Math.max(P[o + 2], 255 * k); P[o + 1] = Math.min(P[o + 1], 255 * (1 - k)); P[o] = Math.min(P[o], 255 * (1 - k)); }
    }
    this.dirtyH = this.dirtyP = this.dirtyF = true; this.rev++;
  }
  generate(seed, preset = 'coast') { this._generate(seed, preset); if (this.preset === 'blank') this.beachify(0); }
  _generate(seed, preset = 'coast') {
    this.clearSurf();
    this.seed = seed; this.preset = BIOMES.includes(preset) ? preset : preset === 'blank' ? 'blank' : 'coast';
    if (rust.generateTerrain(seed, this.preset, this.h, this.paint)) { this.base.set(this.h); this.prints.fill(0); this.dirtyH = this.dirtyP = this.dirtyF = true; this.rev++; return; }   // Rust: same seeds, same world (tools/engine/parity.mjs)
    const nz = makeNoise(seed), nz2 = makeNoise(seed + 99);
    if (BIOMES.includes(this.preset)) { this.biome(this.preset, nz, nz2); return; }
    if (this.preset === 'blank') {
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        /* the blank scene is a round island: a flat top about 70 m across, a sandy shelf, then the sea. It always spawns on land with water all around it. */
        const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, wob = 1 + 0.06 * nz.fbm(x * 0.02 + 4, z * 0.02, 2), e = Math.hypot(x, z) / wob;
        this.h[j * W + i] = BLANK_H - 7.6 * smooth(52, 92, e) + 0.02 * nz.fbm(x * 0.15, z * 0.15, 2);
      }
      this.base.set(this.h); this.paint.fill(0); this.prints.fill(0);
      this.dirtyH = this.dirtyP = this.dirtyF = true; this.rev++; return;
    }
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S;
      const wx = x + 36 * nz.fbm(x * 0.006 + 3.1, z * 0.006, 3), wz = z + 36 * nz.fbm(x * 0.006, z * 0.006 + 8.7, 3);
      let d = Math.hypot(wx - 18, wz * 1.05) / 112;
      d += 0.55 * Math.exp(-((wx + 88) ** 2 + wz ** 2) / (2 * 46 * 46));
      const t = 1 - smooth(0.16, 1.14, d);
      const hb = lerp(-6.5, 0.95, Math.pow(smooth(0.0, 0.56, t), 0.92));
      const hills = smooth(0.50, 0.92, t) * (3 + 24 * Math.pow(Math.max(0, nz.fbm(x * 0.008, z * 0.008, 5) * 1.3 + 0.2), 1.3) + 7 * Math.abs(nz2.fbm(x * 0.02, z * 0.02, 3)));
      const dunes = 0.55 * nz2.fbm(x * 0.045 + 5, z * 0.045, 3) * smooth(0.38, 0.55, t) * (1 - smooth(0.55, 0.80, t)) + 0.12 * nz.fbm(x * 0.2, z * 0.2, 2) * smooth(0.4, 0.6, t);
      this.h[j * W + i] = hb + hills + dunes;
    }
    this.base.set(this.h); this.paint.fill(0); this.prints.fill(0);
    this.dirtyH = this.dirtyP = this.dirtyF = true; this.rev++;
  }

  // ---- biomes (world builder): land out to ~100 m, sea at the rim, a flat clearing round the spawn. Paint: R rock, G grass, B sand. ----
  biome(kind, nz, nz2) {
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, wob = 1 + 0.08 * nz.fbm(x * 0.015 + 4, z * 0.015, 2), r = Math.hypot(x, z), e = r / wob, open = smooth(14, 40, r);
      let h;
      if (kind === 'city') h = 1.6 + 0.6 * smooth(92, 104, e) * nz.fbm(x * 0.05, z * 0.05, 2);
      else if (kind === 'desert') {
        const ridge = 1 - Math.abs(nz.fbm(x * 0.012 + 0.4 * nz2.fbm(x * 0.02, z * 0.02, 2), z * 0.03, 3)), mesa = nz2.fbm(x * 0.009 + 7, z * 0.009, 3);
        h = 2.2 + open * (5.5 * ridge * ridge + 13 * smooth(0.28, 0.34, mesa) + 2 * smooth(0.34, 0.6, mesa)) + 0.15 * nz.fbm(x * 0.3, z * 0.3, 2);
      } else {   // highlands: rolling green hills and a ridge of peaks
        const m = Math.max(0, nz.fbm(x * 0.007, z * 0.007, 5) * 1.25 + 0.25);
        h = 1.8 + open * (30 * Math.pow(m, 1.6) + 4 * Math.abs(nz2.fbm(x * 0.025, z * 0.025, 3))) + 0.5 * nz.fbm(x * 0.06, z * 0.06, 2);
      }
      this.h[j * W + i] = lerp(h, -7, smooth(96, 122, e));
    }
    this.base.set(this.h); this.paint.fill(0); this.prints.fill(0);
    const P = this.paint, n = new THREE.Vector3();
    for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) {
      const x = (i / PN - 0.5) * S, z = (j / PN - 0.5) * S, h = this.hAt(x, z), up = this.nAt(x, z, n).y, o = (j * PN + i) * 4;
      if (h < 1) { P[o + 2] = 255; continue; }
      if (kind === 'desert') { P[o + 2] = 255; if (h > 9 || up < 0.8) { P[o] = 230; P[o + 2] = 40; } }
      else if (kind === 'highlands') { if (up < 0.78 || h > 22) P[o] = 220; else P[o + 1] = 255; }
      else P[o + 1] = 150;
    }
    this.dirtyH = this.dirtyP = this.dirtyF = true; this.rev++;
  }

  // ---- urban surface layer ----
  clearSurf() { this.surf.fill(0); this.hasSurf = false; this.dirtyS = true; }
  surfAt(x, z) { const i = Math.floor((x / S + 0.5) * PN), j = Math.floor((z / S + 0.5) * PN); return i < 0 || j < 0 || i >= PN || j >= PN ? 0 : this.surf[j * PN + i]; }
  /** Classify an axis-aligned rectangle (world metres). `over` = only replace cells whose class is in this set (undefined = replace all). */
  paintSurf(cls, x0, z0, x1, z1, over) {
    const i0 = Math.max(0, Math.floor((Math.min(x0, x1) / S + 0.5) * PN)), i1 = Math.min(PN - 1, Math.ceil((Math.max(x0, x1) / S + 0.5) * PN) - 1);
    const j0 = Math.max(0, Math.floor((Math.min(z0, z1) / S + 0.5) * PN)), j1 = Math.min(PN - 1, Math.ceil((Math.max(z0, z1) / S + 0.5) * PN) - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * PN + i; if (!over || over.has(this.surf[o])) this.surf[o] = cls; }
    this.hasSurf = this.hasSurf || cls !== 0; this.dirtyS = true;
  }
  /** Level the ground inside a rectangle to height `y`, blending into the existing terrain over `blend` metres. Used under developed areas so nothing floats or sinks. */
  levelRect(x0, z0, x1, z1, y, blend = 10) {
    const xa = Math.min(x0, x1), xb = Math.max(x0, x1), za = Math.min(z0, z1), zb = Math.max(z0, z1);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, d = Math.max(xa - x, x - xb, za - z, z - zb, 0), t = 1 - smooth(0, blend, d);
      if (t > 0) { const o = j * W + i; this.h[o] = lerp(this.h[o], y, t); }
    }
    this.dirtyH = true; this.rev++;
  }
  /** Paint copy the grass scatter reads: developed ground grows no grass except parks, lawns and landscaping, which grow plenty. */
  paintForScatter() {
    if (!this.hasSurf) return this.paint;
    const P = this.paint.slice(), sf = this.surf, city = this.preset === 'city';   // in a city only parks grow blades: no tufts between blocks, on verges or at the edges
    for (let k = 0; k < sf.length; k++) { const c = sf[k], o = k * 4; if (city && (!c || c === SURF.BEACH)) { P[o + 1] = 0; continue; } if (!c || c === SURF.BEACH) continue; if (city && SURF_GREEN.has(c) && c !== SURF.PARK) { P[o] = 0; P[o + 1] = 0; P[o + 2] = 0; continue; } if (SURF_GREEN.has(c)) { P[o] = 0; P[o + 1] = 255; P[o + 2] = 0; } else { P[o] = 0; P[o + 1] = 0; P[o + 2] = 255; } }
    return P;
  }

  // ---- CPU queries (used by physics, placement, camera, brush) ----
  hAt(x, z) {
    let gx = (x / S + 0.5) * N, gz = (z / S + 0.5) * N;
    gx = clamp(gx, 0, N - 1e-3); gz = clamp(gz, 0, N - 1e-3);
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, h = this.h, a = j * W + i;
    return lerp(lerp(h[a], h[a + 1], fx), lerp(h[a + W], h[a + W + 1], fx), fz);
  }
  nAt(x, z, out = new THREE.Vector3()) {
    const e = 1.0, hl = this.hAt(x - e, z), hr = this.hAt(x + e, z), hd = this.hAt(x, z - e), hu = this.hAt(x, z + e);
    return out.set(hl - hr, 2 * e, hd - hu).normalize();
  }
  ray(o, d, max = 700) {
    let t = 0, prev = 0, pv = o.y - this.hAt(o.x, o.z);
    const step = 1.5;
    while (t < max) {
      t += step; const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (Math.abs(x) > S / 2 + 4 || Math.abs(z) > S / 2 + 4) { if (y < 0 && d.y < 0) break; continue; }
      const v = y - this.hAt(x, z);
      if (v < 0 && pv >= 0) { let a = prev, b = t;
        for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (o.y + d.y * m - this.hAt(o.x + d.x * m, o.z + d.z * m) > 0) a = m; else b = m; }
        const tt = (a + b) / 2; return new THREE.Vector3(o.x + d.x * tt, o.y + d.y * tt, o.z + d.z * tt); }
      prev = t; pv = v;
    }
    return null;
  }

  // ---- brushes: raise/lower/smooth/flatten (height) and sand/rock/grass (paint) ----
  beginStroke() { this.stroke = { hMap: new Map(), pMap: new Map(), flat: null }; }
  brush(tool, x, z, R, strength, dt, invert) {
    if (!this.stroke) this.beginStroke();
    const st = this.stroke;
    if (tool === 'raise' || tool === 'lower' || tool === 'smooth' || tool === 'flatten') {
      const ci = (x / S + 0.5) * N, cj = (z / S + 0.5) * N, r = R / (S / N);
      if (tool === 'flatten' && st.flat == null) st.flat = this.hAt(x, z);
      for (let j = Math.max(1, Math.floor(cj - r)); j <= Math.min(N - 1, Math.ceil(cj + r)); j++)
        for (let i = Math.max(1, Math.floor(ci - r)); i <= Math.min(N - 1, Math.ceil(ci + r)); i++) {
          const dd = Math.hypot(i - ci, j - cj) / r; if (dd >= 1) continue;
          const f = (1 - dd * dd) ** 2, id = j * W + i;
          if (!st.hMap.has(id)) st.hMap.set(id, this.h[id]);
          if (tool === 'raise' || tool === 'lower') this.h[id] = clamp(this.h[id] + strength * 5 * dt * f * ((tool === 'raise') !== invert ? 1 : -1), -24, 60);
          else if (tool === 'smooth') { const a = (this.h[id - 1] + this.h[id + 1] + this.h[id - W] + this.h[id + W]) / 4; this.h[id] += (a - this.h[id]) * clamp(strength * 10 * dt * f, 0, 1); }
          else this.h[id] += (st.flat - this.h[id]) * clamp(strength * 8 * dt * f, 0, 1);
        }
      this.dirtyH = true; this.rev++;
    } else if (tool === 'sand' || tool === 'rock' || tool === 'grass') {
      const ci = (x / S + 0.5) * PN, cj = (z / S + 0.5) * PN, r = R / (S / PN), amt = strength * dt * 3.5;
      for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(PN - 1, Math.ceil(cj + r)); j++)
        for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(PN - 1, Math.ceil(ci + r)); i++) {
          const dd = Math.hypot(i - ci, j - cj) / r; if (dd >= 1) continue;
          const f = (1 - dd * dd) ** 2 * amt * 255, id = j * PN + i, o = id * 4, P = this.paint;
          if (!st.pMap.has(id)) st.pMap.set(id, this.p32[id]);
          const s = invert ? -1 : 1;
          if (tool === 'rock') { P[o] = clamp(P[o] + s * f, 0, 255); if (!invert) P[o + 2] = clamp(P[o + 2] - f, 0, 255); }
          else if (tool === 'grass') { P[o + 1] = clamp(P[o + 1] + s * f, 0, 255); if (!invert) { P[o] = clamp(P[o] - f, 0, 255); P[o + 2] = clamp(P[o + 2] - f, 0, 255); } }
          else { P[o + 2] = clamp(P[o + 2] + s * f, 0, 255); if (!invert) { P[o] = clamp(P[o] - f, 0, 255); P[o + 1] = clamp(P[o + 1] - f, 0, 255); } }
        }
      this.dirtyP = true;
    }
  }
  endStroke() {
    const st = this.stroke; this.stroke = null; if (!st) return null;
    const patch = {};
    if (st.hMap.size) { const idx = Int32Array.from(st.hMap.keys()); patch.h = { idx, before: Float32Array.from(st.hMap.values()), after: Float32Array.from(idx, i => h[i]) }; }
    if (st.pMap.size) { const idx = Int32Array.from(st.pMap.keys()); patch.p = { idx, before: Uint32Array.from(st.pMap.values()), after: Uint32Array.from(idx, i => this.p32[i]) }; }
    return (patch.h || patch.p) ? patch : null;
  }
  applyPatch(patch, which) {
    if (patch.h) { const v = patch.h[which]; patch.h.idx.forEach((id, k) => { this.h[id] = v[k]; }); this.dirtyH = true; this.rev++; }
    if (patch.p) { const v = patch.p[which]; patch.p.idx.forEach((id, k) => { this.p32[id] = v[k]; }); this.dirtyP = true; }
  }
  // ---- thermal erosion: material slides off slopes steeper than `talus` metres per cell. Rust kernel; the JS loop is the same maths (fallback). ----
  erode(iterations, talus) {
    if (!rust.erodeCpu(this.h, iterations, talus)) {
      const a = this.h, b = new Float32Array(a.length);
      for (let it = 0; it < iterations; it++) {
        b.set(a);
        for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const id = j * W + i, c = a[id]; let d = 0;
          for (const nb of [a[id - 1], a[id + 1], a[id - W], a[id + W]]) { const df = Math.fround(c - nb); if (df > talus) d -= (df - talus) * 0.15; else if (-df > talus) d += (-df - talus) * 0.15; }
          b[id] = c + d; }
        a.set(b);
      }
    }
    this.dirtyH = true; this.rev++;
  }
  // footprint stamp (visual only; not saved)
  stamp(x, z, r = 0.3, a = 1) {
    const ci = (x / S + 0.5) * FN, cj = (z / S + 0.5) * FN, rr = r / (S / FN);
    for (let j = Math.floor(cj - rr); j <= Math.ceil(cj + rr); j++) for (let i = Math.floor(ci - rr); i <= Math.ceil(ci + rr); i++) {
      if (i < 0 || j < 0 || i >= FN || j >= FN) continue;
      const dd = Math.hypot(i - ci, (j - cj) * 1.0) / rr; if (dd >= 1) continue;
      const id = j * FN + i; this.prints[id] = Math.max(this.prints[id], (1 - dd * dd) * 255 * a);
    }
    this.dirtyF = true;
  }
  flush() {
    if (this.dirtyH) { this.hTex.needsUpdate = true; this.dirtyH = false; }
    if (this.dirtyP) { this.pTex.needsUpdate = true; this.dirtyP = false; }
    if (this.dirtyF) { this.fTex.needsUpdate = true; this.dirtyF = false; }
    if (this.dirtyS) { this.sTex.needsUpdate = true; this.uniforms.uSurfOn.value = this.hasSurf ? 1 : 0; this.dirtyS = false; }
  }
  // ---- persistence: only the delta from the seeded base, compressed ----
  async pack(snapshot=null) {
    const h=snapshot?.h||this.h,paint=snapshot?.p||this.paint,surf=snapshot?.s||this.surf,hasSurf=snapshot?.s?snapshot.s.some(v=>v):this.hasSurf,base=snapshot?.base||this.base;
    let merged = rust.deltaEncode(h,base);
    if (!merged) {   // JS fallback, byte-identical format
      const idx = []; for (let i = 0; i < h.length; i++) if (Math.abs(h[i]-base[i]) > 1e-3) idx.push(i);
      const iu = Uint32Array.from(idx), vu = Float32Array.from(idx, i => h[i]);
      merged = new Uint8Array(4 + iu.byteLength + vu.byteLength); new DataView(merged.buffer).setUint32(0, idx.length, true);
      merged.set(new Uint8Array(iu.buffer), 4); merged.set(new Uint8Array(vu.buffer), 4 + iu.byteLength);
    }
    return { seed: snapshot?.seed??this.seed, preset:snapshot?.preset??this.preset, h: await zip(merged), paint: await zip(paint), surf: hasSurf ? await zip(surf) : undefined };
  }
  async unpack(o) {
    this.generate(o.seed, o.preset || 'coast');
    const m = await unzip(o.h);
    if (rust.deltaApply(m, this.h) < 0) {   // JS fallback (also reached for a malformed delta, where Rust writes nothing)
      const n = new DataView(m.buffer, m.byteOffset).getUint32(0, true);
      const iu = new Uint32Array(m.slice(4, 4 + n * 4).buffer), vu = new Float32Array(m.slice(4 + n * 4, 4 + n * 8).buffer);
      iu.forEach((id, k) => { this.h[id] = vu[k]; });
    }
    this.paint.set(await unzip(o.paint)); if (o.surf) { this.surf.set(await unzip(o.surf)); this.hasSurf = true; this.dirtyS = true; }   // older saves have no surface layer: natural ground
    this.dirtyH = this.dirtyP = true; this.rev++;
  }
}
