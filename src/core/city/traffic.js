// Traffic on a road graph (gate 05, foundation): pure, deterministic, no three.js. Cars follow a route (a polyline), keep a safe gap behind the car ahead (Intelligent Driver Model),
// and must hold a node token to cross a junction (first come first served), so two roads never put cars in the same box.
// Works on any graph with route(from,to): the open-world RoadGraph. Cars are 1-D on their route, not a physics sim. Lights, lanes, overtaking, parking and the
// physical-near / simplified-mid / lane-far tiers are not here.
import { mulberry32 } from '../util.js';

const IDM = { v0: 13, T: 1.4, a: 1.6, b: 2.2, s0: 2.5, len: 4.4 };
const polylen = pts => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return c; };
const at = (car, s) => {
  const c = car.cum, p = car.pts; s = Math.max(0, Math.min(s, c[c.length - 1])); let i = car.seg;
  while (i > 0 && c[i] > s) i--; while (i < c.length - 2 && c[i + 1] < s) i++; car.seg = i;
  const l = c[i + 1] - c[i] || 1, t = (s - c[i]) / l;
  return { x: p[i].x + (p[i + 1].x - p[i].x) * t, z: p[i].z + (p[i + 1].z - p[i].z) * t, hx: (p[i + 1].x - p[i].x) / l, hz: (p[i + 1].z - p[i].z) / l };
};
const keyOf = p => Math.round(p.x * 2) + ',' + Math.round(p.z * 2);

