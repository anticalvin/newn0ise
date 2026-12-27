// Traffic circles. The map draws one as a ring of one-way pieces, sometimes a metre long each; to a driver it is one place with one rule: whoever is on it goes first, whoever comes in waits for a gap.
// Pure: works on the street graph, node tests it (tools/traffic-flow-test.mjs).
import { direction } from './roads.js';
const heads = (e, from) => { const A = e.a === from ? e.a : e.b, B = e.a === from ? e.b : e.a; return Math.atan2(B.z - A.z, B.x - A.x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const start = e => { const d = direction(e.r); return d ? d === 1 ? e.a : e.b : null; }, end = e => e.a === start(e) ? e.b : e.a;
/* the circle a street piece belongs to: { x, z, r, set }, or null. Round it always goes to the right, as traffic here keeps left. */
export function circleOf(graph, e) {
  const v = graph.byTile.size; if (e.ring || e.ringV === v) return e.ring || null; e.ringV = v; e.ring = null; if (!e.cls.car || !start(e)) return null;
  const path = [e]; let cur = e, L = e.len, turn = 0;
  for (let k = 0; k < 130; k++) {
    const n = end(cur), h = heads(cur, start(cur)); let best = null, bt = -9; for (const o of n.edges) { if (o === cur || !o.cls.car || start(o) !== n) continue; const t = wrap(heads(o, n) - h); if (t > bt && t < 1.1) { bt = t; best = o; } }
    if (!best || bt < -.35) return null; turn += bt; if (best === e) break; if (path.includes(best) || (L += best.len) > 420) return null; path.push(best); cur = best; if (k === 129) return null;
  }
  if (Math.abs(turn - Math.PI * 2) > .5 || L < 24) return null; let x = 0, z = 0; for (const o of path) { x += (o.a.x + o.b.x) / 2 * o.len / L; z += (o.a.z + o.b.z) / 2 * o.len / L; }
  let lo = 1e9, hi = 0; for (const o of path) { const d = Math.hypot(o.a.x - x, o.a.z - z); lo = Math.min(lo, d); hi = Math.max(hi, d); } if (hi > lo * 1.7) return null;   // a block of one-way streets is not a circle
  const ring = { x, z, r: L / Math.PI / 2, L }; for (const o of path) o.ring = ring; return ring;
}
/* metres along the circle from one place to another, the way the traffic goes */
export const round = (R, ax, az, bx, bz) => { const d = Math.atan2(bz - R.z, bx - R.x) - Math.atan2(az - R.z, ax - R.x); return ((d % 6.28319) + 6.28319) % 6.28319 * R.r; };
/* may a car of length `long` come in at node N now? cars: [{ x, z, v, long, off }] on this circle, off: metres to where they leave it, if they have made up their mind */
export function gapOnCircle(R, N, long, cars, patient = false) {
  for (const c of cars) { const to = round(R, c.x, c.z, N.x, N.z), past = R.L - to, half = (c.long + long) / 2; if (past < half + 1.5) return false; if (c.off !== undefined && c.off < to - 1) continue; if (to < half + (patient ? .5 : 1.5 + Math.min(16, (c.v || 0) * 1.9))) return false; }
  return true;
}
/* a junction on a circle, or a few metres before one: no lights and no stop lines there */
export const byCircle = (graph, node) => { for (const e of node.edges) { if (!e.cls.car) continue; if (circleOf(graph, e)) return true; if (e.len < 40) for (const o of (e.a === node ? e.b : e.a).edges) if (o !== e && o.cls.car && circleOf(graph, o)) return true; } return false; };
