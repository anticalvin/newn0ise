// Simulation LOD test (node only). Run: node tools/simlod-test.mjs
import { SimLod, TIERS } from '../src/core/city/simlod.js';
import { percentiles } from './frame-times.mjs';
let fails = 0; const say = (n, ok, x = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}${x ? '  ' + x : ''}`); if (!ok) fails++; };
const mk = (n, spread = 600, seed = 3) => { let r = seed; const rnd = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296; return Array.from({ length: n }, (_, i) => ({ id: i, x: (rnd() - .5) * 2 * spread, z: (rnd() - .5) * 2 * spread, phase: i })); };
const L = new SimLod(), ents = mk(3000), c = L.assign(ents, { x: 0, z: 0 });
say('every entity gets a tier', ents.every(e => e.tier >= 0 && e.tier <= 4) && c.reduce((a, b) => a + b, 0) === 3000, c.join('/'));
say('tier budgets are respected', c.every((n, i) => n <= TIERS[i].budget), c.map((n, i) => `${TIERS[i].name}:${n}/${TIERS[i].budget}`).join(' '));
const near = ents.filter(e => Math.hypot(e.x, e.z) < 20).every(e => e.tier <= 1), far = ents.filter(e => Math.hypot(e.x, e.z) > 450).every(e => e.tier === 4);
say('near entities simulate at S0/S1, entities beyond 400 m sleep', near && far);
const crowd = Array.from({ length: 200 }, (_, i) => ({ x: i * 0.1, z: 0, priority: i === 77 ? 9 : 0 })); const cc = new SimLod().assign(crowd, { x: 0, z: 0 });
say('a full S0 sends the surplus down a tier, high priority keeps S0', crowd[77].tier === 0 && cc[0] === 24 && crowd.filter(e => e.tier === 1).length > 0, cc.join('/'));
const e1 = [{ x: 24, z: 0, tier: 0 }]; new SimLod().assign(e1, { x: 0, z: 0 }); const e2 = [{ x: 26, z: 0, tier: 0 }]; new SimLod().assign(e2, { x: 0, z: 0 });
const e3 = [{ x: 24, z: 0, tier: 1 }]; new SimLod().assign(e3, { x: 0, z: 0 });
say('hysteresis: just past an edge stays, just inside from outside does not enter', e2[0].tier === 0 && e3[0].tier === 1);
const hid = [{ x: 3, z: 0, visible: false }]; new SimLod().assign(hid, { x: 0, z: 0 }); say('out-of-sight never gets full simulation', hid[0].tier >= 2);
const f = [{ x: 3, z: 0, forceTier: 0, visible: false }]; new SimLod().assign(f, { x: 0, z: 0 }); say('forceTier overrides (a mission NPC stays S0)', f[0].tier === 0);
let upd = 0; const L2 = new SimLod(), s3 = [{ x: 300, z: 0, phase: 0 }]; for (let i = 0; i < 600; i++) { L2.assign(s3, { x: 0, z: 0 }, 1 / 60); if (s3[0].due) upd++; }
say('S3 updates at about 2 Hz (20 updates in 10 s)', s3[0].tier === 3 && Math.abs(upd - 20) <= 1, upd + ' updates');
const t0 = performance.now(); for (let i = 0; i < 100; i++) L.assign(ents, { x: i, z: 0 }); const ms = (performance.now() - t0) / 100;
say('assignment of 3000 entities is cheap on this machine (< 5 ms)', ms < 5, ms.toFixed(2) + ' ms (node on the build machine, not a phone)');
const p = percentiles([10, 11, 12, 13, 14, 15, 16, 17, 18, 100]); say('percentile helper', p.p50 === 15 && p.worst === 100 && p.over16_7 === 0.3, JSON.stringify({ p50: p.p50, p95: p.p95, p99: p.p99 }));
console.log('NOT TESTED: wiring tiers into traffic/pedestrians/SOMA/physics, the S3 statistical models themselves, wake-up fast-forward, p95/p99 frame times on any phone (the tool exists, no phone numbers were collected).');
console.log(fails ? `simlod-test: ${fails} failed` : 'simlod-test: ok'); process.exit(fails ? 1 : 0);
