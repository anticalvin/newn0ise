// Refusing a stop or being caught after a pursuit can trigger a struggle.
// Voluntary surrender skips it. A knockout always belongs to rescue.js.
// Arrest takes time and money: you come out of the nearest real station later, your car waits in the yard until you pay, and a record makes the next fine bigger. All of it is money and time, never your things.
// The rules are pure and tested in node; Custody puts them in the street.
import { Struggle, contact, showGrip } from './struggle.js';
import { kneel } from './guards.js'; import { Cuffing } from './cuff.js'; import { keyOf } from './wanted.js';
const STARS2 = 1.7;   // the heat of two stars (police.js)
export const FINE = [0, 300, 900, 2500, 6000, 12000], HELD = 1, YARD = 450;
/* the fine for this many stars, for someone with this many earlier fines and arrests */
export const fineFor = (stars, priors = 0) => Math.round(FINE[Math.max(0, Math.min(5, stars))] * (1 + Math.min(5, priors) * .2) / 10) * 10;
/* does he put it in his pocket? offer: what you hold out. fair: what he had in mind. Somebody who is known to pay is asked for more, and being careless with a small note is an insult */
export const taken = (offer, fair, priors = 0, r = Math.random()) => offer > 0 && r < Math.max(.04, Math.min(.96, .96 * Math.min(1.15, offer / Math.max(1, fair)) ** 1.7 - Math.min(5, priors) * .03));
/* pay what you can now, owe the rest */
export const settle = (cash, due) => { const paid = Math.max(0, Math.min(cash, due)); return { paid, owed: due - paid }; };
export const record = l => ({ fines: 0, arrests: 0, owed: 0, yard: null, ...(l || {}) });
/* what an officer near you does: walks over, talks, runs after you to get a hand on you, or fights */
export const REACH = 1.3, GRIP = .4, DOOR = 2.7, PULL = 1.3;   // how close a hand has to get, and for how long; the same for the door of a car that is standing still
export const stance = (stars, d, refused) => stars > 1 ? 'fight' : refused ? 'grab' : d > 2.6 ? 'walk' : 'talk';

