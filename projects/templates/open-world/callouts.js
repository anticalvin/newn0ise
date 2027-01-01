// The people and things a shift is about (work.js): somebody to talk to at every stop, somebody lying on the pavement, a car that will not start.
// They are there before you arrive, they do something about what you did (get up, climb in, drive off), and they only go when you are not looking at them.
import * as THREE from 'three';
import { dress, lookOf } from './looks.js';
import { palette } from './rig.js';
import { cast } from './faces.js';
import { lying } from './rescue.js';
import { kerbOf, laneKerb } from './lives.js';
import { pickClass } from '../../../src/core/vehclasses.js';

/* what each step needs on the spot: `stand` a person, `hurt` somebody on the ground, `broken` a car and its driver, `car` a parked car */
export const SCENES = ['stand', 'hurt', 'broken', 'car'];
export const GONE = 58, FAR = 130;
/* may this one be put away? done: finished with, d: metres from you, seen: on the screen */
export const putAway = (done, d, seen) => d > FAR || done && d > GONE && !seen;
const SAY = { hurt: ['“Thought nobody was coming.”', '“I can walk. I think I can walk.”', '“Tell my sister I am fine.”'], broken: ['“You are a magician.”', '“It was the battery? It was the battery.”', '“She has never done this before. Today.”'] };
const wave = c => { const t = performance.now() / 1000; c.armR.up.rotation.set(-2.7, 0, -.2 + Math.sin(t * 5) * .28); c.armR.lo.rotation.set(-.3, 0, 0); };
export class Callouts {
  constructor(work) { this.k = work; this.l = work.l; this.w = work.w; this.men = []; this.cars = []; this.later = []; this.n = 0; this.at = null; this.stats = { men: 0, cars: 0, aboard: 0, off: 0 }; this.g = new THREE.Group(); this.g.name = 'callouts'; this.v = new THREE.Vector3(); }
  man(x, z, yaw, mode, who, tag) {
    const w = this.w, id = who || 'call' + (this.k.on?.seed || 0) + '_' + ++this.n, [X, Z] = this.l.room(x, z, { x, z }), o = { x: X, z: Z }, ac = w.a.combat.add('civilian', o.x - w.origin.x, o.z - w.origin.z, yaw, { y: w.pavement(o.x, o.z, w.groundAt(o.x, o.z)), palette: palette(id) }); ac.brain = null; ac.noRespawn = ac.civilian = true; ac.name = 'Somebody'; this.l.floor(ac); if (tag) { ac.lookTag = tag; cast(ac, w.wardrobe, id, '', tag); } dress(ac, { ...lookOf(id, { hour: w.a.env.p.time }), ...(tag ? { bag: null, hat: tag === 'law' ? 'cap' : null, ...(tag === 'law' ? { hue: .0155, hatCol: null } : null) } : null) });
    const m = { ac, mode, done: false, t: 0, to: null }; if (mode === 'hurt') ac.character.poser = m.pose = c => lying(c); else if (mode === 'broken') ac.character.poser = m.pose = wave; this.men.push(m); this.stats.men++; return m;
  }
  /* the step's place is known and close: put it there */
  place(st, s) {
    const w = this.w, p = s.at, n = w.graph.nearest(p.x, p.z, 60, true), yaw = n ? Math.atan2(n.x - p.x, n.z - p.z) : 0, S = this.at = { s, kind: st.scene, man: null, car: null };
    if ((st.scene === 'broken' || st.scene === 'car') && n) { const e = n.edge, on = (n.t + 7.5 / e.len) * e.len < e.len - 6 ? 7.5 : -7.5, t = Math.max(6 / e.len, Math.min(1 - 6 / e.len, n.t + on / e.len))   /* room for yours */, stuck = st.scene === 'broken'; S.car = this.car(null, e, e.len > 14 ? t : .5, { haz: stuck, leaves: stuck }); }
    if (st.scene !== 'car') S.man = this.man(p.x, p.z, yaw, st.scene);
  }
  /* a car standing at the kerb. haz: its hazard lights blink, leaves: it drives away once it is `done`, lamps: blue and red ones on the roof */
  car(vc, e, t, o = {}) {
    const id = 'call#' + this.k.on.seed + ++this.n, a = this.l.carRecord(id, vc || pickClass((this.n * .37 + .05) % 1), e, t, { stopT: 1e12, v: 0, kerb: kerbOf(e.r) ?? .1, hue: o.hue ?? (this.n * .29) % 1, dir: o.dir || 1 }); if (!vc && /taxi|truck|bus/.test(a.vc)) a.vc = 'hatch'; this.w.sim.actors.set(id, a); this.stats.cars++; const c = { a, id, leaves: !!o.leaves, done: false, go: 0 }; this.cars.push(c);
    if (o.haz) { const m = new THREE.MeshBasicMaterial({ color: 0xffa21a }), g = new THREE.Group(); for (const [x, z] of [[-.72, 2.1], [.72, 2.1], [-.72, -2.1], [.72, -2.1]]) { const b = new THREE.Mesh(this.box ||= new THREE.BoxGeometry(.16, .1, .1), m); b.position.set(x, .72, z); g.add(b); } this.kit(c, g); c.haz = true; }
    if (o.lamps) { const g = new THREE.Group(), l = [-.28, .28].map(x => { const b = new THREE.Mesh(this.bar ||= new THREE.BoxGeometry(.42, .12, .2), new THREE.MeshBasicMaterial()); b.position.set(x, 1.99, .06); g.add(b); return b; }); this.kit(c, g, l, [0x2a5cff, 0x101c44]); } return c;
  }
  /* something fixed to a standing car: lamps, a livery */
  kit(c, g, lamps = null, col = [0xff3a2a, 0x551111]) { c.g = g; c.lamps = lamps; c.col = col; this.g.add(g); }
  /* you did what you came for */
  finish(S) {
    const w = this.w, m = S.man, next = this.l.quest?.step; if (m) { m.ac.character.poser = null; if (SAY[m.mode]) w.say(SAY[m.mode][this.n % 3], 2600); if (m.mode === 'hurt' && next?.aboard) m.to = 'van'; else if (m.mode === 'broken' && S.car) { m.to = 'car'; m.car = S.car; } else m.done = true; } if (S.car && !(m?.to === 'car')) S.car.done = true; this.at = null;
  }
  /* somebody you brought gets out and goes in */
  drop(x, z, id) { const w = this.w, c = w.car, m = this.man(c.x + Math.cos(c.yaw) * 1.7, c.z - Math.sin(c.yaw) * 1.7, c.yaw, 'stand', id); m.to = { x, z }; }
  seen(x, z) { const w = this.w, c = w.a.camera, v = c.getWorldDirection(this.v), dx = x - w.origin.x - c.position.x, dz = z - w.origin.z - c.position.z; return (dx * v.x + dz * v.z) / (Math.hypot(dx, dz) || 1) > .45; }
  walk(m, x, z, dt, near) { const w = this.w, ac = m.ac, X = x - w.origin.x - ac.pos.x, Z = z - w.origin.z - ac.pos.z, L = Math.hypot(X, Z) || 1; m.t += dt; ac.yaw = Math.atan2(X, Z); ac.intent.mx = X / L * .62; ac.intent.mz = Z / L * .62; ac.intent.run = false; return L < near; }
  lost(m) { this.w.a.combat.remove(m.ac); this.men.splice(this.men.indexOf(m), 1); }
  update(dt, solo = false) {
    const w = this.w, Q = this.l.quest, st = !solo && Q?.q.shift ? Q.step : null, s = Q?.s, me = w.driving ? w.car : w.walker; for (const q of [...this.later]) if ((q.t -= dt) < 0) { this.later.splice(this.later.indexOf(q), 1); q.f(); } if (!this.men.length && !this.cars.length && !st?.scene) return; if (!this.g.parent) this.l.group.add(this.g);
    if (this.at && this.at.s !== s) this.finish(this.at);
    if (st?.scene && !this.at && s.at?.snapped && Math.hypot(s.at.x - me.x, s.at.z - me.z) < 95 && !w.tilePending(s.at.x, s.at.z)) this.place(st, s);
    if (this.at?.man && this.at.man.ac.hp <= 0) { this.at.man.done = true; this.at = null; return this.l.fail('They got hurt'); }
    for (const m of [...this.men]) {
      const ac = m.ac, x = ac.pos.x + w.origin.x, z = ac.pos.z + w.origin.z, d = Math.hypot(x - me.x, z - me.z); ac.intent.mx = ac.intent.mz = 0; if (ac.hp <= 0 || ac.fall) { m.to = null; m.done = true; ac.character.poser = null; }
      if (m.to === 'van') { const c = w.car, X = c.x - Math.sin(c.yaw) * 3.1, Z = c.z - Math.cos(c.yaw) * 3.1; if (this.walk(m, X, Z, dt, 1.1) || m.t > 14) { this.lost(m); this.stats.aboard++; w.a.fx?.play?.('click', .9); if (this.k.on) this.k.on.aboard = true; this.l.event = 'work:aboard'; } continue; }
      if (m.to === 'car') { if (m.t < 0) { m.t += dt; continue; } const c = m.car.a; if (c.gone || !w.sim.actors.has(m.car.id)) { m.to = null; m.done = true; continue; } const  X = c.x + Math.cos(c.yaw) * 1.25, Z = c.z - Math.sin(c.yaw) * 1.25; if (this.walk(m, X, Z, dt, .9) || m.t > 11) { if (!(--m.car.wait > 0)) m.car.done = true; this.lost(m); w.a.fx?.play?.('thud', .4); } continue; }
      if (m.to) { if (this.walk(m, m.to.x, m.to.z, dt, 1.3) || m.t > 16) { m.to = null; m.done = true; } continue; }
      if (m.fixed !== undefined && !m.done) ac.yaw = m.fixed; else if (!m.done && d < 9 && m.mode !== 'hurt') ac.yaw = Math.atan2(me.x - x, me.z - z); if (m.mode === 'broken' && !m.done) ac.character.poser = d < 6 ? null : m.pose;
      if (putAway(m.done, d, this.seen(x, z))) this.lost(m);
    }
    for (const c of [...this.cars]) {
      const a = c.a, d = Math.hypot(a.x - me.x, a.z - me.z); if (c.g) { const T = performance.now(); c.g.visible = !!a.x && !a.gone && (!c.haz || !c.done && T % 900 < 450); c.lamps?.forEach((l, i) => l.material.color.setHex(c.done || Math.floor(T / 170) % 2 !== i ? c.col[1] : c.col[0])); const v=w.sim.visualPose(a);c.g.position.set(v.x - w.origin.x, w.groundAt(v.x, v.z), v.z - w.origin.z); w.sim.lies(a, c.g.quaternion,v.yaw); }
      if (c.done && c.leaves && a.stopT > w.sim.time && (c.go += dt) > 1.1) { a.stopT = 0; a.v = .4; this.stats.off++; }
      if (c.done && a.kerb && a.stopT === 0) { const lane = laneKerb(w.sim.edgeOf(a).r); a.kerb = Math.max(lane, a.kerb - dt * .7) || 1e-3; if (a.kerb <= lane + .02) a.kerb = 0; }
      if (!w.sim.actors.has(c.id) || a.gone || a.x && (d > 170 || putAway(c.done, d, this.seen(a.x, a.z)) && !this.seen(a.x, a.z))) { if (!a.gone) w.sim.actors.delete(c.id); this.strip(c); this.cars.splice(this.cars.indexOf(c), 1); }
    }
  }
  strip(c) { if (!c.g) return; c.g.removeFromParent(); c.g.traverse(o => { if (!o.isMesh) return; if (o.geometry !== this.box && o.geometry !== this.bar) o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }); c.g = null; }
  /* the shift is over or the task was lost: they stay where they are until you have gone */
  leave() { this.at = null; for (const m of this.men) { if (!m.to || m.to === 'van') { m.to = null; m.done = true; if (m.mode !== 'hurt') m.ac.character.poser = null; } } for (const c of this.cars) c.done ||= !this.men.some(m => m.car === c); }
  clear() { for (const m of this.men) this.w.a.combat.remove(m.ac); for (const c of this.cars) { this.w.sim.actors.delete(c.id); this.strip(c); } this.men.length = this.cars.length = this.later.length = 0; this.at = null; this.g.removeFromParent(); }
}
