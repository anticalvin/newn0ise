// Bring it to life: three components any object can carry. `motion` moves it over and over, `emitter` gives it particles, `sound` gives it a sound that loops.
// Records stay plain JSON. In Play, motion goes through the story world's kinematic bodies, so a sliding block pushes what is in its way and carries what stands on it.
// In the editor, particles show all the time and a movement plays once when it is chosen; the object itself is never moved by that.
import * as THREE from 'three';
import { Pool } from './fx.js';
import { stream } from './rng.js';
const RND = stream('core/life'), TAU = Math.PI * 2, D2R = Math.PI / 180;
export const MOTIONS = ['spin', 'slide', 'hover', 'swing', 'circle'];

// where a movement has got to after t seconds: an offset in the object's own directions and a turn in radians. Every kind starts and repeats at nothing moved.
export function motionAt(m, t) {
  const T = Math.max(.1, m.seconds), u = t / T, p = [0, 0, 0], r = [0, 0, 0], ax = { x: 0, y: 1, z: 2 }[m.axis] ?? 1;
  if (m.kind === 'spin') r[ax] = (u % 1) * TAU;
  else if (m.kind === 'swing') r[ax] = Math.sin(u * TAU) * m.degrees * D2R;
  else if (m.kind === 'hover') { p[1] = (1 - Math.cos(u * TAU)) / 2 * m.height; }
  else if (m.kind === 'circle') { const a = u * TAU; p[0] = (Math.cos(a) - 1) * m.radius; p[2] = Math.sin(a) * m.radius; }
  else if (m.kind === 'slide') {   // out, wait, back, wait
    const w = Math.max(0, m.pause), C = 2 * (T + w), c = ((t % C) + C) % C, k = c < T ? c / T : c < T + w ? 1 : c < 2 * T + w ? 1 - (c - T - w) / T : 0, e = k * k * (3 - 2 * k); for (let i = 0; i < 3; i++) p[i] = m.by[i] * e;
  }
  return { p, r };
}
export const cycleOf = m => m.kind === 'slide' ? 2 * (m.seconds + m.pause) : m.seconds;

// each look: how many a second, which pool, and one particle. s = the emitter's size, w = half the object's width
const R = () => RND() * 2 - 1;
export const LOOKS = {
  fire: { name: 'Fire', rate: 46, add: true, top: 1, one: (s, w) => [R() * w * .7, 0, R() * w * .7, R() * .25, 1.1 + RND() * 1.3, R() * .25, .45 + RND() * .5, .42 * s, 1, .42 + RND() * .25, .1, .7, -.25 * s, -.6] },
  smoke: { name: 'Smoke', rate: 9, top: 1, one: (s, w) => [R() * w * .5, 0, R() * w * .5, R() * .2, .8 + RND() * .5, R() * .2, 2.2 + RND() * 1.4, .6 * s, .3, .3, .31, .5, .75 * s, -.1] },
  steam: { name: 'Steam', rate: 14, top: 1, one: (s, w) => [R() * w * .4, 0, R() * w * .4, R() * .2, 1.2 + RND() * .7, R() * .2, 1 + RND() * .7, .35 * s, .9, .92, .94, .35, .6 * s, -.2] },
  sparks: { name: 'Sparks', rate: 26, add: true, top: 1, one: (s, w) => { const a = RND() * TAU, v = 1 + RND() * 2.4; return [R() * w * .2, 0, R() * w * .2, Math.cos(a) * v, 1.5 + RND() * 3, Math.sin(a) * v, .35 + RND() * .5, .075 * s, 1, .78, .42, 1, 0, 9]; } },
  fountain: { name: 'Fountain', rate: 90, top: 1, one: s => { const a = RND() * TAU, v = .5 + RND() * .7; return [0, 0, 0, Math.cos(a) * v * s, 5.2 * Math.sqrt(s), Math.sin(a) * v * s, 1.05 * Math.sqrt(s), .13 * s, .78, .88, .95, .75, .06, 9.8]; } },
  fireflies: { name: 'Fireflies', rate: 7, add: true, area: 1, one: (s, w) => [R() * (w + 1.6 * s), .2 + RND() * 1.8 * s, R() * (w + 1.6 * s), R() * .35, R() * .2, R() * .35, 2 + RND() * 2, .1, .95, .9, .45, 1, 0, 0] },
  magic: { name: 'Magic', rate: 30, add: true, area: 1, one: (s, w) => { const a = RND() * TAU, r = w + .35 * s; return [Math.cos(a) * r, 0, Math.sin(a) * r, -Math.sin(a) * .8, .7 + RND() * .7, Math.cos(a) * .8, 1 + RND() * .9, .12 * s, .72, .8, 1, 1, -.03, 0]; } },
  leaves: { name: 'Falling leaves', rate: 6, top: 1, one: (s, w) => [R() * (w + 1.5 * s), .2, R() * (w + 1.5 * s), R() * .7, -.5, R() * .7, 3.4, .15, .72, .45 + RND() * .2, .18, 1, 0, .25] },
  snow: { name: 'Snow', rate: 40, area: 1, one: (s, w) => [R() * (w + 4 * s), 5, R() * (w + 4 * s), R() * .3, -1.1, R() * .3, 4.2, .09, .96, .97, 1, 1, 0, 0] },
};
export const HUMS = { fire: 'Fire', water: 'Water', wind: 'Wind', hum: 'Electric hum', engine: 'Engine', crickets: 'Crickets' };

