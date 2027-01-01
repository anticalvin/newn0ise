// What is on a piece of land (lots.js): the garden in front, the yard behind, and the alleys between the business buildings. Every yard has a character, and nothing in it is there twice.
// A yard is chosen by its size and its house, never by who might live there. No drawing here: stage.js batches the items and makes them solid.
import { foldedYardGate } from './boundary-fit.js';
import { h1 } from './stalls.js';
import { HOMES } from './scenes.js';
import { SURF } from './surface.js';
import { pieces } from './lots.js';
import { patio, terrace, beds, stones } from './garden.js';
import { CORNERS, ALSO, FRONTS, COURTS, SLIM } from './yardpacks.js';

const PI = Math.PI, SEAT = 'patio-armchair-teal', chair = 'sa-plastic-chair', H = {}, G = SURF.GREEN, Y = SURF.YARD, P = SURF.PLAZA;
const own = (name, size, parts, people = [], more = {}) => { H[name] = { name, size, zones: {}, parts, people, flat: 1.1, from: 7, to: 20, yard: 1, home: 1, ...more }; };
own('swingcorner', [1.7, 1.3], [['BY46-small-folding-swing-seat', -.8, -.3], ['BY45-child-yard-sandpit', .9, .2], ['BY48-courtyard-ball-and-bucket', .1, .9]]);
own('potbench', [1.6, .9], [['BY38-slatted-wood-corner-bench', -.3, -.2], ['terracotta-stoep-succulent', .7, -.4], ['terracotta-stoep-succulent', 1.2, .1]], [[-.3, -.15, 0, 'sit']]);
own('birdlawn', [1.5, 1.5], [['birdbath', 0, 0], ['nature.fynbos-shrub', -1, -.9], ['nature.fynbos-shrub', 1, .8]]);
own('glasshouse', [1.4, 1.8], [['greenhouse', 0, 0]], [], { flat: .5 });
own('projectcar', [2.6, 2.5], [['wreck', -.6, 0, .08, 0, 1, [0xffffff, 0xb7c7d6, 0xd9a58c, 0x9fae86, 0xe3c46a]], ['tyres', 1.7, -1.4], ['portable-toolbox', 1.4, .3, .5], ['oldfridge', 2.1, -2.1, 0, 0, .5]], [[1.1, .9, -PI / 2, 'hold', 'worker']], { flat: .6 });
own('boxcorner', [3.6, 1.4], [['freight-container', 0, 0, 0, 0, 1, [0xffffff, 0xff9a80, 0x8ec5ff, 0xb8e09a, 0xffd980, 0xc9c9c9]]], [], { flat: .6 });
own('palletrow', [2.7, .8], [['freight-pallet-stack', -1.7, 0], ['freight-pallet-stack', 0, 0, .05], ['freight-pallet-stack', -1.7, 0, .03, .48, .6], ['cement-bag-pallet', 1.7, 0, .1, 0, .7]], [], { flat: .6 });
own('drumrow', [1.8, .7], [['sa-decorative-cylinder', -1.2, 0], ['sa-decorative-cylinder', -.5, .1], ['sa-decorative-cylinder', .2, 0, 0, 0, .6], ['tyres', 1.2, 0]], [], { flat: .6 });
own('pipestack', [2.6, 1.2], [['pipes', 0, 0], ['repair-material-stack', 1.9, .4, .3, 0, .6]], [], { flat: .6 });
own('brickstore', [2.3, 1.2], [['brick-pallet-stack', -1.4, -.2], ['brick-pallet-stack', 0, -.2, .06], ['sandpile', 1.5, .1, 0, 0, .7]], [[.4, 1, PI, 'hold', 'worker']], { flat: .6 });
own('skipcorner', [2.4, 1.2], [['skip', -.6, 0], ['wheelie-bin', 1.8, 0, .1]], [], { flat: .6 });
own('leftovers', [1.8, 1.1], [['mattress', -.9, -.6], ['oldfridge', .3, -.5, .15], ['cartons', 1.2, .1]]);
own('binrow', [1.3, .6], [['wheelie-bin', -.7, 0], ['street.wheelie-bin', .1, 0, .1], ['cartons', .9, 0, 0, 0, .5]]);
own('compost', [1.1, .8], [['BY27-small-weathered-compost-bin', -.5, -.1], ['BY26-garden-wheelbarrow-leaves', .5, 0, .4]]);
own('washday', [1.8, .8], [['paintedline', 0, 0], ['vented-laundry-basket', .6, .5]], [[-.3, .6, PI, 'hold']], { from: 7, to: 16 });
own('bush', [1.2, .8], [['thicket', 0, 0]], [], { flat: 1.6, hide: 1 });
own('bushes', [2.2, .9], [['thicket', -1, 0], ['thicket', 1, .1, .9]], [], { flat: 1.6, hide: 1 });
own('wendy', [1.6, 1.4], [['shed', 0, 0]], [], { flat: .5, hide: 1 });
own('treecorner', [1.4, 1.3], [['tree', 0, 0], ['nature.fynbos-shrub', .9, .6]], [], { flat: 1.8 });
own('firepit', [1.9, 1.8], [['firedrum', 0, 0], [chair, -1.2, -.6, 1.1], [chair, 1.2, -.6, -1.1], [chair, 0, -1.4], ['insulated-cooler', 1.4, .6]], [[-1.15, -.6, 1.1, 'sit'], [1.15, -.6, -1.1, 'sit']], { from: 16, to: 23, smoke: [0, 0] });
own('homeboat', [1.5, 2.9], [['boat', 0, 0]], [], { flat: .5 });
own('cornertank', [1, 1], [['jojo', 0, 0]], [], { flat: .5 });
own('stepup', [.7, .5], [['wallstep', 0, 0]], [], { step: 1 });
own('ladder', [.4, .5], [['wallladder', 0, 0]], [], { step: 1 });
own('vegbeds', [1.8, .9], [['BY16-cabbage-row-planter', -1, 0], ['RU02-kitchen-garden-bed', .7, 0]], [[-.2, .7, PI, 'work', 'gardener']], { from: 7, to: 17 });
own('longtable', [1.5, 1.3], [['picnic', 0, 0], ['bree-parasol', 0, 0, 0, 0, .5]], [[0, -.75, 0, 'bench'], [.4, .75, PI, 'bench']], { from: 11, to: 21 });
for (const [name, size, parts, people = [], more = {}] of CORNERS) own(name, size, parts, people, more);
Object.assign(H, HOMES);
export const YARDKIT = H;
/* [name, how likely, smallest yard, ground, the one thing it is about, the rest] */
export const THEMES = [
  ['poolside', 5, 130, G, ['poolhouse'], ['patiobraai', 'potbench', 'bushes', 'treecorner', 'binrow', 'shadeyard']],
  ['braai', 9, 45, G, ['patiobraai', 'longtable'], ['shadeyard', 'bush', 'binrow', 'treecorner', 'potbench', 'wendy', 'birdlawn', 'firepit']],
  ['garden', 8, 24, G, ['foodgarden', 'vegbeds', 'glasshouse'], ['vegpatch', 'compost', 'cornertank', 'treecorner', 'bush', 'birdlawn', 'potbench', 'washday']],
  ['family', 8, 34, G, ['kidsyard', 'swingcorner'], ['washday', 'laundry', 'bush', 'treecorner', 'binrow', 'kitchendoor', 'patiobraai']],
  ['mechanic', 5, 46, Y, ['projectcar'], ['workshopyard', 'leftovers', 'stepup', 'binrow', 'bush', 'carport', 'cornertank']],
  ['tenant', 5, 62, Y, ['gardenroom'], ['washday', 'washnook', 'kitchendoor', 'foodgarden', 'binrow', 'bush']],
  ['paved', 7, 10, P, ['laundry', 'washday', 'potbench', 'kitchendoor'], ['binrow', 'potbench', 'stepup', 'cornertank', 'compost', 'basin']],
  ['forgotten', 4, 14, Y, ['leftovers', 'bushes'], ['bush', 'bushes', 'stepup', 'ladder', 'treecorner', 'workshopyard']],
  ['tidy', 6, 20, G, ['shadeyard', 'birdlawn'], ['bush', 'potbench', 'treecorner', 'birdlawn', 'compost']],
  ['sociable', 4, 40, Y, ['firepit', 'cookyard'], ['longtable', 'binrow', 'washday', 'cornertank', 'stepup', 'treecorner']],
  ['skipper', 2, 60, P, ['homeboat'], ['binrow', 'wendy', 'cornertank', 'bush', 'potbench']],
];
for (const t of THEMES) { const a = ALSO[t[0]]; if (a) { t[4].push(...a[0]); t[5].push(...a[1]); } }
const FRONT = ['potbench', 'birdlawn', 'treecorner', 'bush', 'vegbeds', 'porch', ...FRONTS], COURT = [...COURTS, 'longtable', 'washday', 'laundry', 'shadeyard', 'binrow', 'swingcorner', 'bushes', 'potbench', 'treecorner', 'binrow'], WORKS = ['stacks', 'binrow', 'leftovers', 'projectcar', 'cornertank', 'boxcorner', 'palletrow', 'drumrow', 'pipestack', 'brickstore', 'skipcorner'];
export const themeOf = l => { const r = l.land * .8, ok = THEMES.filter(t => t[2] <= r); if (!ok.length) return null; let s = 0; for (const t of ok) s += t[1]; let q = h1(l.seed, 851) * s; for (const t of ok) if ((q -= t[1]) <= 0) return t; return ok[0]; };
/* wall kinds: what you see from the street, and what keeps people out at the back. Every one of them can be climbed */
const SHOW = { suburb: ['plaster', 'spiked', 'hedge', 'picket', 'facebrick', 'sa-arch-palisade-bay', 'sa-arch-privacy-slats'], kasi: ['vibracrete', 'plaster', 'facebrick', 'hedge', 'poles', 'spiked', 'picket'], works: ['sa-arch-palisade-bay', 'clearfence', 'vibracrete'], town: ['plaster', 'facebrick', 'spiked'], country: ['poles', 'wirefence', 'hedge', 'picket'] }, KEEP = { capetown: ['vibracrete', 'plaster', 'vibracrete', 'facebrick', 'sa-arch-privacy-slats', 'poles'], johannesburg: ['facebrick', 'plaster', 'facebrick', 'vibracrete', 'spiked'], durban: ['plaster', 'vibracrete', 'hedge', 'sa-arch-privacy-slats', 'plaster'], works: ['vibracrete', 'clearfence', 'zinc'], kasi: ['vibracrete', 'zinc', 'vibracrete', 'poles', 'plaster'] };
export const wallKind = (w, L, region, rural) => { const a = L.lots[w.a - 1], b = w.b ? L.lots[w.b - 1] : a, works = a.kind === 'works' && b.kind === 'works', town = a.kind !== 'home' && a.kind !== 'works', set = w.street ? SHOW[works ? 'works' : town ? 'town' : rural ? 'country' : a.zone === 'kasi' ? 'kasi' : 'suburb'] : works ? KEEP.works : a.zone === 'kasi' ? KEEP.kasi : KEEP[region] || KEEP.capetown; return set[Math.floor(h1(w.street ? a.seed : w.seed, 853) * set.length)]; };

