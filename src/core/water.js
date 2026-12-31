// WaterService: Gerstner ocean on a camera-centred polar grid, depth-aware shoaling, shoreline foam,
// swash that matches the wet-sand line on the terrain, and a shared heightAt(x,z,t) CPU query.
import * as THREE from 'three';
import { NOISE_GLSL, SKY_GLSL, FOG_WATER } from './glsl.js';
import { S, N } from './terrain.js';
import { WAKE_GLSL, Wake } from './wake.js';

const LEN = [58, 31, 17, 9.5, 5.2, 2.7], AMP = [0.52, 0.32, 0.17, 0.095, 0.05, 0.028], OFF = [0, 0.35, -0.5, 0.9, -1.1, 1.6];
const WAVES = /* glsl */`
uniform float uTime, uSea, uWindAng;
void n0waves(vec2 p, float damp, out vec3 disp, out vec3 nrm){
  disp = vec3(0.0); vec3 n = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float L   = i==0?58.0 : i==1?31.0 : i==2?17.0 : i==3?9.5 : i==4?5.2 : 2.7;
    float amp = i==0?0.52 : i==1?0.32 : i==2?0.17 : i==3?0.095 : i==4?0.05 : 0.028;
    float off = i==0?0.0 : i==1?0.35 : i==2?-0.5 : i==3?0.9 : i==4?-1.1 : 1.6;
    float a = uWindAng + off * 0.55; vec2 d = vec2(cos(a), sin(a));
    float k = 6.2831853 / L, w = sqrt(9.81 * k);
    float ph = k * dot(d, p) - w * uTime + fi * 1.7;
    float A = amp * uSea * damp, steep = 0.15 * uSea * damp;
    float c = cos(ph), s = sin(ph);
    disp += vec3(d.x * steep / k * c, A * s, d.y * steep / k * c);
    n += vec3(-d.x * k * A * c, -steep * s, -d.y * k * A * c);
  }
  nrm = normalize(n);
}
/* rollers: the swell stands up over the shallows and comes in along the shape of the shore. x how high, y how close to its top, z the churned water it leaves behind. rollAt() below is the same sum. */
vec3 n0roll(vec2 p, float depth){
  float w = smoothstep(0.12, 0.7, depth) * smoothstep(3.4, 1.7, depth), ph = depth * 4.6 + uTime * 0.72 + sin(p.x * 0.021 + p.y * 0.013) * 1.3 + sin(p.y * 0.034 - p.x * 0.009) * 0.9;
  float c = pow(0.5 + 0.5 * sin(ph), 5.0), set = 0.55 + 0.45 * sin(p.x * 0.011 - p.y * 0.017 + uTime * 0.09); return vec3((0.18 + 0.55 * uSea) * c * w * set, c * w * set, w * set * pow(0.5 + 0.5 * sin(ph - 1.15), 2.0)); }`;
