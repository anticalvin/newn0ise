// What happens when the police catch up. One star is a stop: an officer walks over and writes a fine you can pay, owe, or walk away from. Walk away and they run after you: a hand on your shoulder is an arrest.
// From two stars they shoot, and the only way to the station is to put your hands up (E near an officer). Being knocked out or shot is never an arrest (rescue.js).
// Arrest takes time and money: you come out of the nearest real station later, your car waits in the yard until you pay, and a record makes the next fine bigger. All of it is money and time, never your things.
// The rules are pure and tested in node; Custody puts them in the street.
import { kneel } from './guards.js'; import { keyOf } from './wanted.js';
export const FINE = [0, 300, 900, 2500, 6000, 12000], HOURS = [0, 2, 5, 9, 14, 20], YARD = 450;
/* the fine for this many stars, for someone with this many earlier fines and arrests */
export const fineFor = (stars, priors = 0) => Math.round(FINE[Math.max(0, Math.min(5, stars))] * (1 + Math.min(5, priors) * .2) / 10) * 10;
/* pay what you can now, owe the rest */
export const settle = (cash, due) => { const paid = Math.max(0, Math.min(cash, due)); return { paid, owed: due - paid }; };
export const record = l => ({ fines: 0, arrests: 0, owed: 0, yard: null, ...(l || {}) });
/* what an officer near you does: walks over, talks, runs after you to get a hand on you, or fights */
export const REACH = 1.3, GRIP = .4, DOOR = 2.7, PULL = 1.3;   // how close a hand has to get, and for how long; the same for the door of a car that is standing still
export const stance = (stars, d, refused) => stars > 1 ? 'fight' : refused ? 'grab' : d > 2.6 ? 'walk' : 'talk';

