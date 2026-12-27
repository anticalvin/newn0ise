// The three moments that make a fight worth being good at. Come up low behind somebody who has not noticed you and one move puts them out without a sound;
// turn a blow round at the last moment and your next hit always lands and always floors them; and the hit that ends a fight takes its time.
// The rules are pure, so node can test them. The blow itself is Core's own strike result (actor.js), so bodies fall the way they always do.
import { vary } from '../../../src/core/moves.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const REACH = 1.75, OPEN = .85;
/* are you behind them: close, and outside the half of the world they are facing. a: { x, z, yaw } */
export function behind(p, a) { const d = Math.hypot(p.x - a.x, p.z - a.z); return d < REACH && d > .05 && Math.abs(wrap(Math.atan2(p.x - a.x, p.z - a.z) - a.yaw)) > 1.75; }
/* does that one see it happen: near, on their feet, and looking that way */
export function sees(m, at) { const d = Math.hypot(at.x - m.x, at.z - m.z); return d < 14 && d > .05 && Math.abs(wrap(Math.atan2(at.x - m.x, at.z - m.z) - m.yaw)) < 1.05; }
export class Takedown {
  constructor(brawl) { this.b = brawl; this.open = 0; this.told = -99; this.t = 0; this.stats = { quiet: 0, counters: 0, last: 0 }; }
  get foes() { return this.b.w.life?.foes || []; }
  up(f) { return !f.out && f.ac && f.ac.hp > 0 && !f.ac.fall && !f.who.dead; }
  /* the one you could put out from here, or null */
  mark() {
    const w = this.b.w, p = w.walker; if (this.b.weapon !== 'fists' || !p.duck || p.c || p.m || w.driving) return null; let best = null, bd = 9;
    for (const f of this.foes) { if (!f.calm || !this.up(f) || f.ac.state !== 'free' || Math.abs(f.ac.pos.y - p.y) > .7) continue; const a = { x: f.who.x, z: f.who.z, yaw: f.ac.yaw }, d = Math.hypot(a.x - p.x, a.z - p.z); if (d < bd && behind(p, a)) { bd = d; best = f; } }
    return best;
  }
  /* true when the press was used up here */
  quiet() {
    const f = this.mark(); if (!f) return false; const b = this.b, w = b.w, p = w.walker, a = f.who, ac = f.ac, yaw = Math.atan2(a.x - p.x, a.z - p.z), d = { x: Math.sin(yaw), z: Math.cos(yaw) }; p.yaw = yaw; b.lock = a; b.move = vary('hook', {}, () => .5); b.act = b.move.anim; b.actT = b.move.hit[0] * .55; b.hitDone = true; b.next = false; b.stance = .8;
    const seen = this.foes.some(m => m !== f && this.up(m) && sees({ x: m.who.x, z: m.who.z, yaw: m.ac.yaw }, a)); const r = ac.receiveHit(w.a.player, { dmg: 999, kb: 1.4, stun: .3, hs: .06, snd: 'punch', zone: 'chest' }, d, { knock: true, unblockable: true }); if (r === 'ignore' || r === 'dodge') return true;   /* it did not land: nobody is out, and nothing is counted */
    a.dead = true; a.hitAt = w.sim.time; this.stats.quiet++; w.a.hap?.(); w.a.slowmo?.(.35, .4); if (seen) { b.report('fight', a.x, a.z, .8, 30, 12); w.say('They saw that', 2000); } else w.say('Nobody heard', 1600); return true;
  }
  /* you turned a blow round */
  turned() { this.open = OPEN; }
  /* what the next hit is worth: null for an ordinary one */
  counter() { if (!(this.open > 0)) return null; this.open = 0; this.stats.counters++; this.b.w.a.slowmo?.(.3, .32); return { dmg: 1.9, kb: 1.5 }; }
  /* somebody went out: was that the last of them */
  fell(a) { const p = this.b.w.walker, f = this.foes.find(q => q.who === a); if (!f || this.foes.some(m => m !== f && !m.calm && this.up(m) && Math.hypot(m.who.x - p.x, m.who.z - p.z) < 30)) return false; this.stats.last++; this.b.w.a.slowmo?.(.2, .85); this.zoom = 1; return true; }
  update(dt) { this.open = Math.max(0, this.open - dt); this.zoom = Math.max(0, (this.zoom || 0) - dt * 1.5); const T = this.b.w.sim.time; if ((this.t -= dt) > 0) return; this.t = .15; if (T - this.told > 25 && this.mark()) { this.told = T; this.b.w.say('Hit now: a quiet takedown', 2200); } }
}
