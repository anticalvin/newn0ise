// Buy the house you are standing in front of. Any house you could break into you can also make an offer on: pay once and its front door, bed, fridge and wardrobe are yours, in every city and out in the country, and it shows on the map.
// Nothing here is real: the price is worked out from the outline and nobody's real house is for sale. price(), told() are pure (tools/deeds-test.mjs).
import { h1 } from './stalls.js';

export const MOST = 12;
/* w, d in metres. The same house costs the same tomorrow */
export const price = (w, d, floors, seed) => Math.round((9000 + w * d * floors * 145) * (.85 + h1(seed, 41, 851) * .4) / 500) * 500;
export const back = p => Math.round(p * .85 / 500) * 500;
const TALK = ['The owner is moving to be nearer the grandchildren. The curtains stay.', 'Solid house. The tap in the kitchen has opinions.', 'Good neighbours. One of them has a drum kit, but good neighbours.', 'It has been on the market since winter. Nobody will say why. It is the carpet.'];
export const told = seed => TALK[Math.floor(h1(seed, 43, 853) * TALK.length)];

export class Deeds {
  constructor(indoors) { this.i = indoors; this.w = indoors.w; }
  get list() { const m = this.w.life.data.me; if (!Array.isArray(m.deeds)) m.deeds = []; return m.deeds; }
  key(I) { return (this.w.regionKey || 'za') + ':' + I.id; }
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
  sell(I) { const k = this.key(I), l = this.list, j = l.findIndex(d => d.k === k); if (j < 0) return; const n = back(l[j].p); l.splice(j, 1); this.w.life.pay(n); this.w.life.save(); this.w.home && this.i.leave(); this.w.say('Sold for R ' + n.toLocaleString('en-ZA').replace(/\u00a0|,/g, ' '), 3400); }
  /* your own things in your own house, in place of things to take. P: a floor plan */
  spots(P, I) {
    const out = []; for (const T of P.things) { const d = (T.d || .6) / 2 + .35, at = [T.x + Math.sin(T.yaw) * d, T.z + Math.cos(T.yaw) * d]; if (/^(bed|single)$/.test(T.k)) out.push([...at, 1.2, 'Go to bed', 'own:bed']); else if (T.k === 'fridge') out.push([...at, .9, 'Open the fridge', 'own:fridge']); else if (T.k === 'wardrobe') out.push([...at, .95, 'Change clothes', 'own:wardrobe']); else if (T.k === 'basin' || T.k === 'shower') out.push([...at, .8, T.k === 'basin' ? 'Wash your face' : 'Take a shower', 'own:' + T.k]); }
    if (P.level === 0 || !P.level) out.push([I.F.door + (I.F.door > 0 ? -.9 : .9), I.F.d / 2 - .5, .7, 'Sell the house', 'own:sell']); return out;
  }
  use(id, I) { const w = this.w, k = id.slice(4); if (k === 'sell') { const d = this.list.find(q => q.k === this.key(I)); return d && w.shell.talk('Number ' + I.number, 'Sell it?', 'The agent can have a buyer here in a minute. They always say that, and today it is true.', [['life:in:sell', 'Sell it', 'R ' + back(d.p).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' ')], ['close', 'Keep it']], 'Your house'); } return w.life.daily.homeUse(k, true); }
  /* the ones in the streets around you, for the small map */
  *here() { const r = (this.w.regionKey || '') + ':'; if (this.w.regionKey) for (const d of this.list) if (d.k.startsWith(r)) yield d; }
}
