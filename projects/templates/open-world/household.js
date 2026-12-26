// What happens in a house once somebody knows you are there. People fight you, run for the door, reach for the phone, or put their hands up if you have a gun on them. Then the police come: to the front door first, a knock, and in.
// Everybody in here finds the way round the furniture and up the stairs (insides.js field), and nobody sees, hits or shoots through a wall. The choices are pure and tested in node.
import * as THREE from 'three';
import { RISE, field, reaction, core } from './insides.js';
import { toWorld, toHome } from './homeplan.js';
import { kneel } from './guards.js';
import { h1 } from './stalls.js';
import { rectAt } from './roomlight.js';
import { Rounds } from './rounds.js';
import { Hunch, notices, phones } from './hunch.js';

export const KNOCK = 5, KNOWN = 150, LETGO = 9, PHONE = 6;
/* how many of them come through the door for this many stars, and how far apart */
export const party = stars => stars <= 0 ? 0 : Math.min(4, 1 + Math.ceil(stars / 1.5));
/* is this gun pointed at somebody? off: how far your aim is from them, in radians */
export const held = (d, off, aiming) => aiming && d < 8 && Math.abs(off) < .16 + .35 / Math.max(1, d);
const PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = (l, r) => l[Math.floor(r * l.length) % l.length];
const PLEAD = ['Okay, okay! Take what you want.', 'Please. There is nothing worth that.', 'I did not see your face. I am looking at the floor.'], RUN = ['Help! Somebody is in my house!', 'I am going, I am going!'], DOOR = ['Police! Open the door!', 'Police! We know you are in there!', 'This is the police. Come out with your hands up.'];

/* does this knock keep them down? */
export const outcold = (falls, hp, max = 100) => falls >= 2 || hp < max * .45;
export const COUNTER = 4.5;   // seconds before somebody at a counter gets through
export class Household {
  constructor(indoors) { this.i = indoors; this.w = indoors.w; this.torch = null; this.rounds = new Rounds(this); this.dir = new THREE.Vector3(); this.stats = { froze: 0, fled: 0, called: 0, raids: 0 }; }
  get armed() { const b = this.w.brawl; return !!b && b.weapon !== 'fists' && b.weapon !== 'spray'; }
  /* they found you */
  react(q) { const H = this.i.H; if (q.role || q.desk || H.I.bank) return null; q.does = reaction(q.seed, q.brave, this.armed); q.brave = q.does === 'fight'; return q.does; }
  begun(q) { const w = this.w; if (q.does === 'freeze') this.freeze(q); else if (q.does === 'flee') { w.say('“' + pick(RUN, h1(q.seed, 1, 861)) + '”', 3000); this.stats.fled++; } }
  freeze(q) { q.does = 'freeze'; q.cold = 0; q.fights = false; const ac = q.ac; if (!ac) return; if (ac.brain) ac.brain.aggro = false; ac.weaponPose = null; ac.intent.mx = ac.intent.mz = 0; ac.character.kneelT = 0; ac.character.poser = q.kneel ||= (c, t) => kneel(c, t ?? 1 / 60); this.stats.froze++; this.w.life.event = 'in:froze'; this.w.say('“' + pick(PLEAD, h1(q.seed, 2, 861)) + '”', 3400); }
  thaw(q) { const c = q.ac?.character; if (c && c.poser === q.kneel) c.poser = null; }
  /* phoned, shouted or an alarm: they know which house it is */
  known(why) { const H = this.i.H; if (!H || H.known) return; H.known = .001; H.why = why; }

