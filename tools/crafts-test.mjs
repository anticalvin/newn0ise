// Aircraft, boats, bikes and laps: the motion itself, without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CRAFT, fly, hover, sail, sailPower, Laps } from '../projects/templates/open-world/crafts.js';
const env = { ground: () => 0, solid: () => false, wet: () => false }, dt = 1 / 60;
const fresh = o => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, speed: 0, throttle: 0, ground: true, ...o });
const planes = Object.entries(CRAFT).filter(([, c]) => c.kind === 'plane');
test('every plane takes off from its runway, turns, and lands in one piece', () => {
  for (const [id, c] of planes) {
    const s = fresh(); let t = 0; while (s.ground && t < 80) { fly(s, c, { mx: 0, mz: s.speed > c.vr * 1.05 ? 1 : 0, up: true }, dt, env); t += dt; }
    assert.ok(!s.ground, id + ' never left the ground'); assert.ok(s.z < (id === 'jet' ? 1600 : 700), `${id} used ${s.z | 0} m`);
    for (let i = 0; i < 60 * 12; i++) fly(s, c, { mx: 0, mz: .8, up: true }, dt, env); assert.ok(s.y > 60, id + ' does not climb');
    const y0 = s.yaw; for (let i = 0; i < 60 * 6; i++) fly(s, c, { mx: 1, mz: 0 }, dt, env); assert.ok(s.yaw < y0 - .2, id + ' does not turn right');
    let ev; for (let i = 0; i < 60 * 400 && ev !== 'touchdown' && ev !== 'crash'; i++) { const low = s.y < 14, v = s.speed; ev = fly(s, c, { mx: 0, mz: low ? (v > c.vr ? -.05 : .12) : s.y > 200 ? -.5 : -.22, up: v < c.vr * 1.12, down: v > c.vr * 1.3 }, dt, env); }
    assert.equal(ev, 'touchdown', id + ' could not land'); for (let i = 0; i < 60 * 60 && s.speed > .5; i++) fly(s, c, { mx: 0, mz: 0, down: true }, dt, env); assert.ok(s.speed <= .5, id + ' does not stop');
  }
});
test('a stall drops the nose, a dive into the ground, a wall and water all end the flight', () => {
  const c = CRAFT.trainer, s = fresh({ y: 300, speed: 12, ground: false }); fly(s, c, { mx: 0, mz: 1 }, dt, env); for (let i = 0; i < 60; i++) fly(s, c, { mx: 0, mz: 1 }, dt, env); assert.ok(s.y < 300);
  const d = fresh({ y: 40, speed: 50, pitch: -.5, ground: false }); let ev; for (let i = 0; i < 600 && !ev; i++) ev = fly(d, c, { mx: 0, mz: -1 }, dt, env); assert.equal(ev, 'crash');
  assert.equal(fly(fresh({ y: 40, speed: 50, ground: false }), c, { mx: 0, mz: 0 }, dt, { ...env, solid: () => true }), 'crash');
  const wet = fresh({ y: .1, speed: 26, pitch: -.02, ground: false }); ev = null; for (let i = 0; i < 300 && !ev; i++) ev = fly(wet, c, { mx: 0, mz: -.1 }, dt, { ...env, wet: () => true }); assert.equal(ev, 'crash');
});
test('the helicopter holds a hover, flies forward and sets down', () => {
  const c = CRAFT.heli, s = fresh(); for (let i = 0; i < 300; i++) hover(s, c, { mx: 0, mz: 0, up: true }, dt, env); assert.ok(s.y > 25); for (let i = 0; i < 240; i++) hover(s, c, { mx: 0, mz: 0 }, dt, env); const y = s.y; for (let i = 0; i < 120; i++) hover(s, c, { mx: 0, mz: 0 }, dt, env); assert.ok(Math.abs(s.y - y) < .3);
  for (let i = 0; i < 300; i++) hover(s, c, { mx: 0, mz: 1 }, dt, env); assert.ok(s.z > 80 && s.speed > 40); let ev; for (let i = 0; i < 1800 && !ev; i++) ev = hover(s, c, { mx: 0, mz: 0, down: i > 600 && (s.y > 8 || i % 2) }, dt, env); assert.equal(ev, 'touchdown');
});
test('boats feel different: jet ski, trawler, kayak and yacht each do their own thing, and none leaves the water', () => {
  const run = (id, secs, inp, from = Math.PI / 2, clear = () => true) => { const s = fresh(); let ev = null; for (let i = 0; i < secs * 60; i++) ev = sail(s, CRAFT[id], inp, dt, { from, force: .6 }, { clear }) || ev; return { ...s, ev }; };
  const go = { mx: 0, mz: 1 }; assert.ok(run('jetski', 3, go).speed > 3 * run('trawler', 3, go).speed); assert.ok(run('kayak', 9, go).speed < 3.2);
  assert.ok(Math.abs(run('jetski', 2, { mx: 1, mz: 1 }).yaw) > 4 * Math.abs(run('trawler', 2, { mx: 1, mz: 1 }).yaw)); assert.ok(run('yacht', 20, go).speed > 5, 'beam reach'); assert.ok(run('yacht', 20, go, 0).speed < 1.6, 'dead upwind');
  assert.equal(sailPower(0), 0); assert.ok(sailPower(Math.PI / 2) > sailPower(Math.PI)); const w = run('launch', 8, go, 0, (x, z) => z < 60); assert.ok(w.z < 60 && w.ev === 'bump');
});
test('a lap counts only after a full circuit, in either direction', () => {
  const l = new Laps(1000); let r = null; for (let i = 0; i < 1100 && !r; i++) r = l.step((i * 2) % 1000, .1); assert.ok(r && Math.abs(r.time - 50) < 1 && r.record);
  const b = new Laps(1000); r = null; for (let i = 0; i < 1100 && !r; i++) r = b.step((3000 - i * 2) % 1000, .1); assert.ok(r); const c = new Laps(1000); r = null; for (let i = 0; i < 400; i++) r ||= c.step(i % 2 ? 995 : 5, .1); assert.equal(r, null); for (let i = 0; i < 20; i++) r ||= c.step(i * 300 % 1000, .1); assert.equal(r, null);
});
test('the mapped venues are there: Cape Town, the Waterfront marina, Killarney and Kyalami', () => {
  const cell = f => JSON.parse(fs.readFileSync(new URL(`../data/world/za/venues/${f}.json`, import.meta.url))), cpt = cell('-34_18'), jhb = cell('-26_28'), by = (l, k) => l.filter(v => v.k === k);
  assert.ok(by(cpt, 'runway').some(r => r.p.length >= 4)); assert.ok(by(cpt, 'marina').length >= 3); assert.ok(by(cpt, 'pontoon').length > 40); assert.ok(by(cpt, 'track').some(t => /Killarney/.test(t.n))); assert.ok(by(jhb, 'track').some(t => /Kyalami Grand Prix/.test(t.n) && t.p.length > 200 && t.p[0] === t.p.at(-2)));
  const ix = JSON.parse(fs.readFileSync(new URL('../data/world/za/venues/index.json', import.meta.url))); assert.ok(ix.places.filter(p => p.iata).length > 20); for (const p of ix.places) assert.ok(p.lat < -22 && p.lat > -35 && p.lon > 16 && p.lon < 33.2);
});
import { STATIONS, score, onAir, barLen, say } from '../projects/templates/open-world/radio.js';
test('every radio station plays its own music, the same every time, with breaks for talk', () => {
  const sig = new Set(); for (const s of STATIONS) { let notes = 0, talk = 0; for (let b = 0; b < 90; b++) { const n = score(s, b); assert.deepEqual(n, score(s, b)); for (const [st, v, m, vel, len] of n) { assert.ok(st >= 0 && st < 16 && v && vel > 0 && vel <= 1 && len > 0 && (!m || m === 1 || (m > 20 && m < 110)), s.id + ' ' + [st, v, m, vel]); } notes += n.length; if (onAir(s, b * barLen(s) + .01).talk) talk++; } assert.ok(notes > (s.talk ? 90 : 600), s.id + ' is thin: ' + notes); assert.ok(talk >= 5); sig.add(JSON.stringify(score(s, 14))); } assert.equal(sig.size, STATIONS.length);
});
test('the news only reports what happened in your game', () => {
  const t = STATIONS.find(s => s.talk), all = f => Array.from({ length: 14 }, (_, n) => say(t, n, f)).join(' '), quiet = all({ hour: 9, wind: .2 }), busy = all({ hour: 22, wanted: 2, laps: '1:02', helped: 3, towns: 4, wind: .9 });
  assert.ok(!/lap record|Police|favours|small towns/.test(quiet)); assert.ok(/lap record at 1:02/.test(busy) && /Police/.test(busy) && /3 by our count/.test(busy) && /4 of our small towns/.test(busy));
});
test('finer ground loading under a rolling aircraft lifts it, and a real bank across the runway still wrecks it', () => {
  const c = CRAFT.jet; let up = 0; const s = fresh({ speed: 40 }), late = { ...env, ground: () => up }; fly(s, c, { mx: 0, mz: 0, up: true }, dt, late); up = 2.4;
  assert.notEqual(fly(s, c, { mx: 0, mz: 0, up: true }, dt, late), 'crash'); assert.equal(s.y, 2.4); assert.ok(s.ground);
  const d = fresh({ speed: 40 }), bank = { ...env, ground: (x, z) => z > 20 ? 3 : 0 }; let ev; for (let i = 0; i < 120 && !ev; i++) ev = fly(d, c, { mx: 0, mz: 0, up: true }, dt, bank); assert.equal(ev, 'crash');
});
const { berths, overlaps, boatRect, Moorings, sit } = await import('../projects/templates/open-world/moorings.js');
test('a marina fills with boats that touch neither the jetties nor each other', () => {
  const wall = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, u: (b[0] - a[0]) / L, v: (b[1] - a[1]) / L, l: L / 2, b: w / 2 }; }, wet = () => true;
  const main = [[0, 0], [90, 0]], fingers = Array.from({ length: 9 }, (_, i) => [[5 + i * 10, 1], [5 + i * 10, 13]]), walls = [wall(...main, 2.4), ...fingers.map(f => wall(...f, 1.2))], all = []; for (const f of [...fingers, main]) for (const b of berths(f, f === main ? 2.4 : 1.2, [...walls, ...all.map(b => boatRect(b.id, b.x, b.z, b.yaw))], wet)) all.push(b);
  assert.ok(all.length > 18, all.length); assert.ok(new Set(all.map(b => b.id)).size > 1); assert.ok(all.some(b => b.z < 0), 'the open side of the walkway is used');
  const R = all.map(b => boatRect(b.id, b.x, b.z, b.yaw)); R.forEach((r, i) => { for (const w of walls) assert.ok(!overlaps(r, w)); for (let j = 0; j < i; j++) assert.ok(!overlaps(r, R[j])); });
  assert.deepEqual(berths(main, 2.4, walls, wet), berths(main, 2.4, walls, wet)); assert.equal(berths(main, 2.4, walls, () => false).length, 0);
});
test('a moored boat stops a hull, and gives its berth to one you can take', () => {
  const m = new Moorings({ group: { add() {}, remove() {} } }), b = { id: 'yacht', x: 10, z: 10, yaw: .4 }; b.rect = boatRect('yacht', 10, 10, .4); m.boats.push(b); assert.ok(m.blocks(10, 10, .5)); assert.ok(!m.blocks(18, 10, .5)); assert.equal(m.boxes(10, 10).length, 1); m.yieldTo('cruiser', 40, 10, 0); assert.equal(m.boats.length, 1); m.yieldTo('cruiser', 12, 11, 0); assert.equal(m.boats.length, 0);
});
test('an open boat stays above the highest water along its hull, a decked one rides the middle', () => { const H = (x, z) => .5 * Math.cos(z); assert.equal(sit('yacht', 0, Math.PI, 0, 1, H).y, -.5); const y = sit('launch', 0, Math.PI, 0, 1, H).y; for (let z = -1.9; z < 2; z += .2) assert.ok(y > H(0, Math.PI + z)); });
