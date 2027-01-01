// Who owns the ground. Every bit of open land in a block belongs to the building it is nearest to, as far as a street, a path, water or the next building's land. So there is no leftover ground behind or between buildings: it is somebody's yard, or it is an alley.
// The line between two pieces of land is one wall, shared. The line along the street is a front wall with a gate at the front door. Where two business buildings stand a few metres apart the line between them is an alley, and nothing is built on it.
// The boundaries are the game's own guess from the mapped footprints, not surveyed ones. No three.js here: tools/lots-test.mjs walks round them.
import { highwayReserve } from './reserve.js';
import { h1 } from './stalls.js';
import { SURF } from './surface.js';
import { roadIndex } from './roads.js';
import { driveStart } from './driveway.js';
import { boundaryIndex, regularizeFenceRun } from './boundary-fit.js';

const PAD = 5, RIM = 1, PUBLIC = /school|church|cathedral|chapel|mosque|temple|synagogue|hospital|clinic|stadium|university|college|civic|government|train_station|transportation|grandstand|museum/, TRADE = /retail|commercial|industrial|warehouse|office|garage|supermarket|hotel|service|kiosk/, LIVED = /^(house|detached|bungalow|terrace|semidetached_house|villa|residential|cabin|farm)$/;
export const REACH = { home: 19, flat: 17, works: 13, shop: 13, public: 7 };
/* what sort of land goes with a building */
export function kindOf(b, area, zone) {
  const k = b.k || '', h = b.h || 4; if (b.mh || area < 9) return null; if (PUBLIC.test(k)) return 'public'; if (LIVED.test(k) && h < 12 && area < 700) return 'home'; if (/apartments|flats|dormitory/.test(k)) return h < 6 && area < 320 ? 'home' : 'flat';
  if (zone === 'industrial' || zone === 'rail' || zone === 'harbour') return area < 26 ? 'shed' : 'works'; if (TRADE.test(k)) return 'shop'; if (area < 26) return 'shed'; if (h > 12) return 'flat'; if (zone === 'centre') return area < 260 && h < 10.6 ? 'home' : 'shop'; return area < 560 && h < 10.6 ? 'home' : 'shop';
}
/* points of a line that matter: nothing further than e from the straight pieces that are left */
export function simplify(p, e) {
  if (p.length < 3) return p; const keep = new Uint8Array(p.length), S = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
  if (Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < .01) { let f = 0, d = -1; p.forEach((q, i) => { const l = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (l > d) { d = l; f = i; } }); keep[f] = 1; S.length = 0; S.push([0, f], [f, p.length - 1]); }
  while (S.length) { const [a, b] = S.pop(); if (b - a < 2) continue; const A = p[a], B = p[b], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1; let m = -1, d = e; for (let i = a + 1; i < b; i++) { const q = Math.abs((p[i][0] - A[0]) * dz - (p[i][1] - A[1]) * dx) / L; if (q > d) { d = q; m = i; } } if (m > 0) { keep[m] = 1; S.push([a, m], [m, b]); } }
  return p.filter((_, i) => keep[i]);
}
/* the unit edges of one boundary, joined up into lines. edges: [ax, az, bx, bz, ...] on whole metres */
function* chains(E, N) {
  const at = new Map(), n = E.length / 4, used = new Uint8Array(n), key = (x, z) => x * (N + 2) + z, out = [], big = 1500; for (let i = 0; i < n; i++) { if (i % big === big - 1) yield; for (const e of [0, 2]) { const k = key(E[i * 4 + e], E[i * 4 + e + 1]); (at.get(k) || at.set(k, []).get(k)).push(i); } }
  const walk = (i, from) => { const p = [[E[i * 4 + from], E[i * 4 + from + 1]]]; for (;;) { used[i] = 1; const o = p.at(-1), x = E[i * 4] === o[0] && E[i * 4 + 1] === o[1] ? 2 : 0, q = [E[i * 4 + x], E[i * 4 + x + 1]]; p.push(q); const l = at.get(key(...q)); if (l.length !== 2) break; const j = l[0] === i ? l[1] : l[0]; if (used[j]) break; i = j; } return p; };
  for (let i = 0; i < n; i++) { if (i % big === big - 1) yield; if (!used[i]) for (const e of [0, 2]) if (!used[i] && at.get(key(E[i * 4 + e], E[i * 4 + e + 1])).length !== 2) out.push(walk(i, e)); } for (let i = 0; i < n; i++) if (!used[i]) out.push(walk(i, 0)); return out;
}
/* one boundary cut where it goes from narrow to wide: [[points, mean half width], ...]. A stretch shorter than five metres goes with the one before it. */
function spans(c, half) { const w = c.map(q => half(...q)), out = []; let from = 0; for (let i = 1; i <= c.length; i++) { if (i < c.length && (w[i] < 2.9) === (w[from] < 2.9)) continue; const run = [from, i - 1], last = out.at(-1); if (last && (i - from < 5 || last[1] - last[0] < 5)) last[1] = i - 1; else out.push(run); from = i; } return out.map(([a, b], k) => { const e = k < out.length - 1 ? b + 1 : b, p = c.slice(a, e + 1); let s = 0; for (let i = a; i <= b; i++) s += w[i]; return [p, s / (b - a + 1)]; }); }