  /* ---- finding the way ---- */
  way(l, u, v, key) { const H = this.i.H, F = H.I.F, k = [key, l, Math.round(u / .3), Math.round(v / .3)].join(), M = H.ways ||= new Map(), had = M.get(key + l); if (had && (had.k === k || this.i.w.sim.time < had.t)) return had.f; const f = field(H.plans[l] || H.plans[0], F.w, F.d, u, v); M.set(key + l, { k, f, t: this.w.sim.time + .3 }); return f; }
  /* the direction for one person towards a place in the house, over the stairs when it is on the other floor. null: no way there */
  guide(q, a, b, l, key) {
    const H = this.i.H, S = H.plans[0].stair, [u, v] = toHome(H, q.x, q.z); let d; if (q.l === l || !S) d = this.way(q.l, a, b, key).way(u, v);
    else { const x = (S.x0 + S.x1) / 2, z = q.l ? S.hi + .42 : S.lo - .42; if (Math.hypot(x - u, z - v) < .55) { q.climb = { to: l, x, z, end: q.l ? S.lo - .42 : S.hi + .42 }; return [0, 0]; } d = this.way(q.l, x, z, 'stair').way(u, v); }
    if (!d) return null; const c = Math.cos(H.yaw), s = Math.sin(H.yaw); return [d[0] * c + d[1] * s, -d[0] * s + d[1] * c];
  }
  /* one step of the stairs */
  climb(q, dt) {
    const H = this.i.H, C = q.climb, S = H.plans[0].stair, w = this.w; if (!C || !S) { q.climb = null; return; } const s = Math.sign(C.end - C.z); C.z += s * dt * 1.9; const done = s > 0 ? C.z >= C.end : C.z <= C.end; if (done) C.z = C.end; q.h = RISE * Math.max(0, Math.min(1, (C.z - S.lo) / (S.hi - S.lo))); const p = toWorld(H, C.x, C.z), ac = q.ac; ac.pos.set(p.x - w.origin.x, H.base + q.h + .01, p.z - w.origin.z); ac.prev.copy(ac.pos); ac.yaw = H.yaw + (s > 0 ? 0 : PI); ac.vel.set(Math.sin(ac.yaw) * 1.9, 0, Math.cos(ac.yaw) * 1.9); w.a.phys?.teleport?.(ac); q.x = p.x; q.z = p.z; if (done) { q.l = C.to; q.climb = null; q.h = undefined; }
  }
  /* nothing at all between them and you, furniture included */
  open(q, u, v) { const P = this.i.H.plans[q.l] || this.i.H.plans[0], [a, b] = toHome(this.i.H, q.x, q.z), n = Math.ceil(Math.hypot(u - a, v - b) / .15); for (let i = 1; i < n; i++) { const x = a + (u - a) * i / n, z = b + (v - b) * i / n; for (const s of P.solid) if (Math.abs(s[0] - x) < s[2] + .16 && Math.abs(s[1] - z) < s[3] + .16) return false; } return true; }
  /* whoever is after you thinks for themselves in the same room, and is led there from any other */
  lead(q) {
    const ac = q.ac; ac.streetFloor = () => this.i.H ? this.i.H.base + (q.h ?? q.l * RISE) + .01 : ac.pos.y; if (ac.sentry === q.nav && q.nav) return; q.inner = ac.sentry; ac.sentry = q.nav ||= (dt, P) => {
      const I = this.i, H = I.H, it = ac.intent, me = this.w.walker; if (!H) return; if (q.climb) { it.mx = it.mz = 0; ac.weaponPose = null; return this.climb(q, dt); } if (ac.fall || ac.state === 'dead') { it.mx = it.mz = 0; return; }
      const [u, v] = toHome(H, me.x, me.z), same = q.l === I.L, near = Math.hypot(me.x - q.x, me.z - q.z), T = this.w.sim.time, M = H.hunch ||= new Hunch(), wall = !same || I.blocked(q, u, v);
      /* what they know, not where you are: seen with their own eyes, felt, or heard */
      q.sees = !wall && P.alive !== false && notices(near, wrap(Math.atan2(me.x - q.x, me.z - q.z) - ac.yaw), me.duck); if (q.sees || ac.hp < (q.hpL ?? ac.hp) && same) M.saw(u, v, I.L, T); else if (same && (me.speed || 0) > 3.2 && !me.duck && near < (wall ? 7 : 11)) M.heard(u, v, I.L, T); q.hpL = ac.hp;
      const sure = q.sees || M.sure(T); if (!sure && ac.state === 'free') return this.seek(q, dt, M); q.scan = 0; q.room = null; const clear = same && (near < 1.3 && !I.blocked(q, u, v) || (ac.character.gun ? !I.blocked(q, u, v) : this.open(q, u, v)));
      if (clear || ac.state !== 'free') { if (q.inner) q.inner(dt, P); else { ac.brain?.update(dt, P); ac.social?.update(dt, P); } return; }
      const A = M.at, d = this.guide(q, A.u, A.v, A.l, 'me'); ac.faceTarget = false; ac.wantBlock = false; ac.weaponPose = ac.character.gun ? { mode: 'ready' } : null; it.analog = true; it.run = near > 4; it.walk = !it.run; if (!d) { it.mx = it.mz = 0; return; } it.mx = d[0]; it.mz = d[1]; if (d[0] || d[1]) ac.yaw += wrap(Math.atan2(d[0], d[1]) - ac.yaw) * Math.min(1, dt * 10);
    };
  }

