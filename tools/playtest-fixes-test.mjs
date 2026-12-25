// The things that broke play on 24 December 2026, each held in place by a test. node tools/playtest-fixes-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
globalThis.addEventListener ||= () => {};
const R = '../projects/templates/open-world/', read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { HOURS, clockAt, wakeHp, canWake, Knockout } = await import(R + 'ko.js'), { graded, outside } = await import(R + 'airfields.js'), { seatAt, flatTop, fold } = await import(R + 'seats.js'), { ribbon, layRoads } = await import(R + 'roads.js');
void outside;
test('knocked out: a press lets three hours pass, over midnight too, and you wake with health', () => {
  assert.equal(clockAt(10, 0), 10); assert.equal(clockAt(10, 1), 10 + HOURS); assert.equal(clockAt(23, 1), (23 + HOURS) % 24); assert.ok(clockAt(10, .5) > 10 && clockAt(10, .5) < 10 + HOURS); assert.equal(wakeHp(0, 120), 72); assert.equal(wakeHp(110, 120), 110); assert.equal(canWake(.2), false); assert.equal(canWake(2), true);
});
test('knocked out: you can let the hours go by, or just wait and get up by yourself, once', () => {
  const env = { p: { time: 10 }, set(q) { Object.assign(this.p, q); } }, player = { state: 'free', hp: 0, maxHp: 120, yaw: 0, startDown() { this.state = 'dead'; } }, w = { active: true, a: { env, player }, life: {}, brawl: {} }, ko = w.ko = new Knockout(w);
  ko.fell(); for (let i = 0; i < 100; i++) ko.update(.05); assert.equal(ko.down, true); assert.equal(player.state, 'dead'); assert.equal(ko.asking, true); assert.equal(ko.wake(), true); assert.equal(ko.wake(), false); for (let i = 0; i < 80; i++) ko.update(.05); assert.equal(ko.down, false); assert.ok(player.hp >= 72); assert.ok(Math.abs(env.p.time - 13) < .01);
  player.state = 'dead'; player.hp = 0; ko.fell(); let t = 0; while (ko.down && t < 200) { ko.update(.05); t += .05; } assert.ok(t > 15 && t < 40, 'waited ' + t); assert.ok(player.hp >= 72); assert.ok(Math.abs(env.p.time - 13) < .01, 'waiting costs no hours');
});
test('people sit on the seat, not in the air above it', () => {
  const box = (y, h) => ({ b: [-.25, 0, -.25, .25, y, .25], full: { p: [-h, y, -h, h, y, -h, h, y, h, -h, y, h], i: [0, 1, 2, 0, 2, 3] } }), kit = { chair: box(.46, .25), table: box(.74, .5), domino: box(.55, .4) }, get = n => kit[n];
  assert.ok(Math.abs(flatTop(kit.chair.full, 0, 0) - .46) < 1e-9); assert.equal(flatTop(kit.chair.full, .6, 0), null); assert.equal(flatTop(kit.table.full, 0, 0), null);
  const s = seatAt([['chair', 5, 12, 5, .7]], get, 5.3, 5); assert.ok(s && Math.abs(s.y - 12.46) < 1e-9 && Math.hypot(s.x - 5, s.z - 5) < .3); assert.equal(seatAt([['domino', 5, 12, 5, 0]], get, 5, 5), null); assert.equal(seatAt([['chair', 5, 12, 5, 0]], get, 5, 5, [{ x: 5, z: 5 }]), null, 'one seat, one person');
  for (const h of [.25, .46, .76]) { const F = fold(h); assert.ok(F.hip > h && F.hip < h + .12); const knee = F.hip - .47 * Math.cos(F.leg); assert.ok(knee > .2 && knee < .62, 'knee at ' + knee); }
});
test('a path lies on the ground right across a slope', () => {
  const H = (x, z) => x * .5 + Math.sin(z / 9), it = layRoads({ roads: [{ id: 1, c: 'path', p: [500, 0, 500, 600] }], ends: [] }, H, new Set(), null); let r; do r = it.next(); while (!r.done); const p = r.value.minor.p; assert.ok(p.length > 30); for (let i = 0; i < p.length; i += 3) { const d = p[i + 1] - H(p[i], p[i + 2]); assert.ok(d > 0 && d < .06, `off the ground by ${d.toFixed(3)}`); } void ribbon;
});
test('runways are flat enough to take off from', () => { const F = JSON.parse(read('data/world/za/airfields.json')); assert.ok((F.fields || F).length > 1000); assert.equal(typeof graded, 'function'); assert.doesNotThrow(() => execFileSync('node', ['tools/world/airfields.mjs', '--check'], { cwd: new URL('..', import.meta.url) })); });
test('no needles or pits left in the survey', () => { const o = execFileSync('python3', ['-I', 'tools/world/despike.py', '--check'], { cwd: new URL('..', import.meta.url) }).toString(); assert.match(o, /clean/); });
test('one haze only: the sky does not write its own over the streamed world', () => { assert.match(read('src/core/env.js'), /if \(!this\.fogHeld\) this\.scene\.fog\.density/); const m = read('projects/templates/open-world/manager.js'); assert.match(m, /fogHeld = true/); assert.match(m, /fogHeld = false/); });
test('cars that are held up do not hoot', () => assert.doesNotMatch(read('src/core/cityaudio.js'), /honk\(/));
