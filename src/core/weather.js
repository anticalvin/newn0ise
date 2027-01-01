// Weather: one shared state (rain 0..1, surface wetness 0..1) for every project. Rain falls as thin ribbons around the camera drawn by one shader (no per-drop objects),
// wetness rises while it rains and dries slowly, and wet surfaces are patched into the shared FIRST LIGHT materials: up-facing surfaces get glossier and darker.
// Cars read `wet` for grip (vehicle.js), and rain gets a recorded loop (with procedural fallback) through Core's audio bus. Honest limit: no puddle geometry and no screen-space reflections;
// wet roads reflect the sky environment and the lamp highlights, which is what a forward renderer can do cheaply.
import * as THREE from 'three';
import { clamp } from './util.js';
import { stream } from './rng.js';
import { suiteShelter, storeShelter, rainBed } from './city/audiomap.js';
import { RecordedLoop, RECORDINGS, cabinWeather } from './city/recorded-loop.js';
const RND = stream('core/weather');

const N = 3400;
export class Weather {
  constructor(app) {
    this.a = app; this.rain = 0; this.target = 0; this.wet = 0; this.uWet = { value: 0 }; this.uTime = { value: 0 }; this.uRain = { value: 0 }; this.uCam = { value: new THREE.Vector3() }; this.noise = null;
    const pos = new Float32Array(N * 4 * 4), ix = new Uint32Array(N * 6); for (let i = 0; i < N; i++) { const r = 1.2 + 21 * Math.sqrt(RND()), a = RND() * 6.283, y = RND() * 28; for (let k = 0; k < 4; k++) pos.set([Math.cos(a) * r, y, Math.sin(a) * r, k], (i * 4 + k) * 4); ix.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3)); g.setAttribute('aDrop', new THREE.BufferAttribute(pos, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
    // each drop is a thin upright ribbon turned to the camera, slanted by the wind; world-anchored so walking through rain does not drag it along
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { uTime: this.uTime, uRain: this.uRain, uCam: this.uCam, uWindy: { value: 0.3 }, uLit: { value: 1 } },
      vertexShader: `attribute vec4 aDrop; uniform float uTime, uWindy; uniform vec3 uCam; varying float vA; varying float vX; void main(){ float up = floor(aDrop.w * .5 + .01), side = mod(aDrop.w, 2.) * 2. - 1.; vec3 p = vec3(mod(aDrop.x - uCam.x + 22., 44.) - 22., mod(aDrop.y - uTime * 15. - uCam.y, 26.) - 9., mod(aDrop.z - uCam.z + 22., 44.) - 22.); float d = length(p.xz); vec3 slant = vec3(.10 + .34 * uWindy, 1., .05 + .12 * uWindy); p.xz += slant.xz * p.y * .5; vec3 right = normalize(vec3(-p.z, 0., p.x) + 1e-4); p += right * side * (.0045 + d * .00075) + slant * up * (.34 + .02 * d); vA = smoothstep(.6, 2.2, d) * (1. - smoothstep(13., 22., d)); vX = up; gl_Position = projectionMatrix * viewMatrix * vec4(uCam + p, 1.); }`,
      fragmentShader: `uniform float uRain, uLit; varying float vA, vX; void main(){ gl_FragColor = vec4(vec3(.80,.86,.94) * uLit, vA * (.12 + .30 * uRain) * (1. - .55 * vX)); }` });
    this.lines = new THREE.Mesh(g, m); this.lines.frustumCulled = false; this.lines.renderOrder = 50; this.lines.visible = false; app.scene.add(this.lines);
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
    this.uTime.value += dt; this.uRain.value = this.rain; { const u = this.lines.material.uniforms, E = this.a.env; u.uWindy.value = E?.p.wind ?? .3; u.uLit.value = .28 + .72 * (E?.day ?? 1); } this.uCam.value.copy(camera.position); this.lines.visible = this.rain > 0.02; this.lines.geometry.setDrawRange(0, Math.floor(N * Math.min(1, this.rain * 1.1)) * 6);
    this.bed();
  }
  // A recorded rain bed whose level follows the same shelter and weather rules.
  bed() {
    const fx = this.a.fx, c = fx && fx.audio; if (!c) return;
    const geo = this.a.geo?.active ? this.a.geo : null;
    const cabin = cabinWeather(!!(geo?.driving || this.a.driving?.driven));
    const volume = rainBed(this.rain, Math.max(suiteShelter(geo), storeShelter(geo)), fx.sound !== false) * cabin;
    if (c.state !== 'running' || fx.sound === false) { this.noise?.g.gain.setTargetAtTime(0, c.currentTime, 0.12); this.recorded?.mute(); return; }
    if (!this.noise) { const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = RND() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.5; const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(fx.out); s.start(); this.noise = { s, f, g }; this.recorded ||= new RecordedLoop(RECORDINGS.rain, 1.65); }
    this.noise.g.gain.setTargetAtTime(this.recorded ? this.recorded.mix(c, fx.out, volume, 1, .2) : volume, c.currentTime, 0.2);
  }
  dispose() { this.a.scene.remove(this.lines); this.lines.geometry.dispose(); this.lines.material.dispose(); this.recorded?.drop(); if (this.noise?.s) { this.noise.s.stop(); this.noise.s.disconnect(); this.noise.f.disconnect(); this.noise.g.disconnect(); } this.noise = null; }
}
