// Law rules (node, pure). Run: node tools/law-test.mjs
import { witnessed, heatFor, driverState, nearestCar, UNSEEN, CHASE_S, CHASE_LOSE, GRAB_R } from '../projects/templates/open-world/law.js';
import { starsOf, CRIME } from '../projects/templates/open-world/police.js';
import { readFileSync } from 'node:fs';
let fail = 0; const say = (n, ok, x = '') => { console.log((ok ? '  ok   ' : '  FAIL ') + n + (x ? '  ' + x : '')); if (!ok) fail++; };
say('a crime with a person nearby is seen, an empty street is not', witnessed([{ x: 10, z: 0 }], 0, 0) && !witnessed([{ x: 200, z: 0 }], 0, 0));
say('an unseen crime counts a quarter', heatFor(1, false) === UNSEEN && heatFor(1, true) === 1);
say('punching people (fight) and stealing a car (theft) both raise heat, theft to at least one star', CRIME.fight > 0 && starsOf(CRIME.theft) >= 1 && starsOf(CRIME.theft + CRIME.fight) >= 2);
say('a driver chases, then gives up after the chase time, then leaves', driverState(1, 10) === 'chase' && driverState(CHASE_S + 1, 10) === 'giveup' && driverState(CHASE_S + 20, 10) === 'gone');
say('a driver gives up early when you get far enough ahead', driverState(3, CHASE_LOSE + 5) === 'giveup');
const cars = [{ kind: 'car', tier: 'near', x: 2, z: 0 }, { kind: 'car', tier: 'near', x: 9, z: 0 }, { kind: 'ped', tier: 'near', x: 1, z: 0 }, { kind: 'car', tier: 'near', x: 1, z: 0, gone: true }, { kind: 'car', tier: 'medium', x: 1.5, z: 0 }];
say('you can only grab the nearest live car within reach', nearestCar(cars, 0, 0) === cars[0] && nearestCar(cars, 20, 0) === null && GRAB_R > 3);
const st = JSON.parse(readFileSync(new URL('../data/world/za/police.json', import.meta.url))).stations;
say('police stations come from real OSM tags: at least 20 in Cape Town, none a traffic department', st.length >= 20 && !st.some(s => /traffic/i.test(s.name)), st.length + ' stations');
say('stations include Woodstock, Sea Point, Claremont, Camps Bay and Hout Bay', ['Woodstock', 'Sea Point', 'Claremont', 'Camps Bay', 'Hout Bay'].every(n => st.some(s => s.name.includes(n))));
console.log(fail ? 'law-test: ' + fail + ' failed' : 'law-test: ok'); process.exit(fail ? 1 : 0);

test('a bribe: the right money nearly always works, half of it seldom, nothing never', async () => { const { taken } = await import('../projects/templates/open-world/custody.js'); assert.ok(taken(300, 300, 0, .9)); assert.ok(!taken(135, 300, 0, .5)); assert.ok(taken(135, 300, 0, .1)); assert.ok(!taken(0, 300, 0, 0)); assert.ok(!taken(300, 300, 5, .9), 'somebody known to pay is asked for more'); });
