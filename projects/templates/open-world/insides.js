// The inside of any building on the map, worked out from its real footprint and nothing else: rooms, walls, doors, windows, furniture and what is worth taking.
// The same building always has the same inside, so nothing is stored until you change something. Pure numbers, no three and no DOM: tools/insides-test.mjs walks through thousands of them.
// Every home, name and object here is invented. A plan never depends on who lives in an area, and schools, clinics and places of worship have no inside at all.
import { aisles } from './grocerplan.js';
import { h1 } from './stalls.js';
import { wardPlan } from './wardplan.js';
import { hallPlan, cellPlan } from './stationplan.js';

/* metres. u runs along the street wall, v towards the street, both from the middle of the plan. */
export const HIGH = 2.6, RISE = 2.8, WALL = .14, DOOR = .96, HEAD = 2.08, LIFT = 1.9, HALL = 1.7;
const PEACE = /church|cathedral|chapel|mosque|temple|synagogue|shrine|religious|school|kindergarten|college|university|hospital|clinic|police|fire_station|prison|government|embassy|military|civic|public|station|transportation/;
const OPEN = /roof|carport|canopy|grandstand|stadium|toilets|service|transformer|tank|silo|ruins|construction|bridge|kiosk|greenhouse|bunker|container|parking|tower|garages?$/;

/* what a building is for, from its tag, its size and how tall it is; null when nobody goes in */
export function kindOf(b, area) {
  const k = b.k || 'yes', h = b.h || 4; if (PEACE.test(k) || OPEN.test(k) || b.mh > 1 || area < 9) return null;
  if (/office/.test(k)) return h > 9 ? 'office' : 'shop'; if (/apartments|dormitory|hotel|flats/.test(k)) return h > 5.6 ? 'flats' : 'house'; if (/industrial|warehouse|hangar|barn|farm_auxiliary/.test(k)) return 'shed'; if (/retail|supermarket|shop/.test(k)) return h > 12 ? 'office' : 'shop'; if (/commercial/.test(k)) return h > 9 ? 'office' : 'shop';
  if (/house|detached|residential|bungalow|villa|terrace|hut|cabin|farm|shack|static_caravan/.test(k)) return h > 10 ? 'flats' : 'house';
  const r = h1(Math.abs(b.id) % 1000003, 5, 601); if (h > 11) return area > 260 && r > .55 ? 'office' : 'flats'; if (area > 620) return h > 7.5 ? 'flats' : r > .5 ? 'shed' : 'shop'; return 'house';
}
export const areaOf = p => { let A = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) A += p[j] * p[i + 1] - p[i] * p[j + 1]; return A / 2; };

/* the wall with the front door and where in it the door is: the same rule that paints the door on the street (buildings.js pushWalls). pts in metres; pick: a wall chosen for it elsewhere. */
export function front(pts, pick = null) {
  const n = pts.length / 2, sg = Math.sign(areaOf(pts)) || 1; let best = -1, L = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(pts[j * 2] - pts[i * 2], pts[j * 2 + 1] - pts[i * 2 + 1]); if (l > L) { L = l; best = i; } }
  if (pick !== null && pick >= 0 && pick < n) best = pick; const i = best, j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[j * 2] - ax, dz = pts[j * 2 + 1] - az; L = Math.hypot(dx, dz); if (L < 1.7) return null; const bays = Math.max(1, Math.round(L / 2.95)), t = (Math.floor(bays / 2) + .5) / bays, nx = sg * dz / L, nz = -sg * dx / L; return { x: ax + dx * t, z: az + dz * t, nx, nz, yaw: Math.atan2(nx, nz), i, len: L };
}
/* how far a point is inside a ring of points, less than nothing outside it */
export function depth(p, x, z) { let ins = false, d = 1e9; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; const dx = xj - xi, dz = zj - zi, t = Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - xi - dx * t, z - zi - dz * t)); } return ins ? d : -d; }

const CAP = { house: [15, 14], flats: [27, 17], office: [27, 20], shop: [16, 15], shed: [26, 24], bank: [14, 13] };
/* the biggest plain rectangle behind the front door that fits the real walls: { x, z, yaw, w, d, door } or null */
export function fit(pts, f, kind) {
  const [mw, md] = CAP[kind], s = .4, c = Math.cos(f.yaw), q = Math.sin(f.yaw), at = (u, v) => depth(pts, f.x + u * c + v * q, f.z - u * q + v * c) > .1, M = Math.ceil(mw / s), N = Math.ceil(md / s); let L = -M, R = M, best = null, top = 0;
  for (let j = 0; j < N; j++) { const v = -.2 - j * s; if (!at(0, v)) break; let l = 0, r = 0; while (l > L && at((l - 1) * s, v)) l--; while (r < R && at((r + 1) * s, v)) r++; L = Math.max(L, l); R = Math.min(R, r); let a = L * s, b = R * s; if (b - a > mw) { a = Math.max(a, Math.min(-mw / 2, b - mw)); b = a + mw; } const w = b - a, d = j * s; if (w < 2.3) break; const A = w * Math.min(d, w * 2.2); if (A > top && d >= 2.3) { top = A; best = [a, b, d]; } }
  if (!best) return null; const [a, b, d] = best, u = (a + b) / 2, v = -.2 - d / 2; return { x: f.x + u * c + v * q, z: f.z - u * q + v * c, yaw: f.yaw, w: b - a, d, door: Math.max(a + .7, Math.min(b - .7, 0)) - u };
}

/* A home is bigger than it looks from the street. The front wall and the door stay exactly where they are; the rest reaches further back and to the sides, by a different amount in every building.
   F: from fit(). The world is cut away inside the box while you are in it (homes.js pierce), so nothing outside shows through. */
const ROOMY = { house: [8.8, 10.2, 17.5, 17], flats: [11, 12, 32, 21], office: [12, 12, 32, 24], shop: [7.6, 8.4, 20, 19], shed: [10, 11, 34, 30] };
export function grow(F, kind, seed) {
  const [w0, d0, w1, d1] = (ROOMY[kind] || [0, 0, 0, 0]).map(v => v * 1.1); if (!w1) return F; const r = i => h1(seed % 1000003, i, 847), w = Math.max(F.w, Math.min(w1, Math.max(w0 * (.9 + r(1) * .25), F.w * (1.22 + r(2) * .24)))), d = Math.max(F.d, Math.min(d1, Math.max(d0 * (.9 + r(3) * .25), F.d * (1.22 + r(4) * .26)))), door = Math.max(-w / 2 + .75, Math.min(w / 2 - .75, F.door * w / F.w)), c = Math.cos(F.yaw), s = Math.sin(F.yaw), du = F.door - door, dv = (F.d - d) / 2; return { ...F, x: F.x + du * c + dv * s, z: F.z - du * s + dv * c, w, d, door };
}

// ---------- furniture: half the width along the wall, how deep, how tall, what can be in it ----------
export const THINGS = {
  bed: [1.5, 2.05, .9], single: [1, 2, .9], night: [.45, .4, .5, 'small'], wardrobe: [1.2, .6, 2, 'clothes'], dresser: [1.1, .48, 1.5, 'jewels'], sofa: [2, .88, .85], chair: [.8, .8, .85], tv: [1.5, .45, 1.3, 'tech'], books: [1, .34, 1.9, 'books'], desk: [1.2, .6, 1.2, 'papers'], counter: [2.2, .62, 1, 'kitchen'], fridge: [.7, .68, 1.75, 'food'], bath: [1.65, .75, .6], loo: [.45, .7, .85], basin: [.6, .45, .95, 'cabinet'], shower: [.95, .95, 2.1], washer: [.62, .6, .9], safe: [.62, .55, .8, 'safe'], plant: [.42, .42, 1.3], side: [1.3, .42, .85, 'small'],
  drums: [1.7, 1.3, 1.2], guitars: [1.3, .35, 1.4, 'tech'], easel: [.8, .7, 1.6, 'small'], weights: [1.5, 1.35, 1.25], bike: [1.7, .5, 1.05], trophies: [1.1, .36, 1.85, 'trophies'], tank: [1.25, .45, 1.35], sewing: [1.1, .55, 1.1, 'clothes'], bar: [1.9, .6, 1.12, 'bar'], tools: [1.7, .6, 1.9, 'tools'], records: [1.2, .42, 1, 'books'], boxesup: [1.4, .8, 1.2, 'stock'], cage: [.7, .5, 1.5], arcade: [.72, .8, 1.75],
  teller: [1.8, .75, 1.3, 'drawer'], cash: [.9, .6, 1.1, 'cash'], boxes: [1.4, .45, 2, 'boxes'], atm: [.8, .6, 1.8],
  planter: [1.7, .7, 2.05, 'plants'], rack: [2.4, .7, 2.1, 'stock'], shelf: [2, .5, 1.7, 'stock'], crate: [.95, .95, .95, 'stock'], till: [1.8, .7, 1.05, 'till'], cooler: [.4, .4, 1.3], files: [.9, .5, 1.35, 'papers'], bench: [1.6, .5, .5], mail: [1.6, .25, 1.6, 'post'], front: [2.6, .75, 1.15], bag: [.8, .5, .45, 'bag'], minibar: [.56, .56, .85, 'minibar'], pool: [1.5, 2.6, .85], piano: [1.5, .62, 1.2], cot: [1.9, .8, .5],
};
/* a thing that stands in the middle: half width, half depth */
export const ISLES = { table: [.8, .5, .76], coffee: [.55, .32, .42], meet: [1.3, .6, .76], desks: [1.5, .8, 1.15], rug: [1.1, .8, 0], gondola: [1.6, .42, 1.6], pallet: [.9, .7, 1.4], queue: [1.3, .55, 1] };

