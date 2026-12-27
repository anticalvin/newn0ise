// The air between you and things: haze that lies low and thins with height, brighter toward the sun, and shafts of light where something stands in front of it.
// Works from the depth the scene pass already wrote. `air` is set by the world each frame: { sun: Vector3 (unit, toward it), light: [r,g,b], haze: [r,g,b], density (1/m at `floor`), floor (m), height (m), shafts (0..1) }.
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class AirPass extends Pass {
  constructor() {
    super(); this.air = null; this.depth = null; this.camera = null; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType });
    this.rays = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tDiffuse: { value: null }, at: { value: new THREE.Vector2() }, aspect: { value: 1 } }, vertexShader: VERT, fragmentShader: DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth, tDiffuse; uniform vec2 at; uniform float aspect;
      void main(){
        vec2 d = (at - vUv) * min(1., .55 / max(.001, length((at - vUv) * vec2(aspect, 1.)))); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0., w = 0.;
        for (int i = 0; i < 28; i++) { float t = (float(i) + j) / 28., k = 1. - t * .55; vec2 q = vUv + d * t; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) { s += .35 * k; w += k; continue; }
          s += k * float(n0sky(texture2D(tDepth, q).x)) * smoothstep(.25, 1.5, dot(texture2D(tDiffuse, q).rgb, vec3(.35, .5, .15))); w += k; }
        gl_FragColor = vec4(s / w, 0., 0., 1.);
      }` });
    this.lay = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tDiffuse: { value: null }, tRays: { value: this.rt.texture }, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 1 }, view: { value: new THREE.Vector2() }, turn: { value: new THREE.Matrix3() }, eye: { value: 0 }, sun: { value: new THREE.Vector3() }, light: { value: new THREE.Vector3() }, haze: { value: new THREE.Vector3() }, density: { value: 0 }, height: { value: 100 }, shafts: { value: 0 } }, vertexShader: VERT, fragmentShader: DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth, tDiffuse, tRays; uniform vec2 px, view; uniform float near, far, eye, density, height, shafts; uniform mat3 turn; uniform vec3 sun, light, haze;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); float z = texture2D(tDepth, vUv).x; bool sky = n0sky(z); float dist = n0metres(z, near, far);
        vec3 r = vec3((vUv * 2. - 1.) * view, -1.); float len = length(r); vec3 dir = turn * (r / len); float t = sky ? 9000. : min(dist * len, 9000.);
        float rise = dir.y * t / height, sum = density * t * exp(-clamp(eye / height, -3., 20.)) * (abs(rise) < .001 ? 1. : (1. - exp(-clamp(rise, -12., 40.))) / rise);   // the haze along the ray, exactly
        float a = (1. - exp(-min(sum, 8.))) * (sky ? .32 : 1.), mu = dot(dir, sun), g = .72, glow = (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5) * .16 + .22 * max(0., mu);
        float shaft = 0.; if (shafts > 0.) { shaft = (texture2D(tRays, vUv + vec2(px.x, px.y)).r + texture2D(tRays, vUv + vec2(-px.x, px.y)).r + texture2D(tRays, vUv + vec2(px.x, -px.y)).r + texture2D(tRays, vUv - px).r) * .25; }
        vec3 air = haze + light * glow * mix(1., .35 + shaft * 1.3, min(1., shafts * 1.6));
        c.rgb = mix(c.rgb, air, a); c.rgb += light * shaft * shafts * pow(max(0., mu), 5.) * (sky ? .05 : .26 * (1. - exp(-t / 140.))); gl_FragColor = c;
      }` });
    this.quad = new FullScreenQuad(this.lay); this.v = new THREE.Vector3();
  }
  setSize(w, h) { this.rt.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); this.lay.uniforms.px.value.set(1.5 / w, 1.5 / h); }
  render(renderer, write, read) {
    const c = this.camera, A = this.air, U = this.lay.uniforms, t = Math.tan(c.fov * Math.PI / 360) / c.zoom; let shafts = 0;
    if (A.shafts > 0) {   // where the sun is on the picture; nothing to do when it is behind you or far off the edge
      this.v.copy(A.sun).multiplyScalar(1000).add(c.getWorldPosition(new THREE.Vector3())); this.v.applyMatrix4(c.matrixWorldInverse); const front = -this.v.z;
      if (front > 50) { const x = this.v.x / front / (t * c.aspect), y = this.v.y / front / t, off = Math.max(Math.abs(x), Math.abs(y)); shafts = A.shafts * Math.max(0, Math.min(1, (1.9 - off) / .8)); if (shafts > .01) { const R = this.rays.uniforms; R.tDepth.value = this.depth || read.depthTexture; R.tDiffuse.value = read.texture; R.at.value.set(x * .5 + .5, y * .5 + .5); R.aspect.value = c.aspect; this.quad.material = this.rays; renderer.setRenderTarget(this.rt); this.quad.render(renderer); } else shafts = 0; }
    }
    U.tDepth.value = this.depth || read.depthTexture; U.tDiffuse.value = read.texture; U.near.value = c.near; U.far.value = c.far; U.view.value.set(t * c.aspect, t); U.turn.value.setFromMatrix4(c.matrixWorld); U.eye.value = c.matrixWorld.elements[13] - A.floor; U.sun.value.copy(A.sun); U.light.value.fromArray(A.light); U.haze.value.fromArray(A.haze); U.density.value = A.density; U.height.value = A.height; U.shafts.value = shafts;
    this.quad.material = this.lay; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.rays.dispose(); this.lay.dispose(); this.quad.dispose(); }
}
