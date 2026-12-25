// The people paid to stand at the door. Banks, supermarkets, filling stations and the bigger shops have a guard who walks a short beat out front with whatever the company could afford to issue.
// They come running for trouble they can see. Put a gun on one from close by, or from behind, and he may kneel and put his down; get it wrong and he shoots and calls it in. What they carried stays on the ground for you.
// The rules are pure and tested in node; Guards puts them on the pavement.
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { Shooter } from './armed.js';
import { dress } from './looks.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const HOLD = .55, NEAR = 12, REST = 30 * 60e3, PATIENCE = 9;
/* how likely each kind of door is to have somebody at it */
export const NEED = [[/amenity:bank/, 1], [/shop:(mall|jewelry|electronics)/, 1], [/shop:(supermarket|department_store|alcohol)/, .8], [/amenity:(fuel|hospital|nightclub|casino)/, .55], [/tourism:hotel/, .5], [/shop:(chemist|hardware|mobile_phone|clothes|convenience)|amenity:pharmacy/, .28], [/shop:|amenity:(bar|pub)/, .1]];
export const need = k => (NEED.find(([m]) => m.test(k)) || [0, 0])[1];
/* which doors in a tile have a guard: the ones that need one most first, never two within `gap` metres */
export function posts(doors, gap = 42, most = 22) {
  const l = []; for (const d of doors || []) { const n = need(d.k || ''), s = h1(Math.round(d.x), Math.round(d.z), 811); if (s < n) l.push({ id: 'gd' + Math.round(d.x) + '_' + Math.round(d.z), x: d.x, z: d.z, yaw: d.yaw, k: d.k, n: d.n, n0: n, seed: h1(Math.round(d.z), Math.round(d.x), 812) }); }
  l.sort((a, b) => b.n0 - a.n0 || a.seed - b.seed); const out = []; for (const p of l) { if (out.length >= most) break; if (!out.some(q => Math.hypot(q.x - p.x, q.z - p.z) < gap)) out.push(p); } return out;
}
/* what the company issued. A bank pays for better. */
export function issue(k, seed) { const l = /bank|jewel|mall/.test(k || '') ? ['shotgun', 'smg', 'pistol', 'rifle', 'shotgun'] : ['pistol', 'revolver', 'pistol', 'shotgun', 'revolver']; return l[Math.floor(seed * 97) % l.length]; }
/* a gun held on them for HOLD seconds: 'kneel' or 'shoot'. off: how far round from their own facing you stand (0 in front, PI behind). mates: other guards still on their feet close by. */
export function answer(d, off, mates, nerve) { if (d > NEAR) return 'shoot'; const pull = 1.05 - d / NEAR * .45 + (Math.abs(off) > 1.75 ? .6 : 0) - mates * .35; return pull > nerve ? 'kneel' : 'shoot'; }
/* somebody on their knees with their hands behind their head */
export function kneel(c, dt = 0) {
  const t = c.kneelT = Math.min(1, (c.kneelT || 0) + dt * 2.4), e = t * t * (3 - 2 * t), L = (a, b) => a + (b - a) * e, set = (o, x, y, z) => o.rotation.set(x, y, z);
  c.body.rotation.set(0, 0, 0); c.body.position.set(0, L(.96, .53), 0); c.hips.rotation.set(0, 0, 0); c.spine.rotation.set(L(0, .1), 0, 0); c.headG.rotation.set(L(0, .3), 0, 0);
  for (const [g, s] of [[c.legL, 1], [c.legR, -1]]) { set(g.up, L(0, -.12), 0, .1 * s); set(g.lo, L(.05, 1.68), 0, 0); set(g.end, L(0, .75), 0, 0); }
  for (const [g, s] of [[c.armL, 1], [c.armR, -1]]) { set(g.up, L(0, -2.35), 0, L(.1, .62) * s); set(g.lo, L(-.2, -2.05), 0, 0); }
}