// The shared car model is the source of the actual driver's door anchor.
// No occupied-car lock/ownership contract exists yet: unknown means closed.
export function occupiedDoor(w) {
  const c=w.car, a=c?.mesh?.userData.model?.anchors?.doorD, scale=c?.mesh?.scale;
  if(!w.driving || w.life?.rides?.on || w.boarding || !c?.root?.visible || !a || !scale || Math.abs(c.speed)>=1.5 || c.air) return null;
  const x=a[0]*scale.x,z=a[2]*scale.z,h=Math.sin(c.yaw),k=Math.cos(c.yaw);
  return {x:c.x+k*x+h*z,z:c.z-h*x+k*z,y:c.y};
}
export function atOccupiedDoor(w,o,target) {
  const a=o.ac,x=a.pos.x+w.origin.x,z=a.pos.z+w.origin.z;
  if(!a.alive || a.fall || a.hp<=0 || Math.abs(a.pos.y-target.y)>1.35 || Math.hypot(target.x-x,target.z-z)>.48) return false;
  for(let i=1;i<=4;i++) if(w.solidAt?.(x+(target.x-x)*i/4,z+(target.z-z)*i/4)) return false;
  return true;
}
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
  endGrip() {
    this.struggle = null;
    this.grip = 0;
    this.grabber = null;
    showGrip(this);
  }
  clearDoorApproach() {
    const d=this.doorApproach;
    if(d){if(d.ac.sentry===d.sentry){d.ac.sentry=d.was;d.ac.goal=d.goal;}d.ac.doorApproach=false;if(d.ac.about)d.ac.about.t=0;}
    this.doorApproach=null;
  }
  approachDoor(o,target) {
    const w=this.w,ac=o.ac;
    const sentry=()=>{
      const door=occupiedDoor(w),I=ac.intent;
      if(!I)return;
      if(!door){I.mx=I.mz=0;return;}
      const dx=door.x-w.origin.x-ac.pos.x,dz=door.z-w.origin.z-ac.pos.z,d=Math.hypot(dx,dz);
      const stop=d<.38 || w.solidAt?.(door.x,door.z);
      I.mx=stop?0:dx/(d||1);I.mz=stop?0:dz/(d||1);I.run=false;I.walk=!stop;
      ac.yaw=stop?Math.atan2(w.car.x-w.origin.x-ac.pos.x,w.car.z-w.origin.z-ac.pos.z):Math.atan2(dx,dz);
      ac.wantBlock=false;ac.goal={x:door.x,z:door.z,t:w.sim.time};
    };
    this.doorApproach={ac,was:ac.sentry,goal:ac.goal,sentry};ac.sentry=sentry;ac.doorApproach=true;
    if(atOccupiedDoor(w,o,target) && (this.lastDoorAttempt||-Infinity)<w.sim.time) {
      this.lastDoorAttempt=w.sim.time+4;
      w.say('Police try the door · it stays locked',2200);
      w.a.fx?.play?.('block',.4,{x:target.x-w.origin.x,y:target.y+1,z:target.z-w.origin.z});
    }
  }
  update(dt = 1/60) {
    this.clearDoorApproach();
    if (this.led) return this.led.step(dt);
    const W = this.w, g = this.struggle;
    this.cool = Math.max(0, (this.cool || 0) - dt);
    if (g) {
      const o = g.officer;
      if (g.door || this.out || this.busy || !W.police?.stars || W.indoors.stations.on || W.driving !== g.door ||
          !this.with(o) || !W.police.officers.includes(o) || !contact(W,o,g.door) ||
          Math.hypot(o.ac.pos.x + W.origin.x - W.walker.x, o.ac.pos.z + W.origin.z - W.walker.z) > (g.door ? DOOR : REACH) + .8) {
        this.endGrip(); this.cool = 3; return;
      }
      if (W.play.panel || W.shell.paused || W.a.phone?.open || W.a.map?.el?.classList.contains('on')) {
        g.keys.clear(); g.held = 0;
        if (this.bar) this.bar.hidden = true;
        return;
      }
      if (this.bar) this.bar.hidden = false;
      const result = g.step(dt);
      showGrip(this);
      if (!result) return;
      this.endGrip();
      this.cool = 7;
      W.a.hap?.();
      if (result === 'arrest') { W.say('In custody', 1800); this.arrest(); }
      else {
        o.ac.stun?.(1);
        W.say('Broke free · Move!', 1800);
      }
      return;
    }
    const w = this.w, P = w.police; if (!P) return; if (!P.stars) { this.close = false; this.hailed = this.refused = this.asked = false; this.grip = 0; return; } let hand = null, door = false, closest = Infinity; if (this.out) { this.grip = 0; this.asked = false; if (this.open) { this.open = false; w.play.close(); } return; } if (w.play.panel || this.busy || w.indoors.stations.on) return; this.open = false;
    const officers=this.officers(), target=occupiedDoor(w);
    let chosen=null;
    if(w.driving && P.seen && Math.abs(w.car.speed)>2.2)this.fledAt=w.sim.time;
    if(target && !this.cool && !w.god && !w.home && !w.shell.paused && !w.prompting && !w.a.phone?.open && !w.ui_blocked &&
        (P.stars===1 && this.refused || P.stars>=2 && P.seen && w.sim.time-this.fledAt<4 && w.sim.time-(w.brawl.shotT??-99)>5)) {
      let best=9;
      for(const {o} of officers){
        const ac=o.ac,d=Math.hypot(ac.pos.x+w.origin.x-target.x,ac.pos.z+w.origin.z-target.z);
        if(!o.in && !o.back && ac.alive && !ac.fall && ac.hp>0 && Math.abs(ac.pos.y-target.y)<1.35 && d<best) {chosen=o;best=d;}
      }
    }
    for (const { o, d } of officers) { const s = stance(P.stars, d, this.refused), ac = o.ac; if (!o.in && P.seen && ac.alive && !ac.fall) closest = Math.min(closest, d);
      if (P.seen && (w.driving ? Math.abs(w.car.speed) : w.walker.speed) > 2.2) this.fledAt = w.sim.time;
      const running = P.stars >= 2 && P.seen && !o.in && w.sim.time - this.fledAt < 4 &&
        w.sim.time - (w.brawl.shotT ?? -99) > 5;
      if(o===chosen){this.approachDoor(o,target);continue;}
      if (!w.driving && !hand && !this.cool && (s === 'grab' || running) && !w.walker.c && !w.walker.m && !w.walker.swimming &&
          !w.tour?.mode && !w.home && !w.god && !w.shell.paused && !w.prompting && !w.a.phone?.open && !w.ui_blocked && !w.sitting?.on &&
          (w.driving ? d < DOOR && Math.abs(w.car.speed) < 1.5 : d < REACH && w.walker.onGround) &&
          contact(w, o, w.driving)) { hand = o; door = !!w.driving; }
       if (s === 'fight') { if (ac.sentry && !o.gun && !o.in) { ac.sentry = null; if (ac.brain) ac.brain.aggro = true; } continue; }
      ac.sentry = (dt, p) => { const L = P.seen || !P.last || o.in ? null : P.last, dx = (L ? L.x - w.origin.x : p.pos.x) - ac.pos.x, dz = (L ? L.z - w.origin.z : p.pos.z) - ac.pos.z, k = Math.hypot(dx, dz) || 1, go = k > (s === 'grab' ? .7 : 2.4); ac.yaw = Math.atan2(dx, dz); ac.wantBlock = false; ac.intent.run = s === 'grab' || k > 9; ac.intent.mx = go ? dx / k : 0; ac.intent.mz = go ? dz / k : 0; const q = go && k > 3 && P.way(o); if (q) { const X = q.x - w.origin.x - ac.pos.x, Z = q.z - w.origin.z - ac.pos.z, m = Math.hypot(X, Z) || 1; ac.intent.mx = X / m; ac.intent.mz = Z / m; ac.intent.run = true; ac.yaw = Math.atan2(X, Z); } };
      if (s === 'walk') this.hail(d); if (s === 'talk' && !this.asked && contact(w, o, w.driving) && (!w.home || w.home.visit) && Math.abs(w.driving ? w.car.speed : w.walker.speed || 0) < 8) { this.asked = true; this.stop(); } }
    if (closest < 9 && !this.close && (P.stars > 1 || this.refused) && !this.cool) {
      this.close = true;
      w.say('Police closing in · ' + Math.ceil(closest) + ' m', 1300);
      w.a.hap?.();
    }
    if (closest > 14) this.close = false;
    this.grip = hand ? (this.grabber === hand ? this.grip : 0) + dt : 0;
    this.grabber = hand;
     if (!hand) this.warned = false; if (this.grip > (door ? PULL : GRIP)) { this.struggle = new Struggle(hand, door);
      w.life.holding = w.brawl.held = w.brawl.aiming = w.brawl.guard = false;
      w.a.hap?.(); showGrip(this); }
  }
  /* he lets you see him coming, and says so, before anybody talks about money */
  hail(d) { if (this.hailed || d > 13) return; this.hailed = true; this.w.say(['“You. Stay right there.”', '“One moment, my friend. Hands where I can see them.”', '“Don’t walk off. I want a word.”'][Math.floor(this.w.sim.time) % 3], 2800); this.w.a.hap?.(); }
  stop() {
    this.open = true; const w = this.w, n = this.fine = fineFor(1, this.priors); const hot = this.hot; w.shell.talk('Constable', w.shell.place?.() || 'Police', hot ? 'Engine off, please. This car was reported taken, and you are the one sitting in it. The car goes back either way.' : this.priors > 2 ? 'You again. My book is full of you. It is hot, I am tired, and the station is far. What are we going to do about this?' : 'Somebody saw what you did. I can write all of this down, or it can be a warm day and I am a thirsty man. You tell me.', [...(this.d.cash > 0 ? [['life:law:pay', hot ? 'Leave the car and slip him' : 'Slip him', 'R ' + Math.min(n, this.d.cash)], ...(!hot && this.d.cash > n / 2 ? [['life:law:low', 'Offer him less', 'R ' + Math.round(n * .45 / 10) * 10 + ' · he may not like it']] : [])] : []), ['life:law:go', 'Go to the station'], ['life:law:run', w.driving ? 'Drive off' : 'Walk away', 'They will come after you']], 'You are being stopped');
  }
  /* E near an officer or a stopped patrol car, once it has gone past a fine */
  aim() { const w = this.w, P = w.police; if (this.struggle || this.out || !P || !P.stars || P.stars < 2 && !this.refused || w.driving || w.home || this.busy || !(this.officers().some(q => q.d < 14) || P.units.some(u => u.arrived && Math.hypot(u.x - w.walker.x, u.z - w.walker.z) < 16))) return null; return { kind: 'surrender', text: 'Put your hands up' }; }
  act(v) {
    const w = this.w, P = w.police, m = this.me; w.play.close(); if (this.out) return; if (v === 'run') { this.refused = true; P.heat = Math.max(P.heat, 1.1); w.say(w.driving ? 'Put your foot down before they reach the door' : 'Do not let them get a hand on you', 2600); return; } if (v === 'go') return this.arrest(); if (v === 'owed') { const q = settle(this.d.cash, m.owed); if (!q.paid) return w.say('You have no money on you', 2400); this.d.l.pay(-q.paid); m.owed = q.owed; w.say(q.owed ? 'Paid R ' + q.paid + ' · R ' + q.owed + ' to go' : 'All paid up', 3000); return this.d.l.save(); } if (v === 'yard') return this.collect();
    if (v === 'pay' || v === 'low') {
      const fair = this.fine || fineFor(1, this.priors), n = Math.min(this.d.cash, v === 'low' ? Math.round(fair * .45 / 10) * 10 : fair), hot = this.hot;
      if (!taken(n, fair, m.bribes || 0)) { this.refused = true; P.heat = Math.max(P.heat, STARS2); P.why = 'You tried to buy an officer'; return w.say('“You think I am for sale? For R ' + n + '? Turn around!”', 3600); }
      this.d.l.pay(-n); m.bribes = (m.bribes || 0) + 1; this.clear(); if (hot) this.giveUp(); w.a.hap?.(); w.say(hot ? '“I never saw you. The car I saw.” · R ' + n : ['“I saw nothing. Go well.”', '“You were never here. Walk.”', '“A cold drink. That is all it was.”'][m.bribes % 3] + ' · R ' + n, 4200); this.d.l.save();
    }
  }
  /* out of the car; it is driven away while nobody looks */
  giveUp() { const w = this.w, c = w.car; w.shell.fade(() => { if (w.driving) { const x = c.x + Math.cos(c.yaw) * 2.4, z = c.z - Math.sin(c.yaw) * 2.4, f = w.resolve(x, z, .4); w.driving = false; Object.assign(w.walker, { x: f.x, z: f.z, y: w.groundAt(f.x, f.z), yaw: c.yaw, vx: 0, vz: 0, vy: 0 }); } c.speed = 0; c.root.visible = false; w.save?.(); }); }
  clear() { const P = this.w.police; P.heat = 0; P.stars = 0; P.bulletin.clear(); P.calls?.clear(); P.standDown(); this.asked = this.refused = false; }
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
    if (this.struggle || this.out || this.w.indoors.stations.on) return; this.w.life.event = 'arrest';
    const w = this.w, P = w.police, m = this.me, stars = Math.max(1, P.stars), due = fineFor(stars, this.priors), s = this.station(), a = w.a; if (this.busy) return; this.busy = true; const hot = this.hot; if (w.driving) { w.driving = false; w.car.speed = 0; } w.brawl.holster?.(); a.hap?.(); const ch = a.character, up = (c, t) => kneel(c, t ?? 1 / 60); ch.kneelT = 0;
    /* somebody is close enough to do it by hand, out in the open: you see it done. Otherwise it goes dark at once */
    const by = !w.indoors.H && !w.home && this.officers().filter(q => q.d < 16 && !q.o.in && !q.o.ac.fall && Math.abs(q.o.ac.pos.y - w.walker.y) < 1.5).sort((x, y) => x.d - y.d)[0]?.o, u = by && P.units.filter(q => Math.hypot(q.x - w.walker.x, q.z - w.walker.z) < 26 && Math.abs(q.v || 0) < .8).sort((x, y) => Math.hypot(x.x - w.walker.x, x.z - w.walker.z) - Math.hypot(y.x - w.walker.x, y.z - w.walker.z))[0];
    const book = () => { this.booked(stars, due, s, hot, ch); };
    if (by) { this.led = new Cuffing(this, by, u || null, broken => { this.led = null; if (broken) { this.busy = false; return; } book(); }); return; }
    ch.poser = up; book();
  }
  /* it goes dark: money, record and car are settled here, once */
  booked(stars, due, s, hot, ch) {
    const w = this.w, P = w.police, m = this.me, a = w.a;
    w.shell.fade(() => {
      if (ch.poser) ch.poser = null; if (this.out) { this.busy = false; return; }   /* shot while kneeling: the ambulance has you */ if (w.indoors.H) w.indoors.leave(); const q = settle(this.d.cash, due), c = w.car; if (q.paid) this.d.l.pay(-q.paid); m.owed += q.owed; m.arrests++; this.clear(); for (const u of [...P.units]) P.remove(u); if (c.root.visible && Math.hypot(c.x - w.walker.x, c.z - w.walker.z) < 120) { if (!hot) m.yard = { cls: c.clsId, hue: c.hue || .58, at: s?.name || '' }; c.root.visible = false; }
      a.player.hp = Math.max(a.player.hp, 60); const card = inside => w.shell.card('Released', (s?.name || 'The station') + ' · ' + (q.owed ? `R ${q.owed} owing` : `R ${due} paid`) + (m.yard ? ' · your car is in the yard' : '') + (inside ? ' · the way out is past the desk' : ''), true);
      this.busy = false; this.d.l.save(); w.save(); if (!s) { a.env.set({ time: (a.env.p.time + HELD) % 24 }); w.nightfall?.(); return card(); }
      /* settled: what follows is only shown (station.js) */ w.indoors.stations.begin({ s, done: (shown, inside) => { if (!shown) this.release(s); w.save(); card(inside); } });
    });
  }
  /* on foot outside any station: settle up, or fetch the car */
  desk() { const m = this.me; if (!m.owed && !m.yard) return null; const s = this.station(260); if (!s) return null; const f = this.front(s); return Math.hypot(f.x - this.w.walker.x, f.z - this.w.walker.z) < 7 ? { kind: 'desk', s, text: 'Speak to the desk at ' + s.name } : null; }
  talk(s) { const m = this.me, w = this.w; w.shell.talk('Desk sergeant', s.name, m.yard ? 'One car in the yard with your name on the form. The form also has a price on it.' : 'There is a balance on your file. We take cash, and we take it seriously.', [...(m.yard ? [['life:law:yard', 'Fetch the car', 'R ' + YARD]] : []), ...(m.owed ? [['life:law:owed', 'Pay what I owe', 'R ' + m.owed]] : []), ['close', 'Not now']], s.name); }
  collect() { const w = this.w, m = this.me, y = m.yard, c = w.car, p = w.walker; if (!y || !this.d.spend(YARD)) return; const n = w.graph.nearest(p.x, p.z, 60, true); c.setClass(y.cls); c.setHue(y.hue); const e = n?.edge, yaw = e ? Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z) : p.yaw; Object.assign(c, { x: n?.x ?? p.x + 3, z: n?.z ?? p.z, yaw, speed: 0, steer: 0 }); c.y = w.groundAt(c.x, c.z); c.root.visible = true; m.yard = null; this.d.l.save(); w.say('Your car is out front · F to get in', 3600); }
}
