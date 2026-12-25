// Interior layouts test (node, pure). Run: node tools/interiors-test.mjs
// Every enterable kind, at several sizes and seeds: builds, keeps the doorway lane clear, and the layouts really differ between seeds.
import { genEnterable } from '../src/core/districtgen.js';
let fail = 0; const say = (n, ok, x = '') => { console.log((ok ? '  ok   ' : '  FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fail++; };
const kinds = ['home', 'flats', 'office', 'warehouse', 'shop', 'salon', 'restaurant', 'cafe'];
let built = 0, nan = 0, blocked = 0, outside = 0; const sigs = {};
for (const kind of kinds) for (const [w, d, h] of [[8, 11, 6.6], [10, 14, 7], [14, 18, 10], [20, 24, 13]]) for (let seed = 1; seed <= 24; seed++) {
  const g = genEnterable({ w, d, h, seed, kind }); built++;
  const [f0, f1] = g.furniture, list = g.S.list;
  for (const b of list) if (![b.x, b.y, b.z, b.w, b.h, b.d].every(Number.isFinite)) nan++;
  for (let i = f0; i < f1; i++) { const b = list[i]; if (!b.solid || b.y > 1.8 || b.y + b.h < 0.3 || b.y > 0.5) continue; if (Math.abs(b.x) - b.w / 2 < 0.85 && b.z + b.d / 2 > d / 2 - 1.8 && b.z - b.d / 2 < d / 2 - 0.35) blocked++; }
  for (let i = f0; i < f1; i++) { const b = list[i]; if (Math.abs(b.x) + b.w / 2 > w / 2 + 0.01 || Math.abs(b.z) + b.d / 2 > d / 2 + 0.01) outside++; }
  (sigs[kind] ||= new Set()).add(w + 'x' + d + ':' + list.slice(f0, f1).map(b => [b.x, b.z, b.mat].join()).join('|').length);
}
say(`${built} interiors build with finite boxes`, nan === 0, 'bad ' + nan);
say('the lane in front of the street door stays clear in every layout', blocked === 0, 'blocked ' + blocked);
say('no furniture pokes through the walls', outside === 0, 'outside ' + outside);
for (const k of kinds) say(`${k}: seeds give different layouts`, sigs[k].size >= 8, sigs[k].size + ' distinct in 96');
const rec = genEnterable({ w: 14, d: 18, h: 10, seed: 3, kind: 'office' }), has = (g, m) => g.S.list.slice(g.furniture[0], g.furniture[1]).some(b => b.mat === m);
say('offices open onto a reception desk with a board and a waiting sofa', rec.S.list.slice(rec.furniture[0], rec.furniture[1]).filter(b => b.mat === 'signBlack').length >= 2 && has(rec, 'dark'));
const flats = genEnterable({ w: 14, d: 18, h: 10, seed: 3, kind: 'flats' }); say('flats get a lobby with post boxes', has(flats, 'metal'));
const homeLayouts = new Set(); for (let s = 1; s <= 40; s++) { const g = genEnterable({ w: 12, d: 16, h: 6.6, seed: s, kind: 'home' }); homeLayouts.add(['rug', 'book', 'duvet', 'linen', 'tableCloth', 'ceramic'].filter(m => has(g, m)).join()); }
say('houses draw from several room sets (study, dining, lounge, nursery, bedroom…)', homeLayouts.size >= 5, homeLayouts.size + ' sets');
// shops are stocked from front to back, on both sides of the door, and the goods stand outside the shelving's own solid box line
{ let bare = 0, west = 0, n = 0; for (const goods of ['food', 'clothes', 'tools', 'chemist']) for (const [w, d] of [[14, 16], [20, 24]]) for (let seed = 1; seed <= 6; seed++) { const g = genEnterable({ w, d, h: 7, seed, kind: 'shop', goods }), L = g.S.list.slice(...g.furniture).filter(b => b.solid && b.y < 1.5 && b.y + b.h > .7); n++; for (let z = -d / 2 + 3; z < d / 2 - 5; z += 3) if (!L.some(b => Math.abs(b.z - z) < 2.6)) bare++; if (w > 15 && !L.some(b => b.x < -1.2)) west++; }
  say('shops are stocked to their full depth', bare === 0, bare + ' bare strips in ' + n); say('and on both sides of the door', west === 0, west + ' one-sided'); }
console.log(fail ? 'interiors-test: ' + fail + ' failed' : 'interiors-test: ok'); process.exit(fail ? 1 : 0);