  /* lost you: to where they last knew you to be, and then through the rooms */
  seek(q, dt, M) {
    const H = this.i.H, ac = q.ac, it = ac.intent, R = this.rounds; ac.faceTarget = ac.wantBlock = false; ac.weaponPose = ac.character.gun ? { mode: 'ready' } : null; if (q.climb) { it.mx = it.mz = 0; return this.climb(q, dt); }
    if (q.scan > 0) { q.scan -= dt; R.halt(q); R.turn(q, q.at + Math.sin(q.scan * 2.6) * 1.7, dt, 5); return; }
    if (M.at && q.went !== M.at.n) { if (q.head !== M.at.n) { q.head = M.at.n; q.to = [M.at.u, M.at.v, M.at.l]; q.goT = 0; } const r = R.go(q, dt, 1); it.walk = false; it.run = r === false && !q.climb; if (r === false && (q.goT += dt) < 11) return; q.went = M.at.n; q.room = null; q.scan = 2.4; q.at = ac.yaw; return; }
    if (!q.room) { const [a, b] = toHome(H, q.x, q.z); q.room = q.to = M.next(H.plans.map(P => P.rooms), q.l, a, b, (l, x, z) => H.plans[l].stand(x, z)); q.goT = 0; if (!q.room) { q.scan = 3; q.at = ac.yaw; return; } if (!M.told) { M.told = true; this.w.say(q.role === 'cop' ? '“Check the rooms.”' : '“Where did you go?”', 2600); this.w.life.event = 'in:search'; } }
    q.to = q.room; const r = R.go(q, dt, 1); if (r === false && (q.goT += dt) < 14) return; q.room = null; q.scan = 2; q.at = ac.yaw;
  }
  /* it is over for them: out by the door they came in */
  depart(q, dt) {
    const H = this.i.H, F = H.I.F, P = H.plans[0], out = P.lift && H.level ? [core(F.w, F.d).x, core(F.w, F.d).back + .5] : [F.door, F.d / 2 - .6], ac = q.ac; if (ac.sentry !== q.walkout) ac.sentry = q.walkout ||= () => {}; ac.weaponPose = null; ac.faceTarget = ac.wantBlock = false; if (ac.brain) ac.brain.aggro = false; if (ac.character.gun) ac.character.setGun(null);
    q.to = [...out, 0]; q.goT = (q.goT || 0) + dt; const r = this.rounds.go(q, dt, .9); if (r === false && q.goT < 24) return; this.w.a.combat.remove(ac); this.i.people.splice(this.i.people.indexOf(q), 1);
  }