/* small waves, each scale only while it is bigger than a pixel. What is too small to see comes back in `rough`: it widens the sun's path instead of flickering */
const RIPPLE = /* glsl */`
uniform vec4 uDrift; uniform vec2 uOff;
vec2 n0dn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.0-15.0)+10.0), d = 30.0*f*f*(f*(f-2.0)+1.0); float a = n0hash(i), b = n0hash(i+vec2(1,0)), c = n0hash(i+vec2(0,1)), e = n0hash(i+vec2(1,1)); return d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx); }
vec2 n0ripple(vec2 p, float px, float force, out float rough){
  vec2 g = vec2(0.0), w = vec2(cos(uWindAng), sin(uWindAng)); mat2 turn = mat2(0.8, 0.6, -0.6, 0.8); float L = 24.0, a = 0.085; rough = 0.0; mat2 m = mat2(1.0);
  for (int i = 0; i < 7; i++) { float keep = 1.0 - smoothstep(0.22, 0.75, px / L), k = a * force; vec2 q = m * p / L; q += w * uTime * (0.55 / sqrt(L)) * (mod(float(i), 2.0) < 0.5 ? 1.0 : -0.7);
    if (keep > 0.0) g += transpose(m) * n0dn(q) * k * keep; rough += k * k * (1.0 - keep) * 0.55; m = turn * m; L *= 0.47; a *= 0.93; }
  return g; }
float n0cs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n0cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(n0cs(i), n0cs(i+vec2(1,0)), f.x), mix(n0cs(i+vec2(0,1)), n0cs(i+1.0), f.x), f.y); }
/* the same drifting cloud shadows that cross the land (ground.js cloudSun) */
float n0shade(vec2 p){ if (uDrift.z <= 0.0) return 1.0; vec2 u = (p + uOff + uDrift.xy) / 430.0; float n = n0cn(u) * 0.68 + n0cn(u * 2.7 + 5.0) * 0.32; return 1.0 - uDrift.w * smoothstep(1.0 - uDrift.z - 0.02, 1.0 - uDrift.z + 0.16, n * 0.86 + 0.07); }`;
const TERR = /* glsl */`
uniform sampler2D uHeight; uniform float uN; uniform float uS; uniform vec2 uTC;
float n0hf(ivec2 p){ return texelFetch(uHeight, clamp(p, ivec2(0), ivec2(int(uN))), 0).r; }
float terrH(vec2 xz){ vec2 g = ((xz - uTC) / uS + 0.5) * uN; g = clamp(g, vec2(0.0), vec2(uN) - 1e-3);
  ivec2 i = ivec2(floor(g)); vec2 f = fract(g);
  return mix(mix(n0hf(i), n0hf(i+ivec2(1,0)), f.x), mix(n0hf(i+ivec2(0,1)), n0hf(i+ivec2(1,1)), f.x), f.y); }`;

