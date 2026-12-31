// One room of the Neural-Net: the only authority on who is where, who owns what, who won. It has no sockets and no clock of its own, so exactly this code runs inside the
// WebSocket server (tools/neural-net/server.mjs) and inside the page when you play alone. A client asks; the room decides. Movement is the one thing a client leads, and it is
// held to a speed budget, the edges of the place and the reach of whatever is being touched.
import { world as at, roundOf, AVATARS, TINTS, ITEMS, DRINKS, TRACKS, EMOTES, PEOPLE, LIMITS, RING, KID, PROTOCOL, destination, clampTo } from './data.js';
import { createBout, DT } from './boxing.js';
import { resolve, dial, hatchOpen, DEFRAG, HOME } from './worlds.js';
import { hash } from './symbols.js';
import { Sim } from './sim.js';
import {createRankedArcade} from './arcade-ranked-room.js';

const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d), r2 = v => Math.round(v * 100) / 100, own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const cleanText = (s, n) => Array.from(String(s ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, n).join('');

// nobody's chat carries a link or a phone number out of here
export const safeText = s => s.replace(/\b(?:https?:\/\/|www\.)\S+/gi, '[link]').replace(/\+?\d[\d ().-]{7,}\d/g, '[number]');
/** The public name of a visitor's rooms. Made from their secret and useless for guessing it. */
export const publicId = key => hash('a', key).toString(36).padStart(7, '0').slice(0, 7) + hash('b', key).toString(36).padStart(5, '0').slice(0, 5);
// A character from the Character Builder, cut down to what drawing it needs: numbers, short words, small lists. Anything else is refused.
export function cleanLook(v) { let n = 0; const ok = (x, d) => { if (++n > 700 || d > 5) return false; if (x === null || typeof x === 'boolean') return true; if (typeof x === 'number') return Number.isFinite(x); if (typeof x === 'string') return x.length <= 80 && !/[<>]|:\/\/|\.\.|^data:/i.test(x); if (Array.isArray(x)) return x.length <= 64 && x.every(y => ok(y, d + 1)); return typeof x === 'object' && Object.keys(x).every(k => /^[\w.:|/ -]{1,60}$/.test(k) && k !== '__proto__' && k !== 'constructor' && ok(x[k], d + 1)); }; return v && typeof v === 'object' && !Array.isArray(v) && ok(v, 0) && JSON.stringify(v).length <= LIMITS.look ? structuredClone(v) : null; }
export const GRAVITY = [1, 0.45, 0.15, 1.7];
const ACTS = new Set(['chest', 'arrange', 'orchid', 'echo', 'notice', 'play', 'fortune', 'home', 'residenceExit', 'race', 'finish', 'grow', 'channel', 'galleryDesk']);   // these open something on the visitor's own screen; the room has no part in it

export function createRoom(o = {}) {
  const clock = o.now || Date.now;
  const store = o.store || { get: () => null, set: () => {} }, players = new Map();
  const world = { juke: 0, jukeAt: 0, cabinet: [], eclipse: false, echoes: [], pieces: [1, 3, 2], t: 0, ...(store.get('world') || {}) }; world.t = 0; world.jukeAt = 0; world.gravity = 0; world.nodes = [0, 0, 0, 0, 0];
  let gravT = 0, shift = 0, warned = false, calm = 0; const east = () => { const s = clock() / 1000 + shift; return { epoch: Math.floor(s / DEFRAG.every), left: DEFRAG.every - s % DEFRAG.every }; }; let epoch = east().epoch; const whole = () => world.pieces.every(v => v === 0);
  const people = Object.entries(PEOPLE).map(([id, d], i) => ({ id, d, x: d.path[0][0], z: d.path[0][1], yaw: d.face || 0, i: 0, wait: d.wait * (0.4 + i * 0.13 % 0.6), line: i, v: 0, on: d, sector: d.sector }));
  let sim = null, seq = 0, acc = 0, snapT = 0, bout = null, wait = null, boutIn = [null, null], boutQ = [];
  const saveWorld = () => store.set('world', { juke: world.juke, cabinet: world.cabinet, eclipse: world.eclipse, echoes: world.echoes, pieces: world.pieces, traces: sim?.traces || [], kept: sim?.kept || [] });
  const profile = p => ({ name: p.name, avatar: p.avatar, tint: p.tint, items: p.items, wins: p.wins, losses: p.losses, seen: p.seen, look: p.look, echo: p.echo, sim: p.sim });
  const save = p => { if (p.key) store.set('p:' + p.key, profile(p)); };
  const tell = (p, m) => { try { p.send(m); } catch { /* the socket is closing; leave() follows */ } };
  const all = (m, sector) => { for (const p of players.values()) if (!sector || p.sector === sector) tell(p, m); };
  const ranked=createRankedArcade({clock,store,random:o.rankRandom,ownerOf:o.rankOwner,resolve,tell,all,safeName:name=>safeText(cleanText(name,LIMITS.name))});
  sim = new Sim({ clock, tell, all, keep: p => { save(p); saveWorld(); }, traces: world.traces || [], kept: world.kept || [] }); const simView = p => tell(p, sim.view(p));
  // where somebody is, is theirs to tell: in rooms and in places made of typed words, only the people who are there or travelling with them are told
  const pub = (p, q) => ({ id: p.id, name: p.name, avatar: p.avatar, tint: p.tint, sector: p === q || p.sector === q.sector || (p.party && p.party === q.party) || !(at(p.sector).private || at(p.sector).made) ? p.sector : null, party: p.party, wins: p.wins });
  const roster = () => { for (const q of players.values()) tell(q, { k: 'roster', players: [...players.values()].map(p => pub(p, q)) }); };
  const homeOf = id => ({ things: [], door: null, open: false, name: '', ...(o.homeOf?.(id) || store.get('h:' + id) || {}) });
  const mayEnter = (p, sector) => { if (o.privateStart) return sector === o.privateStart; if (sector.startsWith('private:')) return false; if (!sector.startsWith('home:')) return true; const id = sector.slice(5); return id === p.pid || (o.mayEnter ? o.mayEnter(id) : homeOf(id).open) || [...players.values()].some(q => q.pid === id && q.party && q.party === p.party); };
  const count = sector => { let n = 0; for (const p of players.values()) if (p.sector === sector) n++; return n; };
  const rooms = p => { if (!p.sector.startsWith('home:')) return; const id = p.sector.slice(5), h = homeOf(id); tell(p, { k: 'rooms', id, owner: h.name || p.name, things: h.things, door: h.door, open: h.open, mine: id === p.pid }); };
  const you = p => tell(p, { k: 'you', items: p.items, wins: p.wins, losses: p.losses, seen: p.seen, hold: p.hold, home: p.pid, echo: p.echo || null });
  const say = (p, text) => tell(p, { k: 'note', text });
  const near = (p, at, reach = LIMITS.reach) => Math.hypot(p.x - at[0], p.z - at[1]) <= reach;
  const fighting = p => !!bout && bout.corners.some(c => c.id === p.id);

  function put(p, sector, anchor, spread = 0) {
    const w = at(sector), a = w.anchors[anchor] || w.anchors.start || Object.values(w.anchors)[0], s = spread ? (spread % 2 ? 1 : -1) * Math.ceil(spread / 2) * 0.95 : 0;
    p.sector = sector; p.x = a[0] + Math.cos(a[2]) * s; p.z = a[1] - Math.sin(a[2]) * s; clampTo(sector, p); p.yaw = a[2]; p.y = 0; p.flip = p.u = 0; p.seat = null; p.budget = w.laws?.slack || LIMITS.slack; p.epoch++;
    if (!p.seen.includes(sector)) { p.seen.push(sector); const made = p.seen.filter(s => s[0] === '~'); if (made.length > 40) p.seen.splice(p.seen.indexOf(made[0]), 1); save(p); you(p); }
  }
  function travel(p, link) {
    const l = at(p.sector).links[link]; let to = destination(p.sector, link, world); if (!to) return;
    if (!near(p, l.at, Math.max(l.reach || 0, LIMITS.reach) + 1)) return say(p, 'Move closer.'); if (l.needs === 'hatch' && !hatchOpen(epoch)) return say(p, 'The hatch is shut in this arrangement. Come back after the next defragmentation.');
    if (to[0] === 'home') to = ['home:' + p.pid, to[1]]; if (l.own) { const d = homeOf(p.sector.slice(5)).door; if (d && resolve(d)) to = [d, 'start']; } go(p, to[0], to[1], link, l.at);
  }
  // every journey ends here, so there is one place that can refuse one and nobody is ever left between two
  function go(p, sector, anchor, link, from2) {
    if (fighting(p) || p.away > 0) return; if (!at(sector)) return say(p, 'Nothing answers at that address.'); if (!mayEnter(p, sector)) return say(p, 'That door is locked. Its owner can open it or bring you in.'); if (count(sector) >= LIMITS.here) return say(p, 'It is full in there. Try again in a minute.');
    const from = p.sector; if (wait && wait.id === p.id) wait = null;
    // a party in the same place goes together, unless a member has said they would rather stay
    const crew = [p, ...(p.party ? [...players.values()].filter(q => q !== p && q.party === p.party && q.sector === from && !q.stay && !fighting(q) && (!from2 || near(q, from2, 16))) : [])];
    crew.forEach((q, i) => { if (wait && wait.id === q.id) wait = null; put(q, sector, anchor, i); q.away = 0.6; tell(q, { k: 'travel', from, link, lead: p.id, sector: q.sector, anchor, x: r2(q.x), z: r2(q.z), yaw: r2(q.yaw), epoch: q.epoch }); rooms(q); simView(q); });
    all({ k: 'gone', ids: crew.map(q => q.id), link }, from); roster();
  }
  function give(p, item) { if (p.items.includes(item)) return false; p.items.push(item); save(p); you(p); return true; }
  function use(p, id) {
    const s = at(p.sector);
    if (id?.startsWith?.('echo:')) { const e = world.echoes.find(q => 'echo:' + q.id === id); return e && all({ k: 'say', id, npc: true, text: e.text || '(nothing recorded)' }, p.sector); }
    if (own(PEOPLE, id)) { const n = people.find(q => q.id === id); if (n.sector !== p.sector || !near(p, [n.x, n.z], 4.2)) return; n.line = (n.line + 1) % n.d.lines.length; n.hush = 4; if (n.on.path.length > 1) n.yaw = Math.atan2(p.x - n.x, p.z - n.z); return all({ k: 'say', id, npc: true, text: news(n) || n.d.lines[n.line] }, p.sector); }
    if (!own(s.things, id)) return; const t = s.things[id]; if (!near(p, t.at, t.reach || LIMITS.reach)) return say(p, 'Move closer.');
    if (Number.isFinite(t.floorY) && Math.abs(p.y-t.floorY)>1.6) return say(p, 'Reach the upper platform first.');
    if (t.needs === 'repaired' && !whole()) return say(p, 'It is in three pieces. Turn them until the walls meet.');
    if (t.act) return act(p, t);
    if (t.item) { if (p.items.includes(t.item) || world.cabinet.some(c => c.key === p.key && c.item === t.item)) return say(p, 'You already have ' + ITEMS[t.item].name.toLowerCase() + '.'); give(p, t.item); return all({ k: 'took', id: p.id, item: t.item }, p.sector); }
    if (t.seat) { if ([...players.values()].some(q => q !== p && q.sector === p.sector && q.seat === id)) return say(p, 'Somebody is sitting there.'); p.seat = id; p.x = t.at[0]; p.z = t.at[1]; p.yaw = t.seat[1]; p.epoch++; return tell(p, { k: 'seat', id, epoch: p.epoch }); }
    if (id === 'counter') { p.hold = DRINKS[(p.round = (p.round ?? -1) + 1) % DRINKS.length]; you(p); return all({ k: 'pour', id: p.id, drink: p.hold }, p.sector); }
    if (id === 'juke') { world.juke = (world.juke + 1) % TRACKS.length; world.jukeAt = world.t; saveWorld(); return all({ k: 'juke', i: world.juke, by: p.name }); }
    if (id === 'cabinet') return cabinet(p);
    if (id === 'bell') return bell(p);
  }
  const news = n => { if (!n.d.news || n.line % 2) return null; const e = east(), m = Math.round(e.left / 60); return m <= 1 ? 'The Eastern District moves in a minute. Stand on the road, not the pavement.' : `The Eastern District gets defragmented in ${m} minutes, if you want to watch. Bay Line, left side.`; };
  function act(p, t) {
    if (ACTS.has(t.act)) return;
    if (t.act === 'survey' && typeof t.note === 'string') return say(p, t.note);
    if (t.act === 'flip') { p.flip = p.flip ? 0 : 1; p.epoch++; return tell(p, { k: 'flip', on: p.flip, epoch: p.epoch }); }
    if (t.act === 'order') { p.round = (p.round ?? -1) + 1; p.hold = t.what[p.round % t.what.length]; p.sips = 0; you(p); return all({ k: 'pour', id: p.id, drink: p.hold }, p.sector); }
    if (t.act === 'node') { if (world.nodes[t.i]) return say(p, 'This one is running.'); world.nodes[t.i] = 1; const left = world.nodes.filter(v => !v).length; all({ k: 'tick', s: 0, by: p.name }, p.sector); if (left) return all({ k: 'note', text: `${p.name} mended a node. ${left} to go.` }, p.sector); world.nodes = [0, 0, 0, 0, 0]; world.gravity = 1; gravT = 180; all(worldView()); return all({ k: 'note', text: 'All five nodes are running. Everything is lighter for three minutes.' }); }
    if (t.act === 'tick') return all({ k: 'tick', s: 12, by: p.name }, p.sector);
    if (t.act === 'piece') { if (whole()) return say(p, 'It holds. Leave it alone.'); world.pieces[t.i] = (world.pieces[t.i] + 1) % 4; saveWorld(); all(worldView()); if (whole()) all({ k: 'note', text: 'The three pieces meet. There is a photograph on the bed.' }, p.sector); return; }
    if (t.act === 'gravity') { world.gravity = (world.gravity + 1) % GRAVITY.length; gravT = 120; all(worldView()); return all({ k: 'note', text: `${p.name} turned the gravity ${world.gravity ? 'to ' + Math.round(GRAVITY[world.gravity] * 100) + '%' : 'back to normal'}.` }); }
    if (t.act === 'defrag') { if (calm > 0) return say(p, 'The district is still settling. Give it ' + Math.ceil(calm) + ' seconds.'); shift += Math.max(0, east().left - 10); calm = 90; warned = true; all({ k: 'defrag', soon: 10, epoch }); }
  }
  function cabinet(p) {
    const mine = world.cabinet.findIndex(c => c.key === p.key), out = p.items.find(i => i !== 'belt' && !world.cabinet.some(c => c.item === i));
    if (out && world.cabinet.length < 6) { p.items.splice(p.items.indexOf(out), 1); world.cabinet.push({ item: out, by: p.name, key: p.key }); all({ k: 'placed', id: p.id, item: out }, 'bar'); }
    else if (mine >= 0) { const c = world.cabinet.splice(mine, 1)[0]; p.items.push(c.item); all({ k: 'took', id: p.id, item: c.item }, 'bar'); }
    else return say(p, world.cabinet.length ? 'You have nothing new to put in.' : 'It is empty. Bring something from another place.');
    save(p); you(p); const was = world.eclipse; world.eclipse = new Set(world.cabinet.map(c => c.item)).size >= 3; saveWorld(); all(worldView()); if (world.eclipse !== was) all({ k: 'eclipse', on: world.eclipse });
  }
  // ---------- the ring ----------
  function bell(p) {
    if (bout && bout.show) { bout = null; boutQ = []; } if (bout) return say(p, 'There is a bout on. Take a seat.');
    if (!wait && players.size === 1) return begin(p, null);   // nobody to wait for
    if (!wait) { wait = { id: p.id, t: 90 }; all({ k: 'ring', type: 'waiting', name: p.name }, 'ring'); return say(p, 'You are up next. Wait for a challenger, or ring again for the Enamel Kid.'); }
    if (wait.id === p.id) return begin(p, null);
    const q = players.get(wait.id); if (!q || q.sector !== 'ring') { wait = null; return bell(p); } begin(q, p);
  }
  const corner = p => ({ id: p.id, name: p.name, avatar: p.avatar, tint: p.tint, wins: p.wins });
  function begin(a, b) { wait = null; for (const p of [a, b]) if (p) { p.seat = null; p.hold = null; you(p); } boutIn = [null, null]; boutQ = []; bout = createBout(corner(a), b ? corner(b) : { id: 'kid', ...KID, wins: 40 }, { seed: ++seq * 7919 % 99991, ai: b ? null : (a.wins > 2 ? 'hard' : a.wins ? 'normal' : 'easy'), rules: o.rules }); all({ k: 'ring', type: 'start', a: a.name, b: b ? b.name : KID.name }, 'ring'); }
  // when nobody has rung the bell and somebody is there to see it, the residents fight each other
  let lull = 6, card = 0; const CARD = [['fox', 'The Vixen', '#e2872c'], ['knight', 'Hollow Hank', '#8a4a9c'], ['frog', 'Kid Pond', '#5f7d3a'], ['bull', 'China Shop', '#c8342c'], ['shark', 'Low Tide', '#3f7f86'], ['tv', 'Late News', '#efe3c2'], ['wolf', 'Second Wind', '#e6c34a'], ['punk', 'Patience', '#d9718a']];
  function show() { const [a, b] = [CARD[card % 8], CARD[(card * 3 + 1 + (card % 8 === (card * 3 + 1) % 8 ? 1 : 0)) % 8]]; card++; const c = ([avatar, name, tint], i) => ({ id: 'card' + i, name, avatar, tint, wins: (card * 7 + i * 3) % 19 }); boutQ = []; bout = createBout(c(a, 0), c(b, 1), { seed: ++seq * 7919 % 99991, ai: 'normal', both: true, rules: o.rules }); bout.show = true; all({ k: 'ring', type: 'start', a: a[1], b: b[1] }, 'ring'); }
  function settle() {
    const [a, b] = bout.corners.map(c => players.get(c.id)), w = bout.over.winner;
    [a, b].forEach((p, i) => { if (!p) return; if (w === i) { p.wins++; if (bout.over.method !== 'Walkover') give(p, 'belt'); } else if (w >= 0) p.losses++; save(p); you(p); });
    roster();
  }
  function endBout() { for (const c of bout.corners) { const p = players.get(c.id); if (p && p.sector === 'ring') { put(p, 'ring', 'out', c === bout.corners[0] ? 1 : 2); tell(p, { k: 'place', x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), epoch: p.epoch }); } } bout = null; boutQ = []; all({ k: 'ring', type: 'open' }, 'ring'); }
  function stepBout() {
    // the newest input wins, but a button pressed and let go between two steps still counts once
    const ins = boutIn.map(q => { if (!q) return undefined; const v = { f: q.f, s: q.s, btn: q.btn | q.tap }; q.tap = 0; return v; }); bout.step(ins[0], ins[1]);
    for (const e of bout.events) { boutQ.push(e); if (e.type === 'over') settle(); }
    if (bout.phase === 'over' && bout.t <= 0) { endBout(); lull = 14; }
  }
  // ---------- messages ----------
  const HANDLE = {
    move(p, m) {
      if (fighting(p) || m.epoch !== p.epoch) return; if (p.seat) { if (m.seat) return; p.seat = null; }
      const x = num(m.x, p.x), z = num(m.z, p.z), d = Math.hypot(x - p.x, z - p.z);
      if (d > p.budget) { p.epoch++; return tell(p, { k: 'place', x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), epoch: p.epoch }); }
      p.budget -= d; p.x = x; p.z = z; clampTo(p.sector, p); { const w = at(p.sector); p.y = Math.max(w.low ?? 0, Math.min(w.high ?? 8, num(m.y))); } p.u = m.u ? 1 : 0; p.yaw = num(m.yaw) % (Math.PI * 2); p.v = Math.max(0, Math.min(at(p.sector).laws?.fast || LIMITS.speed, num(m.v))); p.air = m.air ? 1 : 0;
    },
    go(p, m) { if (own(at(p.sector).links, m.link)) travel(p, m.link); },
    use(p, m) { if (!fighting(p)) use(p, m.id); },
    stand(p) { p.seat = null; },
    sip(p) { if (!p.hold) return; p.sips = (p.sips || 0) + 1; all({ k: 'emote', id: p.id, e: 'sip' }, p.sector); if (p.sips >= 4) { p.sips = 0; p.hold = null; you(p); } },
    emote(p, m) { if (EMOTES.includes(m.e)) all({ k: 'emote', id: p.id, e: m.e }, p.sector); },
    say(p, m) { const text = safeText(cleanText(m.text, LIMITS.say)); if (!text) return; if (p.talk < 1) return say(p, 'Slow down a little.'); p.talk -= 1; p.lately = [...(p.lately || []), text].slice(-5); all({ k: 'say', id: p.id, text }, p.sector); },
    be(p, m) { if (fighting(p)) return; if (own(AVATARS, m.avatar) && (m.avatar !== 'mine' || p.look)) p.avatar = m.avatar; if (TINTS.includes(m.tint)) p.tint = m.tint; save(p); roster(); },
    party(p, m) {
      const q = players.get(m.id);
      if (m.op === 'ask' && q && q !== p) { q.asks.set(p.id, world.t); tell(q, { k: 'ask', id: p.id, name: p.name }); say(p, 'Asked ' + q.name + ' to travel together.'); }
      else if (m.op === 'yes' && q && p.asks.has(q.id)) { const fresh = world.t - p.asks.get(q.id) < 60; p.asks.delete(q.id); if (!fresh) return say(p, 'That invitation has expired.'); q.party ||= 'party' + ++seq; p.party = q.party; p.stay = false; say(q, p.name + ' is travelling with you.'); say(p, 'You travel together now. Any link takes you both.'); roster(); }
      else if (m.op === 'leave' && p.party) { const id = p.party; p.party = null; const rest = [...players.values()].filter(x => x.party === id); if (rest.length === 1) rest[0].party = null; roster(); }
      else if (m.op === 'stay') { p.stay = !!m.on; }
    },
    box(p, m) { if (!bout) return; const i = bout.corners.findIndex(c => c.id === p.id); if (i < 0) return; const btn = num(m.btn) & 127, was = boutIn[i]; boutIn[i] = { f: Math.max(-1, Math.min(1, num(m.f))), s: Math.max(-1, Math.min(1, num(m.s))), btn, tap: (was ? was.tap : 0) | (btn & ~(was ? was.btn : 0)) }; },
    unbox(p) { if (wait && wait.id === p.id) { wait = null; all({ k: 'ring', type: 'open' }, 'ring'); } else if (bout && !bout.over) { const i = bout.corners.findIndex(c => c.id === p.id); if (i >= 0) { bout.forfeit(i); for (const e of bout.events) boutQ.push(e); bout.events.length = 0; settle(); } } },
    // any words are an address; so is the name of a place, and somebody's rooms if they let you in
    dial(p, m) { const to = typeof m.to === 'string' && resolve(m.to) ? m.to : dial(cleanText(m.to, 40)), w = to && resolve(to); if (!w) return say(p, 'Nothing answers at that address.'); if (to === p.sector) return say(p, 'You are already here.'); if (p.sim.job?.got && !to.startsWith('home:')) return say(p, 'Not with a parcel. The lines only carry people: walk it there, or give it up.'); go(p, to, 'start', null, null); },
    look(p, m) { const v = m.look === null ? null : cleanLook(m.look); if (m.look !== null && !v) return say(p, 'That character is too complicated to send. Save it again in the Character Builder with fewer extras.'); p.look = v; if (!v && p.avatar === 'mine') p.avatar = 'human'; else if (v && m.wear) p.avatar = 'mine'; save(p); all({ k: 'look', id: p.id, look: v }); roster(); },
    rooms(p, m) {
      if (!p.key) return say(p, 'A guest has no rooms. Close the other tab first.'); const h = homeOf(p.pid); h.name = p.name;
      if (Array.isArray(m.things)) h.things = m.things.slice(0, LIMITS.home).filter(t => t && typeof t.p === 'string' && /^[a-z0-9_]{1,40}$/.test(t.p)).map(t => ({ p: t.p, x: r2(Math.max(-HOME.x, Math.min(HOME.x, num(t.x)))), y: r2(Math.max(0, Math.min(HOME.y, num(t.y)))), z: r2(Math.max(HOME.z0, Math.min(HOME.z1, num(t.z)))), r: r2(num(t.r) % (Math.PI * 2)), s: r2(Math.max(0.2, Math.min(3, num(t.s, 1)))) }));
      if (typeof m.door === 'string') { const d = resolve(m.door) ? m.door : dial(cleanText(m.door, 40)); if (!d || d.startsWith('private:') || !resolve(d) || (d.startsWith('home:') && d !== 'home:' + p.pid)) return say(p, 'Nothing answers at that address.'); h.door = d; say(p, 'The other door opens on ' + resolve(d).name + ' now.'); } if (typeof m.open === 'boolean') h.open = m.open;
      store.set('h:' + p.pid, h); for (const q of players.values()) if (q.sector === 'home:' + p.pid) rooms(q);
    },
    // a recording: your own words, played by a body that says it is a recording. Off unless its owner turned it on
    echo(p, m) { world.echoes = world.echoes.filter(e => e.id !== p.pid); p.echo = null; if (m.on && p.key) { p.echo = safeText(cleanText(m.text, LIMITS.say)); world.echoes.push({ id: p.pid, name: p.name, avatar: p.avatar === 'mine' ? 'human' : p.avatar, tint: p.tint, text: p.echo }); if (world.echoes.length > 200) world.echoes.shift(); } saveWorld(); save(p); you(p); all(worldView()); },
    report(p, m) { const q = players.get(m.id); if (!q || q === p) return; const list = store.get('reports') || []; list.push({ at: clock(), by: p.pid, about: q.pid, name: q.name, why: cleanText(m.why, 80), said: q.lately || [] }); store.set('reports', list.slice(-200)); say(p, 'Reported, with the last things ' + q.name + ' said. You will not see their words any more.'); },
    arcade(p,m) { ranked.message(p,m); },
    forget(p) { ranked.forget(p); if (p.key) { store.set('p:' + p.key, null); store.set('h:' + p.pid, null); } world.echoes = world.echoes.filter(e => e.id !== p.pid); world.cabinet = world.cabinet.filter(c => c.key !== p.key); world.eclipse = new Set(world.cabinet.map(c => c.item)).size >= 3; saveWorld(); p.key = null; tell(p, { k: 'forgotten' }); all(worldView()); room.leave(p.id); },
    home(p) { if (fighting(p)) return; const from = p.sector; put(p, 'street', 'start'); tell(p, { k: 'travel', from, link: null, sector: 'street', x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), epoch: p.epoch }); simView(p); all({ k: 'gone', ids: [p.id] }, from); roster(); },
    // a place high up catches whoever falls off it and puts them back where they came in
    fell(p) { if (!at(p.sector).fall || fighting(p)) return; put(p, p.sector, 'start'); tell(p, { k: 'place', top: 1, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), epoch: p.epoch }); },
    hold(p, m) { if (Number.isInteger(m.i)) sim.hold(p, m.i, [...players.values()]); },
    job(p, m) { sim.job(p, m); },
    trace(p, m) { sim.trace(p, m, [...players.values()]); },
    ping(p, m) { tell(p, { k: 'pong', t: num(m.t) }); },
  };
  const worldView = () => ({ k: 'world', juke: world.juke, jukeAt: r2(world.t - world.jukeAt), eclipse: world.eclipse, cabinet: world.cabinet.map(c => ({ item: c.item, by: c.by })), gravity: GRAVITY[world.gravity], pieces: world.pieces, whole: whole(), east: { epoch, left: Math.round(east().left), hatch: hatchOpen(epoch) }, echoes: standing() });
  // recordings stand in their owner's rooms, and the three newest of the people who are away stand in the courtyard
  const standing = () => { const here = new Set([...players.values()].map(p => p.pid)), spot = [[-11, 1.4, 1.2], [-14.6, 0.4, 1], [-10.8, 6.2, 1.9]], away = world.echoes.filter(e => !here.has(e.id)).slice(-3); return [...world.echoes.map(e => ({ ...e, sector: 'home:' + e.id, x: 0.4, z: -2.6, yaw: 0 })).filter(e => [...players.values()].some(p => p.sector === e.sector)), ...away.map((e, i) => ({ ...e, sector: 'street', x: spot[i][0], z: spot[i][1], yaw: spot[i][2] }))]; };

  const room = {
    players, world, people, get bout() { return bout; }, get waiting() { return wait; },
    // hello: {name, avatar, tint, key, tab}. key is the visitor's own random secret and never leaves this function; the same key from another tab plays as a guest instead of pulling the first one out.
    join(send, hello = {}) {
      if (players.size >= LIMITS.players) { send({ k: 'full' }); return null; } if (hello.v !== PROTOCOL) { send({ k: 'old', v: PROTOCOL }); return null; }
      let key = typeof hello.key === 'string' && /^[\w-]{16,64}$/.test(hello.key) ? hello.key : null; const tab = cleanText(hello.tab, 40);
      const twin = key && [...players.values()].find(p => p.key === key); let back = null; if (twin) { if (twin.tab === tab) { back = twin; room.leave(twin.id, true); } else key = null; }
      const was = (key && store.get('p:' + key)) || {}, id = 'v' + ++seq, items = Array.isArray(was.items) ? was.items.filter(i => own(ITEMS, i)) : [];
      const p = { id, key, tab, send, name: cleanText(hello.name, LIMITS.name) || was.name || 'Visitor ' + seq, avatar: own(AVATARS, hello.avatar) ? hello.avatar : own(AVATARS, was.avatar) ? was.avatar : 'human', look: cleanLook(hello.look) || cleanLook(was.look), echo: typeof was.echo === 'string' ? was.echo : null, pid: key ? o.pid || publicId(key) : 'guest' + String(seq).padStart(4, '0'), tint: TINTS.includes(hello.tint) ? hello.tint : was.tint || TINTS[seq % TINTS.length],
        items, wins: num(was.wins), losses: num(was.losses), seen: Array.isArray(was.seen) ? was.seen.filter(s => resolve(s)) : [], x: 0, y: 0, z: 0, yaw: 0, v: 0, seat: null, hold: null, party: back ? back.party : null, stay: false, sim: { coins: Math.max(0, num(was.sim?.coins)), rep: Math.max(0, num(was.sim?.rep)), job: was.sim?.job && Number.isInteger(was.sim.job.to) ? was.sim.job : null }, asks: new Map(), budget: LIMITS.slack, talk: 4, epoch: 1, away: 0, msgs: 0 };
      if (p.avatar === 'mine' && !p.look) p.avatar = 'human'; players.set(id, p); if (back) { put(p, back.sector, null); p.x = back.x; p.z = back.z; p.yaw = back.yaw; } else put(p, o.privateStart || (hello.at === 'city' || hello.at === 'terminal' ? hello.at : 'street'), 'start', players.size - 1);
      tell(p, { k: 'welcome', id, name: p.name, sector: p.sector, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), epoch: p.epoch, guest: !key && !!hello.key, rankedArcade: ranked.enabled && !!key }); you(p); tell(p, worldView()); for (const q of players.values()) if (q.look && q !== p) tell(p, { k: 'look', id: q.id, look: q.look }); if (p.look) all({ k: 'look', id, look: p.look }); rooms(p); simView(p); roster(); save(p); return id;
    },
    /** Somebody's rooms changed elsewhere: tell whoever is standing in them. */
    refresh(id) { for (const q of players.values()) if (q.sector === 'home:' + id) rooms(q); },
    leave(id, quiet) { const p = players.get(id); if (!p) return; ranked.leave(p); HANDLE.unbox(p); players.delete(id); save(p); if (p.party) { const rest = [...players.values()].filter(x => x.party === p.party); if (rest.length === 1 && !quiet) rest[0].party = null; } if (!quiet) roster(); },
    message(id, m) { const p = players.get(id); if (!p || !m || typeof m !== 'object' || !own(HANDLE, m.k)) return; if (++p.msgs > LIMITS.rate * 2) return; HANDLE[m.k](p, m); },
    step(dt) {
      dt = Math.min(0.25, Math.max(0, dt)); world.t += dt;
      for (const p of players.values()) { const law = at(p.sector)?.laws || {}; p.budget = Math.min(law.slack || LIMITS.slack, p.budget + (law.fast || LIMITS.speed) * dt); p.talk = Math.min(4, p.talk + dt * 0.5); p.msgs = Math.max(0, p.msgs - LIMITS.rate * dt); p.away = Math.max(0, p.away - dt); }
      ranked.tick(players.values()); sim.tick(players.values()); calm = Math.max(0, calm - dt); if (gravT > 0 && (gravT -= dt) <= 0 && world.gravity) { world.gravity = 0; all(worldView()); all({ k: 'note', text: 'Gravity is back to normal.' }); }
      const e = east(); if (e.epoch !== epoch) { const from = epoch; epoch = e.epoch; warned = false; all({ k: 'defrag', from, epoch }); all(worldView()); } else if (!warned && e.left < DEFRAG.warn) { warned = true; all({ k: 'defrag', soon: Math.round(e.left), epoch }); }
      for (const n of people) {
        n.v = 0; n.hush = Math.max(0, (n.hush || 0) - dt); const now = roundOf(n.d, clock()); if (now !== n.on && !(n.hush > 0)) { n.on = now; n.sector = now.sector || n.d.sector; n.i = 0; [n.x, n.z] = now.path[0]; } const path = n.on.path; if (path.length < 2 || n.hush > 0) continue; if (n.wait > 0) { n.wait -= dt; if (n.d.face != null) n.yaw = n.d.face; continue; }
        const t = path[(n.i + 1) % path.length], dx = t[0] - n.x, dz = t[1] - n.z, d = Math.hypot(dx, dz), sp = n.d.speed || 1.1; if (d < 0.12) { n.i = (n.i + 1) % path.length; n.wait = n.d.wait; continue; }
        const s = Math.min(d, sp * dt); n.x += dx / d * s; n.z += dz / d * s; n.yaw = Math.atan2(dx, dz); n.v = sp;
      }
      if (wait && ((wait.t -= dt) <= 0 || players.get(wait.id)?.sector !== 'ring')) { wait = null; all({ k: 'ring', type: 'open' }, 'ring'); }
      if (!bout && !wait && count('ring')) { if ((lull -= dt) <= 0) show(); } else if (bout?.show && !count('ring')) { bout = null; boutQ = []; lull = 4; } else if (!bout) lull = Math.max(lull, 6);
      if (bout) { acc += dt; while (acc >= DT && bout) { acc -= DT; stepBout(); } } else acc = 0;
      snapT -= dt; if (snapT > 0) return; snapT = o.every ?? (bout ? 1 / 30 : 1 / 20); snapshot();
    },
  };
  function snapshot() {
    const by = {}; for (const p of players.values()) (by[p.sector] ||= []).push(p); const now = Math.round(world.t * 1000);
    for (const [sector, list] of Object.entries(by)) {
      const m = { k: 'snap', t: now, s: sector, p: list.map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.v), p.seat || 0, p.air || 0, p.hold ? 1 : 0, p.u || 0, 0, p.sim.job?.got ? 1 : 0]), n: people.filter(n => n.sector === sector).map(n => [n.id, r2(n.x), r2(n.z), r2(n.yaw), r2(n.v)]) };
      if (sector === 'ring') { m.bout = bout ? bout.view() : null; m.wait = wait ? { id: wait.id, name: players.get(wait.id)?.name } : null; if (boutQ.length) { m.ev = boutQ; } }
      for (const p of list) tell(p, m);
    }
    boutQ = [];
  }
  return room;
}
