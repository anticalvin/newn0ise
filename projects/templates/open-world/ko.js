// Knocked out. You stay on the ground: wait and you come round by yourself, or press once (E, or use on a pad) to let the hours run past. Either way you get up where you fell.
// Shot is another matter: that ends in an ambulance (rescue.js).
// The hours and the health are pure and tested in node; Knockout does the lying down and the getting up.
import { Rescue, endingOf, SELF } from './rescue.js';
export const HOURS = 3, RUN = 2.6, SETTLE = 1.1, WAKE_HP = .6;
const ease = u => u * u * (3 - 2 * u);
/* the clock while the hours run: u 0..1 through the wait, from the hour you fell */
export const clockAt = (from, u) => (from + HOURS * ease(Math.max(0, Math.min(1, u)))) % 24;
/* the health you wake with: never less than you had */
export const wakeHp = (hp, max) => Math.max(hp > 0 ? hp : 0, Math.round(max * WAKE_HP));
/* how long somebody lies there before the button shows, and whether a press counts yet */
export const canWake = t => t >= SETTLE;
// One current-state owner for the player body (rather than last frame's
// camera/manager flag). The seated rescue figure is intentionally separate.
export const physicalBodyOwns = (w, p = w.a.player) => !!(p && !w.driving && !w.god && !w.ko?.rescue?.flat && !w.ko?.rescue?.hidden && (p.fall || p.state === 'down' || p.state === 'getup' || p.state === 'dead'));
export function releaseStandingPose(p) {
  p.poseOverride = null; p.carryPose = null;
  if (p.character) { p.character.poser = null; if (p.fall || p.state === 'dead' || p.state === 'down') p.character.gaitLegW = 0; }
}


export class Knockout {
  constructor(world) { this.w = world; this.down = false; this.t = 0; this.run = 0; this.rescue = new Rescue(world); addEventListener('keydown', e => this.key(e), true); }
  key(e) {
    if (!this.down || !this.w.active || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase();
    if (k === 'e' || k === 'enter' || k === ' ' || k === 'f') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.wake(); }
  }
  /* the prompt shows (shell.js draws it, like every other thing you can do) */
  get asking() { return this.down && !this.run && canWake(this.t) && (!this.scene || this.rescue.stage !== 'out' && !this.rescue.skipping); }
  get text() { return this.scene ? 'DOWN BAD · Skip to hospital' : 'OUT COLD · Wake up later'; }
  /* the ambulance has you: the world moves you, not the controls */
  get scene() { return this.down && !!this.rescue.stage; }
  /* called when the player's health runs out */
  fell() {
    const w = this.w, P = w.a.player; if (this.down) return; this.down = true; this.t = this.run = 0; const hit = w.brawl.lastHit; w.life?.floored?.(); w.brawl.holster?.(); w.life?.daily?.law?.endGrip?.(); this.rescue.begin(endingOf(hit && { kind: hit.kind, ago: w.sim.time - hit.t }));
    w.say?.(this.scene ? 'DOWN BAD · Ambulance dispatched' : 'OUT COLD · Knocked unconscious', 3200);
    if (P.fall) { P.fall.dead = true; P.state = 'dead'; } else if (P.state !== 'dead') P.startDown({ x: Math.sin(P.yaw), z: Math.cos(P.yaw) }, 2, true);
    releaseStandingPose(P);
    P.hp = 0;
  }
  wake() { if (!this.down || this.run || !canWake(this.t)) return false; if (this.scene) return this.rescue.skip(); this.run = 1e-4; this.from = this.w.a.env.p.time; this.tick = 0; this.w.a.hap?.(); return true; }
  update(dt) {
    if (!this.down) return; const w = this.w, a = w.a; this.t += dt; this.rescue.update(dt); if (!this.down || this.scene) return;
    if (!this.run) { if (this.t > SELF && !this.rescue.law) this.rise(); return; }
    this.run += dt / RUN; this.tick += dt; if (this.tick > .05 || this.run >= 1) { this.tick = 0; a.env.set({ time: clockAt(this.from, this.run) }); }
    if (this.run >= 1) { w.nightfall?.(); this.rise(); }
  }
  /* the body on the ground becomes yours again: fall.js and actor.js play the getting up */
  rise() { const P = this.w.a.player; this.down = false; this.run = 0; this.rescue.end(); P.hp = wakeHp(P.hp, P.maxHp || 120); P.state = 'down'; P.inv = 3; if (P.fall) { P.fall.dead = false; P.stateT = 1; } else { P.stateT = P.downDur || 1; P.onGround = true; } }
  /* leaving the world, arrested, or moved somewhere else: no lying about */
  clear() { if (!this.down) return; if (this.scene) { this.rescue.free2(); return this.rescue.end(); } this.rise(); }
  /* out of the hospital door, already on your feet */
  finish() { this.down = false; this.run = 0; }
}