const VERT = /* glsl */`
uniform float uLevel, uSwash, uCape; uniform vec2 uCenter;
varying vec3 vW; varying vec2 vP; varying float vH;
#include <fog_pars_vertex>
${NOISE_GLSL}${TERR}${WAVES}
void main(){
  vec2 p = position.xz + uCenter;
  float nz = mix(n0fbm(p * 0.35), 0.47, smoothstep(0.1, 3.2, uLevel - terrH(p)));   // the edge runs up the sand unevenly; open water rises as one, which heightAt can follow
  float lvl = uLevel + uSwash * (0.5 + 0.5 * sin(uTime * 0.55 + nz * 4.0));
  float depth0 = lvl - terrH(p);
  float damp = smoothstep(0.1, 3.2, depth0);
  vec3 disp, nrm; n0waves(p, damp, disp, nrm); if (uCape > 0.0) disp.y += n0roll(p, depth0).x;
  vec3 wp = vec3(p.x + disp.x, lvl + disp.y, p.y + disp.z);
  vW = wp; vP = p; vH = disp.y;
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
uniform vec3 uLightDir, uLightCol, uDeep, uClear; uniform float uDay, uCape; uniform int uHulls; uniform vec4 uHullA[6], uHullB[6], uHullC[6];
varying vec3 vW; varying vec2 vP; varying float vH;
#include <fog_pars_fragment>
${NOISE_GLSL}${SKY_GLSL}${TERR}${WAVES}${RIPPLE}${WAKE_GLSL}
void main(){
  float depth = vW.y - terrH(vW.xz);
  if (depth < 0.0) discard;
  for (int i = 0; i < 6; i++) { if (i >= uHulls) break;   // the sea is not drawn inside a boat: A where and which way, B half beam, bow, stern, fullness, C its height, widest line, half height, both ends pointed
    vec2 r = vW.xz - uHullA[i].xy; float f = dot(r, uHullA[i].zw), s = abs(r.x * uHullA[i].w - r.y * uHullA[i].z); vec4 B = uHullB[i], C = uHullC[i]; if (f > B.y || f < -B.z || s > B.x) continue;
    float t = f > 0.0 ? f / B.y : C.w > 0.5 ? -f / B.z : 0.0, k = clamp((C.y - (vW.y - C.x)) / C.z, 0.0, 1.0); if (s < B.x * (1.0 - pow(t, B.w)) * sqrt(1.0 - k * k) - 0.03) discard; }
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  float damp = smoothstep(0.1, 3.2, depth);
  vec3 dd, N; n0waves(vP, damp, dd, N);
  vec2 q = vP * 0.9 + vec2(uTime * 0.05, uTime * 0.03), e = vec2(0.03, 0.0);
  vec2 g = vec2(n0noise(q + e.xy) - n0noise(q - e.xy), n0noise(q + e.yx) - n0noise(q - e.yx)) / (2.0 * e.x);
  vec2 q2 = vP * 3.1 - vec2(uTime * 0.09, -uTime * 0.05);
  vec2 g2 = vec2(n0noise(q2 + e.xy) - n0noise(q2 - e.xy), n0noise(q2 + e.yx) - n0noise(q2 - e.yx)) / (2.0 * e.x);
  float fadeD = exp(-dist * 0.0045);
  N = normalize(N + vec3(g.x + 0.5 * g2.x, 0.0, g.y + 0.5 * g2.y) * (0.012 + 0.05 * uSea) * fadeD);
  float rough = 0.0, shade = 1.0, gust = 1.0; vec3 roll = vec3(0.0);
  if (uCape > 0.0) {
    float px = max(length(dFdx(vP)), length(dFdy(vP))) * 0.6; gust = smoothstep(0.25, 0.75, n0fbm(vP * 0.0052 + uTime * 0.006)); shade = n0shade(vP); roll = n0roll(vP, depth);
    n0waves(vP, damp, dd, N); N = normalize(mix(vec3(0.0, 1.0, 0.0), N, exp(-px * 0.12)));
    vec2 rg = n0ripple(vP, px, (0.55 + 0.9 * gust) * (0.5 + 0.75 * uSea) * (0.35 + 0.65 * damp), rough); N = normalize(N - vec3(rg.x, 0.0, rg.y));
    vec2 up = vec2(terrH(vW.xz + vec2(6.0, 0.0)) - terrH(vW.xz - vec2(6.0, 0.0)), terrH(vW.xz + vec2(0.0, 6.0)) - terrH(vW.xz - vec2(0.0, 6.0))) / 12.0; N = normalize(N + vec3(up.x, 0.0, up.y) / max(0.02, length(up)) * roll.x * 0.9 * cos(depth * 4.6 + uTime * 0.72)); }
  vec4 wk = n0wake(vW.xz); N = normalize(N - vec3(wk.x, 0.0, wk.y) * 2.6);
  bool under = cameraPosition.y < vW.y;
  if (under) N = -N;
  float ndv = max(dot(N, V), 0.0);
  if (uCape > 0.0) ndv = max(ndv, 0.10 + 1.1 * sqrt(rough));   // from far off you see the faces of the waves, not a flat sheet edge-on
  float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.005;
  vec3 refl;
  if (uCape > 0.0) {   // far waves are smaller than a pixel: together they mirror a higher, broader patch of sky than one flat surface would
    R.y += 0.04 + 1.5 * sqrt(rough); vec3 rd = normalize(R); refl = n0Cape(rd, n0Sky(rd, 0.0, 0.0)); float ov = smoothstep(0.62, 1.0, uCloud);
    if(uSkyPhoto>.5)refl=mix(refl,vec3(.25,.30,.36)*(.065+.78*uDay),ov*.72);else refl = mix(mix(refl, refl * 0.8 + 0.16 * uDay, smoothstep(0.2, 0.6, uCloud)), vec3(0.30, 0.34, 0.38) * (0.08 + 0.92 * uDay), ov); F *= mix(0.7, 1.0, fadeD);
  } else refl = n0Sky(normalize(R), 0.0, 1.0);
  float kk = 1.0 - exp(-depth * 0.26);
  vec3 body = mix(vec3(0.05, 0.30, 0.29), vec3(0.006, 0.055, 0.105), kk);
  if (uCape > 0.0) {   // sunlight goes down, off pale sand or dark weed, and back up; the water keeps the red and gives back turquoise
    float weed = smoothstep(0.52, 0.66, n0fbm(vP * 0.021 + 7.0)) * smoothstep(0.7, 2.2, depth);
    vec2 cq = vP * 0.55 + N.xz * 2.0; float ca = 1.0 - abs(2.0 * n0noise(cq + uTime * 0.21) - 1.0), cb = 1.0 - abs(2.0 * n0noise(cq * 1.7 - uTime * 0.17) - 1.0);
    float caustic = pow(ca * cb, 3.0) * exp(-depth * 0.45) * fadeD * smoothstep(0.2, 0.8, depth);
    vec3 bed = mix(vec3(0.66, 0.60, 0.46), vec3(0.055, 0.075, 0.04), weed * 0.85) * (0.82 + 1.5 * caustic);
    body = bed * exp(-depth * 1.3 * uClear) * exp(-depth * 0.075) + uDeep * (0.82 + 0.36 * gust) * (1.0 - exp(-depth * 0.24)) + vec3(0.0, 0.135, 0.135) * exp(-depth * 0.115) * (1.0 - exp(-depth * 0.7));
    body = mix(body, vec3(0.02, 0.30, 0.27), roll.y * 0.55) * mix(0.55, 1.0, shade);   // light comes through a wave that stands up
  }
  vec3 tint = mix(vec3(1.0), uLightCol / max(max(uLightCol.r, uLightCol.g), max(uLightCol.b, 0.001)), 0.55);
  body *= (0.10 + 0.90 * uDay) * tint;
  float crestN = clamp(vH / (0.9 * uSea + 0.05), 0.0, 1.0);
  body += vec3(0.02, 0.28, 0.22) * pow(crestN, 2.0) * uDay * 0.35 * (1.0 - kk * 0.6);
  vec3 H = normalize(V + uLightDir);
  float ndh = max(dot(N, H), 0.0);
  vec3 spec = uLightCol * (pow(ndh, 700.0) * 9.0 + pow(ndh, 80.0) * 0.35) * smoothstep(-0.02, 0.06, uLightDir.y) * fadeD;
  if (uCape > 0.0) {   // the sun's path: every wave too small to see still throws its own spark, so the light runs all the way to the horizon
    float a2 = 0.0011 + rough * 1.5, c2 = max(ndh * ndh, 1e-3), D = exp(-(1.0 - c2) / (c2 * a2)) / (3.14159 * a2 * c2 * c2), fs = 0.02 + 0.98 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
    float spark = 1.0 + 1.6 * smoothstep(0.55, 0.95, n0noise(vP * 2.7 + uTime * 0.9) * n0noise(vP * 1.3 - uTime * 0.6) * 1.7) * exp(-dist * 0.004); spec = uLightCol * min(7.0, D * fs / (4.0 * max(ndv, 0.12)) * spark) * smoothstep(-0.02, 0.06, uLightDir.y) * shade; }
  vec3 col = body * (1.0 - F) + refl * F + spec;
  // foam: shoreline + breaking crests
  float fn  = n0fbm(vP * 0.9 + vec2(uTime * 0.07, 0.0));
  float fn2 = n0fbm(vP * 3.6 - uTime * 0.12);
  float shore = smoothstep(0.85, 0.0, depth);
  float lines = smoothstep(0.55, 0.95, 0.5 + 0.5 * sin(depth * 7.0 - uTime * 1.7 + fn * 5.0)) * smoothstep(2.4, 0.3, depth) * (0.35 + 0.65 * fn2);
  float crest = smoothstep(0.62, 1.0, crestN) * smoothstep(0.30, 0.70, fn2) * clamp(uSea * 1.2, 0.0, 1.0);
  float foam = clamp(shore * smoothstep(0.30, 0.72, fn + 0.6 * shore) + lines * 0.55 + crest * 0.8, 0.0, 1.0);
  if (uCape > 0.0) {   // a bright lip at the very edge, then lace that thins out and drifts back
    vec2 lq = vP * 1.15 + vec2(fn, fn2) * 0.9 + uTime * 0.03; float l1 = 1.0 - abs(2.0 * n0noise(lq) - 1.0), l2 = 1.0 - abs(2.0 * n0noise(lq * 2.3 + 4.0) - 1.0);
    float lace = smoothstep(0.62, 0.95, max(l1, l2 * 0.92)), lip = smoothstep(0.16, 0.03, depth), near = mix(0.45, lace, fadeD * fadeD);
    foam = clamp(lip * 0.85 + shore * near * 0.8 + lines * 0.35 * near + crest * 0.8, 0.0, 1.0);
    foam *= mix(1.0, smoothstep(0.62, 0.9, gust) * exp(-dist * 0.0012), smoothstep(3.0, 6.0, depth));   // white horses only where a gust runs over open water
    float curl = smoothstep(0.42, 0.85, roll.y + (fn2 - 0.5) * 0.35); foam = clamp(max(foam, max(curl * (0.62 + 0.38 * fn2), roll.z * 0.62 * smoothstep(0.35, 0.9, lace * 0.6 + fn * 0.55) * smoothstep(2.6, 0.8, depth))), 0.0, 1.0);
  }
  if (wk.z > 0.01) { float wl = 1.0 - abs(2.0 * n0noise(vP * 1.9 + fn * 1.4) - 1.0); foam = max(foam, smoothstep(0.02, 0.85, wk.z) * mix(smoothstep(0.35, 0.85, wl * 0.6 + fn2 * 0.5), 1.0, wk.z * wk.z)); }
  vec3 foamCol = vec3(0.86, 0.90, 0.92) * (0.16 + 0.84 * uDay) * tint;
  col = mix(col, foamCol, foam);
  float alpha = (1.0 - exp(-depth * 2.0)) * smoothstep(0.0, 0.10, depth);
  alpha = clamp(mix(alpha * 0.94, 1.0, F), 0.0, 1.0);
  if (uCape > 0.0) alpha = max(alpha, smoothstep(1.2, 4.0, depth));   // deep water hides whatever is, or is not yet, under it
  alpha = max(alpha, foam * 0.92);
  if (under) { col = vec3(0.01, 0.09, 0.12) * (0.2 + 0.8 * uDay); alpha = 0.85; }
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${FOG_WATER}
}`;