/* one floor being drawn up */
class Plan {
  constructor(w, d, seed) { this.w = w; this.d = d; this.seed = seed; this.n = 0; this.rooms = []; this.walls = []; this.things = []; this.isles = []; this.spots = []; this.lamps = []; this.solid = []; this.doors = []; this.pictures = []; }
  r() { return h1(this.seed % 1000003, this.n++, 607); }
  room(t, x0, x1, z0, z1, o = {}) { const r = { t, x0, x1, z0, z1, gaps: [], ...o }; this.rooms.push(r); this.lamps.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.min(1.5, .7 + (x1 - x0) * (z1 - z0) * .03)]); return r; }
  /* a wall from a to b, straight along u or v, with holes [middle, width, kind] measured along it */
  wall(ax, az, bx, bz, holes = [], o = {}) {
    const along = Math.abs(bx - ax) > Math.abs(bz - az), L = along ? bx - ax : bz - az, w = { ax, az, bx, bz, along, L, holes: holes.map(h => ({ at: h[0], w: h[1], k: h[2], id: h[3] })).sort((a, b) => a.at - b.at), ...o }; this.walls.push(w); let s = 0; const T = (o.thick || WALL) / 2;
    const put = (a, b) => { if (b - a > .02) this.solid.push(along ? [ax + (a + b) / 2, az, (b - a) / 2, T] : [ax, az + (a + b) / 2, T, (b - a) / 2]); };
    for (const h of w.holes) { if (h.k === 'window') continue; put(s, h.at - h.w / 2); s = h.at + h.w / 2; const x = along ? ax + h.at : ax, z = along ? az : az + h.at; this.doors.push({ x, z, along, w: h.w, k: h.k, id: h.id }); } put(s, L); return w;
  }
  /* keep furniture clear of every door */
  clear(x, z, hw, hd) { return !this.solid.some(q => q[4] && Math.abs(q[0] - x) < q[2] + hw + .04 && Math.abs(q[1] - z) < q[3] + hd + .04) && !this.doors.some(q => { const a = q.along ? q.w / 2 + .12 : .95, b = q.along ? .95 : q.w / 2 + .12; return Math.abs(q.x - x) < a + hw && Math.abs(q.z - z) < b + hd; }); }
  /* is there room for a person here? */
  stand(x, z) { return !this.solid.some(q => q[4] !== 2 && Math.abs(q[0] - x) < q[2] + .3 && Math.abs(q[1] - z) < q[3] + .3); }
  /* stand something against a wall of a room, facing in. Gives the thing, or null when there is no space. */
  add(r, k, o = {}) {
    const [w, d, h, loot] = THINGS[k], sides = [0, 1, 2, 3].map(i => [this.r(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]), g = WALL / 2 + .015;
    for (const s of o.side !== undefined ? [o.side] : sides) {   // 0 back, 1 right, 2 front, 3 left
      const len = s % 2 ? r.z1 - r.z0 : r.x1 - r.x0, room = len - 2 * g - w; if (room < 0) continue; const deep = s % 2 ? r.x1 - r.x0 : r.z1 - r.z0; if (deep - 2 * g - d < .62) continue;
      const t0 = o.mid ? .5 : this.r(); for (let i = 0; i < 9; i++) { const t = (t0 + i * .3819) % 1, a = g + w / 2 + room * t, e = g + d / 2; const x = s === 1 ? r.x1 - e : s === 3 ? r.x0 + e : r.x0 + a, z = s === 0 ? r.z0 + e : s === 2 ? r.z1 - e : r.z0 + a, hw = s % 2 ? d / 2 : w / 2, hd = s % 2 ? w / 2 : d / 2; if (!this.clear(x, z, hw, hd)) continue; const yaw = [0, -Math.PI / 2, Math.PI, Math.PI / 2][s], e2 = d / 2 + .42, fx = x + Math.sin(yaw) * e2, fz = z + Math.cos(yaw) * e2; if (loot && !o.empty && !this.stand(fx, fz)) continue;
        if (h > 1.15 && this.walls.some(q => q.holes.some(o2 => o2.k === 'window' && Math.abs((q.along ? q.az : q.ax) - (s % 2 ? (s === 1 ? r.x1 : r.x0) : (s === 0 ? r.z0 : r.z1))) < .2 && q.along === !(s % 2) && Math.abs((q.along ? q.ax + o2.at - x : q.az + o2.at - z)) < o2.w / 2 + w / 2 - .1))) continue;   // nothing tall in front of a window
        const T = { k, x, z, yaw, w, d, h, room: r.t, tone: this.r(), ...o.as }; this.things.push(T); this.solid.push([x, z, hw, hd, 1]); if (loot && !o.empty) { this.solid.push([fx, fz, .34, .34, 2]); T.loot = loot; T.id = this.things.length - 1; this.spots.push({ x: fx, z: fz, r: Math.max(.75, w / 2 + .15), k: loot, id: T.id, thing: k }); } return T; } }
    return null;
  }
  /* and something in the middle of the floor, where people can still walk round it */
  isle(r, k, o = {}) { const [w, d, h] = ISLES[k], x = o.x ?? (r.x0 + r.x1) / 2, z = o.z ?? (r.z0 + r.z1) / 2, turn = o.turn ? 1 : 0, hw = turn ? d : w, hd = turn ? w : d; if (h && (x - hw - .68 < r.x0 || x + hw + .68 > r.x1 || z - hd - .68 < r.z0 || z + hd + .68 > r.z1)) return null; if (h && (!this.clear(x, z, hw, hd) || this.solid.some(q => q[4] && Math.abs(q[0] - x) < q[2] + hw + .55 && Math.abs(q[1] - z) < q[3] + hd + .55))) return null; const T = { k, x, z, yaw: turn ? Math.PI / 2 : 0, w: w * 2, d: d * 2, h, tone: this.r() }; this.isles.push(T); if (h) this.solid.push([x, z, hw, hd, 1]); return T; }
  /* a picture on a wall with room for one; now and then there is something behind it */
  picture(r, safe) { for (const s of [0, 1, 3]) { const x = s === 1 ? r.x1 - .1 : s === 3 ? r.x0 + .1 : (r.x0 + r.x1) / 2, z = s === 0 ? r.z0 + .1 : (r.z0 + r.z1) / 2; if (this.doors.some(q => Math.hypot(q.x - x, q.z - z) < 1.15) || this.walls.some(q => q.holes.some(o => o.k === 'window' && Math.hypot((q.along ? q.ax + o.at : q.ax) - x, (q.along ? q.az : q.az + o.at) - z) < 1.3)) || this.things.some(q => q.h > 1.2 && Math.hypot(q.x - x, q.z - z) < 1.2)) continue; const yaw = [0, -Math.PI / 2, 0, Math.PI / 2][s], P = { x, z, yaw, tone: this.r(), safe: !!safe }; this.pictures.push(P); const e = this.things.find(q => Math.hypot(q.x - x, q.z - z) < 1) ? 1.15 : .7; this.spots.push({ x: x + Math.sin(yaw) * e, z: z + Math.cos(yaw) * e, r: .7, k: safe ? 'hidden' : 'picture', id: 'p' + (this.pictures.length - 1), thing: 'picture' }); return P; } return null; }
}

