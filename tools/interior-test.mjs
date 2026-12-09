// Interior compiler test (node, pure). Run: node tools/interior-test.mjs
import { compileInterior, reachable, PROGRAMS, DOOR_W } from '../src/core/city/interior.js';
let fail = 0; const say = (n, ok, x = '') => { console.log((ok ? '  ok   ' : '  FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fail++; };
const cases = []; for (const p of Object.keys(PROGRAMS)) for (const [w, d, fl] of [[8, 6, 1], [12, 9, 2], [16, 12, 3], [6, 5, 2], [20, 14, 4]]) for (const seed of [1, 2, 3]) cases.push({ w, d, floors: fl, purpose: p, seed });
let unreachable = 0, noEntrance = 0, overlap = 0, stairsMissing = 0, errors = 0, total = 0;
for (const c of cases) {
  const b = compileInterior(c); total++; if (b.error) { errors++; continue; }
  const seen = reachable(b.graph); if (b.graph.nodes.some(n => !seen.has(n))) unreachable++;
  if (!b.floors[0].entrance) noEntrance++;
  for (const f of b.floors) { for (let i = 0; i < f.rooms.length; i++) for (let j = i + 1; j < f.rooms.length; j++) { const a = f.rooms[i], q = f.rooms[j]; if (Math.min(a.x + a.w, q.x + q.w) - Math.max(a.x, q.x) > 1e-6 && Math.min(a.z + a.d, q.z + q.d) - Math.max(a.z, q.z) > 1e-6) overlap++; }
  }
  if (c.floors > 1 && c.w >= 8 && c.d >= 8 && b.stats.stairs < c.floors - 1 + 0 && b.stats.stairs === 0) stairsMissing++;
}
say(`all ${total} generated buildings: every room reachable from the street`, unreachable === 0, 'unreachable: ' + unreachable);
say('every building has a street entrance', noEntrance === 0);
say('no two rooms on a floor overlap', overlap === 0);
say('multi-floor buildings of 8 x 8 m or more get stairs', stairsMissing === 0);
say('only too-small footprints are refused', errors === cases.filter(c => c.w < 4 || c.d < 4).length, 'refused ' + errors);
const cafe = compileInterior({ w: 12, d: 9, floors: 1, purpose: 'cafe', seed: 1 }), flat = compileInterior({ w: 12, d: 9, floors: 1, purpose: 'apartment', seed: 1 });
const kinds = b => new Set(b.floors.flatMap(f => f.rooms.map(r => r.kind))); say('a cafe is not an apartment (different room programs)', [...kinds(cafe)].some(k => ['counter', 'seating', 'kitchen'].includes(k)) && ![...kinds(flat)].includes('counter'), [...kinds(cafe)].join(',') + ' | ' + [...kinds(flat)].join(','));
const a = JSON.stringify(compileInterior({ w: 10, d: 8, floors: 2, purpose: 'house', seed: 7 })), b2 = JSON.stringify(compileInterior({ w: 10, d: 8, floors: 2, purpose: 'house', seed: 7 })); say('deterministic from the seed', a === b2);
const h = compileInterior({ w: 12, d: 9, floors: 2, purpose: 'house', seed: 4 }); say('wall boxes have door gaps (door positions are not covered)', h.floors[0].doors.every(dr => !h.floors[0].walls.some(wl => dr.dir === 'z' ? Math.abs(wl.z - dr.at) < 0.01 && Math.abs(dr.pos - wl.x) < wl.w / 2 : Math.abs(wl.x - dr.at) < 0.01 && Math.abs(dr.pos - wl.z) < wl.d / 2)));
console.log(fail ? 'interior-test: ' + fail + ' failed' : 'interior-test: ok'); process.exit(fail ? 1 : 0);
