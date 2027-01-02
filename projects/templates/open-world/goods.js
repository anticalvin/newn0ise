// Things you own. Every thing is one record with one `at`, so it can never be in two places: bag, hand, home, worn, shelf:N, market. Food stacks; everything else is a single thing with
// its own condition and history. Stoep Market sells what you list after some game hours, pays once, and hands the same thing back if you change your mind.
// Pure: node tests it. belongings.js puts it in the world and life.js keeps the save. The market is fiction inside the game: no network, no real money.
import { h1 } from './stalls.js';
import { FOOD } from './daily-rules.js';
import {isCargoAt} from './cargo-key.js';

/* id: [name, kind, value in rand, shape, colour, what it is, clothing style] */
export const GOODS = {
  samplevoucher:['Practice voucher bundle','Dispatch samples',0,'samplevoucher',0x4c9b92,'Fictional training token; return this numbered sample to its assigned depot.'], samplegem:['Practice glass gem','Dispatch samples',0,'samplegem',0x3abdd6,'Coloured practice glass, not a real jewel; return to the assigned depot.'], sampleparcel:['Sealed sample parcel','Dispatch samples',0,'sampleparcel',0xc18f50,'Numbered training parcel; return intact to its assigned depot.'],
  businessparcel: ['Sealed trade parcel', 'Contract', 0, 'sampleparcel', 0x9a754f, 'An ordinary sealed delivery for a local shop. It belongs to the active consignment.'],
  seaglass: ['Sea glass', 'Found', 25, 'pebble', 0x7fb8a4, 'A bottle, once. The Atlantic did the rest.'], driftwood: ['Driftwood', 'Found', 40, 'stick', 0xa08a6c, 'Smooth as a banister.'], shell: ['Perlemoen shell', 'Found', 60, 'shell', 0x8fa7b5, 'Empty, washed up, and all the colours of petrol.'], coin: ['Old half-cent', 'Found', 90, 'coin', 0x8a5a32, 'Two sparrows on the back.'],
  marble: ['Glass ghoen', 'Found', 20, 'pebble', 0x3f6fb0, 'The big marble. Somebody lost this and cried.'], bottle: ['Stone ginger beer bottle', 'Found', 160, 'bottle', 0xb08d5c, 'Dug out of a verge. Not a chip on it.'], plate: ['Enamel plate', 'Found', 45, 'disc', 0xe9ecee, 'Blue rim. Every ouma had six.'], key: ['Brass key', 'Found', 35, 'stick', 0xb8923e, 'It opens something. Not here.'],
  proteas: ['Bunch of proteas', 'Home', 85, 'pot', 0xc9738a, 'They will outlive the vase.'], fynbos: ['Fynbos posy', 'Home', 60, 'pot', 0x8a9a5c, 'Smells like the mountain after rain.'],
  wirecar: ['Wire car', 'Craft', 180, 'car', 0x9aa2a8, 'Steers from the top, with a long handle.'], beads: ['Beaded guinea fowl', 'Craft', 240, 'bird', 0x25282c, 'Wire and glass beads. Judging you.'], basket: ['Woven basket', 'Craft', 420, 'pot', 0xb98a4a, 'Tight enough to hold water.'], mask: ['Carved bowl', 'Craft', 350, 'pot', 0x5b3821, 'One piece of wood, two days.'], pot: ['Clay pot', 'Craft', 300, 'pot', 0x8d4a2c, 'Fired in the ground.'],
  vuvuzela: ['Vuvuzela', 'Sport', 60, 'horn', 0xd4a21f, 'A musical instrument, legally speaking.'], ball: ['Match ball', 'Sport', 320, 'ball', 0xf0f0ee, 'Scuffed on tar, still round.'], bat: ['Cricket bat', 'Sport', 650, 'bat', 0xd9bd8a, 'Oiled and knocked in.'], board: ['Skate deck', 'Sport', 700, 'plank', 0x2f3b45, 'Seven plies, one crack.'],
  kwaito: ['Kwaito LP', 'Music', 220, 'disc', 0x17181a, 'Pressed in 1997 and played every weekend since.'], jazz: ['Cape jazz LP', 'Music', 380, 'disc', 0x1d2230, 'Side B is the good one.'], radio: ['Transistor radio', 'Music', 260, 'box', 0xa63a2c, 'One station and a lot of opinion.'], guitar: ['Oil-can guitar', 'Music', 900, 'guitar', 0xc69a2f, 'Five litres of engine oil, six strings.'],
  novel: ['Second-hand novel', 'Books', 50, 'book', 0x5f7d6e, 'Somebody underlined the sad parts.'], atlas: ['Road atlas', 'Books', 95, 'book', 0xb5442f, 'The N1 has worn through the page.'], photo: ['Framed street photo', 'Books', 480, 'frame', 0x222325, 'Hanover Street, before.'],
  lamp: ['Desk lamp', 'Home', 340, 'lamp', 0x2f3b45, 'Leans like it is listening.'], cat: ['Ceramic dog', 'Home', 150, 'bird', 0xf0ede6, 'Guards the television.'], kettle: ['Enamel kettle', 'Home', 210, 'pot', 0xb23a30, 'Whistles flat.'], clock: ['Wall clock', 'Home', 280, 'disc', 0xf2efe6, 'Seven minutes fast, on purpose.'], windpump: ['Tin windpump', 'Home', 390, 'pump', 0xb7bcc0, 'Turns if you blow on it.'],
  phone: ['Old brick phone', 'Tech', 130, 'box', 0x2c3440, 'Battery at 94 percent. Always.'], camera: ['Film camera', 'Tech', 1200, 'camera', 0x1c1d1f, 'Three frames left on the roll.'], speaker: ['Bluetooth speaker', 'Tech', 650, 'box', 0x24272b, 'Loud, mostly.'], torch: ['Load-shedding torch', 'Tech', 120, 'stick', 0xe0a020, 'Stage six certified.'],
  jacketblue: ['Blue work overalls', 'Clothes', 380, 'cloth', 0x2b4f7a, 'Worn by everyone who has ever fixed anything.', ['male_worksuit01', 'female_casualsuit01']], linen: ['Sand linen set', 'Clothes', 720, 'cloth', 0xcdbb95, 'Creases before you leave the shop.', ['male_elegantsuit01', 'female_elegantsuit01']], greentrack: ['Bottle-green tracksuit', 'Clothes', 540, 'cloth', 0x1f4d3a, 'Two stripes. Not three.', ['male_casualsuit04', 'female_casualsuit02']], ochre: ['Ochre street set', 'Clothes', 610, 'cloth', 0xb5742a, 'Louder than the taxi.', ['male_casualsuit02', 'female_casualsuit02']], charcoal: ['Charcoal suit', 'Clothes', 1450, 'cloth', 0x2a2c30, 'Weddings, funerals, court.', ['male_elegantsuit01', 'female_elegantsuit01']],
  denim: ['Washed denim set', 'Clothes', 460, 'cloth', 0x5f7f9f, 'Shrunk to fit, by accident.', ['male_casualsuit01', 'female_casualsuit01']], mustard: ['Mustard overshirt', 'Clothes', 580, 'cloth', 0xc9962c, 'You can be seen from the N2.', ['male_casualsuit02', 'female_casualsuit02']], oxblood: ['Oxblood jacket', 'Clothes', 890, 'cloth', 0x6b2226, 'Somebody’s uncle wore it better.', ['male_casualsuit05', 'female_casualsuit01']], forest: ['Forest work set', 'Clothes', 430, 'cloth', 0x3b4f35, 'Pockets where you need them.', ['male_worksuit01', 'female_casualsuit01']], chalk: ['Chalk linen suit', 'Clothes', 1650, 'cloth', 0xe4ded0, 'Do not sit on the kerb.', ['male_elegantsuit01', 'female_elegantsuit01']], plum: ['Plum evening suit', 'Clothes', 1720, 'cloth', 0x4a2a44, 'For the wedding you were not invited to.', ['male_elegantsuit01', 'female_elegantsuit01']], skyset: ['Sky blue street set', 'Clothes', 560, 'cloth', 0x7fa9c4, 'Clean for about an hour.', ['male_casualsuit06', 'female_casualsuit02']], blackout: ['All black', 'Clothes', 640, 'cloth', 0x17181a, 'Goes with everything, mostly the night.', ['male_casualsuit04', 'female_casualsuit02']], rust: ['Rust corduroy', 'Clothes', 740, 'cloth', 0x99512e, 'You can hear it coming.', ['male_casualsuit03', 'female_casualsuit01']],
  watch: ['Wind-up watch', 'Jewellery', 1600, 'coin', 0xc7c9cc, 'Loses a minute a day. So do you.'], ring: ['Silver ring', 'Jewellery', 850, 'coin', 0xd5d8da, 'Fits nobody you know.'], chain: ['Gold chain', 'Jewellery', 2400, 'coin', 0xcfa03a, 'Heavier than it looks.'], rough: ['Rough diamond', 'Jewellery', 18500, 'pebble', 0xdfe8ea, 'Looks like a bit of broken bottle. It is not.'], goldcoin: ['Gold coin', 'Jewellery', 5200, 'coin', 0xd9a92e, 'A springbok on one side and a very good reason to lock the door on the other.'], earrings: ['Pearl earrings', 'Jewellery', 1100, 'pebble', 0xf0ece2, 'Worn twice. Both times at weddings.'], brooch: ['Protea brooch', 'Jewellery', 740, 'coin', 0xc98a93, 'Somebody pinned this on a church coat for forty years.'], cufflinks: ['Cufflinks', 'Jewellery', 420, 'coin', 0xaab0b5, 'One pair, two initials, neither of them yours.'],
  computer: ['Office computer', 'Tech', 1450, 'box', 0x24272b, 'A sticky note says do not switch off.'],
  tvset: ['Television', 'Tech', 2900, 'tv', 0x15171a, 'It remembers every match they ever watched.'], turntable: ['Turntable', 'Music', 2100, 'deck', 0x5b3f2b, 'The needle is worth more than the wood.'], bicycle: ['Bicycle', 'Sport', 2400, 'cycle', 0xa8322b, 'Ticks when you push it.'], sewing: ['Sewing machine', 'Home', 1900, 'sewer', 0x1c1d1f, 'Every school uniform on the street went through it.'], drum: ['Drum', 'Music', 1300, 'tom', 0x8a2f2a, 'The neighbours will not report this one.'],
  laptop: ['Laptop', 'Tech', 3400, 'book', 0x9aa0a6, 'Forty-one tabs open.'], tablet: ['Tablet', 'Tech', 1900, 'book', 0x24272b, 'The screen has one crack and a cartoon on it.'], console: ['Games console', 'Tech', 2600, 'box', 0x17181a, 'Still logged in. Terrible username.'], headphones: ['Headphones', 'Tech', 780, 'disc', 0x2a2d31, 'The world goes quiet. Useful, now and then.'],
  painting: ['Small oil painting', 'Home', 3900, 'frame', 0x6d5a3a, 'The Karoo at five in the afternoon. The good painter.'], silver: ['Box of silver spoons', 'Home', 1350, 'box', 0xb9bec2, 'For visitors. There were never any visitors.'], mixer: ['Stand mixer', 'Home', 1700, 'pot', 0xa8322b, 'Weighs as much as the cake.'], stamps: ['Stamp album', 'Books', 960, 'book', 0x5b3a4a, 'Page nine is worth more than the rest of the house.'], pen: ['Fountain pen', 'Books', 560, 'stick', 0x1d2230, 'Signs things properly.'],
  greens: ['Jar of home-grown', 'Found', 460, 'bottle', 0x4f7a3c, 'The shop out front has not sold a tin of beans since March.'], glasses: ['Good sunglasses', 'Clothes', 690, 'stick', 0x2b2420, 'Everything looks like February.'], handbag: ['Leather handbag', 'Clothes', 1250, 'pot', 0x6b3a2a, 'Three lipsticks and a parking ticket.'], perfume: ['Perfume', 'Home', 640, 'bottle', 0xc9a6b0, 'Smells like somebody else’s evening.']
};
/* which mapped shops carry them */
const SHELF = [[/clothes|boutique|fashion|shoes|tailor/, ['jacketblue', 'linen', 'greentrack', 'ochre', 'charcoal', 'denim', 'mustard', 'oxblood', 'forest', 'chalk', 'plum', 'skyset', 'blackout', 'rust']], [/books|stationery|newsagent/, ['novel', 'atlas', 'photo']], [/music|video/, ['kwaito', 'jazz', 'radio', 'guitar']], [/florist|garden_centre/, ['proteas', 'fynbos', 'basket']], [/second_hand|charity|antiques|pawn|variety/, ['glasses', 'radio', 'clock', 'kettle', 'plate', 'phone', 'camera', 'novel']], [/gift|art|craft|souvenir|marketplace/, ['wirecar', 'beads', 'basket', 'mask', 'pot', 'windpump']], [/sports|outdoor|bicycle/, ['ball', 'bat', 'board', 'vuvuzela']], [/furniture|interior|houseware|hardware|doityourself|electrical|department/, ['lamp', 'clock', 'kettle', 'cat', 'torch']], [/electronics|mobile_phone|computer|hifi/, ['speaker', 'phone', 'camera', 'torch']], [/jewelry|watches/, ['watch', 'ring', 'chain']]];
export const stock = kind => { const s = /^(shop|amenity):/.test(kind) && SHELF.find(([r]) => r.test(kind)); return s ? s[1] : null; };
export const COND = ['Worn', 'Fair', 'Good', 'Mint'], WORTH = [.55, .8, 1, 1.25];
/* more bags: each one you carry holds 16 more. What the next costs, in the order you buy them */
export const MORE = 16, BAGS = [['Gym bag', 900], ['Hiking pack', 2200], ['Travel duffel', 4500]];
export const BAG = 36, SHELVES = 8, LISTINGS = 8;
/* the boot of the car you drive: how much goes in it, and what takes more room than a shoebox */
export const BULK = { tvset: 4, bicycle: 5, drum: 4, sewing: 2, guitar: 2, turntable: 2, painting: 2 }, bulk = def => BULK[def] || 1;
const BOOT = { sports: 5, karoogt: 5, kewer: 5, metro: 6, citi: 6, hatch: 7, sedan: 9, exec: 9, police: 7, ouma: 8, suv: 13, cross: 11, estate: 14, mpv: 14, dcab: 16, bakkie: 20, taxi: 16, policevan: 16, courier: 26, van: 28, cashvan: 20, truck: 40 };
export const bootOf = cls => BOOT[cls] || 8;
const CONTRACT_DEFS = new Set(['samplevoucher','samplegem','sampleparcel','businessparcel']);
export const isContractDef = def => CONTRACT_DEFS.has(def);
export const tradeableGood = it => !!GOODS[it?.def] && !it.contract && !isContractDef(it.def);
export const worth = it => Math.round(GOODS[it.def][2] * WORTH[it.cond ?? 2]);
export const title = it => (GOODS[it.def] || [it.def])[0];
const BUYERS = ['thabo_on_the_stoep', 'ouma.collects', 'JoziJunk', 'kaapse_kris', 'durbs4life', 'vintage_vusi', 'padstal_pete', 'lerato.finds', 'boksburg_barry', 'naledi_n', 'uncle_salie', 'karoo.koos'];
/* hours until a listing sells: a fair price goes in an afternoon, a cheeky one takes days, and every one sells */
export const wait = (it, price) => { const r = Math.max(.2, price / Math.max(1, worth(it))); return Math.min(96, (1.5 + 5 * r ** 2.4) * (.75 + .5 * h1(it.id, Math.round(price), 5))); };
export const limits = it => [1, Math.max(5, worth(it) * 3)];

