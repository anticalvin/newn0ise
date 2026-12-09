// Pedestrians with utility AI (gate 05, foundation): pure, deterministic, no three.js, no LLM, no per-NPC model call.
// Each ped scores a few goals every ~1 s (a cheap, explainable function of time of day, weather, needs, nearby events) and walks toward the goal's place.
// Places are supplied by the caller (home, work, shop, park, shelter points). isRoadBusy(x0,z0,x1,z1) lets the caller make peds wait at a kerb for a gap in traffic.
import { mulberry32 } from '../util.js';

export const GOALS = ['work', 'shop', 'wander', 'home', 'shelter', 'flee'];
const hourOf = t => (t / 3600) % 24;
const bump = (h, c, w) => { const d = Math.min(Math.abs(h - c), 24 - Math.abs(h - c)); return Math.exp(-(d * d) / (2 * w * w)); };

// Utility of each goal, 0..1. Inputs: ped {need:{hunger,social}, work}, world {hour, rain, danger}.
export function utilities(p, w) {
  const h = w.hour, night = bump(h, 2, 3.5);
  return {
    work: p.work ? 0.9 * Math.max(bump(h, 8.5, 1.2), bump(h, 13, 0.8) * 0.5) * (1 - w.rain * 0.2) : 0,
    shop: 0.25 + 0.5 * p.need.hunger * (1 - night) * (1 - w.rain * 0.5),
    wander: 0.2 + 0.4 * p.need.social * (1 - night) * (1 - w.rain),
    home: 0.15 + 0.85 * Math.max(bump(h, 18, 1.5), night, bump(h, 22, 1.5)),
    shelter: w.rain > 0.35 ? 0.4 + w.rain * 0.7 : 0,
    flee: w.danger > 0 ? 0.6 + 0.4 * w.danger : 0,
  };
}

export class Pedestrians {
  constructor({ seed = 1, places, isRoadBusy = () => false } = {}) {
    this.rand = mulberry32(seed); this.places = places; this.isRoadBusy = isRoadBusy; this.peds = []; this.t = 8 * 3600; this.id = 0; this.world = { rain: 0, danger: 0, dangerAt: null };
  }
  spawn(home, work = null) {
    const r = this.rand, p = { id: ++this.id, x: home.x, z: home.z, home, work, need: { hunger: r(), social: r() }, goal: 'home', target: home, speed: 1.2 + r() * 0.4, think: r(), waiting: 0, wet: 0, sheltered: false, log: [] };
    this.peds.push(p); return p;
  }
  pick(p, w) {   // argmax with hysteresis (the current goal gets +0.1 so peds do not dither)
    const u = utilities(p, w); let best = p.goal, bv = -1; for (const g of GOALS) { const v = u[g] + (g === p.goal ? 0.1 : 0); if (v > bv) { bv = v; best = g; } } return best;
  }
  place(p, goal) {
    const P = this.places;
    if (goal === 'home') return p.home; if (goal === 'work') return p.work || p.home;
    if (goal === 'flee') { const d = this.world.dangerAt; if (!d) return p.home; const dx = p.x - d.x, dz = p.z - d.z, l = Math.hypot(dx, dz) || 1; return { x: p.x + dx / l * 60, z: p.z + dz / l * 60 }; }
    const list = goal === 'shelter' ? P.shelter : goal === 'shop' ? P.shop : P.park; if (!list || !list.length) return p.home;
    let b = list[0], bd = 1e18; for (const q of list) { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; b = q; } } return b;
  }
  step(dt) {
    this.t += dt; const w = { hour: hourOf(this.t), rain: this.world.rain, danger: this.world.danger };
    for (const p of this.peds) {
      p.think -= dt; p.need.hunger = Math.min(1, p.need.hunger + dt / 14400); p.need.social = Math.min(1, p.need.social + dt / 21600);
      if (w.rain > 0.2 && !p.sheltered) p.wet = Math.min(1, p.wet + dt / 120); else p.wet = Math.max(0, p.wet - dt / 600);
      if (p.think <= 0) {
        p.think = 1; const g = this.pick(p, w);
        if (g !== p.goal || g === 'flee') { if (g !== p.goal) p.log.push([Math.round(this.t), g]); p.goal = g; p.target = this.place(p, g); }
      }
      const dx = p.target.x - p.x, dz = p.target.z - p.z, d = Math.hypot(dx, dz);
      p.sheltered = p.goal === 'shelter' && d < 3;
      if (d < 1) { if (p.goal === 'shop') p.need.hunger = Math.max(0, p.need.hunger - dt / 300); if (p.goal === 'wander') p.need.social = Math.max(0, p.need.social - dt / 300); continue; }
      const v = p.goal === 'flee' ? p.speed * 2.2 : p.speed * (w.rain > 0.35 ? 1.25 : 1);
      const nx = p.x + dx / d * v * dt, nz = p.z + dz / d * v * dt;
      if (p.goal !== 'flee' && this.isRoadBusy(p.x, p.z, nx, nz)) { p.waiting += dt; continue; }
      p.waiting = 0; p.x = nx; p.z = nz;
    }
  }
}
