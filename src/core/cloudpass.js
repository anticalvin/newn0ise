// Clouds with real volume: a layer of air a kilometre up, marched through with light falling into it, so they pass overhead, hide the sun, glow at the rim and can be flown through.
// And the tablecloth: cloud that pours over a mountain when the wind pushes damp air up its back, draped over the true shape of the ground (`cloth`, made by the world).
// Works on the finished picture and its depth, at half size, then laid over it at full size so a roof edge stays sharp. `sky` is set by the world each frame:
//   { sun, cover 0..1, base, top (m), drift: [x, z] (m), origin: [x, z] (m), lit: [r,g,b], shade: [r,g,b], storm 0..1, flash 0..1, hole: null | [x, z, r], cloth: null | { tex, box: [x0, z0, x1, z1], y0, y1, amount } }
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const SIZE = 64;
/* tiling noise, painted once on the graphics card a slice at a time: r billows (rounded cells broken up by smooth noise), g finer billows, b the finest, a smooth noise for coverage */
const NOISE = `varying vec2 vUv; uniform float uZ;
  vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float cells(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p); float d = 1.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 o = vec3(float(x), float(y), float(z)), r = o + h3(mod(i + o, n) + n * 1.7) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
  float grad(vec3 i, vec3 f, float n){ vec3 g = h3(mod(i, n) + n * 3.1) * 2. - 1.; return dot(normalize(g + 1e-4), f); }
  float smoothn(vec3 p, float n){ p *= n; vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 e = vec2(0., 1.);
    return .5 + .62 * mix(mix(mix(grad(i, f, n), grad(i + e.yxx, f - e.yxx, n), u.x), mix(grad(i + e.xyx, f - e.xyx, n), grad(i + e.yyx, f - e.yyx, n), u.x), u.y), mix(mix(grad(i + e.xxy, f - e.xxy, n), grad(i + e.yxy, f - e.yxy, n), u.x), mix(grad(i + e.xyy, f - e.xyy, n), grad(i + e.yyy, f - e.yyy, n), u.x), u.y), u.z); }
  void main(){ vec3 p = vec3(vUv, uZ); float w = cells(p, 4.) * .625 + cells(p, 8.) * .25 + cells(p, 16.) * .125, s = smoothn(p, 4.) * .55 + smoothn(p, 8.) * .3 + smoothn(p, 16.) * .15;
    gl_FragColor = vec4(clamp((s - (1. - w) * .45) / .62, 0., 1.), cells(p, 8.) * .625 + cells(p, 16.) * .375, cells(p, 16.) * .7 + smoothn(p, 32.) * .3, s); }`;
