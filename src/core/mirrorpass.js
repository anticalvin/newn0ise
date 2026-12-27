// Streets that mirror what stands on them: lamps, signs, cars, walls and the sky line, in puddles, on wet tar, and a little on dry tar at night. Works on the finished picture and its depth.
// A road says how much it mirrors in the alpha it writes (1 = not at all, down to 0 = like glass; buildings.js), so grass, walls and people never do. Marched at half size, and skipped when `amount` is 0.
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class MirrorPass extends Pass {
  constructor() {
    super(); this.amount = 0; this.camera = null; this.depth = null; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType });
    const U = () => ({ tDepth: { value: null }, tDiffuse: { value: null }, near: { value: 1 }, far: { value: 1 }, view: { value: new THREE.Vector2() } });
    this.march = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U(), up: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2() } }, vertexShader: VERT, fragmentShader: DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth, tDiffuse; uniform float near, far; uniform vec2 view, px; uniform vec3 up;
      vec3 at(vec2 q){ return vec3((q * 2. - 1.) * view, -1.) * n0metres(texture2D(tDepth, q).x, near, far); }
      void main(){
        gl_FragColor = vec4(0.); float r = 1. - texture2D(tDiffuse, vUv).a; if (r < .02) return; float z0 = texture2D(tDepth, vUv).x; if (n0sky(z0)) return; vec3 p = at(vUv); float d = -p.z; if (d > 170.) return;
        vec3 a = at(vUv + vec2(px.x, 0.)) - p, b = p - at(vUv - vec2(px.x, 0.)), c = at(vUv + vec2(0., px.y)) - p, e = p - at(vUv - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e)); if (dot(n, up) < .82) n = up; else n = normalize(mix(up, n, .7));
        vec3 v = normalize(p), R = reflect(v, n); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), t = .12 + d * .012, grow = 1.24, last = 0.; bool hit = false; vec2 q;
        t *= 1. + j * .24; for (int i = 0; i < 26; i++) { vec3 s = p + R * t; if (s.z > -near) break; q = s.xy / (-s.z * view) * .5 + .5; if (q.x < 0. || q.x > 1. || q.y > 1. || q.y < 0.) break; float z = texture2D(tDepth, q).x; if (!n0sky(z)) { float gap = -s.z - n0metres(z, near, far); if (gap > .02 + d * .0015 && gap < .5 + (t - last) * 1.6) { hit = true; break; } } last = t; t *= grow; if (t > 190.) break; }
        if (!hit) return; float lo = last, hi = t; for (int i = 0; i < 5; i++) { float m = (lo + hi) * .5; vec3 s = p + R * m; q = s.xy / (-s.z * view) * .5 + .5; if (-s.z > n0metres(texture2D(tDepth, q).x, near, far)) hi = m; else lo = m; }
        float spread = (1. - r) * min(hi, 24.) / (24. * d + 24.) * 2.2 + px.y * .5; vec3 sum = vec3(0.); for (int i = -2; i < 3; i++) sum += min(texture2D(tDiffuse, q + vec2(float(i) * spread * .16, float(i) * spread)).rgb, vec3(9.)); sum /= 5.;   // tar draws a light out along your line of sight
        vec2 edge = smoothstep(vec2(0.), vec2(.09), q) * smoothstep(vec2(0.), vec2(.09), 1. - q); float k = edge.x * edge.y * (1. - smoothstep(110., 170., d)) * (1. - smoothstep(110., 190., hi)); gl_FragColor = vec4(sum * k, k);
      }` });
    this.lay = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U(), tMirror: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, up: { value: new THREE.Vector3() }, amount: { value: 1 } }, vertexShader: VERT, fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse, tMirror; uniform vec2 px, view; uniform vec3 up; uniform float amount;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float r = clamp((1. - c.a) * min(amount, 1.), 0., 1.); c.a = 1.; if (r > .02) { vec4 m = (texture2D(tMirror, vUv) * 2. + texture2D(tMirror, vUv + px) + texture2D(tMirror, vUv - px) + texture2D(tMirror, vUv + vec2(px.x, -px.y)) + texture2D(tMirror, vUv + vec2(-px.x, px.y))) / 6.;
          float cosv = clamp(-dot(normalize(vec3((vUv * 2. - 1.) * view, -1.)), up), 0., 1.), f = .10 + .90 * pow(1. - cosv, 4.); f *= r; if (m.a > .001) c.rgb = mix(c.rgb, m.rgb / m.a, m.a * f); if (amount > 1.5) c = vec4(r, m.a, 0., 1.); } gl_FragColor = c;
      }` });
    this.quad = new FullScreenQuad(this.lay);
  }
  setSize(w, h) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.lay.uniforms.px.value.set(1 / w, 1 / h); this.march.uniforms.px.value.set(2 / w, 2 / h); }
  render(renderer, write, read) {
    const c = this.camera, t = Math.tan(c.fov * Math.PI / 360) / c.zoom, e = c.matrixWorldInverse.elements; for (const m of [this.march, this.lay]) { const U = m.uniforms; U.tDiffuse.value = read.texture; U.tDepth.value = this.depth || read.depthTexture; U.near.value = c.near; U.far.value = c.far; U.view.value.set(t * c.aspect, t); U.up.value.set(e[4], e[5], e[6]).normalize(); } this.lay.uniforms.amount.value = this.amount;
    this.quad.material = this.march; renderer.setRenderTarget(this.rt); this.quad.render(renderer); this.quad.material = this.lay; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.march.dispose(); this.lay.dispose(); this.quad.dispose(); }
}
