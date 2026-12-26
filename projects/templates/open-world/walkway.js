// Where people on foot walk. Each street has two pavements, and a person keeps to one of them: past the end of a street they walk to the corner, look, and go straight over.
// Nobody walks along a carriageway: a pavement that lies in another road (the middle of a dual carriageway, a slip road) is not used at all.
import { carriageWidth, bayWidth, laneInfo, parkingOffset } from './roads.js';

const over = r => !!(r.deck || (r.bridge && r.bridge !== 'no') || Number(r.layer) > 0), under = r => !!(r.tunnel && r.tunnel !== 'no') || Number(r.layer) < 0;
const hypot = Math.hypot;
/* metres from a street's middle line to where people walk on it */
export const walkOffset = r => { const w = carriageWidth(r); return w ? (laneInfo(r).lanes ? w / 2 + (bayWidth(r) || parkingOffset(r) == null ? .95 : 1.42) : .3) : .3; };

/* the road whose carriageway holds this spot, or null. e: the street being walked, left out along with anything on another level. along: only roads running the same way */
export function roadUnder(graph, x, z, e, pad = .25, along = null) {
  const seen = new Set(), lvl = e ? over(e.r) : false;
  for (const dx of [-12, 12]) for (const dz of [-12, 12]) { const c = graph.cells.get(Math.floor((x + dx) / 128) + ',' + Math.floor((z + dz) / 128)); if (!c || seen.has(c)) continue; seen.add(c);
    for (const o of c) {
      if (o === e || !o.cls.car || o.c === 'track' || over(o.r) !== lvl || under(o.r)) continue; const ex = o.b.x - o.a.x, ez = o.b.z - o.a.z, L2 = ex * ex + ez * ez || 1, u = ((x - o.a.x) * ex + (z - o.a.z) * ez) / L2; if (u < -.02 || u > 1.02) continue;
      const w = carriageWidth(o.r) / 2 + pad, qx = x - o.a.x - ex * u, qz = z - o.a.z - ez * u; if (qx * qx + qz * qz >= w * w) continue;
      if (along) { const c = Math.abs(ex * along.x + ez * along.z) / Math.sqrt(L2); if (c < .75) continue; } return o;
    } }
  return null;
}
/* which sides of a street can be walked: { r, l } for right and left of a -> b. Worked out once a street. */
export function sides(graph, e) {
  if (e.walk) return e.walk; const hx = (e.b.x - e.a.x) / e.len, hz = (e.b.z - e.a.z) / e.len, off = walkOffset(e.r), ok = s => { let bad = 0, n = 0; for (const t of [.12, .37, .63, .88]) { n++; if (roadUnder(graph, e.a.x + hx * e.len * t - hz * off * s, e.a.z + hz * e.len * t + hx * off * s, e, .25, { x: hx, z: hz })) bad++; } return bad / n < .3; };
  return e.walk = { r: ok(1), l: ok(-1), off };
}
export const walkable = (graph, e) => { const s = sides(graph, e); return s.r || s.l; };
/* A mapped footpath often runs a little inside the kerb of the street beside it. How far to step aside, every 4 m of an edge and side, worked out once. */
function aside(graph, A, B, e, side) {
  const k = (e.a === A ? 1 : -1) * side, all = e.aside ||= {}; if (all[k]) return all[k]; const P = e.a, Q = e.b, n = Math.max(1, Math.ceil(e.len / 4)), out = []; let any = false;
  for (let i = 0; i <= n; i++) {
    const p = spot(P, Q, e, k, e.len * i / n); let x = p.x, z = p.z;
    for (let g = 0; g < 2; g++) { const o = roadUnder(graph, x, z, e, .35, { x: p.hx, z: p.hz }); if (!o) break; const ex = o.b.x - o.a.x, ez = o.b.z - o.a.z, L2 = ex * ex + ez * ez || 1, u = ((x - o.a.x) * ex + (z - o.a.z) * ez) / L2, qx = x - o.a.x - ex * u, qz = z - o.a.z - ez * u, d = hypot(qx, qz); if (d < .4) break; const f = (carriageWidth(o.r) / 2 + .6 - d) / d; x += qx * f; z += qz * f; }
    let dx = x - p.x, dz = z - p.z; const far = hypot(dx, dz) > 4.6; if (graph.wall && !far && graph.wall(x, z)) for (let q = .3; q <= 2.1; q += .3) { const X = x + p.hz * k * q, Z = z - p.hx * k * q; if (!graph.wall(X, Z)) { x = X + p.hz * k * .25; z = Z - p.hx * k * .25; break; } }   /* a building that stands over the pavement: round it, on the kerb */ dx = x - p.x; dz = z - p.z; if (!far && (dx || dz)) any = true; out.push(far ? 0 : dx, far ? 0 : dz);
  }
  return all[k] = any ? out : [];
}
/* how far short of a junction the pavement ends: at the kerb of the widest street that meets it there */
export function inset(node, e) {
  let m = 0; if (node.edges.size < 3) return 0; const hx = (e.b.x - e.a.x) / e.len, hz = (e.b.z - e.a.z) / e.len;
  for (const o of node.edges) { if (o === e || !o.cls.car || o.c === 'service') continue; const c = Math.abs((o.b.x - o.a.x) * hx + (o.b.z - o.a.z) * hz) / o.len; if (c > .86) continue; m = Math.max(m, (carriageWidth(o.r) / 2 + 1) / Math.sqrt(1 - c * c)); }
  return Math.min(m, e.len * .42);
}
/* the walked part of a street from node A to node B: start and length in metres */
export function reachOf(A, B, e) { const k = '_' + (e.a === A ? 1 : 0), v = A.edges.size * 64 + B.edges.size; if (e.reach?.[k]?.v === v) return e.reach[k]; const i = inset(A, e), j = inset(B, e); return (e.reach ||= {})[k] = { v, from: i, len: Math.max(.5, e.len - i - j) }; }
/* the spot s metres along, on side +1 (right of A -> B) or -1 */
export function spot(A, B, e, side, s) { const hx = (B.x - A.x) / e.len, hz = (B.z - A.z) / e.len, off = e.walk?.off ?? walkOffset(e.r); return { x: A.x + hx * s - hz * off * side, z: A.z + hz * s + hx * off * side, hx, hz }; }
/* side of A -> B that can be walked, given the wish */
export function sideFor(graph, e, A, want) { const s = sides(graph, e), f = e.a === A ? 1 : -1, ok = w => w * f > 0 ? s.r : s.l; return ok(want) ? want : ok(-want) ? -want : 0; }