/* fill one room with what belongs in it */
function furnish(P, r, o = {}) {
  const big = (r.x1 - r.x0) * (r.z1 - r.z0), add = (k, q) => P.add(r, k, q), any = (...l) => l[Math.floor(P.r() * l.length)];
  switch (r.t) {
    case 'living': add('tv', {}); add('sofa', {}); if (big > 13) add('chair'); if (big > 11) P.isle(r, big > 19 ? 'table' : 'coffee'); add(any('books', 'side', 'books', 'piano')); if (P.r() > .4) add('plant'); break;
    case 'kitchen': add('counter'); add('fridge'); if (big > 9) P.isle(r, 'table'); if (P.r() > .5) add('washer'); break;
    case 'open': add('counter'); add('fridge'); add('tv'); add('sofa'); if (big > 17) P.isle(r, 'table'); if (P.r() > .4) add('books'); add('plant'); break;
    case 'bed': add(big > 9.5 ? 'bed' : 'single'); add('wardrobe'); add('night'); if (big > 8.5) add('dresser'); if (P.r() > .6) add('desk'); break;
    case 'study': add('desk'); add('books'); add('files'); if (P.r() > .4) add('chair'); break;
    case 'bath': add('loo'); add('basin'); add(big > 4.6 && P.r() > .35 ? 'bath' : 'shower') || add('shower'); break;
    case 'one': add('single'); add('counter') || add('fridge'); add('side'); add('wardrobe'); if (big > 13) add('chair'); break;
    case 'motel': add('bed') || add('single'); add('night'); add('tv') || add('side'); add('wardrobe') || add('dresser'); add('basin'); break;
    case 'landing': add('books'); add('chair'); if (P.r() > .5) add('desk'); add('plant'); break;
    case 'games': add('pool') || add('sofa'); add('tv'); add('side'); break;
    case 'music': add('drums'); add('guitars'); add('records'); add('piano') || add('chair'); add('sofa'); break;
    case 'gym': add('weights'); add('bike'); add('weights') || add('bench'); add('tv'); add('plant'); break;
    case 'workshop': add('tools'); add('tools'); add('bench'); add('bike'); add('boxesup'); add('washer'); break;
    case 'sewing': add('sewing'); add('sewing') || add('desk'); add('wardrobe'); add('dresser'); if (big > 11) P.isle(r, 'table'); break;
    case 'atelier': add('easel'); add('easel'); add('books'); add('side'); add('chair'); break;
    case 'store': add('boxesup'); add('boxesup'); add('boxesup') || add('crate'); add('files'); add('fridge'); break;
    case 'lounge': add('bar'); add('sofa'); add('sofa'); add('tank'); add('records'); add('arcade'); if (big > 12) P.isle(r, 'coffee'); add('plant'); break;
    case 'dining': P.isle(r, 'table', { turn: r.z1 - r.z0 > r.x1 - r.x0 }); add('side'); add('trophies'); add('plant'); add('bar'); break;
    case 'back': add('desk'); add('files'); add('crate'); break;
    case 'boss': add('desk'); add('files'); add('books'); add('plant'); break;
    case 'meet': P.isle(r, 'meet', { turn: r.z1 - r.z0 > r.x1 - r.x0 }); add('cooler'); add('plant'); break;
  }
  /* a big room is lived in to its corners: more of what belongs there until about every three square metres has something, a rug, and something on the wall */
  const w = r.x1 - r.x0, d = r.z1 - r.z0, turn = d > w, more = MORE_IN[r.t]; if (!more) return void o;
  if (r.t !== 'bath' && r.t !== 'kitchen' && Math.max(w, d) > 2.9 && Math.min(w, d) > 2.1 && P.r() < .75) P.isle(r, 'rug', { turn });
  const from = Math.floor(P.r() * more.length); let n = P.things.filter(t => t.x > r.x0 && t.x < r.x1 && t.z > r.z0 && t.z < r.z1).length; for (let i = 0; i < more.length && n < big / 3; i++) if (add(more[(from + i) % more.length])) n++;
  if (big > 9 && !P.pictures.some(q => q.x > r.x0 - .1 && q.x < r.x1 + .1 && q.z > r.z0 - .1 && q.z < r.z1 + .1)) P.picture(r, false);
}
const MORE_IN = { living: ['chair', 'side', 'plant', 'books', 'night', 'guitars', 'chair', 'bench', 'trophies', 'tank'], open: ['chair', 'plant', 'side', 'books', 'desk', 'night', 'records'], bed: ['chair', 'plant', 'side', 'night', 'desk', 'books', 'bench', 'trophies', 'guitars'], kitchen: ['side', 'plant', 'boxesup', 'bench'], bath: ['plant', 'bench'], study: ['plant', 'side', 'sofa', 'trophies', 'night'], landing: ['side', 'bench', 'plant', 'trophies'], games: ['records', 'chair', 'plant', 'trophies', 'sofa', 'arcade'], music: ['plant', 'side', 'trophies'], dining: ['plant', 'side', 'books', 'bench'], one: ['night', 'plant', 'books'], atelier: ['easel', 'plant', 'bench'], sewing: ['plant', 'side', 'chair'] };
const cut = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]);
/* windows along an outer wall: a hole for each stretch that has daylight outside. see(u, v): is there open air there? */
const lights = (P, see, ax, az, bx, bz, out, skip = []) => { const along = Math.abs(bx - ax) > Math.abs(bz - az), L = along ? bx - ax : bz - az, n = Math.max(1, Math.round(L / 2.9)), l = []; for (let i = 0; i < n; i++) { const at = L * (i + .5) / n, x = along ? ax + at : ax, z = along ? az : az + at; if (skip.some(q => Math.abs(q - at) < 1.25) || L / n < 1.5) continue; if (!see(x + out[0] * .9, z + out[1] * .9)) continue; l.push([at, Math.min(1.5, L / n - .7), 'window']); } return l; };

/* where the passage to the back of a house runs, measured along it, or null in a house too small to have one */
export const passage = (W, D, door, seed) => W * D < 21 || D < 5.1 ? null : W >= 7.4 ? -W / 2 + W * (.42 + .16 * h1(seed % 1000003, 1, 611)) : door > 0 ? W / 2 - .6 : -W / 2 + .6;
/* the back door: { u, x, z, nx, nz, yaw } on the real wall at the end of that passage, or null when the house goes on behind it. open(x, z): is there air there? */
export function backDoor(pts, F, seed, open) { const u = passage(F.w, F.d, F.door, seed); if (u === null) return null; const c = Math.cos(F.yaw), s = Math.sin(F.yaw), at = v => [F.x + u * c + v * s, F.z - u * s + v * c]; for (let v = -F.d / 2; v > -F.d / 2 - 1.3; v -= .05) { const [x, z] = at(v); if (depth(pts, x, z) > 0) continue; for (const e of [-.42, .42]) { const X = x + e * c - s * .2, Z = z - e * s - c * .2, Q = x + e * c + s * .25, R = z - e * s + c * .25; if (depth(pts, X, Z) > 0 || depth(pts, Q, R) < 0) return null; } return open(x - s * .9, z - c * .9) && open(x - s * 1.7, z - c * 1.7) ? { u, x, z, nx: -s, nz: -c, yaw: F.yaw + Math.PI } : null; } return null; }

