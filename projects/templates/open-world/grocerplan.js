// The inside of a supermarket as plain numbers: which places on the map are grocery stores, how the aisles are laid out in a room of any size, and what stands on the shelves.
// Pure: no three and no DOM, so node can walk through every plan (tools/grocer-test.mjs). grocer.js draws it and runs the shopping.
const h1 = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const KINDS = /^shop:(supermarket|convenience|grocery|greengrocer|butcher|bakery|general|deli|wholesale)$/, CHAIN = /\b(?:kwik|super)?spar\b|shoprite|checkers|pick ?n ?pay|woolworths|food lover|boxer|usave|makro|supermarket|superette|hyper\b/i, NOT = /liquor|tops\b|cloth|pharm|medirite|fashion|cafe|petrol|garage|\bpep\b/i;
/* k: the kind of place ('shop:supermarket'), n: any of its names. A bottle store or a clothing branch of a chain is not a grocery store */
export const isGrocery = (k = '', n = '') => !/^amenity:/.test(k) && !NOT.test(n) && (KINDS.test(k) || /^shop:/.test(k) && CHAIN.test(n));
/* 0 corner shop, 1 supermarket, 2 hyper */
export const sizeOf = (k = '', n = '') => /hyper|makro|wholesale/i.test(k + n) ? 2 : /supermarket/.test(k) || CHAIN.test(n) && !/express|kwik|quick/i.test(n) ? 1 : 0;
export const SIZES = [[11, 11.5], [19, 17], [25, 21]];

export const CATS = {
  produce: 'Fresh produce', bakery: 'Bakery', butchery: 'Butchery', dairy: 'Dairy and eggs', frozen: 'Frozen', breakfast: 'Breakfast, coffee and tea', pantry: 'Tins, rice and mielie meal', drinks: 'Cold drinks and water', snacks: 'Chips, sweets and biltong', home: 'Household',
};
/* what you can put in the basket. Everything here is a FOOD you can carry, eat and share (daily-rules.js) */
export const SHELF = {
  produce: ['Naartjie', 'Apple', 'Mango', 'Avocado', 'Tomato', 'Grapes'], bakery: ['Loaf of bread', 'Koeksister', 'Milk tart', 'Pepper steak pie', 'Rusks'], butchery: ['Braai pack', 'Biltong', 'Droëwors', 'Boerewors coil'], dairy: ['Maas', 'Fresh milk', 'Cheddar block', 'Eggs'],
  frozen: ['Ice lolly', 'Frozen samoosas', 'Fish fingers'], breakfast: ['Rusks', 'Box of oats', 'Rooibos'], pantry: ['Tin of pilchards', 'Baked beans', 'Tin of chakalaka'], drinks: ['Cold drink', 'Ginger beer', 'Water'], snacks: ['Peanuts', 'Slab of chocolate', 'Bag of chips', 'Mebos'], home: ['First aid kit'],
};
/* one part of the shop is on special each day, the same one for everybody in that shop */
export const special = (seed, day) => Object.keys(CATS)[Math.floor(h1(seed, day, 71) * 9)];
export const price = (base, cat, seed, day) => Math.max(1, Math.round(base * (.86 + .18 * h1(seed, base, 73)) * (special(seed, day) === cat ? .7 : 1)));