/* the walk of one person over dt seconds at v metres a second. a: { ak, bk, t (0..1 of the walked part), dir, wside, leg }. pick(node, e) names the next street. clear(leg): may they step off the kerb yet? */
export function stroll(graph, a, e, v, dt, pick, clear, rng) {
  let dist = v * dt;
  for (let guard = 0; dist > 1e-6 && guard < 8; guard++) {
    if (a.leg) { const g = a.leg; if (g.road && !g.go) { if (!clear(g)) return true; g.go = true; } const room = g.d - g.s; if (dist < room) { g.s += dist; return true; } dist -= room; a.leg = null; continue; }
    const A = graph.nodes.get(a.ak), B = graph.nodes.get(a.bk); if (!A || !B) return false; if (!a.wside) a.wside = sideFor(graph, e, A, a.dir > 0 ? 1 : -1) || 1;
    const R = reachOf(A, B, e), room = (a.dir > 0 ? 1 - a.t : a.t) * R.len; if (dist < room) { a.t += a.dir * dist / R.len; return true; } dist -= room;
    const N = a.dir > 0 ? B : A, here = spot(A, B, e, a.wside, R.from + (a.dir > 0 ? R.len : 0)), next = pick(N, e);
    if (!next) { a.t = a.dir > 0 ? 1 : 0; a.dir = -a.dir; continue; }   // a dead end: back the way they came, on the same side
    const M = next.a === N ? next.b : next.a, Q = reachOf(N, M, next), near = [1, -1].filter(s => sideFor(graph, next, N, s) === s).map(s => { const p = spot(N, M, next, s, Q.from); return { s, p, d: hypot(p.x - here.x, p.z - here.z) }; }).sort((p, q) => p.d - q.d); if (!near.length) { a.t = a.dir > 0 ? 1 : 0; a.dir = -a.dir; continue; }
    const c = near.length > 1 && N.edges.size > 2 && rng() < .3 ? near[1] : near[0]; e = next; a.ak = N.k; a.bk = M.k; a.dir = 1; a.t = 0; a.wside = c.s;
    if (c.d > .4) { const mx = (here.x + c.p.x) / 2, mz = (here.z + c.p.z) / 2; a.leg = { x: here.x, z: here.z, hx: (c.p.x - here.x) / c.d, hz: (c.p.z - here.z) / c.d, d: c.d, s: 0, mx, mz, road: c.d > 2.2 && !!roadUnder(graph, mx, mz, null, 0) }; }
  }
  return true;
}
/* over to the other pavement in the middle of a street, straight across */
export function crossOver(graph, a, e) {
  const A = graph.nodes.get(a.ak), B = graph.nodes.get(a.bk); if (!A || !B || a.leg || !a.wside || !e.cls.car || sideFor(graph, e, A, -a.wside) !== -a.wside) return false; const R = reachOf(A, B, e), s = R.from + a.t * R.len, p = spot(A, B, e, a.wside, s), q = spot(A, B, e, -a.wside, s), d = hypot(q.x - p.x, q.z - p.z);
  a.wside = -a.wside; a.leg = { x: p.x, z: p.z, hx: (q.x - p.x) / d, hz: (q.z - p.z) / d, d, s: 0, mx: (p.x + q.x) / 2, mz: (p.z + q.z) / 2, road: true }; return true;
}
export function stand(graph, a, e) {
  if (a.leg) { const g = a.leg; return { x: g.x + g.hx * g.s, z: g.z + g.hz * g.s, yaw: Math.atan2(g.hx, g.hz) }; }
  const A = graph.nodes.get(a.ak), B = graph.nodes.get(a.bk); if (!A || !B) return null; if (!a.wside) { a.wside = sideFor(graph, e, A, a.dir > 0 ? 1 : -1); if (!a.wside) return null; }
  const R = reachOf(A, B, e), s = R.from + a.t * R.len, p = spot(A, B, e, a.wside, s), G = aside(graph, A, B, e, a.wside);
  if (G.length) { const n = G.length / 2 - 1, u = Math.max(0, Math.min(1, (e.a === A ? s : e.len - s) / e.len)) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i; p.x += G[i * 2] * (1 - f) + G[i * 2 + 2] * f; p.z += G[i * 2 + 1] * (1 - f) + G[i * 2 + 3] * f; }
  return { x: p.x, z: p.z, yaw: Math.atan2(p.hx * a.dir, p.hz * a.dir) };
}
/* no car will reach the crossing before you are over: cars is a list of { x, z, yaw, v } */
export function gapInTraffic(leg, cars, pace = 1.3) {
  const need = leg.d / pace + .8; for (const c of cars) { const rx = leg.mx - c.x, rz = leg.mz - c.z, d = hypot(rx, rz); if (d > 60) continue; const f = rx * Math.sin(c.yaw) + rz * Math.cos(c.yaw), side = Math.abs(rx * Math.cos(c.yaw) - rz * Math.sin(c.yaw)); if (side > leg.d / 2 + 2 || f < -4) continue; if (f < 6 || (c.v || 0) > .4 && f / c.v < need) return false; } return true;
}

