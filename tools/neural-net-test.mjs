// The Neural-Net without a picture: the room's rules, the boxing, and two real clients over real sockets. node --test tools/neural-net-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve } from './neural-net/server.mjs';
import { createRoom } from '../projects/templates/neural-net/room.js';
import { createBout, SLIP, BTN } from '../projects/templates/neural-net/boxing.js';
import { resolve } from '../projects/templates/neural-net/worlds.js';
import { SECTORS, PEOPLE, AVATARS, PROTOCOL, collide, floorAt, destination, LIMITS } from '../projects/templates/neural-net/data.js';

const sleep = ms => new Promise(r => setTimeout(r, ms)), HELLO = { k: 'hello', v: PROTOCOL };
const visitor = (room, o = {}) => { const box = [], id = room.join(m => box.push(m), { v: PROTOCOL, ...o }); return { id, box, p: room.players.get(id), do: m => room.message(id, m), last: k => box.filter(m => m.k === k).at(-1) }; };
const stand = (v, x, z) => { v.p.x = x; v.p.z = z; };
const run = (room, s) => { for (let i = 0; i < s * 60; i++) room.step(1 / 60); };

test('every place holds together: links lead somewhere, and anchors, seats and people are not inside walls', () => {
  for (const [id, s] of Object.entries(SECTORS)) {
    for (const [n, a] of Object.entries(s.anchors)) for (const av of Object.values(AVATARS)) { const p = collide(id, { x: a[0], z: a[1] }, av.r); assert.ok(Math.hypot(p.x - a[0], p.z - a[1]) < 0.02, `${id}.${n} is blocked`); }
    for (const [n, l] of Object.entries(s.links)) { assert.ok(resolve(l.to[0] === 'home' ? 'home:abcdef12' : l.to[0])?.anchors[l.to[1]], `${id}.${n} leads nowhere`); const p = collide(id, { x: l.at[0], z: l.at[1] }, 0.5); assert.ok(Math.hypot(p.x - l.at[0], p.z - l.at[1]) < 2.2, `${id}.${n} cannot be reached`); }
    for (const [n, t] of Object.entries(s.things)) { const p = collide(id, { x: t.at[0], z: t.at[1] }, 0.5); assert.ok(Math.hypot(p.x - t.at[0], p.z - t.at[1]) < 2.4, `${id}.${n} cannot be reached`); }
  }
  for (const [id, d] of Object.entries(PEOPLE)) if (id !== 'charlie' && SECTORS[d.sector]) for (const at of d.path) { const p = collide(d.sector, { x: at[0], z: at[1] }, 0.3); assert.ok(Math.hypot(p.x - at[0], p.z - at[1]) < 0.02, `${id} stands inside something at ${at}`); }
  assert.ok(floorAt('garden', 13.5, -20) > 3.5 && floorAt('garden', 13.5, -20, 0) < 1, 'stairs are climbed, not jumped');
});
test('people walk their rounds without crossing walls', () => {
  for (const [id, d] of Object.entries(PEOPLE)) { if (id === 'charlie' || !SECTORS[d.sector]) continue; for (let i = 0; i < d.path.length; i++) { const a = d.path[i], b = d.path[(i + 1) % d.path.length]; for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, p = collide(d.sector, { x, z }, 0.2); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.02, `${id} walks through something near ${x.toFixed(1)}, ${z.toFixed(1)}`); } } }
});
test('a client cannot teleport, reach across a room or use a link from far away', () => {
  const room = createRoom(), a = visitor(room, { name: 'A' }); a.do({ k: 'move', x: 3, z: -30, epoch: a.p.epoch }); assert.equal(a.p.z, 27); assert.ok(a.last('place'));
  a.do({ k: 'go', link: 'ring' }); assert.equal(a.p.sector, 'street'); a.do({ k: 'use', id: 'valve' }); assert.deepEqual(a.p.items, []);
  a.do({ k: 'go', link: '__proto__' }); a.do({ k: 'constructor' }); a.do({ k: 'use', id: 'constructor' }); a.do({ k: 'move', x: NaN, z: 'x', epoch: a.p.epoch }); assert.ok(Number.isFinite(a.p.x));
});
test('found things are found once, shown in the cabinet, and three of them change the garden and the telephone', () => {
  const mem = {}, store = { get: k => mem[k] || null, set: (k, v) => { mem[k] = structuredClone(v); } }, room = createRoom({ store }), key = 'k'.repeat(24), a = visitor(room, { name: 'Ada', key, tab: '1' });
  assert.equal(destination('street', 'phone', room.world)[0], 'ring');
  stand(a, -14, 5); a.do({ k: 'use', id: 'valve' }); a.do({ k: 'use', id: 'valve' }); assert.deepEqual(a.p.items, ['valve']);
  a.p.sector = 'garden'; for (const t of ['fish', 'hour']) { stand(a, ...SECTORS.garden.things[t].at); a.do({ k: 'use', id: t }); } assert.equal(a.p.items.length, 3);
  a.p.sector = 'bar'; stand(a, -9, 3.9); for (let i = 0; i < 3; i++) a.do({ k: 'use', id: 'cabinet' }); assert.equal(room.world.cabinet.length, 3); assert.equal(a.p.items.length, 0); assert.ok(room.world.eclipse);
  assert.equal(destination('street', 'phone', room.world)[0], 'garden'); assert.ok(!JSON.stringify(a.last('world')).includes(key), 'nobody is sent a visitor key');
  a.p.sector = 'garden'; stand(a, ...SECTORS.garden.things.fish.at); a.do({ k: 'use', id: 'fish' }); assert.equal(a.p.items.length, 0, 'no second copy while the first is on show');
  room.leave(a.id); const again = visitor(createRoom({ store }), { key, tab: '2' }); assert.equal(again.p.name, 'Ada'); assert.equal(again.p.seen.length >= 1, true);
});
test('names and speech are cleaned, and talking has a limit', () => {
  const room = createRoom(), a = visitor(room, { name: '  Zed\u202e\u0000  the   Very Long Named One ' }), b = visitor(room, { name: 'B' }); assert.ok(a.p.name.length <= LIMITS.name && !/[\u202e\u0000]/.test(a.p.name));
  for (let i = 0; i < 20; i++) a.do({ k: 'say', text: 'x'.repeat(500) }); const said = b.box.filter(m => m.k === 'say'); assert.ok(said.length <= 4 && said[0].text.length === LIMITS.say);
});
test('a party needs both people to agree, then any link takes both to the same place', () => {
  const room = createRoom(), a = visitor(room, { name: 'A' }), b = visitor(room, { name: 'B' }), c = visitor(room, { name: 'C' });
  b.do({ k: 'party', op: 'yes', id: a.id }); assert.equal(b.p.party, null, 'no joining uninvited'); a.do({ k: 'party', op: 'ask', id: b.id }); b.do({ k: 'party', op: 'yes', id: a.id }); assert.ok(a.p.party && a.p.party === b.p.party);
  for (const v of [a, b, c]) stand(v, 7.5, 3); a.do({ k: 'go', link: 'bar' }); assert.deepEqual([a.p.sector, b.p.sector, c.p.sector], ['bar', 'bar', 'street']); assert.equal(b.last('travel').link, 'bar');
  b.do({ k: 'party', op: 'stay', on: true }); run(room, 1); stand(a, 8, 0); a.do({ k: 'go', link: 'tv' }); assert.deepEqual([a.p.sector, b.p.sector], ['garden', 'bar'], 'someone who chose to stay is left alone');
});
test('boxing: only fists, clean hits hurt, the guard helps, a slip makes a cross miss', () => {
  const fight = second => { const b = createBout({ id: 'a' }, { id: 'b' }, { seed: 3 }); for (let i = 0; i < 60 * 3.1; i++) b.step(); let got = { clean: 0, guarded: 0, miss: 0 }; for (let i = 0; i < 60 * 6; i++) { const near = Math.hypot(b.sim.a.x - b.sim.b.x, b.sim.a.z - b.sim.b.z) < 1.15; b.step({ f: near ? 0 : 1, s: 0, btn: near && i % 40 < 3 ? BTN.TR : 0 }, second(i, b)); for (const e of b.events) if (e.who === 0 && e.type in got) got[e.type]++; } return { got, hp: b.sim.b.hp }; };
  const open = fight(() => ({ f: 0, s: 0, btn: 0 })), guard = fight(() => ({ f: 0, s: 0, btn: BTN.GUARD })), slip = fight((i, b) => ({ f: 0, s: 1, btn: b.sim.a.state === 'attack' ? SLIP : 0 }));
  assert.ok(open.got.clean >= 5, JSON.stringify(open)); assert.ok(guard.got.guarded > guard.got.clean && guard.hp > open.hp, JSON.stringify(guard)); assert.ok(slip.got.miss > 0 && slip.got.clean < open.got.clean, JSON.stringify(slip));
});
test('boxing: knockdowns are counted, can be beaten, and the third one ends it', () => {
  const b = createBout({ id: 'a' }, { id: 'b' }, { seed: 5 }), seen = []; let k = 0;
  for (let i = 0; i < 60 * 200 && !b.over; i++) { const near = Math.hypot(b.sim.a.x - b.sim.b.x, b.sim.a.z - b.sim.b.z) < 1.1; b.step({ f: near ? 0 : 1, s: 0, btn: near && i % 36 < 3 ? BTN.CI : 0 }, { f: 0, s: 0, btn: b.phase === 'count' && ++k % 8 < 3 ? BTN.SQ : 0 }); for (const e of b.events) seen.push(e.type); }
  assert.equal(b.downs[1], 3); assert.equal(seen.filter(x => x === 'up').length, 2); assert.deepEqual([b.over.winner, b.over.method], [0, 'Technical knockout']);
  const still = createBout({ id: 'a' }, { id: 'b' }, { seed: 5 }); for (let i = 0; i < 60 * 120 && !still.over; i++) { const near = Math.hypot(still.sim.a.x - still.sim.b.x, still.sim.a.z - still.sim.b.z) < 1.1; still.step({ f: near ? 0 : 1, s: 0, btn: near && i % 36 < 3 ? BTN.CI : 0 }); } assert.equal(still.over.method, 'Knockout');
});
test('boxing: the Kid can be fought to a finish, three rounds go to the cards, and leaving is a walkover', () => {
  const quiet = createBout({ id: 'a' }, { id: 'b' }, { rules: { round: 2, rest: 1 } }); for (let i = 0; i < 60 * 30 && !quiet.over; i++) quiet.step(); assert.equal(quiet.over.method, 'Draw'); assert.equal(quiet.cards[0].length, 3);
  const kid = createBout({ id: 'a' }, { id: 'kid' }, { seed: 9, ai: 'normal' }); let hits = 0; for (let i = 0; i < 60 * 240 && !kid.over; i++) { kid.step({ f: 0, s: 0, btn: 0 }); hits += kid.events.filter(e => e.type === 'clean' && e.who === 1).length; } assert.ok(hits > 4 && kid.over && kid.over.winner === 1, 'the Kid fights back');
  const room = createRoom(), a = visitor(room, { name: 'A' }), b = visitor(room, { name: 'B' }), c = visitor(room, { name: 'C' }); for (const v of [a, b, c]) { v.p.sector = 'ring'; stand(v, 6, 7); } a.do({ k: 'use', id: 'bell' }); assert.ok(room.waiting && !room.bout); b.do({ k: 'use', id: 'bell' }); assert.ok(room.bout); c.do({ k: 'use', id: 'bell' }); assert.match(c.last('note').text, /bout on/);
  run(room, 4); assert.equal(c.last('snap').bout.phase, 'fight', 'a spectator sees the same bout'); c.do({ k: 'box', f: 1, s: 0, btn: 1 }); room.leave(b.id); assert.equal(room.bout.over.method, 'Walkover'); assert.equal(a.p.wins, 1); assert.ok(!a.p.items.includes('belt'), 'no belt for a walkover'); run(room, 7); assert.equal(room.bout, null); assert.equal(a.p.sector, 'ring');
});
test('two real clients over sockets: they meet, travel together, and one watches the other box', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'n0nn-')), data = path.join(dir, 'd.json'), s = await serve({ port: 0, data, quiet: true }); t.after(async () => { await s.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const connect = async h => { const ws = new WebSocket(s.url), box = []; ws.onmessage = e => box.push(JSON.parse(e.data)); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); const send = m => ws.send(JSON.stringify(m)); send({ ...HELLO, ...h }); const until = async (f, ms = 4000) => { const t0 = Date.now(); for (;;) { const m = box.findLast(f); if (m) return m; if (Date.now() - t0 > ms) throw new Error('timed out: ' + f); await sleep(15); } }; const w = await until(m => m.k === 'welcome'); return { ws, box, send, until, id: w.id, epoch: () => Math.max(...box.filter(m => m.epoch).map(m => m.epoch)) }; };
  const a = await connect({ name: 'Human', avatar: 'human', key: 'a'.repeat(20), tab: 'a' }), b = await connect({ name: 'Shark', avatar: 'shark', key: 'b'.repeat(20), tab: 'b' });
  assert.equal((await a.until(m => m.k === 'roster' && m.players.length === 2)).players[1].avatar, 'shark'); a.send({ k: 'move', x: -2, y: 0, z: 25.5, yaw: 1, v: 2, epoch: a.epoch() }); const row = (await b.until(m => m.k === 'snap' && m.p.some(p => p[0] === a.id && p[3] === 25.5))).p.find(p => p[0] === a.id); assert.equal(row[1], -2);
  a.send({ k: 'party', op: 'ask', id: b.id }); await b.until(m => m.k === 'ask'); b.send({ k: 'party', op: 'yes', id: a.id }); await a.until(m => m.k === 'roster' && m.players.every(p => p.party));
  for (const c of [a, b]) Object.assign(s.room.players.get(c.id), { x: 7.6, z: 3 }); a.send({ k: 'go', link: 'bar' }); for (const c of [a, b]) assert.equal((await c.until(m => m.k === 'travel')).sector, 'bar');
  for (const c of [a, b]) Object.assign(s.room.players.get(c.id), { x: 8, z: 0, away: 0 }); b.send({ k: 'go', link: 'tv' }); for (const c of [a, b]) await c.until(m => m.k === 'travel' && m.sector === 'garden'); await a.until(m => m.k === 'snap' && m.s === 'garden' && m.p.length === 2);
  Object.assign(s.room.players.get(a.id), { x: -11, z: -2 }); a.send({ k: 'use', id: 'fish' }); await a.until(m => m.k === 'you' && m.items.includes('moonfish')); await b.until(m => m.k === 'took' && m.id === a.id);
  for (const c of [a, b]) Object.assign(s.room.players.get(c.id), { sector: 'ring', x: 5, z: 6.5 }); a.send({ k: 'use', id: 'bell' }); await a.until(m => m.k === 'note' && /up next/.test(m.text)); a.send({ k: 'use', id: 'bell' }); const v = await b.until(m => m.k === 'snap' && m.bout && m.bout.phase === 'fight', 6000); assert.equal(v.bout.corners[0].name, 'Human');
  a.ws.close(); await b.until(m => m.k === 'snap' && m.bout && m.bout.over && m.bout.over.method === 'Walkover'); const a2 = await connect({ key: 'a'.repeat(20), tab: 'a2' }); assert.ok((await a2.until(m => m.k === 'you')).items.includes('moonfish'), 'possessions survive a reconnect');
  a2.ws.close(); b.ws.close();
});
test('the server refuses strangers: other sites, other files, junk and oversized messages', async t => {
  const s = await serve({ port: 0, quiet: true }); t.after(() => s.close()); const base = 'http://127.0.0.1:' + s.port;
  for (const p of ['/package.json', '/tools/neural-net/server.mjs', '/assets/../package.json', '/assets/%2e%2e/package.json', '/.git/config', '/supabase/README.md']) assert.equal((await fetch(base + p)).status, 404, p); assert.equal((await fetch(base + '/neural-net/health')).status, 200);
  const closed = (o, first) => new Promise(ok => { const w = new WebSocket(s.url, o); w.onopen = () => first && w.send(first); w.onclose = () => ok(true); w.onerror = () => ok(true); setTimeout(() => ok(false), 1500); });
  assert.ok(await closed({ headers: { origin: 'https://example.com' } })); assert.ok(await closed({}, '{nope')); assert.ok(await closed({}, JSON.stringify({ ...HELLO, name: 'x'.repeat(LIMITS.bytes + 500) }))); assert.equal(s.room.players.size, 0);
});
