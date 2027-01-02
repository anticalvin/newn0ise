import test from 'node:test';import assert from 'node:assert/strict';
import { firing, blend, revs, REVS } from '../src/core/city/engine-voice.js';
test('a loop is whole cycles long, clean, centred and joins itself without a click', () => { for (const rpm of REVS) for (const cyl of [4, 6, 8]) { const d = firing(24000, rpm, cyl, 8); assert.equal(d.length, Math.round(120 / rpm * 8 * 24000)); let s = 0, step = 0; for (let i = 0; i < d.length; i++) { assert.ok(Number.isFinite(d[i]) && Math.abs(d[i]) <= 1); s += d[i]; if (i) step = Math.max(step, Math.abs(d[i] - d[i - 1])); } assert.ok(Math.abs(s / d.length) < 1e-3); assert.ok(Math.abs(d[0] - d.at(-1)) <= step * 1.5 + .02); } });
test('revs climb smoothly and the blend never drops out', () => { for (let x = 0; x <= 1; x += .02) { const p = blend(revs(x)).reduce((a, b) => a + b.gain ** 2, 0); assert.ok(p > .95 && p < 1.05, x + ' ' + p); } assert.ok(revs(0) < revs(.5) && revs(.5) < revs(1)); });

import {engineFamily,engineLoad,accelerationRecording} from '../src/core/city/audiomap.js';
test('recorded acceleration selects distinct sound families and demand stays loaded as real acceleration drops',()=>{
 assert.deepEqual(['sedan','sports','dcab','taxi'].map(engineFamily),['saloon','sports','bakkie','van']);
 assert.equal(engineLoad({aLong:0,audioThrottle:1}),.8);assert.equal(engineLoad({aLong:5,audioThrottle:1}),1);
 assert.equal(engineLoad({aLong:5,audioThrottle:0}),0);assert.equal(engineLoad({aLong:5,audioThrottle:1,pedal:true}),0);assert.equal(engineLoad({audioThrottle:1,off:true}),0);
 for(const cls of ['sedan','sports','dcab','taxi']){const idle=accelerationRecording(cls,.1,1),full=accelerationRecording(cls,.85,1),coast=accelerationRecording(cls,.85,0),radio=accelerationRecording(cls,.85,1,.34);
 assert.equal(idle.level,0);assert.ok(full.level>.3&&full.rate>idle.rate&&full.rate<2);assert.equal(coast.level,0);assert.ok(Math.abs(radio.level/full.level-.34)<1e-9);}
});