/* how far to either side of the line people may walk, in metres: less beside parked cars that stand half on the kerb */
export const berth = e => e.berth ??= !e.cls.car ? .45 : bayWidth(e.r) || parkingOffset(e.r) == null ? .5 : .16;
/* A place of their own on the pavement: people keep left, each a little differently, step round whoever is in the way and fall in behind when there is no room.
   Moves a.wx, a.wz (metres off the line, eased so nobody jumps at a corner) and returns the pace, 0..1. near: the people about, { x, z, yaw, speed }. */
export function giveWay(a, room, near, dt, go = 1) {
  const hx = Math.sin(a.yaw), hz = Math.cos(a.yaw), lx = hz, lz = -hx, now = (a.wx || 0) * lx + (a.wz || 0) * lz; let want = room * (.42 + ((a.hue || 0) * 7.3 % 1 - .5) * .9), pace = 1, best = 3.4, lo = -room, hi = room;
  for (const b of near) {
    if (b === a || b.buddy === a.id && a.id != null || a.buddy && (a.buddy === b.id || a.buddy === b.buddy)) continue; const rx = b.x - a.x, rz = b.z - a.z, f = rx * hx + rz * hz; const side = rx * lx + rz * lz; if (f > -.7 && f < 2 && Math.abs(side) > .3 && Math.abs(side) < 1.3) side > 0 ? hi = Math.min(hi, Math.max(now + side - .66, Math.min(now, hi))) : lo = Math.max(lo, Math.min(now + side + .66, Math.max(now, lo)));   // somebody beside you: no drifting back into them
    if (f < .05 || f > best || Math.abs(side) > .62) continue;
    const same = Math.sin(b.yaw) * hx + Math.cos(b.yaw) * hz, going = (b.still || b.trip && !b.trip.go ? 0 : b.speed || 0) * same; if (going > (a.speed || 1.2) * .97 && f > .8) continue; best = f;
    const L = now + side + .68, R = now + side - .68; want = same < -.3 && L <= room + .2 ? L : Math.abs(R - now) < Math.abs(L - now) ? (R >= -room - .2 ? R : L) : (L <= room + .2 ? L : R);
    pace = same > .3 && f < 1.15 && Math.abs(side) < .45 ? Math.max(.25, Math.min(1, (f < .75 ? .7 : 1) * going / (a.speed || 1.2))) : 1;   // too close: drop back a little
  }
  want = lo > hi ? now : Math.max(lo, Math.min(hi, want)); const dx = lx * want - (a.wx || 0), dz = lz * want - (a.wz || 0), d = hypot(dx, dz), step = Math.min(d, .75 * dt * Math.max(.12, go * pace)); /* nobody glides sideways while they stand */ if (d > 1e-4) { a.wx = (a.wx || 0) + dx / d * step; a.wz = (a.wz || 0) + dz / d * step; } return pace;
}
/* a scrap of a path that leads nowhere: a few metres and then nothing. Turning round on one looks like somebody spinning on the spot */
export const stub = (o, node) => o.len < 9 && (o.a === node ? o.b : o.a).edges.size < 2;
/* somebody at your shoulder stays there when you turn a corner: they swing round to the new side at a walk */
export function shoulder(a, yaw, T) {
  const x = Math.cos(yaw) * a.by, z = -Math.sin(yaw) * a.by, dt = T - (a.bt ?? -9); a.bt = T; if (dt > 1 || a.bx === undefined) { a.bx = x; a.bz = z; return a; }
  const dx = x - a.bx, dz = z - a.bz, d = hypot(dx, dz), m = 1.1 * dt; if (d <= m) { a.bx = x; a.bz = z; } else { a.bx += dx / d * m; a.bz += dz / d * m; } return a;
}
/* people turn, they do not flip */
export function turned(a, yaw, T) { const dt = T - (a.yt ?? -9), was = a.yw; a.yt = T; if (was === undefined || dt > 1 || dt < 0) return a.yw = yaw; const d = Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)), m = 6.5 * dt; return a.yw = Math.abs(d) <= m ? yaw : was + Math.sign(d) * m; }

