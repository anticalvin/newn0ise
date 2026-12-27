// Street scenes: every model exists, scenes keep to their size, and a planned tile leaves roads, paths, water and buildings clear.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCENES, LOTS, YARDS, HOMES, ZONES, PLACES, wanted, zones, pick, elsewhere } from '../projects/templates/open-world/scenes.js';
import { MORE, make } from '../projects/templates/open-world/kitmore.js';
import { layout, weld, Kit, firm } from '../projects/templates/open-world/stage.js';
import { rasterizeTile, SURF, CELL } from '../projects/templates/open-world/surface.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
import { menu } from '../projects/templates/open-world/daily-rules.js';
import { stock } from '../projects/templates/open-world/goods.js';
import { LABEL, GAME, ring, haul, scrapPrice, patience } from '../projects/templates/open-world/errands.js';
import { GOODS } from '../projects/templates/open-world/goods.js';
import { split } from '../projects/templates/open-world/debris.js';
const K = JSON.parse(fs.readFileSync('data/world/za/kit.json')), all = [...Object.values(SCENES), ...Object.values(LOTS), ...Object.values(YARDS), ...Object.values(HOMES)], load = (r, k) => JSON.parse(fs.readFileSync(`data/world/za/${r}/t_${k}.json`));
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
function planned(r, k) { const d = load(r, k), hf = new HeightField(d), S = rasterizeTile(d, 1000), cls = (x, z) => S.g[Math.floor(z / CELL) * S.n + Math.floor(x / CELL)]; return { d, cls, L: run(layout(d, r, (x, z) => hf.at(x, z), cls, () => true)) }; }

test('every model a scene asks for exists', () => { for (const m of wanted()) assert.ok(K.models[m] || MORE.includes(m) || /^boards:[\d.]+:[\d.]+:[012]$/.test(m), m); });
test('the extra models are small, stand on the ground and have sane colours', () => { for (const m of MORE) { const g = make(m); assert.ok(g.i.length / 3 < 1800, m + ' ' + g.i.length / 3); assert.ok(/^(picture|wallpots|wallline|dish|downpipe-up)/.test(m) || g.b[1] > -.2 && g.b[1] < .1, m + ' stands at ' + g.b[1].toFixed(2)); assert.ok(g.p.every(Number.isFinite), m); } });
test('people and things stay on the plot, and nobody stands inside anything solid', () => { for (const q of all) { for (const p of q.parts) assert.ok(Math.abs(p[1]) <= q.size[0] + .6 && Math.abs(p[2]) <= q.size[1] + .6, `${q.name}: ${p[0]} at ${p[1]}, ${p[2]}`); for (const p of q.people) assert.ok(Math.abs(p[0]) <= q.size[0] + 1.2 && Math.abs(p[1]) <= q.size[1] + 1.2, `${q.name}: person at ${p}`); for (const z in q.zones) assert.ok(ZONES.includes(z), z); } });
test('everything for sale is something the game knows how to sell', () => { for (const q of all) if (q.buy) assert.ok(menu(q.buy[0], 'WC') || stock(q.buy[0]), q.name + ' ' + q.buy[0]); });
test('places are told apart by the size and spacing of their homes', () => {
  const at = (x, z) => zones(load('capetown', `${Math.floor(x / 1000)}_${Math.floor(z / 1000)}`))(((x % 1000) + 1000) % 1000, ((z % 1000) + 1000) % 1000)?.zone;
  assert.equal(at(8542, 6811), 'kasi', 'Langa'); assert.equal(at(3090, 3281), 'industrial', 'Paarden Eiland'); assert.equal(at(-1416, 4392), 'centre', 'the city'); for (const [x, z] of [[-4842, 7920], [-4700, 7800]]) assert.notEqual(at(x, z), 'kasi', 'Camps Bay');
});
test('nothing of a township anywhere in Camps Bay, Clifton or Sea Point', () => { for (const k of ['-5_7', '-5_6', '-4_3', '-5_4']) { let d; try { d = load('capetown', k); } catch { continue; } const at = zones(d, 'capetown'); for (let x = 25; x < 1000; x += 50) for (let z = 25; z < 1000; z += 50) assert.notEqual(at(x, z)?.zone, 'kasi', k + ' ' + x + ',' + z); } });
for (const [r, k, few] of [['capetown', '3_3', 60], ['capetown', '8_6', 120], ['capetown', '-1_4', 60], ['capetown', '2_-9', 20], ['johannesburg', '0_0', 30], ['durban', '0_0', 20]]) test(`${r} ${k}: full, and clear of roads, paths, water and buildings`, () => {
  const { cls, L } = planned(r, k); assert.ok(L.trees.length && L.trees.every(q => q[3] >= 0 && q[3] < 7), 'trees'); assert.ok(L.spots.length >= few, L.spots.length + ' scenes'); let bad = 0; for (const [m, x, , z, , , , wall, , yard] of L.items) { const c = cls(x, z); /* yards are measured by the metre in lots-test.mjs */ if (c === SURF.ROAD || c === SURF.BUILDING && !yard || c === SURF.WATER || c === SURF.PATH) { bad++; if (bad < 4) console.log(m, x | 0, z | 0, c, wall); } } assert.equal(bad, 0);
  for (let i = 0; i < L.spots.length; i++) for (let j = i + 1; j < L.spots.length; j++) { const a = L.spots[i], b = L.spots[j]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > Math.min(...a.q.size) * .9, a.q.name + ' on ' + b.q.name); }
  assert.deepEqual(planned(r, k).L.items.length, L.items.length, 'the same every visit');
});
test('many things weld into one mesh and one can be found in it again', () => { const kit = new Kit(''); const { g, from } = weld(kit, [['cone', 1, 0, 2, 0, 0xffffff], ['skip', 5, 0, 2, 1, 0xff0000]], false, 0, 0); assert.equal(from.length, 3); assert.equal(from[2], g.attributes.position.count); assert.equal(g.attributes.color.normalized, true); });

