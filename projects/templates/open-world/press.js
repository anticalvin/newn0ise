// A crew that comes to you, anywhere in town and at any hour, more often after dark and more often still when you have just emptied one of their houses. You see them coming: they walk up, say what they want, and wait for an answer.
// Pay, talk your way past, or fight. Beat them and one of them has an address on him: the nearest crew house that is full. That is the round: they press you, you go to their place, they come back for it.
// odds(), size(), purse() and nerve() are pure (tools/press-test.mjs). The rest goes into Incidents.
import { steer } from './chase.js'; import { solid } from './armed.js';
import { CREWS, toll } from './turf.js';
export const GRUDGE = 15 * 60e3;
export const angry = (g, now) => !!g && now - g.t >= 0 && now - g.t < GRUDGE;
/* how likely the next thing that happens in the street is this one */
export const odds = (dark, shady, grudge) => Math.min(.75, .2 + (dark ? .14 : 0) + (shady ? .12 : 0) + (grudge ? .3 : 0));
/* how many come. A known name brings one more, a grudge another */
export const size = (r, fame, grudge) => Math.min(5, 2 + (r > .55 ? 1 : 0) + (fame > 45 ? 1 : 0) + (grudge ? 1 : 0));
export const purse = (r, n) => Math.round((260 + r * 420) * n / 10) * 10;
/* do they let you talk your way past? A known name helps, a grudge never does */
export const nerve = (fame, r, grudge) => !grudge && r < .3 + Math.min(.45, fame / 180);
const COME = ['Hey. You. Hold on a second.', 'We have been looking at you for three blocks.', 'Nice evening for a walk. Expensive, though.', 'Stop there, my friend. We only want to talk.'], BACK = ['You were in our house.', 'You have something of ours.', 'Remember us? You left the door open.'], PASS = ['They look at each other. Fine. Go', '“Leave it. I know that face.” They let you past'], pick = (l, r) => l[Math.floor(r * l.length) % l.length];