/* how far to step aside for the cars parked on or over the pavement: cars [x, z, yaw, half length, half width], (hx, hz) the way you walk. Metres to the left (+) of the path; it comes on and goes off over `ease` metres, so nobody jumps. `shut(x, z)` tells a side that is walled off. */
export function skirt(x, z, hx, hz, cars, shut = null, body = .32, ease = 1.7) {
  let best = 0; for (const [cx, cz, yaw, hl, hw] of cars) {
    const dx = cx - x, dz = cz - z, f = dx * hx + dz * hz, l = dx * hz - dz * hx, s = Math.abs(Math.sin(yaw) * hx + Math.cos(yaw) * hz), c = Math.sqrt(Math.max(0, 1 - s * s)), ef = hl * s + hw * c + body, el = hl * c + hw * s + body; if (Math.abs(f) > ef + ease || Math.abs(l) >= el) continue;
    const gap = Math.max(0, Math.abs(f) - ef) / ease, k = 1 - gap * gap * (3 - 2 * gap), a = l - el, b = l + el, near = Math.abs(a) <= Math.abs(b) ? a : b, far = near === a ? b : a, bad = q => shut && shut(x + dx + hz * (q - l), z + dz - hx * (q - l)), q = bad(near) && Math.abs(far) < 3.2 && !bad(far) ? far : near; if (Math.abs(q * k) > Math.abs(best)) best = q * k;
  } return best;
}