test('every action a scene offers is one the game can carry out', () => { for (const q of all) if (q.do) assert.ok(LABEL[q.do], q.name + ' ' + q.do); });
test('the timing ring runs empty to full and back, and every game can be won', () => { for (const k in GAME) { const [n, v, need] = GAME[k]; let best = 0, open = 0; for (let t = 0; t < 4; t += .01) { const r = ring(t, v); assert.ok(r >= 0 && r <= 1); best = Math.max(best, r); if (r >= need) open++; } assert.ok(best > need && open > 20, k); assert.ok(n > 1); } });
test('a bin is not a bank, and a container is worth more than a bin', () => { let bin = 0, box = 0, none = 0; const worth = h => h.cash + h.goods.reduce((a, d) => a + scrapPrice({ def: d, cond: 2 }), 0); for (let s = 1; s < 400; s++) { const a = haul(s * 71, 3, 'search'), b = haul(s * 71, 3, 'crack'); for (const d of [...a.goods, ...b.goods]) assert.ok(GOODS[d], d); if (!a.cash && !a.goods.length) none++; bin += worth(a); box += worth(b); } assert.ok(none > 100 && none < 220, none + ' empty'); assert.ok(bin / 400 < 60, 'bin ' + bin / 400); assert.ok(box > bin * 4, box + ' ' + bin); });
test('people in a camp ask first, and most of them never do more than that', () => { let bad = 0; for (let s = 1; s < 300; s++) { assert.equal(patience(10, s), 0); assert.equal(patience(30, s), 1); assert.equal(patience(60, s), 2); if (patience(200, s) === 3) bad++; } assert.ok(bad > 60 && bad < 150, bad); });

test('a thing breaks into its own parts, and no triangle is lost', () => { for (const m of ['tyres', 'cone', 'barrier', 'goal', 'speaker', 'hedge']) { const g = make(m), P = split(g, 6); assert.ok(P.length > 1 && P.length <= 6, m + ' ' + P.length); assert.equal(P.reduce((a, q) => a + q.p.length, 0), g.i.length * 3, m); for (const q of P) assert.ok(q.half.every(h => h >= 0 && h < 8) && q.p.every(Number.isFinite), m); assert.equal(split(g, 1).length, 1); } });

