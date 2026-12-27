// A portrait lens. When the camera is close to somebody, what is behind and in front of them goes soft, and bright points open into discs. `lens` is { focus: metres, amount: 0..1 }; off, it costs nothing.
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
/* how soft something is at `z` metres with the lens set at `focus`, 0..1. A sharp zone round the subject, so a whole head is in focus */
export const soft = (z, focus) => { const d = Math.abs(1 / focus - 1 / z) * focus, k = Math.max(0, d - .16) / .84; return Math.min(1, k * 1.25); };
export class LensPass extends Pass {
  constructor() {
    super(); this.lens = null; this.camera = null; this.depth = null;
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tDiffuse: { value: null }, near: { value: 1 }, far: { value: 1 }, focus: { value: 2 }, size: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth, tDiffuse; uniform float near, far, focus; uniform vec2 size;
      float metres(vec2 q){ float z = texture2D(tDepth, q).x; return n0sky(z) ? 9000. : n0metres(z, near, far); }
      float soft(float m){ return min(1., max(0., abs(1. / focus - 1. / m) * focus - .16) / .84 * 1.25); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float my = metres(vUv), me = soft(my), turn = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); vec3 s = c.rgb; float w = 1.;
        for (int i = 0; i < 28; i++) { float r = sqrt((float(i) + .5) / 28.), a = float(i) * 2.39996 + turn * .35; vec2 q = vUv + vec2(cos(a), sin(a)) * r * size; float m = metres(q), k = soft(m); if (m > my * 1.04) k = min(k, me);
          float reach = smoothstep(r - .12, r + .06, k); vec3 t = min(texture2D(tDiffuse, q).rgb, vec3(6.)); reach *= 1. + .7 * smoothstep(.8, 4., dot(t, vec3(.33)));   // a sharp face does not bleed into the soft street behind it
          s += t * reach; w += reach; }
        c.rgb = s / w; gl_FragColor = c;
      }` });
    this.quad = new FullScreenQuad(this.mat);
  }
  render(renderer, write, read) { const c = this.camera, U = this.mat.uniforms, L = this.lens; U.tDepth.value = this.depth; U.tDiffuse.value = read.texture; U.near.value = c.near; U.far.value = c.far; U.focus.value = L.focus; U.size.value.set(.0105 * L.amount / c.aspect, .0105 * L.amount); renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer); }
  dispose() { this.mat.dispose(); this.quad.dispose(); }
}