/* tile: map data. cls(x, z): surface class. at(x, z): zone. front(b): { x, z, nx, nz } of the real front door, or null. Tile metres, yields now and then.
   Returns { N, own, dist, lots, walls, lanes }: own is 1 + index into lots for every square metre (0: nobody's), walls are { x0, z0, x1, z1, a, b, street, i }, lanes are { p, w, a, b, L }. */
export function* survey(tile, cls, at, front = () => null, spots = [], boundarySafe = () => true) {
  const N = tile.size || 1000, own = new Uint16Array(N * N), dist = new Uint8Array(N * N).fill(255), hard = new Uint8Array(N * N), lots = [], q = Array.from({ length: 8 }, () => []); let n = 0;
  /* streets keep a couple of metres to themselves where the map has no pavement */
  const M = N >> 1; for (let j = 0; j < M; j++) { if (j % 50 === 49) yield; for (let i = 0; i < M; i++) { const c = cls(i * 2 + 1, j * 2 + 1); let v = c === SURF.ROAD || c === SURF.PAVEMENT || c === SURF.PATH ? 1 : c === SURF.WATER || c === SURF.BEACH ? 2 : 0; if (c === SURF.ROAD) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= M || z >= M) continue; const o = cls(x * 2 + 1, z * 2 + 1); if (o !== SURF.BUILDING) for (const k of [0, 1, N, N + 1]) hard[z * 2 * N + x * 2 + k] ||= 1; } if (v) for (const k of [0, 1, N, N + 1]) hard[j * 2 * N + i * 2 + k] = v; } } yield;
  for (const a of tile.areas || []) if (/^(park|pitch|water|wetland|beach|rock)$/.test(a.k)) fill(a.p, N, k => { hard[k] ||= 2; });
  /* no garden on a highway's land, nor beyond it inside the loop of a slip road */
  const kept = highwayReserve(tile); for (let z = 0; z < N; z++) { if (z % 100 === 99) yield; for (let x = 0; x < N; x++) if (!hard[z * N + x] && kept(x + .5, z + .5)) hard[z * N + x] = 2; } yield;
  for (const t of spots) { const c = Math.cos(t.yaw), v = Math.sin(t.yaw), [w, d] = t.size, r = []; for (const [a, b] of [[-w, -d], [w, -d], [w, d], [-w, d]]) r.push((t.x + a * c + b * v) * 10, (t.z - a * v + b * c) * 10); fill(r, N, k => { hard[k] ||= 2; }); } yield;   /* a stall or a workshop that is there already: the yards close round it */
  for (const b of tile.buildings || []) {
    if (++n % 60 === 0) yield; const p = b.p, m = p.length; let A = 0, x = 0, z = 0; for (let i = 0; i < m; i += 2) { const j = (i + 2) % m; A += p[i] * p[j + 1] - p[i + 1] * p[j]; x += p[i] / 5 / m; z += p[i + 1] / 5 / m; } const area = Math.abs(A) / 200; if (x < 0 || z < 0 || x >= N || z >= N) continue;
    const kind = kindOf(b, area, at(x, z)?.zone), o = lots.length + 1; if (kind) lots.push({ o, b, id: b.id, kind, area, x, z, sign: Math.sign(A), zone: at(x, z)?.zone || null, land: 0, pts: [], seed: Math.abs((b.id || 0) % 1000003) + 17 });
    fill(p, N, k => { hard[k] = 3; if (!kind) return; own[k] = o; dist[k] = 0; }); if (kind) edge(p, N, k => { if (own[k] === o) q[0].push(k); });
  } yield;
  /* the land spreads from every wall at once, five steps to the metre and seven across a corner, and stops where it meets somebody else's */
  const reach = lots.map(l => (l.kind === 'shed' ? 6 : REACH[l.kind]) * 5), D = [[1, 5], [-1, 5], [N, 5], [-N, 5], [N + 1, 7], [N - 1, 7], [-N + 1, 7], [-N - 1, 7]]; let left = q[0].length;
  for (let d = 0; left && d < 200; d++) { const l = q[d & 7]; q[d & 7] = []; left -= l.length; for (const k of l) { if (dist[k] !== d) continue; const o = own[k], r = reach[o - 1]; for (const [e, c] of D) { const j = k + e, g = d + c; if (g > r || j < 0 || j >= N * N || hard[j] || dist[j] <= g) continue; const x = j % N; if (Math.abs(x - k % N) > 1) continue; dist[j] = g; own[j] = o; q[g & 7].push(j); left++; } } if (l.length > 2500 || d % 3 === 2) yield; }
  /* a garage or a garden shed stands on the land of the house beside it */
  const E = new Map(), into = new Map(), to = o => into.get(o) || o, touch = new Map(); for (let j = PAD; j < N - PAD; j++) { if (j % 60 === 0) yield; for (let i = PAD; i < N - PAD; i++) { const k = j * N + i, a = own[k]; if (!a) continue; for (const e of [1, N]) { const b = own[k + e]; if (!b || b === a) continue; for (const [s, t] of [[a, b], [b, a]]) if (lots[s - 1].kind === 'shed' && lots[t - 1].kind !== 'shed') { const m = touch.get(s) || touch.set(s, new Map()).get(s); m.set(t, (m.get(t) || 0) + 1); } } } } yield;
  for (const [s, m] of touch) into.set(s, [...m].sort((a, b) => b[1] - a[1])[0][0]); if (into.size) for (let k = 0; k < N * N; k++) if (own[k] && into.has(own[k])) own[k] = into.get(own[k]); yield;
  /* the boundaries, one list of unit edges for each pair of neighbours */
  const kerb = []; for (let j = 0; j < N; j++) { if (j % 24 === 0) yield; for (let i = 0; i < N; i++) { const k = j * N + i, a = own[k], solid = hard[k] === 3; if (a && !solid && i >= PAD && j >= PAD && i < N - PAD && j < N - PAD) { const l = lots[a - 1], r = ((k * 2654435761 >>> 0) ^ l.seed * 40503) >>> 7; l.land++; if (l.pts.length < 34) l.pts.push([i + .5, j + .5]); else if (r % l.land < 34) l.pts[r % 34] = [i + .5, j + .5]; }
    if ((i === N - 1 || own[k + 1] === a) && (j === N - 1 || own[k + N] === a)) continue;   /* the same land on both sides: most of a million square metres */
    for (const [e, x0, z0, x1, z1] of [[1, i + 1, j, i + 1, j + 1], [N, i, j + 1, i + 1, j + 1]]) { if (e === 1 ? i === N - 1 : j === N - 1) continue;   /* no wall along the edge of the square itself: what stands on the other side is not known here, and it can be a shop front */
      const g = k + e, b = own[g], s2 = hard[g] === 3; if (a === b || solid || s2 || a && b && dist[k] + dist[g] < 7) continue;   /* a slit nobody could build in */
      let front1 = 0; const o = a && b ? 0 : (hard[a ? g : k] === 1 ? 1 : 2), key = Math.min(a, b) * 262144 + Math.max(a, b) * 4 + o; if (o === 1 && lots[(a || b) - 1].kind !== 'home') { const m = a ? g : k; if (cls(m % N + .5, (m / N | 0) + .5) === SURF.PATH) continue; }   /* a footway across a works' own yard is no street: no fence along it */ if (o === 1) { kerb.push(x0, z0, x1, z1); const f = a ? k : g, w = a ? -e : e; front1 = hard[f + w] === 3 || hard[f + w * 2] === 3 ? 2 : hard[f + w * 3] === 3 ? 1 : 0; }
      let q = E.get(key); if (!q) E.set(key, q = { a: Math.max(a, b), b: Math.min(a, b), o, e: [] }); q.e.push(x0, z0, x1, z1); if (o === 1) (q.f ||= []).push(front1); } } }
  /* the surface map is in squares of two metres: the street line is drawn straight through its steps, once for everybody along it, so that every wall meets it at the same place */
  const line = new Map(), id = (x, z) => x * (N + 2) + z; yield; for (const c of yield* chains(kerb, N)) { const R = 6, m = c.length; for (let i = 0; i < m; i++) { const r = Math.min(R, i, m - 1 - i); let x = 0, z = 0; for (let k = -r; k <= r; k++) { x += c[i + k][0]; z += c[i + k][1]; } line.set(id(...c[i]), [x / (r * 2 + 1), z / (r * 2 + 1)]); } if (++n % 40 === 0) yield; }
  const soft = (c, street) => c.map((q, i) => { const s = line.get(id(...q)); if (s) return s; if (street || !i || i === c.length - 1) return q; const a = c[i - 1], b = c[i + 1]; return [(a[0] + q[0] + b[0]) / 3, (a[1] + q[1] + b[1]) / 3]; });
  const walls = [], lanes = []; let runs = 0, exactBoundary = null; n = 0; for (const q of E.values()) {
    if (++n % 160 === 0) yield; /* a house that stands on the pavement needs no wall in front of it, only across the gaps beside it: settled once for the whole front */
    if (q.f) { let c = 0; for (const v of q.f) if (v === 2) c++; if (c > q.f.length * .3) q.e = q.f.flatMap((v, i) => v ? [] : q.e.slice(i * 4, i * 4 + 4)); if (!q.e.length) continue; }
    const a = lots[q.a - 1], b = q.b ? lots[q.b - 1] : null, home = a.kind === 'home' || b?.kind === 'home', privatePair = a.kind === 'home' && b?.kind === 'home', seed = a.seed * 31 + (b?.seed || q.o);
    for (const whole of yield* chains(q.e, N)) { const privateRun = privatePair ? ++runs : 0; for (const [c, half] of b ? spans(whole, (x, z) => dist[Math.min(N - 1, z) * N + Math.min(N - 1, x)] / 5) : [[whole, 9]]) { const L = c.length - 1; if (L < 2 || q.o === 1 && !home && L < 15) continue;   /* a yard that works is fenced along its street or it is open: no odd panel in front of it */ let p = simplify(soft(c, q.o === 1), q.o === 1 ? .5 : Math.max(.8, Math.min(1.25, half * .3))); const run = privateRun || ++runs;   /* the further from the houses, the straighter the line between them may be drawn */
      /* A mapped street/path already stops the ownership flood. Never randomly erase the boundary between two distinct private homes; a genuine public alley is excluded by those hard cells. Business and mixed-use alleys keep their existing policy. */
      if (!privatePair && half < 2.9 && half > .7 && L >= 6 && (!home || L > 11 && half > 1.1 && h1(seed, 835) < .13)) { lanes.push({ p, w: half * 2, a: q.a, b: q.b, L, seed }); continue; }
      if (!home) { if (a.kind === 'public' && (!b || b.kind === 'public')) continue; if (!b && (a.kind === 'shop' || a.kind === 'public')) { if (q.o === 1 && L > 8 || h1(seed, 837) > .6) continue; } }
      if (q.o === 0) p = regularizeFenceRun(p, (x,z) => { const i=Math.floor(x),j=Math.floor(z),k=j*N+i; return i>=PAD&&j>=PAD&&i<N-PAD&&j<N-PAD&&!hard[k]&&(own[k]===q.a||own[k]===q.b)&&boundarySafe(x,z)&&![SURF.ROAD,SURF.PAVEMENT,SURF.PATH,SURF.WATER].includes(cls(x,z)); }, (a,b)=>{
        // The 2m surface raster overpaints building edges; use the actual OSM
        // polygon for candidate clearance. The existing Stage check still
        // validates the exact stretched model bounds when each bay is built.
        const L=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(a[1]-b[1],b[0]-a[0]);return !(exactBoundary ||= boundaryIndex(tile)).hit(['wall',(a[0]+b[0])*.5,0,(a[1]+b[1])*.5,yaw,0,-1,1,1],[-L*.5-.25,0,-.3,L*.5+.25,2,.3]);
      });
      for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l > .7) walls.push({ x0: p[i - 1][0], z0: p[i - 1][1], x1: p[i][0], z1: p[i][1], L: l, a: q.a, b: q.b, street: q.o === 1, open: q.o === 2, run, seed, privatePair, mouth: !home && q.o === 1 }); } } }
  } yield;
  /* the front of every house: the side its door is on, or else the side the street is on. From its two corners a wall runs to the boundary, so the back yard is shut off from the front */
  const mine = (x, z, o) => { const i = Math.floor(x), j = Math.floor(z); return i >= RIM && j >= RIM && i < N - RIM && j < N - RIM && own[j * N + i] === o && hard[j * N + i] !== 3; };
  /* a way in for a car: an opening in the street wall, straight in beside the house as far as it goes, and straight out over the verge to the road. Nearly every house has one, so a car that lives here can always get to the street */
  const spot = (x, z) => { const i = Math.floor(x), j = Math.floor(z); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? null : j * N + i; };
  let streetIndex;
  const blockedDrive = (x,z) => {
    const c = cls(x,z);
    // Exact carriageway and sidewalk widths are preferred over the 2m
    // surface raster, which can put a diagonal kerb a metre out of place.
    const roads = streetIndex ||= roadIndex({...tile, roads:tile.roads || []});
    return roads.cover(x,z,.12) || roads.kerbside(x,z,1.72) ||
      c === SURF.ROAD || c === SURF.WATER || c === SURF.BUILDING || c === SURF.PATH ||
      c === SURF.PAVEMENT && !roads.cover(x,z,3);
  };
  const driveway = (l, g, street, o) => {
    const home = l.kind === 'home'; if (home && h1(l.seed, 839) > (l.zone === 'kasi' ? .62 : .93)) return; let best = null, bs = 0;
    for (const w of [g.w, ...street.filter(w => w !== g.w && w.L > 4)]) { const ux = (w.x1 - w.x0) / w.L, uz = (w.z1 - w.z0) / w.L, at = w === g.w ? [g.u - 3, g.u + 3, g.u - 5.5, g.u + 5.5] : [w.L / 2, 2.2, w.L - 2.2]; for (const u of at) { if (u < 1.75 || u > w.L - 1.75) continue; const x = w.x0 + ux * u, z = w.z0 + uz * u; for (const e of [[-uz, ux], [uz, -ux]]) {
      const land = d => [-1.15, 0, 1.15].every(s => { const k = spot(x + e[0] * d + ux * s, z + e[1] * d + uz * s); return k !== null && own[k] === o && hard[k] !== 3; }); let r = 0; while (r < 13 && land(r + 1)) r++; if (r < 4) continue; let out = 0; for (let d = 1; d < 9; d++) { const k = spot(x - e[0] * d, z - e[1] * d); if (k === null || own[k] && own[k] !== o || hard[k] === 3 || hard[k] === 2) break; if (cls(x - e[0] * d, z - e[1] * d) === SURF.ROAD) { out = d; break; } } if (!out) continue;
      const score = Math.min(r, 7) - out * .3 + (w === g.w ? 2 : 0) + h1(l.seed, Math.round(u * 9), 845); if (score > bs) { const q = { w, u, x, z, e, r, out }, start = driveStart(q, blockedDrive); if (start !== null && start < Math.min(r,9)-.5) { bs = score; best = { ...q, start }; } } } } }
    if (!best) return; (best.w.gaps ||= []).push([best.u, 1.6]); l.drive = { x: best.x, z: best.z, yaw: Math.atan2(best.e[0], best.e[1]) }; l.way = best;
  };
  const byLot = new Map(); for (const w of walls) if (w.street) (byLot.get(w.a) || byLot.set(w.a, []).get(w.a)).push(w);
  for (let o = 1; o <= lots.length; o++) { const l = lots[o - 1]; if (o % 60 === 0) yield; if (l.kind === 'shed' || l.kind === 'public' || l.land < 8) continue; const p = l.b.p, m = p.length, street = byLot.get(o) || [], D = front(l.b); let best = null, bd = 1e9;
    for (let i = 0; i < m; i += 2) { const j = (i + 2) % m, dx = (p[j] - p[i]) / 10, dz = (p[j + 1] - p[i + 1]) / 10, len = Math.hypot(dx, dz); if (len < 2.4) continue; const x = (p[i] + p[j]) / 20, z = (p[i + 1] + p[j + 1]) / 20, nx = dz * l.sign / len, nz = -dx * l.sign / len; let r = 40; if (D) r = Math.abs((D.x - x) * nx + (D.z - z) * nz) * 4 + Math.hypot(D.x - x, D.z - z) + (1 - (D.nx * nx + D.nz * nz)) * 30; else for (let d = 1; d < 24; d++) { const i2 = Math.floor(x + nx * d), j2 = Math.floor(z + nz * d); if (i2 < 0 || j2 < 0 || i2 >= N || j2 >= N) break; const k = hard[j2 * N + i2]; if (k === 1) { r = d - len * .1; break; } if (k === 3 && d > 1) break; } if (r < bd) { bd = r; best = { x, z, nx, nz, len, x0: p[i] / 10, z0: p[i + 1] / 10, x1: p[j] / 10, z1: p[j + 1] / 10 }; } }
    if (!best || !D && bd >= 40) continue; l.front = best; l.door = D ? { x: D.x, z: D.z, nx: D.nx, nz: D.nz } : { x: best.x, z: best.z, nx: best.nx, nz: best.nz };
    /* the gate: the bit of street wall nearest to straight out from the door */
    if (street.length) { let g = null, gd = 1e9; for (const w of street) { if (w.L < 1.5) continue; const ux = (w.x1 - w.x0) / w.L, uz = (w.z1 - w.z0) / w.L, tx = l.door.x + l.door.nx * 3, tz = l.door.z + l.door.nz * 3, u = Math.max(.75, Math.min(w.L - .75, (tx - w.x0) * ux + (tz - w.z0) * uz)), x = w.x0 + ux * u, z = w.z0 + uz * u, d = Math.hypot(x - tx, z - tz); if (d < gd) { gd = d; g = { w, u, x, z, yaw: Math.atan2(-uz, ux) }; } } if (g) { l.gate = g; (g.w.gaps ||= []).push([g.u, .78]); driveway(l, g, street, o); } }
    if (l.kind !== 'home') continue; const F = best, tx = (F.x1 - F.x0) / F.len, tz = (F.z1 - F.z0) / F.len, pick = h1(l.seed, 841) > .5 ? 1 : -1; l.side = []; for (const s of [-1, 1]) { const cx = (s < 0 ? F.x0 : F.x1) - F.nx * 1.1, cz = (s < 0 ? F.z0 : F.z1) - F.nz * 1.1; let k = .4; while (k < 9 && mine(cx + tx * s * k, cz + tz * s * k, o)) k += .4; if (k < 1.2 || k >= 9) continue; l.side.push([s, k]); const w = { x0: cx, z0: cz, x1: cx + tx * s * (k + .2), z1: cz + tz * s * (k + .2), L: k + .2, a: o, b: o, street: false, side: true, seed: l.seed + 5 }; if (s === pick && h1(l.seed, 843) < .55) { w.gaps = [[Math.min(.85, w.L / 2), .72]]; l.sideGate = { x: cx + tx * s * w.gaps[0][0], z: cz + tz * s * w.gaps[0][0], yaw: Math.atan2(-tz, tx), w }; } walls.push(w); } }
  return { N, own, dist, hard, lots, walls, lanes };
}
/* the whole metres inside a ring given in decimetres */
function fill(p, N, f) { let z0 = 1e9, z1 = -1e9; for (let i = 1; i < p.length; i += 2) { z0 = Math.min(z0, p[i]); z1 = Math.max(z1, p[i]); } for (let j = Math.max(0, Math.floor(z0 / 10)); j <= Math.min(N - 1, Math.floor(z1 / 10)); j++) { const z = j * 10 + 5, xs = []; for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) if ((p[a + 1] > z) !== (p[b + 1] > z)) xs.push((p[b] - p[a]) * (z - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]); xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k] / 10 - .5)); i <= Math.min(N - 1, Math.floor(xs[k + 1] / 10 - .5)); i++) f(j * N + i); } }
/* the whole metres its outline runs through */
function edge(p, N, f) { const seen = new Set(); for (let a = 0; a < p.length; a += 2) { const b = (a + 2) % p.length, x0 = p[a] / 10, z0 = p[a + 1] / 10, dx = p[b] / 10 - x0, dz = p[b + 1] / 10 - z0, m = Math.ceil(Math.hypot(dx, dz) * 2) || 1; for (let i = 0; i <= m; i++) for (const [u, v] of [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]]) { const x = Math.floor(x0 + dx * i / m + u), z = Math.floor(z0 + dz * i / m + v); if (x < 0 || z < 0 || x >= N || z >= N) continue; const k = z * N + x; if (!seen.has(k)) { seen.add(k); f(k); } } } }