test('nothing stands within reach of a train, and railway land gets railway things', () => { const d = { ...load('capetown', '2_4') }; const p = []; for (let i = 0; i <= 40; i++) p.push(i * 250, 5000 + Math.round(Math.sin(i / 6) * 400)); d.rails = [{ p }]; const hf = new HeightField(d), S = rasterizeTile(d, 1000), L = run(layout(d, 'capetown', (x, z) => hf.at(x, z), (x, z) => S.g[Math.floor(z / CELL) * S.n + Math.floor(x / CELL)], () => true)); let near = 1e9; for (const q of L.items) if (!q[7]) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2] / 10, az = p[i - 1] / 10, bx = p[i] / 10, bz = p[i + 1] / 10, u = Math.max(0, Math.min(1, ((q[1] - ax) * (bx - ax) + (q[3] - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); near = Math.min(near, Math.hypot(ax + (bx - ax) * u - q[1], az + (bz - az) * u - q[3])); } assert.ok(near > 3, 'a thing stands ' + near.toFixed(1) + ' m from the track'); assert.ok(L.spots.some(s => s.zone === 'rail')); });

test('houses have back yards: against the house, away from the street, and many kinds of them', () => {
  for (const [r, k, few] of [['capetown', '2_-9', 60], ['johannesburg', '4_-5', 20], ['capetown', '8_6', 40]]) { let L; try { L = planned(r, k); } catch (e) { if (e.code === 'ENOENT') continue; throw e; } const yards = L.L.spots.filter(s => s.q.home), kinds = new Set(yards.map(s => s.q.name)); assert.ok(yards.length >= few, `${r} ${k}: ${yards.length} back yards`); assert.ok(kinds.size >= 5, [...kinds].join());
    for (const s of yards) { const d = s.q.size[1] + 1.2, x = s.x - Math.sin(s.yaw) * d, z = s.z - Math.cos(s.yaw) * d; assert.equal(L.cls(x, z) === SURF.ROAD, false, s.q.name + ' backs on to a road'); } }
});
test('ranks stand on concrete and braais on bare earth, and laying it never touches a road, a wall or water', async () => {
  const { SURF, SurfaceMap } = await import('../projects/templates/open-world/surface.js'), M = new SurfaceMap(1000), n = 500, g = new Uint8Array(n * n); g[100 * n + 100] = SURF.ROAD; g[101 * n + 100] = SURF.BUILDING; g[100 * n + 101] = SURF.WATER; g[101 * n + 101] = SURF.GREEN; M.tiles.set('0_0', { n, g, ox: 0, oz: 0, rural: false });
  assert.equal(M.pave('9_9', 0, 0, 0, 5, 5, SURF.APRON), false); assert.equal(M.pave('0_0', 202, 202, .6, 12, 7, SURF.APRON), true); assert.equal(g[100 * n + 100], SURF.ROAD); assert.equal(g[101 * n + 100], SURF.BUILDING); assert.equal(g[100 * n + 101], SURF.WATER); assert.equal(g[101 * n + 101], SURF.APRON);
  const cells = g.reduce((a, c) => a + (c === SURF.APRON), 0); assert.ok(Math.abs(cells * 4 - 24 * 14) < 40, 'the area of the plot, not of its square: ' + cells * 4); assert.ok(!M.vegetationOk(202, 206, .3), 'nothing grows through it'); assert.equal(M.pave('0_0', 202, 202, .6, 12, 7, SURF.APRON), false, 'laying it twice changes nothing');
  M.pave('0_0', 600, 600, 0, 6, 5, SURF.YARD); const px = M.groundPixels('0_0').data, at = (x, z) => [...px.slice((Math.floor(z / 2) * n + Math.floor(x / 2)) * 4).slice(0, 3)]; assert.deepEqual(at(600, 600), [0, 255, 0]); assert.deepEqual(at(202, 206), [255, 0, 255]);
});
test('you can walk into the spaza by its door, round the freezer, and nowhere else', async () => {
  const { ROOM } = await import('../projects/templates/open-world/stage.js'), walls = ROOM['short-left-spaza'], hit = (x, z) => walls.some(([a, b, X, Z, h, y = 0]) => y < 1.7 && Math.abs(x - a) < X + .28 && Math.abs(z - b) < Z + .28), way = pts => { for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 40; k++) { const u = k / 40; if (hit(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u)) return false; } return true; };
  assert.ok(way([[2.24, 3.6], [2.05, 1.2], [1.8, -1.9], [-.8, -2]]), 'from the street to the fridges'); for (let x = -3; x <= 3; x += .1) if (Math.abs(x - 2.24) > .3) assert.ok(!way([[x, 3.6], [x, 1.2]]), 'through the wall at ' + x.toFixed(1));
  const [x, z] = SCENES.shortleft.people[0]; assert.ok(!hit(x, z), 'the keeper stands clear');
});
test('a scene of one city stays there', () => { for (const [r, k] of [['capetown', '-1_4'], ['johannesburg', '0_0'], ['durban', '0_0']]) { const l = planned(r, k).L.spots.filter(s => s.q.city); assert.ok(l.length > 8, r + ' ' + l.length); for (const s of l) assert.equal(s.q.city, r, s.q.name); } });
test('parks, harbours and provinces get their own things, and nobody else\'s', () => {
  const flat = () => 20, base = { tx: 1, tz: 1, roads: [{ id: 1, c: 'residential', p: [0, 5000, 10000, 5000] }], buildings: Array.from({ length: 12 }, (_, i) => ({ id: i + 1, k: 'house', h: 4, p: [i * 800 + 100, 4300, i * 800 + 200, 4300, i * 800 + 200, 4400, i * 800 + 100, 4400] })), areas: [{ k: 'park', p: [0, 5100, 10000, 5100, 10000, 7500, 0, 7500] }], pois: [] };
  const go = (d, region) => { const S = rasterizeTile(d, 1000); return run(layout(d, region, flat, (x, z) => S.g[Math.floor(z / CELL) * S.n + Math.floor(x / CELL)], () => true)).spots.map(s => s.q.name); };
  const park = go(base, 'capetown'), zone = zones(base, 'capetown'); assert.equal(zone(500, 600)?.zone, 'park'); assert.ok(['playtown', 'outdoorgym', 'lapa', 'parkgate', 'kickgoals', 'fynbosbed'].filter(n => park.includes(n)).length >= 3, park.join()); assert.ok(!go(base, 'durban').includes('fynbosbed'));
  assert.equal(zones({ ...base, buildings: [] }, 'capetown')(500, 600), null, 'a park with no homes near it is a reserve');
  const dock = go({ ...base, areas: [], docks: [[500, 520, 300]] }, 'capetown'); assert.ok(dock.filter(n => ['quayedge', 'catchsort', 'netmending', 'fishsale', 'washbench', 'boatyard'].includes(n)).length > 5, dock.join());
  const towns = Object.values(LOTS).filter(q => q.prov); assert.ok(towns.length >= 5); for (const q of towns) { assert.ok(elsewhere(q, 'capetown', 'WC'), q.name); assert.ok(!elsewhere(q, null, q.prov[0]), q.name); } assert.ok(elsewhere(LOTS.farmstore, null, 'WC'));
});
test('hardly anybody sits in the middle of nothing', async () => {
  const { lonely } = await import('../projects/templates/open-world/stage.js'); let all = 0, lone = 0;
  for (const [r, k] of [['capetown', '1_5'], ['johannesburg', '0_0'], ['durban', '0_0']]) { const { cls, L } = planned(r, k), near = (x, z) => { for (let a = 0; a < 6.28; a += .785) for (const d of [4, 8, 12]) if (cls(x + Math.sin(a) * d, z + Math.cos(a) * d) === 7) return true; return false; }, s = L.spots.filter(q => !q.home), n = lonely(s, near).length, p = s.filter(q => (q.q.people || []).length).length; all += p; lone += n; }
  assert.ok(all > 100, String(all)); assert.ok(lone / all < .05, lone + ' of ' + all);
});
test('a level building on a slope stands on something', async () => { const { footing, plinth } = await import('../projects/templates/open-world/stage.js'); const b = [-3, 0, -2, 3, 3, 2], q = ['x', 10, 5, 20, .4, 0xffffff, 1, 0]; assert.equal(footing(q, b, () => 5), null, 'flat ground needs none'); const p = footing(q, b, x => 5 - (x - 7) * .05); assert.ok(p && /^plinth:6:4$/.test(p[0]) && Math.abs(p[2] - 5.015) < 1e-9); assert.equal(footing(q, [-.4, 0, -.4, .4, 2, .4], () => 4), null, 'a post needs none'); const g = plinth(6, 4); assert.ok(g.b[4] === 0 && g.b[1] === -1.5 && g.c.length === g.p.length); });
test('no garden wall crosses the pavement, and one along its back edge stays', async () => { const { acrossPavement } = await import('../projects/templates/open-world/stage.js'); const cls = (x, z) => z < 0 ? 6 : z < 2.4 ? 4 : 1; assert.equal(acrossPavement(cls, 10, 1.2, Math.PI / 2, 2), true); assert.equal(acrossPavement(cls, 10, 2.3, 0, 2), false); assert.equal(acrossPavement(cls, 10, 4, Math.PI / 2, 2), false); });
test('public buildings: nobody and nothing stands in a wall, the door is reachable and the room is furnished', () => {
  for (const [name, model] of PLACES) {
    const q = LOTS[name], m = K.models[model], at = q.parts[0][2], wall = (x, z, r) => m.k.find(([a, b, w, d]) => Math.abs(x - a) < w + r && Math.abs(z - at - b) < d + r); assert.equal(q.parts[0][0], model); assert.ok(m.k.length, model + ' has no walls');
    for (const p of q.people) assert.ok(!wall(p[0], p[1], .1), `${name}: ${p} stands in a wall`); for (const p of q.parts.slice(1)) if (!/^boards|^picture|^rug/.test(p[0])) assert.ok(!wall(p[1], p[2], .02), `${name}: ${p[0]} at ${p[1].toFixed(2)}, ${p[2].toFixed(2)} is in a wall`);
    if (!m.r) continue; assert.ok(q.parts.length > 12 && q.people.length > 6, name + ' is empty'); const front = at + m.b[5] + .8, room = at + m.r[1], step = .2, seen = new Set(), l = [[0, 0]]; let in_ = false;   /* walk from the street to the middle of the room, a body 0.6 m wide */
    while (l.length && !in_) { const [i, j] = l.pop(), x = i * step, z = front + j * step, k = i + ',' + j; if (seen.has(k) || Math.abs(x) > q.size[0] + 1 || z > front + 1 || z < at - m.r[3] - 3) continue; seen.add(k); if (wall(x, z, .3)) continue; if (Math.hypot(x - m.r[0], z - room) < .5) in_ = true; l.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } assert.ok(in_, name + ': no way in');
  }
});