// a loop of sound made from numbers, four seconds long, with its end blended into its start
export function loopSamples(kind, rate, rnd = RND) {
  const n = Math.round(rate * 4), x = Math.round(rate * .25), a = new Float32Array(n + x), w = () => rnd() * 2 - 1; let b = 0, c = 0;
  if (kind === 'fire') { let pop = 0; for (let i = 0; i < a.length; i++) { b += (w() - b) * .02; if (rnd() < 9 / rate) pop = .5 + rnd() * .5; pop *= .9975; a[i] = b * 2.2 + w() * pop * pop * .5; } }
  else if (kind === 'water') for (let i = 0; i < a.length; i++) { b += (w() - b) * .18; c += (b - c) * .02; a[i] = (b - c) * (.7 + .3 * Math.sin(i / rate * TAU * 1.25)); }
  else if (kind === 'wind') for (let i = 0; i < a.length; i++) { const k = i / rate; b += (w() - b) * (.012 + .008 * Math.sin(k * TAU / 4)); a[i] = b * 5 * (.6 + .4 * Math.sin(k * TAU / 4 + 1)); }
  else if (kind === 'hum') for (let i = 0; i < a.length; i++) { const k = i / rate * TAU; a[i] = Math.sin(k * 50) * .5 + Math.sin(k * 100) * .35 + Math.sin(k * 150) * .12 + w() * .012; }
  else if (kind === 'engine') for (let i = 0; i < a.length; i++) { const k = i / rate; b += (w() - b) * .1; a[i] = ((k * 42 % 1) - .5) * .45 + Math.sin(k * TAU * 21) * .5 + b * .5; c += (a[i] - c) * .12; a[i] = c; }
  else for (let i = 0; i < a.length; i++) { const k = i / rate, chirp = k % .8, on = chirp < .32 && (chirp * 25 % 1) < .55; a[i] = on ? Math.sin(k * TAU * 4300) * .35 * Math.sin((chirp * 25 % 1) / .55 * Math.PI) : 0; }
  const out = a.slice(0, n); for (let i = 0; i < x; i++) { const k = i / x; out[i] = a[i] * k + a[n + i] * (1 - k); } let m = 0; for (const v of out) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < n; i++) out[i] *= .7 / m; return out;
}

const P = new THREE.Vector3(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), BOX = new THREE.Box3(), RIGHT = new THREE.Vector3();
export class LifeWorld {
  constructor(app) { this.a = app; this.t = 0; this.pools = null; this.owed = new Map(); this.sizes = new Map(); this.loops = new Map(); this.buffers = {}; this.movers = new Map(); this.off = new Map(); this.demo = null; this.ear = null; this.pre = h => this.move(h); }
  get E() { return this.a.entities; }
  get playing() { return !!this.a.lv?.rt; }
  // on or off: what the record says, unless a rule has changed it during Play
  isOn(id, c) { const v = this.off.get(id); return v === undefined ? c.on !== false : v; }
  power(id, on) { const r = this.E.recs.get(id); if (!r) return false; if (!['motion', 'emitter', 'sound'].some(k => r.components[k])) return false; this.off.set(id, on); return true; }

