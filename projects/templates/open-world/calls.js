// Nobody knows what nobody saw. A crime brings the police when somebody in uniform saw it, or when somebody who did gets a call out: they get clear of you, stop, take the phone out and talk.
// You see who it is, on the street and on the map, and until they have finished you can stop them. weigh(), rises() and Call are pure (tools/calls-test.mjs); Calls puts them on the street.
import * as THREE from 'three';
import { sightline } from './police.js';
import { set } from './habits.js';
import { hush } from './mood.js';
export const SEES = 42, HEARS = 75, TALK = 7.5, FUMBLE = 2.6, MOST = 3;
/* the most a thing like this can bring by itself, in heat. A bump, a broken window or a scratched door never brings a star; hitting somebody one, shooting two */
export const LIMIT = { hazard: .4, crash: 1.4, fight: 1.45, theft: 1.5, shot: 2.6, kill: 3.1 }, COP = { hazard: 1.4, crash: 5.2, fight: 3.3, theft: 1.5, shot: 5.3, kill: 12 };
export const weigh = (kind, base, strength = 1) => kind === 'crash' && strength < .55 ? .15 : base * Math.max(.5, strength);
/* the heat after one more of these. What you did before never makes a small thing count for more than it is */
export const rises = (heat, kind, k, cop = false) => Math.max(heat, Math.min((cop ? COP : LIMIT)[kind] ?? 1.4, heat + k));
/* one report on its way. step() returns 'talk' when the phone comes out, 'through' when it has been said, 'cut' when whoever it was cannot any more */
export class Call {
  constructor(who, at) { this.who = who; this.at = at; this.t = 0; this.state = 'clear'; this.heat = 0; }
  get part() { return this.state === 'talk' ? Math.min(1, this.t / TALK) : 0; }
  step(dt, { able, clear }) {
    if (!able) return 'cut'; this.t += dt;
    if (this.state === 'clear') { if (this.t > FUMBLE && clear || this.t > 9) { this.state = 'talk'; this.t = 0; return 'talk'; } return ''; }
    return this.t >= TALK ? 'through' : '';
  }
}
const face = p => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); draw(g, p); return c; };
function draw(g, p) {
  g.clearRect(0, 0, 128, 128); g.fillStyle = 'rgba(12,13,14,.86)'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); if (p > 0) { g.strokeStyle = '#ff6b5e'; g.beginPath(); g.arc(64, 64, 54, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke(); }
  g.save(); g.translate(64, 64); g.rotate(.32); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-14, -27, 28, 54, 7); g.fill(); g.fillStyle = '#17191b'; g.fillRect(-10, -20, 20, 35); g.restore();
}
export class Calls {
  constructor(police) { this.p = police; this.w = police.w; this.on = null; this.tried = new Set(); this.stats = { calls: 0, cut: 0, through: 0, unseen: 0 }; this.quietT = 0; }
  able(a) { const T = this.w.sim.time; return !(a.dead || a.gone || a.down > T || a.inside > T || a.rig && (a.rig.fall || a.rig.hp <= 0) || a.trip?.pose === 'hands' || a.still?.pose === 'hands' || a.still?.pose === 'cower' && a.still.was); }
  /* who saw it, or heard it, nearest first. Whoever it was done to is too busy, and people who live by the same rules as you do not phone */
  who(x, z, kind) {
    const w = this.w, l = [], loud = kind === 'shot' || kind === 'kill'; for (const a of w.sim.actors.values()) { if (a.kind !== 'ped' || a.tier !== 'near' && a.tier !== 'medium' || a.rig?.foe || a.foe || a.thief || a.still?.beach || this.tried.has(a.id) || !this.able(a)) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < 2 && kind !== 'theft' || d > (loud ? HEARS : SEES)) continue; if (!(loud && d < 40) && !sightline(w, a.x, a.z, x, z)) continue; l.push([d + (a.still ? 0 : 4), a]); } return l.sort((p, q) => p[0] - q[0]).map(q => q[1]);
  }
  /* something happened that somebody might phone in */
  tell(x, z, kind, k) {
    const C = this.on; if (C) { C.heat = rises(C.heat, kind, k); C.at = { x, z }; return true; } const w = this.w; const a = this.who(x, z, kind)[0]; if (!a) { this.stats.unseen++; return false; } if (kind !== 'kill' && Math.random() < hush(w.life?.mood?.heart || 0)) { this.tried.add(a.id); this.stats.hushed = (this.stats.hushed || 0) + 1; return true; }   /* they like you too much, or they are too afraid */
    if (rises(0, kind, k) < .3 && (this.small = (this.small || 0) + k) < .5) return true; const heat = Math.max(rises(0, kind, k), Math.min(LIMIT[kind] ?? 1, this.small || 0)); this.small = 0; if (heat < .5) return true; this.start(a, { x, z }, heat); return true;
  }
  start(a, at, heat) { const C = this.on = new Call(a, at), T = this.w.sim.time; C.heat = heat; this.tried.add(a.id); this.stats.calls++; if (!a.still) { a.dread = { x: this.w.walker.x, z: this.w.walker.z }; if (!(a.panic > T)) { a.panic = T + 4; this.w.sim.flee?.(a); } } }
  cut(why = true) {
    const C = this.on; if (!C) return; this.on = null; this.free(C); this.stats.cut++; const n = this.tried.size < MOST ? this.who(C.at.x, C.at.z, 'shot')[0] : null; if (n) { this.start(n, C.at, C.heat); if (why) this.w.say('They never got through. Somebody else saw it too', 2800); } else { if (why) this.w.say('Nobody is left to phone it in', 2600); this.tried.clear(); }
  }
  free(C) { const a = C.who; if (a.trip?.kind === 'report') a.trip = null; if (C.was && a.still) { a.still.pose = C.was; C.was = null; } if (this.icon) this.icon.visible = false; }
  clear() { if (this.on) this.free(this.on); this.on = null; this.tried.clear(); this.small = 0; }
  update(dt) {
    this.small = Math.max(0, (this.small || 0) - dt * .02); const C = this.on; if (!C) { if (this.tried.size && (this.quietT += dt) > 30) { this.quietT = 0; this.tried.clear(); } return; } this.quietT = 0; const w = this.w, a = C.who, T = w.sim.time, me = w.driving ? w.car : w.walker, d = Math.hypot(a.x - me.x, a.z - me.z);
    if (this.p.stars > 1) return this.clear();   /* they are here already */
    if (!w.sim.actors.has(a.id) || a.tier === 'far') { if (d > 90) { this.on = null; this.free(C); this.through(C); return; } return this.cut(false); }
    const r = C.step(dt, { able: this.able(a), clear: d > 9 || !!a.still }); if (r === 'cut') return this.cut();
    if (r === 'talk') { if (a.still) { C.was = a.still.pose; if (!/sit|bench|lie|ground/.test(C.was)) a.still.pose = 'phone'; } else { a.panic = 0; a.leg = null; a.buddy = null; set(a, 'report', a.x, a.z, T, TALK + 2, a.yaw); a.trip.go = 0; a.trip.until = T + TALK + 2; a.trip.pose = 'phone'; a.busyTill = T + 30; } w.say('Somebody is phoning the police. Stop them, or go', 3200); w.a.fx?.play?.('click', .4); }
    if (C.state === 'talk') { if (!a.still && a.trip?.kind !== 'report') { if (a.panic > T) { C.state = 'clear'; C.t = 0; } else { set(a, 'report', a.x, a.z, T, TALK, a.yaw); a.trip.go = 0; a.trip.until = T + TALK; a.trip.pose = 'phone'; } } }
    if (r === 'through') { this.on = null; this.free(C); return this.through(C); } this.show(C, a);
  }
  through(C) { this.stats.through++; this.p.why = this.p.did; this.tried.clear(); this.p.add(0, Math.max(this.p.heat, C.heat)); this.p.last ||= { x: C.at.x, z: C.at.z }; this.w.say('The call went through', 2200); }
  /* the phone over their head, and how far they have got */
  show(C, a) {
    const w = this.w; if (!this.icon) { this.tex = new THREE.CanvasTexture(face(0)); this.icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, depthTest: false, transparent: true, sizeAttenuation: false, fog: false, toneMapped: false })); this.icon.scale.setScalar(.055); this.icon.renderOrder = 200; this.icon.name = 'witness'; w.group.add(this.icon); }
    const p = a.rig?.rpos, k = Math.round(C.part * 40); this.icon.visible = true; this.icon.position.set(p ? p.x : a.x - w.origin.x, (p ? p.y : w.actorFloor(a.x, a.z, a)) + 2.25, p ? p.z : a.z - w.origin.z); if (k !== this.k) { this.k = k; draw(this.tex.image.getContext('2d'), C.part); this.tex.needsUpdate = true; }
  }
  /* on both maps */
  mark(c, k) { const C = this.on; if (!C) return; c.save(); c.fillStyle = '#ff6b5e'; c.strokeStyle = '#fff'; c.lineWidth = 2.4 * k; c.beginPath(); c.arc(C.who.x, C.who.z, 8 * k, 0, 7); c.fill(); c.stroke(); c.restore(); }
  dispose() { this.clear(); if (this.icon) { this.icon.removeFromParent(); this.icon.material.dispose(); this.tex.dispose(); this.icon = null; } }
}
