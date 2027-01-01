// How a police car gets to you: a body of its own on a road of its own. It keeps to its side of the road, brakes for whatever stands in front, goes round what does not move,
// and is never inside a wall or another car. Pure: the world is handed in, so node can test it (tools/patrolcar-test.mjs).
export const LONG = 2.4, WIDE = .98, KEEP = .8;   // half the length, half the width, how far left of the middle of the road
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* two boxes on the ground, { x, z, yaw, l, w }: do they touch? */
export function touch(a, b, pad = .1) {
  const al = (a.l ?? LONG) + pad, aw = (a.w ?? WIDE) + pad, bl = b.l ?? LONG, bw = b.w ?? WIDE, dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > (al + bl + aw + bw) ** 2) return false;
  const A = [Math.sin(a.yaw), Math.cos(a.yaw)], B = [Math.sin(b.yaw), Math.cos(b.yaw)], c = Math.abs(A[0] * B[0] + A[1] * B[1]), s = Math.abs(A[0] * B[1] - A[1] * B[0]);
  if (Math.abs(dx * A[0] + dz * A[1]) > al + bl * c + bw * s || Math.abs(dx * A[1] - dz * A[0]) > aw + bl * s + bw * c) return false;
  return Math.abs(dx * B[0] + dz * B[1]) <= bl + al * c + aw * s && Math.abs(dx * B[1] - dz * B[0]) <= bw + al * s + aw * c;
}
export const corners = (x, z, yaw, l = LONG, w = WIDE) => { const s = Math.sin(yaw), c = Math.cos(yaw); return [[l, w], [l, -w], [-l, w], [-l, -w], [l, 0], [-l, 0], [0, w], [0, -w]].map(([f, r]) => [x + s * f + c * r, z + c * f - s * r]); };
/* the first thing in the way: metres of clear road in front of the bumper, and what it is */
export function gapAhead(u, bodies, reach = 34) {
  const hx = Math.sin(u.yaw), hz = Math.cos(u.yaw); let gap = 1e9, who = null; for (const b of bodies) { const dx = b.x - u.x, dz = b.z - u.z, f = dx * hx + dz * hz; if (f < 0 || f > reach + 6) continue; const c = Math.abs(Math.cos(b.yaw - u.yaw)), s = Math.abs(Math.sin(b.yaw - u.yaw)), bl = b.l ?? LONG, bw = b.w ?? WIDE; if (Math.abs(dx * hz - dz * hx) > WIDE + bw * c + bl * s + .25) continue; const g = f - LONG - bl * c - bw * s; if (g < gap) { gap = g; who = b; } }
  return { gap, who };
}
/* the speed from which it can still stop, or fall in behind something that is moving */
export const pace = (gap, lead = 0, hold = 1.6, brake = 7) => Math.sqrt(Math.max(0, 2 * brake * (gap - hold)) + (gap > hold ? lead * lead : Math.max(0, lead - 1) ** 2));
/* how fast it wants to go after you: a call-out is brisk, a chase goes as fast as you do and a little more, up to what that many stars send */
export const SPEEDS = [26, 30, 37, 44, 49, 53];
export function chase(stars, you, d, plain = 20) { const top = SPEEDS[Math.max(0, Math.min(5, stars))], v = Math.abs(you || 0); if (v < 6) return d < 60 ? 15 : plain; return clamp(v + (d > 160 ? 16 : d > 60 ? 9 : d > 22 ? 4 : 1), 15, top); }
/* the fastest it can come up to the bends ahead and still get round them */
export function bend(u, path, brake = 8) {
  let v = 99, d = 0, a = u.from || u, b = path[0]; if (!b) return v; let px = b.x - a.x, pz = b.z - a.z, pl = Math.hypot(px, pz); d = Math.hypot(b.x - u.x, b.z - u.z);
  for (let i = 1; i < path.length && d < 170; i++) { const c = path[i], nx = c.x - b.x, nz = c.z - b.z, nl = Math.hypot(nx, nz); if (nl < .5) continue; if (pl > .5) { const t = Math.abs(Math.atan2(px * nz - pz * nx, px * nx + pz * nz)); if (t > .06) v = Math.min(v, Math.sqrt(Math.max(6, Math.sqrt(9 * Math.min(26, (Math.min(pl, 26) + Math.min(nl, 26)) / 2) / t)) ** 2 + 2 * brake * Math.max(0, d - 4))); } px = nx; pz = nz; pl = nl; b = c; d += nl; }
  return v;
}
/* where to point: a spot some way down the road, on its own side of it. side 1 is left */
export function aim(u, path, look = 7) {
  let ax = u.x, az = u.z, left = look; const f = u.from, p = path[0];
  if (f && p) { const dx = p.x - f.x, dz = p.z - f.z, L2 = dx * dx + dz * dz; if (L2 > 1) { const t = clamp(((u.x - f.x) * dx + (u.z - f.z) * dz) / L2, 0, 1); ax = f.x + dx * t; az = f.z + dz * t; } }   // from the middle of the road beside it, not from where it has drifted to
  for (let i = 0; i < path.length; i++) { const b = path[i], d = Math.hypot(b.x - ax, b.z - az); if (d >= left || i === path.length - 1) { const from = i ? path[i - 1] : u.from, sx = b.x - from.x, sz = b.z - from.z, L = Math.hypot(sx, sz) || 1, t = d ? Math.min(1, left / d) : 1, k = path.length === 1 && d < 9 ? 0 : (u.lane ?? KEEP); return { x: ax + (b.x - ax) * t + sz / L * k, z: az + (b.z - az) * t - sx / L * k }; } left -= d; ax = b.x; az = b.z; }
  return null;
}
/* which line down the road is free? Walls, parked cars and anything else that stands still, from just behind the car to `far` metres on. k: metres left of the middle of the road, reach: how far that line is open */
const TRY = [KEEP]; for (let k = .45; k < 7; k += .45) TRY.push(KEEP - k, KEEP + k);
export function line(u, path, wall, still = [], far = 18, now = KEEP) {
  const f = u.from, spots = []; let a = f, b = path[0]; if (!a || !b) return null; let L = Math.hypot(b.x - a.x, b.z - a.z), i = 0, s = L < .5 ? 0 : clamp(((u.x - a.x) * (b.x - a.x) + (u.z - a.z) * (b.z - a.z)) / L, 0, L) - 1.5;
  for (let d = -1.5; d <= far; d += 1.5) { while (s > L && i < path.length - 1) { s -= L; a = b; b = path[++i]; L = Math.hypot(b.x - a.x, b.z - a.z); } if (s > L || L < .5) break; const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; spots.push([a.x + dx * s, a.z + dz * s, dx, dz, d]); s += 1.5; } if (!spots.length) return null;
  const end = spots.at(-1)[4], q = { x: 0, z: 0, yaw: 0, l: .9, w: WIDE }; let best = null, top = -1e9; const mid = spots.find(p => p[4] >= 7) || spots.at(-1);
  for (const k of TRY) { if (k < -5.2 || k > 5.2) continue; const less = Math.abs(k - KEEP) * .5 + Math.abs(k - now) * .3; if (end - less <= top) continue; let reach = end;
    { const X = mid[0] + mid[3] * k, Z = mid[1] - mid[2] * k, D = Math.hypot(X - u.x, Z - u.z); if (D > 1) { q.yaw = Math.atan2(X - u.x, Z - u.z); const sx = Math.sin(q.yaw), sz = Math.cos(q.yaw), w = WIDE + .1; for (let d = LONG; d < D; d += 1.4) { q.x = u.x + sx * d; q.z = u.z + sz * d; if (wall(q.x + sz * w, q.z - sx * w) || wall(q.x - sz * w, q.z + sx * w) || still.some(o => touch(q, o, .12))) { reach = Math.max(-1, d - LONG - 1.5); break; } } } }   // and the way over to it from here
    for (const [x, z, dx, dz, d] of spots) { if (d >= reach) break; q.x = x + dz * k; q.z = z - dx * k; q.yaw = Math.atan2(dx, dz); const w = WIDE + .15; if (wall(q.x + dz * w, q.z - dx * w) || wall(q.x - dz * w, q.z + dx * w) || wall(q.x, q.z) || still.some(o => touch(q, o, .16))) { reach = Math.min(reach, d - 1.5); break; } }
    if (reach - less > top) { top = reach - less; best = { k, reach, open: reach >= end }; } }
  return best;
}
/* one step. env: { bodies: every other car near, wall(x, z): is that inside something solid }. Leaves u.v, u.x, u.z, u.yaw, u.hold (what it waits for), u.stood (how long it has not moved) */
export function drive(u, path, dt, vmax, env) {
  u.from ||= { x: u.x, z: u.z };
  while (path.length > 1) { const a = path[0], b = path[1], past = (u.x - a.x) * (b.x - a.x) + (u.z - a.z) * (b.z - a.z) > 0; if (Math.hypot(a.x - u.x, a.z - u.z) < 5 || past && Math.hypot(a.x - u.x, a.z - u.z) < 14) u.from = path.shift(); else break; }
  if (vmax > 16) vmax = Math.min(vmax, bend(u, path));
  const bodies = env.bodies, to = aim(u, path, 6 + u.v * .35), { gap, who } = gapAhead(u, bodies, 34 + Math.max(0, u.v - 16) * 3); let want = vmax, turn = 0; u.hold = null;
  if ((u.lineT = (u.lineT || 0) - dt) < 0) { u.lineT = .15; u.free = line(u, path, env.wall, bodies.filter(b => Math.abs(b.v || 0) < .4), 11 + Math.abs(u.v) * 1.3, u.lane ?? KEEP); if (u.free) u.lane = u.free.k; }
  if (u.back > 0) { u.back -= dt; want = -3; if (to) turn = -wrap(Math.atan2(to.x - u.x, to.z - u.z) - u.yaw); }
  else if (to && path.length) { const e = wrap(Math.atan2(to.x - u.x, to.z - u.z) - u.yaw); turn = e; want = Math.min(vmax, vmax * Math.max(.24, 1 - Math.abs(e) / 1.3)); if (path.length === 1) want = Math.min(want, 3 + Math.hypot(path[0].x - u.x, path[0].z - u.z) * .7); }
  else want = 0;
  if (!(u.back > 0)) { const st = who && Math.abs(who.v || 0) < .4, l = pace(gap, who?.v || 0), F = u.free; let v = l; if (st && F?.open && gap > .3) v = Math.max(l, 4.5); if (F && !F.open && F.reach < 40 + Math.max(0, u.v - 16) * 2) v = Math.min(v, Math.max(1.2, pace(F.reach, 0, .8))); if (v < want) { want = v; if (want < 1.5) u.hold = who; } }
  const v0 = u.v; u.v += clamp(want - u.v, -11 * dt, (vmax > 24 ? 8.5 : 6) * dt); if (Math.abs(u.v) < .05 && Math.abs(want) < .05) u.v = 0;
  const yaw = u.yaw + clamp(turn, -.62, .62) * Math.min(1, Math.abs(u.v) / 5) * 2.9 * dt, x = u.x + Math.sin(yaw) * u.v * dt, z = u.z + Math.cos(yaw) * u.v * dt, next = { x, z, yaw };
  const inWall = q => corners(q.x, q.z, q.yaw).some(c => env.wall(c[0], c[1])), hits = q => bodies.some(b => touch(q, b, .06));
  let ok = !inWall(next) || inWall(u); if (ok && hits(next)) ok = bodies.every(b => !touch(next, b, .06) || (touch(u, b, 0) || !touch(next, b, .01)) && Math.hypot(b.x - x, b.z - z) >= Math.hypot(b.x - u.x, b.z - u.z));   // already touching: only apart
  if (ok) { u.x = x; u.z = z; u.yaw = yaw; } else { u.hit = Math.abs(v0); u.v = 0; }
  const still = Math.abs(u.v) < .4 && vmax > 1 && path.length; u.stood = still ? (u.stood || 0) + dt : 0;
  if (!u.mark || vmax < 1 || Math.hypot(u.x - u.mark.x, u.z - u.mark.z) > 6) { u.mark = { x: u.x, z: u.z }; u.jam = 0; if (u.v > 6) u.tries = 0; } else u.jam += dt;   // how long it has got nowhere, backing up and all
  if (u.stood > 1.5 && !(u.back > 0) && !(u.turnT > 0)) { u.tries = (u.tries || 0) + 1; u.back = 1.1 + .6 * Math.min(4, u.tries); u.turnT = u.back + 2.2; } u.turnT = Math.max(0, (u.turnT || 0) - dt);
  return ok;
}
/* the end of the road for them: the way along the streets, and then the spot on the road nearest to where you are; never across a garden */
export function finish(path, end, edge) { const p = path.slice(); if (!end) return p; if (edge && p.length > 1) { const same = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < .6, [m, n] = [p.at(-2), p.at(-1)]; if (same(m, edge.a) && same(n, edge.b) || same(m, edge.b) && same(n, edge.a)) p.pop(); } p.push({ x: end.x, z: end.z }); return p; }
/* a free place to get out: beside a door, else behind the car, else in front */
export function exits(u, i, free) { const s = Math.sin(u.yaw), c = Math.cos(u.yaw), k = i % 2 ? -1 : 1; for (const [r, f] of [[k * 1.7, .3], [-k * 1.7, .3], [k * 1.7, -1.4], [-k * 1.7, -1.4], [k * .6, -3.3], [k * .6, 3.3]]) { const x = u.x + c * r + s * f, z = u.z - s * r + c * f; if (free(x, z)) return { x, z }; } return null; }

