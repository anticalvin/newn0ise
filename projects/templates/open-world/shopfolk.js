// Who is in the shop you walk into: somebody at the till, and a few people at the shelves or the tables. They come with the shop and go with it, only in opening hours.
// counters() and post() are pure: they read the shop's own solid boxes, so any shop layout gets its cashier behind its own counter.
import { h1 } from './stalls.js';
import { isShopOpen } from './shop-hours.js';
const HANDS = 26;
/* what a mapped shop sells, from its tag or its name; '' lets the building's own number decide */
export const sells = (tag = '', name = '') => { const t = (tag + ' ' + name).toLowerCase(); return /cloth|shoe|boutique|fashion|tailor|sport|jean|wear/.test(t) ? 'clothes' : /hardware|doityourself|paint|car_parts|tyre|build|tool|electr|trade/.test(t) ? 'tools' : /chemist|pharmac|cosmetic|beauty|medical|optic/.test(t) ? 'chemist' : /supermarket|convenience|grocer|butcher|bakery|greengrocer|deli|alcohol|bottle|liquor|spaza|spar\b|checkers|foods?\b|mart\b/.test(t) ? 'food' : ''; };
/* a building on the map that is really somewhere to eat */
export const eats = (am = '', name = '') => /^(restaurant|cafe)$/.test(am) ? am : /^(fast_food|food_court|pub|bar)$/.test(am) || /\b(kfc|steers|nando|wimpy|spur|debonairs|chicken|pizza|burger|grill|fisheries|fish & chips|kitchen|diner)/i.test(name) ? 'restaurant' : /\b(coffee|roast|cafe|café|tea room)/i.test(name) ? 'cafe' : null;
/* boxes in shop metres: { x, z, hx, hz, y0, y1 } with the door at +z. The ones that are counters: waist high, long, and not a table */
export const counters = l => l.filter(b => b.y0 < .15 && b.y1 > .88 && b.y1 < 1.12 && Math.max(b.hx, b.hz) > .6 && Math.min(b.hx, b.hz) > .28 && Math.min(b.hx, b.hz) < .56);
const free = (l, x, z, r, F) => Math.abs(x) < F.w / 2 - .3 - r && Math.abs(z) < F.d / 2 - .3 - r && !l.some(b => b.y1 > .3 && b.y0 < 1.6 && Math.abs(x - b.x) < b.hx + r && Math.abs(z - b.z) < b.hz + r);
/* where the cashier stands, and which way they face */
export function post(l, F) {
  for (const c of counters(l).sort((a, b) => b.z - a.z)) {
    const front = F.d / 2 - .3 - (c.z + c.hz) < 1.4 && c.z > 0, across = c.hx >= c.hz, way = across ? (front ? [[0, 1], [0, -1]] : [[0, -1], [0, 1]]) : [[c.x > 0 ? 1 : -1, 0], [c.x > 0 ? -1 : 1, 0]];
    for (const [a, b] of way) for (const g of [.42, .34, .27]) { const x = c.x + a * (c.hx + g), z = c.z + b * (c.hz + g); if (free(l, x, z, g > .3 ? .22 : .16, F)) return { x, z, yaw: Math.atan2(-a, -b) }; }
    for (const s of [1, -1]) { const x = c.x + s * (c.hx + .42); if (free(l, x, c.z, .22, F)) return { x, z: c.z, yaw: 0 }; }
  }
  /* a small place with no counter: whoever serves stands at the back, facing the door */
  for (let z = -F.d / 2 + 1.2; z < F.d / 2 - 3; z += .5) for (const k of [0, 1, -1, 2, -2, 3, -3]) if (free(l, k * .8, z, .35, F)) return { x: k * .8, z, yaw: 0 };
  return null;
}
/* people looking at what is on the shelves: beside something tall, facing it, with room to walk round them */
export function browsers(l, F, seed, n, taken = []) {
  const out = [], tall = l.filter(b => b.y0 < .5 && b.y1 > 1.2 && Math.max(b.hx, b.hz) > .5 && Math.abs(b.x) + b.hx < F.w / 2 + .1 && b.hx < F.w / 2 - .6 && b.hz < F.d / 2 - .6); if (!tall.length) return out;
  for (let i = 0; i < 60 && out.length < n; i++) { const b = tall[Math.floor(h1(seed, i, 911) * tall.length)], k = h1(seed, i, 912) - .5, s = h1(seed, i, 913) > .5 ? 1 : -1, ax = b.hx >= b.hz, x = b.x + (ax ? k * b.hx * 1.6 : s * (b.hx + .5)), z = b.z + (ax ? s * (b.hz + .5) : k * b.hz * 1.6); if (!free(l, x, z, .26, F) || Math.abs(x) < .8 && z > F.d / 2 - 3 || [...taken, ...out].some(o => Math.hypot(o.x - x, o.z - z) < 1.1)) continue; out.push({ x, z, yaw: ax ? (s > 0 ? Math.PI : 0) : (s > 0 ? -Math.PI / 2 : Math.PI / 2) }); }
  return out;
}
const NAMES = ['Nomsa', 'Faizel', 'Lerato', 'Anele', 'Priya', 'Johan', 'Thabo', 'Zanele', 'Riaan', 'Aisha', 'Kagiso', 'Marelize'];
export class ShopFolk {
  constructor(w) { this.w = w; this.ids = []; this.shop = null; this.robbed = new Map(); this.stats = { opened: 0, held: 0 }; }
  /* the shop's solid parts, turned into its own metres */
  boxes() { const w = this.w, f = w.storeFrame, c = Math.cos(f.yaw), s = Math.sin(f.yaw); return w.storeBoxes().map(b => { const x = b.c[0] + w.origin.x - f.cx, z = b.c[2] + w.origin.z - f.cz, q = b.q ? 2 * Math.atan2(b.q[1], b.q[3]) - f.yaw : 0, a = Math.abs(Math.cos(q)), e = Math.abs(Math.sin(q)); return { x: x * c - z * s, z: x * s + z * c, hx: b.h[0] * a + b.h[2] * e, hz: b.h[0] * e + b.h[2] * a, y0: b.c[1] - b.h[1] - f.y, y1: b.c[1] + b.h[1] - f.y }; }); }
  get open() { const S=this.w.store; return !!S&&!['home','flats','warehouse'].includes(S.kind)&&isShopOpen(S,this.w.a.env.p.time); }
  come() {
    this.go(); const w = this.w, S = w.store, f = w.storeFrame; if (!w.storeActive || !f || !this.open) return; const l = this.boxes(), seed = Math.abs(S.id) % 99991, till = post(l, f), n = Math.min(5, 1 + Math.floor(f.w * f.d / 55 + h1(seed, Math.floor(w.a.env.p.time / 3), 915) * 2)), eat = /restaurant|cafe/.test(S.kind || '');
    if (till) this.put(0, till, 'clerk', seed); browsers(l, f, seed + Math.floor(w.a.env.p.time), eat ? 1 : w.a.env.p.time<6||w.a.env.p.time>=22?Math.min(n,1):n, till ? [till] : []).forEach((o, i) => this.put(i + 1, o, 'shopper', seed)); this.shop = S.id; this.stats.opened++;
  }
  put(i, o, role, seed) {
    const w = this.w, f = w.storeFrame, c = Math.cos(f.yaw), s = Math.sin(f.yaw), x = f.cx + o.x * c + o.z * s, z = f.cz - o.x * s + o.z * c, id = 'home#shop' + this.w.store.id + '/' + i, yaw = f.yaw + o.yaw, r = h1(seed, i, 917);
    w.sim.actors.set(id, { id, kind: 'ped', still: { x, z, yaw, pose: role === 'clerk' ? 'stand' : r > .72 ? 'phone' : 'stand', kind: 'keeper', role, name: NAMES[Math.floor(r * 997) % NAMES.length], stay: true, from: 0, to: 24 }, t: .5, dir: 1, speed: 1.2, seed: Math.floor(r * 2 ** 31), x, z, px: x, pz: z, yaw, tier: 'far', last: 0, acc: 0, hue: r, tile: w.tileAt(x, z)?.key }); this.ids.push(id);
  }
  go() { const A = this.w.sim?.actors, R = this.w.rig; for (const id of this.ids) { if (R?.map?.has(id)) R.drop(id); A?.delete(id); } this.ids = []; this.shop = null; }
  /* somebody behind a till with a gun on them empties it, once a day for each shop */
  held(a, t) {
    const w = this.w; if (a.still?.role !== 'clerk' || t < 1.5) return; const day = Math.floor((w.life.data?.day ?? w.sim.time / 1440) || 0), k = this.shop; if (this.robbed.get(k) === day) return; this.robbed.set(k, day);
    const cash = HANDS * 10 + Math.round(a.hue * 74) * 10; w.life.pay(cash); this.stats.held++; w.life.event = 'rob:shop'; w.brawl.report('theft', w.walker.x, w.walker.z, 1.2, 55, 22); w.a.hap?.(); w.a.fx?.play?.('click', .8); w.say(`${a.still.name} empties the till · R ${cash}`, 3400);
  }
}