export class Goods {
  /* data is a plain object inside the save; anything unreadable in it is dropped, never guessed at */
  constructor(data = {}) { this.d = data; data.n ??= 1; data.clock ??= 0; data.items = (Array.isArray(data.items) ? data.items : []).filter(i => i && (GOODS[i.def] || FOOD[i.def]) && typeof i.at === 'string' && i.id); data.list = (Array.isArray(data.list) ? data.list : []).filter(l => l && l.id); data.took ||= {}; for (const it of data.items) if (it.at === 'hand' || it.at === 'market' && !data.list.some(l => l.item === it.id && l.state === 'active')) it.at = 'bag'; for (const l of data.list) if (l.state === 'active' && !this.get(l.item)) l.state = 'cancelled'; const top = Math.max(0, ...data.items.map(i => i.id), ...data.list.map(l => l.id)); if (data.n <= top) data.n = top + 1; }
  get items() { return this.d.items; }
  get(id) { return this.d.items.find(i => i.id === +id) || null; }
  in(at) { if(at==='car'&&this.carKey)at=this.carKey();return at?this.d.items.filter(i => i.at === at):[]; }
  get carAt(){return this.carKey?this.carKey():'car';}
  cargoReach(it){return !isCargoAt(it?.at)||(!this.carKey||(it.at===this.carAt&&!!this.carAccess?.()));}
  get bags() { return Math.max(0, Math.min(BAGS.length, Math.floor(this.d.bags) || 0)); }
  get size() { return BAG + MORE * this.bags; }
  get room() { return this.size - this.in('bag').length; }
  /* Legacy callers without a binding still use car; live MZANZI scopes it to an explicit vehicle id. Overflow is preserved, never truncated. */
  get load() { return this.in('car').reduce((n, i) => n + bulk(i.def), 0); }
  fits(def) { return !!this.carAt && this.load + bulk(def) <= this.boot; }
  /* the boot of the car you have right now, not of the one you last stood next to */
  get boot() { return this.car?.() ?? this.cap ?? bootOf(); }
  /* a new thing. Food joins its stack. Null when the bag is full, and then nothing has changed. */
  add(def, o = {}) { return isContractDef(def) ? null : this.#add(def,o); }
  #add(def, o = {}) {
    const food = !!FOOD[def], want=o.at||'bag', at=want==='car'?this.carAt:want; if (!at||!food && !GOODS[def]||this.carKey&&isCargoAt(at)&&(at!==this.carAt||!this.carAccess?.())) return null; const have = food && this.d.items.find(i => i.def === def && i.at === at); if (have) { have.q += o.q || 1; return have; } if (at === 'bag' && this.room < 1 && !(food && o.keep) || isCargoAt(at) && !this.fits(def)) return null;
    const it = { id: this.d.n++, def, at, q: food ? o.q || 1 : 1, by: o.by || 'found', t: +this.d.clock.toFixed(2) }; if (!food) { it.cond = o.cond ?? 2; if (o.place) it.place = o.place; } this.d.items.push(it); return it;
  }
  // Local custody only. The caller owns the authorised source/destination
  // checks and atomically saves the mission state with this same ledger.
  claimContract(def,key,{at='bag',by='dispatch',place}={}) {
    if(!GOODS[def]||!isContractDef(def)||typeof key!=='string'||!/^[-A-Za-z0-9:_.]{1,200}$/.test(key)||!(at==='bag'||/^contract-storage:[-A-Za-z0-9:_.]{1,200}$/.test(at)))return null;
    const old=this.items.find(i=>i.contract===key);if(old)return old.def===def&&old.at===at?old:null;
    const it=this.#add(def,{at,by,place});if(it)it.contract=key;return it;
  }
  transferContract(id,key,to){
    const it=this.get(id),valid=at=>at==='bag'||typeof at==='string'&&/^contract-storage:[-A-Za-z0-9:_.]{1,200}$/.test(at);if(!it||it.contract!==key||!valid(it.at)||!valid(to))return false;
    if(it.at===to)return true;if(to==='bag'&&this.room<1)return false;it.at=to;return true;
  }
  releaseContract(id,key){const it=this.get(id);if(!it||it.contract!==key)return false;this.items.splice(this.items.indexOf(it),1);return true;}
  /* one of a stack, or the thing itself, is used up */
  use(id) { const it = this.get(id); if (!it || it.contract || isContractDef(it.def) || it.at === 'market'||this.carKey&&isCargoAt(it.at)) return false; if (--it.q <= 0) this.d.items.splice(this.d.items.indexOf(it), 1); return true; }
  food(at = 'bag') { return this.d.items.filter(i => FOOD[i.def] && i.at === at); }
  /* why it cannot be done, in words, or '' when it can */
  why(it, what, v) {
    if (!it) return 'You no longer have it'; if(it.contract||isContractDef(it.def))return 'Assigned dispatch item — use its collection or return point'; if(!this.cargoReach(it))return it.at==='car'?'Unassigned old boot cargo — open your current boot to recover it':'Open the boot of that vehicle first'; const food = !!FOOD[it.def]; if(this.carKey&&isCargoAt(it.at)&&what!=='bag'&&what!=='car')return 'Take it out of the boot first'; if (it.at === 'market') return what === 'unlist' ? '' : 'It is listed on Stoep Market'; if (what === 'unlist') return 'It is not listed';
    if (what === 'sell') return food ? 'Stoep Market does not take food' : it.at === 'worn' ? 'You are wearing it' : this.active().length >= LISTINGS ? `${LISTINGS} things are listed already` : ''; if (what === 'show') return food ? 'Food goes in the fridge' : it.at === 'worn' ? 'You are wearing it' : this.freeShelf() < 0 ? 'The shelf is full' : '';
    if (what === 'wear') return GOODS[it.def]?.[6] ? '' : 'It is not clothing'; if (what === 'bag') return it.at === 'bag' ? 'It is in your bag' : this.room < 1 ? 'Your bag is full' : ''; if (what === 'car') return this.carKey&&!this.carAccess?.()?'Open this vehicle’s boot first':!this.carKey&&food ? 'Food stays with you' : it.at === this.carAt ? 'It is in the car' : it.at === 'worn' ? 'You are wearing it' : !this.fits(it.def) ? 'It does not fit in the car' : ''; if (what === 'home') return it.at === 'home' ? 'It is at home' : it.at === 'worn' ? 'You are wearing it' : ''; if (what === 'drop') return it.at === 'worn' ? 'You are wearing it' : ''; return '';
  }
  freeShelf() { for (let i = 0; i < SHELVES; i++) if (!this.in('shelf:' + i).length) return i; return -1; }
  move(id, to) { const it = this.get(id); if (!it) return false; if (to === 'shelf') { if (this.why(it, 'show')) return false; it.at = 'shelf:' + this.freeShelf(); return true; } if (to === 'worn') { if (this.why(it, 'wear')) return false; const on = this.in('worn')[0]; if (on === it) return true; if (on) on.at = it.at === 'bag' ? 'bag' : 'home'; it.at = 'worn'; return true; } if (this.why(it, to)) return false; if(to==='car'){if(!this.carAt)return false;it.at=this.carAt;}else{if(this.carKey&&isCargoAt(to))return false;it.at=to;}return true; }
  takeOff() { const on = this.in('worn')[0]; if (on) on.at = this.room > 0 ? 'bag' : 'home'; return on || null; }
  drop(id) { const it = this.get(id); if (!it || this.why(it, 'drop')) return false; this.d.items.splice(this.d.items.indexOf(it), 1); return true; }