/* ---- right behind you ---- Once a car can see yours it stops following streets and drives at you: one comes up beside your back wheel and turns in, one gets in front and brakes, the rest stay on your tail. */
export const PART = ['pit', 'box', 'tail'], REACH = 78;
/* the spot each of them steers for, and how fast they want to be there. you: { x, z, yaw, v }, side: which side of you they use */
export function station(u, you, part, side = 1) {
  const s = Math.sin(you.yaw), c = Math.cos(you.yaw), dx = u.x - you.x, dz = u.z - you.z, f = dx * s + dz * c, l = dx * c - dz * s, d = Math.hypot(dx, dz), v = you.v, lead = clamp(d / Math.max(9, Math.abs(u.v)), 0, 1.1), at = (F, L) => ({ x: you.x + s * (F + v * lead) + c * L, z: you.z + c * (F + v * lead) - s * L });
  if (Math.abs(v) < 4) return { ...at(part === 'box' ? 5.5 : -3, part === 'tail' ? 0 : side * 2.4), v: d < 9 ? 3 : Math.min(16, 4 + d * .5), ram: false };   // you have stopped: they close you in, they do not run you over
  if (part === 'pit') { const beside = f < .6 && f > -4.6 && Math.abs(l) < 3.6 && Math.abs(l) > .9; return beside ? { ...at(1.6, -Math.sign(l) * .6), v: v + 3.5, ram: true } : { ...at(-2.2, Math.sign(l || side) * 2.1), v: v + clamp((-f - 2) * .8, 2, 14), ram: false }; }
  if (part === 'box') return f > 5 ? { ...at(9 + Math.min(8, f - 5), 0), v: Math.max(3, v * (f < 15 ? .62 : .8)), ram: false } : { ...at(10, side * 2.9), v: v + 9, ram: false };
  return { ...at(-9, 0), v: v + clamp((-f - 9) * .7, -7, 13), ram: false };
}
/* the line you drove, oldest first: [{ x, z, v }] every few metres. A car that loses sight of you round a corner drives your own line, about as fast as you took it */
export function wake(list, x, z, v, step = 4, most = 70) { const e = list.at(-1), d = e ? Math.hypot(e.x - x, e.z - z) : 1e9; if (e && d > 30) list.length = 0; if (d >= step) { list.push({ x, z, v: Math.abs(v) }); if (list.length > most) list.shift(); } return list; }
export function follow(list, u, off = 15) {
  let i = -1, b = off; for (let k = 0; k < list.length; k++) { const d = Math.hypot(list[k].x - u.x, list[k].z - u.z); if (d <= b) { b = d; i = k; } } if (i < 0 || i >= list.length - 1) return null;
  const far = 6 + Math.max(0, u.v) * .55; let j = i + 1; while (j < list.length - 1 && Math.hypot(list[j].x - u.x, list[j].z - u.z) < far) j++; const a = list[j - 1], q = list[j]; return { x: q.x, z: q.z, yaw: Math.atan2(q.x - a.x, q.z - a.z), v: Math.max(9, Math.min(...list.slice(i, j + 1).map(o => o.v)) * 1.2 + 4), left: list.length - j };
}
/* one step of it. env as in drive(), without your car among the bodies: meeting that is what they are here for. Returns false when something solid stopped it */
export function pursue(u, you, part, dt, vmax, env) {
  const S = part === 'line' ? { x: you.x, z: you.z, v: you.v, ram: false } : station(u, you, part, u.side ||= u.id % 2 ? 1 : -1), D = Math.hypot(S.x - u.x, S.z - u.z), want0 = Math.atan2(S.x - u.x, S.z - u.z), look = Math.min(Math.max(7, 5 + u.v * .75), D + 2.5); let best = want0, bc = 1e9;
  if ((u.feelT = (u.feelT || 0) - dt) <= 0 || u.feel === undefined) { u.feelT = .08;
    for (const o of [0, .14, -.14, .3, -.3, .5, -.5, .8, -.8, 1.2, -1.2]) { const a = want0 + o, sx = Math.sin(a), sz = Math.cos(a); let free = look; for (let k = LONG; k < look; k += 1.3) { const x = u.x + sx * k, z = u.z + sz * k; if (env.wall(x + sz * 1.15, z - sx * 1.15) || env.wall(x - sz * 1.15, z + sx * 1.15) || env.bodies.some(b => touch({ x, z, yaw: a, l: 1.2, w: WIDE }, b, .15))) { free = k - 1.3; break; } } const cost = Math.abs(o) * 2.2 + Math.abs(wrap(a - u.yaw)) * .35 + (1 - free / look) * 7; if (cost < bc) { bc = cost; best = a; u.room = free; } }
    u.feel = wrap(best - want0); }
  const turn = wrap(want0 + u.feel - u.yaw); let want = clamp(S.v, 0, vmax) * Math.max(.3, 1 - Math.abs(turn) / 1.5); if (u.room < look - 1.4) want = Math.min(want, Math.max(3, pace(u.room, 0, 1.2, 9)));
  u.v += clamp(want - u.v, -13 * dt, 9.5 * dt); const yaw = u.yaw + clamp(turn, -.62, .62) * Math.min(1, Math.abs(u.v) / 5) * 3.3 * dt, next = { x: u.x + Math.sin(yaw) * u.v * dt, z: u.z + Math.cos(yaw) * u.v * dt, yaw };
  const shut = q => corners(q.x, q.z, q.yaw).some(c => env.wall(c[0], c[1])), bad = shut(next) && !shut(u) || env.bodies.some(b => touch(next, b, .05) && !touch(u, b, .05)); if (bad) { u.v = Math.min(u.v, 2) * .4; u.yaw += clamp(turn, -.5, .5) * 1.5 * dt; if (shut(u)) u.yaw -= clamp(turn, -.5, .5) * 1.5 * dt; } else { u.x = next.x; u.z = next.z; u.yaw = yaw; }
  u.stuck = Math.abs(u.v) < 1.5 && Math.abs(you.v) > 4 ? (u.stuck || 0) + dt : 0; u.from = null; u.lane = undefined; u.hold = null; u.stood = u.jam = 0; u.mark = { x: u.x, z: u.z }; u.ram = S.ram; return !bad;
}
/* where the next one comes from: in front of a driver, out of a side street, or up from behind. n counts up for every try. [radians from the way you are heading, metres] */
export const entry = n => [[2.75, 105], [.1, 235], [-2.75, 120], [-.35, 215], [.45, 220], [-.8, 200], [3.1, 140], [.9, 200]][n % 8];
