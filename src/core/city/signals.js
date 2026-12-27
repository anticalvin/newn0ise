// Traffic signals for any road graph with nodes {k,x,z,edges:Set<{a,b,cls,c}>}. Pure and deterministic: the state of a light is a function of (node, time), so nothing needs saving
// and a car that streams back in finds the junction exactly where the clock puts it. Two phases (the approaches are split by bearing into two axes), amber, and an all-red clearance
// so a car that entered on amber is out before the cross traffic gets green. Junction rules are the public ones SUMO and every road authority use (fixed-time plan, offset per node).
const SIGNALISED = new Set(['motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary']);
export const PLAN = { greenA: 18, greenB: 14, amber: 3, allRed: 2 };
const CYCLE = PLAN.greenA + PLAN.greenB + 2 * (PLAN.amber + PLAN.allRed);
const rank = c => ({ motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5 }[c] || 1);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

const INNER = 30, bearing = (n, e) => { const o = e.a === n ? e.b : e.a; return Math.atan2(o.x - n.x, o.z - n.z); };

export class Signals {
  /* walk: metres the traffic waits further back at a light, so people can cross in front of it. None by default */
  constructor(walk = 0) { this.cache = new Map(); this.walk = walk; }
  /* A node is signalised when two different big roads cross: 3+ drivable edges, from 2+ ways of tertiary or larger, one of them secondary or larger (or a 4-way of tertiaries). Residential side streets stay unsignalised. */
  lit(node) {
    const sig = node.edges.size; if (node.sigN === sig && node.sigR === this.rev) return node.sig; const car = [...node.edges].filter(e => e.cls.car), big = car.filter(e => SIGNALISED.has(e.c)); let out = null;
    const ways = new Set(big.map(e => e.way)), main = big.length ? big.reduce((m, e) => rank(e.c) > rank(m.c) ? e : m, big[0]) : null;
    if (!this.skip?.(node) && car.length >= 3 && ways.size >= 2 && (rank(main.c) >= 6 || big.length >= 4)) {   // two different big roads cross, and one is secondary or larger (or it is a 4-way of tertiaries). A traffic circle has a rule of its own
      const ref = bearing(node, main);   // a slip road joining, a carriageway splitting or a motorway: roads that run together, not across each other, so nobody is stopped there
      if (big.some(e => Math.abs(Math.cos(bearing(node, e) - ref)) < .64) && !car.some(e => e.c === 'motorway')) out = { car, main, ref };
    }
    node.sigN = sig; node.sigR = this.rev; return node.sig = out;
  }
  /* Two carriageways that cross make two or four nodes a few metres apart. They are one crossing: one clock, one pair of directions, and nobody is stopped on the short pieces between them (inner). */
  group(node) { const l = [node], seen = new Set(l); for (let i = 0; i < l.length && l.length < 9; i++) for (const e of l[i].edges) { if (!e.cls.car || !(e.len < INNER)) continue; const o = e.a === l[i] ? e.b : e.a; if (!seen.has(o) && o.edges && this.lit(o)) { seen.add(o); l.push(o); } } return l; }
  info(node) {
    const sig = node.edges.size, c = this.cache.get(node.k);
    if (c && c.sig === sig && c.rev === this.rev) return c;
    let out = { sig, on: false }; const L = this.lit(node);
    if (L) {
      const all = this.group(node), head = all.reduce((m, n) => { const p = rank(n.sig.main.c), q = rank(m.sig.main.c); return p > q || p === q && n.k < m.k ? n : m; }), ref = head.sig.ref, axis = new Map(), inner = new Set(), back = new Map();
      for (const e of L.car) { if (e.len < INNER && all.includes(e.a === node ? e.b : e.a)) { inner.add(e); continue; } axis.set(e, Math.abs(Math.cos(bearing(node, e) - ref)) > 0.7071 ? 0 : 1); back.set(e, this.walk && e.len > 14 ? this.walk : 0); }
      out = { sig, on: true, axis, inner, back, n: all.length, offset: hash(head.k) * CYCLE, half: Math.max(...L.car.map(e => e.cls.w)) / 2 + 1 };
    }
    out.rev = this.rev; this.cache.set(node.k, out); return out;
  }
  /* 'green' | 'amber' | 'red' for a car arriving at `node` along `edge`, or null when the node has no signal. */
  state(node, edge, t) {
    const i = this.info(node); if (!i.on) return null; if (i.inner.has(edge)) return 'green';
    const ax = i.axis.get(edge); if (ax === undefined) return null;
    let u = (t + i.offset) % CYCLE; const P = PLAN;
    const seg = [['A', P.greenA, 'green'], ['A', P.amber, 'amber'], ['x', P.allRed, 'red'], ['B', P.greenB, 'green'], ['B', P.amber, 'amber'], ['x', P.allRed, 'red']];
    for (const [who, len, col] of seg) { if (u < len) return who === 'x' ? 'red' : (who === 'A') === (ax === 0) ? col : 'red'; u -= len; }
    return 'red';
  }
  /* approach list for drawing: one lamp per approach edge of every signalised node in `nodes` */
  approaches(node) { const i = this.info(node); return i.on ? [...i.axis.keys()].map(e => ({ edge: e, axis: i.axis.get(e), half: i.half + (i.back.get(e) || 0) })) : []; }
}
