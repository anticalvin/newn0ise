// Things that happen in the street whether you are ready or not. Somebody grabs a bag and runs: catch them, and give it back or do not. Two people have a third against a wall: walk on, or step in.
// It comes round every few minutes when you are on foot and nothing else is going on. Who does what is picked by a number, never by where they live or how they look. pause() and prize() are pure (tools/incidents-test.mjs).
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { Prowl, late } from './prowl.js';
import { Press, odds } from './press.js';
import {chapterStreet} from './chapter-one.js';

/* seconds until the next one: sooner after dark */
export const pause = (r, hour) => (hour >= 19 || hour < 5 ? 65 : 100) + r * 95;
/* what is in the bag, and what you are given for bringing it back */
export const prize = r => { const n = 180 + Math.round(r * r * 62) * 20; return { n, thanks: Math.max(100, Math.round(n * (.3 + r * .2) / 10) * 10) }; };
const CRY = ['Hey! My bag! Somebody stop them!', 'Stop them! That is my rent in there!', 'No, no, no. My bag! Catch them!'], THANKS = ['You ran. Nobody ever runs. Here, take this.', 'Everything is in it. Even the sandwich. Thank you.', 'You did not have to do that. Please, take something for your trouble.'], OFF = ['This is not your corner. Keep walking.', 'We are having a conversation. Walk.', 'You did not see this.'], SAVED = ['I thought that was it for me. Take this. Please.', 'They wanted my phone. It does not even work. Thank you.', 'I owe you. This is what I have on me.'];
const pick = (l, r) => l[Math.floor(r * l.length) % l.length];
let _bag; const bagGeo = () => _bag ||= new THREE.BoxGeometry(.3, .24, .13);