/* the odd room: what these people do with the space they have. No two streets are the same */
const ODD = ['music', 'gym', 'workshop', 'sewing', 'atelier', 'store', 'lounge', 'dining', 'study', 'games'];
export const oddRoom = (seed, n) => ODD[Math.floor(h1(seed % 1000003, 3 + n, 849) * ODD.length)];
/* the other way round: a passage from the front door with rooms on either side, and one long room across the back that looks onto the yard */
function longhouse(W, D, door, seed, see, back) {
  const P = new Plan(W, D, seed), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, H = 1.35, zm = z0 + Math.max(4, Math.min(6.4, D * .44)); P.high = HIGH; const a = Math.max(x0, Math.min(x1 - H, door - H / 2)), b = a + H;
  for (const [ax, az, bx, bz, o] of [[x0, z1, x1, z1, [0, 1]], [x0, z0, x1, z0, [0, -1]], [x0, z0, x0, z1, [-1, 0]], [x1, z0, x1, z1, [1, 0]]]) P.wall(ax, az, bx, bz, [...lights(P, see, ax, az, bx, bz, o, o[1] === 1 ? [door - ax] : o[1] === -1 && back !== null ? [back - ax] : []), ...(o[1] === 1 ? [[door - ax, DOOR, 'front']] : o[1] === -1 && back !== null ? [[back - ax, DOOR, 'back']] : [])], { outer: true });
  P.wall(x0, zm, x1, zm, [[(a + b) / 2 - x0, H - .1, 'gap']]); P.room('hall', a, b, zm, z1);
  /* the long room: cooking at one end, sitting at the other */
  const k = h1(seed % 1000003, 9, 849) > .5 ? 1 : -1; let m = k > 0 ? x1 - W * .4 : x0 + W * .4; if (m > a - .35 && m < b + .35) m = m < (a + b) / 2 ? a - .35 : b + .35; P.wall(m, z0, m, zm, [[(zm - z0) / 2, Math.min(2.6, zm - z0 - 1.2), 'gap']]); furnish(P, P.room('living', k > 0 ? x0 : m, k > 0 ? m : x1, z0, zm)); furnish(P, P.room('kitchen', k > 0 ? m : x0, k > 0 ? x1 : m, z0, zm));
  let n = 0, baths = 0, beds = 0; for (const [p, q, e] of [[x0, a, a], [b, x1, b]].sort((u, v) => u[1] - u[0] - (v[1] - v[0]))) { const w = q - p; if (w < 1.7) continue; const L = z1 - zm, c = Math.max(1, Math.min(3, Math.round(L / 3.3))), cuts = cut(zm, z1, c), bath = !baths && (c > 1 || w < 3); if (bath && c > 1) { cuts[0][1] = Math.min(cuts[0][1], zm + 2.4); cuts[1][0] = cuts[0][1]; } P.wall(e, zm, e, z1, cuts.map(([u, v]) => [(u + v) / 2 - zm, DOOR, 'in'])); cuts.forEach(([u, v], i) => { if (i) P.wall(p, u, q, u); const t = bath && !i ? (baths++, 'bath') : !beds++ ? 'bed' : n++ && P.r() > .5 ? 'bed' : oddRoom(seed, n); furnish(P, P.room(t, p, q, u, v)); }); }
  const s = h1(seed % 1000003, 3, 613), rooms = P.rooms.filter(r => !/hall|bath|living|kitchen/.test(r.t)); if (s > .42 && rooms.length) { const r = rooms[Math.floor(h1(seed % 1000003, 4, 613) * rooms.length)]; if (s > .74 && P.picture(r, true)) P.has = 1; else if (P.add(r, 'safe')) P.has = 1; } const l = P.rooms.find(r => r.t === 'living'); if (l) P.picture(l, false); return P;
}
/* a house. level 0 has the front door; two: is there an upstairs? */
function house(W, D, door, seed, level, two, see, motel = false, back = null) {
  if (!motel && !two && !level && W >= 8 && D >= 8.6 && h1(seed % 1000003, 8, 849) < .45) return longhouse(W, D, door, seed, see, back); const P = new Plan(W, D, seed + level * 977), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, S = (a, b) => h1(seed % 1000003, a, b); P.high = HIGH;
  const outer = (list, skip) => { for (const [ax, az, bx, bz, o] of list) P.wall(ax, az, bx, bz, [...lights(P, see, ax, az, bx, bz, o, o[1] === 1 && level === 0 ? [door - ax] : o[1] === -1 && level === 0 && back !== null ? [back - ax] : skip || []), ...(o[1] === 1 && level === 0 ? [[door - ax, DOOR, 'front']] : o[1] === -1 && level === 0 && back !== null ? [[back - ax, DOOR, 'back']] : [])], { outer: true }); };
  const shell = [[x0, z1, x1, z1, [0, 1]], [x0, z0, x1, z0, [0, -1]], [x0, z0, x0, z1, [-1, 0]], [x1, z0, x1, z1, [1, 0]]];
  if (W * D < 21 || D < 5.1) { outer(shell); if (W >= 6.4 && D >= 3) { const m = door > 0 ? x0 + W * .42 : x1 - W * .42; const at = Math.max(.7, Math.min(D - .7, D * .35)); P.wall(m, z0, m, z1, [[at, DOOR, 'in']]); const a = P.room(door > m ? 'bed' : 'one', x0, m, z0, z1), b = P.room(door > m ? 'one' : 'bed', m, x1, z0, z1); furnish(P, a); furnish(P, b); } else furnish(P, P.room(motel ? 'motel' : 'one', x0, x1, z0, z1)); if (motel && S(3, 613) > .62 && P.picture(P.rooms[0], true)) P.has = 1; else P.picture(P.rooms[0], false); return P; }
  const F = two ? Math.max(4.95, Math.min(5.8, D * .5)) : Math.max(2.9, Math.min(5.4, D * .46)), zm = z1 - F, wide = W >= 7.4, H = 1.2, mid = passage(W, D, door, seed), hall = [Math.max(x0, mid - H / 2), Math.min(x1, mid + H / 2)], up = two ? (door < 0 ? 1 : -1) : 0;
  outer(shell); const stair = two ? { x0: up > 0 ? x1 - .98 : x0, x1: up > 0 ? x1 : x0 + .98, lo: zm + .98, hi: z1 - .98 } : null; if (stair) P.stair = stair;
  /* the front of the house: living room, and a kitchen beside it when there is width for one */
  let split = W >= 7.2 && !two || W >= 8.6, km = 0; if (split) { const kw = Math.max(2.6, Math.min(3.6, W * .34)), left = two ? up > 0 : door > 0; km = left ? x0 + kw : x1 - kw; if (Math.abs(km - door) < .8) km += (left ? -1 : 1) * (.8 - Math.abs(km - door)); }
  const holes = [[mid - x0, H - .1, 'gap']]; P.wall(x0, zm, x1, zm, holes); if (split && km > hall[0] - .1 && km < hall[1] + .1) km = km < mid ? hall[0] - .12 : hall[1] + .12;
  /* the wall that made room for the passage may now stand in the front door: the other side of the passage, or no wall at all */
  if (split && Math.abs(km - door) < .72) { const l = [hall[0] - .12, hall[1] + .12].find(k => Math.abs(k - door) >= .72 && k > x0 + 2.2 && k < x1 - 2.2); if (l === undefined) split = false; else km = l; }
  if (stair) { const X = (stair.x0 + stair.x1) / 2, s = up > 0 ? stair.x0 : stair.x1; P.rail = [s, stair.lo, stair.hi]; P.solid.push([s, (stair.lo + stair.hi) / 2, .05, (stair.hi - stair.lo) / 2]); P.solid.push([X, (stair.lo + stair.hi) / 2, .5, (stair.hi - stair.lo) / 2 + .9, 2], [X - up * 1, stair.lo - .5, .9, .5, 2], [X - up * 1, stair.hi + .5, .9, .5, 2]); if (level) P.solid.push([X, stair.lo, .49, .05]); else P.solid.push([X, stair.hi, .49, .05]); }
  if (split) { P.wall(km, zm, km, z1, [[F * .5, 1.5, 'gap']]); const left = km < door; const k = P.room(level ? 'bed' : 'kitchen', left ? x0 : km, left ? km : x1, zm, z1), l = P.room(level ? 'landing' : 'living', left ? km : x0, left ? x1 : km, zm, z1); furnish(P, l); furnish(P, k); } else furnish(P, P.room(level ? 'landing' : 'open', x0, x1, zm, z1));
  /* the back: a passage with rooms off it */
  P.room('hall', hall[0], hall[1], z0, zm); const B = zm - z0; let baths = 0, beds = 0;
  for (const [a, b, e] of [[x0, hall[0], hall[0]], [hall[1], x1, hall[1]]]) { const w = b - a; if (w < 1.7) continue; const n = Math.max(1, Math.min(3, Math.round(B / 3.1))), cuts = cut(z0, zm, n), bath = !baths && (n > 1 || a !== x0 || !wide); if (bath && n > 1) { cuts[n - 1][0] = Math.max(cuts[n - 1][0], zm - 2.3); cuts[n - 2][1] = cuts[n - 1][0]; } P.wall(e, z0, e, zm, cuts.map(([p, q]) => [(p + q) / 2 - z0, DOOR, 'in']));
    cuts.forEach(([p, q], i) => { if (i) P.wall(a, p, b, p); let t = 'bed'; if (bath && i === n - 1) { t = 'bath'; baths++; } else if (beds && P.r() > .6) t = oddRoom(seed, level * 5 + beds + i); else beds++; const r = P.room(t, a, b, p, q); furnish(P, r); }); }
  /* one safe in some houses, in the open or behind a picture */
  const s = S(3, 613), want = !two || level === 1, rooms = P.rooms.filter(r => !/bath|hall|living|open|kitchen|landing/.test(r.t)); if (want && s > .42 && rooms.length) { const r = rooms[Math.floor(S(4, 613) * rooms.length)]; if (s > .74 && P.picture(r, true)) P.has = 1; else if (P.add(r, 'safe')) P.has = 1; } const l = P.rooms.find(r => /living|open|landing/.test(r.t)); if (l) P.picture(l, false); return P;
}
/* who has a hotel room tonight, from what is standing in it. Nobody: made up and empty. The last kind is the one worth the walk. */
export const GUESTS = { none: { bags: 0 }, work: { bags: 1, says: 'A laptop bag, a shirt on a hanger, and a very early alarm' }, couple: { bags: 2, says: 'Two bags, and sand in the bath' }, long: { bags: 2, safe: true, says: 'Somebody has been here for weeks. They have moved the furniture' }, heavy: { bags: 3, safe: true, says: 'Three bags and no luggage tags' } };
export const guest = seed => { const r = h1(seed % 1000003, 41, 829); return r < .2 ? 'none' : r < .56 ? 'work' : r < .82 ? 'couple' : r < .95 ? 'long' : 'heavy'; };
/* one flat off a corridor: the door is on +v, the windows on -v */
function unit(w, d, seed, see, sides = [false, false], use = 'flat') {
  const T = use === 'hotel' ? ['motel', 'motel', 'motel'] : use === 'office' ? ['boss', 'study', 'meet'] : ['open', 'bed', 'one'];
  const P = new Plan(w, d, seed), x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2; P.high = HIGH; P.wall(x0, z0, x1, z0, lights(P, see, x0, z0, x1, z0, [0, -1]), { outer: true }); for (const [x, o, s] of [[x0, -1, 0], [x1, 1, 1]]) P.wall(x, z0, x, z1, sides[s] ? lights(P, see, x, z0, x, z1, [o, 0]) : [], { outer: sides[s] });
  if (w >= 5.6 && d >= 4.4) { const m = x0 + w * .56, b = z1 - Math.max(1.9, Math.min(2.4, d * .4)); P.wall(m, z0, m, z1, [[(b - z0) * .5, DOOR, 'in'], [(b + z1) / 2 - z0, .86, 'in']]); P.wall(m, b, x1, b); P.door = (x0 + m) / 2; P.doors.push({ x: P.door, z: z1, along: true, w: DOOR, k: 'front' }); furnish(P, P.room(T[0], x0, m, z0, z1)); furnish(P, P.room(use === 'hotel' ? 'study' : T[1], m, x1, z0, b)); furnish(P, P.room('bath', m, x1, b, z1)); }
  else { P.door = 0; P.doors.push({ x: 0, z: z1, along: true, w: DOOR, k: 'front' }); furnish(P, P.room(use === 'office' ? 'study' : T[2], x0, x1, z0, z1)); }
  if (use === 'hotel') { const g = guest(seed), q = P.rooms[0]; P.guest = g; P.add(q, 'minibar'); for (let i = 0; i < GUESTS[g].bags; i++) P.add(q, 'bag'); if (GUESTS[g].safe && P.add(q, 'safe')) P.has = 1; P.picture(q, false); return P; }
  const s = h1(seed % 1000003, 3, 613), r = P.rooms.find(q => q.t === 'bed') || P.rooms[0]; if (s > .55) { if (s > .8 && P.picture(r, true)) P.has = 1; else if (P.add(r, 'safe')) P.has = 1; } P.picture(P.rooms[0], false); return P;
}
/* put a small plan into a bigger one, turned by half a circle when s is -1 */
export function place(P, Q, cx, cz, s) { const t = s < 0 ? Math.PI : 0, m = (x, z) => [cx + x * s, cz + z * s], base = P.things.length, pics = P.pictures.length; for (const r of Q.rooms) { const [a, b] = m(r.x0, r.z0), [c, d] = m(r.x1, r.z1); P.rooms.push({ ...r, x0: Math.min(a, c), x1: Math.max(a, c), z0: Math.min(b, d), z1: Math.max(b, d) }); } for (const w of Q.walls) { const [a, b] = m(w.ax, w.az), [c, d] = m(w.bx, w.bz); P.walls.push(s > 0 ? { ...w, ax: a, az: b, bx: c, bz: d } : { ...w, ax: c, az: d, bx: a, bz: b, holes: w.holes.map(h => ({ ...h, at: w.L - h.at })).reverse() }); }
  for (const k of ['things', 'isles', 'pictures']) for (const q of Q[k]) { const [x, z] = m(q.x, q.z); P[k].push({ ...q, x, z, yaw: q.yaw + t }); } for (const q of Q.solid) { const [x, z] = m(q[0], q[1]); P.solid.push([x, z, q[2], q[3], q[4]]); } for (const q of Q.spots) { const [x, z] = m(q.x, q.z); P.spots.push({ ...q, x, z, id: typeof q.id === 'string' ? 'p' + (+q.id.slice(1) + pics) : q.id + base }); } for (const l of Q.lamps) P.lamps.push([...m(l[0], l[1]), l[2]]); for (const q of Q.doors) if (q.k !== 'front') { const [x, z] = m(q.x, q.z); P.doors.push({ ...q, x, z }); } return P; }

