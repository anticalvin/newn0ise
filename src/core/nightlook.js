import { practicalScatter, fogSettings } from './atmosphere-profile.js';
// Night look: a small set of switches that make any Core scene read as a lit night street instead of a dark one. It adds nothing to the world, it tunes what is
// already there each frame: an environment-light floor so paint, glass and wet roads still reflect something, bloom for emissive lamps, windows and signs,
// headlights switched on for every car after dusk, and a visible beam in the rain (a soft additive cone per headlamp, brighter when it rains). Off by default;
// `look.set {night:true}` turns it on, so Blank level and every other project are unchanged.
import * as THREE from 'three';
import { clamp } from './util.js';

const coneMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uI: { value: 0 }, uC: { value: new THREE.Color(0.8, 0.88, 1) } },
  vertexShader: 'varying float vL; varying float vE; void main(){ vL = clamp((position.y + 0.5), 0.0, 1.0); vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vE = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float uI; uniform vec3 uC; varying float vL; varying float vE; void main(){ float a = (1.0 - vL) * (1.0 - vL) * pow(vE, 1.5) * uI; gl_FragColor = vec4(uC * a, a); }' });

export class NightLook {
  constructor(app) { this.a = app; this.on = false; this.o = { floor: 0.3, hemi: 0.5, bloom: 0.55, threshold: 0.86 }; this.cones = new Map(); this.mat = null; }
  set(o = {}) {
    if (o.night != null) this.on = !!o.night; for (const k of ['floor', 'hemi', 'bloom', 'threshold']) if (o[k] != null) this.o[k] = +o[k];
    const P = this.a.post; if (P) P.set(this.on ? { on: true, strength: this.o.bloom, threshold: this.o.threshold, radius: 0.55 } : { on: false });
    return { ok: true, msg: this.on ? 'Night look on' : 'Night look off', look: { night: this.on, ...this.o } };
  }
  // a tiny scene of dark sky, a warm horizon glow and a few neon strips, baked once to a PMREM map so paint, glass and wet asphalt reflect a city and not a void
  envMap() {
    if (this.tex) return this.tex; const A = this.a, sc = new THREE.Scene(), em = (c, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide, fog: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 top = vec3(0.012,0.02,0.045), mid = vec3(0.07,0.06,0.09), hor = vec3(0.30,0.16,0.09); vec3 c = mix(hor, mid, smoothstep(0.0,0.25,h)); c = mix(c, top, smoothstep(0.2,0.9,h)); c = mix(vec3(0.02,0.02,0.025), c, smoothstep(-0.25,0.02,h)); gl_FragColor = vec4(c,1.0); }' })); sc.add(sky);
    const strips = [[0xff3d8b, 3.5, [30, 6, -20], 14, 1.2], [0x2fd3ff, 3.2, [-28, 9, -12], 16, 1.1], [0xffc27d, 4, [4, 12, 35], 10, 1.4], [0xffe9c2, 5, [-10, 20, 28], 6, 0.8], [0x7a5cff, 2.6, [22, 4, 24], 12, 1.0]];
    for (const [c, i, p, w, h] of strips) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), em(c, i)); m.position.set(...p); m.lookAt(0, 2, 0); sc.add(m); }
    this.tex = A.env.pmrem.fromScene(sc, 0.04).texture; sky.geometry.dispose(); sky.material.dispose(); return this.tex;
  }
  cone(car) {
    let g = this.cones.get(car); if (g) return g; if (!this.mat) this.mat = coneMat();
    g = new THREE.Group(); const geo = new THREE.ConeGeometry(2.6, 15, 24, 1, true); geo.translate(0, -7.5, 0); geo.rotateX(-Math.PI / 2 + 0.07);   // apex at the lamp, opening forward (+z), slightly down
    geo.translate(0, 0, 0); const sc = new THREE.Mesh(geo, this.mat.clone()); sc.renderOrder = 5; sc.frustumCulled = false;
    for (const sx of [-1, 1]) { const m = sc.clone(); m.material = sc.material.clone(); m.position.set(sx * car.p.W * 0.33, -0.8 + car.p.belt - 0.18, car.p.L / 2); m.scale.set(0.55, 0.55, 0.55 * 1.2); g.add(m); }
    car.mesh.add(g); this.cones.set(car, g); return g;
  }
  update(dt) {
    const A = this.a, lp = A.lightpool, night = lp ? lp.night : 0, k = this.on ? night : 0, wet = A.weather ? A.weather.rain : 0;
    if (this.on) { const S = A.scene; if (k > 0.5 && A.env && A.env.pmrem) { S.environment = this.envMap(); S.environmentIntensity = Math.max(S.environmentIntensity, this.o.floor * k * 1.4); } else S.environmentIntensity = Math.max(S.environmentIntensity, this.o.floor * k); if (A.env) A.env.hemi.intensity = Math.max(A.env.hemi.intensity, this.o.hemi * k * 0.6 + 0.25); }
    const cars = A.lv && A.lv.rt ? A.lv.rt.cars : []; const seen = new Set();
    for (const c of cars) { seen.add(c); if (!this.on) { const g = this.cones.get(c); if (g) g.visible = false; continue; } if (c.autoLights !== false) c.headOn = night > 0.5;
      const g = this.cone(c); g.visible = c.headOn; if (c.headOn) g.children.forEach(m => { m.material.uniforms.uI.value = 0.035 + .45*practicalScatter(1,fogSettings(this.a.env?.p).fogAmount,wet); }); }
    for (const [c, g] of this.cones) if (!seen.has(c)) { c.mesh && c.mesh.remove(g); g.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); this.cones.delete(c); }
    void dt; void clamp;
  }
}
