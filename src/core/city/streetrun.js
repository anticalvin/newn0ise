// Street run: an optional free-roam driving challenge. A route through the real road graph, checkpoints along it, a clock, splits and a par time. Pure logic (no three.js, no DOM)
// so it is tested in node. There is no fail state and nothing forces it on you: the run starts when you press K and ends when you finish or press K again.
import { mulberry32 } from '../util.js';

const polylen = pts => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return c; };

export class StreetRun {
  constructor(route, { spacing = 110, radius = 14, speed = 13 } = {}) {
    this.route = route; this.cum = polylen(route); this.length = this.cum[this.cum.length - 1]; this.radius = radius; this.cp = [];
    const n = Math.max(2, Math.round(this.length / spacing));
    for (let k = 1; k <= n; k++) this.cp.push(this.at(this.length * k / n));
    this.par = this.length / speed + 12; this.t = 0; this.next = 0; this.splits = []; this.done = false; this.cancelled = false;
  }
  at(s) {
    const c = this.cum; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++;
    const l = c[i + 1] - c[i] || 1, t = Math.min(1, Math.max(0, (s - c[i]) / l)), a = this.route[i], b = this.route[i + 1];
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }
  get target() { return this.done ? null : this.cp[this.next]; }
  /* advance the clock and test the player's position; returns the events of this step: 'checkpoint' (with index and split) and finally 'finish' */
  update(pos, dt) {
    if (this.done || this.cancelled) return [];
    this.t += dt; const out = [], T = this.cp[this.next];
    if (T && Math.hypot(pos.x - T.x, pos.z - T.z) < this.radius) {
      this.splits.push(this.t); out.push({ type: 'checkpoint', index: this.next, split: this.t });
      this.next++; if (this.next >= this.cp.length) { this.done = true; out.push({ type: 'finish', time: this.t, par: this.par, delta: this.t - this.par }); }
    }
    return out;
  }
  cancel() { this.cancelled = true; }
}

/* pick a destination 800-1500 m away along real drivable roads and return a StreetRun, or null if the loaded graph offers none. `rand` is deterministic (mulberry32). */
export function planRun(graph, from, seed = 1, { minD = 800, maxD = 1500 } = {}) {
  const rand = mulberry32(seed), cands = [];
  for (const n of graph.nodes.values()) { if (n.edges.size < 3) continue; const d = Math.hypot(n.x - from.x, n.z - from.z); if (d >= minD && d <= maxD) cands.push(n); }
  for (let tries = 0; tries < 10 && cands.length; tries++) {
    const g = cands[Math.floor(rand() * cands.length)], r = graph.route(from, g, { maxNodes: 6000 });
    if (r && r.length > 3) { const run = new StreetRun(r); if (run.length > 600 && run.length < 2600) return run; }
  }
  return null;
}
