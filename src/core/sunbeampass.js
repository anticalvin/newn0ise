// Light hanging in the air. Each pixel walks from your eye to what it sees and asks the sun's own shadow map, step by step, whether that bit of air is lit: the gap between two buildings, a tree or the back of a truck cuts a real shaft,
// from any side and with the sun off the picture (the screen rays of airpass.js need it in view). Half size, twelve steps, smoothed on the way back. `beam`: { light: [r,g,b], density: 1/m, reach: m, sun: DirectionalLight, dir: Vector3 }.
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/* how strongly dust throws light onward for an angle between the view and the sun: mostly forward, a little everywhere */
export const phase = (mu, g = .68) => (1 - g * g) / Math.pow(1 + g * g - 2 * g * mu, 1.5) * .0796 * .72 + .0796 * .5;
export class SunBeamPass extends Pass {
  constructor() {
    super(); this.beam = null; this.camera = null; this.depth = null; const T = { depthBuffer: false, type: THREE.HalfFloatType }; this.rt = new THREE.WebGLRenderTarget(4, 4, T); this.M = new THREE.Matrix4(); this.v = new THREE.Vector3();
    this.march = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tSun: { value: null }, near: { value: 1 }, far: { value: 1 }, view: { value: new THREE.Vector2() }, toSun: { value: new THREE.Matrix4() }, sunV: { value: new THREE.Vector3() }, reach: { value: 70 }, density: { value: 0 } }, vertexShader: VERT, fragmentShader: 'precision highp sampler2DShadow;\n' + DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth; uniform sampler2DShadow tSun; uniform float near, far, reach, density; uniform vec2 view; uniform mat4 toSun; uniform vec3 sunV;
      void main(){
        float z = texture2D(tDepth, vUv).x, d = n0sky(z) ? 9000. : n0metres(z, near, far); vec3 r = vec3((vUv * 2. - 1.) * view, -1.); float len = length(r), L = min(d * len, reach); r /= len;
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0., was = 0.;
        for (int i = 0; i < 12; i++) { float u = (float(i) + 1.) / 12., t = L * u * u, step1 = t - was; vec4 q = toSun * vec4(r * (was + step1 * j), 1.); q.xyz /= q.w; vec2 e = abs(q.xy - .5); float lit = max(e.x, e.y) < .495 ? texture(tSun, q.xyz) : 1.; s += lit * step1 * exp(-density * t); was = t; }
        float mu = dot(r, sunV), g = .68, ph = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .0573 + .0398; gl_FragColor = vec4(s * density * ph * 12.566, min(d, 9000.), 0., 1.);
      }` });
    this.lay = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tDiffuse: { value: null }, tBeam: { value: this.rt.texture }, near: { value: 1 }, far: { value: 1 }, px: { value: new THREE.Vector2() }, light: { value: new THREE.Vector3() }, density: { value: 0 }, reach: { value: 70 } }, vertexShader: VERT, fragmentShader: DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth, tDiffuse, tBeam; uniform float near, far, density, reach; uniform vec2 px; uniform vec3 light;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float z = texture2D(tDepth, vUv).x, d = n0sky(z) ? 9000. : n0metres(z, near, far), s = 0., w = 1e-4;
        for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) { vec2 q = texture2D(tBeam, vUv + vec2(float(i), float(k)) * px).xy; float a = 1. / (1. + 9. * abs(q.y - d) / max(d, .5)); s += q.x * a; w += a; }
        c.rgb = c.rgb * exp(-density * min(d, reach) * .55) + light * (s / w); gl_FragColor = c;
      }` });
    this.quad = new FullScreenQuad(this.lay);
  }
  /* the map to read; null until the sun has drawn one a shader can compare against */
  map() { const t = this.beam?.sun?.shadow?.map?.depthTexture; return t && t.compareFunction != null ? t : null; }
  setSize(w, h) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.lay.uniforms.px.value.set(2.2 / w, 2.2 / h); }
  render(renderer, write, read) {
    const c = this.camera, B = this.beam, m = this.march.uniforms, l = this.lay.uniforms, t = Math.tan(c.fov * Math.PI / 360) / c.zoom;
    for (const U of [m, l]) { U.tDepth.value = this.depth; U.near.value = c.near; U.far.value = c.far; U.density.value = B.density; U.reach.value = B.reach; } l.tDiffuse.value = read.texture; l.light.value.fromArray(B.light);
    m.tSun.value = this.map(); m.view.value.set(t * c.aspect, t); m.toSun.value.multiplyMatrices(B.sun.shadow.matrix, c.matrixWorld); m.sunV.value.copy(B.dir).transformDirection(c.matrixWorldInverse);
    this.quad.material = this.march; renderer.setRenderTarget(this.rt); this.quad.render(renderer); this.quad.material = this.lay; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.march.dispose(); this.lay.dispose(); this.quad.dispose(); }
}
