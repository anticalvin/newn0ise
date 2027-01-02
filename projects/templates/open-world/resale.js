// Cash Confusers: the second-hand chain. A shop you walk into, with a counter that buys what is in your bag and in the boot of the car outside, and shelves you can buy from.
// They pay on the spot, less than Stoep Market gets you in a few hours and more than the scrap dealer. Every day each shop is short of one kind of thing and pays extra for it.
// The chain, its name and its signs are invented (asset library, packs 117-120; tools/world/bake_resale.py). The rules at the top are pure (tools/resale-test.mjs).
import * as THREE from 'three';
import { GOODS, COND, title, worth, bulk, tradeableGood } from './goods.js';
import { h1 } from './stalls.js';
import { chained, cashConfusersName } from './cash-confusers-brand.js';

export const RESALE = 'Cash Confusers', PAYS = .65, EXTRA = .9, RACKS = 6;
export const RHALF = [3.05, 3.05], RKEEP = [-1.35, -2.1], RFRONT = 4.1;
let _kinds; const kinds = () => _kinds ||= [...new Set(Object.keys(GOODS).filter(def=>tradeableGood({def})).map(def=>GOODS[def][1]))];   // asked for late: goods.js, stalls.js and this file know each other
const AREAS = ['Corner', 'High Road', 'Bargain Bay', 'Second Street', 'Station Side', 'Old Market', 'Crossroads', 'Lower End'];
const num = id => [...String(id)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), rand = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ');
/* where one stands, told apart by a second name that never changes */
export const branch = seed => `${RESALE} ${AREAS[Math.floor(seed * 997) % AREAS.length]}`;
/* what this shop is short of today */
export const wants = (id, day) => kinds()[Math.floor(h1(num(id), day, 611) * kinds().length) % kinds().length];
/* what they put on the counter for it, now */
export const offer = (it, id, day) => tradeableGood(it) ? Math.max(5, Math.round(worth(it) * (GOODS[it.def][1] === wants(id, day) ? EXTRA : PAYS) / 5) * 5) : 0;
/* six used things on the shelf, other ones tomorrow. What you bought is gone until then */
export function racks(id, day, got = []) { const all = Object.keys(GOODS).filter(def=>tradeableGood({def})), out = []; for (let i = 0; out.length < RACKS && i < 60; i++) { const def = all[Math.floor(h1(num(id) + i, day, 613) * all.length) % all.length]; if (!out.some(o => o.def === def)) out.push({ def, cond: Math.floor(h1(num(id) + i, day, 617) * 3) }); } return out.map((o, i) => ({ ...o, i, price: Math.round(worth(o) * 1.05 / 5) * 5, gone: got.includes(i) })); }
/* what is solid, in the shop's own metres: [middle x, middle z, half width, half depth, half height, middle height]. The fittings of bake_resale.py, a touch smaller so that you can slip between them */
const WALLS = [[0, -2.96, 3.02, .1, 1.7, 1.7], [-2.96, 0, .1, 2.95, 1.7, 1.7], [2.96, 0, .1, 2.95, 1.7, 1.7], [-1.86, 2.98, 1.1, .12, 1.7, 1.7], [1.86, 2.98, 1.1, .12, 1.7, 1.7]];
const FIT = [
  [[-1.35, -1.3, .96, .36, .48, .48], [-2.62, .35, .24, .86, 1, 1], [-2.61, 1.9, .24, .58, .9, .9], [2.66, -1.5, .2, .74, .8, .8], [2.62, .3, .24, .86, 1, 1], [2.61, 1.85, .24, .58, .9, .9], [.95, .15, .4, .72, .66, .66], [-1.62, 2.42, .9, .24, .5, .5], [1.75, 2.45, .95, .22, .5, .5], [.9, -2.55, .58, .26, .84, .84], [2, -2.6, .66, .2, .35, .35]],
  [[-1.35, -1.3, 1.16, .34, .48, .48], [-2.61, .1, .24, .58, .9, .9], [-2.66, 1.7, .2, .74, .8, .8], [2.62, -1.5, .24, .86, 1, 1], [2.66, .3, .2, .74, .8, .8], [2.3, 1.75, .3, .62, .77, .77], [.95, .15, .4, .72, .66, .66], [-1.62, 2.45, .95, .22, .5, .5], [1.75, 2.42, .9, .24, .5, .5], [.9, -2.5, .56, .3, .45, .45], [2.45, -2.5, .28, .3, .5, .5]]];