test('a car sends loose things flying and is stopped by what is as heavy as a lorry', () => {
  const box = m => K.models[m]?.b || make(m).b, f = m => firm(m, box(m));
  for (const m of ['hero-spaza-return-crate', 'freight-pallet-stack', '18-rolling-workshop-stool', 'ST51-community-water-container-trolley', '01-orchard-vented-pallet-bin', 'barrier', 'cone', 'MH23-worker-locker-row-courtyard']) assert.ok(!f(m), m + ' stands like a rock');
  for (const m of ['FR36-curtain-side-trailer', 'FR37-insulated-box-trailer', 'freight-container', 'skip', 'lorry', 'corrugated-warehouse-facade', 'FR05-terminal-yard-tractor', 'concrete-bollard', 'swings', 'cement-bag-pallet']) assert.ok(f(m), m + ' flies apart');
});

test('a house above the street has steps up to its gate, and none where it is level, walled or on the road', async () => {
  const { ways, stairs, steps } = await import('../projects/templates/open-world/stage.js'); const m = { b: [-4, 0, -7, 4, 4, 7], k: [[2.4, 6.9, 2.5, .1, 1.3]], f: [[-1.4, 5.8, .5, 1.1, .04], [2.4, 6, 1, .7, .04]] }, q = ['x', 10, 2, 20, .4, 0xffffff, 1, 0];
  assert.equal(ways(m).length, 1); assert.equal(stairs(q, m, () => 1.95).length, 0); assert.equal(stairs(q, m, () => 1.3, () => false).length, 0);
  for (const drop of [.3, .7, 1.2]) { const [u] = stairs(q, m, () => 2.04 - drop); let y = 2.04; for (const t of u.treads) { assert.ok(y - t[4] <= .171 && y > t[4]); y = t[4]; } assert.ok(y - (2.04 - drop) <= .171, 'last step ' + (y - 2.04 + drop)); const [, w, n, r] = u.item[0].split(':').map(Number), g = steps(w, n, r); assert.ok(g.p.length && g.b[1] < -drop); }
  assert.equal(stairs(q, m, () => -4).length, 0);   // a cliff is no flight of steps
});
test('street shops with a door: nobody stands in a wall, and you can reach the counter from the street', () => {
  const names = ['quickstop', 'containershop', 'bluestore', 'marketcorner', 'snackkiosk', 'karoorow', 'studyrow', 'riverpantry'], bad = [];
  for (const name of names) {
    const q = LOTS[name], walls = q.parts.flatMap(([m, X, Z, r = 0]) => { const M = K.models[Array.isArray(m) ? m[0] : m]; return !r && M?.k ? M.k.map(([x, z, w, d, h]) => [x + X, z + Z, w, d, h]) : []; }), wall = (x, z, r) => walls.find(([a, b, w, d]) => Math.abs(x - a) < w + r && Math.abs(z - b) < d + r); assert.ok(walls.length, name);
    for (const p of q.people) if (wall(p[0], p[1], .12) && p[3] !== 'sit') bad.push(`${name}: person ${p[0]}, ${p[1]}`);
    const G = .1, [ax, az] = q.at, seen = new Set(), l = [[Math.round(-(q.size[0] + .5) / G), Math.round((q.size[1] + .5) / G)]]; let ok = false; while (l.length && !ok) { const [i, j] = l.pop(), x = i * G, z = j * G, k = i + ',' + j; if (seen.has(k) || Math.abs(x) > q.size[0] + 1 || Math.abs(z) > q.size[1] + 1) continue; seen.add(k); if (wall(x, z, .3)) continue; if (Math.hypot(x - ax, z - az) < .35) ok = true; l.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } if (!ok) bad.push(name + ': no way to ' + q.at);
  }
  assert.deepEqual(bad, []);
});
test('a street without cars has something to stop at all the way along, and its middle stays free to walk', () => {
  const { d, cls, L } = planned('capetown', '-2_4'), way = d.roads.find(r => r.id === 636072977); assert.ok(way, 'the mall'); const pts = []; for (let i = 0; i + 3 < way.p.length; i += 2) { const [a, b, c, e] = way.p.slice(i, i + 4).map(v => v / 10), l = Math.hypot(c - a, e - b); for (let q = 0; q < l; q += 2) pts.push([a + (c - a) * q / l, b + (e - b) * q / l]); }
  let bare = 0, run = 0; for (const [x, z] of pts) { run = L.spots.some(s => Math.hypot(s.x - x, s.z - z) < 13) ? 0 : run + 2; bare = Math.max(bare, run); } assert.ok(bare <= 30, 'nothing for ' + bare + ' m');
  const inWay = L.items.filter(q => cls(q[1], q[3]) === SURF.PATH && pts.some(([x, z]) => Math.hypot(q[1] - x, q[3] - z) < 1.2)); assert.equal(inWay.length, 0, inWay.slice(0, 3).map(q => q[0]).join());
});