  /* ---- each frame ---- */
  update(dt, u, v) {
    const I = this.i, H = I.H, w = this.w, me = w.walker, b = w.brawl, aiming = this.armed && (b.aiming || b.stance > 0), yaw = b?.camYaw() || 0; this.beam(dt);
    if (H.siren !== undefined && !H.stopped && H.siren <= 0) this.known('alarm'); if (H.known) H.known += dt; if (H.counter > 0 && (H.counter -= dt) <= 0) { H.counter = 0; if (!this.clerk()) H.counter = undefined; else if (!H.known) { w.say('The counter has phoned the police', 2800); this.told(); } }
    for (const q of [...I.people]) {
      const ac = q.ac; if (ac) this.falls(q); if (!ac || ac.hp <= 0) { if (ac) this.thaw(q); continue; } if (q.role === 'cop' && !w.police?.stars) { if (!q.gone) { q.gone = true; q.goT = 0; if (!H.bye) { H.bye = true; w.say('“Nobody here. Let us go.”', 2800); } } this.depart(q, dt); continue; } q.gone = false; if (q.fights || q.role === 'cop') this.lead(q);
      if (H.I.bank || q.role || q.desk) continue; const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz), on = q.l === I.L && held(d, wrap(Math.atan2(dx, dz) - yaw), aiming) && !I.blocked(q, u, v);
      if (on && !q.asleep && q.does !== 'freeze' && !q.climb) { q.gun = (q.gun || 0) + dt; if (q.gun > .55) { if (!q.up) { q.up = .001; q.lives = true; } if (reaction(q.seed + 7, q.brave, true) === 'freeze') this.freeze(q); else q.gun = -6; } }
      if (q.does === 'freeze') { if (ac.fall) { this.thaw(q); q.does = 'call'; q.up = .001; continue; } ac.intent.mx = ac.intent.mz = 0; q.cold = on || d < 2.4 && q.l === I.L ? 0 : (q.cold || 0) + dt; if (q.cold > LETGO) { this.thaw(q); q.does = 'flee'; } }
      else if (q.does === 'flee') { if (q.climb) { this.climb(q, dt); continue; } ac.streetFloor = () => I.H ? H.base + (q.h ?? q.l * RISE) + .01 : ac.pos.y; const F = H.I.F, P = H.plans[0], out = P.lift && H.level ? [core(F.w, F.d).x, core(F.w, F.d).back + .5] : [F.door, F.d / 2 - .6], g = this.guide(q, ...out, 0, 'out'), [a, c] = toHome(H, q.x, q.z), it = ac.intent; it.analog = true; it.run = true; it.walk = false; it.mx = g ? g[0] : 0; it.mz = g ? g[1] : 0; if (g && (g[0] || g[1])) ac.yaw += wrap(Math.atan2(g[0], g[1]) - ac.yaw) * Math.min(1, dt * 10); q.ran = (q.ran || 0) + dt; if (d < 1.25 && q.l === I.L) { if ((q.jam = (q.jam || 0) + dt) > .5) { q.does = 'hide'; q.to = this.rounds.away(q, u, v); continue; } } else q.jam = 0; if (!q.l && Math.hypot(a - out[0], c - out[1]) < .6 || q.ran > 25) { w.a.combat.remove(ac); I.people.splice(I.people.indexOf(q), 1); I.log(H.I.id).took['gone/' + q.seed] = 1; w.say('The front door bangs. They are out, and shouting', 3000); this.told(); } }
      /* you were in the way out: into the room furthest from you, and phone from there */
      else if (q.does === 'hide') { const r = q.to && (q.hid = (q.hid || 0) + dt) < 12 ? this.rounds.go(q, dt, 1) : true; if (r === false) { ac.intent.walk = false; ac.intent.run = true; } else { ac.yaw = Math.atan2(-dx, -dz); if (!q.told && !phones(q.seed)) q.told = true; if (!q.told) { q.told = true; w.say('A door shuts, and somebody is talking fast behind it', 3200); this.told(); } } }
      else if (q.up && !q.fights && !q.told && phones(q.seed) && q.up > PHONE * .45 && !q.reach) { q.reach = true; w.say('They are reaching for a phone', 2200); }
      else if (q.up && !q.fights && !q.told && q.up > PHONE) { q.told = true; if (phones(q.seed)) { w.say('They have phoned the police', 2800); this.told(); } else { q.does = 'hide'; q.to = this.rounds.away(q, u, v); } }
    }
    this.raid(dt);
  }
  /* trouble where people work: whoever is still standing at a counter phones, once, after a moment. Stop them first and nobody knows */
  trouble() { const I = this.i, H = I.H; if (!H || H.I.den || H.I.bank || H.known || H.counter !== undefined || !this.clerk()) return; H.counter = COUNTER; this.w.say('Somebody at the counter is reaching for the phone', 2400); }
  clerk() { const I = this.i; return I.people.find(q => (q.desk || q.watch || q.role && q.role !== 'cop') && q.l === I.L && q.ac && q.ac.hp > 0 && !q.ac.fall && q.does !== 'freeze'); }
  told() { const w = this.w; this.stats.called++; this.known('phone'); w.police?.called(); }

  /* knocked down twice, or once when badly hurt already, and they stay down: no getting up again and again */
  falls(q) {
    const ac = q.ac, down = !!ac.fall || ac.state === 'down'; if (down && !q.fell && ac.hp > 0 && !q.role && !q.desk && !this.i.H.I.bank) { q.falls = (q.falls || 0) + 1; if (outcold(q.falls, ac.hp, ac.maxHp || 100)) { ac.hp = 0; ac.state = 'dead'; if (ac.fall) ac.fall.dead = true; ac.brain = null; } } q.fell = down;
    if (ac.hp <= 0 && !q.role) { const [u, v] = toHome(this.i.H, ac.pos.x + this.w.origin.x, ac.pos.z + this.w.origin.z), L = this.i.log(this.i.H.I.id), O = L.out ||= {}, had = O[q.seed]; O[q.seed] = [+u.toFixed(2), +v.toFixed(2), q.l, had?.[3] || 0]; if (!had) { this.w.say('Out cold. They are not getting up for a while', 2800); this.w.life.daily.errands.dropped({ kind: 'ped', seed: q.seed, x: ac.pos.x + this.w.origin.x, z: ac.pos.z + this.w.origin.z }, this.i.H.base + q.l * RISE + .01); } }
  }
  /* you come back the same day: whoever you left on the floor is still on the floor */
  lying(H, l) { const O = this.i.log(H.I.id).out; if (!O) return; for (const [seed, [u, v, L]] of Object.entries(O)) if (L === l && !this.i.people.some(q => String(q.seed) === seed)) { const q = this.i.body(l, +seed, { x: u, z: v, yaw: h1(+seed % 99991, 5, 671) * 6.28 }); q.done = q.fell = true; q.up = 1; q.ac.hp = 0; q.ac.state = 'dead'; q.ac.stateT = 60; } }

  /* ---- the police at the door ---- */
  raid(dt) {
    const I = this.i, H = I.H, w = this.w, P = w.police; if (!P) return; for (const o of P.officers) if (o.in) o.sees = !!I.people.find(q => q.ac === o.ac)?.sees; P.officers = P.officers.filter(o => !o.in || I.people.some(q => q.ac === o.ac)); if (P.seen && !H.known) this.known('seen');
    if (!P.stars || !H.known || H.known > KNOWN || w.ko.down) { if (!P.stars) H.raid = null; return; }
    const f = H.I.f, inside = P.officers.filter(o => o.in), out = P.officers.filter(o => !o.in && o.alive), R = H.raid ||= { t: 0, n: 0, next: 0, wait: 0 }; let at = 0;
    out.forEach((o, i) => { const s = (i % 2 ? 1 : -1) * (.7 + (i >> 1) * .9), x = f.x + f.nx * (1.3 + (i >> 1) * .5) + f.nz * s, z = f.z + f.nz * (1.3 + (i >> 1) * .5) - f.nx * s, d = Math.hypot(x - o.who.x, z - o.who.z), ac = o.ac; if (d < 1.6) at++; ac.weaponPose = o.kind ? { mode: 'ready' } : null; ac.sentry = () => { const dx = x - o.who.x, dz = z - o.who.z, m = Math.hypot(dx, dz) || 1, it = ac.intent; ac.wantBlock = ac.faceTarget = false; it.run = m > 5; it.mx = m > .5 ? dx / m : 0; it.mz = m > .5 ? dz / m : 0; if (m < .6) ac.yaw = Math.atan2(-f.nx, -f.nz); }; }); if (!out.length) return;
    R.wait += dt; if (!R.t && !at && R.wait < 12) return; if (!R.t) { w.a.fx?.play?.('crate', .9); w.say('“' + DOOR[Math.floor(Math.random() * DOOR.length)] + '”', 3600); w.life.event = 'in:police'; this.stats.raids++; } R.t += dt; if (R.t > 1.2 && R.t - dt <= 1.2) w.a.fx?.play?.('crate', .9);
    if (R.t < KNOCK || inside.filter(o => o.alive).length >= party(P.stars) || (R.next -= dt) > 0) return; R.next = 1.3; if (!R.n++) { w.a.fx?.play?.('glass', .5); w.a.fx?.play?.('crate', 1); w.say('They are coming in', 2400); } this.admit(out[0]);
  }
  admit(o) {
    const I = this.i, H = I.H, F = H.I.F, P = this.w.police, plan = H.plans[0], C = plan.lift && H.level ? core(F.w, F.d) : null, at = C ? { x: C.x, z: C.back + .8, yaw: 0 } : { x: F.door, z: F.d / 2 - .7, yaw: PI }; P.dismiss(o); const q = I.body(0, 7000 + P.stats.officers, { ...at, role: 'cop', name: 'officer' }, 'brawler'); P.uniform(q.ac, P.stats.officers % 2); if (o.ac.face !== undefined) { q.ac.face = o.ac.face; q.ac.faceId = o.ac.faceId; } if (q.ac.brain) { q.ac.brain.aggro = true; q.ac.brain.mode = 'approach'; } q.ac.target = this.w.a.player; q.who = P.badge(q.ac, P.stats.officers % 2); P.officers.push({ ac: q.ac, alive: true, u: o.u, who: q.who, in: true }); P.stats.officers++; return q;
  }
  /* you are out: so are they, a moment later, through the same door */
  left(H) { const P = this.w.police; if (!P) return; const n = P.officers.filter(o => o.in); P.officers = P.officers.filter(o => !o.in); for (const o of P.officers) { o.kind = null; o.ac.sentry = null; } if (n.length && P.stars) this.after = { t: 1, n: n.filter(o => o.alive).length, f: H.I.f, u: n[0].u }; }
  tick(dt) { const A = this.after; if (!A || (A.t -= dt) > 0) return; this.after = null; const P = this.w.police; if (!P?.stars || this.w.home) return; for (let i = 0; i < Math.min(3, A.n); i++) P.post(A.f.x + A.f.nx * (.9 + i * .7), A.f.z + A.f.nz * (.9 + i * .7), Math.atan2(A.f.nx, A.f.nz), i, A.u); }

  /* ---- the torch ---- */
  toggle() { const H = this.i.H; if (!H) return false; H.torch = !this.lit(); this.w.a.fx?.play?.('click', .8); this.w.a.hap?.(); this.w.life.event = 'in:torch'; return true; }
  /* on by itself in a room with no lamp on, until you say otherwise */
  lit() { const H = this.i.H; if (!H) return false; if (H.torch !== undefined) return H.torch; return this.i.dark && !this.lamp(...toHome(H, this.w.walker.x, this.w.walker.z)); }
  /* is a lamp on in the room this spot is in? */
  lamp(u, v) { const P = this.i.H.plans[this.i.L], r = rectAt(P.rooms, u, v); return (P.lit || []).some(l => l[3] > .3 && (!r || l[4] && l[4][0] === r[0] && l[4][2] === r[2])); }
  beam(dt) {
    const H = this.i.H, U = H.room?.mat?.userData.room, cam = this.w.a.camera, w = this.w; if (!U?.uTorch) return; const on = this.lit(); this.glow = (this.glow || 0) + ((on ? 1 : 0) - (this.glow || 0)) * Math.min(1, dt * 14); const [u, v] = toHome(H, cam.position.x + w.origin.x, cam.position.z + w.origin.z); cam.getWorldDirection(this.dir); const c = Math.cos(H.yaw), s = Math.sin(H.yaw), d = this.dir; U.uTorch.value.set(u, cam.position.y - H.base - .12, v, this.glow < .01 ? 0 : this.glow); U.uTorchD.value.set(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
    const f = w.brawl?.flash; if (f && this.glow > .1 && f.intensity < 1) { f.intensity = 1.1 * this.glow; f.position.copy(cam.position).addScaledVector(d, .9); }
  }
}