export const rsolid = s => [...WALLS, ...FIT[s.fit]];

/* one shape of the packed models as geometry, shared by every shop */
const geos = new Map(), glow = { value: .2 }; let mat = null, pane = null;
const shape = (kit, k) => { let g = geos.get(k); if (!g) { const m = kit.get(k).full; g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.c, 3, true)); g.setIndex(new THREE.BufferAttribute(m.i, 1)); geos.set(k, g); } return g; };
/* the lights inside are on whenever the shop is there, and the sign over the door after dark */
function lit(base) {
  if (mat) return mat; mat = base.clone(); const was = base.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { was?.call(mat, sh, r); sh.uniforms.uGlow = glow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vShop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShop=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vShop;uniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat inShop=step(abs(vShop.x),2.905)*step(abs(vShop.z),2.92)*step(.015,vShop.y)*step(vShop.y,3.025),onSign=step(2.93,vShop.z)*step(2.42,vShop.y);totalEmissiveRadiance+=vColor.rgb*(inShop*(.13+.12*uGlow)+onSign*uGlow*.7);'); };
  mat.customProgramCacheKey = () => (base.customProgramCacheKey?.() || '') + '|resale'; return mat;
}
/* the building at once, its shelves when you are near enough to look in */
export function resaleMesh(s, base) { const g = new THREE.Group(); g.rotation.y = s.yaw; g.name = 'resale'; s.show = null; s.base = base; return g; }
export function dressShop(s, kit, d, day) {
  const g = s.mesh; if (!g || !kit?.ok) { kit?.load().catch(() => 0); return; } glow.value = 1 - day; const M = lit(s.base), put = (k, m, cast) => { const o = new THREE.Mesh(shape(kit, k), m); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  if (!g.children.length) { put('front~' + s.front, M, true); pane ||= new THREE.MeshStandardMaterial({ color: 0xb9d2d6, roughness: .06, metalness: .1, transparent: true, opacity: .2, depthWrite: false }); put('glass~' + s.front, pane, false); }
  if (d < 60 && !s.show) s.show = put('fit~' + s.fit, M, false); if (s.show) s.show.visible = d < 60;
}

export class Resale {
  constructor(life) { this.l = life; this.w = life.w; }
  /* what they give you: how the business with the guitar ended counts here */
  gives(i, s) { if (i.by === 'bought' && cashConfusersName(i.place) === cashConfusersName(s.name)) return offer(i, s.id, this.day);   /* their own shelf: what you did for the chain does not count, so it can never be sold back for more than it cost */ return Math.round(offer(i, s.id, this.day) * (this.l.cases?.perks.sell || 1) / 5) * 5; }
  get day() { return Math.floor(this.l.daily.goods.d.clock / 24); }
  log(s) { const all = this.l.data.me.resale ||= {}, L = all[s.id]; if (L?.day === this.day) return L; for (const k in all) if (all[k].day !== this.day) delete all[k]; return all[s.id] = { day: this.day, got: [] }; }
  /* what they would take: what you carry, and what is in the car when it stands outside. Never what you wear, never food */
  mine() { const g = this.l.daily.goods; return [...g.in('bag'), ...(this.l.haul.nearCar(30) ? g.in('car') : [])].filter(tradeableGood); }
  page(head, body, foot) { this.w.shell.open(`<header><b>${esc(this.s.name)}</b><span>${rand(this.l.daily.cash)}</span></header><p>${head}</p><div class="z-menu">${body}</div><footer style="margin-top:18px">${foot.map(([z, t]) => `<button class="z-btn" data-z="${z}">${t}</button>`).join('')}</footer>`, this.s.name); }
  open(s, said) {
    const name = cashConfusersName(s.name); if(name !== s.name) s = { ...s, name }; this.s = s; const l = this.mine().sort((a, b) => this.gives(b, s) - this.gives(a, s)), sum = l.reduce((a, i) => a + this.gives(i, s), 0), far = !this.l.haul.nearCar(30) && this.l.daily.goods.in('car').length;
    this.page((said ? esc(said) + '. ' : '') + `Today we pay more for ${wants(s.id, this.day).toLowerCase()}. ` + (l.length ? 'Cash now, or list it on Stoep Market and wait for more.' : 'Bring us what you no longer need.') + (far ? ' Park outside and we can look in the boot too.' : ''),
      l.map(i => `<button class="z-row" data-z="life:resale:sell:${i.id}"><span>${esc(title(i))}<small>${COND[i.cond]} · ${i.at === 'car' ? 'in the car' : 'in your bag'}${i.by === 'bought' && cashConfusersName(i.place) === cashConfusersName(s.name) ? ' · bought here' : ''}${GOODS[i.def][1] === wants(s.id, this.day) ? ' · wanted today' : ''}</small></span><span>${rand(this.gives(i, s))}</span></button>`).join('') || '<div class="z-row"><span>Nothing to sell<small>Your bag is empty, and so is the car</small></span></div>',
      [...(l.length > 1 ? [['life:resale:all', `Sell all ${l.length} · ${rand(sum)}`]] : []), ['life:resale:look', 'Look at the shelves'], ['close', 'Leave']]);
  }
  look(said) {
    const s = this.s, g = this.l.daily.goods, near = this.l.haul.nearCar(30), room = d => near && g.fits(d) || g.room > 0, cash = this.l.daily.cash;
    this.page((said ? esc(said) + '. ' : '') + 'Second thoughts, first-rate bargains. Other things tomorrow.', racks(s.id, this.day, this.log(s).got).map(o => `<button class="z-row" data-z="life:resale:buy:${o.i}"${o.gone || o.price > cash || !room(o.def) ? ' disabled' : ''}><span>${esc(GOODS[o.def][0])}<small>${o.gone ? 'You bought it' : o.price > cash ? 'Not enough money' : !room(o.def) ? 'No room for it' : COND[o.cond] + ' · ' + esc(GOODS[o.def][5])}</small></span><span>${rand(o.price)}</span></button>`).join(''), [['life:resale:counter', 'Sell something'], ['close', 'Leave']]);
  }
  act(a) {
    const [k, v] = a.split(':'), s = this.s, g = this.l.daily.goods, me = this.w.walker; if (!s || Math.hypot(s.x - me.x, s.z - me.z) > 9) return this.w.play.close(); if (k === 'look') return this.look(); if (k === 'counter') return this.open(s);
    if (k === 'sell' || k === 'all') { let sum = 0, n = 0, one = ''; for (const i of this.mine()) if (k === 'all' || i.id === +v) { const p = this.gives(i, s); if (g.use(i.id)) { sum += p; n++; one = title(i); } } if (n) { this.l.pay(sum); this.l.event = 'sold'; } this.l.save(); return this.open(s, n ? `${n > 1 ? n + ' things' : one} for ${rand(sum)}` : ''); }
    if (k === 'buy') { const L = this.log(s), o = racks(s.id, this.day, L.got)[+v]; if (!o || o.gone || this.l.daily.cash < o.price) return this.look(); const how = { by: 'bought', cond: o.cond, place: s.name }, big = bulk(o.def) > 1, car = this.l.haul.nearCar(30), it = big && car && g.add(o.def, { ...how, at: 'car' }) || g.add(o.def, how) || car && g.add(o.def, { ...how, at: 'car' }); if (!it) return this.look('There is no room for it'); this.l.daily.spend(o.price); L.got.push(o.i); this.l.event = 'buy'; this.l.save(); return this.look(`${title(it)} is in your ${it.at === 'car' ? 'car' : 'bag'}`); }
  }
  way() { const w = this.w, me = w.focus(), a = this.l.stalls.near(me.x, me.z, 4000, 'resale'), far = q => Math.hypot(q.x - me.x, q.z - me.z), b = (w.land?.on ? w.land.pois(me.x, me.z, 40000, p => chained(p.n)) : []).sort((p, q) => far(p) - far(q))[0], s = a && (!b || far(a) <= far(b)) ? a : b && { x: b.x, z: b.z, name: b.n, mapped: true }; w.play.close(); if (!s) return w.say(`No ${RESALE} in the streets around you`, 3000); const p = s.mapped ? s : this.l.stalls.front(s), l = w.frame.toLatLon(p.x, p.z); this.l.setNav({ lat: l.lat, lon: l.lon, n: cashConfusersName(s.name) }); }
}