/* The plan. The door is on +z at `door`. Gives bays (something you shop from, facing `yaw`), tills, and everything a body cannot walk through */
export function aisles(W, D, door, seed) {
  const x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, side = door >= 0 ? 1 : -1, big = W > 15, bays = [], tills = [], solid = [], posts = [];
  const bay = (kind, cat, x, z, yaw, w, d, o = {}) => { const b = { kind, cat, x, z, yaw, w, d, ...o }; bays.push(b); if (!o.ghost) { const q = Math.abs(Math.sin(yaw)) > .5; solid.push([x, z, (q ? d : w) / 2, (q ? w : d) / 2, 1]); } return b; };
  const front = z1 - (big ? 5.2 : 3.6), back = z0 + .5, wallL = (front - (z0 + 1.3));   // shopping runs from the back wall to the line of tills
  /* the back wall: the cold and the counter */
  { const l = W - .5, n = Math.max(2, Math.round(l / 4)), w = l / n, order = big ? ['butchery', 'butchery', 'dairy', 'dairy', 'bakery'] : ['dairy', 'butchery', 'bakery']; for (let i = 0; i < n; i++) { const cat = order[Math.min(order.length - 1, Math.floor(i / n * order.length))]; bay(cat === 'bakery' ? 'counter' : 'cold', cat, x0 + .25 + w * (i + .5), back - .05, 0, w - .02, .86); } }
  /* both side walls */
  for (const s of [-1, 1]) { const x = s * (W / 2 - .42), n = Math.max(1, Math.round((wallL - .7) / 3.2)), w = (wallL - .7) / n, near = s === side; for (let i = 0; i < n; i++) { const z = z0 + 1.75 + w * (i + .5), t = n < 2 ? 1 : i / (n - 1); bay(near ? (t > .45 ? 'crates' : 'wall') : 'freezer', near ? (t > .45 ? 'produce' : 'bakery') : n < 2 || t < .6 ? 'frozen' : 'drinks', x, z, -s * Math.PI / 2, w - .02, .7); } }
  /* the middle: rows of double shelves, and tables of fruit where you come in */
  const left = x0 + .8 + 1.55, right = x1 - .8 - 1.55, room = right - left, pitch = big ? 2.75 : 2.5, n = Math.max(1, Math.floor((room + 1.7) / pitch)), first = (left + right) / 2 - (n - 1) * pitch / 2, zA = z0 + 1.05 + 1.75, zB = front - .9, cats = ['snacks', 'drinks', 'breakfast', 'pantry', 'home', 'pantry', 'breakfast', 'snacks'];
  for (let i = 0; i < n; i++) {
    const x = first + i * pitch, fruit = big && (side > 0 ? i === n - 1 : i === 0), L = zB - zA; if (L < 1.6) break;
    if (fruit) { const m = Math.max(1, Math.floor(L / 3)); for (let k = 0; k < m; k++) bay('table', 'produce', x, zA + L * (k + .5) / m, Math.PI / 2, 2, 1.15); continue; }
    const cut = L > 9 ? [[zA, (zA + zB) / 2 - .85], [(zA + zB) / 2 + .85, zB]] : [[zA, zB]];
    for (const [k, [a, b]] of cut.entries()) { const c = cats[(i * 2 + k * 3) % cats.length], e = cats[(i * 2 + 1 + k * 3) % cats.length], w = b - a - .7, z = (a + b) / 2; if (w < 1) continue; for (const [s, cat] of [[-1, c], [1, e]]) bay('gondola', cat, x + s * .24, z, s * Math.PI / 2, w, .48); bay('end', cats[(i + k + 5) % cats.length], x, b - .16, 0, .96, .34); bay('end', cats[(i + k + 2) % cats.length], x, a + .16, Math.PI, .96, .34); }
  }
  /* the tills stand away from the door; whoever comes in walks straight past them */
  { const a = side > 0 ? x0 + 1.1 : door + 2.1, b = side > 0 ? door - 2.1 : x1 - 1.1, k = Math.max(1, Math.min(6, Math.floor((b - a) / 2.05))), w = (b - a) / k, z = z1 - (big ? 2.75 : 2); for (let i = 0; i < k; i++) { const x = a + w * (i + .5); tills.push({ n: i + 1, x, z, staff: [x + .74, z - .15], pay: [x - .72, z - .1], queue: [x - .72, z - 1.55], out: [x - .72, z + 1.4] }); solid.push([x, z, .34, big ? 1.15 : .85, 1]); } }
  for (const s of [-1, 1]) { const x = door + s * 1.02; posts.push([x, z1 - .85]); solid.push([x, z1 - .85, .07, .26, 1]); }
  /* trolleys, on the far side of the door */
  const park = side > 0 ? [door + 2.1, z1 - .9] : [door - 2.1, z1 - .9], trolleys = big && Math.abs(park[0]) < W / 2 - 1 ? park : null; if (trolleys) solid.push([park[0], park[1], .85, .5, 1]);
  /* where a shopper stands in front of each bay */
  const stops = []; for (const [i, b] of bays.entries()) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), m = Math.max(1, Math.round(b.w / 2.4)); for (let k = 0; k < m; k++) { const u = (-.5 + (k + .5) / m) * b.w, e = b.d / 2 + .62, x = b.x + c * u + s * e, z = b.z - s * u + c * e; if (Math.abs(x) < W / 2 - .3 && Math.abs(z) < D / 2 - .3 && !solid.some(q => Math.abs(q[0] - x) < q[2] + .24 && Math.abs(q[1] - z) < q[3] + .24)) stops.push({ x, z, yaw: b.yaw + Math.PI, cat: b.cat, bay: i }); } }
  return { bays, tills, solid, posts, trolleys, stops, side, front, big };
}
/* what you stand at: the bay in front of you, or nothing. u, v in the shop's own metres */
export function facing(A, u, v) { let b = null, bd = 1.35; for (const q of A.bays) { const s = Math.sin(q.yaw), c = Math.cos(q.yaw), dx = u - q.x, dz = v - q.z, across = dx * c - dz * s, out = dx * s + dz * c - q.d / 2; if (out < -.15 || Math.abs(across) > q.w / 2 + .15) continue; if (out < bd) { bd = out; b = q; } } return b; }