export class Incidents {
  constructor(life) { this.l = life; this.w = life.w; this.on = null; this.next = 75; this.n = 0; this.stats = { runs: 0, caught: 0, robberies: 0, saved: 0 }; }
  get calm() { const w = this.w; return !w.driving && !w.home && !w.tour.mode && !w.god && !w.inStore() && !w.profile && !w.walker.swimming && !w.police?.stars && !this.l.quest && !this.l.turf.on && !this.l.gyms.holds() && !w.knocked && !w.play.panel && !this.l.happens?.near?.(); }
  update(dt) {
    const w = this.w; if (this.on) return this[this.on.kind](dt); if (!this.calm || !w.graph) return;
    if(chapterStreet(w)){
      // Give a new player time to step out without an appearing-in-view group.
      // After an encounter, vary the interval instead of flooding the sidewalk.
      this.chapterWait=(this.chapterWait??7)-dt;
      if(this.chapterWait>0)return;
      const index=this.chapterCount||0;
      if(this.press({chapter:true,index})){this.chapterCount=index+1;this.chapterWait=32+Math.random()*25;}
      else this.chapterWait=3;
      return;
    }
    if ((this.next -= dt) > 0) return; const r = Math.random(); this.next = 8;
    const night = late(w.a.env.p.time), dark = night && this.shady(), k = Math.random(); if (Math.random() < (this.l.cases?.perks.respect || 1) * odds(night, this.shady(), !!this.grudged()) && this.press()) { this.next = pause(Math.random(), w.a.env.p.time); return; } if (dark && k < .38 ? this.follow() : dark && k < .62 ? this.meet() : r < .62 ? this.snatch() : this.rob()) this.next = pause(Math.random(), w.a.env.p.time);
  }
  mark(x, y, z) { if (!this.dot) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffb020'; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.fill(); g.fillStyle = '#17130a'; g.fillRect(28, 15, 8, 21); g.fillRect(28, 41, 8, 8); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; this.dot = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, toneMapped: false, fog: false })); this.l.group.add(this.dot); } const me = this.w.walker; this.dot.scale.setScalar(Math.max(.34, Math.min(1.5, Math.hypot(x - me.x, z - me.z) * .03))); this.dot.visible = true; this.dot.position.set(x - this.w.origin.x, y, z - this.w.origin.z); }
  /* ---- a bag goes ---- */
  snatch() {
    const w = this.w, me = w.walker, l = []; for (const a of w.sim.actors.values()) if (a.kind === 'ped' && a.tier === 'near' && !a.still && !a.dead && !a.buddy && !a.leg && !(a.down > w.sim.time) && !(a.panic > w.sim.time)) { const d = Math.hypot(a.x - me.x, a.z - me.z); if (d > 9 && d < 42) l.push([d, a]); } l.sort((a, b) => a[0] - b[0]);
    for (const [, v] of l) { const t = l.map(q => q[1]).filter(a => a !== v && Math.hypot(a.x - v.x, a.z - v.z) < 9 && Math.hypot(a.x - me.x, a.z - me.z) > 8)[0]; if (!t) continue; const r = Math.random(), m = new THREE.Mesh(bagGeo(), new THREE.MeshStandardMaterial({ color: pick([0x7a2f2a, 0x2c4a45, 0x8a6a3a, 0x33363c], r), roughness: .7 })); m.castShadow = true; this.l.group.add(m);
      this.on = { kind: 'run', thief: t, victim: v, vid: v.id, bag: m, r, t: 0, was: t.speed, state: 'run', vx: v.x, vz: v.z }; t.speed = 1.55 + r * .3; t.panic = w.sim.time + 4; t.thief = true; this.stats.runs++; this.n++; w.life.event = 'street:snatch'; w.say('“' + pick(CRY, r) + '”', 4600); w.a.hap?.(); return true; } return false;
  }
  run(dt) {
    const w = this.w, O = this.on, T = w.sim.time, a = O.thief, me = w.walker, v = O.victim, live = w.sim.actors.has(v.id); O.t += dt;
    if (live && !v.dead) { v.gawk = Math.max(v.gawk || 0, T + 1); v.face = Math.atan2((O.state === 'run' ? a.x : me.x) - v.x, (O.state === 'run' ? a.z : me.z) - v.z); O.vx = v.x; O.vz = v.z; }
    if (O.state === 'run') {
      const d = Math.hypot(a.x - me.x, a.z - me.z), gone = !w.sim.actors.has(a.id); if (gone || d > 130 || O.t > 75) { if (!gone) { a.speed = O.was; a.thief = false; } this.end(); return w.say('Gone. The bag with them', 2800); } a.panic = T + 3; const s = Math.sin(a.yaw), c = Math.cos(a.yaw), y = w.actorFloor(a.x, a.z, a); O.bag.position.set(a.x + c * .3 - w.origin.x, y + .82, a.z - s * .3 - w.origin.z); O.bag.rotation.y = a.yaw; this.mark(a.x, y + 2.2, a.z);
      if (d < 1.35 && !w.driving && !w.home && !(a.down > T)) w.brawl.fall(a, me.yaw, 9);
      if (a.down > T || a.dead) { O.state = 'drop'; O.t = 0; O.x = a.x + .5; O.z = a.z + .4; a.speed = O.was; a.thief = false; O.bag.position.set(O.x - w.origin.x, w.groundAt(O.x, O.z) + .12, O.z - w.origin.z); this.stats.caught++; w.a.fx?.play?.('hurt', .6); w.a.hap?.(); }
    } else if (O.state === 'drop') { this.mark(O.x, w.groundAt(O.x, O.z) + 1, O.z); if (O.t > 90 || Math.hypot(O.x - me.x, O.z - me.z) > 160) this.end(); }
    else { this.mark(O.vx, w.groundAt(O.vx, O.vz) + 2.25, O.vz); if (O.t > 150 || Math.hypot(O.vx - me.x, O.vz - me.z) > 260) { const q = prize(O.r); this.l.pay(q.n); w.say('You kept it · R ' + q.n + ' inside', 3200); this.end(); } }
  }
  /* what E offers */
  aim() { const O = this.on, me = this.w.walker; if (O?.kind === 'gang') return this.gangAim(); if (O?.owe && Math.hypot(O.v.pos.x + this.w.origin.x - me.x, O.v.pos.z + this.w.origin.z - me.z) < 2.4) return { kind: 'bag', text: 'Take the R ' + O.owe + ' they hold out' }; if (O?.kind === 'clash' && O.bag.visible && !this.w.home && !this.w.driving && Math.hypot(O.x - me.x, O.z - me.z) < 1.9) return { kind: 'bag', text: 'Take the bag' }; if (O?.kind !== 'run' || this.w.home || this.w.driving) return null; if (O.state === 'drop' && Math.hypot(O.x - me.x, O.z - me.z) < 1.9) return { kind: 'bag', text: 'Pick up the bag' }; if (O.state === 'carry' && Math.hypot(O.vx - me.x, O.vz - me.z) < 2.6) return { kind: 'bag', text: 'Give the bag back' }; return null; }
  use() {
    const O = this.on, w = this.w; if (O?.kind === 'gang') return this.gangAim() && this.gangPay(); if (O?.owe) { this.l.pay(O.owe); w.a.fx?.play?.('pickup', .8); w.a.hap?.(); O.owe = 0; return this.l.save(); } if (O?.kind === 'clash') return this.grab(); if (O?.kind !== 'run') return; if (O.state === 'drop') { O.state = 'carry'; O.t = 0; O.bag.visible = false; w.a.fx?.play?.('pickup', .8); w.a.hap?.(); return w.say('Take it back to its owner. Or walk away with it', 3800); }
    const q = prize(O.r); this.l.pay(q.thanks); this.l.data.me.kind = (this.l.data.me.kind || 0) + 1; w.life.event = 'street:returned'; w.say('“' + pick(THANKS, O.r) + '” · R ' + q.thanks, 4600); this.l.save(); this.end();
  }
  /* ---- three people, one wall ---- */
  rob() {
    const w = this.w, me = w.walker, yaw = w.a.cam.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw); if (!w.inTown) return false;
    for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, d = 48 + Math.random() * 40, x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d, n = w.graph.nearest(x, z, 24, true); if (!n || !/residential|tertiary|unclassified|living|secondary/.test(n.edge.c) || n.edge.r.deck || n.edge.r.bridge) continue; const p = this.l.spot(n.edge, Math.max(.15, Math.min(.85, n.t)), i % 2 ? 1 : -1, 1.8), dx = p.x - me.x, dz = p.z - me.z, L = Math.hypot(dx, dz); if (L < 40 || w.bi.inside(p.x, p.z) || !w.graph.clearOfRoads(p.x, p.z, .4) || w.tilePending(p.x, p.z)) continue; if ((dx * fx + dz * fz) / L > .45 && !this.behind(me, p)) continue;
      const [vx,vz]=this.l.room(p.x,p.z,p);if(w.tilePending(vx,vz)||!w.lives?.unseen(vx,vz))continue;const r=Math.random(),from=this.l.foes.length;if(!this.l.foesAt(p,2,'Chancers','street'))continue;const men=this.l.foes.slice(from);if(!men.length)continue;const v = w.a.combat.add('civilian', vx - w.origin.x, vz - w.origin.z, p.yaw || 0, { y: w.groundAt(vx, vz) }); v.brain = null; v.civilian = v.noRespawn = true; v.name = 'Somebody'; this.l.floor(v);
      men.forEach((f, k) => { f.calm = true; f.hp0 = f.ac.hp; if (f.ac.brain) f.ac.brain.aggro = false; const s = k ? 1 : -1; f.armed = f.ac.sentry; f.gun = null; f.ac.character.setGun?.(null); f.ac.sentry = () => { f.ac.intent.mx = f.ac.intent.mz = 0; f.ac.faceTarget = false; f.ac.yaw = Math.atan2(v.pos.x - f.ac.pos.x, v.pos.z - f.ac.pos.z) + s * .12; }; });
      this.on = { kind: 'rough', men, v, r, t: 0, state: 'wait', x: p.x, z: p.z }; this.stats.robberies++; w.life.event = 'street:robbery'; return true; } return false;
  }
  behind(me, p) { const n = 14; for (let i = 1; i < n; i++) if (this.w.bi.inside(me.x + (p.x - me.x) * i / n, me.z + (p.z - me.z) * i / n)) return true; return false; }
  rough(dt) {
    const w = this.w, O = this.on, me = w.walker, d = Math.hypot(O.x - me.x, O.z - me.z); O.t += dt; const left = O.men.filter(f => !f.out && !f.fled && this.l.foes.includes(f));
    if (d > 150 || O.state === 'wait' && O.t > 160) return this.end(); if (d < 60 && O.state !== 'done') this.mark(O.v.pos.x + w.origin.x, O.v.pos.y + 2.25, O.v.pos.z + w.origin.z); else if (this.dot) this.dot.visible = false;
    if (O.state === 'wait') { if (d < 40 && !O.said) { O.said = true; w.say('“Take it. Take the phone. Please.”', 3400); } if (d < 11 && !w.driving && !w.home || O.men.some(f => f.ac.hp < f.hp0)) { O.state = 'fight'; O.t = 0; w.say('“' + pick(OFF, O.r) + '”', 3400); w.a.hap?.(); } }
    else if (O.state === 'fight') { if (!O.hot && (O.t > 2.6 && d < 9 || O.men.some(f => f.ac.hp < f.hp0))) { O.hot = true; for (const f of O.men) { f.calm = false; f.ac.sentry = null; if (f.ac.brain) { f.ac.brain.aggro = true; f.ac.brain.mode = 'approach'; } f.ac.target = w.a.player; } w.shell.score?.cue?.('star'); } else if (!O.hot && d > 24) O.state = 'wait';
      if (!left.length) { O.state = 'done'; O.t = 0; if (O.men.some(f => f.out || f.fled) && O.v.hp > 0) { const n = 150 + Math.round(O.r * 45) * 10; O.owe = n; this.stats.saved++; for (const f of O.men) if (f.out) this.l.daily.errands.cash(f.who.x, f.who.z, 30 + Math.round(Math.random() * 12) * 10); w.life.event = 'street:saved'; O.v.yaw = Math.atan2(me.x - w.origin.x - O.v.pos.x, me.z - w.origin.z - O.v.pos.z); w.say('“' + pick(SAVED, O.r) + '”', 4600); this.l.save(); } } }
    else if (O.t > (O.owe ? 60 : 14) && d > 30 || d > 70) this.end();
  }
  end() {
    const O = this.on, w = this.w; if (!O) return; this.on = null; if (this.dot) this.dot.visible = false; if (O.bag) { O.bag.removeFromParent(); O.bag.material.dispose(); } if (O.v) w.a.combat.remove(O.v); for (const f of O.men || []) { const i = this.l.foes.indexOf(f); if (i >= 0 && !f.out) { w.a.combat.remove(f.ac); this.l.foes.splice(i, 1); } }
  }
  clear() { this.end(); }
  marks(at, c) { const O = this.on; if (!O) return; if (O.kind === 'tail' && !O.told || O.kind === 'gang' && !O.seen || O.kind === 'clash' && O.state === 'wait') return; const w = this.w, f = O.men?.[0]?.ac.pos; const p = O.kind === 'tail' || O.kind === 'gang' ? f && [f.x + w.origin.x, f.z + w.origin.z] : O.kind === 'clash' ? O.bag.visible ? [O.x, O.z] : null : O.kind === 'rough' ? O.state === 'done' ? null : [O.x, O.z] : O.state === 'run' ? [O.thief.x, O.thief.z] : O.state === 'drop' ? [O.x, O.z] : [O.vx, O.vz]; if (p) at(...p, () => { c.fillStyle = '#ffb020'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); }); }
}
Object.assign(Incidents.prototype, Prowl, Press);
