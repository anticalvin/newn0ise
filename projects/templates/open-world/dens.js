// Crew houses and empty buildings. On works and business land some buildings nobody has a name on are boarded up: a few are where a crew keeps what it took, the rest are just falling down. You can go into all of them.
// A crew house is a job you can do again and again: get in, take the cases, get out. Do it without being seen and it pays more. A while later the crew has filled it again, with other people and other things in other rooms.
// Which buildings: what stands on that ground and what it was built for, never who lives nearby; no building with a name, and no home on a housing street. The crews are made up. The choosing and the numbers are pure (tools/dens-test.mjs).
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { CREWS } from './turf.js';
import { GOODS } from './goods.js';
import { Room } from './homes.js';
import { Shooter } from './armed.js';
import { dress, lookOf } from './looks.js';
import { clear, toWorld, toHome } from './homeplan.js';
import { THINGS, noise } from './insides.js';

export const REFILL = 9 * 60e3, SCRAP = 25 * 60e3, APART = 55, CREW = 6, RUIN = 9, WIDE = 130, FEW = 4, SEEN = 1500;
const PI = Math.PI, pick = (l, r) => l[Math.floor(r * l.length) % l.length];
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/* is this the kind of ground and the kind of building? b: a mapped building, x and z its middle in the tile's own tenths of a metre */
export const suits = (b, kind, areas, x, z) => !b.n && !b.deck && /^(shed|shop|house)$/.test(kind || '') && (b.h || 4) < 13 && ((areas || []).some(a => /^(industrial|commercial|retail|railway|brownfield)$/.test(a.k) && inside(a.p, x, z)) || kind === 'shed' && /industrial|warehouse|hangar/.test(b.k || ''));
/* where a square has hardly any works or business land there is still trade in it: a workshop, a store or a shop nobody has a name on, or a low building on a busy through road. Still what it was built for, and never a home on a housing street */
export const trades = (b, kind, busy) => !b.n && !b.deck && (b.h || 4) < 13 && (kind === 'shed' || kind === 'shop' || kind === 'house' && !!busy);
/* which of them, out of those that suit: [{ id, x, z }] in metres. Six crew houses, well apart, and nine ruins in a square kilometre at most, never next door to one another */
export function choose(list, tx, tz) {
  const out = [], order = list.map(q => ({ ...q, r: h1(Math.abs(q.id) % 1000003, tx * 7 + tz, 901) })).sort((a, b) => a.r - b.r || a.id - b.id); let crews = 0, ruins = 0;
  for (const q of order) { if (crews + ruins >= CREW + RUIN) break; if (out.some(o => Math.hypot(o.x - q.x, o.z - q.z) < APART)) continue; const crew = crews < CREW && (crews === 0 || out.length % 2 === 1) && !out.some(o => o.kind === 'crew' && Math.hypot(o.x - q.x, o.z - q.z) < WIDE); if (!crew && ruins >= RUIN) continue; if (crew) crews++; else ruins++; out.push({ id: q.id, x: q.x, z: q.z, kind: crew ? 'crew' : 'ruin', seed: h1(Math.abs(q.id) % 1000003, 3, 903) }); } return out;
}
/* what is in one case. round: how often it has been filled again; fame: how well you are known, which is why they keep more people and more money there */
export function haul(seed, round, i, fame = 0) { const r = k => h1(Math.floor(seed * 99991), round * 31 + i * 7 + k, 905), goods = []; if (r(1) > .35) goods.push(pick(['watch', 'phone', 'camera', 'laptop', 'headphones', 'chain'], r(2))); if (i === 0) goods.push(pick(['chain', 'goldcoin', 'rough', 'silver'], r(3))); return { cash: Math.round((i ? 1200 + r(4) * 2600 : 5200 + r(4) * 8800) * (1 + Math.min(100, fame) * .006) / 10) * 10, goods: goods.filter(g => GOODS[g]) }; }
export const guards = (seed, round, fame = 0) => Math.min(7, 3 + Math.floor(h1(Math.floor(seed * 99991), round, 907) * 2.6) + (fame > 45 ? 1 : 0) + (round > 2 ? 1 : 0));
export const bonus = (sum, seen) => seen ? 0 : Math.round(sum * .5 / 10) * 10;
export const ready = (was, now, wait = REFILL) => !was || now - was >= wait;
export const until = (was, now, wait = REFILL) => Math.max(0, Math.ceil((wait - (now - was)) / 60e3));
/* a big hall is never one empty floor: racks and stacks make aisles you can creep along, and between them are the corners people use: a couch, something to put your feet on, a mattress */
const CAMP = [[['sofa', 0, -1.5, 0], ['chair', -1.75, .1, PI / 2], ['crate', 1.9, -1.2, 0], ['night', 1.7, .2, -PI / 2]], [['cot', -1.1, -1.3, 0], ['cot', 1.3, -1.3, 0], ['night', .1, -1.4, 0], ['crate', 1.7, .9, 0]], [['desk', 0, -1.3, 0], ['chair', 1.5, .2, -PI / 2], ['boxesup', -1.8, -1.2, 0], ['files', 1.7, -1.4, 0]], [['sofa', -1.6, 0, PI / 2], ['sofa', 1.6, 0, -PI / 2], ['crate', 0, -1.8, 0]]];
function camp(P, D, q, round) {
  const r = (i, k) => h1(Math.floor(D.seed * 99991), i + round * 13, k), W = q.x1 - q.x0, H = q.z1 - q.z0, nx = Math.max(1, Math.floor(W / 6.6)), nz = Math.max(1, Math.floor(H / 5.6)); let made = 0;
  const free = (x, z, a, b) => x - a > q.x0 + .1 && x + a < q.x1 - .1 && z - b > q.z0 + .1 && z + b < q.z1 - .1 && P.clear(x, z, a, b), stand = (k, x, z, yaw, room) => { const [w, d, h] = THINGS[k], turn = Math.abs(Math.sin(yaw)) > .5, a = (turn ? d : w) / 2, b = (turn ? w : d) / 2; if (!free(x, z, a, b) || P.solid.some(s => Math.abs(s[0] - x) < s[2] + a + room && Math.abs(s[1] - z) < s[3] + b + room)) return null; const T = { k, x, z, yaw, w, d, h, room: q.t, tone: r(P.things.length, 961), worn: true }; P.things.push(T); return [x, z, a, b, 1]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const n = i * 17 + j, X = q.x0 + W * (i + .5) / nx, Z = q.z0 + H * (j + .5) / nz, t = r(n, 963); const add = []; if (t < .5) { const l = CAMP[Math.floor(r(n, 965) * CAMP.length) % CAMP.length], a = Math.floor(r(n, 967) * 4) * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); for (const [k, x, z, y] of l) { const o = stand(k, X + x * c + z * s, Z - x * s + z * c, y + a, .3); if (o) add.push(o); } if (add.length) { made++; P.isles.push({ k: 'coffee', x: X, z: Z, yaw: a, w: 1.1, d: .64, h: .42, tone: r(n, 969), worn: true }); add.push([X, Z, .5, .5, 1]); if (D.kind === 'crew') P.lamps.push([X, Z, 1.25, 1]); } }
    else if (t < .92) { const turn = r(n, 971) > .5, k = r(n, 973) > .25 ? 'rack' : 'boxesup'; for (const e of [-1, 0, 1]) for (const back of k === 'rack' ? [-1, 1] : [0]) { if (r(n * 7 + e * 2 + back, 975) < .16) continue; const u = e * (THINGS[k][0] + .06), v = back * .4, o = stand(k, X + (turn ? v : u), Z + (turn ? u : v), (turn ? PI / 2 : 0) + (back < 0 ? PI : 0), 0); if (o) add.push(o); } } P.solid.push(...add); }
  P.camps = (P.camps || 0) + made;
}
/* a floor plan somebody walked away from: half of the furniture gone, nothing on the walls, and what is worth taking in cases on the floor. P: a plan from insides.js */
export function ruin(P, D, round = 0) {
  if (P.ruined) return P; P.ruined = D.kind; const r = (i, k) => h1(Math.floor(D.seed * 99991), i + (P.level || 0) * 97, k), drop = T => { T.gone = true; P.solid = P.solid.filter(q => !(q[4] === 1 && Math.abs(q[0] - T.x) < 1e-6 && Math.abs(q[1] - T.z) < 1e-6)); };
  P.things.forEach((T, i) => { if (T.gone) return; if (/^(tv|plant|till|cooler|piano|safe|arcade|tank|cage|fridge|washer|bike|guitars|trophies|weights)$/.test(T.k) || r(i, 909) > (D.kind === 'crew' ? .7 : .5)) drop(T); else T.worn = true; }); P.isles = P.isles.filter((T, i) => { if (T.h && r(i, 911) > (P.isles.length > 12 ? .22 : .55)) { drop(T); return false; } if (!T.h) return false; T.worn = true; return true; });
  P.pictures = []; P.has = 0; P.spots = P.spots.filter(q => q.k === 'lift' || (q.k !== 'picture' && q.k !== 'hidden' && q.k !== 'safe' && P.things[q.id] && !P.things[q.id].gone && r(q.id, 913) > .55)); for (const q of P.spots) if (q.k !== 'lift') q.k = 'scrap';
  for (const q of P.rooms) if ((q.x1 - q.x0) * (q.z1 - q.z0) > 46) camp(P, D, q, round);
  /* the cases, in the rooms furthest from the door first */
  const door = P.doors.find(d => d.k === 'front') || { x: 0, z: (P.d || 8) / 2 }, rooms = P.rooms.filter(q => (q.x1 - q.x0) * (q.z1 - q.z0) > 3.5).map(q => [Math.hypot((q.x0 + q.x1) / 2 - door.x, (q.z0 + q.z1) / 2 - door.z), q]).sort((a, b) => b[0] - a[0]).map(q => q[1]), want = P.level ? 1 : D.kind === 'crew' ? 3 : 1; P.cases = 0;
  for (let n = 0, t = 0; n < want && t < 60 && rooms.length; t++) { const q = rooms[(n + Math.floor(t / 12)) % rooms.length], k = t + round * 61, x = q.x0 + .55 + (q.x1 - q.x0 - 1.1) * h1(Math.floor(D.seed * 99991), k, 915), z = q.z0 + .55 + (q.z1 - q.z0 - 1.1) * h1(Math.floor(D.seed * 99991), k, 917); if (!P.clear(x, z, .32, .24) || !P.stand(x, z) || P.spots.some(s => Math.hypot(s.x - x, s.z - z) < 1.3)) continue;
    const T = { k: 'case', x, z, yaw: r(t, 919) * 6.28, w: .6, d: .42, h: .35, room: q.t, tone: r(t, 921) }; P.things.push(T); T.id = P.things.length - 1; P.spots.push({ x, z, r: 1.05, k: 'case', id: T.id, thing: 'case', n }); n++; P.cases = n; }
  return P;
}
const WHO = [['Who is that? Lights!', 'Somebody is in the house!', 'You picked the wrong door.'], ['The tide is in. Get them!', 'Hey! Not yours!', 'Close the back. Close the back!'], ['Company! Kestrels, up!', 'Drop the case.', 'You are not leaving with that.']];

