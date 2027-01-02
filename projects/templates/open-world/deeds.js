// Buy the house you are standing in front of. Any house you could break into you can also make an offer on: pay once and its front door, bed, fridge and wardrobe are yours, in every city and out in the country, and it shows on the map.
// Nothing here is real: the price is worked out from the outline and nobody's real house is for sale. price(), told() are pure (tools/deeds-test.mjs).
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { Arrange } from './arrange.js';

export const MOST = 12;
/* w, d in metres. The same house costs the same tomorrow */
export const price = (w, d, floors, seed) => Math.round((9000 + w * d * floors * 145) * (.85 + h1(seed, 41, 851) * .4) / 500) * 500;
export const back = p => Math.round(p * .85 / 500) * 500;
const TALK = ['The owner is moving to be nearer the grandchildren. The curtains stay.', 'Solid house. The tap in the kitchen has opinions.', 'Good neighbours. One of them has a drum kit, but good neighbours.', 'It has been on the market since winter. Nobody will say why. It is the carpet.'];
/* which of these houses have a board outside: at most n, the cheapest one always among them. list: [{ id, cost }] */
export function board(list, seed, n = 5) { const l = [...list].sort((a, b) => a.cost - b.cost || a.id - b.id); if (l.length <= n) return l; const out = [l.shift()]; while (out.length < n) out.push(l.splice(Math.floor(h1(seed, out.length, 857) * l.length), 1)[0]); return out; }
export const told = seed => TALK[Math.floor(h1(seed, 43, 853) * TALK.length)];