export class Water {
  constructor(shared, terrain, env) {
    this.shared = shared; this.terrain = terrain; this.env = env; this.level = 0; this.ripples = []; this.wake = new Wake(terrain); this.rain = 0;
    const R = 280, A = 320, rmax = 3000, pw = 1.9, pos = new Float32Array((R + 1) * A * 3); let k = 0;
    for (let i = 0; i <= R; i++) { const r = rmax * Math.pow(i / R, pw);
      for (let a = 0; a < A; a++) { const th = a / A * Math.PI * 2; pos[k++] = Math.cos(th) * r; pos[k++] = 0; pos[k++] = Math.sin(th) * r; } }
    const idx = new Uint32Array(R * A * 6); k = 0;
    for (let i = 0; i < R; i++) for (let a = 0; a < A; a++) { const a2 = (a + 1) % A, p0 = i * A + a, p1 = i * A + a2, p2 = (i + 1) * A + a, p3 = (i + 1) * A + a2; idx.set([p0, p2, p1, p1, p2, p3], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: shared.uTime, uSea: { value: 0.5 }, uWindAng: { value: 0 }, uLevel: { value: 0 }, uSwash: shared.uSwash, uTC: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector2() },
      uLightDir: { value: new THREE.Vector3(0, 1, 0) }, uLightCol: { value: new THREE.Color() }, uDay: { value: 1 }, uCape: { value: 0 }, uDeep: { value: new THREE.Vector3(0.004, 0.062, 0.115) }, uClear: { value: new THREE.Vector3(0.52, 0.075, 0.055) }, uDrift: { value: new THREE.Vector4() }, uOff: { value: new THREE.Vector2() },
      uSun: shared.uSun, uCloud: shared.uCloud, uCloudOff: shared.uCloudOff,uTown:shared.uTown,uMoon:shared.uMoon,uMoonPhase:shared.uMoonPhase,uSkyPhoto:shared.uSkyPhoto }]);
    // UniformsUtils.merge clones holders; the optical sky must actually follow the live
    // shared celestial state. Keep the exact legacy holders (including the prior
    // water reflection behavior) and swap references only while optical sky is active.
    this.skyKeys=['uSun','uCloud','uCloudOff','uTown','uMoon','uMoonPhase','uSkyPhoto'];
    this.legacySky=Object.fromEntries(this.skyKeys.map(k=>[k,this.u[k]]));this.opticalSky=false;
    const v4 = () => ({ value: Array.from({ length: 6 }, () => new THREE.Vector4()) }); Object.assign(this.u, terrain.uniforms, this.wake.u, { uHulls: { value: 0 }, uHullA: v4(), uHullB: v4(), uHullC: v4() });
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    // ripple pool (boulder splashes, wading)
    const rg = new THREE.RingGeometry(0.85, 1, 40); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 6; this.ripples.push({ m, t: 99, s: 1 }); }
  }
  // The drawn surface at a point, for buoyancy and splashes: the same swash, shoaling and waves as the shader. The waves also push water sideways, so look up where this water came from.
  heightAt(x, z, t) {
    const sea = this.u.uSea.value, wa = this.u.uWindAng.value, lvl = this.level + this.u.uSwash.value * (0.5 + 0.5 * Math.sin(t * 0.55 + 0.47 * 4)), q = Math.min(1, Math.max(0, (lvl - this.terrain.hAt(x, z) - 0.1) / 3.1)), damp = q * q * (3 - 2 * q); let y = 0, px = x, pz = z;
    for (let pass = 0; pass < 7; pass++) { let dx = 0, dz = 0; y = 0;
      for (let i = 0; i < 6; i++) { const a = wa + OFF[i] * 0.55, ca = Math.cos(a), sa = Math.sin(a), k = 6.2831853 / LEN[i], ph = k * (ca * px + sa * pz) - Math.sqrt(9.81 * k) * t + i * 1.7, st = 0.15 * sea * damp / k * Math.cos(ph); dx += ca * st; dz += sa * st; y += AMP[i] * sea * damp * Math.sin(ph); }
      const ex = x - dx - px, ez = z - dz - pz; if (ex * ex + ez * ez < 0.0025) break; px += ex; pz += ez; }
    if (this.u.uCape?.value > 0) y += this.rollAt(x, z, lvl - this.terrain.hAt(x, z), t); return lvl + y;
  }
  /* the rollers of the shader (n0roll) */
  rollAt(x, z, d, t) { if (d < .12 || d > 3.4) return 0; const k = (a, b) => { const q = Math.min(1, Math.max(0, (d - a) / (b - a))); return q * q * (3 - 2 * q); }, w = k(.12, .7) * k(3.4, 1.7), ph = d * 4.6 + t * .72 + Math.sin(x * .021 + z * .013) * 1.3 + Math.sin(z * .034 - x * .009) * .9; return (.18 + .55 * this.u.uSea.value) * Math.pow(.5 + .5 * Math.sin(ph), 5) * w * (.55 + .45 * Math.sin(x * .011 - z * .017 + t * .09)); }
  splash(x, z, s = 1) {
    if (this.renderer?.isWebGLRenderer) { this.wake.drop(x, z, .35 + s * .45, .1 + s * .12); return; }   // the wave field makes the rings
    const r = this.ripples.reduce((a, b) => (b.t > a.t ? b : a)); r.t = 0; r.s = s; r.m.visible = true; r.m.position.set(x, this.level + 0.04, z);
  }
  syncOpticalSky(){const on=this.shared.uSkyPhoto?.value>.5;if(on===this.opticalSky)return;this.opticalSky=on;for(const k of this.skyKeys)this.u[k]=on?this.shared[k]:this.legacySky[k];}
  update(dt, cam, p, env) {
    this.syncOpticalSky();this.level = p.tide; this.shared.uWater.value = p.tide; this.u.uLevel.value = p.tide;
    this.u.uSea.value = p.sea; this.u.uWindAng.value = p.windAng; this.u.uCenter.value.set(cam.position.x, cam.position.z);
    this.u.uLightDir.value.copy(env.lightDir); this.u.uLightCol.value.copy(env.sun.color).multiplyScalar(Math.min(1, env.sun.intensity / 3.4 + 0.02)); this.u.uDay.value = env.day; this.u.uCape.value = env.sky?.material.uniforms.uCape?.value || 0;
    this.u.fogDensity.value = env.scene.fog.density; this.wake.near = this.terrain.hAt(cam.position.x, cam.position.z) < p.tide + .5; { const e = cam.matrixWorld.elements, d = this.focus ? 0 : 16, f = this.focus || cam.position; this.wake.update(dt, this.renderer, f.x - e[8] * d, f.z - e[10] * d, p.tide, this.rain); }
    for (const r of this.ripples) { if (r.t > 2.4) { r.m.visible = false; continue; } r.t += dt;
      const k = r.t / 2.4, sc = (0.4 + k * 4.5) * r.s; r.m.scale.set(sc, 1, sc); r.m.material.opacity = (1 - k) * 0.55 * Math.min(1, r.s); }
  }
}