/* a wall as pieces that meet end to end whatever its length: [x, z, yaw, length]. H gives the ground: on a slope the pieces are shorter, and step down it. Openings are left where the wall has gaps. */
export function pieces(w, step, H) {
  const out = [], ux = (w.x1 - w.x0) / w.L, uz = (w.z1 - w.z0) / w.L, yaw = Math.atan2(-uz, ux), cut = (w.gaps || []).map(([u, r]) => [u - r, u + r]).sort((a, b) => a[0] - b[0]), runs = []; let from = w.side ? -.15 : -.05; const end = w.L + .05; for (const [a, b] of cut) { if (a - from > .35) runs.push([from, a]); from = Math.max(from, b); } if (end - from > .35) runs.push([from, end]);
  for (const [a, b] of runs) { const L = b - a; let k = Math.max(1, Math.round(L / step)), rise = 0; for (let i = 0; i < 4; i++) { const p = a + L * i / 4, q = a + L * (i + 1) / 4; rise += Math.abs(H(w.x0 + ux * p, w.z0 + uz * p) - H(w.x0 + ux * q, w.z0 + uz * q)); } k = Math.min(Math.ceil(L / .7), Math.max(k, Math.ceil(rise / .5))); for (let i = 0; i < k; i++) { const u = a + L * (i + .5) / k; out.push([w.x0 + ux * u, w.z0 + uz * u, yaw, L / k]); } } return out;
}