const COMMON = DEPTH_GLSL + `precision highp sampler3D; varying vec2 vUv; uniform sampler2D tDepth; uniform sampler3D tNoise; uniform float near, far, base, top, stablePhase; uniform vec2 view, px; uniform vec3 eye; uniform mat3 turn;
  const float ROUND = 6.371e6;
  /* how far along the ray the air is h metres higher than the eye, on a round earth: clouds sink to the horizon instead of running on for ever. -1 when never */
  float reach(float h, float dy){ float q = dy * dy + 2. * h / ROUND; if (q < 0.) return -1.; if (h >= 0.) return 2. * h / (dy + sqrt(q) + 1e-7); return dy < 0. ? 2. * h / (dy - sqrt(q)) : -1.; }
  vec2 layer(float dy){ float lo = reach(base - eye.y, dy), hi = reach(top - eye.y, dy); if (eye.y < base) return vec2(lo, hi); if (eye.y > top) return hi < 0. ? vec2(-1.) : vec2(hi, lo < 0. ? hi + 9000. : lo); return vec2(0., lo > 0. ? lo : hi); }
  vec3 ray(vec2 uv, out float len){ vec3 r = vec3((uv * 2. - 1.) * view, -1.); len = length(r); return turn * (r / len); }
  float deep(vec2 uv, float len){ float z = texture2D(tDepth, uv).x; return n0sky(z) ? 1e9 : n0metres(z, near, far) * len; }
  float dither(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  // Fix the stratified ray phase to the actual absolute cloud field rather
  // than a random per-screen-pixel hash. Camera rotations, rebasing and
  // adaptive target sizes must not exchange the samples on the same ray.
  // The original density/erosion textures, step count and filter are intact.
  float cloudPhase(vec3 p,vec2 origin,float jit){
    if(stablePhase<.5)return fract(dither(gl_FragCoord.xy)+jit);
    vec3 q=vec3(p.xz+origin,p.y);
    return .08+.84*texture(tNoise,q/4200.+vec3(.37,.19,.63)).a;
  }
`;
const LIGHT = `uniform vec3 sun, lit, shade; uniform float storm, flash;
  float hg(float m, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * m, 1.5) * .0796; }
  /* thick cloud scatters light on many times: three softer copies of the same fall-off stand in for that */
  vec3 lightIn(float sunward, float m, float h, float d){ float a = 0., k = 1., s = 1.; for (int i = 0; i < 3; i++) { a += k * exp(-sunward * s) * mix(hg(m, -.18 * s), hg(m, .78 * s), .62); k *= .52; s *= .42; } float powder = mix(1. - exp(-d * 2.6 - .25), 1., smoothstep(-.2, .8, m));
    return lit * a * powder * 9.4 + shade * (.26 + .74 * h) * (1. - .45 * storm) + vec3(.75, .82, 1.) * flash * (1.4 - h); }
`;
// World resolution and cloud quality both vary independently. Prevent double
// downsampling from dropping the volume below a quarter of the display, and
// keep the reconstruction footprint constant in display pixels rather than
// stretching the same nine taps across ever larger screen-space patches.
// Legacy uses its exact original resolution and filter.
export function cloudSampling(requested = 2, worldScale = 1, photographic = false) {
  const k = Math.max(1, Number.isFinite(requested) ? requested : 2);
  const q = Math.max(.3, Math.min(1, Number.isFinite(worldScale) ? worldScale : 1));
  if (!photographic) return { scale: k, filter: .9 };
  const scale = Math.min(k, Math.max(1, 4 * q));
  return { scale, filter: Math.min(.9, 1.8 * q / scale) };
}
export class CloudPass extends Pass {
  constructor() {
    super(); this.sky = null; this.camera = null; this.depth = null; this.scale = 2; this.filter = .9; this.stablePhase=false; this.tick = 0; const T = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType }); this.rt = T(); this.rtCloth = T();
    const one = () => ({ value: 0 }), three = () => ({ value: new THREE.Vector3() }), two = () => ({ value: new THREE.Vector2() });
    this.U = { tDepth: { value: null }, tNoise: { value: null }, near: one(), far: one(), base: one(), top: one(), view: two(), px: two(), eye: three(), turn: { value: new THREE.Matrix3() }, sun: three(), lit: three(), shade: three(), storm: one(), flash: one(), cover: one(), shift: two(), place: two(), hole: three(), tCloth: { value: null }, box: { value: new THREE.Vector4() }, tall: two(), pour: one(), clock: one(), jit: one(), stablePhase: one() };
    const mat = fragmentShader => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: this.U, vertexShader: VERT, fragmentShader });
    this.march = mat(COMMON + LIGHT + `uniform float cover, jit; uniform vec2 shift; uniform vec3 hole;
      /* p: metres, xz already moved with the wind. fine: also carve the edges */
      float cloud(vec3 p, float h, bool fine){
        vec2 q = p.xz; float wide = texture(tNoise, vec3(q / 21000., .37)).a * .55 + texture(tNoise, vec3(q.yx / 8600., .71)).a * .45, here = smoothstep(.66 - cover * .52, .84 - cover * .46, wide + .06);   // where there are clouds at all
        float tall = mix(.35, 1., smoothstep(.2, .9, here)), body = smoothstep(0., .07, h) * (1. - smoothstep(tall * .45, tall, h)); if (here * body < .01) return 0.;   // flat below, domed above; small ones stay low
        float s = texture(tNoise, vec3(q.x, p.y * 1.25, q.y) / 3300.).r, d = s - (1. - here * body) ; d = clamp(d / max(.12, here * body), 0., 1.); if (d <= 0. || !fine) return d * .8;
        vec4 e = texture(tNoise, vec3(q.x, p.y - q.x * .2, q.y) / 760.), e2 = texture(tNoise, vec3(q.y, p.y, q.x) / 235.); float carve = mix(e.g, 1. - e.g, clamp(h * 3.2, 0., 1.)) * .6 + mix(e2.g, 1. - e2.g, clamp(h * 4., 0., 1.)) * .3; return clamp((d - carve * .6 * (1. - d * .55)) * 1.9, 0., 1.);
      }
      void main(){
        gl_FragColor = vec4(0., 0., 0., 1.); float len; vec3 dir = ray(vUv, len); vec2 seg = layer(dir.y); if (seg.x < 0. || seg.y <= seg.x || seg.x > 62000.) return;
        float wall = max(max(deep(vUv + px * vec2(-1.5), len), deep(vUv + px * vec2(1.5), len)), max(max(deep(vUv + px * vec2(1.5, -1.5), len), deep(vUv + px * vec2(-1.5, 1.5), len)), deep(vUv, len))); if (wall < seg.x) return;
        float span = min(min(seg.y, wall) - seg.x, 14000.), stepL = span / 34., t = seg.x + stepL * cloudPhase(eye+dir*seg.x,shift,jit), T = 1., m = dot(dir, sun), at = 0.; vec3 sum = vec3(0.);
        for (int i = 0; i < 34; i++) {
          if (T < .02) break; vec3 p = eye + dir * t; float y = p.y + t * t / (2. * ROUND) * (1. - dir.y * dir.y), h = (y - base) / (top - base); vec3 q = vec3(p.x + shift.x, y, p.z + shift.y); float open = hole.z > 0. ? smoothstep(hole.z * .75, hole.z * 1.5, length(p.xz - hole.xy)) : 1.;
          float d = h < 0. || h > 1. || open <= 0. ? 0. : cloud(q, h, true) * open;
          if (d > .004) { float up = 0., g = 70.; for (int k = 0; k < 4; k++) { vec3 s = q + sun * g; float hh = (s.y - base) / (top - base); if (hh > 1.) break; up += cloud(s, max(hh, .02), k < 1) * g * .9; g *= 2.; }
            float dens = d * .0125 * (1. + 1.2 * storm), a = 1. - exp(-dens * stepL); sum += T * a * lightIn(up * .0125, m, h, d); at += T * a * t; T *= 1. - a; }
          t += stepL;
        }
        float a = 1. - T; if (a < .003) return; at /= a; sum /= 1. + .3 * max(0., max(sum.r, sum.g) - 1.1 * a); float thin = exp(-max(0., at - 3000.) / 21000.); gl_FragColor = vec4(sum * thin, 1. - a * thin);   // far ones sink into the air
      }`);
    this.cloth = mat(COMMON + LIGHT + `uniform sampler2D tCloth; uniform vec4 box; uniform vec2 tall, place; uniform float pour, clock, jit;
      float drape(vec3 p){ vec2 uv = (p.xz + place - box.xy) / (box.zw - box.xy); if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 0.; vec4 c = texture2D(tCloth, uv); if (c.g < .01) return 0.;   // r: where the damp air lies (m), g: how wet it is, b: how thick
        vec3 q = vec3(p.x + place.x, p.y + clock * 2.2, p.z + place.y + clock * 7.5); float n = texture(tNoise, q / 940.).r, e = texture(tNoise, q / 260.).g, h = (p.y - c.r) / max(20., c.b * (.55 + .9 * n)); if (h < -.6 || h > 1.) return 0.;
        float d = c.g * (1. - smoothstep(.25, 1., h)) * smoothstep(-.6, -.2, h) - (1. - n) * .72 * (1.15 - .6 * c.g) - (1. - e) * .42; return clamp(d * 2.2, 0., 1.) * smoothstep(0., .06, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y))); }
      void main(){
        gl_FragColor = vec4(0., 0., 0., 1.); float len; vec3 dir = ray(vUv, len), lo = (vec3(box.x - place.x, tall.x, box.y - place.y) - eye) / dir, hi = (vec3(box.z - place.x, tall.y, box.w - place.y) - eye) / dir, a3 = min(lo, hi), b3 = max(lo, hi); float t0 = max(max(a3.x, a3.y), max(a3.z, 0.)), t1 = min(min(b3.x, b3.y), min(b3.z, deep(vUv, len))); if (t1 <= t0) return;
        float stepL = (t1 - t0) / 56., t = t0 + stepL * cloudPhase(eye+dir*t0,place,jit), T = 1., m = dot(dir, sun), at = 0.; vec3 sum = vec3(0.);
        for (int i = 0; i < 56; i++) { if (T < .02) break; vec3 p = eye + dir * t; float d = drape(p); if (d > .004) { float up = drape(p + sun * 45.) * 45. + drape(p + sun * 130.) * 90., a = 1. - exp(-d * .03 * stepL); sum += T * a * lightIn(up * .014, m, .75, d); at += T * a * t; T *= 1. - a; } t += stepL; }
        float a = (1. - T) * pour; if (a < .003) return; sum *= pour; at /= max(1. - T, .001); float thin = exp(-max(0., at - 6000.) / 26000.); gl_FragColor = vec4(sum * thin, 1. - a * thin);
      }`);
    this.lay = mat(COMMON + `uniform sampler2D tDiffuse, tSky, tDrape; uniform float hasCloth; uniform vec2 dot2; uniform vec4 box; uniform vec2 tall, place;
      vec4 soft(sampler2D s, vec2 uv){ vec4 a = texture2D(s, uv) * 4.; for (int i = 0; i < 4; i++) { vec2 o = i < 2 ? vec2(dot2.x, i < 1 ? dot2.y : -dot2.y) : i < 3 ? vec2(dot2.x * 1.5, 0.) : vec2(0., dot2.y * 1.5); a += (texture2D(s, uv + o) + texture2D(s, uv - o)) * (i < 2 ? 1.6 : 1.9); } return a / 18.; }   // wide enough to melt the grain of the march
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float len; vec3 dir = ray(vUv, len); float d = deep(vUv, len); vec2 seg = layer(dir.y); vec4 a = seg.x >= 0. && d > seg.x ? soft(tSky, vUv) : vec4(0., 0., 0., 1.), b = hasCloth > .5 && d > 260. ? soft(tDrape, vUv) : vec4(0., 0., 0., 1.);
        if (eye.y < base) { c.rgb = c.rgb * a.a + a.rgb; c.rgb = c.rgb * b.a + b.rgb; } else { c.rgb = c.rgb * b.a + b.rgb; c.rgb = c.rgb * a.a + a.rgb; } gl_FragColor = c;
      }`);
    this.lay.uniforms = { ...this.U, tDiffuse: { value: null }, tSky: { value: this.rt.texture }, tDrape: { value: this.rtCloth.texture }, hasCloth: { value: 0 }, dot2: { value: new THREE.Vector2() } };
    this.quad = new FullScreenQuad(this.march);
  }
  setSize(w, h) { this.w = w; this.h = h; const k = this.scale, a = Math.max(1, Math.round(w / k)), b = Math.max(1, Math.round(h / k)); this.rt.setSize(a, b); this.rtCloth.setSize(a, b); this.U.px.value.set(1 / a, 1 / b); this.lay.uniforms.dot2.value.set(this.filter / a, this.filter / b); }
  noise(renderer) {
    const t = this.vol = new THREE.WebGL3DRenderTarget(SIZE, SIZE, SIZE, { depthBuffer: false, type: THREE.UnsignedByteType }); t.texture.wrapS = t.texture.wrapT = t.texture.wrapR = THREE.RepeatWrapping; t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false;
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uZ: { value: 0 } }, vertexShader: VERT, fragmentShader: NOISE }), q = new FullScreenQuad(m); for (let i = 0; i < SIZE; i++) { m.uniforms.uZ.value = (i + .5) / SIZE; renderer.setRenderTarget(t, i); q.render(renderer); } m.dispose(); q.dispose(); this.U.tNoise.value = t.texture;
  }
  render(renderer, write, read) {
    if (!this.vol) this.noise(renderer); const c = this.camera, S = this.sky, U = this.U, t = Math.tan(c.fov * Math.PI / 360) / c.zoom, e = c.matrixWorld.elements; U.tDepth.value = this.depth || read.depthTexture; U.near.value = c.near; U.far.value = c.far; U.view.value.set(t * c.aspect, t); U.turn.value.setFromMatrix4(c.matrixWorld); U.eye.value.set(e[12], e[13], e[14]);
    U.base.value = S.base; U.top.value = S.top; U.sun.value.copy(S.sun); U.lit.value.fromArray(S.lit); U.shade.value.fromArray(S.shade); U.storm.value = S.storm; U.flash.value = S.flash; U.cover.value = S.cover; U.place.value.fromArray(S.origin); U.shift.value.set(S.origin[0] + S.drift[0], S.origin[1] + S.drift[1]); if (S.hole) U.hole.value.fromArray(S.hole); else U.hole.value.z = 0; U.clock.value = S.clock || 0; U.stablePhase.value=this.stablePhase?1:0;
    const on = S.cover > .02, C = S.cloth && S.cloth.amount > .02 ? S.cloth : null;
    if (on) { this.quad.material = this.march; renderer.setRenderTarget(this.rt); this.quad.render(renderer); } else { renderer.setRenderTarget(this.rt); renderer.getClearColor(this.was ||= new THREE.Color()); const a = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(this.was, a); }
    if (C) { U.tCloth.value = C.tex; U.box.value.fromArray(C.box); U.tall.value.set(C.y0, C.y1); U.pour.value = C.amount; this.quad.material = this.cloth; renderer.setRenderTarget(this.rtCloth); this.quad.render(renderer); }
    const L = this.lay.uniforms; L.hasCloth.value = C ? 1 : 0; L.tDiffuse.value = read.texture; this.quad.material = this.lay; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.rtCloth.dispose(); this.vol?.dispose(); this.march.dispose(); this.cloth.dispose(); this.lay.dispose(); this.quad.dispose(); }
}