/* where the lift and the corridor of a tall building are: the same on every floor */
export function core(W, D) { const back = D < 10.4 ? -D / 2 + LIFT : -HALL / 2, x = 0; return { x, back, front: back + HALL, lift: [x, back - LIFT / 2], both: D >= 10.4 }; }
/* a floor of flats: a corridor, the lift, and a front door for every flat */
function landing(W, D, seed, level, see, use = 'flat', top = false) {
  /* how wide the front doors are apart: every building has its own idea, and the top floor of a tall one is for people with money */
  const pitch = use === 'hotel' ? 4.6 + h1(seed % 1000003, 31, 821) * 1.6 : use === 'office' ? 5 + h1(seed % 1000003, level, 823) * 4 : top ? 13 : 5.6 + h1(seed % 1000003, 33, 821) * 3.6;
  const P = new Plan(W, D, seed + level * 7919), C = core(W, D), x0 = -W / 2, x1 = W / 2; P.high = HIGH; P.units = []; P.room('corridor', x0, x1, C.back, C.front); P.lamps.pop(); for (let x = x0 + 1.5; x < x1; x += 4.4) P.lamps.push([x, (C.back + C.front) / 2, .8]);
  const add = (a, b, z0, z1, s) => { const n = Math.max(1, Math.round((b - a) / pitch)); for (const [p, q] of cut(a, b, n)) { const w = q - p - WALL, d = z1 - z0 - WALL; if (w < 2.6 || d < 2.6) continue; const id = P.units.length, sd = seed + level * 131 + id * 17 + 7, cx = (p + q) / 2, cz = (z0 + z1) / 2, turn = s; const dx = (w >= 5.6 && d >= 4.4 ? -w / 2 + w * .56 / 2 : 0) * turn; P.units.push({ id, use, seed: sd, cx, cz, w, d, s: turn, door: cx + dx, z: s > 0 ? z1 : z0, sides: s > 0 ? [Math.abs(p - x0) < .1, Math.abs(q - x1) < .1] : [Math.abs(q - x1) < .1, Math.abs(p - x0) < .1] }); } };
  /* windows look away from the corridor, so a flat on the back side has its door on +v as drawn and one on the street side is turned round */
  if (C.both) { add(x0, C.x - 1.1, -D / 2, C.back, 1); add(C.x + 1.1, x1, -D / 2, C.back, 1); } add(x0, x1, C.front, D / 2, -1);
  const holes = P.units.filter(u => u.s < 0).map(u => [u.door - x0, DOOR, 'flat', u.id]), backs = P.units.filter(u => u.s > 0).map(u => [u.door - x0, DOOR, 'flat', u.id]); P.wall(x0, C.front, x1, C.front, holes); P.wall(x0, C.back, x1, C.back, [...backs, [C.x - x0, 1.3, 'lift']]); for (const x of [x0, x1]) P.wall(x, C.back, x, C.front, lights(P, see, x, C.back, x, C.front, [Math.sign(x), 0]), { outer: true }); liftBox(P, C); return P;
}
const liftBox = (P, C) => { P.lift = C.lift; const x = C.x, a = C.back - LIFT; P.solid.push([x - 1, C.back - LIFT / 2, .07, LIFT / 2], [x + 1, C.back - LIFT / 2, .07, LIFT / 2], [x, a, 1, .07]); P.spots.push({ x, z: C.back - .75, r: 1.15, k: 'lift', id: 'lift' }); };
/* the ground floor of a tall building, open to the street */
function lobby(W, D, door, seed, kind, see) {
  const P = new Plan(W, D, seed), C = core(W, D), w = Math.min(W, 13), x0 = Math.max(-W / 2, Math.min(door - 1.6, -w / 2)), x1 = Math.min(W / 2, Math.max(door + 1.6, w / 2)), z1 = D / 2; P.high = 3; const r = P.room('lobby', x0, x1, C.back, z1); P.lamps.length = 0; for (const x of [x0 * .55, x1 * .55]) for (let z = C.back + 1.4; z < z1; z += 3.6) P.lamps.push([x, z, 1]);
  P.wall(x0, z1, x1, z1, [...lights(P, see, x0, z1, x1, z1, [0, 1], [door - x0]), [door - x0, 1.5, 'front']], { outer: true }); P.wall(x0, C.back, x1, C.back, [[C.x - x0, 1.3, 'lift']]); for (const x of [x0, x1]) P.wall(x, C.back, x, z1, Math.abs(Math.abs(x) - W / 2) < .1 ? lights(P, see, x, C.back, x, z1, [Math.sign(x), 0]) : [], { outer: true }); liftBox(P, C);
  P.add(r, 'front', { side: door > 0 ? 3 : 1, mid: true, empty: true }); P.desk = P.things.at(-1)?.k === 'front' ? P.things.at(-1) : null; P.add(r, 'mail'); P.add(r, 'sofa'); P.add(r, 'sofa'); P.add(r, 'plant'); P.add(r, 'plant'); if (kind === 'office') P.add(r, 'cooler'); if (x1 - x0 > 7 && z1 - C.back > 5.4) P.isle(r, 'coffee'); P.picture(r, false); P.isle(r, 'rug'); return P;
}
/* a floor of desks, with a room to meet in at one end and the person in charge at the other */
function offices(W, D, seed, level, see) {
  const P = new Plan(W, D, seed + level * 6151), C = core(W, D), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2; P.high = HIGH; for (const [ax, az, bx, bz, o] of [[x0, z1, x1, z1, [0, 1]], [x0, z0, x1, z0, [0, -1]], [x0, z0, x0, z1, [-1, 0]], [x1, z0, x1, z1, [1, 0]]]) P.wall(ax, az, bx, bz, lights(P, see, ax, az, bx, bz, o), { outer: true });
  liftBox(P, C); P.wall(C.x - 1, C.back, C.x + 1, C.back, [[1, 1.3, 'lift']]); P.solid.push([C.x, C.back - LIFT / 2, 1, LIFT / 2, 2]); let a = x0, b = x1; if (W > 13) { a = x0 + 3.7; b = x1 - 3.7; P.wall(a, z0, a, z1, [[D * .68, DOOR, 'in']]); P.wall(b, z0, b, z1, [[D * .68, DOOR, 'in']], { glass: true }); const boss = P.room('boss', x0, a, z0, z1), meet = P.room('meet', b, x1, z0, z1); furnish(P, boss); furnish(P, meet); if (P.r() > .35 && P.add(boss, 'safe')) P.has = 1; P.picture(boss, false); }
  const r = P.room('desks', a, b, z0, z1); for (let x = a + 2.6; x < b - 2.3; x += 4.4) for (let z = z0 + 2; z < z1 - 1.7; z += 3) { const T = P.isle(r, 'desks', { x, z }); if (T) { T.n = P.isles.length - 1; for (let i = 0; i < 4; i++) P.spots.push({ x: x + (i % 2 ? .75 : -.75), z: z + (i > 1 ? 1.25 : -1.25), r: .72, k: 'desktop', id: 'c' + T.n + '_' + i, thing: 'desks', of: T }); } } P.spots = P.spots.filter(q => !q.of || P.stand(q.x, q.z)); P.add(r, 'files'); P.add(r, 'files'); P.add(r, 'cooler'); P.add(r, 'plant'); P.add(r, 'counter'); if (W <= 13 && P.r() > .5 && P.add(r, 'safe')) P.has = 1; return P;
}
/* a few shops sell less than they grow. It is the building's own number that decides, never the street it is in */
export const fronted = seed => h1(seed % 1000003, 3, 977) < .14;
function shop(W, D, door, seed, see) {
  const P = new Plan(W, D, seed), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2; P.high = 3; const back = D > 6.2 ? z0 + Math.min(3.2, D * .32) : null; for (const [ax, az, bx, bz, o] of [[x0, z1, x1, z1, [0, 1]], [x0, z0, x1, z0, [0, -1]], [x0, z0, x0, z1, [-1, 0]], [x1, z0, x1, z1, [1, 0]]]) P.wall(ax, az, bx, bz, [...(o[1] === 1 ? lights(P, see, ax, az, bx, bz, o, [door - x0]) : []), ...(o[1] === 1 ? [[door - x0, DOOR, 'front']] : [])], { outer: true });
  if (back !== null) { P.wall(x0, back, x1, back, [[door > 0 ? 1.1 : W - 1.1, DOOR, 'in']]); const front = fronted(seed), r = P.room(front ? 'grow' : 'back', x0, x1, z0, back); if (front) { for (let i = 0; i < Math.min(5, W / 1.9); i++) P.add(r, 'planter'); P.add(r, 'desk'); P.front = true; } else furnish(P, r); if (P.add(r, 'safe')) P.has = 1; }
  const r = P.room('shop', x0, x1, back ?? z0, z1); P.add(r, 'till', { side: door > 0 ? 3 : 1 }) || P.add(r, 'till'); for (let i = 0; i < Math.min(5, W / 2.4); i++) P.add(r, 'shelf'); P.add(r, 'fridge'); for (let x = x0 + 2.6; x < x1 - 2.4; x += 2.3) for (let z = (back ?? z0) + 2.4; z < z1 - 2.4; z += 4.2) P.isle(r, 'gondola', { x, z, turn: true }); return P;
}
function shed(W, D, door, seed, see) {
  const P = new Plan(W, D, seed), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2; P.high = 3.4; for (const [ax, az, bx, bz, o] of [[x0, z1, x1, z1, [0, 1]], [x0, z0, x1, z0, [0, -1]], [x0, z0, x0, z1, [-1, 0]], [x1, z0, x1, z1, [1, 0]]]) P.wall(ax, az, bx, bz, [...(o[1] === 1 ? lights(P, see, ax, az, bx, bz, o, [door - x0]) : []), ...(o[1] === 1 ? [[door - x0, DOOR, 'front']] : [])], { outer: true });
  let r; if (W > 8 && D > 7) { const s = door > 0 ? -1 : 1, a = s < 0 ? x0 : x1 - 3.6, b = a + 3.6, z = z1 - 3.3; P.wall(a, z, b, z); P.wall(s < 0 ? b : a, z, s < 0 ? b : a, z1, [[1.65, DOOR, 'in']]); const o = P.room('back', a, b, z, z1); furnish(P, o); if (P.add(o, 'safe')) P.has = 1; P.solid.push([(a + b) / 2, (z + z1) / 2, 1.9, 1.75, 2]); }
  r = P.room('store', x0, x1, z0, z1); P.lamps.length = Math.min(P.lamps.length, 1); for (let x = x0 + 3; x < x1; x += 6) for (let z = z0 + 3; z < z1; z += 6) P.lamps.push([x, z, 1.1]); for (let i = 0; i < Math.min(9, (W + D) / 3); i++) P.add(r, P.r() > .3 ? 'rack' : 'crate'); for (let x = x0 + 3; x < x1 - 2.6; x += 3.7) for (let z = z0 + 3; z < z1 - 2.6; z += 3.6) if (P.r() > .4) P.isle(r, 'pallet', { x, z, turn: P.r() > .5 }); return P;
}