/* the packets: name, category, shape, colours, picture, [w, h, d] in metres. All brands are invented */
export const PACKS = [
  ['Sunrise Mielie Meal', 'pantry', 'bag', '#f6c51f', '#b3261e', 'corn', [.2, .32, .12]], ['White Star Samp', 'pantry', 'bag', '#f4f1e6', '#1d4f91', 'corn', [.17, .25, .1]], ['Umhlanga Rice', 'pantry', 'bag', '#1f6f54', '#ffe9a8', 'wheat', [.17, .26, .1]], ["Baba's Chakalaka", 'pantry', 'can', '#c4331d', '#ffd34d', 'chilli', [.085, .115, .085]],
  ['Skipper Pilchards', 'pantry', 'can', '#0f5c8a', '#ffffff', 'fish', [.085, .115, .085]], ['Highveld Beans', 'pantry', 'can', '#2f7f86', '#ffe1b0', 'bean', [.085, .115, .085]], ['Kraal Tomato', 'pantry', 'can', '#d8321f', '#ffffff', 'tomato', [.085, .115, .085]], ['Durban Fire Curry', 'pantry', 'box', '#e8641b', '#3b0f0a', 'flame', [.1, .15, .05]],
  ['Two Oceans Tuna', 'pantry', 'can', '#0a3d62', '#8fe0ff', 'fish', [.09, .06, .09]], ['Bosveld Soup', 'pantry', 'box', '#7c5a34', '#ffe9c4', 'cup', [.13, .17, .05]], ['Golden Kaap Oil', 'pantry', 'bottle', '#f2b705', '#7a3b00', 'sun', [.1, .3, .1]], ['Vlei Salt', 'pantry', 'box', '#e9eef2', '#27496d', 'mount', [.09, .15, .06]],
  ['Tannie Bets Rusks', 'breakfast', 'box', '#8e2a2a', '#ffe6bd', 'bread', [.2, .24, .09]], ['Karoo Rooibos', 'breakfast', 'box', '#a23b1a', '#fff1d6', 'leaf', [.16, .12, .07]], ['Kaapse Koffie', 'breakfast', 'can', '#3a2015', '#f0c37a', 'cup', [.11, .15, .11]], ['Jungle Morning Oats', 'breakfast', 'box', '#1f7a3f', '#fff3c4', 'wheat', [.16, .24, .07]],
  ['Zebra Crunch', 'breakfast', 'box', '#ffffff', '#141414', 'star', [.19, .28, .07]], ['Pampoen Puffs', 'breakfast', 'box', '#ee7a1a', '#ffffff', 'sun', [.19, .28, .07]], ['Fynbos Honey', 'breakfast', 'can', '#e39a16', '#4a2700', 'flower', [.08, .12, .08]], ['Apricot Jam', 'breakfast', 'can', '#f07f1f', '#fff5dc', 'orange', [.085, .115, .085]],
  ['Jozi Cola', 'drinks', 'bottle', '#7a1210', '#ffffff', 'star', [.1, .32, .1]], ['Granadilla Fizz', 'drinks', 'bottle', '#f4c20d', '#5b1f69', 'berry', [.1, .32, .1]], ['Stoney Creek Ginger', 'drinks', 'bottle', '#2e6b34', '#f6e27a', 'mount', [.1, .32, .1]], ['Cream Soda Groen', 'drinks', 'bottle', '#19a463', '#ffffff', 'bubble', [.1, .32, .1]],
  ['Table Spring Water', 'drinks', 'bottle', '#9fd6ee', '#0a4a7a', 'mount', [.085, .27, .085]], ['Naartjie Juice', 'drinks', 'box', '#f58b1f', '#ffffff', 'orange', [.09, .23, .09]], ['Berg Apple Juice', 'drinks', 'box', '#7fb52d', '#ffffff', 'apple', [.09, .23, .09]], ['Lekker Lemon', 'drinks', 'can', '#ffe14a', '#1c6b34', 'orange', [.066, .12, .066]],
  ['Biltong Bites', 'snacks', 'bag', '#4a1f14', '#f3b45a', 'cow', [.17, .22, .07]], ['Mama Chips Chutney', 'snacks', 'bag', '#b02a62', '#ffd9a0', 'chilli', [.19, .26, .09]], ['Sea Salt Chips', 'snacks', 'bag', '#1c67b5', '#ffffff', 'wave', [.19, .26, .09]], ['Vinegar Vibes', 'snacks', 'bag', '#7d4fa8', '#ffffff', 'bolt', [.19, .26, .09]],
  ['Cape Slab Milk', 'snacks', 'box', '#5a2a82', '#f7d774', 'heart', [.18, .09, .03]], ['Peppermint Tert', 'snacks', 'box', '#0f8f6f', '#ffffff', 'leaf', [.18, .09, .03]], ['Ghost Pops', 'snacks', 'bag', '#101820', '#9dfc7a', 'ghost', [.18, .24, .09]], ['Fruit Chews', 'snacks', 'bag', '#ff5d8f', '#ffffff', 'berry', [.14, .18, .06]],
  ['Zebra Rolls 9', 'home', 'bag', '#e7f1fb', '#1b1b1b', 'cloud', [.3, .3, .2]], ['Blitz Lighters', 'home', 'box', '#e52b1d', '#ffe14a', 'flame', [.16, .1, .07]], ['Braai Boss Charcoal', 'home', 'bag', '#1a1a1a', '#ff7a1a', 'flame', [.28, .42, .16]], ['Skoon Washing Powder', 'home', 'box', '#1450b8', '#ffffff', 'bubble', [.2, .27, .1]],
  ['Lemon Dish Shine', 'home', 'bottle', '#a7d129', '#1e5b2a', 'bubble', [.08, .24, .08]], ['Bokkie Dog Food', 'home', 'bag', '#a8431f', '#ffe9c4', 'paw', [.28, .4, .14]], ['Sunlit Soap', 'home', 'box', '#2f9e44', '#fff176', 'sun', [.09, .06, .05]], ['Load Shed Candles', 'home', 'box', '#24303f', '#ffd166', 'bolt', [.12, .16, .05]],
  ['Clover Hill Milk', 'dairy', 'box', '#ffffff', '#1766b3', 'cow', [.085, .23, .085]], ['Umhlaba Maas', 'dairy', 'box', '#d9ecff', '#c1272d', 'cow', [.1, .24, .1]], ['Drakensberg Cheddar', 'dairy', 'box', '#ffb81c', '#7a2d00', 'cheese', [.13, .09, .08]], ['Granny Yoghurt', 'dairy', 'can', '#f8d3e0', '#a3195b', 'berry', [.09, .1, .09]],
  ['Free Range Eggs', 'dairy', 'box', '#c9b48f', '#4b3a20', 'egg', [.24, .075, .12]], ['Farm Butter', 'dairy', 'box', '#ffe680', '#1d5c2e', 'cow', [.12, .06, .07]], ['Boerewors', 'butchery', 'box', '#7b2b22', '#ffffff', 'cow', [.24, .06, .17]], ['Braai Chops', 'butchery', 'box', '#a33a32', '#ffffff', 'flame', [.24, .06, .17]],
  ['Chicken Braai Pack', 'butchery', 'box', '#efc7a7', '#a11d1d', 'hen', [.24, .07, .17]], ['Rump Steak', 'butchery', 'box', '#8c1f24', '#ffffff', 'cow', [.24, .05, .17]], ['Peas and Corn', 'frozen', 'bag', '#168a4a', '#ffffff', 'ice', [.18, .24, .06]], ['Fish Fingers', 'frozen', 'box', '#0e79c4', '#ffffff', 'fish', [.2, .14, .05]],
  ['Samoosas 24', 'frozen', 'box', '#8a1c4a', '#ffd166', 'ice', [.22, .16, .06]], ['Vanilla Ice', 'frozen', 'box', '#fff0c9', '#5c2d91', 'ice', [.2, .13, .13]], ['Hot Slap Chips', 'frozen', 'bag', '#d62828', '#fff176', 'ice', [.2, .26, .07]], ['Pizza Night', 'frozen', 'box', '#1d1d1b', '#ff6b35', 'tomato', [.28, .28, .04]],
  ['Brown Bread', 'bakery', 'bag', '#c98b4b', '#ffffff', 'bread', [.13, .13, .28]], ['White Bread', 'bakery', 'bag', '#f5e3c0', '#1d4f91', 'bread', [.13, .13, .28]], ['Hot Cross Buns', 'bakery', 'box', '#b5672e', '#ffffff', 'bread', [.2, .08, .15]], ['Koeksisters', 'bakery', 'box', '#d98b2b', '#ffffff', 'star', [.2, .07, .15]],
].map(([n, cat, shape, bg, ink, art, size], i) => ({ i, n, cat, shape, bg, ink, art, size }));
export const FRUIT = [[0xf08a24, .04, 1], [0xb5312a, .042, 1], [0x78a83a, .042, 1], [0xc63a28, .036, .9], [0x3f5a2a, .046, 1.25], [0xe8c22e, .042, 1.2], [0xb98a56, .046, .85], [0x6b3a5e, .034, 1.1], [0xe39b2d, .055, 1.2], [0x4f8a3a, .075, .9], [0xf2f0e2, .045, .9], [0xd9572e, .034, 1.5]];
/* every packet on one bay, row by row: put(pack, x, y, z, shade) in the bay's own metres, x along it and z out of it */
export function stock(b, seed, put) {
  const list = PACKS.filter(p => p.cat === b.cat); if (!list.length) return 0; const S = seed * 31 + Math.round(b.x * 7) * 13 + Math.round(b.z * 7) * 17, r = (i, j = 0) => h1(S, i, j), rows = levels(b.kind); let n = 0, t = 0;
  rows.forEach(([y, gap, z], j) => { let x = -b.w / 2 + .05; while (x < b.w / 2 - .08) { const p = list[Math.floor(r(t++, j) * list.length)], [w, h, d] = p.size, k = Math.min(1, (gap - .02) / h), W = w * k, run = 2 + Math.floor(r(t++, j) * 5); for (let q = 0; q < run && x + W < b.w / 2 - .04; q++) { if (r(t++, j) > .05) { const D = d * k, H = h * k; put(p, x + W / 2, y + H / 2, z - D / 2 - r(t, 9) * .02, W, H, D, .78 + .22 * j / Math.max(1, rows.length - 1)); n++; if (H < gap * .48) { put(p, x + W / 2, y + H * 1.5 + .002, z - D / 2, W, H, D, .84); n++; } } x += W + .006; } x += .012; } });
  return n;
}
/* the boards of each kind of bay: [height, room above it, front edge] */
export const levels = kind => ({ gondola: [[.12, .42, .2], [.56, .36, .2], [.94, .34, .19], [1.3, .3, .18], [1.62, .28, .17]], end: [[.14, .46, .14], [.62, .4, .14], [1.04, .36, .14]], wall: [[.14, .44, .3], [.6, .38, .3], [1, .36, .28], [1.38, .34, .26], [1.74, .3, .24]], cold: [[.42, .3, .36], [.78, .3, .26], [1.12, .3, .2], [1.46, .3, .15]], freezer: [[.2, .4, .24], [.64, .38, .24], [1.06, .36, .24], [1.46, .36, .24]], counter: [[.98, .2, .3]], crates: [], table: [] })[kind] || [];
