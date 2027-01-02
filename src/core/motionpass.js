// Motion blur that knows what moved. Every pixel is taken back to where it stood in the picture before, through the depth and the camera, and smeared along that line for as long as a shutter stays open.
// Things that move on their own are boxes ({ key, m: Matrix4 of the thing, c: centre, h: half sizes }, both in its own metres): a pixel inside one goes back with that thing instead of with the street, so the car you follow stays sharp
// while the road streams under it, and a car coming the other way smears twice as far. No buffer of old pictures: nothing ghosts.
import { DEPTH_GLSL } from './depth.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export const MAX_MOVERS = 10, SHUTTER = 1 / 55, REACH = .035;   // seconds the shutter is open; longest smear each way, as a share of the picture's height
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/* how much of one frame's movement the open shutter sees. A slow frame holds more movement than the eye would call a blur, so it takes less of it */
export const shutterShare = dt => dt > 0 ? Math.min(1, SHUTTER / dt) : 0;
/* a cut, a teleport or a long stop is not movement */
export const isCut = (metres, turn, dt) => !(dt > 0) || dt > .25 || metres > Math.max(3, 95 * dt) || turn < Math.cos(Math.max(.25, 9 * dt));
export class MotionPass extends Pass {
  constructor() {
    super(); this.motion = null; this.camera = null; this.depth = null; this.was = null; this.boxes = new Map(); this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const mats = () => Array.from({ length: MAX_MOVERS }, () => new THREE.Matrix4());
    this.find = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, near: { value: 1 }, far: { value: 1 }, view: { value: new THREE.Vector2() }, back: { value: new THREE.Matrix4() }, n: { value: 0 }, inBox: { value: mats() }, boxBack: { value: mats() }, half3: { value: Array.from({ length: MAX_MOVERS }, () => new THREE.Vector3()) }, k: { value: 0 }, aspect: { value: 1 } }, vertexShader: VERT, fragmentShader: DEPTH_GLSL + `varying vec2 vUv; uniform sampler2D tDepth; uniform float near, far, k, aspect; uniform vec2 view; uniform mat4 back, inBox[${MAX_MOVERS}], boxBack[${MAX_MOVERS}]; uniform vec3 half3[${MAX_MOVERS}]; uniform int n;
      void main(){
        float z = texture2D(tDepth, vUv).x, d = n0sky(z) ? 9000. : n0metres(z, near, far); vec4 p = vec4((vUv * 2. - 1.) * view * d, -d, 1.), q = back * p; float own = 0.;
        if (d < 140.) for (int i = 0; i < ${MAX_MOVERS}; i++) { if (i >= n) break; vec3 b = (inBox[i] * p).xyz; if (all(lessThan(abs(b), half3[i]))) { q = boxBack[i] * vec4(b, 1.); own = 1.; break; } }
        vec2 v = q.w > .05 ? (vUv - (q.xy / q.w * .5 + .5)) * k : vec2(0.); v.x *= aspect; float l = length(v); if (l > ${REACH.toFixed(3)}) v *= ${REACH.toFixed(3)} / l; v.x /= aspect;
        gl_FragColor = vec4(v, min(d, 9000.), own);
      }` });
    this.lay = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: null }, tMove: { value: this.rt.texture }, size: { value: new THREE.Vector2() } }, vertexShader: VERT, fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse, tMove; uniform vec2 size;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv), m = texture2D(tMove, vUv); float mine = length(m.xy * size); gl_FragColor = c; if (mine < .6) return;
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; vec3 s = min(c.rgb, vec3(12.)); float w = 1.;
        for (int i = 0; i < 10; i++) { float t = (float(i) + .5 + j) / 10. * 2. - 1.; vec2 q = vUv + m.xy * t; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue; vec4 o = texture2D(tMove, q);
          float still = length(o.xy * size), behind = smoothstep(-.06, .02, (o.z - m.z) / m.z), also = smoothstep(mine * .25, mine * .7, still), a = max(behind * step(abs(o.w - m.w), .5), also);   /* what stands still in front of the street never bleeds into it */
          s += min(texture2D(tDiffuse, q).rgb, vec3(12.)) * a; w += a; }
        c.rgb = s / w; gl_FragColor = c;
      }` });
    this.quad = new FullScreenQuad(this.lay); this.M = new THREE.Matrix4(); this.S = new THREE.Matrix4(); this.C = new THREE.Matrix4();
  }
  forget() { this.was = null; this.boxes.clear(); }
  setSize(w, h) { this.rt.setSize(w, h); this.lay.uniforms.size.value.set(w, h); }
  /* works out this frame's movement; false when there is nothing to smear */
  step() {
    const c = this.camera, m = this.motion, e = c.matrixWorld.elements, o = m.origin || { x: 0, z: 0 }, W = this.was; if (m.frame !== undefined && W?.frame === m.frame) return this.moving; const U = this.find.uniforms, now = { frame: m.frame, ox: o.x, oz: o.z, x: e[12], y: e[13], z: e[14], f: [e[8], e[9], e[10]], vp: new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse) }, sx = W ? o.x - W.ox : 0, sz = W ? o.z - W.oz : 0;
    const go = !!W && !isCut(Math.hypot(now.x + sx - W.x, now.y - W.y, now.z + sz - W.z), now.f[0] * W.f[0] + now.f[1] * W.f[1] + now.f[2] * W.f[2], m.dt); let n = 0; const kept = new Map();
    if (go) { this.S.makeTranslation(sx, 0, sz); U.back.value.copy(W.vp).multiply(this.S).multiply(c.matrixWorld); U.k.value = shutterShare(m.dt) * .5 * (m.amount ?? 1); }
    for (const b of m.boxes || []) { if (n >= MAX_MOVERS) break; const at = new THREE.Matrix4().multiplyMatrices(b.m, this.C.makeTranslation(...b.c)); const old = this.boxes.get(b.key); kept.set(b.key, { m: at, ox: o.x, oz: o.z });
      if (!go || !old) continue; const q = old.m.elements, a = at.elements; if (Math.hypot(a[12] + o.x - q[12] - old.ox, a[13] - q[13], a[14] + o.z - q[14] - old.oz) > Math.max(3, 95 * m.dt)) continue;
      U.inBox.value[n].copy(at).invert().multiply(c.matrixWorld); U.boxBack.value[n].copy(W.vp).multiply(this.S.makeTranslation(old.ox - W.ox, 0, old.oz - W.oz)).multiply(old.m); U.half3.value[n].set(...b.h); n++; }
    U.n.value = n; this.boxes = kept; this.was = now; return this.moving = go;
  }
  render(renderer, write, read) {
    const c = this.camera, U = this.find.uniforms, t = Math.tan(c.fov * Math.PI / 360) / c.zoom, go = this.step(); this.lay.uniforms.tDiffuse.value = read.texture;
    if (go) { U.tDepth.value = this.depth; U.near.value = c.near; U.far.value = c.far; U.view.value.set(t * c.aspect, t); U.aspect.value = c.aspect; this.quad.material = this.find; } else { U.k.value = 0; U.n.value = 0; U.tDepth.value = this.depth; this.quad.material = this.find; }
    renderer.setRenderTarget(this.rt); this.quad.render(renderer); this.quad.material = this.lay; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.find.dispose(); this.lay.dispose(); this.quad.dispose(); }
}
