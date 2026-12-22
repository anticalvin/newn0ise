// Light pool: a city has hundreds of lamps and a handful of cars with headlights, but a forward renderer can afford only a few real lights. The pool keeps a small
// fixed set of PointLights and SpotLights and hands them to whatever is nearest the camera each fraction of a second. Every lamp head is still drawn emissive, so
// distant lamps look lit; the real light follows you. At night it also lifts the emissive windows and lamp heads of the shared materials.
// Sources: any entity runtime with `lights()` (district.streetline), and every Car (headlights; only the car nearest the camera gets a shadow-casting beam).
import * as THREE from 'three';

const PLACED = 8;   // point lights placed in a level that may be lit at once: every lit surface pays for every one of them, near or far

const V = new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class LightPool {
  // lights stay visible at intensity 0: three compiles a new program for EVERY material each time the number of visible lights changes (a 100-250 ms hitch at dusk)
  constructor(app, { points = 6, spots = 2 } = {}) {
    this.a = app; this.cars = new Set(); this.points = []; this.spots = []; this.src = []; this.t = 0; this.scan = 0; this.night = 0; this.placed = []; this.lit = [];
    for (let i = 0; i < points; i++) { const l = new THREE.PointLight(0xffc27d, 0, 26, 1.6); l.visible = true; app.scene.add(l); this.points.push(l); }
    for (let i = 0; i < spots; i++) { const l = new THREE.SpotLight(0xdfeaff, 0, 55, 0.5, 0.75, 1.3); l.visible = true; l.target = new THREE.Object3D(); app.scene.add(l, l.target); if (i === 0) { l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.6; l.shadow.camera.far = 40; l.shadow.bias = -0.0004; } this.spots.push(l); }
  }
  addCar(c) { this.cars.add(c); } removeCar(c) { this.cars.delete(c); }
  // collect lamp positions from entity runtimes (cheap enough once a second)
  rescan() {
    const E = this.a.entities, out = []; if (!E) return; E.rt.forEach((rt, id) => { if (rt.lights) { const rec = E.recs.get(id); if (rec && rec.visible === false) return; for (const v of rt.lights()) out.push(v); } }); this.src = out;
  }
  // Lamps placed in a level (light.point). Up to eight simply stay on. With more, the eight nearest the camera are lit and the rest wait, hidden:
  // the number of visible lights never changes while you move (no recompiling), and one lamp fades out before another takes its place.
  placedLamps(dt, camera) {
    const E = this.a.entities; if (!E) return;
    if ((this.placedT = (this.placedT ?? 0) - dt) <= 0) {
      this.placedT = 0.2; const all = this.placed = []; E.rt.forEach((rt, id) => { if (E.recs.get(id)?.prefab !== 'light.point' || E.recs.get(id).visible === false) return; rt.object?.traverse(c => { if (c.userData.placed != null) all.push(c); }); });
      if (all.length <= PLACED) { for (const l of all) { l.visible = true; l.intensity = l.userData.placed; } this.lit = []; this.want = null; return; }
      const cam = camera.position, near = all.map(l => [l.getWorldPosition(V).distanceTo(cam) - (this.lit.includes(l) ? 2 : 0), l]).sort((a, b) => a[0] - b[0]).slice(0, PLACED).map(x => x[1]);
      const fresh = !this.want; this.want = new Set(near); this.lit = this.lit.filter(l => all.includes(l)); if (fresh || !this.lit.length) this.lit = [...near];
      for (const l of near) if (this.lit.length < PLACED && !this.lit.includes(l)) { this.lit.push(l); l.userData.gain = 0; }
      for (const l of all) { l.visible = this.lit.includes(l); if (fresh) l.userData.gain = 1; }
    }
    if (!this.want) return;
    for (let i = 0; i < this.lit.length; i++) {
      const l = this.lit[i], on = this.want.has(l); let g = clamp((l.userData.gain ?? 1) + (on ? dt : -dt) * 3, 0, 1);
      if (!on && g <= 0) { const next = [...this.want].find(x => !this.lit.includes(x)); if (next) { l.visible = false; l.userData.gain = 0; next.visible = true; next.userData.gain = 0; next.intensity = 0; this.lit[i] = next; continue; } }
      l.userData.gain = g; l.intensity = l.userData.placed * g;
    }
  }
  update(dt, camera) {
    this.placedLamps(dt, camera);
    const A = this.a, env = A.env, day = env ? env.day : 1; this.night += ((day < 0.35 ? 1 : 0) - this.night) * Math.min(1, dt * 0.8); const night = this.night;
    // night look of the shared materials: lit windows and lamp heads
    const m = A.flMats; if (m) { if (m.windowlit) m.windowlit.emissiveIntensity = 0.12 + night * 1.5; if (m.lamp) m.lamp.emissiveIntensity = 0.35 + night * 3.2; if (m.window) m.window.emissiveIntensity = night * 0.12; }
    this.t -= dt; if (this.t > 0) { this.fade(night); return; } this.t = 0.2; if (--this.scan <= 0) { this.scan = 5; this.rescan(); }
    // nearest street lamps to the camera get the real lights
    const cam = camera.position, near = this.src.map(v => [v.distanceToSquared(cam), v]).sort((a, b) => a[0] - b[0]);
    this.points.forEach((l, i) => { const s = near[i]; if (s && s[0] < 80 * 80 && night > 0.05) { l.position.copy(s[1]); l.visible = true; l.userData.on = true; } else l.userData.on = false; });
    // headlights: player's car first, then the nearest cars with their lights on
    const cars = [...this.cars].filter(c => c.headOn || (c.driven && day < .36)).map(c => [c.driven ? -1 : c.pos.distanceToSquared(cam), c]).sort((a, b) => a[0] - b[0]);
    this.spots.forEach((l, i) => { const s = cars[i]; if (s && s[0] < 120 * 120) { l.userData.car = s[1]; l.visible = true; l.userData.on = true; l.castShadow = i === 0 && night > 0.3; } else { l.userData.on = false; l.userData.car = null; } });
    this.fade(night);
  }
  fade(night) {
    for (const l of this.points) { const want = l.userData.on ? 60 * night : 0; l.intensity += (want - l.intensity) * 0.2; if (l.intensity < 0.5 && !l.userData.on) l.intensity = 0; }
    for (const l of this.spots) {
      const c = l.userData.car, want = l.userData.on && c ? 650 : 0; l.intensity += (want - l.intensity) * 0.2; if (l.intensity < 1 && !l.userData.on) { l.intensity = 0; l.castShadow = false; }   // an idle spot must not keep rendering its shadow map
      if (c) { const p = c.anchor('headL').add(c.anchor('headR')).multiplyScalar(0.5); l.position.copy(p); const f = new THREE.Vector3(0, -0.04, 1).applyQuaternion(c.cq); l.target.position.copy(p).addScaledVector(f, 14); l.target.updateMatrixWorld(); }
    }
  }
  dispose() { for (const l of [...this.points, ...this.spots]) { this.a.scene.remove(l); l.dispose && l.dispose(); } }
}