  // ---------- movement in Play (before each physics step) ----------
  begin() {
    this.demoEnd(); this.off.clear(); this.movers.clear(); this.t = 0; for (const r of this.E.recs.values()) if (r.components.motion) this.movers.set(r.id, { t: r.components.motion.offset * cycleOf(r.components.motion), home: null });
    if (this.movers.size && this.a.phys?.ready) this.a.phys.pre.push(this.pre); this.hooked = this.movers.size > 0 && !!this.a.phys?.ready;
  }
  end() { if (this.hooked) { const l = this.a.phys.pre, i = l.indexOf(this.pre); if (i >= 0) l.splice(i, 1); } this.hooked = false; this.movers.clear(); this.off.clear(); this.hush(); this.owed.clear(); }
  move(dt) {
    const S = this.a.lv?.rt?.rules?.story; if (!S) return;
    for (const [id, m] of this.movers) {
      const r = this.E.recs.get(id), c = r?.components.motion; if (!c || S.actorOf(id) || S.carOf(id)) { this.movers.delete(id); continue; } const h = S.hold(id); if (!h || h.hidden) continue;
      if (h.tween) { m.home = null; m.t = 0; continue; }   // a story step is moving it: go on from where that ends
      if (!m.home) { m.home = { p: h.o.position.clone(), q: h.o.quaternion.clone() }; }
      if (h.loose?.body) { if (!m.kin) { m.kin = true; h.loose.body.setBodyType(this.a.phys.R.RigidBodyType.KinematicPositionBased, true); } } else if (!h.body) S.embody(h);
      if (this.isOn(id, c)) m.t += dt; const at = motionAt(c, m.t); S.pose({ h, from: { p: m.home.p, q: m.home.q, s: h.o.scale }, end: { p: P.set(...at.p).applyQuaternion(m.home.q).add(m.home.p).clone(), q: turned(m.home.q, at.r), s: h.o.scale } }, 1);
    }
  }

  // ---------- once a frame, editing and playing ----------
  frame(dt) {
    if (this.a.play?.paused) { this.hush(); return; } this.t += dt; let emitters = 0; const cam = this.a.camera.position, play = this.playing;
    for (const r of this.E.recs.values()) {
      const e = r.components.emitter, s = r.components.sound; if (!e && !s) continue; const rt = this.E.rt.get(r.id), o = rt && (play && rt.liveObject || rt.object); if (!o) continue;
      const hid = play ? this.hidden(r.id, o) : r.visible === false; if (s) this.hear(r.id, s, o, (play && !hid && this.isOn(r.id, s)) || (!play && this.ear?.id === r.id && this.t < this.ear.until)); if (!e || hid || !this.isOn(r.id, e)) continue; o.getWorldPosition(P); const d = P.distanceTo(cam); if (d > 140 || ++emitters > 60) continue; this.spray(r.id, e, o, P, dt * (d > 60 ? .4 : 1));
    }
    for (const id of [...this.loops.keys()]) if (!this.E.recs.get(id)?.components.sound) this.silence(id); if (this.demo) this.demoStep(dt); if (this.pools) for (const p of this.pools) { p.u.uScale.value = this.a.renderer.domElement.height / (2 * Math.tan(this.a.camera.fov * Math.PI / 360)); p.update(dt); }
  }
  hidden(id, o) { const h = this.a.lv.rt.rules?.story?.live.get(id); if (h?.hidden) return true; if (this.a.lv.rt.comp?.gone.has(id)) return true; return this.E.recs.get(id).visible === false && !/^logic\./.test(this.E.recs.get(id).prefab); }
  // the top and half width of an object, measured once from its shape
  size(id, o) { let z = this.sizes.get(id); if (z && z.o === o) return z; o.updateWorldMatrix(true, true); BOX.setFromObject(o); const e = BOX.isEmpty() || /^logic\./.test(this.E.recs.get(id).prefab); z = { o, top: e ? 0 : Math.max(0, BOX.max.y - o.getWorldPosition(new THREE.Vector3()).y), w: e ? .18 : Math.min(6, (BOX.max.x - BOX.min.x + BOX.max.z - BOX.min.z) / 4) }; this.sizes.set(id, z); return z; }
  spray(id, e, o, at, dt) {
    const L = LOOKS[e.look]; if (!L) return; if (!this.pools) { this.pools = [new Pool(1400, true, 0, .35), new Pool(1400, false, 0, .35)]; for (const p of this.pools) { p.mesh.userData.life = true; this.a.scene.add(p.mesh); } }
    const z = this.size(id, o), pool = this.pools[L.add ? 0 : 1]; let n = (this.owed.get(id) || 0) + L.rate * e.amount * dt; const y = at.y + (L.top ? z.top : 0);
    for (; n >= 1; n--) { const q = L.one(e.size, z.w); pool.emit(at.x + q[0], y + q[1], at.z + q[2], q[3], q[4], q[5], q[6], q[7], q[8], q[9], q[10], q[11], q[12], q[13]); } this.owed.set(id, n);
  }

