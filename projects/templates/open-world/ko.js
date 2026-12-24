// Knocked out. You stay on the ground for as long as you like. One press (E, or use on a pad) lets the hours run past, and then you get up on your own feet where you fell.
// The hours and the health are pure and tested in node; Knockout does the lying down and the getting up.
export const HOURS = 3, RUN = 2.6, SETTLE = 1.1, WAKE_HP = .6;
const ease = u => u * u * (3 - 2 * u);
/* the clock while the hours run: u 0..1 through the wait, from the hour you fell */
export const clockAt = (from, u) => (from + HOURS * ease(Math.max(0, Math.min(1, u)))) % 24;
/* the health you wake with: never less than you had */
export const wakeHp = (hp, max) => Math.max(hp > 0 ? hp : 0, Math.round(max * WAKE_HP));
/* how long somebody lies there before the button shows, and whether a press counts yet */
export const canWake = t => t >= SETTLE;

export class Knockout {
  constructor(world) { this.w = world; this.down = false; this.t = 0; this.run = 0; addEventListener('keydown', e => this.key(e), true); }
  key(e) {
    if (!this.down || !this.w.active || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase();
    if (k === 'e' || k === 'enter' || k === ' ' || k === 'f') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.wake(); }
  }
  /* the prompt shows (shell.js draws it, like every other thing you can do) */
  get asking() { return this.down && !this.run && canWake(this.t); }
  /* called when the player's health runs out */
  fell() {
    const w = this.w, P = w.a.player; if (this.down) return; this.down = true; this.t = this.run = 0; w.life?.floored?.(); w.brawl.holster?.();
    if (P.state !== 'dead') { if (P.fall) { P.fall.dead = true; P.state = 'dead'; } else P.startDown({ x: Math.sin(P.yaw), z: Math.cos(P.yaw) }, 2, true); }
    P.hp = 0;
  }
  wake() { if (!this.down || this.run || !canWake(this.t)) return false; this.run = 1e-4; this.from = this.w.a.env.p.time; this.tick = 0; this.w.a.hap?.(); return true; }
  update(dt) {
    if (!this.down) return; const w = this.w, a = w.a; this.t += dt;
    if (!this.run) return;
    this.run += dt / RUN; this.tick += dt; if (this.tick > .05 || this.run >= 1) { this.tick = 0; a.env.set({ time: clockAt(this.from, this.run) }); }
    if (this.run >= 1) { w.nightfall?.(); this.rise(); }
  }
  /* the body on the ground becomes yours again: fall.js and actor.js play the getting up */
  rise() { const P = this.w.a.player; this.down = false; this.run = 0; P.hp = wakeHp(P.hp, P.maxHp || 120); P.state = 'down'; P.inv = 3; if (P.fall) { P.fall.dead = false; P.stateT = 1; } else { P.stateT = P.downDur || 1; P.onGround = true; } }
  /* leaving the world, arrested, or moved somewhere else: no lying about */
  clear() { if (!this.down) return; this.rise(); }
}