/* a bank: a hall with a queue, a row of tellers with a gate at one end, and behind them the strongroom and an office */
function bank(W, D, door, seed, see) {
  const P = new Plan(W, D, seed), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, s = door > .6 ? -1 : door < -.6 ? 1 : h1(seed % 1000003, 2, 671) > .5 ? 1 : -1; P.high = 3.1;
  for (const [ax, az, bx, bz, o] of [[x0, z1, x1, z1, [0, 1]], [x0, z0, x1, z0, [0, -1]], [x0, z0, x0, z1, [-1, 0]], [x1, z0, x1, z1, [1, 0]]]) P.wall(ax, az, bx, bz, o[1] === 1 ? [...lights(P, see, ax, az, bx, bz, o, [door - x0]), [door - x0, DOOR, 'front']] : [], { outer: true });
  const zc = z0 + Math.max(3.9, D * (.42 + .06 * h1(seed % 1000003, 3, 671))), zv = zc - 1.75, gate = 1.15, a = s > 0 ? x0 + gate : x0, b = s > 0 ? x1 : x1 - gate, n = Math.max(2, Math.floor((b - a) / 1.75)), w = (b - a) / n; P.counter = { z: zc, a, b, gate: s > 0 ? x0 + gate / 2 : x1 - gate / 2 };
  /* the strongroom is on the far side from the gate, so you walk past everybody to get to it */
  const vw = Math.max(2.5, Math.min(4.2, W * .42)), va = s > 0 ? x1 - vw : x0, vb = va + vw, V = P.room('vault', va, vb, z0, zv), edge = s > 0 ? va : vb; P.wall(va, zv, vb, zv, [[vw / 2, 1.05, 'vault']]); P.wall(edge, z0, edge, zv); P.vault = { x: va + vw / 2, z: zv, w: 1.05 };
  const oa = s > 0 ? x0 : vb, ob = s > 0 ? va : x1; if (ob - oa > 2.4) { P.wall(oa, zv, ob, zv, [[(ob - oa) / 2, DOOR, 'in']]); const r = P.room('boss', oa, ob, z0, zv); furnish(P, r); }
  P.room('tellers', x0, x1, zv, zc);
  for (let i = 0; i < n; i++) { const x = a + w * (i + .5), id = P.things.length; P.things.push({ k: 'teller', x, z: zc, yaw: 0, w, d: .75, h: 1.3, room: 'tellers', tone: P.r(), loot: 'drawer', id }); P.solid.push([x, zc, w / 2, .375, 1]); P.spots.push({ x, z: zc - .8, r: .85, k: 'drawer', id, thing: 'teller' }); P.solid.push([x, zc - .8, .34, .3, 2]); }
  P.spots.push({ x: P.vault.x, z: zv + .62, r: .9, k: 'vault', id: 'vault' }); P.add(V, 'cash', { side: 0, mid: true }); P.add(V, 'boxes', { side: 1, mid: true }); P.add(V, 'boxes', { side: 3, mid: true }); for (let i = 0; i < 2; i++) P.add(V, 'cash', { side: 0 });
  const H = P.room('hall', x0, x1, zc + .4, z1); P.solid.push([P.counter.gate, zc + .6, gate / 2 + .15, 1.7, 2]); P.isle(H, 'queue', { z: (zc + z1) / 2 }); P.add(H, 'atm', { side: 2 }); P.add(H, 'atm', { side: 2 }); P.add(H, 'bench'); P.add(H, 'desk', { empty: true }); P.add(H, 'plant'); P.add(H, 'plant'); P.add(H, 'cooler'); P.picture(H, false); return P;
}

