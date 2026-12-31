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

  advance(dt) {
    this.acc += Math.max(0, Math.min(dt, this.maxFrame));
    const available = Math.floor((this.acc + EPSILON) / FIXED);
    const steps = Math.min(available, this.maxSteps);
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

// Four ticks cover 15 Hz. Discard longer stalls instead of replaying stale input.
export function gameplayClock(tick) {
  return new FixedStepper(tick, { maxFrame: .5, maxSteps: 4 });
}
