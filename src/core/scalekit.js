// Real-world scale standards for Core. One table says how big things should be in metres; everything else (model.add, model.import, scale.check, scale.fix,
// the prefab audit) reads it. Sizes are [min, max] of the HEIGHT (Y) unless a `len` range (longest horizontal side) is given. `typ` is the value used when a model is
// rescaled to "a normal one". This is a plausibility check, not a measurement of truth: it flags things that are 3x too big or 10x too small, not a 5 cm difference.
export const KINDS = {
  character: { h: [1.5, 2.1], typ: 1.7, words: ['character', 'person', 'human', 'npc', 'man', 'woman', 'avatar', 'player', 'brawler'] },
  door: { h: [1.9, 2.4], typ: 2.05, w: [0.7, 1.3], words: ['door', 'doorway'] },
  window: { h: [0.6, 2.2], typ: 1.2, words: ['window'] },
  chair: { h: [0.7, 1.15], typ: 0.9, words: ['chair'] },
  stool: { h: [0.4, 0.85], typ: 0.65, words: ['stool'] },
  armchair: { h: [0.7, 1.2], typ: 0.85, words: ['armchair', 'recliner'] },
  sofa: { h: [0.65, 1.1], typ: 0.85, len: [1.3, 3.2], words: ['sofa', 'couch', 'loveseat'] },
  table: { h: [0.6, 0.85], typ: 0.75, words: ['table', 'dining'] },
  coffeetable: { h: [0.28, 0.55], typ: 0.42, words: ['coffeetable', 'sidetable', 'nightstand'] },
  desk: { h: [0.68, 0.8], typ: 0.75, words: ['desk'] },
  bed: { h: [0.3, 1.3], typ: 0.55, len: [1.8, 2.3], words: ['bed'] },
  wardrobe: { h: [1.6, 2.5], typ: 2.0, words: ['wardrobe', 'closet'] },
  bookshelf: { h: [0.9, 2.4], typ: 1.8, words: ['bookshelf', 'bookcase'] },
  dresser: { h: [0.7, 1.3], typ: 0.9, words: ['dresser', 'cabinet', 'drawer', 'sideboard'] },
  fridge: { h: [1.3, 2.1], typ: 1.8, words: ['fridge', 'refrigerator'] },
  counter: { h: [0.8, 1.1], typ: 0.9, words: ['counter', 'stove', 'oven', 'cooker', 'kitchen', 'sink', 'washer', 'dishwasher'] },
  toilet: { h: [0.35, 0.85], typ: 0.4, words: ['toilet'] },
  bath: { h: [0.45, 0.65], typ: 0.55, len: [1.4, 2.0], words: ['bath'] },
  lamp: { h: [0.25, 2.0], typ: 1.6, words: ['lamp', 'floorlamp'] },
  plant: { h: [0.2, 2.5], typ: 1.0, words: ['plant', 'potted'] },
  rug: { h: [0.005, 0.05], typ: 0.02, len: [1, 4.5], words: ['rug', 'carpet'] },
  tv: { h: [0.3, 1.0], typ: 0.65, len: [0.5, 2.0], words: ['tv', 'television', 'monitor'] },
  car: { h: [1.2, 2.1], typ: 1.5, len: [3.2, 5.6], words: ['car', 'sedan', 'hatchback', 'coupe', 'suv', 'taxi', 'generic'] },
  truck: { h: [2.0, 4.2], typ: 3.0, len: [5, 13], words: ['truck', 'lorry', 'bus', 'van'] },
  bicycle: { h: [0.9, 1.3], typ: 1.05, len: [1.5, 2.1], words: ['bicycle', 'bike'] },
  tree: { h: [2, 35], typ: 8, words: ['tree', 'palm'] },
  rock: { h: [0.1, 6], typ: 0.8, words: ['rock', 'boulder', 'stone'] },
  crate: { h: [0.3, 1.3], typ: 0.8, words: ['crate', 'barrel', 'bin'] },
  bench: { h: [0.7, 1.1], typ: 0.8, len: [1.0, 2.2], words: ['bench'] },
  bollard: { h: [0.5, 1.2], typ: 0.9, words: ['bollard'] },
  streetlight: { h: [3, 9], typ: 5, words: ['lamppost', 'streetlight', 'lightpost'] },
  house: { h: [2.4, 14], typ: 6, words: ['house', 'building', 'garage', 'shop', 'cabin'] },
  wall: { h: [2.0, 3.6], typ: 2.7, words: ['wall'] },
  drone: { h: [0.2, 2.0], typ: 0.9, words: ['drone'] },
  lowwall: { h: [0.3, 1.4], typ: 0.8, words: ['lowwall'] },
  roadtile: { h: [0.01, 8], typ: 0.2, len: [3, 12], words: ['roadtile'] },
  treetile: { h: [1.5, 12], typ: 4, len: [3, 12], words: ['treetile'] },
  pickup: { h: [0.1, 1.2], typ: 0.4, words: ['pickup', 'coin', 'ammo'] },
  product: { h: [0.03, 0.5], typ: 0.18, words: ['product', 'can', 'bottle'] },
  tvstand: { h: [0.3, 0.75], typ: 0.5, words: ['tvstand'] },
  wallshelf: { h: [0.02, 0.5], typ: 0.04, len: [0.4, 2.0], words: ['wallshelf'] },
  picture: { h: [0.15, 1.6], typ: 0.45, words: ['picture', 'painting', 'poster', 'mirror'] },
  weapon: { h: [0.03, 1.3], typ: 0.3, len: [0.1, 2.0], words: ['weapon', 'gun', 'pistol', 'rifle', 'blaster', 'shotgun', 'repeater'] },
};
export const kindNames = () => Object.keys(KINDS);
// pick a kind from an id, name, tags and category. Matching is by whole words, id first and the LAST word of the id first ("furniture.table.round" is a table), then the name, tags, category.
const plural = w => w.replace(/(ies)$/, 'y').replace(/s$/, '');
export function kindOf(m) {
  if (m.kind && KINDS[m.kind]) return m.kind;
  if (m.kind === 'none') return null;   // a model that no row of the table describes (a finish arch, a toy)
  const words = s => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(plural);
  const idx = {}; for (const [k, d] of Object.entries(KINDS)) for (const w of d.words) for (const x of w.split('.')) { (idx[plural(x)] = idx[plural(x)] || []).push(k); }
  const hit = ws => { for (let i = ws.length - 1; i >= 0; i--) { const k = idx[ws[i]]; if (k) return k[0]; } return null; };
  return hit(words(m.id)) || hit(words(m.name)) || hit(words((m.tags || []).join(' '))) || hit(words(m.category));
}
// size = [w,h,d] in metres. Returns {ok, kind, issues:[], factor, expected}. factor multiplies the size to reach a typical one.
export function check(kind, size) {
  const d = KINDS[kind]; if (!d) return { ok: true, kind: null, issues: [], factor: 1, expected: null };
  const [w, h, dd] = size, long = Math.max(w, dd), issues = []; let factor = 1;
  if (d.len && (long < d.len[0] * 0.8 || long > d.len[1] * 1.25)) { issues.push(`longest side ${long.toFixed(2)} m, expected ${d.len[0]} to ${d.len[1]} m`); factor = ((d.len[0] + d.len[1]) / 2) / long; }
  else if (h < d.h[0] * 0.8 || h > d.h[1] * 1.25) { issues.push(`height ${h.toFixed(2)} m, expected ${d.h[0]} to ${d.h[1]} m`); factor = d.typ / Math.max(h, 1e-4); }
  return { ok: !issues.length, kind, issues, factor: +factor.toFixed(4), expected: { height: d.h, typical: d.typ, ...(d.len ? { longest: d.len } : {}), ...(d.w ? { width: d.w } : {}) } };
}
// A model with no scale information: a mesh authored in centimetres or millimetres shows up 100x or 1000x too large. Returns a factor to metres.
export function guessUnit(size, kind) {
  const h = Math.max(size[1], 1e-6), long = Math.max(...size), d = KINDS[kind];
  if (d) { for (const f of [1, 0.01, 0.001, 0.0254, 10, 100, 0.1]) { const k = h * f; if (k >= d.h[0] * 0.8 && k <= d.h[1] * 1.25) return f; } }
  if (long > 3000) return 0.001; if (long > 60 && kind !== 'tree' && kind !== 'house') return 0.01; return 1;
}