export class Deeds {
  constructor(indoors) { this.i = indoors; this.w = indoors.w; this.sale = new Map(); this.boards = new Map(); this.arrange = new Arrange(this); }
  get list() { const m = this.w.life.data.me; if (!Array.isArray(m.deeds)) m.deeds = []; return m.deeds; }
  key(I) { return (this.w.regionKey || 'za') + ':' + I.id; }
  saved(I) { const k = this.key(I); return this.list.find(d => d.k === k); }
  owns(I) { if (!I || I.kind !== 'house' || I.room) return false; const k = this.key(I); return this.list.some(d => d.k === k); }
  cost(I) { return price(I.F.w, I.F.d, I.floors, I.seed); }
  /* a house, not a room or a flat or a shop, not yours yet, and you have room for one more */
  can(I) { return !!I && I.kind === 'house' && !I.room && !this.owns(I) && this.list.length < MOST; }
  /* for the front door */
  offer(I) { return this.can(I) ? [['life:in:offer', 'Make an offer', 'R ' + this.cost(I).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ')]] : []; }
  ask(I) { const n = this.cost(I).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' '); this.w.shell.talk('Number ' + I.number, 'For the right price', told(I.seed) + ' One payment, and the key is yours for good.', [['life:in:buy', 'Buy it', 'R ' + n], ['close', 'Think about it']], 'The agent, on the phone'); }
  buy(I) {
    const w = this.w; if (!this.can(I) || !w.life.daily.spend(this.cost(I))) return false; const L = this.i.log(I.id); L.took = {}; L.open = 0; this.list.push({ k: this.key(I), n: 'Number ' + I.number, x: Math.round(I.f.x * 10) / 10, z: Math.round(I.f.z * 10) / 10, p: this.cost(I) });
    w.life.event = 'deed'; w.life.save(); w.a.fx?.play?.('pickup', 1); w.shell.card('Number ' + I.number, 'It is yours. Sleep here, eat here, keep your clothes here', true); return true;
  }
  sell(I) { const k = this.key(I); if(this.w.life.business?.uses(k)){this.w.say('Finish or return the active consignment before selling this depot.',3500);return;} const l = this.list, j = l.findIndex(d => d.k === k); if (j < 0) return; const n = back(l[j].p); l.splice(j, 1); this.w.life.pay(n); this.w.life.save(); this.w.home && this.i.leave(); this.w.say('Sold for R ' + n.toLocaleString('en-ZA').replace(/\u00a0|,/g, ' '), 3400); }
  /* your own things in your own house, in place of things to take. P: a floor plan */
  spots(P, I) {
    const out = []; if (this.arrange.on) return out; for (const T of P.things) { if (T.gone) continue; const d = (T.d || .6) / 2 + .35, at = [T.x + Math.sin(T.yaw) * d, T.z + Math.cos(T.yaw) * d]; if (/^(bed|single)$/.test(T.k)) out.push([...at, 1.2, 'Go to bed', 'own:bed']); else if (T.k === 'fridge') out.push([...at, .9, 'Open the fridge', 'own:fridge']); else if (T.k === 'wardrobe') out.push([...at, .95, 'Change clothes', 'own:wardrobe']); else if (T.k === 'basin' || T.k === 'shower') out.push([...at, .8, T.k === 'basin' ? 'Wash your face' : 'Take a shower', 'own:' + T.k]); }
    if (P.level === 0 || !P.level) out.push([I.F.door + (I.F.door > 0 ? -.9 : .9), I.F.d / 2 - .5, .7, 'Sell the house', 'own:sell'], [I.F.door, I.F.d / 2 - 1.9, .75, 'Move furniture', 'own:arrange']); return out;
  }
  use(id, I) { const w = this.w, k = id.slice(4); if (this.arrange.use(k)) return; if (k === 'buy') return this.ask(I); if (k === 'sell') { const d = this.list.find(q => q.k === this.key(I)); return d && w.shell.talk('Number ' + I.number, 'Sell it?', 'The agent can have a buyer here in a minute. They always say that, and today it is true.', [['life:in:sell', 'Sell it', 'R ' + back(d.p).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ')], ['close', 'Keep it']], 'Your house'); } return w.life.daily.homeUse(k, true); }
  /* ---- for sale: a few houses in every square, always the same ones. The people have moved out, so you may look inside. ---- */
  selling(I) { return !!I && !I.room && this.sale.has(I.id) && !this.owns(I); }
  plan() {
    const w = this.w; if (!w.regionKey) { this.sale.clear(); return this.signs(); } let fresh = false;
    for (const t of w.tiles.values()) { if (fresh || t.sale || t.state !== 'ready' || !t.data || !t.dens) continue; fresh = true; const l = [], K = r => h1(Math.abs(r.b.id) % 1000003, t.tx * 5 + t.tz, 859); for (const rec of w.bi.byTile.get(t.key) || []) if (!rec.b.n && !rec.b.deck && this.i.kind(rec) === 'house' && !t.dens.some(D => D.id === rec.b.id)) l.push(rec);
      l.sort((a, b) => K(a) - K(b)); const good = []; for (const rec of l.slice(0, 40)) { if (good.length > 8) break; const I = this.i.info(rec); if (I && I.kind === 'house' && !I.room && !I.den && I.F.w * I.F.d > 24 && faces(w, I.f)) good.push({ id: I.id, I, cost: this.cost(I), x: I.f.x + I.f.nx * 1.1, z: I.f.z + I.f.nz * 1.1 }); } t.sale = board(good, t.tx * 31 + t.tz); }
    this.sale.clear(); for (const t of w.tiles.values()) for (const s of t.sale || []) this.sale.set(s.id, s); this.signs(); this.tell();
  }
  *listed() { for (const s of this.sale.values()) if (!this.owns(s.I)) yield s; }
  /* said once, the first time you could pay for one */
  tell() {
    const w = this.w, m = w.life.data.me, cash = w.play.record.credits; if (m.homeTold || this.list.length || w.home || w.driving || w.police?.stars || w.life.quest || w.play.panel) return; const f = w.focus(); let b = null, bd = 1800; for (const s of this.listed()) { const d = Math.hypot(s.x - f.x, s.z - f.z); if (s.cost <= cash && d < bd) { bd = d; b = s; } }
    if (!b) return; m.homeTold = 1; w.life.save(); w.shell.card('You can buy a house', (bd < 30 ? 'This one is for sale' : 'One is for sale ' + Math.round(bd / 10) * 10 + ' m from here') + ' · phone, Nearby, Homes', true);
  }
  /* the board on a post beside the front door */
  signs() {
    const w = this.w, f = w.focus(), o = w.origin; for (const [id, g] of this.boards) { const s = this.sale.get(id); if (!s || this.owns(s.I) || Math.hypot(s.x - f.x, s.z - f.z) > 130) { g.removeFromParent(); this.boards.delete(id); } }
    for (const s of this.listed()) { if (this.boards.has(s.id) || Math.hypot(s.x - f.x, s.z - f.z) > 110) continue; const n = s.I.f, c = n.nz, k = -n.nx, x = n.x + n.nx * .55 + c * 1.35, z = n.z + n.nz * .55 + k * 1.35, g = sign(); g.userData.at = [x, w.groundAt(x, z), z]; g.rotation.y = (n.yaw ?? Math.atan2(n.nx, n.nz)) + .7; w.group.add(g); this.boards.set(s.id, g); }
    for (const g of this.boards.values()) { const [x, y, z] = g.userData.at; g.position.set(x - o.x, y, z - o.z); }
  }
  view(I) { this.w.shell.talk('Number ' + I.number, 'For sale', told(I.seed) + ' It is empty, so go in and look. Nobody will mind.', [['life:in:look', 'Look inside'], ['life:in:offer', 'Make an offer', 'R ' + this.cost(I).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ')], ['close', 'Walk on']], 'The agent, on the phone'); }
  /* the ones in the streets around you, for the small map */
  *here() { const r = (this.w.regionKey || '') + ':'; if (this.w.regionKey) for (const d of this.list) if (d.k.startsWith(r)) yield d; }
}

/* a street within a few steps of the front door, and in front of it */
const faces = (w, f) => { const n = w.graph.nearest(f.x + f.nx * 4, f.z + f.nz * 4, 16, true); return !!n && n.edge.cls?.car && (n.x - f.x) * f.nx + (n.z - f.z) * f.nz > 2; };
let SIGN = null;
function sign() {
  if (!SIGN) { const c = document.createElement('canvas'); c.width = 256; c.height = 176; const x = c.getContext('2d'); x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 256, 176); x.fillStyle = '#1d3a34'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#f4f1ea'; x.textAlign = 'center'; x.font = '800 58px system-ui'; x.fillText('For sale', 128, 76); x.fillStyle = '#1d3a34'; x.font = '600 30px system-ui'; x.fillText('Come and look', 128, 154); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    SIGN = [new THREE.BoxGeometry(.07, 1.75, .07).translate(0, .875, 0), new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: .8 }), new THREE.BoxGeometry(.86, .59, .03).translate(0, 1.4, .05), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })]; }
  const g = new THREE.Group(); g.name = 'for sale'; for (const i of [0, 2]) { const m = new THREE.Mesh(SIGN[i], SIGN[i + 1]); m.castShadow = true; m.userData.shared = true; g.add(m); } return g;
}
