// node tools/dust-test.mjs : when tyres raise dust, spray or nothing (projects/templates/open-world/dust.js).
import assert from 'node:assert/strict';
import { raise } from '../projects/templates/open-world/dust.js';
assert.deepEqual(raise('Road', 25, 0, 0), [0, 0], 'clean tar raises nothing');
assert.ok(raise('Road', 15, .4, 0)[0] > 0, 'a slide on tar smokes');
assert.ok(raise('Gravel', 15, 0, 0)[1] > raise('Off-road', 15, 0, 0)[1], 'gravel is dustier than veld');
assert.equal(raise('Gravel', 15, 0, 1)[1], 0, 'soaked ground raises no dust');
assert.ok(raise('Water', 3, 0, 1)[0] > 0, 'water splashes, rain or not');
assert.deepEqual(raise('Sand', 1, 0, 0), [0, 0], 'a crawl raises nothing');
console.log('dust: ok');
