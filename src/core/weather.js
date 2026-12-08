// Weather: one shared state (rain 0..1, surface wetness 0..1) for every project. Rain falls as camera-attached streaks drawn by one shader (no per-drop objects),
// wetness rises while it rains and dries slowly, and wet surfaces are patched into the shared FIRST LIGHT materials: up-facing surfaces get glossier and darker.
// Cars read `wet` for grip (vehicle.js), and rain gets a looped noise bed through Core's audio bus. Honest limit: no puddle geometry and no screen-space reflections;
// wet roads reflect the sky environment and the lamp highlights, which is what a forward renderer can do cheaply.
import * as THREE from 'three';
import { clamp } from './util.js';
import { stream } from './rng.js';
const RND = stream('core/weather');

const N = 2600;
export class Weather {
  constructor(app) {
    this.a = app; this.rain = 0; this.target = 0; this.wet = 0; this.uWet = { value: 0 }; this.uTime = { value: 0 }; this.uRain = { value: 0 }; this.uCam = { value: new THREE.Vector3() }; this.noise = null;
    const pos = new Float32Array(N * 2 * 4); for (let i = 0; i < N; i++) { const x = (RND() - 0.5) * 34, z = (RND() - 0.5) * 34, y = RND() * 28; for (let k = 0; k < 2; k++) pos.set([x, y, z, k], (i * 2 + k) * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3)); g.setAttribute('aDrop', new THREE.BufferAttribute(pos, 4)); g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uTime: this.uTime, uRain: this.uRain, uCam: this.uCam },
      vertexShader: `attribute vec4 aDrop; uniform float uTime; uniform vec3 uCam; varying float vA; void main(){ float y = mod(aDrop.y - uTime*17.0, 28.0); vec3 p = uCam + vec3(aDrop.x, y - 9.0, aDrop.z); p += vec3(0.7,0.0,0.25)*(y*0.03) * 0.0; p += aDrop.w * vec3(0.05, 0.62, 0.02); vA = 1.0 - aDrop.w*0.65; gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0); }`,
      fragmentShader: `uniform float uRain; varying float vA; void main(){ gl_FragColor = vec4(0.72,0.8,0.95, vA*0.32*uRain); }` });
    this.lines = new THREE.LineSegments(g, m); this.lines.frustumCulled = false; this.lines.renderOrder = 50; this.lines.visible = false; app.scene.add(this.lines);
  }
  set(rain) { this.target = clamp(+rain || 0, 0, 1); return this.target; }
  // wet surfaces: chain onto each material's own onBeforeCompile (the FIRST LIGHT materials use it for world-space texturing)
  patchMaterials(mats) {
    for (const m of Object.values(mats)) {
      if (m.userData.wetPatched) continue; m.userData.wetPatched = true; const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '', self = this;
      m.onBeforeCompile = function (sh, r) {
        if (prev) prev.call(this, sh, r); sh.uniforms.uWet = self.uWet;
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uWet;\nvoid main() {').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 wN = inverseTransformDirection(normal, viewMatrix); float wm = smoothstep(0.55, 0.9, wN.y) * uWet; roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.10), wm); diffuseColor.rgb *= mix(1.0, 0.6, wm); }');
      };
      m.customProgramCacheKey = () => key() + '|wet'; m.needsUpdate = true;
    }
  }
  update(dt, camera) {
    this.rain += (this.target - this.rain) * Math.min(1, dt * 0.5);
    this.wet = clamp(this.wet + (this.rain > 0.05 ? this.rain * dt * 0.06 : -dt * 0.004), 0, 1); this.uWet.value = this.wet;
    this.uTime.value += dt; this.uRain.value = this.rain; this.uCam.value.copy(camera.position); this.lines.visible = this.rain > 0.02; this.lines.geometry.setDrawRange(0, Math.floor(N * this.rain * this.rain) * 2 || 0);
    this.bed();
  }
  // a looped, filtered noise bed whose level follows the rain
  bed() {
    const fx = this.a.fx, c = fx && fx.audio; if (!c || c.state !== 'running') return;
    if (!this.noise) { const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = RND() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.5; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(fx.out); s.start(); this.noise = { g }; }
    this.noise.g.gain.setTargetAtTime(this.rain * this.rain * 0.09, c.currentTime, 0.4);
  }
  dispose() { this.a.scene.remove(this.lines); this.lines.geometry.dispose(); this.lines.material.dispose(); }
}
