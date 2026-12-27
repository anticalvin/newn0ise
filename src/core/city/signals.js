// Traffic signals for any road graph with nodes {k,x,z,edges:Set<{a,b,cls,c}>}. Pure and deterministic: the state of a light is a function of (node, time), so nothing needs saving
// and a car that streams back in finds the junction exactly where the clock puts it. Two phases (the approaches are split by bearing into two axes), amber, and an all-red clearance
// so a car that entered on amber is out before the cross traffic gets green. Junction rules are the public ones SUMO and every road authority use (fixed-time plan, offset per node).
const SIGNALISED = new Set(['motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary']);
export const PLAN = { greenA: 18, greenB: 14, amber: 3, allRed: 2 };
const CYCLE = PLAN.greenA + PLAN.greenB + 2 * (PLAN.amber + PLAN.allRed);
const rank = c => ({ motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5 }[c] || 1);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

export class Signals {
  /* walk: metres the traffic waits further back at a light, so people can cross in front of it. None by default */
  constructor(walk = 0) { this.cache = new Map(); this.walk = walk; }
  /* A node is signalised when two different big roads cross: 3+ drivable edges, from 2+ ways of tertiary or larger, one of them secondary or larger (or a 4-way of tertiaries). Residential side streets stay unsignalised. */
  info(node) {
    const sig = node.edges.size, c = this.cache.get(node.k);
    if (c && c.sig === sig && c.rev === this.rev) return c;
    const car = [...node.edges].filter(e => e.cls.car), big = car.filter(e => SIGNALISED.has(e.c));
    let out = { sig, on: false }; if (this.skip?.(node)) { out.rev = this.rev; this.cache.set(node.k, out); return out; }   // a traffic circle has a rule of its own
    const ways = new Set(big.map(e => e.way)), main = big.length ? big.reduce((m, e) => rank(e.c) > rank(m.c) ? e : m, big[0]) : null;
    if (car.length >= 3 && ways.size >= 2 && (rank(main.c) >= 6 || big.length >= 4)) {   // two different big roads cross, and one is secondary or larger (or it is a 4-way of tertiaries)
      const bearing = e => { const o = e.a === node ? e.b : e.a; return Math.atan2(o.x - node.x, o.z - node.z); };
      const ref = bearing(main), axis = new Map();
      for (const e of car) axis.set(e, Math.abs(Math.cos(bearing(e) - ref)) > 0.7071 ? 0 : 1);
      // a slip road joining, a carriageway splitting or a motorway: roads that run together, not across each other, so nobody is stopped there
      const across = big.some(e => Math.abs(Math.cos(bearing(e) - ref)) < .64), through = car.some(e => e.c === 'motorway');
      const back = this.walk && car.every(e => e.len > 19) ? this.walk : 0; if (across && !through) out = { sig, on: true, axis, offset: hash(node.k) * CYCLE, back, half: Math.max(...car.map(e => e.cls.w)) / 2 + 1 + back };
    }
    out.rev = this.rev; this.cache.set(node.k, out); return out;
  }
  /* 'green' | 'amber' | 'red' for a car arriving at `node` along `edge`, or null when the node has no signal. */
  state(node, edge, t) {
    const i = this.info(node); if (!i.on) return null;
    const ax = i.axis.get(edge); if (ax === undefined) return null;
    let u = (t + i.offset) % CYCLE; const P = PLAN;
    const seg = [['A', P.greenA, 'green'], ['A', P.amber, 'amber'], ['x', P.allRed, 'red'], ['B', P.greenB, 'green'], ['B', P.amber, 'amber'], ['x', P.allRed, 'red']];
    for (const [who, len, col] of seg) { if (u < len) return who === 'x' ? 'red' : (who === 'A') === (ax === 0) ? col : 'red'; u -= len; }
    return 'red';
  }
  /* approach list for drawing: one lamp per approach edge of every signalised node in `nodes` */
  approaches(node) { const i = this.info(node); return i.on ? [...i.axis.keys()].map(e => ({ edge: e, axis: i.axis.get(e), half: i.half })) : []; }
}
