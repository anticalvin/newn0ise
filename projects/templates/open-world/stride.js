// How fast you want to go, from what your thumb or your fingers are doing. A little stick is a careful walk, a whole one a jog, and a jog kept up in one direction becomes a sprint by itself. Nothing here moves you: walker.js does.
// Pure, and the same at any frame rate (tools/stride-test.mjs).
import { PACE } from './walker.js';

export const STRIDE = { commit: .6, slip: .16, jog: 3.6, indoor: 2.5, rest: 2.5, push: .85, turn: .95 };
export const SPRINTS = [['auto', 'By itself', 'Keep going and you sprint'], ['hold', 'Hold', 'While Shift or the left stick is down'], ['toggle', 'Press', 'Once to start, again to stop']];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Stride {
  constructor() { this.t = 0; this.gap = 9; this.dir = null; this.on = false; this.was = false; this.tired = 0; }
  /* mx, mz: the way you ask to go, up to 1 long. o: { mode, held the run key is down, slow walk on purpose, calm a small room, aim eyes on a target, can breath left } → { run, top metres a second when not running, auto nobody pressed anything } */
  step(dt, mx, mz, o = {}) {
    const push = Math.min(1, Math.hypot(mx, mz)), mode = o.mode || 'auto', can = o.can !== false; this.tired = can ? Math.max(0, this.tired - dt) : STRIDE.rest;
    if (push < .08) { this.gap += dt; if (this.gap > STRIDE.slip) { this.t = 0; this.dir = null; if (this.gap > .3) this.on = false; } }   /* a thumb that slips for a moment does not cost you your stride */
    else {
      this.gap = 0; const a = Math.atan2(mx, mz), off = this.dir === null ? 0 : Math.abs(wrap(a - this.dir)); this.dir = this.dir === null ? a : this.dir + wrap(a - this.dir) * (1 - Math.exp(-6 * dt)); if (off > STRIDE.turn) { this.t = Math.min(this.t, STRIDE.commit * .4); this.dir = a; }
      if (push >= STRIDE.push && !o.slow && !o.aim && !o.calm) this.t = Math.min(2, this.t + dt); else this.t = Math.max(0, this.t - dt * 3);
    }
    const press = !!o.held && !this.was; this.was = !!o.held; if (mode === 'toggle' && press) this.on = !this.on; if (o.slow || !can) this.on = false;
    const asked = push > .1 && can && !o.slow && (this.on || mode !== 'toggle' && !!o.held), auto = !asked && mode === 'auto' && this.t >= STRIDE.commit && !this.tired && push > .1, run = asked || auto;
    /* half a stick is the walking pace; the rest of the way is the jog */
    const free = push < .5 ? PACE.walk * clamp(push / .5, .35, 1) : PACE.walk + (STRIDE.jog - PACE.walk) * clamp((push - .5) / (STRIDE.push - .5), 0, 1), top = o.slow ? PACE.walk * Math.max(.5, push) : Math.min(free, o.calm ? STRIDE.indoor : 9);
    return { run, auto, top };
  }
  rest() { this.t = 0; this.gap = 9; this.dir = null; this.on = false; }
}
/* how fast a car may go when the streets `d` metres ahead have not arrived yet: it eases off in time instead of stopping dead */
export const easeOff = (d, brake = 7, spare = 7) => Math.sqrt(2 * brake * Math.max(0, d - spare));