export class Dens {
  constructor(life) { this.l = life; this.w = life.w; this.list = []; this.t = 0; this.fronts = new Map(); this.byId = new Map(); this.on = null; this.stats = { won: 0, clean: 0 }; }
  get me() { return this.l.data.me.dens ||= {}; }
  now() { return Date.now(); }
  at(id) { return this.byId.get(id) || null; }
  crew(D) { return Math.floor(D.seed * 97) % CREWS.length; }
  round(D) { return this.me['r' + D.id] || 0; }
  live(D) { return ready(this.me[D.id], this.now(), D.kind === 'crew' ? REFILL : SCRAP); }
  left(D) { return until(this.me[D.id], this.now(), D.kind === 'crew' ? REFILL : SCRAP); }
  name(D) { return D.kind === 'crew' ? CREWS[this.crew(D)][0] + ' house' : 'Empty building'; }
  /* one square kilometre at a time: looking through a few hundred buildings is not something to do in one go for all of them */
  plan() {
    const w = this.w, f = w.focus(); let fresh = false; if (!w.regionKey) { this.list = []; return; }
    for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.data || t.dens || fresh) continue; fresh = true; const tested = [], spare = [], I = w.indoors, main = (w.graph.byTile.get(t.key) || []).filter(e => /^(primary|secondary|tertiary)$/.test(e.c) && !e.r.deck), busy = (X, Z) => main.some(e => { const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, L = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((X - e.a.x) * dx + (Z - e.a.z) * dz) / L)); return Math.hypot(e.a.x + dx * k - X, e.a.z + dz * k - Z) < 24; }); for (const rec of w.bi.byTile.get(t.key) || []) { const b = rec.b, p = b.p; if (b.n || b.deck) continue; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } x /= p.length / 2; z /= p.length / 2; if (I.walkin(b.id)) continue; const kind = I.kind(rec), q = { id: b.id, x: x / 10 + t.ox, z: z / 10 + t.oz, rec }; if (suits(b, kind, t.data.areas, x, z)) tested.push(q); else if (trades(b, kind, kind === 'house' && busy(q.x, q.z))) spare.push(q); }
      /* the ones that can really be entered; asking is dear, so only as many as could be used */
      const by = (a, b) => h1(Math.abs(a.id) % 1000003, t.tx * 7 + t.tz, 901) - h1(Math.abs(b.id) % 1000003, t.tx * 7 + t.tz, 901); tested.sort(by); const good = []; for (const q of [...tested.slice(0, 44), ...(tested.length < 30 ? spare.sort(by).slice(0, 44 - Math.min(30, tested.length)) : [])]) { const J = I.info(q.rec); if (J && !J.honest && J.F.w * J.F.d > 18 && !I.deeds.owns(J)) good.push(q); } t.dens = choose(good, t.tx, t.tz).map(D => ({ ...D, tile: t.key })); }
    this.list.length = 0; this.byId.clear(); for (const t of w.tiles.values()) for (const D of t.dens || []) { D.d = Math.hypot(D.x - f.x, D.z - f.z); this.list.push(D); this.byId.set(D.id, D); } this.list.sort((a, b) => a.d - b.d); this.dressUp(); this.tip();
  }
  /* the first time one of their houses is near, and now and then after that: a word about where */
  tip() { const w = this.w, T = w.sim.time; if (w.home || w.driving || w.police?.stars || w.play.panel || this.l.quest || T < 20 || T < (this.tipT || 0)) return; const D = this.list.find(q => q.kind === 'crew' && q.d < 320 && q.d > 30 && this.live(q)); if (!D) return; this.tipT = T + 600; w.say(this.name(D) + ' · ' + Math.round(D.d / 10) * 10 + ' m from here, on your map', 4200); }
  /* the door of every crew house near enough to have people outside it (turf.js) */
  doors() { const l = []; for (const [id, F] of this.fronts) { const D = this.byId.get(id); if (D?.kind !== 'crew' || !this.live(D) || F.nx === undefined) continue; l.push({ D, id: 'den' + id, kind: 'den', seed: D.seed, yaw: F.yaw, x: F.x + F.nx * 3.4 + Math.cos(F.yaw) * 3.2, z: F.z + F.nz * 3.4 - Math.sin(F.yaw) * 3.2 }); } return l; }
  /* the police never come while you are at it. Clear a place with noise and take everything, and somebody has phoned by the time you are out: two stars, and time to get to a car */
  after(x, z) { this.raid = { t: 9, x, z }; }
  sirens(dt) { const R = this.raid, w = this.w; if (!R || w.home || !w.police) return; if ((R.t -= dt) > 0) return; this.raid = null; if (w.ko?.down) return; w.police.add(0, 2.05); w.police.last = { x: R.x, z: R.z }; w.say('Somebody phoned about the shooting. Police are on the way', 3600); w.shell.score?.cue('star'); }
  update(dt) { this.sirens(dt); if ((this.t -= dt) < 0) { this.t = .8; this.plan(); } const o = this.w.origin; for (const F of this.fronts.values()) F.g.position.set(F.x - o.x, F.y, F.z - o.z); this.inside(dt); }

  // ---------- from the street ----------
  /* boards over the windows, a heap by the wall, and a light over the door when somebody is in */
  dressUp() {
    const w = this.w, K = w.indoors.kit; for (const [id, F] of this.fronts) { const D = this.byId.get(id); if (!D || D.d > 260 || F.live !== this.live(D)) { F.R.dispose(); this.fronts.delete(id); } }
    if (!K.ok) { if (this.list[0]?.d < 300) K.load().catch(() => {}); return; } const D = this.list.find(q => q.d < 210 && !this.fronts.has(q.id) && !w.tilePending(q.x, q.z)); if (!D) return; const rec = w.bi.byId.get(D.id), I = rec && w.indoors.info(rec); if (!I) return;
    const f = I.f, pts = I.pts, n = pts.length / 2, j = (f.i + 1) % n, L = f.len, bays = Math.max(1, Math.round(L / 2.95)), rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw), dir = Math.sign((pts[j * 2] - pts[f.i * 2]) * rx + (pts[j * 2 + 1] - pts[f.i * 2 + 1]) * rz) || 1, R = new Room(K, 'den'), live = this.live(D), y = w.groundAt(f.x + f.nx * .8, f.z + f.nz * .8), r = (a, b = 0) => h1(Math.floor(D.seed * 99991), a, 931 + b), mid = Math.floor(bays / 2), wood = [0x8a6f4e, 0x74603f, 0x9a8262, 0x5f5140];
    for (let b = 0; b < Math.min(bays, 14); b++) { const u = (b - mid) * L / bays * dir, hw = L / bays * .36; if (b === mid) continue; if (r(b) > .85) continue; const g = w.groundAt(f.x + rx * u + f.nx * .5, f.z + rz * u + f.nz * .5) - y; if (r(b, 1) > .55) R.box(u, g + 1.62, .055, hw * 2, 1.5, .03, pick([0x9b8a6c, 0x857456, 0xa79a80], r(b, 2))); for (let k = 0; k < 4; k++) if (r(b * 7 + k, 3) > .16) R.box(u + (r(b * 7 + k, 4) - .5) * .12, g + 1.02 + k * .4, .09 + (k % 2) * .025, hw * 2 + .1 + r(b * 7 + k, 5) * .2, .17, .028, pick(wood, r(b * 7 + k, 6)), false, (r(b * 7 + k, 7) - .5) * .02); }
    if (!live || D.kind === 'ruin') for (const [h, a] of [[.7, .1], [1.35, -.05], [1.9, .04]]) R.box(a * .6, h, .1, 1.24, .16, .03, pick(wood, r(40 + h * 10)));
    for (let k = 0; k < 9; k++) { const u = (r(50 + k) - .5) * Math.min(L, 11), s = .12 + r(60 + k) * .26; if (Math.abs(u) < .9) continue; const g = w.groundAt(f.x + rx * u + f.nx * .5, f.z + rz * u + f.nz * .5) - y; R.box(u, g + s * .3, .24 + r(70 + k) * .3, s * 1.3, s * .6, s, pick([0x8f4d38, 0x9a9488, 0x7c776c, 0xa86a4e], r(80 + k)), false, r(90 + k) * 3); }
    if (D.kind === 'crew' && live) { const c = [0xb08ad0, 0x6fc3cf, 0xe08a66][this.crew(D)]; R.box(0, 2.42, .18, .62, .12, .2, 0x2a2c2e); R.box(0, 2.33, .18, .52, .06, .15, c, true); for (const s of [-1, 1]) { R.box(s * .78, 1.12, .035, .13, 2.24, .02, c); R.box(s * 1.12, .42 + r(97, s + 1) * .2, .3, .46, .4, .36, pick(wood, r(98, s + 1))); } }
    R.finish(null, null, m => m); R.g.rotation.y = f.yaw; const F = { R, g: R.g, x: f.x, y, z: f.z, live, nx: f.nx, nz: f.nz, yaw: f.yaw }; if (D.kind === 'crew' && live) R.g.add(this.sign(this.crew(D))); w.group.add(R.g); this.fronts.set(D.id, F); F.g.position.set(F.x - w.origin.x, y, F.z - w.origin.z);
  }
  /* over the door, so you can pick it out from down the street */
  sign(i) { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(14,15,17,.86)'; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = ['#b08ad0', '#6fc3cf', '#e08a66'][i]; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(25, 47); g.lineTo(48, 26); g.lineTo(71, 47); g.lineTo(65, 47); g.lineTo(65, 68); g.lineTo(31, 68); g.lineTo(31, 47); g.closePath(); g.fill(); g.fillStyle = '#121314'; g.fillRect(43, 53, 10, 15); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.position.set(0, 3.5, .7); s.scale.setScalar(.95); s.name = 'den-sign'; return s; }
  /* what E says and does at the door */
  aim(D) { return D.kind === 'crew' ? this.live(D) ? this.name(D) : 'Empty house' : 'Empty building'; }
  use(D, I) {
    const w = this.w, live = this.live(D); if (D.kind !== 'crew' || !live) { w.a.fx?.play?.('crate', .6); return w.indoors.enter(I); }
    const n = guards(D.seed, this.round(D), this.l.mood?.fame || 0); w.shell.talk(this.name(D), 'Where they keep it', 'Boards on the windows and a light over the door. ' + (n > 3 ? 'There is more than one voice in there.' : 'Somebody coughs inside.') + ' Three cases, and half as much again if nobody sees you.', [['life:den:pick', 'Pick the lock', 'Quiet'], ['life:den:kick', 'Kick it in', 'Loud'], ['close', 'Walk on']], 'Crew house'); this.for = { D, I };
  }
  act(a) {
    const w = this.w; if (a.startsWith('go:')) { const D = this.at(+a.slice(3)); w.play.close(); if (!D) return; const l = w.frame.toLatLon(D.x, D.z); this.l.setNav({ lat: l.lat, lon: l.lon, n: this.name(D) }); return; }
    w.play.close(); const q = this.for; if (!q || w.home) return; const { D, I } = q, f = I.f, open = loud => { w.indoors.log(I.id).open = 1; w.indoors.enter(I, { forced: true }); this.loud = loud || (this.loud === D.id ? D.id : false); };
    if (a === 'kick') { w.a.fx?.play?.('crate', 1); w.a.camera.userData.shake = Math.max(w.a.camera.userData.shake || 0, .3); return open(true); }
    w.law.theft.pick({ lock: I.kind, x: f.x, z: f.z, y: w.walker.y, win: () => open(false), lose: () => { w.say('The lock snaps. They heard that', 2600); open(true); }, slip: () => w.a.fx?.play?.('block', .5) }); void D;
  }

  // ---------- inside ----------
  /* called as a floor is built: indoors.js asks who is here */
  staff() {
    const w = this.w, I = w.indoors, H = I.H, D = H.I.den, live = this.live(D); I.unstaff(); if (!this.on || this.on.H !== H) this.on = { H, D, took: 0, sum: 0, seen: false, men: [], round: this.round(D), out: new Set() }; { const O = this.on, m = (this.me.at ||= {})[D.id]; if (m?.round === O.round) { O.took = m.took; O.sum = m.sum; O.seen0 = m.seen; const L = I.log(D.id); for (const k of m.ids || []) L.took[k] = 1; } }   /* you were here before and did not finish: what you have counts */ if (D.kind !== 'crew' || !live) return; const O = this.on, fame = this.l.mood?.fame || 0; O.men = [];
    const n = guards(D.seed, O.round, fame), r = (i, k) => h1(Math.floor(D.seed * 99991), i + O.round * 17, k); for (let i = 0; i < n; i++) { if (O.out.has(i)) continue; const l = H.plans[1] && i % 3 === 2 ? 1 : 0, P = H.plans[l], rooms = P.rooms.filter(q => (q.x1 - q.x0) * (q.z1 - q.z0) > 4); let at = null; for (let t = 0; t < 24 && !at && rooms.length; t++) { const q = rooms[(i + Math.floor(t / 6)) % rooms.length], x = q.x0 + .5 + (q.x1 - q.x0 - 1) * r(i * 31 + t, 941), z = q.z0 + .5 + (q.z1 - q.z0 - 1) * r(i * 31 + t, 943), c = clear(x, z, P.solid, .34), F = H.I.F; if (Math.hypot(c[0] - x, c[1] - z) < 1e-6 && (l || Math.hypot(x - F.door, z - F.d / 2) > 3)) at = { x, z }; } if (!at) continue;
      const q = I.body(l, Math.floor(D.seed * 9000) + i, { ...at, yaw: r(i, 945) * 6.28, role: 'crew', name: CREWS[this.crew(D)][0] }, 'brawler'), ac = q.ac; q.slot = i; ac.lookTag = 'crew'; dress(ac, { ...lookOf(q.name + i + D.id), hat: pick(['cap', 'beanie', null], r(i, 947)), bag: null }); if (ac.brain) ac.brain.aggro = false; if (i % 3 !== 1 || fame > 60) { q.gun = new Shooter(w, ac, i === 0 && n > 3 ? 'shotgun' : 'pistol'); q.armed = ac.sentry; ac.character.setGun(null); } q.look = q.ac.yaw; ac.sentry = q.idle = () => { ac.intent.mx = ac.intent.mz = 0; ac.faceTarget = false; ac.weaponPose = null; }; O.men.push(q); }
    if (O.seen) this.alarm(O.men[0], true); else if (this.loud === true || this.loud === D.id) { O.hearT = this.loud === true ? .7 : 1.6; } this.loud = false;
  }
  /* they know: everybody in the building comes for you */
  alarm(q, again) {
    const w = this.w, O = this.on; if (!O || O.seen && !again) return; O.seen = true; for (const m of O.men) { if (m.ac.hp <= 0) continue; m.fights = true; m.up = .001; const ac = m.ac; ac.sentry = m.armed || null; if (m.gun) { m.gun.rearm(); m.gun.t = 1.1 + Math.random() * .8; } if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; } ac.target = w.a.player; }
    if (!again && q) { w.say('“' + pick(WHO[this.crew(O.D)], Math.random()) + '”', 3200); w.a.hap?.(); w.shell.score?.cue('star'); }
  }
  inside(dt) {
    const w = this.w, O = this.on, H = w.indoors.H; if (!O) return; if (H !== O.H) return this.gone(); const me = w.walker, I = w.indoors, [u, v] = toHome(H, me.x, me.z);
    for (const q of O.men) { const ac = q.ac; if (ac.hp <= 0) { if (!O.out.has(q.slot)) { O.out.add(q.slot); if (!O.seen && O.men.some(m => m !== q && m.ac.hp > 0 && m.l === q.l && Math.hypot(m.x - q.x, m.z - q.z) < 6)) this.alarm(O.men.find(m => m.ac.hp > 0)); } continue; } if (O.seen) continue; if (q.hp0 !== undefined && ac.hp < q.hp0) { this.alarm(q); break; } q.hp0 = ac.hp;
      const same = q.l === I.L, d = Math.hypot(me.x - q.x, me.z - q.z), wall = same && I.blocked(q, u, v), sp = me.duck ? Math.min(me.speed || 0, 1.1) : me.speed || 0, to = Math.atan2(me.x - q.x, me.z - q.z), off = Math.abs(Math.atan2(Math.sin(to - ac.yaw), Math.cos(to - ac.yaw))); q.turn = (q.turn ?? 2 + q.slot) - dt; if (q.turn < 0) { q.turn = 3 + Math.random() * 4; q.look = Math.random() * 6.28; } q.sus = Math.max(0, q.sus + ((same ? noise(sp, d, wall ? 1 : 0) : noise(sp, d + 4, 2)) - .05) * dt); if (same && !wall && d < 11 && (off < 1.1 || d < (me.duck ? .7 : 1.3))) q.sus += dt * (d < 3.5 ? 2.2 : 1) * (me.duck ? .5 : 1); const want = q.sus > .4 ? to : q.look; ac.yaw += Math.atan2(Math.sin(want - ac.yaw), Math.cos(want - ac.yaw)) * Math.min(1, dt * 2.4); if (q.sus > 1) { this.alarm(q); break; } }
    if (O.hearT !== undefined && (O.hearT -= dt) < 0) { O.hearT = undefined; this.alarm(O.men[0]); }
    if (!O.seen && w.brawl.stats.shots !== (O.shots ??= w.brawl.stats.shots) && O.men.some(m => m.ac.hp > 0)) this.alarm(O.men[0]);
  }
  /* a case, or something out of the rubbish */
  take(s, id, L) {
    const w = this.w, O = this.on, D = w.indoors.H.I.den; L.took[id] = 1; if (s.k !== 'case') { const r = Math.random(); this.l.event = 'den:scrap'; return w.indoors.gain({ cash: r > .5 ? 10 + Math.floor(r * 14) * 10 : 0, goods: r < .3 ? [pick(['lamp', 'radio', 'bottle', 'clock', 'plate'].filter(g => GOODS[g]), r * 3.3)] : [] }); }
    const full = D.kind === 'crew' && this.live(D) || D.kind === 'ruin' && this.live(D), c = !full ? { cash: 0, goods: [] } : D.kind === 'crew' ? haul(D.seed, this.round(D), s.n || 0, this.l.mood?.fame || 0) : { cash: 40 + Math.floor(h1(Math.floor(D.seed * 99991), this.round(D), 951) * 30) * 10, goods: [] };
    w.a.fx?.play?.('pickup', .9); if (!c.cash && !c.goods.length) w.say('Empty. Somebody was here first', 2400); else w.indoors.gain(c); if (O) { O.took++; O.sum += c.cash; if (s.k === 'case') { (this.me.at ||= {})[D.id] = { round: O.round, took: O.took, sum: O.sum, seen: !!(O.seen || O.seen0), ids: [...(this.me.at[D.id]?.round === O.round ? this.me.at[D.id].ids || [] : []), id] }; this.l.save(); } O.of = w.indoors.H.plans.reduce((n, P) => n + (P.cases || 0), 0); if (full && O.took < O.of && D.kind === 'crew') w.say(O.took + ' of ' + O.of + ' cases', 2200); if (full && O.took >= O.of) this.done(O); } w.indoors.again();
  }
  done(O) {
    if (O.done) return; O.done = true; const w = this.w, D = O.D; O.full = true; if (O.seen0) O.seen = true; if (this.me.at) delete this.me.at[D.id]; if (D.kind !== 'crew') return; const extra = bonus(O.sum, O.seen); if (extra) this.l.pay(extra); O.won = true; this.l.incidents.cross(CREWS[this.crew(D)][0]); this.stats.won++; this.me.won = (this.me.won || 0) + 1; if (!O.seen) { this.stats.clean++; this.me.clean = (this.me.clean || 0) + 1; } this.l.event = O.seen ? 'den:won' : 'den:clean';
    w.shell.card(O.seen ? 'House cleared' : 'Nobody saw a thing', 'R ' + (O.sum + extra) + (extra ? ' · R ' + extra + ' of it for being quiet' : '') + (O.seen ? ' · get out before the police come' : '') + ' · full again in ' + REFILL / 60e3 + ' minutes', true); this.l.save();
  }
  /* you left. What you emptied stays empty until they fill it again; those who were after you may follow you out */
  gone() {
    const O = this.on, w = this.w, D = O.D; this.on = null; if (O.won && O.seen) this.after(O.H.I.f.x, O.H.I.f.z); if (O.full) { this.me[D.id] = this.now(); this.me['r' + D.id] = O.round + 1; delete w.indoors.book[D.id]; const old = Object.keys(this.me).filter(k => /^-?\d+$/.test(k)); if (old.length > 120) for (const k of old.sort((a, b) => this.me[a] - this.me[b]).slice(0, 40)) { delete this.me[k]; delete this.me['r' + k]; } this.l.save(); }
    if (O.seen && !w.ko?.down && D.kind === 'crew') { const n = Math.min(2, O.men.filter(q => !O.out.has(q.slot)).length), f = O.H.I.f; if (n) this.l.foesAt({ x: f.x + f.nx * 1.6, z: f.z + f.nz * 1.6 }, n, CREWS[this.crew(D)][0], 'turf', true); }
  }
  clear() { for (const F of this.fronts.values()) F.R.dispose(); this.fronts.clear(); this.list.length = 0; this.byId.clear(); this.on = null; }
  // ---------- the map and the phone ----------
  marks(at, c) { for (const D of this.list) { if (D.d > 700) continue; const live = this.live(D), crew = D.kind === 'crew'; if (!crew && D.d > 260) continue; at(D.x, D.z, () => { c.globalAlpha = live ? 1 : .35; c.fillStyle = crew ? '#ff5a4d' : '#8d9196'; c.beginPath(); c.moveTo(-9, 8); c.lineTo(-9, -2); c.lineTo(0, -10); c.lineTo(9, -2); c.lineTo(9, 8); c.closePath(); c.fill(); c.strokeStyle = '#121314'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-5, 5); c.lineTo(5, -3); c.moveTo(5, 5); c.lineTo(-5, -3); c.stroke(); c.globalAlpha = 1; }); } }
  page(row) { const l = this.list.filter(D => D.kind === 'crew').slice(0, 4), e = this.list.find(D => D.kind === 'ruin' && this.live(D)); if (!l.length && !e) return ''; const far = D => D.d < 950 ? Math.round(D.d / 10) * 10 + ' m away' : (D.d / 1000).toFixed(1) + ' km away'; return `<h4>Crew houses · ${this.me.won || 0} emptied, ${this.me.clean || 0} unseen</h4>` + l.map(D => this.live(D) ? row(this.name(D), far(D) + ' · three cases, more if nobody sees you', 'Go', 'life:den:go:' + D.id) : row(this.name(D), 'You emptied it', this.left(D) + ' min')).join('') + (e ? row('Empty building', far(e) + ' · whatever got left behind', 'Go', 'life:den:go:' + e.id) : ''); }
}
