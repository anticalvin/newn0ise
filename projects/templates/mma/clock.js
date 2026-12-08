// Time-stamped input and the fixed stepper. Devices push events stamped with the time they happened (event.timeStamp); the stepper asks for the input
// frame of each 60 Hz tick and gets exactly the events whose time falls inside it. So a recorded stream gives the same fight at 30, 60, 144 or 240 fps:
// the render rate only decides how many ticks run per frame, never which tick a press lands in. A press and release inside one tick still counts for that tick.
import { DT } from './data.js';

export class Controller {
  constructor() { this.q = []; this.held = 0; this.pulse = 0; this.x = 0; this.y = 0; this.log = null; this.t0 = 0; }
  // ev: {t (seconds), type:'down'|'up'|'axis', btn, x, y}. Events must arrive in time order per device (browsers guarantee this).
  push(ev) { this.q.push(ev); if (this.log) this.log.push(ev); }
  // the input frame for the tick ending at tEnd (seconds): f/s are the stick in screen terms (x right, y up); the game maps them to the fight frame
  frame(tEnd) {
    let i = 0; for (; i < this.q.length && this.q[i].t <= tEnd; i++) { const e = this.q[i]; if (e.type === 'down') { this.held |= e.btn; this.pulse |= e.btn; } else if (e.type === 'up') this.held &= ~e.btn; else { this.x = e.x; this.y = e.y; } }
    if (i) this.q.splice(0, i); const btn = this.held | this.pulse; this.pulse = 0; return { x: this.x, y: this.y, btn };
  }
  clear() { this.q.length = 0; this.held = this.pulse = 0; this.x = this.y = 0; }
}

// accumulate real time, run whole ticks. `tick(tStart, tEnd)` runs one simulation step. Returns the interpolation alpha for rendering.
export class FixedStepper {
  constructor(tick, o = {}) { this.tick = tick; this.acc = 0; this.t = 0; this.maxSteps = o.maxSteps || 6; this.dropped = 0; this.steps = 0; }
  advance(dt) {
    this.acc += Math.min(dt, 0.25); let n = 0;
    while (this.acc >= DT - 1e-9) { this.tick(this.t, this.t + DT); this.t += DT; this.acc -= DT; n++; if (n >= this.maxSteps) { this.dropped += Math.floor(this.acc / DT); this.acc %= DT; break; } }
    this.steps += n; return { steps: n, alpha: this.acc / DT };
  }
  // time-driven variant for the game: run to real time `now` (seconds). If the frame was too long, ticks are dropped and the clock is re-aligned to `now`.
  advanceTo(now) { const before = this.dropped, r = this.advance(now - (this.t + this.acc)); if (this.dropped !== before) { this.t = now - this.acc; } return r; }
  reset() { this.acc = 0; this.t = 0; this.dropped = 0; this.steps = 0; }
}