  // ---------- Stoep Market ----------
  active() { return this.d.list.filter(l => l.state === 'active'); }
  list(id, price) {
    const it = this.get(id); if (!it || this.why(it, 'sell')) return null; const [lo, hi] = limits(it), p = Math.round(Math.max(lo, Math.min(hi, +price || worth(it)))), l = { id: this.d.n++, item: it.id, def: it.def, cond: it.cond, price: p, from: it.at === 'bag' ? 'bag' : 'home', at: +this.d.clock.toFixed(3), due: +(this.d.clock + wait(it, p)).toFixed(3), state: 'active', buyer: BUYERS[Math.floor(h1(it.id, p, 9) * BUYERS.length)] }; it.at = 'market'; this.d.list.push(l); return l;
  }
  /* change your mind: the very same thing comes back */
  cancel(lid) { const l = this.d.list.find(q => q.id === +lid); if (!l || l.state !== 'active') return null; const it = this.get(l.item); l.state = 'cancelled'; l.done = this.d.clock; if (it) it.at = l.from === 'bag' && this.room > 0 ? 'bag' : 'home'; return it; }
  /* game hours pass. Returns what sold in them; each sale is returned, and so paid, once. */
  tick(hours) { if (hours > 0) this.d.clock += hours; const sold = []; for (const l of this.d.list) if (l.state === 'active' && l.due <= this.d.clock) { l.state = 'sold'; l.done = l.due; const i = this.d.items.findIndex(q => q.id === l.item); if (i >= 0) this.d.items.splice(i, 1); sold.push(l); } if (this.d.list.length > 60) this.d.list = this.d.list.filter((l, i, a) => l.state === 'active' || i > a.length - 40); return sold; }
  left(l) { return Math.max(0, l.due - this.d.clock); }
}
/* the food bag and fridge of older saves become things, once, with nothing lost */
export function migrate(me) { const g = new Goods(me.goods ||= {}); if (me.bag) { for (const [n, q] of Object.entries(me.bag)) if (FOOD[n] && q > 0) g.add(n, { q, by: 'bought' }) || g.add(n, { q, by: 'bought', at: 'fridge' }); delete me.bag; } if (me.fridge) { for (const n of me.fridge) if (FOOD[n]) g.add(n, { at: 'fridge', by: 'bought' }); delete me.fridge; } return g; }
/* what lies about: up to two things in a square of streets, the same ones every time until you take them. where: 'beach', 'town' or 'veld' */
const LOOSE = { beach: ['seaglass', 'driftwood', 'shell', 'seaglass', 'bottle'], town: ['coin', 'marble', 'key', 'plate', 'novel', 'vuvuzela', 'wirecar', 'kwaito', 'bottle'], veld: ['bottle', 'coin', 'plate', 'driftwood', 'windpump'] };
export const loose = (tx, tz, i, where) => { const r = h1(tx * 3 + i, tz, 131); if (r > (i ? .4 : .75)) return null; const l = LOOSE[where]; return { id: `f${tx}_${tz}_${i}`, def: l[Math.floor(h1(tx, tz, 137 + i) * l.length)], cond: Math.floor(h1(tx, tz, 149 + i) * 4) }; };
