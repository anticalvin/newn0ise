// Contact shading for the whole frame: a depth-only ambient occlusion pass. It darkens the corners where walls meet pavements, under cars, below eaves and between people and the ground.
// Works from the depth the scene pass already wrote (no second render of the world): occlusion at half resolution, then a depth-aware blur while it is laid over the picture.
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const COMMON = DEPTH_GLSL + 'varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 px; uniform float near, far; float lin(vec2 uv){ return n0metres(texture2D(tDepth, uv).x, near, far); }\n';
export class AmbientPass extends Pass {
  constructor() {
    super(); this.amount = 0.8; this.radius = 1.1; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.ao = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 1 }, view: { value: new THREE.Vector2() }, radius: { value: 1 } }, vertexShader: VERT, fragmentShader: COMMON + `uniform vec2 view; uniform float radius;
      vec3 at(vec2 uv){ return vec3((uv * 2. - 1.) * view, -1.) * lin(uv); }
      void main(){
        float z = lin(vUv); if (z > 220.) { gl_FragColor = vec4(1.); return; }
        vec3 p = at(vUv), r = at(vUv + vec2(px.x, 0.)) - p, l = p - at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)) - p, d = p - at(vUv - vec2(0., px.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float turn = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), R = radius * (1. + z * .018), occ = 0.;
        for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., a = turn + float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * R / (z * view) * .5; o = clamp(o, vec2(-.16), vec2(.16));
          vec3 v = at(vUv + o) - p; float q = dot(v, v); occ += max(0., dot(v, n) / sqrt(q + 1e-5) - .12 - .0025 * z) * smoothstep(R * R * 2.2, 0., q); }
        gl_FragColor = vec4(mix(clamp(1. - occ / 12. * 2.7, 0., 1.), 1., smoothstep(120., 220., z)), 0., 0., 1.);
      }` });
    this.mix = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tDiffuse: { value: null }, tAo: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 1 }, amount: { value: 1 } }, vertexShader: VERT, fragmentShader: COMMON + `uniform sampler2D tDiffuse, tAo; uniform float amount;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float z = lin(vUv), s = 0., w = 0.;
        if (z < 220.) { for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) { vec2 q = vUv + (vec2(float(i), float(j)) + .5) * px; float k = 1. / (.02 + abs(lin(q) - z) / (.02 * z + .05)); s += texture2D(tAo, q).r * k; w += k; } s /= w; } else s = 1.;
        float lum = dot(c.rgb, vec3(.3, .6, .1)), o = mix(1., s, amount * (1. - .75 * smoothstep(.7, 1.6, lum)));   // lamps and lit windows keep their light
        c.rgb *= mix(vec3(o), vec3(pow(o, .86), pow(o, .94), o), .6); gl_FragColor = c;
      }` });
    this.quad = new FullScreenQuad(this.ao); this.camera = null;
  }
  setSize(w, h) { this.rt.setSize(w >> 1, h >> 1); this.ao.uniforms.px.value.set(2 / w, 2 / h); this.mix.uniforms.px.value.set(2 / w, 2 / h); }
  render(renderer, write, read) {
    const c = this.camera, A = this.ao.uniforms, M = this.mix.uniforms, t = Math.tan(c.fov * Math.PI / 360) / c.zoom;
    A.tDepth.value = M.tDepth.value = this.depth || read.depthTexture; A.near.value = M.near.value = c.near; A.far.value = M.far.value = c.far; A.view.value.set(t * c.aspect, t); A.radius.value = this.radius; M.tDiffuse.value = read.texture; M.amount.value = this.amount;
    this.quad.material = this.ao; renderer.setRenderTarget(this.rt); this.quad.render(renderer);
    this.quad.material = this.mix; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.ao.dispose(); this.mix.dispose(); this.quad.dispose(); }
}
