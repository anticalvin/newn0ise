import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as H from '../projects/templates/open-world/homeplan.js';
const K = JSON.parse(fs.readFileSync('data/world/za/rooms.json')).models;
/* the furniture's own boxes, turned the way it stands */
export const boxes = F => [...F.solid, ...F.things.filter(t => t[4]).map(([m, x, z, deg]) => { const b = K[m].b, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2, w = (b[3] - b[0]) / 2, d = (b[5] - b[2]) / 2; return [x + mx * c + mz * s, z - mx * s + mz * c, Math.abs(w * c) + Math.abs(d * s), Math.abs(w * s) + Math.abs(d * c)]; })];
/* flood fill in 10 cm steps with the same pushing the game uses */
const reach = (from, push) => { const seen = new Set(), k = (a, b) => Math.round(a * 10) + ',' + Math.round(b * 10), q = [from]; seen.add(k(...from)); while (q.length) { assert.ok(seen.size < 90000, 'the room has no walls'); const [a, b] = q.pop(); for (const [i, j] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]]) { const n = [a + i, b + j], p = push(...n); if (Math.hypot(p[0] - n[0], p[1] - n[1]) > .04 || seen.has(k(...n))) continue; seen.add(k(...n)); q.push(n); } } return (x, z, r) => [...seen].some(s => { const [a, b] = s.split(',').map(v => v / 10); return Math.hypot(a - x, b - z) < r; }); };
test('from the pavement you can walk to the desk, the post, the sofa and into the open lift, but not through shut doors', () => {
  const open = reach([0, 5.6], (u, v) => H.inLobby(u, v, true)); for (const [x, z, r, t] of H.LOBBY.spots) assert.ok(open(x, z, r * .8), t); assert.ok(open(0, -6.6, .2));
  const shut = reach([0, 5.6], (u, v) => H.inLobby(u, v, false)); assert.ok(shut(0, -4, .3)); assert.ok(!shut(0, -6, .5));
});
for (const f in H.FLATS) test('every corner of the ' + f + ' flat can be reached from the lift', () => {
  const F = H.FLATS[f], list = boxes(F), lim = (u, v) => { [u, v] = H.clear(u, v, list, .26); return [Math.max(-F.half + .26, Math.min(F.half - .26, u)), Math.max(F.back + .26, Math.min(F.front - .26, v))]; }, at = lim(...F.enter); assert.ok(Math.hypot(at[0] - F.enter[0], at[1] - F.enter[1]) < .05, 'you arrive inside something: ' + at);
  const go = reach(F.enter, lim); for (const [x, z, r, t] of F.spots) assert.ok(go(x, z, r * .85), t); for (const [m] of F.things) assert.ok(K[m], m);
});
test('the roof: through the gate, round the pool, up the steps and in', () => {
  const go = reach([0, 7.8], H.onRoof); assert.ok(go(8, 13, .3) && go(-8, 13, .3) && go(0, 15.75, .3), 'round the pool'); assert.ok(go(0, 13, .2) && go(3.5, 14.5, .2), 'in the water'); let y = H.roofFloor(0, 9.5); for (let v = 9.5; v < 14; v += .05) { const n = H.roofFloor(0, v); assert.ok(n - y < .5, 'step too high at ' + v); y = n; } assert.ok(H.roofFloor(0, 13) + 1 > H.ROOF.water && H.ROOF.water - H.roofFloor(0, 13) > .6, 'waist deep');
});
test('each home stands on a real building whose wall is where the door is', () => {
  for (const r in H.HOMES) { const h = H.HOMES[r], [tx, tz] = h.tile.split('_').map(Number), t = JSON.parse(fs.readFileSync(`data/world/za/${r}/t_${h.tile}.json`)), b = t.buildings.find(q => q.id === h.id); assert.ok(b, r); assert.ok(!h.up || b.h > h.up + 2.7, r + ': the flat is above the roof');
    const p = b.p.map((v, i) => v / 10 + (i % 2 ? tz : tx) * 1000), inside = (x, z) => { let o = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) o = !o; return o; };
    for (const u of [-4.9, 0, 4.9]) { const a = H.toWorld(h, u, -.5), o = H.toWorld(h, u, .6); assert.ok(inside(a.x, a.z) && !inside(o.x, o.z), r + ' wall at ' + u); } const back = H.toWorld(h, 0, -12); assert.ok(inside(back.x, back.z), r + ': no room for the lift'); }
});
test('home and world coordinates agree, and the floor counter counts', () => { const h = H.HOMES.durban, p = H.toWorld(h, 1.5, -3), [u, v] = H.toHome(h, p.x, p.z); assert.ok(Math.abs(u - 1.5) < 1e-9 && Math.abs(v + 3) < 1e-9); assert.equal(H.floorAt(0, 36), 0); assert.equal(H.floorAt(9, 36), 36); assert.equal(H.floorAt(9, 36, true), 0); });

{ const { landing } = await import('../projects/templates/open-world/homeplan.js'); assert.equal(landing(0, .5), 1); assert.equal(landing(4.8, 1.2), 1); assert.equal(landing(0, 5), 0); assert.equal(landing(9, 1), 0); for (let v = 0; v < 5; v += .1) assert.ok(landing(0, v) >= landing(0, v + .1)); }