  // ---------- sound ----------
  hear(id, s, o, on) {
    const fx = this.a.fx; if (!on || !fx.sound || !fx.audio || fx.audio.state !== 'running') return this.silence(id); const c = fx.audio; let v = this.loops.get(id);
    if (v && v.kind !== s.kind) { this.silence(id); v = null; } o.getWorldPosition(P); const cam = this.a.camera, d = P.distanceTo(cam.position); if (d > s.reach) return this.silence(id);
    if (!v) { const b = this.buffers[s.kind] ||= (() => { const a = loopSamples(s.kind, c.sampleRate), x = c.createBuffer(1, a.length, c.sampleRate); x.copyToChannel(a, 0); return x; })(); const src = c.createBufferSource(), g = c.createGain(), pan = c.createStereoPanner(); src.buffer = b; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(pan); pan.connect(fx.out); src.start(0, RND() * 3); this.loops.set(id, v = { kind: s.kind, src, g, pan }); }
    const k = Math.max(0, 1 - d / s.reach); v.g.gain.setTargetAtTime(s.volume * k * k, c.currentTime, .08); RIGHT.set(1, 0, 0).applyQuaternion(cam.quaternion); v.pan.pan.setTargetAtTime(Math.max(-.9, Math.min(.9, P.sub(cam.position).dot(RIGHT) / Math.max(2, d))), c.currentTime, .08);
  }
  silence(id) { const v = this.loops.get(id); if (!v) return; this.loops.delete(id); v.g.gain.setTargetAtTime(0, v.src.context.currentTime, .05); v.src.stop(v.src.context.currentTime + .3); }
  hush() { for (const id of [...this.loops.keys()]) this.silence(id); }

  listen(id) { this.a.fx.unlock(); this.ear = { id, until: this.t + 2.5 }; }

  // ---------- one look at a movement in the editor ----------
  show(id) { this.demoEnd(); const c = this.E.recs.get(id)?.components.motion, o = this.E.rt.get(id)?.object; if (!c || !o || this.playing) return; this.demo = { id, c, o, t: 0, p: o.position.clone(), q: o.quaternion.clone(), end: Math.min(6, Math.max(1.2, cycleOf(c))) }; }
  demoStep(dt) { const d = this.demo; if (this.playing || this.E.rt.get(d.id)?.object !== d.o || this.a.editor?.dragging) return this.demoEnd(); d.t += dt; if (d.t >= d.end) return this.demoEnd(); const at = motionAt(d.c, d.t), k = Math.min(1, (d.end - d.t) / .25); d.o.position.copy(P.set(...at.p).applyQuaternion(d.q).multiplyScalar(k).add(d.p)); d.o.quaternion.copy(turned(d.q, k < 1 && d.c.kind !== 'spin' ? at.r.map(v => v * k) : at.r)); this.a.bump?.(); }
  demoEnd() { const d = this.demo; if (!d) return; this.demo = null; d.o.position.copy(d.p); d.o.quaternion.copy(d.q); d.o.updateMatrixWorld(true); this.a.bump?.(); }
}
const turned = (q, r) => q.clone().multiply(Q.setFromEuler(E3.set(r[0], r[1], r[2], 'YXZ')));