/* the way to a place, for anybody in the house: how many steps from every point of the floor. way(u, v) gives the direction to go in, or null when there is no way */
export function field(P, W, D, x, z, R = .22, S = .14) {
  const nx = Math.ceil(W / S) + 1, nz = Math.ceil(D / S) + 1, far = new Int16Array(nx * nz).fill(-1), shut = new Uint8Array(nx * nz); for (const [a, b, w, d] of P.solid) for (let j = Math.max(0, Math.ceil((b - d - R + D / 2) / S)); j <= Math.min(nz - 1, Math.floor((b + d + R + D / 2) / S)); j++) for (let i = Math.max(0, Math.ceil((a - w - R + W / 2) / S)); i <= Math.min(nx - 1, Math.floor((a + w + R + W / 2) / S)); i++) shut[j * nx + i] = 1;
  const at = (u, v) => { const i0 = Math.round((u + W / 2) / S), j0 = Math.round((v + D / 2) / S); let b = -1, bd = 1e9; for (let r = 0; r < 4 && b < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const I = i0 + i, J = j0 + j, d = i * i + j * j; if (I > 0 && J > 0 && I < nx - 1 && J < nz - 1 && !shut[J * nx + I] && d < bd) { bd = d; b = J * nx + I; } } return b; };
  const q = [], s = at(x, z); if (s >= 0) { far[s] = 0; q.push(s); } for (let h = 0; h < q.length; h++) { const k = q[h]; for (const e of [1, -1, nx, -nx]) { const g = k + e, i = g % nx; if (g < 0 || g >= nx * nz || i === 0 || i === nx - 1 || shut[g] || far[g] >= 0) continue; far[g] = far[k] + 1; q.push(g); } }
  return { steps: (u, v) => { const k = at(u, v); return k < 0 ? -1 : far[k]; }, way: (u, v) => { let k = at(u, v); if (k < 0 || far[k] < 0) return null; for (let n = 0; n < 3 && far[k] > 0; n++) { let b = k; for (const e of [1, -1, nx, -nx, nx + 1, nx - 1, 1 - nx, -nx - 1]) { const g = k + e; if (far[g] >= 0 && far[g] < far[b] && !(Math.abs(e) !== 1 && Math.abs(e) !== nx && (shut[k + (e > 0 ? nx : -nx)] || shut[k + (e === nx + 1 || e === 1 - nx ? 1 : -1)]))) b = g; } if (b === k) break; k = b; } const du = k % nx * S - W / 2 - u, dv = Math.floor(k / nx) * S - D / 2 - v, L = Math.hypot(du, dv); return L < .05 ? [0, 0] : [du / L, dv / L]; } };
}
/* everywhere a person can walk on this floor from a point: gives can(u, v, r) */
export function reach(P, W, D, x, z, R = .3, S = .12) {
  const nx = Math.ceil(W / S) + 1, nz = Math.ceil(D / S) + 1, seen = new Uint8Array(nx * nz), shut = new Uint8Array(nx * nz); for (const [a, b, w, d, f] of P.solid) { if (f === 2) continue; for (let j = Math.max(0, Math.ceil((b - d - R + D / 2) / S)); j <= Math.min(nz - 1, Math.floor((b + d + R + D / 2) / S)); j++) for (let i = Math.max(0, Math.ceil((a - w - R + W / 2) / S)); i <= Math.min(nx - 1, Math.floor((a + w + R + W / 2) / S)); i++) shut[j * nx + i] = 1; }
  const e = Math.ceil(R / S), i0 = Math.round((x + W / 2) / S), j0 = Math.round((z + D / 2) / S), ok = (i, j) => i >= e && j >= e && i < nx - e && j < nz - e && !shut[j * nx + i], q = []; for (let r = 0; r < 6 && !q.length; r++) for (let a = -r; a <= r && !q.length; a++) for (let b = -r; b <= r; b++) if (ok(i0 + a, j0 + b)) { q.push(i0 + a, j0 + b); seen[(j0 + b) * nx + i0 + a] = 1; break; }
  while (q.length) { const j = q.pop(), i = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(i + a, j + b) && !seen[(j + b) * nx + i + a]) { seen[(j + b) * nx + i + a] = 1; q.push(i + a, j + b); } }
  return (u, v, r) => { for (let j = Math.max(0, Math.floor((v - r + D / 2) / S)); j <= Math.min(nz - 1, Math.ceil((v + r + D / 2) / S)); j++) for (let i = Math.max(0, Math.floor((u - r + W / 2) / S)); i <= Math.min(nx - 1, Math.ceil((u + r + W / 2) / S)); i++) if (seen[j * nx + i] && Math.hypot(i * S - W / 2 - u, j * S - D / 2 - v) < r) return true; return false; };
}
/* a side of a room nobody can get near: a point on it, or null. A wardrobe on a wall is fine, you can stand in front of it */
export function cornered(P, can) {
  for (const r of P.rooms) { const w = r.x1 - r.x0, d = r.z1 - r.z0; if (w < 1.3 || d < 1.3 || r.t === 'corridor' || r.t === 'hall' || r.t === 'vault') continue;
    for (const [x, z, a, b] of [[r.x0, (r.z0 + r.z1) / 2, 0, d], [r.x1, (r.z0 + r.z1) / 2, 0, d], [(r.x0 + r.x1) / 2, r.z0, w, 0], [(r.x0 + r.x1) / 2, r.z1, w, 0]]) { let n = 0; for (const k of [-.36, -.18, 0, .18, .36]) if (can(x + a * k, z + b * k, .98)) n++; if (n < 2) return [x, z]; } }
  return null;
}
/* last look round: whatever stands in the way of a room goes, and what still cannot be reached is not offered */
function tidy(P, W, D, from) {
  const shut = can => P.rooms.find(r => { const w = r.x1 - r.x0, d = r.z1 - r.z0; for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) if (can(r.x0 + w * i / 6, r.z0 + d * j / 6, .15)) return false; return true; }), foot = P.stair && [(P.stair.x0 + P.stair.x1) / 2, P.level ? P.stair.hi + .4 : P.stair.lo - .4]; let can;
  /* nothing stands in the way of whoever comes in from the street or the yard */
  for (const g of P.doors) if (g.k === 'front' || g.k === 'back') for (const l of [P.things, P.isles]) for (const b of l) { if (!b.h || b.gone) continue; const c = Math.abs(Math.cos(b.yaw || 0)), n = Math.abs(Math.sin(b.yaw || 0)), hw = (b.w * c + b.d * n) / 2, hd = (b.w * n + b.d * c) / 2; if (Math.abs(b.x - g.x) > hw + .34 || Math.abs(b.z - g.z) > hd + 1.05) continue; b.gone = true; P.solid = P.solid.filter(q => !(q[4] === 1 && Math.abs(q[0] - b.x) < 1e-6 && Math.abs(q[1] - b.z) < 1e-6)); P.spots = P.spots.filter(q => q.id !== b.id || b.id === undefined || q.thing === 'picture'); }
  for (let n = 0; n < 14; n++) { can = reach(P, W, D, ...from); const r = shut(can); if (!r && (!foot || can(...foot, .35))) break; const x = r ? (r.x0 + r.x1) / 2 : foot[0], z = r ? (r.z0 + r.z1) / 2 : foot[1]; let b = null, bd = 1e9; for (const l of [P.things, P.isles]) for (const q of l) { if (!q.h || q.gone) continue; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } if (!b) break; b.gone = true; P.solid = P.solid.filter(q => !(q[4] === 1 && Math.abs(q[0] - b.x) < 1e-6 && Math.abs(q[1] - b.z) < 1e-6)); P.spots = P.spots.filter(q => q.id !== b.id || q.thing === 'picture'); }
  /* and you can get to every side of every room: whatever shuts a wall or a corner off goes, the smallest thing first */
  const out = b => { b.gone = true; P.solid = P.solid.filter(q => !(q[4] === 1 && Math.abs(q[0] - b.x) < 1e-6 && Math.abs(q[1] - b.z) < 1e-6)); P.spots = P.spots.filter(q => q.id !== b.id || b.id === undefined || q.thing === 'picture'); };
  for (let n = 0; n < 16; n++) { const w = cornered(P, can); if (!w) break; let b = null, bd = 1e9; for (const l of [P.things, P.isles]) for (const q of l) { if (!q.h || q.gone || /^(safe|front|teller|till|counter|bed|single|cash|boxes)$/.test(q.k)) continue; const d = Math.hypot(q.x - w[0], q.z - w[1]) + (q.w || 1) * (q.d || .5) * .25; if (d < bd && d < 2.6) { bd = d; b = q; } } if (!b) break; out(b); can = reach(P, W, D, ...from); }
  P.isles = P.isles.filter(q => !q.gone); P.spots = P.spots.filter(q => !q.of?.gone); P.solid = P.solid.filter(q => q[4] !== 2); can = reach(P, W, D, ...from, .25, .1); P.spots = P.spots.filter(q => q.k === 'lift' || can(q.x, q.z, q.r - .1));   /* for things, what a person can just squeeze past is enough */ if (P.has && !P.spots.some(q => q.k === 'safe' || q.k === 'hidden')) P.has = 0; return P;
}

/* a supermarket: one big bright room with a glass front; what stands in it is worked out in grocerplan.js */
function grocery(W, D, door, seed) {
  const P = new Plan(W, D, seed), x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2; P.high = W > 15 ? 3.9 : 3.3; const open = []; for (let x = x0 + 1.7; x < x1 - 1.2; x += 2.6) if (Math.abs(x - door) > 2.1) open.push([x - x0, 2.2, 'window']);
  P.wall(x0, z1, x1, z1, [...open, [door - x0, 1.8, 'front']], { outer: true }); P.wall(x0, z0, x1, z0, [], { outer: true }); for (const x of [x0, x1]) P.wall(x, z0, x, z1, [], { outer: true });
  P.room('market', x0, x1, z0, z1); P.lamps.length = 0; for (let x = x0 + 2.4; x < x1 - 1; x += 4.2) for (let z = z0 + 2; z < z1; z += 4) P.lamps.push([x, z, 1.5]); P.solid.push(...aisles(W, D, door, seed).solid); P.kind = 'grocery'; P.level = 0; P.floors = 1; return P;
}

