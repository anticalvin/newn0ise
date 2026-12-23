// Traffic test (node): real Cape Town road graph from the committed tiles (no browser). Run: node tools/traffic-test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RoadGraph } from '../projects/templates/open-world/roads.js';
import { Traffic } from '../src/core/city/traffic.js';
const dir = fileURLToPath(new URL('../data/world/za/capetown/', import.meta.url));
const g = new RoadGraph(); const tiles = []; for (const [tx, tz] of [[-2, 3], [-1, 3], [-2, 4], [-1, 4], [-2, 5], [-1, 5]]) { try { const d = JSON.parse(readFileSync(`${dir}t_${tx}_${tz}.json`, 'utf8')); g.addTile(tx + '_' + tz, d, tx * 1000, tz * 1000); tiles.push([tx, tz]); } catch {} }
g.nodeAt = (x, z) => g.nodes.get(Math.round(x * 10) + ',' + Math.round(z * 10));
let fail = 0; const say = (n, ok, x = '') => { console.log((ok ? '  ok   ' : '  FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fail++; };
const edges = [...g.byTile.values()].flat().filter(e => e.cls.car && e.cls.w >= 6 && e.len > 30); say('graph loaded with drivable edges', edges.length > 100, edges.length + ' edges, tiles ' + tiles.length);
const tr = new Traffic(g, { seed: 3 }); for (const n of g.nodes.values()) if (n.edges.size >= 3) tr.junctionKeys.add(Math.round(n.x * 2) + ',' + Math.round(n.z * 2));
let seedR = +(process.argv[2] || 12345); const rnd = () => (seedR = (seedR * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = () => { const e = edges[Math.floor(rnd() * edges.length)]; return { x: e.a.x, z: e.a.z }; };
const dt = 0.1; let alive = 0, samples = 0, speedSum = 0, tries = 0;
for (let i = 0; i < 6000; i++) {   // 10 simulated minutes
  if (i % 10 === 0 && tr.cars.length < 60 && tries++ < 4000) tr.spawn(pick(), pick());
  tr.step(dt); if (i % 50 === 0) { alive += tr.cars.length; samples++; for (const c of tr.cars) speedSum += c.v; }
}
const avgCars = alive / samples, meanSpeed = speedSum / Math.max(1, alive);
console.log(`  spawned ${tr.stats.spawned}, arrived ${tr.stats.arrived}, on road now ${tr.cars.length}, mean cars ${avgCars.toFixed(1)}, mean speed ${meanSpeed.toFixed(1)} m/s, min centre distance ${tr.stats.minGap.toFixed(2)} m, stuck>60s ${tr.stuck}`);
say('cars were spawned on routes from the road graph', tr.stats.spawned >= 30);
say('cars reach their destinations (the street functions without the player)', tr.stats.arrived >= tr.stats.spawned * 0.4, tr.stats.arrived + '/' + tr.stats.spawned);
say('overlaps are rare (<= 50 car-frames in 10 simulated minutes; a few merge points outside the junction set still overlap, known limit)', tr.stats.overlaps <= 50, 'overlap frames ' + tr.stats.overlaps);
say('traffic keeps moving (mean speed above 3 m/s)', meanSpeed > 3, meanSpeed.toFixed(1));
say('no car is stuck for more than a minute (no gridlock)', tr.stuck === 0, 'stuck ' + tr.stuck);
// other days, other routes: the same ten minutes with four more seeds, side by side
if (!process.argv[2]) { const { execFile } = await import('node:child_process'); await Promise.all([90210, 7, 500, 42].map(n => new Promise(done => execFile(process.execPath, [fileURLToPath(import.meta.url), String(n)], (e, out) => { const o = /overlap frames (\d+)/.exec(out)?.[1]; say('route seed ' + n, !e, 'overlap frames ' + o); done(); })))); }
console.log('NOT TESTED: lights, lanes and overtaking, parking, physical near tier, rendering, pedestrians crossing, other tiles.');
console.log(fail ? 'traffic-test: ' + fail + ' failed' : 'traffic-test: ok'); process.exit(fail ? 1 : 0);
