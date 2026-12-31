// The runtime and deterministic template simulations use the same bounded 60 Hz clock.
export const FIXED = 1 / 60;
const EPSILON = 1e-9;

export class FixedStepper {
  constructor(tick, { maxSteps = 6, maxFrame = .25 } = {}) {
    this.tick = tick;
    this.maxSteps = maxSteps;
    this.maxFrame = maxFrame;
    this.reset();
  }

  advance(dt, {maxFrame=this.maxFrame,maxSteps=this.maxSteps}={}) {
    this.acc += Math.max(0, Math.min(dt, maxFrame));
    const available = Math.floor((this.acc + EPSILON) / FIXED);
    const steps = Math.min(available,maxSteps);
    for (let i = 0; i < steps; i++) {
      this.tick(this.t, this.t + FIXED, i);
      this.t += FIXED;
    }
    this.acc = Math.max(0, this.acc - available * FIXED);
    this.dropped += available - steps;
    this.steps += steps;
    return { steps, alpha: this.acc / FIXED };
  }

  advanceTo(now) {
    const before = this.dropped;
    const result = this.advance(now - (this.t + this.acc));
    if (this.dropped !== before) this.t = now - this.acc;
    return result;
  }

  reset() { this.acc = 0; this.t = 0; this.dropped = 0; this.steps = 0; }
}

// Four ticks cover 15 Hz. Keep older hosts on their tested 2-tick budget.
export const LEGACY_CLOCK_BUDGET=Object.freeze({maxFrame:.05,maxSteps:2});
export function gameplayClock(tick) {
  return new FixedStepper(tick,{maxFrame:.5,maxSteps:4});
}
// Consume elapsed time only when the local fixed-step preview owns simulation.
// Presentation remains capped independently, and a stalled frame never replays
// more than four ticks of latched input.
export function advanceGameplay(clock,elapsed,presentationDt,timeScale,localPreview) {
  return clock.advance((localPreview?elapsed:presentationDt)*timeScale,localPreview?undefined:LEGACY_CLOCK_BUDGET);
}