/* shops stand open to the street: no wall runs out past their front, and in the middle of town no house has a garden wall on the pavement either */
export const shopfront = (w, lots) => { const L = [lots[w.a - 1], w.b ? lots[w.b - 1] : null].filter(Boolean); if(w.privatePair)return false; return L.some(l => l.kind === 'shop' || l.kind === 'public' || l.kind === 'flat' && l.zone === 'centre') || L.every(l => l.zone === 'centre' && l.kind !== 'works'); };

/* Fill one square's land. S: from survey(). d: { H, put, fits, items, paint, long, paint tins, region, rural, most }. Yields now and then. */
export function* furnish(S, d) {
  const { N, own: who, hard, lots, walls, lanes } = S, { H: ground, put, fits, items } = d, stats = { yards: 0, things: 0, walls: 0, lanes: 0, asked: 0, laid: 0 }; let n = 0;
  const lane = (x, z, o) => { const q = lots[o - 1]?.way; if (!q) return false; const X = x - q.x, Z = z - q.z, a = X * q.e[0] + Z * q.e[1]; return a > -1 && a < Math.min(q.r, 9) + .4 && Math.abs(X * q.e[1] - Z * q.e[0]) < 1.5; };   /* the driveway stays clear */
  const on = (x, z, o) => { const i = Math.floor(x), j = Math.floor(z); return !lane(x, z, o) && i > 4 && j > 4 && i < N - 5 && j < N - 5 && who[j * N + i] === o && hard[j * N + i] !== 3; };
  const inside = (x, z, yaw, w, l, o) => { const s = Math.sin(yaw), c = Math.cos(yaw), a = Math.ceil(w), b = Math.ceil(l); for (let i = -a; i <= a; i++) for (let j = -b; j <= b; j++) { const u = i / a * w, v = j / b * l; if (!on(x + u * c + v * s, z - u * s + v * c, o)) return false; } return true; };
  /* the walls */
  /* One line between two pieces of land is one wall, from end to end. Where so much is in its way that only a few bits would be left standing, nothing stands: no loose panel in front of a shop, no pillar on its own. */
  const settle = list => { if (!list.length) return; let asked = 0, laid = 0, from = 0; for (const [q, l] of list) { asked += l; if (q) laid += l; } const none = laid < asked * (list.street ? .75 : .4) || list.open && laid < 3.4; if (none) for (const w of list.of) w.kind = null;
    for (let i = 0; i <= list.length; i++) { if (i < list.length && list[i][0]) continue; let l = 0; for (let k = from; k < i; k++) l += list[k][1]; if (none || i - from < list.length && l < (list.street ? 5 : 2.6)) for (let k = from; k < i; k++) { list[k][0][0] = null; stats.walls--; stats.laid -= list[k][1]; } from = i + 1; } };
  const wallBays = new Map();
  let line = null; for (const w of walls) { if (++n % 30 === 0) yield; const town = q => q.kind !== 'home' && !/^(industrial|rail|harbour)$/.test(q.zone || ''), open = shopfront(w, lots) || w.street && town(lots[w.a - 1]); if (open && (w.street || w.side || lots[w.a - 1].zone === 'centre')) { w.kind = null; continue; }   /* a shop, an office or a block in town stands open to the street, all round */
    const kind = wallKind(w, S, d.region, d.rural), step = d.long(kind), seed = w.street ? lots[w.a - 1].seed : w.seed, tint = d.tins[kind]?.[Math.floor(h1(seed, 855) * d.tins[kind].length)] ?? 0xffffff; w.kind = kind; if (!line || !w.run || line.run !== w.run) { if (line) settle(line); line = Object.assign([], { run: w.run, street: w.street, open, of: [] }); } line.of.push(w);
    const lay = (x, z, yaw, l) => { stats.asked += l; const q = d.wall(kind, x, z, yaw, l, step, tint, open); if (q) { stats.walls++; stats.laid += l; line.push([q, l]); if(w.gaps?.length)(wallBays.get(w)||wallBays.set(w,[]).get(w)).push([q,l]); return; } if (l < 1.4) { line.push([null, l]); return; } /* something is in the way of part of it: the rest still stands, right up to it */ stats.asked -= l; const h = l / 4, c = Math.cos(yaw) * h, s = Math.sin(yaw) * h; lay(x - c, z + s, yaw, l / 2); lay(x + c, z - s, yaw, l / 2); }; for (const p of pieces(w, step, ground)) lay(...p); }
  if (line) settle(line);
  const edge = new Map(); for (const w of walls) if (w.kind && !w.side && !w.street && w.L > 1.6) for (const o of [w.a, w.b]) if (o) (edge.get(o) || edge.set(o, []).get(o)).push(w); yield;
  /* against the walls: a pipe down from the gutter, a gas bottle, the brooms, a row of pots. This is what fills a yard two steps wide. And in a big garden, planting along the wall and in clumps, on any slope */
  const dress = (l, o, A, B, C) => {
    let k = 0; const taken = [], clear = (x, z, r) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + r), most = l.land < 60 ? 6 : l.land < 160 ? 7 : 9;
    for (const [L, house] of [[B, 1], [A, 0]]) for (const a of L) { if (!a[4] || k >= (house ? Math.ceil(most * .6) : most) || h1(l.seed, k, Math.round(a[0] * 3), 891) < .22) continue; const [x0, z0, nx, nz] = a, q = SLIM[Math.floor(h1(l.seed, Math.round(x0 * 7 + z0 * 3), 893) * SLIM.length)]; if (house && !q[3] || taken.some(t => t[3] === q[0]) || !clear(x0, z0, q[1])) continue;
      const mx = x0 + nx * .75, mz = z0 + nz * .75, yaw = Math.atan2(nx, nz); if (!on(mx, mz, o) || ![-1, 1].every(s => on(mx + nz * q[1] * s, mz - nx * q[1] * s, o)) || !fits(x0 + nx * (.62 + q[2] / 2), z0 + nz * (.62 + q[2] / 2), yaw, q[1], .2, .5, 1)) continue; if (l.door && Math.hypot(l.door.x - x0, l.door.z - z0) < 1.7) continue;
      for (const [i, [m, u, v, r = 0, y = 0, chance = 1]] of q[4].entries()) { if (chance < 1 && h1(l.seed, i, k, 895) > chance) continue; const X = x0 + nx * (v + .05) + nz * u, Z = z0 + nz * (v + .05) - nx * u; if (!d.street(X, Z) && on(X + nx * .35, Z + nz * .35, o)) items.push([m, X, ground(X + nx * .3, Z + nz * .3) + y, Z, yaw + r, 0xffffff, -1, 0, 1, 1, 1]); } taken.push([x0, z0, q[1], q[0]]); k++; stats.things++; }
    /* at the ends of the back wall */
    const p = l.b.p; let pipes = 0; for (let i = 0; i < p.length && pipes < 2; i += 2) { const j = (i + 2) % p.length, dx = (p[j] - p[i]) / 10, dz = (p[j + 1] - p[i + 1]) / 10, len = Math.hypot(dx, dz); if (len < 3) continue; const nx = dz * l.sign / len, nz = -dx * l.sign / len, F = l.front, u = h1(l.seed, i, 897) > .5 ? .28 : len - .28, x = p[i] / 10 + dx / len * u, z = p[i + 1] / 10 + dz / len * u; if (F && nx * F.nx + nz * F.nz > .5 || !on(x + nx * .8, z + nz * .8, o) || !on(x + nx * .5, z + nz * .5, o) || d.street(x + nx * .02, z + nz * .02)) continue; items.push(['downpipe', x + nx * .02, ground(x + nx * .4, z + nz * .4), z + nz * .02, Math.atan2(nx, nz), 0xffffff, -1, 0, 1, 1, 1]); for (let y = 2.72; y + 1.3 < l.b.h + .5; y += 1.3) items.push(['downpipe-up', x + nx * .02, ground(x + nx * .4, z + nz * .4) + y, z + nz * .02, Math.atan2(nx, nz), 0xffffff, -1, 0, 1, 1, 1]); pipes++; const v = u < 1 ? .95 : len - .95; if (l.b.h > 2.6 && h1(l.seed, i, 899) < .4 && on(p[i] / 10 + dx / len * v + nx * .6, p[i + 1] / 10 + dz / len * v + nz * .6, o) && !d.street(p[i] / 10 + dx / len * v + nx * .02, p[i + 1] / 10 + dz / len * v + nz * .02)) { items.push(['dish', p[i] / 10 + dx / len * v + nx * .02, ground(x + nx * .4, z + nz * .4) + Math.min(3.2, l.b.h - .5) - 2.2, p[i + 1] / 10 + dz / len * v + nz * .02, Math.atan2(nx, nz), 0xffffff, -1, 0, 1, 1, 1]); } }
    if (l.land < 110) return; let g = 0; const green = Math.min(16, Math.floor(l.land / 34)), plant = (x, z, yaw, r) => { const name = r < .08 ? 'bush' : r < .27 ? 'plumbago' : r < .45 ? 'numnum' : r < .62 ? 'honeyhedge' : r < .76 ? 'flowers' : 'treecorner', q = H[name]; if (!inside(x, z, yaw, .8, .6, o)) return; const at = fits(x, z, yaw, Math.min(1.1, q.size[0]), Math.min(.8, q.size[1]), 5, 1); if (!at) return; put(q, x, z, yaw, l.seed + 50 + g, l.zone || 'suburb', at, o); g++; stats.things++; };
    for (const a of A) { if (g >= green * .65) break; if (h1(l.seed, Math.round(a[0]), 901) < .3) continue; plant(a[0] + a[2] * 1.15, a[1] + a[3] * 1.15, Math.atan2(a[2], a[3]), h1(l.seed, Math.round(a[0] * 5 + a[1]), 903)); }
    for (let i = 0; i < C.length && g < green; i += 1 + Math.floor(C.length / 14)) plant(C[i][0], C[i][1], h1(l.seed, i, 905) * 6.28, h1(l.seed, i, 907));
  };
  /* the yards */
  for (let o = 1; o <= lots.length; o++) {
    const l = lots[o - 1]; if (++n % 5 === 0) yield; if (items.length > d.most || l.land < 9 || l.kind === 'public' || l.kind === 'shed' || l.kind === 'shop') continue; const F = l.front, behind = (x, z) => !F || (x - F.x) * F.nx + (z - F.z) * F.nz < -.9, T = l.kind === 'home' ? themeOf(l) : null; l.theme = T?.[0] || l.kind;
    for(const g of [l.kind==='home'?l.gate:null,l.sideGate])if(g?.w.kind&&!d.street(g.x,g.z)){const p=foldedYardGate(g,wallBays.get(g.w)||[],(x,z)=>on(x,z,o)&&!d.street(x,z),ground,d.gateClear);if(p)items.push(['yard-gate',p.x,p.y,p.z,p.yaw,0xffffff,-1,0,1,1]);}
    /* where things can go: along the walls looking in, along the house looking out, and the open middle */
    const A = [], B = [], C = []; for (const w of edge.get(o) || []) { const ux = (w.x1 - w.x0) / w.L, uz = (w.z1 - w.z0) / w.L, mx = (w.x0 + w.x1) / 2, mz = (w.z0 + w.z1) / 2; let nx = -uz, nz = ux; if (!on(mx + nx * .9, mz + nz * .9, o)) { nx = -nx; nz = -nz; if (!on(mx + nx * .9, mz + nz * .9, o)) continue; } const k = Math.max(1, Math.round(w.L / 2.2)); for (let i = 0; i < k; i++) { const u = w.L * (i + .5) / k; A.push([w.x0 + ux * u, w.z0 + uz * u, nx, nz, behind(w.x0 + ux * u + nx, w.z0 + uz * u + nz)]); } }
    const p = l.b.p; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = (p[j] - p[i]) / 10, dz = (p[j + 1] - p[i + 1]) / 10, len = Math.hypot(dx, dz); if (len < 1.8) continue; const nx = dz * l.sign / len, nz = -dx * l.sign / len, k = Math.max(1, Math.round(len / 2.6)); for (let q = 0; q < k; q++) { const u = (q + .5) / k; B.push([p[i] / 10 + dx * u, p[i + 1] / 10 + dz * u, nx, nz, F ? nx * F.nx + nz * F.nz < .5 && behind(p[i] / 10 + dx * u + nx * 1.5, p[i + 1] / 10 + dz * u + nz * 1.5) : true]); } } for (const [x, z] of l.pts) C.push([x, z, 0, 0, behind(x, z)]);
    const mix = (L, e) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(h1(l.seed, e, i) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }; mix(A, 857); mix(B, 859); let tries = 0; const cap = l.land > 230 ? 380 : 150;
    const set = (name, back, order) => { const q = H[name] || d.deep?.[name]; if (!q) return false; for (const L of order) for (const a of L) { if (a[4] !== back) continue; if (++tries > cap) return false; const [w, dd] = q.size, mid = L === C, yaw = mid ? (F ? Math.atan2(-F.nx, -F.nz) + (h1(l.seed, 861) > .5 ? 0 : PI) : h1(l.seed, 861) * 6.28) : Math.atan2(a[2], a[3]), off = mid ? 0 : dd + (q.step ? .16 : .42), x = a[0] + (mid ? 0 : a[2] * off), z = a[1] + (mid ? 0 : a[3] * off); if (!inside(x, z, yaw, w, dd, o)) continue; const at = fits(x, z, yaw, w, dd, q.flat, 1); if (!at) continue; put(q, x, z, yaw, l.seed + tries, l.zone || 'suburb', at, o); return true; } return false; };
    let made = 0; const want = T ? Math.min(l.land > 420 ? 24 : l.land > 230 ? 18 : 9, 1 + Math.floor(l.land / 24)) : l.kind === 'works' ? Math.min(20, Math.floor(l.land / 55)) : Math.min(7, Math.floor(l.land / 60)), used = new Set();
    /* the patio first, so that the rest is set down round it */
    const area = { on: (x, z) => on(x, z, o), behind, room: (x, z, yaw, w, dd) => inside(x, z, yaw, w, dd, o) && !!fits(x, z, yaw, w, dd, 3, 1), plant: (m, x, z, yaw) => { if (!d.street(x, z)) items.push([m, x, ground(x, z), z, yaw, 0xffffff, -1, 0, 1, 1]); } }, deck = T && T[0] !== 'forgotten' && T[0] !== 'mechanic' ? patio(l, area) : null; l.strips = [];
    if (deck) l.strips.push(...terrace(l, deck, (name, x, z, yaw) => { const q = H[name]; if (!q || q.size[1] * 2 > deck.d + 1.2 || q.size[0] > deck.w + .3 || !inside(x, z, yaw, q.size[0], q.size[1], o)) return false; const at = fits(x, z, yaw, ...q.size, 1.4, 1); if (!at) return false; put(q, x, z, yaw, l.seed + 40, l.zone || 'suburb', at, o); used.add(name); made++; return true; }));
    const planted = T && T[0] !== 'forgotten' && T[0] !== 'mechanic', rim = () => (edge.get(o) || []).map(w => { let nx = -(w.z1 - w.z0) / w.L, nz = (w.x1 - w.x0) / w.L; if (!on((w.x0 + w.x1) / 2 + nx * .9, (w.z0 + w.z1) / 2 + nz * .9, o)) { nx = -nx; nz = -nz; } return { ...w, nx, nz }; });
    /* a big garden has its beds dug before anything else is put along the wall; a small one gets them where there is room left */
    if (planted && l.land > 150) l.strips.push(...beds(l, rim().filter((w, i) => h1(l.seed, i, 939) < .55), { ...area, claim: d.claim }));
    if (T) { for (const name of mix([...T[4]], 863)) if (set(name, true, [B, A, C])) { used.add(name); made++; break; }
      for (const name of mix([...T[5], ...(l.land > 170 ? THEMES[Math.floor(h1(l.seed, 865) * THEMES.length)][5] : []), ...(l.land > 420 ? THEMES[Math.floor(h1(l.seed, 866) * THEMES.length)][5] : [])], 867)) { if (made >= want || tries > cap) break; if (used.has(name)) continue; used.add(name); const q = H[name]; if (set(name, true, q.step || q.hide ? [A] : h1(l.seed, made, 869) < .4 ? [B, A, C] : [A, C, B])) made++; }
      let f = 0; for (const name of mix([...FRONT], 871)) { if (f >= (l.land > 120 ? 2 : 1)) break; if (set(name, false, [A, C])) f++; } made += f; }
    else { if (l.kind === 'works' && l.land > 420 && d.deep) { let big = 0; for (const name of mix(Object.keys(d.deep), 875)) { if (big >= Math.min(3, Math.floor(l.land / 420)) || tries > 300) break; if (set(name, true, [C]) || set(name, false, [C])) { big++; made++; } } tries = 0; }
      for (const name of mix(l.kind === 'works' ? [...WORKS, ...(want > 9 ? WORKS : [])] : [...COURT], 873)) { if (made >= want || tries > 150) break; if (H[name] && (set(name, true, [A, B, C]) || set(name, false, [A, C]))) made++; } }
    if (deck) l.strips.push(...stones(l, deck, area)); if (planted && l.land > 40) l.strips.push(...beds(l, rim(), area));
    if (l.kind === 'home' || l.kind === 'flat') dress(l, o, A, B, C);
    stats.things += made; if (l.land > 14 && l.kind !== 'works') stats.yards++; /* no lawn and no bare earth between a pavement and a shopfront: the middle of a town is paved from wall to wall */ l.ground = l.zone === 'centre' && !d.rural ? P : T ? (T[3] !== P && l.land < 58 && !d.rural && h1(l.seed, 889) < (T[3] === Y ? .85 : .6) ? P : T[3]) : l.kind === 'flat' ? (h1(l.seed, 875) > .5 ? G : P) : 0;
  }
  /* the alleys: bins, boxes and whatever else was put out the back, always with a way through; a fence across some of them, and washing or a fire escape overhead */
  for (const a of lanes) { if (++n % 4 === 0) yield; stats.lanes++; const w = a.w / 2, trade = lots[a.a - 1].kind !== 'home' && lots[a.b - 1].kind !== 'home'; let run = 0, side = h1(a.seed, 877) > .5 ? 1 : -1, fenced = false, k = 0; for (let i = 1; i < a.p.length; i++) { const [x0, z0] = a.p[i - 1], [x1, z1] = a.p[i], L = Math.hypot(x1 - x0, z1 - z0); if (L < 1) continue; const ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let u = 1.2; u < L - .6; u += 2.1 + h1(a.seed, k, 879) * 2.2) { k++; run += 2; const r = h1(a.seed, k, 881), x = x0 + ux * u, z = z0 + uz * u;
      if (!fenced && a.L > 13 && run > a.L * .4 && h1(a.seed, 883) < .55) { fenced = true; const Lw = Math.min(5.4, a.w + .5); d.wall('clearfence', x, z, Math.atan2(-ux, -uz) + 0, Lw, 3, 0xffffff); continue; }
      side = -side; const nx = -uz * side, nz = ux * side; let D = .3; while (D < 3.4 && !(hard[Math.floor(z + nz * D) * N + Math.floor(x + nx * D)] === 3)) D += .2; if (D > 3.3) continue; const face = Math.atan2(-nx, -nz), at = (m, back, yaw = face, y = 0) => { const X = x + nx * (D - back), Z = z + nz * (D - back); if (!d.street(X, Z)) items.push([m, X, ground(X, Z) + y, Z, yaw, 0xffffff, -1, 0, 1, 1]); };
      const big = a.w > 3; if (r < .16 && big && trade) at('dumpster', .62); else if (r < .3) at('wheelie-bin', .4); else if (r < .42) at('cartons', .4); else if (r < .5) at('sa-stacked-crates', .35); else if (r < .57) at('mattress', .3); else if (r < .63) at('oldfridge', .42); else if (r < .72) at('wallstep', .5); else if (r < .8 && trade) at('aircon', .05); else if (r < .87 && big && lots[a.a - 1].b.h > 6.5 && lots[a.b - 1].b.h > 6.5) at('fireescape', 0); else if (r < .93) at('prepaid-meter-cabinet', .22); else at('street.wheelie-bin', .4); stats.things++; } } }
  return stats;
}
/* what the ground of a yard is made of: every two metres of the surface map that belongs to somebody. at(o) gives the lot's ground, or 0 to leave it. */
export function groundOf(S, x, z) { const o = S.own[Math.floor(z) * S.N + Math.floor(x)]; return o && S.hard[Math.floor(z) * S.N + Math.floor(x)] !== 3 ? S.lots[o - 1].ground || 0 : 0; }
/* the way from the gate to the front door, and from the drive to the house: [[x, z], ...], width */
export function paths(S) { const out = []; for (const l of S.lots) { if (l.strips) out.push(...l.strips); if (!l.gate || !l.door || l.kind === 'shop') continue; const g = l.gate, D = l.door, a = [D.x + D.nx * .1, D.z + D.nz * .1], b = [D.x + D.nx * 1.4, D.z + D.nz * 1.4], c = [g.x, g.z]; if (Math.hypot(a[0] - c[0], a[1] - c[1]) > 24) continue; out.push({ p: [a, b, c], w: .62, tone: Math.floor(h1(l.seed, 885) * 4) }); } for (const l of S.lots) if (l.way) { const { x, z, e, r, start = 0 } = l.way, long = Math.min(r, 9); if (l.kind === 'home' ? h1(l.seed, 887) < .72 : r > 5.4 && h1(l.seed, 887) < .5) l.parked = [x + e[0] * Math.max(2.5, long - 2.6), z + e[1] * Math.max(2.5, long - 2.6), Math.atan2(e[0], e[1]) + (h1(l.seed, 889) < .3 ? Math.PI : 0), r]; out.push({ p: [[x + e[0] * start, z + e[1] * start], [x + e[0] * long, z + e[1] * long]], w: 1.4, tone: 4, driveway: true }); } return out; }
