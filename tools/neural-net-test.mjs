// The Neural-Net without a picture: the room's rules, the boxing, and two real clients over real sockets. node --test tools/neural-net-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { serve } from './neural-net/server.mjs';
import { createRoom } from '../projects/templates/neural-net/room.js';
import { createBout, SLIP, BTN } from '../projects/templates/neural-net/boxing.js';
import { resolve, dial, publish, eastOrder, AUTHORED, suggest } from '../projects/templates/neural-net/worlds.js';
import { STOPS, RELAYS, ORDER, PERIOD, offers, blackout } from '../projects/templates/neural-net/sim.js';
import { route } from '../projects/templates/neural-net/night.js';
import { fromCore } from '../projects/templates/neural-net/fromcore.js';
import { BODIES } from '../projects/templates/neural-net/bodies.js';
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
const shelf = () => { const mem = {}; return { mem, get: k => mem[k] ?? null, set: (k, v) => { if (v === null) delete mem[k]; else mem[k] = structuredClone(v); } }; }, KEY = c => c.repeat(24);
test('the same words reach the same place on every machine, and different words do not', () => {
  assert.equal(dial('  Winter SHARK!! '), dial('winter shark')); const a = resolve(dial('winter shark')), b = resolve(dial('winter shark')), c = resolve(dial('paper crown')); assert.equal(JSON.stringify(a.spec()), JSON.stringify(b.spec())); assert.notEqual(JSON.stringify(a.spec()), JSON.stringify(c.spec()));
  for (const w of ['winter shark', 'the kitchen at night', 'zzz', '1', 'moon moon moon']) { const p = resolve(dial(w)); assert.ok(p?.anchors.start, w); for (const [n, l] of Object.entries(p.links)) assert.ok(resolve(l.to[0])?.anchors[l.to[1]], `${w}: ${n} leads nowhere`); assert.ok(Object.values(p.links).some(l => !l.to[0].startsWith('~')), w + ' has no way back to a permanent place'); }
  for (const [id, w] of Object.entries(AUTHORED)) for (const [n, l] of Object.entries(w.links)) assert.ok(resolve(l.to[0])?.anchors[l.to[1]], `${id}.${n} leads nowhere`); assert.ok(suggest(['~winter shark'], 'street').every(w => resolve(dial(w))));
});
test('dialling goes through the room: any words work, rubbish does not, and a party goes together', () => {
  const room = createRoom(), a = visitor(room, { name: 'Ada' }), b = visitor(room, { name: 'Bo' }); a.do({ k: 'party', op: 'ask', id: b.id }); b.do({ k: 'party', op: 'yes', id: a.id }); a.do({ k: 'dial', to: 'Paper Crown' }); assert.equal(a.p.sector, '~paper crown'); assert.equal(b.p.sector, '~paper crown');
  for (const bad of ['', '   ', '!!!', null, 7, {}, '__proto__', 'pub:nothing', 'home:zzz']) { const was = a.p.sector; a.do({ k: 'dial', to: bad }); assert.ok(resolve(a.p.sector), 'left nowhere by ' + String(bad)); if (typeof bad !== 'string' || !bad.trim()) assert.equal(a.p.sector, was); }
});
test('a home is private until it is opened, keeps what is put in it, and nobody else can change it', () => {
  const store = shelf(), room = createRoom({ store }), a = visitor(room, { name: 'Ada', key: KEY('a'), tab: '1' }), b = visitor(room, { name: 'Bo', key: KEY('b'), tab: '2' }), id = 'home:' + a.p.pid; assert.ok(!id.includes(KEY('a')), 'the key is in the address');
  a.do({ k: 'dial', to: id }); assert.equal(a.p.sector, id); b.do({ k: 'dial', to: id }); assert.equal(b.p.sector, 'street'); a.do({ k: 'rooms', things: [{ p: 'crystal2', x: 1, y: 0, z: 1, r: 0, s: 1 }, { p: '<b>', x: NaN }] }); assert.equal(a.last('rooms').things.length, 1);
  assert.equal(b.last('roster').players.find(p => p.id === a.id).sector, null, 'others are told that somebody is at home'); a.do({ k: 'rooms', open: true }); run(room, 1); b.do({ k: 'dial', to: id }); assert.equal(b.p.sector, id); b.do({ k: 'rooms', things: [] }); assert.equal(store.mem['h:' + a.p.pid].things.length, 1);
  const again = createRoom({ store }), a2 = visitor(again, { name: 'Ada', key: KEY('a'), tab: '1' }); assert.equal(a2.p.pid, a.p.pid); a2.do({ k: 'dial', to: id }); assert.equal(a2.last('rooms').things.length, 1);
});
test('forgetting leaves nothing behind', () => {
  const store = shelf(), room = createRoom({ store }), a = visitor(room, { name: 'Ada', key: KEY('a'), tab: '1' }); a.do({ k: 'dial', to: 'home:' + a.p.pid }); a.do({ k: 'rooms', things: [{ p: 'crystal2', x: 1, y: 0, z: 1, r: 0, s: 1 }] }); a.do({ k: 'echo', on: true, text: 'back soon' }); assert.ok(JSON.stringify(store.mem).includes('back soon')); a.do({ k: 'forget' }); room.leave(a.id); run(room, 1); const left = JSON.stringify(store.mem); assert.ok(!left.includes('Ada') && !left.includes('back soon') && !left.includes(a.p.pid), left);
});
test('a recording says only what its owner wrote, under their name, and can be taken away', () => {
  const room = createRoom({ store: shelf() }), a = visitor(room, { name: 'Ada', key: KEY('a'), tab: '1' }), b = visitor(room, { name: 'Bo', key: KEY('b'), tab: '2' }); a.do({ k: 'echo', on: true, text: 'Water the oak <script>' }); room.leave(a.id); run(room, 40); const e = b.last('world').echoes; for (const q of e) assert.equal(q.name, 'Ada'); assert.ok(!JSON.stringify(e).includes('<script>'));
});
test('the Eastern District is the same for everybody, uses every block once, and changes', () => {
  for (let e = 0; e < 40; e++) { const o = eastOrder(e); assert.deepEqual(o, eastOrder(e)); assert.deepEqual(o.map(q => q.b).sort((x, y) => x - y), [...Array(16).keys()]); } assert.notDeepEqual(eastOrder(1), eastOrder(2));
  let now = 1.7e12; const room = createRoom({ now: () => now }), a = visitor(room, { name: 'A' }); a.p.sector = 'exchange'; const d = Object.entries(AUTHORED.exchange.things).find(([, t]) => t.act === 'defrag'); stand(a, ...d[1].at); a.do({ k: 'use', id: d[0] }); assert.ok(a.last('defrag').soon); for (let i = 0; i < 660; i++) { now += 1000 / 60; room.step(1 / 60); } const m = a.box.filter(q => q.k === 'defrag' && !q.soon); assert.equal(m.length, 1); assert.equal(m[0].epoch, m[0].from + 1);
});
test('a character from the Builder is kept as plain numbers and words, and anything else in it is dropped', () => {
  const room = createRoom(), look = { sex: 0.4, tone: '#aa7755', top: { style: 'tee', color: '#fff' } }, a = visitor(room, { name: 'A', avatar: 'mine', look }), b = visitor(room, { name: 'B' }); void a; const got = b.box.filter(m => m.k === 'look').at(-1)?.look; assert.ok(got && got.tone === '#aa7755');
  for (const bad of [{ img: 'data:image/png;base64,AAAA' }, { u: 'https://x.example/a.png' }, { p: '../../secret' }, { h: '<img onerror=1>' }, { big: 'x'.repeat(9000) }]) { const r = createRoom(), c = visitor(r, { name: 'C', avatar: 'mine', look: bad }), w = visitor(r, { name: 'W' }), t = JSON.stringify(w.box); void c; for (const s of ['data:', 'https:', '../', '<img', 'xxxx']) assert.ok(!t.includes(s), 'passed on ' + s); }
});
test('a world made in Core becomes a place, and one that would hurt is refused', () => {
  for (const f of fs.readdirSync('worlds/neural').filter(f => f !== 'index.json')) { const id = f.slice(0, -5); assert.deepEqual(publish(id, JSON.parse(fs.readFileSync('worlds/neural/' + f, 'utf8'))), [], id); assert.ok(resolve('pub:' + id).film); assert.ok(typeof resolve('pub:' + id).spec() === 'object'); }
  for (const bad of [null, {}, { format: 'n0.neural-place/1' }, { format: 'n0.neural-place/1', name: 'x'.repeat(500), scene: { things: Array(90000).fill({}) } }, { format: 'n0.neural-place/1', name: 'x', scene: { things: [{ kit: 'rock', at: [0, 0], scatter: { count: 1e9, radius: 5 } }] } }, { format: 'n0.neural-place/1', name: 'x', scene: { pictures: { a: 'https://x.example/a.png' }, things: [] } }]) assert.ok(publish('bad', bad).length, 'took ' + JSON.stringify(bad)?.slice(0, 60)); assert.equal(resolve('pub:bad'), null); assert.throws(() => fromCore({ hello: 1 }, { name: 'x' }));
});
test('there are at least twenty-five more bodies, each with files that are really there', () => {
  const lib = JSON.parse(fs.readFileSync('assets/neural/library.json', 'utf8')), text = JSON.stringify(lib); let n = 0; for (const [k, b] of Object.entries(BODIES)) { if (!b.lib) continue; n++; assert.ok(text.includes('"' + b.lib + '"'), k + ' has no model'); assert.ok(b.speed > 0 && b.r > 0 && b.cam.length === 2, k); } assert.ok(n >= 25, n + ' bodies');
});
test('gravity is shared, and comes back by itself', () => {
  const room = createRoom(), a = visitor(room, { name: 'A' }), b = visitor(room, { name: 'B' }); a.p.sector = 'exchange'; stand(a, ...AUTHORED.exchange.things.gravity.at); a.do({ k: 'use', id: 'gravity' }); assert.ok(b.last('world').gravity < 1); run(room, 122); assert.equal(b.last('world').gravity, 1);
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

test('a room on its own keeps the same night: a blackout is mended, a parcel is walked, a candle is paid for', () => {
  let now = PERIOD * 1000 * 12 * 200 + 61000; const room = createRoom({ now: () => now, store: shelf() }), v = visitor(room, { name: 'Ines', key: KEY('n'), tab: '1' }), { id, p, box: got } = v, last = () => got.filter(m => m.k === 'sim').at(-1), at = (s, x, z) => Object.assign(p, { sector: s, x, z });
  const b = blackout(now / 1000); assert.ok(b.on); room.step(0.1); at(b.place, 0, 99); room.message(id, { k: 'hold', i: 0 }); assert.equal(last().done[0], 0, 'from far away'); RELAYS[b.place].forEach((r, i) => { at(b.place, r[0], r[2]); for (let n = 0; n < 30; n++) { now += 500; room.step(0.5); room.message(id, { k: 'hold', i }); } }); assert.equal(last().over, true); const pay = p.sim.coins; assert.ok(pay >= 15 && pay <= 40); assert.equal(got.filter(m => m.k === 'lit').length, 1);
  const o = offers(now / 1000)[1]; room.message(id, { k: 'job', op: 'take', n: 1 }); const go = i => at(STOPS[i][0], STOPS[i][2], STOPS[i][3]), touch = () => room.message(id, { k: 'job', op: 'touch' }); go(o.to); touch(); assert.equal(p.sim.job.got, 0); go(o.from); touch(); assert.ok(p.sim.job.got); room.message(id, { k: 'dial', to: 'elm' }); assert.equal(p.sector, STOPS[o.from][0]); go(o.to); touch(); assert.equal(p.sim.coins, pay, 'too soon'); now += 11000; touch(); touch(); assert.equal(p.sim.coins, pay + o.pay);
  room.message(id, { k: 'trace', kind: 'candle' }); assert.equal(p.sim.coins, pay + o.pay - 4); assert.equal(last().traces.length, 1); room.message(id, { k: 'trace', kind: 'constructor' }); room.message(id, { k: 'hold', i: '0' }); room.message(id, { k: 'job', op: 'take', n: 99 }); });
test('every parcel can be walked to where it is going', () => { for (const a of new Set(STOPS.map(s => s[0]))) for (const b of [...ORDER, ...STOPS.map(s => s[0])]) if (a !== b) assert.ok(route(a, b)?.doors <= 5, a + ' to ' + b); });
