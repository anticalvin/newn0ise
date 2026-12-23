// The seeded weather: node tools/climate-test.mjs
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) };
const { forecast, STATES, LABEL } = await import('../projects/templates/open-world/climate.js');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const biomes = ['cape', 'highveld', 'bushveld', 'coast', 'karoo'], each = (b, days, f) => { for (let d = 1; d <= days; d++) for (let h = 0; h < 24; h += .5) f(forecast(b, d, h), h, d); };
const share = (b, want) => { let a = 0, t = 0; each(b, 400, s => { t++; if (want.includes(s)) a++; }); return a / t; };
ok('every hour everywhere is a known state with a name', () => { for (const b of [...biomes, 'nowhere']) each(b, 60, s => { assert(STATES[s], s); assert(LABEL[s]); }); });
ok('the first day is dry everywhere', () => { for (const b of biomes) for (let h = 0; h < 24; h += .25) assert.equal(STATES[forecast(b, 0, h)].rain, 0); });
ok('a day has the same weather each time it is asked', () => { for (const b of biomes) assert.equal(forecast(b, 12, 15.5), forecast(b, 12, 15.5)); });
ok('Highveld storms come in the afternoon and are common', () => { let days = new Set(); each('highveld', 400, (s, h, d) => { if (s === 'storm') { assert(h > 13.5 && h < 20.5, h); days.add(d); } }); assert(days.size > 140 && days.size < 260, days.size); });
ok('each region has its own habits', () => { const wet = ['shower', 'rain', 'storm']; assert(share('karoo', wet) < .03); assert(share('coast', wet) > .1); assert(share('cape', ['windy']) > .1); assert.equal(share('cape', ['storm']), 0); });
const { Climate } = await import('../projects/templates/open-world/climate.js');
ok('a storm darkens the day and switches the town on once, and clearing it brings the light back', () => {
  let sets = 0, lamps = 0; const E = { set() { sets++; } }, c = Object.assign(Object.create(Climate.prototype), { w: { a: { env: E }, nightfall() { lamps++; } } });
  c.darken(0); assert.equal(sets, 0); c.darken(1); c.darken(.99); assert.equal(E.gloom, 1); assert.deepEqual([sets, lamps], [1, 1]); c.darken(.02); c.darken(0); assert.equal(E.gloom, 0); assert.equal(sets, lamps); const was = sets; c.darken(0); assert.equal(sets, was);
});
console.log(`${n} passed`);
