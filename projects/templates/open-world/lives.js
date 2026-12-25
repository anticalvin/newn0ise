// People have homes and jobs to go to. In the morning front doors open: somebody walks down to the pavement and off to work, or gets into the car outside and drives away. In the evening they come back, on foot with a bag or pulling up at the kerb. Offices fill at eight and empty at five.
// Who lives behind a door is drawn from the people the simulation already has, taken only from where you cannot see them, so nobody appears out of the air and the numbers stay the same.
import { carriageWidth, direction, parkingOffset } from './roads.js';
import { carSide } from './sim.js';
import { stand, walkable } from './walkway.js';
import { pedestrianRoad as onFoot } from './streetlife.js';
const bump = (h, at, w) => Math.max(0, 1 - Math.abs(h - at) / w);
export const MOST = 7;
/* where the parked cars of this street stand, measured from the edge of the tar; null where nobody may park */
export const kerbOf = r => { const p = parkingOffset(r); return p == null ? null : p - carriageWidth(r) / 2 || 1e-3; };
/* how likely a door is to be used at this hour, 0 to 1: { out, home, drive (of those, how many by car) } */
export function flowAt(kind, hour) {
  const h = (hour + 24) % 24, night = h >= 23 || h < 4.8; if (kind === 'office' || kind === 'shed') return { out: .95 * Math.max(bump(h, 17, 1.6), .5 * bump(h, 12.8, .9)), home: .95 * Math.max(bump(h, 8, 1.5), .5 * bump(h, 13.6, .8)), drive: .2 };
  return { out: night ? .02 : Math.max(.95 * bump(h, 7, 2.4), .16), home: night ? .03 : Math.max(.95 * bump(h, 17.8, 2.6), .14), drive: kind === 'house' ? .55 : .25 };
}
/* a walk through points: how far along it is clear. ok(x, z) */
export function clearLine(ax, az, bx, bz, ok, step = .5) { const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / step)); for (let i = 1; i <= n; i++) if (!ok(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
/* The way from a door to the nearest reachable point of the pavement, through the gate if there is one: { path: corners in between, end }. Squares of 0.7 m, at most 1500 of them. feet: [x, z, ...] ; ground stops a path that climbs a wall */
export function footpath(...a) { const g = searching(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/* the same a little at a time: it hands back control every 24 squares */
export function* searching(from, feet, clear, height, cell = .7) {
  const known = new Map(), free = (x, z) => { const k = Math.round(x * 20) * 1e7 + Math.round(z * 20); let v = known.get(k); if (v === undefined) known.set(k, v = clear(x, z)); return v; }, tall = new Map(), ground = (x, z) => { const k = Math.round(x * 20) * 1e7 + Math.round(z * 20); let v = tall.get(k); if (v === undefined) tall.set(k, v = height(x, z)); return v; };
  const key = (i, j) => i * 4096 + j, at = (i, j) => [from[0] + i * cell, from[1] + j * cell], seen = new Map([[key(0, 0), null]]), cost = new Map([[key(0, 0), 0]]), done = new Set(), open = [[0, 0, 0]], est = (x, z) => { let b = 1e9; for (const f of feet) b = Math.min(b, Math.hypot(f[0] - x, f[1] - z)); return b; }; let end = null, n = 0;
  while (open.length && n++ < 1500) {
    if (n % 24 === 0) yield;
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, i, j] = open.splice(bi, 1)[0], k = key(i, j); if (done.has(k)) continue; done.add(k); const [x, z] = at(i, j), g = feet.find(f => Math.hypot(f[0] - x, f[1] - z) < cell * .8); if (g) { end = { k, i, j, g }; break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = key(i + a, j + b); if (done.has(q)) continue; const [X, Z] = at(i + a, j + b); if (!free(X, Z) || a && b && !(free(X, z) && free(x, Z)) || Math.abs(ground(X, Z) - ground(x, z)) > .55) continue; const c = cost.get(k) + Math.hypot(a, b) * cell; if (c < (cost.get(q) ?? 1e9)) { cost.set(q, c); seen.set(q, [i, j]); open.push([c + est(X, Z), i + a, j + b]); } }
  }
  if (!end) return null; yield; const pts = []; for (let q = [end.i, end.j]; q; q = seen.get(key(q[0], q[1]))) pts.push(at(q[0], q[1])); pts.reverse(); pts[pts.length - 1] = [end.g[0], end.g[1]]; const path = []; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !clearLine(pts[i][0], pts[i][1], pts[j][0], pts[j][1], free, .25)) j--; if (j < pts.length - 1) path.push(pts[j]); i = j; yield; } return { path, end: end.g };
}
/* where a car stands on a street, `kerb` metres past the edge of the tar, and where its driver gets out (the right-hand side) */
export function kerbAt(e, t, dir, kerb = kerbOf(e.r) ?? 0) { const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, L = Math.hypot(dx, dz) || 1, hx = dx / L * dir, hz = dz / L * dir, side = carriageWidth(e.r) / 2 + kerb, x = e.a.x + dx * t + hz * side, z = e.a.z + dz * t - hx * side, at = (f, r) => [x + hx * f - hz * r, z + hz * f + hx * r]; return { x, z, yaw: Math.atan2(hx, hz), hx, hz, door: at(.15, 1.25), rear: at(-2.75, .5) }; }
/* how far past the edge of the tar a car in its lane is (less than nothing) */
export const laneKerb = r => carSide(r) - carriageWidth(r) / 2;
/* the pull-in: r metres to go, from the lane to the kerb over the last 13 of them */
export function pullIn(r, lane, kerb) { const f = Math.max(0, Math.min(1, 1 - r / 13)), s = f * f * (3 - 2 * f); return lane + (kerb - lane) * s; }

export class Lives {
  constructor(w) { this.w = w; this.ms = 0; this.t = 2; this.on = []; this.doors = new Map(); this.stats = { out: 0, home: 0, droveOff: 0, pulledUp: 0 }; this.n = 0; this.cars = new Map(); }
  /* the way from a front door to the pavement: straight out of the house, clear of walls and never over a road. Remembered per building. */
  way(rec) { const g = this.look(rec); for (;;) { const r = g.next(); if (r.done) return r.value; } }
  *look(rec) {
    const had = this.doors.get(rec.id); if (had && had.frame === this.w.frame && had.tile === rec.tile) return had.no ? null : had; if (this.doors.size > 260) this.doors.delete(this.doors.keys().next().value); const w = this.w, G = w.graph, D = { frame: w.frame, tile: rec.tile, no: true }; this.doors.set(rec.id, D);
    const I = w.indoors.info(rec); if (!I) return null; yield; const f = I.f, x = f.x + f.nx * .45, z = f.z + f.nz * .45, n = !w.bi.inside(x, z) && G.nearest(f.x + f.nx * 5, f.z + f.nz * 5, 26, true); if (!n || !onFoot(n.edge) || !walkable(G, n.edge)) return null; const e = n.edge, hx = (e.b.x - e.a.x) / e.len, hz = (e.b.z - e.a.z) / e.len; let best = null;
    yield; const y0 = w.groundAt(x, z), feet = []; for (const side of [1, -1]) { const a = { ak: e.a.k, bk: e.b.k, t: n.t, dir: 1, wside: side }, p0 = stand(G, a, e); if (!p0 || !G.clearOfRoads(p0.x, p0.z, .05)) continue; const d0 = Math.hypot(p0.x - x, p0.z - z); if (!best || d0 < best.d0) best = { side, d0 }; } if (!best || best.d0 > 28) return null;
    for (let m = -14; m <= 14; m += 1) { const t = n.t + m / e.len; if (t < .03 || t > .97) continue; const p = stand(G, { ak: e.a.k, bk: e.b.k, t, dir: 1, wside: best.side }, e); if (p) feet.push([p.x, p.z, t]); } if (!feet.length) return null; yield;
    const near = [...(w.stage?.boxes(x, z, 34) || []), ...(w.clutter?.boxes(x, z, 34) || [])].filter(o => !o.gone && o.c[1] + o.h[1] > y0 - 1.2 && o.c[1] - o.h[1] < y0 + 2.4).map(o => { const q = 2 * Math.atan2(o.q[1], o.q[3]); return [o.c[0], o.c[2], o.h[0] + .3, o.h[2] + .3, Math.cos(q), Math.sin(q), o.c[1] + o.h[1]]; });
    const M = .28, free = (X, Z) => { if (w.bi.inside(X + M, Z) || w.bi.inside(X - M, Z) || w.bi.inside(X, Z + M) || w.bi.inside(X, Z - M) || !G.clearOfRoads(X, Z, .05)) return false; for (const o of near) { const dx = X - o[0], dz = Z - o[1]; if (Math.abs(dx * o[4] - dz * o[5]) < o[2] && Math.abs(dx * o[5] + dz * o[4]) < o[3] && o[6] > w.groundAt(X, Z) + .45) return false; } return true; };
    const P = yield* searching([x, z], feet, free, (X, Z) => w.groundAt(X, Z)); if (!P) return null; return Object.assign(D, { no: false, I, x, z, yaw: f.yaw, e, foot: { x: P.end[0], z: P.end[1], t: P.end[2], side: best.side }, path: P.path });
  }
  blocked(ax, az, bx, bz) { const w = this.w, h = (x, z) => w.groundAt(x, z) + .7; return !!w.cover?.between({ x: ax, y: h(ax, az), z: az }, { x: bx, y: h(bx, bz), z: bz }); }
  unseen(x, z) { const f = this.w.focus(), d = Math.hypot(x - f.x, z - f.z); return d > 170 || !this.w.sim.sight?.(x, z, d); }
  /* somebody from this square who is nowhere to be seen; the one who went in at this door first */
  somebody(D, id) {
    const S = this.w.sim, T = S.time, me = this.w.focus(); let b = null, c = null; for (const a of S.actors.values()) { if (a.kind !== 'ped' || a.gone || a.dead || a.still || a.buddy || a.rig || a.injured || a.flow || a.tile !== D.tile) continue; if (a.trip?.kind === 'home' && a.trip.door === id && a.inside > T) return a; if (b || a.trip || a.leg || a.inside > T || !a.x || a.panic > T) continue; const d = Math.hypot(a.x - me.x, a.z - me.z); if (d < 40 || !this.unseen(a.x, a.z)) continue; if (d > 110) b = a; else c ||= a; } return b || c;
  }
  /* put them behind the door (or at a car), with a walk ahead of them */
  begin(a, D, id, from, to, via, stay, kind) { const T = this.w.sim.time, F = D.foot, yaw = Math.atan2(to[0] - from[0], to[1] - from[1]); Object.assign(a, { ak: D.e.a.k, bk: D.e.b.k, t: F.t, dir: a.hue > .5 ? 1 : -1, wside: F.side, leg: null, ox: 0, oz: 0, wx: 0, wz: 0, vx: 0, vz: 0, inside: 0, nap: 0, frozenAt: 0, tier: 'near', last: T, panic: 0, busyTill: T + 60 }); a.trip = { kind, door: id, x: from[0], z: from[1], hx: F.x, hz: F.z, tx: to[0], tz: to[1], via, yaw, look: null, go: 1, stay, t0: T }; a.x = a.px = from[0]; a.z = a.pz = from[1]; a.yaw = yaw; a.pace = 1; }
  /* a place at the kerb by this door: free of what is already parked there */
  bay(D) {
    const w = this.w, e = D.e, one = direction(e.r), F = D.foot; if (!e.cls.car || kerbOf(e.r) == null || !/^(residential|tertiary|unclassified|living_street|secondary)$/.test(e.c) || e.len < 20) return null; let dir = 0, bd = 1e9; for (const q of one ? [one] : [1, -1]) { const k = kerbAt(e, F.t, q), d = Math.hypot(k.x - F.x, k.z - F.z); if (d < bd) { bd = d; dir = q; } } if (bd > 5.2) return null;
    for (const o of [0, 5, -5, 9, -9]) { const t = F.t + o / e.len; if (t * e.len < 9 || (1 - t) * e.len < 9) continue; const k = kerbAt(e, t, dir), at = s => [k.x + k.hx * s, k.z + k.hz * s]; if (w.bi.inside(k.x, k.z) || w.clutter?.boxes(k.x, k.z, 7).some(b => [-2.4, -1.2, 0, 1.2, 2.4].some(s => { const [X, Z] = at(s); return Math.hypot(b.c[0] - X, b.c[2] - Z) < 1.1 + Math.max(b.h[0], Math.min(b.h[2], 1.9)); }))) continue; if ([...w.sim.actors.values()].some(a => a.kind === 'car' && a.kerb && Math.hypot(a.x - k.x, a.z - k.z) < 6.5) || w.car && Math.hypot(w.car.x - k.x, w.car.z - k.z) < 7) continue; if (this.blocked(F.x, F.z, k.rear[0], k.rear[1])) continue; return { ...k, t, dir }; } return null;
  }
  /* the car that belongs to this door, standing outside. Put there only while nobody is looking. */
  stock(D) { const w = this.w, S = w.sim, B = this.bay(D); if (!B || !this.unseen(B.x, B.z)) return null; const id = 'home#' + (this.n = (this.n + 1) % 1e6), c = w.life.carRecord(id, undefined, D.e, B.t, { stopT: 1e12, v: 0, kerb: kerbOf(D.e.r), dir: B.dir, hue: Math.random(), speed: .85 + Math.random() * .3 }); S.look(c); if (/taxi|bus|truck|cash|police/.test(c.vc)) c.vc = 'sedan'; S.actors.set(id, c); this.cars.set(id, c); D.car = c; return c; }
  own(D) { const c = D.car, S = this.w.sim; if (c && (!S.actors.has(c.id) || c.gone || !c.kerb || !(c.stopT > S.time) || c.wreck > S.time || S.edgeOf(c) !== D.e)) D.car = null; return D.car; }
  out(D, id, drive) {
    const w = this.w, a = this.somebody(D, id); if (!a) return false; const at = [D.x, D.z], c = drive && (this.own(D) || this.stock(D)); if (c) { D.car = null; const B = kerbAt(D.e, c.t, c.dir, c.kerb); this.begin(a, D, id, at, B.door, [...D.path, [D.foot.x, D.foot.z], B.rear], 280, 'ride'); this.on.push({ kind: 'off', a, c }); this.stats.out++; return true; }
    this.begin(a, D, id, at, [D.foot.x, D.foot.z], [...D.path], .1, 'step'); this.on.push({ kind: 'walk', a }); this.stats.out++; const me = w.walker; this.greet(a, me, 'Morning!', 'Afternoon!'); return true;
  }
  greet(a, me, am, pm) { const w = this.w, T = w.sim.time; if (w.driving || w.home || T < (this.hi || 0) || Math.hypot(a.x - me.x, a.z - me.z) > 8) return; this.hi = T + 40; w.say('“' + ((w.sim.hour ?? 12) < 11.5 ? am : pm) + '”', 1800); }
  home(D, id, drive) {
    const w = this.w, S = w.sim, T = S.time, stay = 240 + Math.random() * 400; if (drive && !this.own(D)) { const B = this.bay(D); if (B) for (const c of S.actors.values()) { if (c.kind !== 'car' || c.tier !== 'near' || c.gone || c.kerb || c.dir !== B.dir || c.stopT > T || c.wreck > T || c.panic > T || c.hail > T || c.rig || c.loose || !/#c\d+$/.test(c.id) || /taxi|bus|truck|cash|police/.test(c.vc || '') || S.edgeOf(c) !== D.e) continue; const r = (B.t - c.t) * D.e.len * B.dir; if (r < 16 || r > 90 || (c.v || 0) ** 2 / 5 > r) continue; this.on.push({ kind: 'in', c, B, D, id, stay, t0: T }); c.going = true; return true; } }
    for (const a of S.actors.values()) { if (a.kind !== 'ped' || a.tier !== 'near' || a.gone || a.dead || a.trip || a.still || a.buddy || a.leg || a.injured || a.flow || a.panic > T || a.down > T || a.gawk > T || S.edgeOf(a) !== D.e || a.rig?.foe) continue; const d = Math.hypot(a.x - D.foot.x, a.z - D.foot.z); if (d > 5.5) continue; this.inside(a, D, id, stay); this.on.push({ kind: 'walk', a }); this.greet(a, w.walker, 'Morning!', 'Evening!'); return true; } return false;
  }
  inside(a, D, id, stay) { const T = this.w.sim.time; a.trip = { kind: 'home', door: id, x: a.x, z: a.z, hx: a.x, hz: a.z, tx: D.x, tz: D.z, via: [[D.foot.x, D.foot.z], ...D.path.toReversed()], yaw: a.yaw, look: null, go: 1, stay, t0: T }; a.pace = 1; a.busyTill = T + stay + 60; this.stats.home++; }
  /* one that is under way. False when it is over. */
  run(R, dt) {
    const w = this.w, S = w.sim, T = S.time, { a, c } = R; if (R.kind === 'walk') return !!a.trip && !(a.inside > T);
    if (R.kind === 'off') {
      if (!S.actors.has(c.id)) return false; if (!R.go) { if (a.inside > T) { R.go = T + 1.1; if (!this.unseen(c.x, c.z)) w.a.fx?.play?.('thud', .35, { x: c.x - w.origin.x, y: w.groundAt(c.x, c.z) + .8, z: c.z - w.origin.z }); } else if (!a.trip || a.panic > T || !S.actors.has(a.id)) { return false; } return true; }
      if (T < R.go) return true; const e = S.edgeOf(c), lane = laneKerb(e.r); if (!R.rolling) { if (this.traffic(c, 24)) return true; R.rolling = true; c.stopT = 0; c.v = .4; this.stats.droveOff++; } if (!c.kerb) return false; c.kerb = Math.max(lane, c.kerb - Math.min(1.6, .25 + (c.v || 0) * .34) * dt) || 1e-3; if (c.kerb <= lane + .02) { c.kerb = 0; return false; } return true;
    }
    if (R.kind === 'in') {
      const { B, D } = R; if (!S.actors.has(c.id) || c.gone || c.wreck > T || c.panic > T || c.loose || T - R.t0 > 30 || S.edgeOf(c) !== D.e) { if (c.kerb && !c.loose) c.kerb = 0; c.going = false; return false; } const r = (B.t - c.t) * D.e.len * B.dir, lane = laneKerb(D.e.r); if (r > .5 && !(r < 2 && (c.v || 0) < .15)) { c.yield = Math.min(c.yield ?? 99, Math.max(.35, r)); c.stuck = 0; if (r < 13) c.kerb = Math.max(c.kerb || lane, pullIn(r, lane, kerbOf(D.e.r))) || 1e-3; return true; }
      c.kerb = kerbOf(D.e.r); c.stopT = 1e12; c.v = 0; R.wait = (R.wait || 0) + dt; if (R.wait < 1.3) return true; this.cars.set(c.id, c); D.car = c; c.going = false; this.stats.pulledUp++; const k = kerbAt(D.e, c.t, B.dir, c.kerb), m = this.somebody(D, R.id); if (!m) return false; this.begin(m, D, R.id, k.door, [D.x, D.z], [k.rear, [D.foot.x, D.foot.z], ...D.path.toReversed()], R.stay, 'home'); m.carry = m.hue > .45 ? 'tote' : null; this.stats.home++; w.a.fx?.play?.('thud', .3, { x: c.x - w.origin.x, y: w.groundAt(c.x, c.z) + .8, z: c.z - w.origin.z }); this.on.push({ kind: 'walk', a: m }); return false;
    } return false;
  }
  /* is something coming from behind, or are you standing in front? */
  traffic(c, far) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), w = this.w; const hit = (x, z, v, ped) => { const dx = x - c.x, dz = z - c.z, f = dx * s + dz * k, l = Math.abs(dx * k - dz * s); return l < 4.4 && (ped ? f > -1 && f < 7 : f < 6 && f > -Math.max(7, v * 2.6)) && Math.hypot(dx, dz) < far; }; for (const a of w.sim.actors.values()) if (a !== c && a.kind === 'car' && !a.kerb && a.tier === 'near' && Math.cos(a.yaw - c.yaw) > .2 && hit(a.x, a.z, a.v || 0)) return true; const me = w.driving ? w.car : w.walker; return hit(me.x, me.z, Math.abs(me.speed || 0), !w.driving); }
  update(dt) {
    const w = this.w; if (!w.regionKey || w.home || !w.ready) return; this.on = this.on.filter(R => this.run(R, dt)); if (this.job) return this.think(); if ((this.t -= dt) > 0) return; const f = w.focus(), hour = w.sim.hour ?? 12, T = w.sim.time; this.t = .55;
    for (const [id, c] of this.cars) { const far = Math.hypot(c.x - f.x, c.z - f.z); if (!w.sim.actors.has(id)) { this.cars.delete(id); continue; } if (far < 210 || !this.unseen(c.x, c.z)) continue; this.cars.delete(id); if (id.startsWith('home#')) w.sim.actors.delete(id); else { c.kerb = 0; c.stopT = 0; } }
    if (this.on.length >= MOST || w.driving && Math.abs(w.car.speed) > 22 || w.police?.stars > 1 || w.sim.rain > .7) return; const list = this.list && this.listT > T && Math.hypot(this.listX - f.x, this.listZ - f.z) < 25 ? this.list : (this.listT = T + 6, this.listX = f.x, this.listZ = f.z, this.list = [...w.bi.near(f.x, f.z, 78)].filter(r => { const k = w.indoors.kind(r); return k && k !== 'shop'; }));
    if (!list.length) return; const rec = list[Math.floor(Math.random() * list.length)], q = flowAt(w.indoors.kind(rec), hour), u = Math.random(); if (u > Math.max(q.out, q.home, this.cars.size < 9 ? .4 : 0)) return; const d = Math.hypot((rec.x0 + rec.x1) / 2 - f.x, (rec.z0 + rec.z1) / 2 - f.z); if (d > 95) return; this.job = { rec, q, u, g: this.look(rec) };
  }
  /* the search for a way goes on over several frames, at most about a millisecond in each */
  think() { const J = this.job, t0 = performance.now(); let r; do r = J.g.next(); while (!r.done && performance.now() - t0 < 1); this.ms = Math.max(this.ms, performance.now() - t0); if (r.done) { this.job = null; if (r.value) this.use(r.value, J); } }
  use(D, { rec, q, u }) {
    const w = this.w; if (D.frame !== w.frame || !w.tiles.has(D.tile) || this.on.some(R => R.id === rec.id || R.a?.trip?.door === rec.id)) return;
    if (this.cars.size < 9 && q.drive > .3 && !this.own(D) && Math.random() < .6) this.stock(D); const drive = Math.random() < q.drive || !!D.car, busy = u < Math.max(q.out, q.home), go = q.out + q.home > 0 && Math.random() * (q.out + q.home) < q.out; if (!busy) return; if (go) this.out(D, rec.id, drive); else this.home(D, rec.id, drive) || drive && this.home(D, rec.id, false);
  }
  clear() { this.on.length = 0; this.doors.clear(); this.cars.clear(); this.list = null; this.job = null; }
}