export class Traffic {
  constructor(graph, { seed = 1, junctionRadius = 9 } = {}) {
    this.g = graph; this.rand = mulberry32(seed); this.cars = []; this.R = junctionRadius; this.nodes = new Map(); this.t = 0; this.id = 0; this.junctionKeys = new Set();
    this.stats = { spawned: 0, arrived: 0, minGap: 1e9, overlaps: 0, steps: 0 };
  }
  clusters() {   // junctions closer than 30 m act as one box (one token): two tokens 15 m apart is how two cars wait on each other forever
    if (this._ck === this.junctionKeys.size) return this._cl; this._ck = this.junctionKeys.size;
    const keys = [...this.junctionKeys], pt = keys.map(k => k.split(',').map(Number)), par = keys.map((_, i) => i), f = i => par[i] === i ? i : (par[i] = f(par[i]));
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) if (Math.hypot(pt[i][0] - pt[j][0], pt[i][1] - pt[j][1]) < 20) par[f(i)] = f(j);
    this._cl = new Map(keys.map((k, i) => [k, 'c' + f(i)])); return this._cl;
  }
  spawn(from, to) {
    const pts = this.g.route(from, to); if (!pts || pts.length < 2) return null;
    const cum = polylen(pts); if (cum[cum.length - 1] < 40) return null;
    const car = { id: ++this.id, pts, cum, s: 0, v: 0, seg: 0, len: IDM.len, wait: 0, done: false, pos: null }; car.pos = at(car, 0);
    for (const o of this.cars) if (Math.hypot(o.pos.x - car.pos.x, o.pos.z - car.pos.z) < 12) return null;   // never spawn on top of another car
    this.cars.push(car); this.stats.spawned++; return car;
  }
  step(dt) {
    this.t += dt; this.stats.steps++; const R = this.R, cars = this.cars, cl = this.clusters();
    for (const car of cars) {
      let gap = 1e9, vl = car.v; const p = car.pos;
      for (const o of cars) {   // nearest car ahead ALONG MY ROUTE (sampled every 2 m up to 40 m), so bends and turns are seen
        if (o === car) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z; if (dx * dx + dz * dz > 1600) continue;
        const end = Math.min(40, car.cum[car.cum.length - 1] - car.s);
        for (let d = 0; d <= end; d += 2) {
          const q = d === 0 ? p : at(car, car.s + d), ex = o.pos.x - q.x, ez = o.pos.z - q.z;
          if (ex * ex + ez * ez > 4.84 || q.hx * o.pos.hx + q.hz * o.pos.hz < -0.2) continue;
          const g = d - o.len * 0.5 + (ex * q.hx + ez * q.hz) - o.len * 0.5; if (g < gap) { gap = Math.max(g, 0.05); vl = o.v; } break;
        }
      }
      if (car.holds && car.s > car.relS) { const hn = this.nodes.get(car.holds); if (hn && hn.holder === car) hn.holder = null; car.holds = null; }
      for (let i = 1; i < car.pts.length - 1; i++) {   // junction token: take it or stop at the line
        const sj = car.cum[i]; if (sj < car.s - R) continue; if (sj - car.s > 28) break; const key = cl.get(keyOf(car.pts[i])); if (!key) continue;
        let n = this.nodes.get(key); if (!n) this.nodes.set(key, n = { holder: null });
        if (n.holder === car && car.holds !== key) n.holder = null;
        if (n.holder && n.holder !== car && car.wait > 40 && n.holder.wait > 20) { n.holder.holds = null; n.holder = car; car.holds = key; car.relS = sj + R * 0.8; }   // the token belongs to a car that cannot use it
        if (n.holder === car) break;
        if (n.holder && (n.holder.done || n.holder.holds !== key || !cars.includes(n.holder))) n.holder = null;
        car.jkey = key; car.jd = sj - car.s;
        if (!n.holder) {   // grant to the car nearest the junction among those waiting for it
          let best = car, bd = car.jd; for (const o of cars) if (o !== car && o.jkey === key && o.jd < bd && o.jd >= -R && o.jd <= 28 && o.holds !== key) { best = o; bd = o.jd; }
          if (best === car) { n.holder = car; car.holds = key; let e = sj; for (let k = i + 1; k < car.pts.length - 1 && car.cum[k] - e < 40; k++) if (cl.get(keyOf(car.pts[k])) === key) e = car.cum[k]; car.relS = e + R * 0.8; break; }
        }
        const line = sj - car.s - R; if (line > 0.5 && line < gap) { gap = line; vl = 0; }   // a car already inside the zone is committed and keeps going (stopping there is how junctions gridlock)
        break;   // only the next junction ahead matters: holding two at once is how two cars deadlock each other
      }
      if (car.wait > 40 && gap < 8 && !cars.some(o => o.id < car.id && o.wait > 40 && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 14)) {   // one at a time
        gap = 8; vl = 3; }
      car.gap = gap; car.vl = vl;
      const dv = car.v - vl, sStar = IDM.s0 + Math.max(0, car.v * IDM.T + car.v * dv / (2 * Math.sqrt(IDM.a * IDM.b))), acc = IDM.a * (1 - (car.v / IDM.v0) ** 4 - (gap < 1e8 ? (sStar / Math.max(0.1, gap)) ** 2 : 0));
      car.v = Math.max(0, car.v + Math.max(-9, acc) * dt);
      // At a merge the leader can enter the lane inside the braking distance.
      // Reserve the next footprint before committing the new route position.
      const next = at(car, car.s + car.v * dt);
      const blocked = cars.some(o => {
        if (o === car || o.done) return false;
        const dx = o.pos.x-next.x, dz = o.pos.z-next.z;
        if (dx*dx+dz*dz > 30 || o.pos.hx*next.hx+o.pos.hz*next.hz < .4) return false;
        const conflicts = p => Math.abs(dx*p.hx+dz*p.hz) < IDM.len && Math.abs(dx*p.hz-dz*p.hx) < 1.85;
        return conflicts(next) || conflicts(o.pos);
      });
      if (blocked && car.wait < 40) car.v = 0;   // after 40 s of a standstill nobody can win, one car squeezes through and the knot unties
      else { car.s += car.v * dt; car.pos = next; }
      if (car.v >= 0.1) car.free = (car.free || 0) + dt; else car.free = 0;
      car.wait = car.v < 0.1 || (car.wait > 40 && car.free < 4) ? car.wait + (car.v < 0.1 ? dt : 0) : 0;   // keep squeezing for a few seconds once it starts moving
      if (car.s >= car.cum[car.cum.length - 1] - 1) car.done = true;
    }
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {   // safety accounting: same lane, same direction, closer than a car length is an overlap
      const a = cars[i], b = cars[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d > 30) continue;
      const ahead = dx * a.pos.hx + dz * a.pos.hz, lat = Math.abs(dx * a.pos.hz - dz * a.pos.hx);
      if (lat < 1.6 && Math.abs(ahead) < IDM.len * 0.9 && a.pos.hx * b.pos.hx + a.pos.hz * b.pos.hz > 0.5) this.stats.overlaps++; if (d < this.stats.minGap) this.stats.minGap = d;
    }
    for (const c of cars) if (c.done) this.stats.arrived++; this.cars = cars.filter(c => !c.done);
  }
  get stuck() { return this.cars.filter(c => c.wait > 60).length; }
}