export class Guards {
  constructor(life) { this.l = life; this.w = life.w; this.men = []; this.off = new Map(); this.t = 0; this.v = new THREE.Vector3(); this.unhear = null; }
  hear() { if (!this.unhear) this.unhear = this.w.sim.events.on(e => { if (e.by !== 'player' || !/^(fight|shot|kill|theft)$/.test(e.kind)) return; for (const g of this.men) if (g.state === 'beat' && Math.hypot(g.f.who.x - e.x, g.f.who.z - e.z) < (e.kind === 'shot' ? 48 : 30)) this.anger(g, e.kind); }); }
  plan() {
    const w = this.w, f = w.focus(), l = []; for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.doors?.length) continue; if (t.guardsOf !== t.doors.length) { t.guardsOf = t.doors.length; t.guards = posts(t.doors); } for (const p of t.guards) { const d = Math.hypot(p.x - f.x, p.z - f.z); if (d < 105) l.push([d, p]); } } return l.sort((a, b) => a[0] - b[0]);
  }
  update(dt) {
    const w = this.w, me = w.walker; this.hear(); if ((this.t -= dt) < 0) { this.t = .9; if (!w.home) for (const [d, p] of this.plan()) { if (this.men.length >= 4) break; if (d < 26 && !this.first || this.men.some(g => g.p === p) || (this.off.get(p.id) || 0) > Date.now() || w.tilePending(p.x, p.z)) continue; this.post(p); } this.first = false; }
    for (const g of [...this.men]) {
      const f = g.f, ac = f.ac, here = this.l.foes.includes(f), d = Math.hypot(f.who.x - me.x, f.who.z - me.z); if (!here || f.out) { if (f.out) this.off.set(g.p.id, Date.now() + REST); ac.character.poser = null; this.men.splice(this.men.indexOf(g), 1); continue; }
      if (ac.fall && !f.dropped) { f.dropped = true; g.hands = true; ac.sentry = null; ac.weaponPose = null; ac.character.setGun(null); w.brawl.lay(f.gun.kind, f.who.x, f.who.z, ac.yaw, 10); }   /* knocked over: it flies out of his hands */
      if (ac.fall || ac.state !== 'free') { if (ac.character.poser) { ac.character.poser = null; ac.character.kneelT = 0; } }
      if (d > 135) { this.gone(g); continue; }
      if (g.state === 'knelt') { ac.intent.mx = ac.intent.mz = 0; if (!ac.fall && ac.state === 'free') ac.character.poser = kneel; g.t += dt; if (d > 32 || g.t > 45) this.rise(g); continue; }
      if (g.state === 'angry') { if (!g.called && (g.t += dt) > 7) { g.called = true; if (w.police) { w.police.add(1.1); w.say('A guard has called it in', 2600); } } this.press(g, d, dt); continue; }
      if (ac.hp < f.hp0) { this.anger(g, w.driving || w.brawl.weapon !== 'fists' ? 'shot' : 'fight'); continue; } this.press(g, d, dt);
      if (g.state === 'beat' && !w.driving && !w.home && w.brawl.weapon !== 'fists' && w.brawl.weapon !== 'spray' && d < 13 && f.gun?.sees(ac.pos, w.a.player.pos)) { g.wary += dt; if (!g.told) { g.told = true; w.say('Guard: put that away, now', 2600); } if (g.wary > PATIENCE) this.anger(g, 'gun'); } else g.wary = Math.max(0, g.wary - dt * .5);
    }
  }
  /* is your gun on him? */
  press(g, d, dt) {
    const w = this.w, B = w.brawl; if (g.asked || w.driving || !B.aiming || B.weapon === 'fists' || B.weapon === 'spray' || d > 22) { g.on = 0; return; } const c = w.a.camera, p = g.f.ac.pos, v = c.getWorldDirection(this.v), x = p.x - c.position.x, y = p.y + 1.1 - c.position.y, z = p.z - c.position.z, L = Math.hypot(x, y, z) || 1;
    if ((x * v.x + y * v.y + z * v.z) / L < Math.cos(Math.max(.05, .45 / L))) { g.on = Math.max(0, g.on - dt); return; } if ((g.on += dt) < HOLD) return; g.asked = true;
    const me = w.walker, off = wrap(Math.atan2(me.x - g.f.who.x, me.z - g.f.who.z) - g.f.ac.yaw), mates = this.men.filter(o => o !== g && o.state !== 'knelt' && Math.hypot(o.f.who.x - g.f.who.x, o.f.who.z - g.f.who.z) < 24).length;
    if (answer(d, g.state === 'angry' ? 0 : off, mates, g.nerve + (g.state === 'angry' ? .25 : 0)) === 'kneel') this.down(g); else if (g.state !== 'angry') this.anger(g, 'gun');
  }
  post(p) {
    const w = this.w, c = Math.cos(p.yaw), s = Math.sin(p.yaw), ends = []; for (const q of [-1, 1]) { let far = 0; for (let k = 1; k <= 7; k++) { const x = p.x + c * q * k + s * .5, z = p.z - s * q * k + c * .5; if (w.bi.inside(x, z)) break; far = k; } ends.push({ x: p.x + c * q * far + s * .5, z: p.z - s * q * far + c * .5 }); }
    const n = this.l.foes.length; this.l.foesAt({ x: p.x + s * .8, z: p.z + c * .8 }, 1, 'Guards', 'post', false); const f = this.l.foes[n]; if (!f) return; const ac = f.ac, kind = issue(p.k, p.seed), long = kind !== 'pistol' && kind !== 'revolver';
    f.calm = true; f.hp0 = ac.hp; f.who.vest = p.seed > .45 ? 2 : 0; dress(ac, { tall: .97 + p.seed * .08, hat: p.seed > .3 ? 'cap' : 'beanie', bag: null, hue: .6, hatCol: '#1c2a3d' }); if (ac.brain) ac.brain.aggro = false; f.gun = new Shooter(w, ac, kind); if (!long) ac.character.setGun(null); f.armed = ac.sentry;
    const g = { p, f, state: 'beat', ends, to: 0, wait: p.seed * 5, nerve: .35 + ((p.seed * 7.31) % 1) * .75, on: 0, wary: 0, t: 0, stuck: 0 }; this.men.push(g); ac.sentry = (dt, P) => this.beat(g, dt, P, long);
  }
  /* up and down in front of the door, a look around at each end, and a look at you when you are close */
  beat(g, dt, P, long) {
    const w = this.w, ac = g.f.ac, it = ac.intent, x = ac.pos.x + w.origin.x, z = ac.pos.z + w.origin.z, to = g.ends[g.to], dx = to.x - x, dz = to.z - z, d = Math.hypot(dx, dz), nx = P.pos.x - ac.pos.x, nz = P.pos.z - ac.pos.z; ac.faceTarget = false; ac.wantBlock = false; it.run = false; it.analog = it.walk = true; it.mx = it.mz = 0; ac.weaponPose = long ? { mode: 'ready' } : null; if (g.state !== 'beat') return;
    if (g.wary > .1) { ac.yaw += wrap(Math.atan2(nx, nz) - ac.yaw) * Math.min(1, dt * 6); return; }
    if (g.wait > 0) { g.wait -= dt; ac.yaw += wrap(g.p.yaw + Math.sin(w.sim.time * .5 + g.p.seed * 9) * .7 - ac.yaw) * Math.min(1, dt * 2.5); return; }
    if (d < .5 || g.stuck > 1.2) { g.to = 1 - g.to; g.wait = 3 + ((g.p.seed * 31 + w.sim.time) % 5); g.stuck = 0; return; } g.stuck = Math.hypot(x - (g.lx ?? 1e9), z - (g.lz ?? 1e9)) < dt * .2 ? g.stuck + dt : 0; g.lx = x; g.lz = z; it.mx = dx / d * .55; it.mz = dz / d * .55;
  }
  anger(g, why) {
    if (g.state === 'angry') return; const f = g.f, ac = f.ac, w = this.w; g.state = 'angry'; g.t = 0; f.calm = false; ac.character.poser = null; if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; } ac.target = w.a.player; ac.weaponPose = null;
    if (why === 'fight') { ac.sentry = null; ac.character.setGun(null); g.hands = true; } else if (!f.dropped) { ac.sentry = f.armed; f.gun.rearm(); } if (why !== 'fight') w.say('Guard: drop it!', 1800);
  }
  down(g) {
    const w = this.w, f = g.f, ac = f.ac, me = w.walker; g.state = 'knelt'; g.t = 0; f.calm = true; f.dropped = true; if (ac.brain) ac.brain.aggro = false; ac.weaponPose = null; ac.faceTarget = false; ac.character.setGun(null); ac.sentry = () => { ac.intent.mx = ac.intent.mz = 0; }; ac.character.kneelT = 0;
    const a = Math.atan2(me.x - f.who.x, me.z - f.who.z); w.brawl.lay(f.gun.kind, f.who.x + Math.sin(a) * 1.3, f.who.z + Math.cos(a) * 1.3, a, 14); w.a.hap?.(); w.say('He has put it down. Take it and go', 2600); this.l.event = 'guard:knelt';
  }
  /* once you are away he gets up, and somebody hears about it */
  rise(g) { this.off.set(g.p.id, Date.now() + REST / 3); if (this.w.police) this.w.police.add(.7); this.w.say('The guard is on the radio', 2200); this.gone(g); }
  gone(g) { const i = this.l.foes.indexOf(g.f); g.f.ac.character.poser = null; if (i >= 0) { this.w.a.combat.remove(g.f.ac); this.l.foes.splice(i, 1); } const k = this.men.indexOf(g); if (k >= 0) this.men.splice(k, 1); }
  clear() { this.men.length = 0; this.first = true; }
  dispose() { this.unhear?.(); this.unhear = null; this.clear(); }
}
