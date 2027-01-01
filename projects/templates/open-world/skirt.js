// People on foot go round things. Whoever wants to walk somewhere (police, crews, guards, somebody running away) gives a direction; when a car, a bench or a stall stands in it they aim for its nearer corner instead,
// keep to that side until they are past it, and take the other side if the first is shut. One rule for everybody in the street, so nobody pushes against a bonnet. around() is pure (tools/skirt-test.mjs).
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), LOOK = 2.6, BODY = .42;
/* a box { c, h, q } seen from (x, z): where that is in the box, and its half sizes grown by r */
const local = (b, x, z) => { const s = 2 * (b.q ? b.q[1] * b.q[3] : 0), c = b.q ? 1 - 2 * b.q[1] * b.q[1] : 1, dx = x - b.c[0], dz = z - b.c[2]; return [dx * c - dz * s, dx * s + dz * c, s, c]; };
/* is this point in the box */
export const holds = (b, x, z) => { const [u, v] = local(b, x, z); return Math.abs(u) < b.h[0] + .1 && Math.abs(v) < b.h[2] + .1; };
/* how far along (ux, uz) from (x, z) the box begins, or Infinity */
export function meets(b, x, z, ux, uz, r = BODY) {
  const [px, pz, s, c] = local(b, x, z), dx = ux * c - uz * s, dz = ux * s + uz * c, hx = b.h[0] + r, hz = b.h[2] + r; if (Math.abs(px) < hx && Math.abs(pz) < hz) return hx - Math.abs(px) < hz - Math.abs(pz) ? dx * px < 0 ? 0 : Infinity : dz * pz < 0 ? 0 : Infinity;   // up against it: only the way in is shut
  let lo = 0, hi = Infinity; for (const [p, d, h] of [[px, dx, hx], [pz, dz, hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p) >= h) return Infinity; continue; } const a = (-h - p) / d, e = (h - p) / d; lo = Math.max(lo, Math.min(a, e)); hi = Math.min(hi, Math.max(a, e)); } return lo < hi ? lo : Infinity;
}
/* the two corners you would walk to, to pass it on either side: angles from (x, z), the left one and the right one */
function corners(b, x, z, r) { const s = 2 * (b.q ? b.q[1] * b.q[3] : 0), c = b.q ? 1 - 2 * b.q[1] * b.q[1] : 1, mid = Math.atan2(b.c[0] - x, b.c[2] - z); let lo = 0, hi = 0; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i * (b.h[0] + r), v = j * (b.h[2] + r), X = b.c[0] + u * c + v * s - x, Z = b.c[2] - u * s + v * c - z; if (Math.hypot(X, Z) < .22) continue; const a = wrap(Math.atan2(X, Z) - mid); lo = Math.min(lo, a); hi = Math.max(hi, a); } return [mid + lo, mid + hi]; }
/* (ux, uz): the way somebody at (x, z) wants to go. boxes: what stands about, on the same floor. far: metres to where they are going. side: the side they are passing on already (-1, 1 or 0). Returns [ux, uz, side] */
export function around(x, z, ux, uz, boxes, far = 9, side = 0) {
  const look = Math.min(LOOK, far), near = (dx, dz, l = look) => { let b = null, d = l; for (const q of boxes) { const t = meets(q, x, z, dx, dz); if (t < d) { d = t; b = q; } } return b; }, first = near(ux, uz); if (!first) return [ux, uz, 0];
  const want = Math.atan2(ux, uz), [l, r] = corners(first, x, z, BODY + .1), ways = [[l, -1], [r, 1]].map(([a, k]) => { const dx = Math.sin(a), dz = Math.cos(a), shut = near(dx, dz, 1.1); return { dx, dz, k, cost: Math.abs(wrap(a - want)) + (shut && shut !== first ? 2.5 : 0) - (k === side ? 1.6 : 0) }; }); const w = ways[0].cost <= ways[1].cost ? ways[0] : ways[1]; return [w.dx, w.dz, w.k];
}
/* the things round somebody, looked up five times a second */
export function skirt(w, ac, dt) {
  const I = ac.intent; if (ac.isPlayer || ac.housed || ac.fall || ac.state !== 'free' || !w.life) return; const m = Math.hypot(I.mx, I.mz); if (m < .15) { ac.passing = 0; return; } const x = ac.pos.x + w.origin.x, z = ac.pos.z + w.origin.z, goal = ac.goal && w.sim.time - ac.goal.t < 1 ? ac.goal : null, S = ac.about ||= { t: 0, l: [] };
  if ((S.t -= dt) <= 0) { S.t = .2; const y = ac.pos.y; S.l = [...w.life.boxes(x, z), ...w.life.cars(x, z, !!ac.doorApproach)].filter(b => b.c[1] + b.h[1] > y + .34 && b.c[1] - b.h[1] < y + 1.5 && Math.hypot(b.c[0] - x, b.c[2] - z) < 3.4 + Math.hypot(b.h[0], b.h[2])).map(b => ({ c: [...b.c], h: b.h, q: b.q })); if (goal) S.l = S.l.filter(b => !holds(b, goal.x, goal.z)); }   // the car they are going to is no obstacle
  if (!S.l.length) { ac.passing = 0; return; } const P = goal ? { x: goal.x - w.origin.x, z: goal.z - w.origin.z } : ac.target?.pos || w.a.player.pos, far = Math.hypot(P.x - ac.pos.x, P.z - ac.pos.z), to = (P.x - ac.pos.x) * I.mx + (P.z - ac.pos.z) * I.mz > .9 * far * m ? far - .5 : 9, [ux, uz, k] = around(x, z, I.mx / m, I.mz / m, S.l, to, ac.passing || 0);
  if (k) { I.mx = ux * m; I.mz = uz * m; ac.passT = .5; ac.passing = k; } else if ((ac.passT = (ac.passT || 0) - dt) <= 0) ac.passing = 0;
}
