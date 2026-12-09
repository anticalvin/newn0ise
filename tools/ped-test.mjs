// Pedestrian utility-AI test (node only). Run: node tools/ped-test.mjs
import { Pedestrians, utilities } from '../src/core/city/pedestrians.js';
let fails = 0; const say = (n, ok, x = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}${x ? '  ' + x : ''}`); if (!ok) fails++; };
const places = { shop: [{ x: 100, z: 0 }], park: [{ x: 0, z: 100 }], shelter: [{ x: -80, z: 0 }, { x: 0, z: -40 }] };
const mk = (o = {}) => { const P = new Pedestrians({ seed: 7, places, ...o }); for (let i = 0; i < 40; i++) P.spawn({ x: i * 3, z: 0 }, i % 2 ? { x: 200, z: 200 } : null); return P; };

const w = { hour: 8.5, rain: 0, danger: 0 }, p0 = { need: { hunger: .3, social: .3 }, work: {} };
say('commuters prefer work at 8:30 over 3:00, and home at 18:00 over 12:00', utilities(p0, w).work > utilities(p0, { ...w, hour: 3 }).work && utilities(p0, { ...w, hour: 18 }).home > utilities(p0, { ...w, hour: 12 }).home);
say('rain raises the shelter drive; danger makes flee dominant', utilities(p0, { ...w, rain: .8 }).shelter > .5 && utilities(p0, { ...w, danger: 1 }).flee > utilities(p0, w).work);

let P = mk(); P.t = 8 * 3600; for (let i = 0; i < 600; i++) P.step(1);
const workers = P.peds.filter(p => p.work), toward = workers.filter(p => p.goal === 'work').length;
say('at 8:00-8:10 most workers head to work', toward >= workers.length * 0.8, `${toward}/${workers.length}`);

P = mk(); P.t = 12 * 3600; P.world.rain = 0.9; for (let i = 0; i < 400; i++) P.step(1);
const sheltered = P.peds.filter(p => p.goal === 'shelter').length;
say('heavy rain sends pedestrians to shelter', sheltered >= P.peds.length * 0.9, `${sheltered}/${P.peds.length}`);
const arrived = P.peds.filter(p => p.sheltered).length; say('those near a shelter stop being rained on', arrived > 0 && P.peds.filter(p => p.sheltered).every(p => p.wet < 1), `${arrived} arrived`);
const wetMean = P.peds.reduce((a, p) => a + p.wet, 0) / P.peds.length; say('pedestrians out in rain get wet', wetMean > 0, wetMean.toFixed(2));

P = mk(); P.t = 12 * 3600; P.world.danger = 1; P.world.dangerAt = { x: 60, z: 0 }; const before = P.peds.map(p => Math.hypot(p.x - 60, p.z));
for (let i = 0; i < 20; i++) P.step(1); const away = P.peds.filter((p, i) => Math.hypot(p.x - 60, p.z) > before[i] + 5).length;
say('a danger event makes pedestrians run away from it', away >= P.peds.length * 0.9, `${away}/${P.peds.length}`);

P = mk({ isRoadBusy: () => P.t < 12 * 3600 + 30 }); P.t = 12 * 3600; const x0 = P.peds[1].x; for (let i = 0; i < 25; i++) P.step(1);
say('pedestrians wait at the kerb while the road is busy', P.peds[1].waiting > 20 && P.peds[1].x === x0, `waited ${P.peds[1].waiting}s`);
const a = mk(), b = mk(); for (let i = 0; i < 600; i++) { a.step(1); b.step(1); } say('deterministic for a seed', a.peds.every((p, i) => p.x === b.peds[i].x && p.z === b.peds[i].z));
console.log('NOT TESTED: path following on real sidewalks, marked crossings, collision avoidance between peds, animation/SOMA, schedules over days, groups, rendering.');
console.log(fails ? `ped-test: ${fails} failed` : 'ped-test: ok'); process.exit(fails ? 1 : 0);