export const Press = {
  grudged() { const g = this.l.data.me.grudge; return angry(g, Date.now()) ? g : null; },
  /* one of their places was emptied, or they lost a fight they should have won */
  cross(crew) { this.l.data.me.grudge = { crew, t: Date.now() }; this.next = Math.min(this.next, 50 + Math.random() * 60); },
  /* They are standing somewhere ahead, and they stop talking when they see you. Everything after that is in the street: you can cross over, get in a car, run, show a gun, pay, stand your ground or swing first. */
  press({chapter=false,index=0}={}) {
    const w = this.w; if (!w.inTown) return false; const at = solid(w), line = (a, b) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / .6); for (let i = 1; i < n; i++) if (at(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; }; let p = null; for (let i = 0; i < 7; i++) { const q = this.place(28, 42, true); if (q && line(q, w.walker)) { p = q; break; } p ||= q; } if (!p) return false;   /* with open street between you and them, where there is any */ const r = Math.random(), g = chapter?null:this.grudged(), crew = chapter?CREWS[index%CREWS.length][0]:g ? g.crew : CREWS[Math.floor(r * 97) % CREWS.length][0]; if (!chapter&&!g && this.l.work.passes(crew)) return false;
    const from = this.l.foes.length; this.l.foesAt(p, chapter?2+(index>0&&index%3===2?1:0):size(r, this.l.mood?.fame || 0, !!g), crew, 'street',false,true,chapter); const men = this.l.foes.slice(from); if (!men.length) return false; const O = this.on = { kind: 'gang', men, crew, r, back: !!g, state: 'stand', t: 0, far: 0, n: men.length, hold: chapter?2+r*2:5 + r * 5,chapter };
    if(!chapter){ const a = men[0]; for (const f of men.slice(1)) if (!line(a.who, f.who)) { const i = men.indexOf(f), x = a.who.x + Math.cos(i * 2.1) * .9, z = a.who.z + Math.sin(i * 2.1) * .9, c = at(x, z) ? a.who : { x, z }; f.who.x = c.x; f.who.z = c.z; f.ac.pos.set(c.x - w.origin.x, w.groundAt(c.x, c.z), c.z - w.origin.z); f.ac.prev.copy(f.ac.pos); f.ac.dry = null; w.a.phys.teleport(f.ac); } }
    men.forEach((f, i) => { const ac = f.ac; f.calm = true; f.hp0 = ac.hp; f.armed = ac.sentry; f.gunned = !!f.gun; ac.character.setGun?.(null); if (ac.brain) ac.brain.aggro = false; const mid = i - (men.length - 1) / 2, lag = .25 + i * .35;
      ac.sentry = (dt, P) => {
        const dx = P.pos.x - ac.pos.x, dz = P.pos.z - ac.pos.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, it = ac.intent; ac.faceTarget = false; ac.weaponPose = null; it.run = false; it.analog = true; it.walk = true; it.mx = it.mz = 0; const turn = y => { ac.yaw += Math.atan2(Math.sin(y - ac.yaw), Math.cos(y - ac.yaw)) * Math.min(1, dt * 4); };
        if (O.state === 'leave') { it.mx = -ux; it.mz = -uz; turn(Math.atan2(-dx, -dz)); return; }
        if (O.state === 'stand') { if (O.seen && O.t > lag) turn(Math.atan2(dx, dz)); return; }   /* one after the other they turn their heads */
        if (O.t < lag && O.state === 'come') return;
        /* walking they keep abreast. At the end they spread out round you, each to a place of their own */
        const ring = O.state === 'ask' || L < 5.5, A = (O.side ??= Math.atan2(-ux, -uz)) + mid * .78, R = ring ? 1.75 + Math.abs(mid) * .12 : 2.6, side = mid * 1.25, tx = ring ? dx + Math.sin(A) * R : dx - ux * R + uz * side, tz = ring ? dz + Math.cos(A) * R : dz - uz * R - ux * side, D = Math.hypot(tx, tz);
        if (L > 7) O.side = Math.atan2(-ux, -uz); if (D > .35) { const k = Math.min(1, D * 1.3) * (L > 14 ? 1 : .8); it.mx = tx / D * k; it.mz = tz / D * k; it.run = L > 19 || O.chase; if (it.run) it.walk = false; } let go = Math.atan2(tx, tz); if (D > 1.2) { const k = Math.hypot(it.mx, it.mz); go = steer(f.nav ||= {}, f.who.x, f.who.z, go, w.sim.time, f.at ||= solid(w)); it.mx = Math.sin(go) * k; it.mz = Math.cos(go) * k; } turn(L < 7 || D < .35 ? Math.atan2(dx, dz) : go);
      }; });
    this.stats.pressed = (this.stats.pressed || 0) + 1; w.life.event = 'street:gang'; return true;
  },
  gang(dt) {
    const w = this.w, O = this.on, me = w.walker; if(O.chapter&&(w.home||w.knocked||w.a.online))return this.end(); const up = O.men.filter(f => !f.out && !f.fled && this.l.foes.includes(f)); O.t += dt; let d = 1e9, near = null; for (const f of up) { const k = Math.hypot(f.who.x - me.x, f.who.z - me.z); if (k < d) { d = k; near = f; } }
    if(!up.length&&O.chapter){const beat=O.men.some(f=>f.out||f.fled);O.men=[];this.end();if(beat)w.say('You held your ground. Keep going with your day.',3200);return;}
    if (!up.length) return O.men.some(f => f.out || f.fled) ? this.beaten() : this.end();
    const to = s => { O.state = s; O.t = 0; }, gun = w.brawl.gunOut, pace = Math.hypot(me.vx || 0, me.vz || 0);
    if (O.state !== 'fight' && up.some(f => f.ac.hp < f.hp0)) return this.gangUp();
    if (O.state === 'fight') { if (d > 95 || w.driving && d > 45) { w.say('You lost them', 2200); this.end(); } return; }
    if (O.state === 'leave') { if (d > 45 || O.t > 18) this.end(); return; }
    if (w.home || me.swimming || w.police?.stars) { if (d > 24 || O.t > 25) this.end(); return; }
    if (w.driving) { if (O.state !== 'stand' && !O.away) { O.away = true; w.say('They stop on the pavement and watch you go', 2600); } if (d > 30 || O.t > 30) this.end(); return; }
    if (d > 100 || O.t > 70) return this.end();
    if (O.state === 'stand') {
      if (!O.seen && d < 40 && !this.behind(me, near.who)) { O.seen = true; O.t = 0; w.say(up.length + ' of them up ahead. They have stopped talking, and they are looking at you', 4600); w.a.hap?.(); w.shell.score?.cue?.('star'); }
      if (O.seen && (O.t > O.hold || d < 9)) { to('come'); w.say('“' + pick(O.back ? BACK : COME, O.r) + '”', 3200); } return;
    }
    /* a gun changes the conversation: some think better of it, some have one too */
    if (!O.chapter && gun && d < 22 && !O.back) { if (!O.shown) { O.shown = true; if (!up.some(f => f.gunned) || O.r < .5) { to('leave'); return w.say('“Easy. Easy! We’re going.”', 2800); } w.say('“They’re strapped!”', 2200); return this.gangUp(); } } else if (!O.chapter && gun && O.back && d < 14) return this.gangUp();
    if (O.state === 'come') {
      O.far = pace > 2.4 && d > 9 ? O.far + dt : Math.max(0, O.far - dt); O.chase = O.far > 1.5 && O.r > .45; if (O.chase && !O.ran) { O.ran = true; w.say('“Running? Get after them!”', 2400); }
      if (O.far > (O.chase ? 11 : 5)) { to('leave'); return w.say(O.chase ? 'They give up, bent over and out of breath' : 'They let you go. This time', 2800); }
      if (d < 3.1&&O.chapter) { to('ask');O.chase=false;w.say("“You've got a problem? Keep walking, then.”",3200);return; }
      if (d < 3.1) { to('ask'); O.chase = false; const soft = Math.min(4, this.l.data.me.soft || 0); O.ask = Math.max(60, Math.round(toll(this.l.daily.cash, O.r) * (O.back ? 1.6 : 1) * (1 + soft * .25) / 10) * 10); w.a.hap?.(); w.say('“' + (O.back ? 'You took what was not yours. R ' + O.ask + ', now.' : soft > 1 ? 'You know how this works by now. R ' + O.ask + '.' : pick(['Everybody who walks here pays. R ' + O.ask + '.', 'Phone, wallet, whatever is in the bag. Or R ' + O.ask + ' and we forget it.', 'There is a toll on this pavement. R ' + O.ask + '.'], O.r)) + '”', 5200); }
      return;
    }
    if (O.state === 'ask') {
      if(O.chapter){if(d>5.5){to('leave');return;}if(O.t>3.5)this.turnOn(O.men);return;}
      if (d > 5.5) { to('come'); return; } if (O.t > 5 && !O.last) { O.last = true; w.a.hap?.(); w.say('“I will not ask a third time.”', 2200); }
      if (O.t > 8.5) { if (pace < .5 && nerve(this.l.mood?.fame || 0, O.r, O.back)) { to('leave'); this.l.data.me.soft = 0; return w.say(pick(PASS, O.r * 7 % 1), 3000); } this.gangUp(); }
    }
  },
  /* E while they stand round you */
  gangAim() { const O = this.on; return O?.kind === 'gang' && !O.chapter && O.state === 'ask' && O.t > .8 ? { kind: 'bag', text: 'Hand over R ' + Math.min(O.ask, this.l.daily.cash) } : null; },
  gangPay() { const w = this.w, O = this.on, n = Math.min(O.ask, this.l.daily.cash), m = this.l.data.me; if (n) this.l.pay(-n); O.took = n; if (O.back) m.grudge = null; m.soft = (m.soft || 0) + 1; O.state = 'leave'; O.t = 0; this.l.save(); w.a.hap?.(); w.say(n ? 'R ' + n + ' gone. They will remember that you pay' : 'You have nothing. They laugh and walk off', 3200); },
  gangSay(a) { const w = this.w; if (w.play.panel) w.play.close(); if (a.startsWith('go:')) return this.l.dens.act('go:' + a.slice(3)); },
  gangUp() { const O = this.on, P = this.w.a.player; if (O.state === 'fight') return; this.turnOn(O.men); for (const f of O.men) if (f.gunned && !f.out) { f.ac.sentry = f.armed; f.gun.rearm?.(); f.gun.t = 1.2 + Math.random(); f.ac.target = P; } },
  /* what they had is on the ground beside them: yours if you stop to pick it up, and somebody may be phoning meanwhile */
  beaten() {
    const w = this.w, O = this.on, n = purse(O.r, O.n) + (O.took || 0), down = O.men.filter(f => f.out), D = this.l.dens.list.filter(q => q.kind === 'crew' && this.l.dens.live(q)).sort((a, b) => (this.l.dens.name(b).startsWith(O.crew)) - (this.l.dens.name(a).startsWith(O.crew)) || a.d - b.d)[0];
    O.men = []; this.end(); this.stats.beaten = (this.stats.beaten || 0) + 1; this.l.data.me.beat = (this.l.data.me.beat || 0) + 1; this.l.data.me.soft = 0; w.life.event = 'street:beaten'; if (O.back) this.l.data.me.grudge = null; this.l.save();
    if (!down.length) return w.say('They ran, and took their money with them', 2800);
    const each = Math.max(10, Math.round(n / O.n / 10) * 10), E = this.l.daily.errands; down.forEach(f => E.cash(f.who.x, f.who.z, each)); w.say('Their pockets are on the pavement', 2600);
    if (D) E.cash(down[0].who.x, down[0].who.z, 0, { text: 'Pick up a folded note', got: () => w.shell.talk('A folded note', O.crew, 'An address. ' + this.l.dens.name(D) + '. Three cases, if nobody has moved them.', [['life:gang:go:' + D.id, 'Go there', D.d < 950 ? Math.round(D.d / 10) * 10 + ' m' : (D.d / 1000).toFixed(1) + ' km'], ['close', 'Not now']], 'A folded note') });
  },
};