export class Custody {
  constructor(daily) { this.d = daily; this.w = daily.w; this.refused = false; this.asked = false; this.busy = false; }
  get me() { const m = this.d.me; if (!m.law || m.law.owed === undefined) m.law = record(m.law); return m.law; }   // one object: callers hold on to it
  get priors() { const m = this.me; return m.fines + m.arrests; }
  /* on the ground you belong to the ambulance and to nobody else */
  get out() { const w = this.w; return !!w.ko?.down || !w.a.player.alive || w.a.player.hp <= 0; }
  /* an officer in the street is not in the room with you, and one next door does not have you by the shoulder */
  with(o) { const w = this.w, I = w.indoors, H = I?.H; if (!!o.in !== !!H) return false; return !H || !!I.people.find(q => q.ac === o.ac)?.sees; }
  officers() { const w = this.w, p = w.walker; return (w.police?.officers || []).filter(o => o.ac.state !== 'dead' && this.with(o)).map(o => ({ o, d: Math.hypot(o.ac.pos.x + w.origin.x - p.x, o.ac.pos.z + w.origin.z - p.z) })); }
  /* the car you are in, or beside, is the one they are looking for */
  get hot() { const w = this.w, b = w.police?.bulletin.now, c = w.car; return !!(b && c?.root.visible && keyOf(c) === b.key && (w.driving || Math.hypot(c.x - w.walker.x, c.z - w.walker.z) < 14)); }
  update() {
    const w = this.w, P = w.police; if (!P) return; if (!P.stars) { this.refused = this.asked = false; this.grip = 0; return; } let hand = false, door = false; if (this.out) { this.grip = 0; this.asked = false; if (this.open) { this.open = false; w.play.close(); } return; } if (w.play.panel || this.busy || w.indoors.stations.on) return; this.open = false;
    for (const { o, d } of this.officers()) { const s = stance(P.stars, d, this.refused), ac = o.ac; if (s === 'grab' && d < REACH && !w.driving && w.a.player.alive && !w.walker.c) hand = true; if (s === 'grab' && d < DOOR && w.driving && Math.abs(w.car.speed) < 1.5) hand = door = true; if (s === 'fight') { if (ac.sentry && !o.gun && !o.in) { ac.sentry = null; if (ac.brain) ac.brain.aggro = true; } continue; }
      ac.sentry = (dt, p) => { const L = P.seen || !P.last || o.in ? null : P.last, dx = (L ? L.x - w.origin.x : p.pos.x) - ac.pos.x, dz = (L ? L.z - w.origin.z : p.pos.z) - ac.pos.z, k = Math.hypot(dx, dz) || 1, go = k > (s === 'grab' ? .7 : 2.4); ac.yaw = Math.atan2(dx, dz); ac.wantBlock = false; ac.intent.run = s === 'grab' || k > 9; ac.intent.mx = go ? dx / k : 0; ac.intent.mz = go ? dz / k : 0; const q = go && k > 3 && P.way(o); if (q) { const X = q.x - w.origin.x - ac.pos.x, Z = q.z - w.origin.z - ac.pos.z, m = Math.hypot(X, Z) || 1; ac.intent.mx = X / m; ac.intent.mz = Z / m; ac.intent.run = true; ac.yaw = Math.atan2(X, Z); } };
      if (s === 'talk' && !this.asked && (!w.home || w.home.visit) && Math.abs(w.driving ? w.car.speed : w.walker.speed || 0) < 8) { this.asked = true; this.stop(); } }
    this.grip = hand ? (this.grip || 0) + 1 / 60 : 0; if (door && this.grip && !this.warned) { this.warned = true; w.say('They have your door open. Drive!', 1800); } if (!hand) this.warned = false; if (this.grip > (door ? PULL : GRIP)) { this.grip = 0; w.say(door ? 'Pulled out of the car. That is that' : 'A hand on your shoulder. That is that', 2600); this.arrest(); }
  }
  stop() {
    this.open = true; const w = this.w, n = this.fine = fineFor(1, this.priors); const hot = this.hot; w.shell.talk('Constable', w.shell.place?.() || 'Police', hot ? 'Engine off, please. This car was reported taken, and you are the one sitting in it. The car goes back either way.' : this.priors > 2 ? 'You again. I keep a page in my book just for you. You know how this goes.' : 'Stay there, please. Someone saw what happened. I can write it up here, or we can do it at the station.', [['life:law:pay', hot ? 'Hand over the car' : 'Take the fine', 'R ' + n], ['life:law:go', 'Go to the station'], ['life:law:run', w.driving ? 'Drive off' : 'Walk away', 'They will come after you']], 'You are being stopped');
  }
  /* E near an officer or a stopped patrol car, once it has gone past a fine */
  aim() { const w = this.w, P = w.police; if (this.out || !P || !P.stars || P.stars < 2 && !this.refused || w.driving || w.home || this.busy || !(this.officers().some(q => q.d < 14) || P.units.some(u => u.arrived && Math.hypot(u.x - w.walker.x, u.z - w.walker.z) < 16))) return null; return { kind: 'surrender', text: 'Put your hands up' }; }
  act(v) {
    const w = this.w, P = w.police, m = this.me; w.play.close(); if (this.out) return; if (v === 'run') { this.refused = true; P.heat = Math.max(P.heat, 1.1); w.say(w.driving ? 'Put your foot down before they reach the door' : 'Do not let them get a hand on you', 2600); return; } if (v === 'go') return this.arrest(); if (v === 'owed') { const q = settle(this.d.cash, m.owed); if (!q.paid) return w.say('You have no money on you', 2400); this.d.l.pay(-q.paid); m.owed = q.owed; w.say(q.owed ? 'Paid R ' + q.paid + ' · R ' + q.owed + ' to go' : 'All paid up', 3000); return this.d.l.save(); } if (v === 'yard') return this.collect();
    if (v === 'pay') { const q = settle(this.d.cash, this.fine || fineFor(1, this.priors)); if (q.paid) this.d.l.pay(-q.paid); m.owed += q.owed; m.fines++; const hot = this.hot; this.clear(); if (hot) this.giveUp(); w.say(hot ? `Fined R ${q.paid + q.owed} · the car goes back to its owner` : q.owed ? `Fined · R ${q.owed} still owing at any station` : `Fined R ${q.paid} · go well`, 4000); this.d.l.save(); }
  }
  /* out of the car; it is driven away while nobody looks */
  giveUp() { const w = this.w, c = w.car; w.shell.fade(() => { if (w.driving) { const x = c.x + Math.cos(c.yaw) * 2.4, z = c.z - Math.sin(c.yaw) * 2.4, f = w.resolve(x, z, .4); w.driving = false; Object.assign(w.walker, { x: f.x, z: f.z, y: w.groundAt(f.x, f.z), yaw: c.yaw, vx: 0, vz: 0, vy: 0 }); } c.speed = 0; c.root.visible = false; w.save?.(); }); }
  clear() { const P = this.w.police; P.heat = 0; P.stars = 0; P.bulletin.clear(); P.standDown(); this.asked = this.refused = false; }
  /* the pavement in front of a station: the kerb of the nearest street, on the station's side */
  front(s) { const w = this.w, n = w.graph.nearest(s.x, s.z, 160, true); if (!n) return { x: s.x, z: s.z }; const dx = s.x - n.x, dz = s.z - n.z, L = Math.hypot(dx, dz) || 1, o = Math.min(L, (n.edge.cls.w || 7) / 2 + 2); let x = n.x + dx / L * o, z = n.z + dz / L * o; if (w.bi.inside(x, z)) { x = n.x + dx / L * (n.edge.cls.w || 7) / 2; z = n.z + dz / L * (n.edge.cls.w || 7) / 2; } const D = s.desk; if (D && Math.hypot(D.x - x, D.z - z) < 2.2) { const E = n.edge, l = Math.hypot(E.b.x - E.a.x, E.b.z - E.a.z) || 1; x = D.x + (E.b.x - E.a.x) / l * 2.4; z = D.z + (E.b.z - E.a.z) / l * 2.4; }   /* beside the sergeant, not inside them */
    const r = w.bi.resolve(x, z, .4); return { x: r.x, z: r.z, yaw: Math.atan2(n.x - s.x, n.z - s.z) }; }
  /* put you outside the station, and again while its streets and walls are still arriving (at most 40 looks, 10 s) */
  release(s, looks = 40) {
    const w = this.w, me = w.walker, f = this.front(s); Object.assign(me, { x: f.x, z: f.z, y: w.groundAt(f.x, f.z), vx: 0, vz: 0, vy: 0, yaw: f.yaw || 0 }); w.a.cam.yaw = (f.yaw || 0) + Math.PI;
    const look = () => { if (looks-- <= 0 || !w.active || w.driving || Math.hypot(me.x - f.x, me.z - f.z) > 12) return; if (w.bi.inside(me.x, me.z) || (f.yaw === undefined && w.graph.nearest(s.x, s.z, 160, true))) return this.release(s, looks); setTimeout(look, 250); };
    setTimeout(look, 250);
  }
  station(r = 1e9) { const w = this.w, me = w.walker; let b = null, bd = r; for (const s of w.police?.stations || []) { const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < bd) { bd = d; b = s; } } return b; }
  arrest() {
    if (this.out || this.w.indoors.stations.on) return; this.w.life.event = 'arrest';
    const w = this.w, P = w.police, m = this.me, stars = Math.max(1, P.stars), due = fineFor(stars, this.priors), s = this.station(), a = w.a; if (this.busy) return; this.busy = true; const hot = this.hot; if (w.driving) { w.driving = false; w.car.speed = 0; } w.brawl.holster?.(); a.hap?.(); const ch = a.character, up = (c, t) => kneel(c, t ?? 1 / 60); ch.kneelT = 0; ch.poser = up;
    w.shell.fade(() => {
      if (ch.poser === up) ch.poser = null; if (this.out) { this.busy = false; return; }   /* shot while kneeling: the ambulance has you */ if (w.indoors.H) w.indoors.leave(); const q = settle(this.d.cash, due), c = w.car; if (q.paid) this.d.l.pay(-q.paid); m.owed += q.owed; m.arrests++; this.clear(); for (const u of [...P.units]) P.remove(u); if (c.root.visible && Math.hypot(c.x - w.walker.x, c.z - w.walker.z) < 120) { if (!hot) m.yard = { cls: c.clsId, hue: c.hue || .58, at: s?.name || '' }; c.root.visible = false; }
      a.player.hp = Math.max(a.player.hp, 60); const hours = HOURS[Math.min(5, stars)], card = inside => w.shell.card('Released', (s?.name || 'The station') + ' · ' + (q.owed ? `R ${q.owed} owing` : `R ${due} paid`) + (m.yard ? ' · your car is in the yard' : '') + (inside ? ' · the way out is past the desk' : ''), true);
      this.busy = false; this.d.l.save(); w.save(); if (!s) { a.env.set({ time: (a.env.p.time + hours) % 24 }); w.nightfall?.(); return card(); }
      /* settled: what follows is only shown (station.js) */ w.indoors.stations.begin({ s, hours, done: (shown, inside) => { if (!shown) this.release(s); w.save(); card(inside); } });
    });
  }
  /* on foot outside any station: settle up, or fetch the car */
  desk() { const m = this.me; if (!m.owed && !m.yard) return null; const s = this.station(260); if (!s) return null; const f = this.front(s); return Math.hypot(f.x - this.w.walker.x, f.z - this.w.walker.z) < 7 ? { kind: 'desk', s, text: 'Speak to the desk at ' + s.name } : null; }
  talk(s) { const m = this.me, w = this.w; w.shell.talk('Desk sergeant', s.name, m.yard ? 'One car in the yard with your name on the form. The form also has a price on it.' : 'There is a balance on your file. We take cash, and we take it seriously.', [...(m.yard ? [['life:law:yard', 'Fetch the car', 'R ' + YARD]] : []), ...(m.owed ? [['life:law:owed', 'Pay what I owe', 'R ' + m.owed]] : []), ['close', 'Not now']], s.name); }
  collect() { const w = this.w, m = this.me, y = m.yard, c = w.car, p = w.walker; if (!y || !this.d.spend(YARD)) return; const n = w.graph.nearest(p.x, p.z, 60, true); c.setClass(y.cls); c.setHue(y.hue); const e = n?.edge, yaw = e ? Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z) : p.yaw; Object.assign(c, { x: n?.x ?? p.x + 3, z: n?.z ?? p.z, yaw, speed: 0, steer: 0 }); c.y = w.groundAt(c.x, c.z); c.root.visible = true; m.yard = null; this.d.l.save(); w.say('Your car is out front · F to get in', 3600); }
}
