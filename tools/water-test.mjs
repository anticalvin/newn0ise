// The height the game floats things at is the height that is drawn: node tools/water-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Water } from '../src/core/water.js';
const src = fs.readFileSync(new URL('../src/core/water.js', import.meta.url), 'utf8');
/* the numbers as the shader has them: "i==0?58.0 : i==1?31.0 : ... : 2.7" */
const list = name => { const m = src.match(new RegExp('float ' + name + '\\s*= (i==0[^;]+);'))[1]; return m.split(' : ').map(p => +p.split('?').at(-1)); };
const L = list('L'), A = list('amp'), O = list('off');
function drawn(px, pz, t, { sea, wind, level, swash, ground }) {
  const lvl = level + swash * (.5 + .5 * Math.sin(t * .55 + .47 * 4)), q = Math.min(1, Math.max(0, (lvl - ground - .1) / 3.1)), damp = q * q * (3 - 2 * q); let x = px, y = lvl, z = pz;
  L.forEach((len, i) => { const a = wind + O[i] * .55, k = 6.2831853 / len, ph = k * (Math.cos(a) * px + Math.sin(a) * pz) - Math.sqrt(9.81 * k) * t + i * 1.7, s = .15 * sea * damp / k * Math.cos(ph); x += Math.cos(a) * s; z += Math.sin(a) * s; y += A[i] * sea * damp * Math.sin(ph); }); return [x, y, z];
}
test('heightAt follows the drawn surface, in calm and rough water, deep and shallow', () => {
  for (const sea of [.2, .5, 1]) for (const ground of [-9, -1.5]) { const o = { sea, wind: .7, level: .1, swash: .35, ground }, me = { u: { uSea: { value: sea }, uWindAng: { value: .7 }, uSwash: { value: .35 } }, level: .1, terrain: { hAt: () => ground } }; let worst = 0;
    for (let i = 0; i < 400; i++) { const [x, y, z] = drawn(i * 3.7, i * -2.3, i * .31, o); worst = Math.max(worst, Math.abs(Water.prototype.heightAt.call(me, x, z, i * .31) - y)); } assert.ok(worst < .05 * Math.max(.5, sea) + .01, `sea ${sea} ground ${ground}: ${worst}`); }
});
test('a roof pool: indoors the walker gets the home itself, and still swims', async () => { const { Walker } = await import('../projects/templates/open-world/walker.js'); const m = new Walker(), home = { groundAt: () => 9.7, waterAt: x => x > 0 ? 10.46 : null, resolve: (x, z) => ({ x, z, moved: false }) }; Object.assign(m, { x: 1, y: 9.7, z: 0 }); m.update(1 / 60, 0, 0, false, false, home); assert.equal(m.swimming, true); Object.assign(m, { x: -1, y: 9.7 }); m.update(1 / 60, 0, 0, false, false, home); assert.equal(m.swimming, false); });