/* how many floors can be reached, counting the street one */
export const storeys = (kind, h, W, D) => kind === 'house' ? h >= 5.2 && W >= 6.6 && D >= 8.4 ? 2 : 1 : kind === 'flats' || kind === 'office' ? (W >= 5.6 && D >= 6.4 ? Math.max(1, Math.floor((h - .4) / 3.1)) : 1) : 1;
/* one floor of a building. see(u, v): is there daylight outside at this point? */
export function floorPlan(kind, R, seed, level = 0, h = 4, see = () => true) {
  if (kind === 'grocery') return grocery(R.w, R.d, R.door, seed);
  if (kind === 'station') { const P = new Plan(R.w, R.d, seed), c = R.style.startsWith('cell-'); (c ? cellPlan : hallPlan)(P, R.w, R.d, c ? R.style.slice(5) : R.style); P.kind = kind; P.level = 0; P.floors = 1; return P; }
  if (kind === 'hospital') { const P = wardPlan(new Plan(R.w, R.d, seed), R.w, R.d, seed); P.kind = kind; P.level = 0; P.floors = 1; return P; }
  const n = storeys(kind, h, R.w, R.d); let P; if (kind === 'house' || (kind === 'flats' || kind === 'office') && n < 2) P = house(R.w, R.d, R.door, seed, level, kind === 'house' && n > 1, R.motel ? () => false : see, !!R.motel, R.back ?? null); else if (kind === 'flats') P = level ? landing(R.w, R.d, seed, level, see, R.hotel ? 'hotel' : 'flat', level === n - 1 && n > 5) : lobby(R.w, R.d, R.door, seed, kind, see); else if (kind === 'office') P = level ? h1(seed % 1000003, level, 825) < .38 ? landing(R.w, R.d, seed, level, see, 'office') : offices(R.w, R.d, seed, level, see) : lobby(R.w, R.d, R.door, seed, kind, see); else P = (kind === 'shed' ? shed : kind === 'bank' ? bank : shop)(R.w, R.d, R.door, seed, see);
  if (R.hotel && !level && P.desk) { const T = P.desk, c = Math.cos(T.yaw), s = Math.sin(T.yaw), f = T.d / 2 + .32; P.spots.push({ x: T.x + c * .95 + s * f, z: T.z - s * .95 + c * f, r: .7, k: 'till', id: 'desk', thing: 'front' }); }
  P.kind = kind; P.level = level; P.floors = n; const C = P.lift && core(R.w, R.d); return tidy(P, R.w, R.d, P.stair && level ? [(P.stair.x0 + P.stair.x1) / 2, P.stair.hi + .45] : P.lift && level ? [C.x, C.back + .6] : [R.door, R.d / 2 - .5]);
}
export const flatPlan = (U, see = () => true) => { const P = unit(U.w, U.d, U.seed, (x, z) => see(U.cx + x * U.s, U.cz + z * U.s), U.sides, U.use); return tidy(P, U.w, U.d, [P.door, U.d / 2 - .5]); };

// ---------- what is worth taking, and who might mind ----------
const LOOT = {
  bag: ['laptop', 'camera', 'headphones', 'tablet', 'perfume', 'watch', 'novel', 'linen', 'glasses', 'phone', 'handbag'], minibar: ['Cold drink', 'Biltong', 'bottle'],
  trophies: ['vuvuzela', 'ball', 'silver', 'goldcoin', 'photo', 'bat'], bar: ['bottle', 'silver', 'glasses', 'radio'], tools: ['torch', 'radio', 'lamp', 'key'],
  small: ['key', 'glasses', 'perfume', 'photo', 'torch', 'cufflinks'], clothes: ['linen', 'greentrack', 'ochre', 'charcoal', 'jacketblue', 'handbag'], jewels: ['ring', 'chain', 'watch', 'earrings', 'perfume', 'brooch'], tech: ['speaker', 'console', 'radio', 'camera', 'headphones', 'tablet'], books: ['novel', 'atlas', 'jazz', 'kwaito', 'stamps'], papers: ['headphones', 'pen', 'tablet', 'camera', 'phone'], kitchen: ['kettle', 'plate', 'silver', 'mixer'], food: ['Loaf of bread', 'Cold drink', 'Biltong'], cabinet: ['perfume', 'glasses'], plants: ['greens'], stock: ['torch', 'speaker', 'jacketblue', 'radio', 'lamp', 'ball', 'headphones'], post: ['stamps'],
};
/* what is in one thing: { goods: [ids], cash }. room: a number for this very drawer; day: it fills up again when the people come home */
/* how much there is in a house, and it has nothing to do with where the house is: 0 nothing worth the trouble, 1 the usual, 2 a good night, 3 the one people tell stories about */
export const luck = (seed, day = 0) => { const r = h1(seed % 1000003, day, 851); return r < .22 ? 0 : r < .74 ? 1 : r < .95 ? 2 : 3; };
const RICH = ['goldcoin', 'watch', 'chain', 'painting', 'camera', 'laptop', 'silver', 'ring'];
export function contents(k, seed, day = 0, lucky = 1) {
  const c = basic(k, seed, day), r = i => h1(seed % 1000003, i + day * 13, 853); if (lucky === 1 || /^(till|desktop|cash|drawer|boxes|food|picture|post|bag|minibar)$/.test(k)) { if (k === 'bag' && !c.cash && !c.goods.length) c.cash = 80 + Math.round(r(6) * 30) * 10; return c; } const vault = k === 'safe' || k === 'hidden';
  if (!lucky) return vault ? { cash: Math.round(c.cash * .25 / 10) * 10, goods: r(1) > .5 ? ['photo'] : [] } : { cash: 0, goods: r(1) > .8 ? c.goods.slice(0, 1) : [] };
  const goods = [...c.goods]; if (lucky === 3 ? r(2) > .25 : r(2) > .62) goods.push(RICH[Math.floor(r(3) * RICH.length)]); return { cash: Math.round((c.cash * (lucky === 3 ? 2.2 : 1.4) + (r(4) > (lucky === 3 ? .5 : .8) ? 150 + r(5) * (lucky === 3 ? 1400 : 350) : 0)) / 10) * 10, goods };
}
function basic(k, seed, day) {
  const r = i => h1(seed % 1000003, i + day * 13, 617); if (k === 'safe' || k === 'hidden') return { cash: 600 + Math.round(r(0) ** 2 * 64) * 100, goods: [r(1) > .35 ? 'chain' : 'watch', ...(r(2) > .5 ? ['goldcoin'] : []), ...(r(3) > .75 ? ['stamps'] : [])] };
  if (k === 'desktop') return { cash: 0, goods: [r(0) > .3 ? 'computer' : 'laptop'] }; if (k === 'cash') return { cash: 2400 + Math.round(r(0) * 52) * 100, goods: [] }; if (k === 'drawer') return { cash: 300 + Math.round(r(0) * 110) * 10, goods: [] }; if (k === 'boxes') return { cash: Math.round(r(0) * 9) * 100, goods: ['goldcoin', ...(r(1) > .4 ? ['watch'] : []), ...(r(2) > .6 ? [r(3) > .5 ? 'brooch' : 'stamps'] : [])] };
  if (k === 'till') return { cash: 120 + Math.round(r(0) * 90) * 10, goods: [] }; if (k === 'picture') return { cash: 0, goods: r(0) > .8 ? ['painting'] : [] }; const L = LOOT[k]; if (!L) return { cash: 0, goods: [] };
  const some = k === 'post' ? .12 : k === 'food' || k === 'minibar' ? .75 : k === 'bag' ? .92 : .62; return { cash: r(1) > (k === 'bag' ? .5 : .72) && k !== 'food' && k !== 'minibar' ? 10 + Math.round(r(2) ** 2 * 40) * 10 : 0, goods: r(3) < some ? [L[Math.floor(r(4) * L.length)], ...(r(5) > .82 ? [L[Math.floor(r(6) * L.length)]] : [])] : [] };
}
/* who is in at this hour: { home, asleep, brave, alarm }. The same people keep the same habits. */
export function dweller(seed, kind, hour, day = 0) {
  if (kind === 'bank') { const open = hour >= 8 && hour < 17; return { home: open, asleep: false, brave: true, alarm: true, open }; }
  const r = i => h1(seed % 1000003, i, 619), night = hour >= 22.5 || hour < 6, evening = hour >= 18 && !night, d = h1(seed % 1000003, day, 621); if (kind === 'shop' || kind === 'shed' || kind === 'office') { const open = hour >= 7.5 && hour < 18; return { home: open || r(1) > .72, asleep: false, brave: !open || r(2) > .7, alarm: !open && r(3) > .35, open }; }
  return { home: d < (night ? .72 : evening ? .66 : .3 + r(4) * .2), asleep: night, brave: r(2) > .74, alarm: r(3) > .6, open: false };
}
/* what somebody does when they find you in their house. armed: you have a gun out. Nobody is brave because of where they live */
export const reaction = (seed, brave, armed) => { const r = h1(seed % 1000003, 2, 855); return armed && r < (brave ? .45 : .86) ? 'freeze' : brave ? 'fight' : r < .42 ? 'flee' : r < .84 ? 'call' : 'fight'; };
/* how loud somebody is at this distance, 0 to 1: creeping is quiet, running is not */
export const noise = (speed, dist, walls = 0) => Math.max(0, Math.min(1, (speed < 1.2 ? .05 : speed < 2.6 ? .22 : .75) * Math.max(0, 1 - dist / (speed > 2.6 ? 13 : 7)) * (1 - walls * .3)));

/* the dial of a safe: turn it, feel for the place, stop there. Three places and it opens. Nothing like a real one. */
export const newDial = seed => ({ at: 0, v: 0, n: 3, done: 0, miss: 0, want: .15 + h1(seed % 1000003, 1, 623) * .7, seed });
export function spin(D, turn, dt) { D.v += (turn * .3 - D.v) * Math.min(1, dt * 9); D.at = ((D.at + D.v * dt) % 1 + 1) % 1; }
/* how close: 0 far, 1 warm, 2 close, 3 there */
export const feel = D => { const d = Math.abs(((D.at - D.want + .5) % 1 + 1) % 1 - .5); return d < .022 ? 3 : d < .07 ? 2 : d < .16 ? 1 : 0; };
export function stop(D) { if (feel(D) < 3) { D.miss++; return 'miss'; } D.done++; D.want = (D.at + .22 + h1(D.seed % 1000003, D.done + 2, 623) * .56) % 1; return D.done >= D.n ? 'open' : 'hit'; }
