// Simulation LOD tiers S0..S4 (gate 08, foundation): pure. Decides how much simulation each entity (car, pedestrian, prop) gets this frame.
//   S0 full: physics body / SOMA ragdoll, per-frame update       S1 near: kinematic + IK, 30 Hz
//   S2 mid: 1-D path following, 10 Hz, no collision              S3 far: statistical (lane flow / crowd density), 2 Hz
//   S4 asleep: not simulated, state frozen or fast-forwarded on wake
// Tier comes from distance (hysteresis so entities do not flicker), visibility and a hard per-tier BUDGET: when a tier is full the lowest-priority entities fall to the next tier.
export const TIERS = [
  { name: 'S0', maxDist: 25,  hz: 60, budget: 24 },
  { name: 'S1', maxDist: 70,  hz: 30, budget: 80 },
  { name: 'S2', maxDist: 160, hz: 10, budget: 300 },
  { name: 'S3', maxDist: 400, hz: 2,  budget: 2000 },
  { name: 'S4', maxDist: Infinity, hz: 0, budget: Infinity },
];
export class SimLod {
  constructor({ tiers = TIERS, hysteresis = 0.15 } = {}) { this.tiers = tiers; this.h = hysteresis; this.frame = 0; this.counts = tiers.map(() => 0); }
  // entities: [{ x, z, tier?, priority?, visible?, forceTier? }]; focus: {x,z}. Mutates e.tier and e.due (should it be updated this frame).
  assign(entities, focus, dt = 1 / 60) {
    this.frame++; const T = this.tiers; this.counts.fill(0);
    const ds = entities.map(e => Math.hypot(e.x - focus.x, e.z - focus.z));
    const want = entities.map((e, i) => {
      if (e.forceTier != null) return e.forceTier; const d = ds[i], cur = e.tier ?? T.length - 1; let t = 0; while (t < T.length - 1 && d > T[t].maxDist) t++;
      if (t > cur && d < T[cur].maxDist * (1 + this.h)) t = cur;   // stay in the nearer tier until clearly beyond its edge
      if (t < cur && d > T[t].maxDist * (1 - this.h)) t = cur;     // enter a nearer tier only when clearly inside it
      if (e.visible === false && t < 2) t = 2;                       // out of sight never needs full simulation
      return t;
    });
    const order = entities.map((_, i) => i).sort((a, b) => (entities[b].priority ?? 0) - (entities[a].priority ?? 0) || ds[a] - ds[b]);
    for (const i of order) { let t = want[i]; while (t < T.length - 1 && this.counts[t] >= T[t].budget && entities[i].forceTier == null) t++; entities[i].tier = t; this.counts[t]++; }
    for (const e of entities) { const hz = T[e.tier].hz; e.due = hz > 0 && (hz >= 1 / dt || (this.frame + (e.phase ?? 0)) % Math.max(1, Math.round(1 / dt / hz)) === 0); }
    return this.counts;
  }
}
