// Police stations you can walk into, and what an arrest looks like. The front door is built onto the real wall of the station by hospitals.js; behind it is a public hall (stationplan.js) with a desk where you pay what you owe,
// fetch your car or ask for work. After an arrest you see the station, then the room you wait in for one hour of the game's clock, or as little of it as you like, and then you are on your feet in the hall and walk out by yourself.
// Money, record and car are settled once, by custody.js, before any of this is shown: whatever fails here, you are free. Every step has a time limit.
import * as THREE from 'three';
import { Kit } from './stage.js';
import { toWorld } from './homeplan.js';
import { HALL, STYLE, CELLS, GATE, cellOf, cellSize } from './stationplan.js';
import { DEEP } from './hospitals.js';
import { h1 } from './stalls.js';
import { seated } from './rig.js';
import { same } from './faces.js';
import { dress } from './looks.js';

const ease = u => u * u * (3 - 2 * u);
export const LIMIT = { load: 10, front: 3.4, cell: 3.4, open: 1.7, cut: .55 }, HOLD = 1, RATE = 1 / 120;   // seconds each picture lasts; hours you are held; hours to a second, the same as the street
/* how far the leaf has swung: 1 is open. It falls shut behind you, and stands open when you go */
export const swing = (at, t) => at === 'cell' ? 1 - ease(Math.max(0, Math.min(1, (t - .5) / 1.3))) : at === 'open' ? ease(Math.min(1, t / 1.2)) : 0;
const SKIN = [0x5b3a26, 0x8d5a3c, 0xc99470, 0x6a4129, 0xe0b58f, 0x3f281b], HAIR = [0x15110d, 0x2a1d15, 0x8a8782, 0x4a2f1c], TOPS = [0x7a3a34, 0x5b7083, 0xc49a4a, 0x4f6b57, 0x6b5a78, 0xd9d2c4], pick = (l, r) => l[Math.floor(r * l.length) % l.length];
const SAY = { guard: ['The bench is free. The coffee is not.', 'If you are here to confess, take a number.', 'Quiet tonight. Do not say it out loud.'], clerk: ['Form one. Then form two. Then form one again, because you used blue ink.', 'I need that in block letters.'], wait: ['They stole my bakkie. Then they brought it back and asked for petrol money.', 'I only want an affidavit. Three hours for a stamp.', 'My number is ninety-one. That screen says six.', 'My cousin will be out now-now. That was at two.'] };
const NOISE = ['Down the passage, a kettle.', 'Somebody is singing the wrong words to a song.', 'A phone rings eleven times. Nobody gets it.', 'Keys. Not for you.', 'The strip light hums in B flat.'];
export const pretty = h => String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0');

export class Stations {
  constructor(indoors) { this.i = indoors; this.w = indoors.w; this.kit = new Kit(indoors.kit.base, 'station'); this.known = new Map(); this.on = false; this.stats = { in: 0, booked: 0, skipped: 0, late: 0 }; addEventListener('keydown', e => this.key(e), true); }
  get ok() { return !!this.kit.ok; }
  load() { return this.loading ||= Promise.all([this.i.furn.load(), this.i.kit.ok || this.i.kit.load()]).then(() => this.i.furnish()).then(() => this.kit.load()).then(K => { for (const m in K.m) { this.i.furn.m[m] = K.m[m]; const l = this.i.sorts[m] ||= []; if (!l.includes(m)) l.push(m); } }).catch(e => { this.loading = null; throw e; }); }
  name(s) { return s.place.n || s.place.name || 'The police station'; }
  info(s, cell = null) {
    const id = (cell ? 'cell' : 'police') + Math.round(s.door.x) + '_' + Math.round(s.door.z) + (cell || ''), had = this.known.get(id); if (had) return had; const Z = cell ? cellSize(cell) : HALL, nx = Math.sin(s.yaw), nz = Math.cos(s.yaw), seed = Math.floor(h1(Math.round(s.door.x), Math.round(s.door.z), 811) * 1e6), style = cell ? 'cell-' + cell : STYLE[this.w.regionKey] || pick(['cape', 'jozi', 'durban'], h1(seed, 1, 813));
    const I = { id, ward: this.name(s), post: cell ? 'cell' : 'hall', kind: 'station', seed, h: 4, floors: 1, number: 1, y: s.y + .06, f: { x: s.door.x, z: s.door.z, nx, nz, yaw: s.yaw }, F: { x: s.door.x - nx * (Z.d / 2 + .1), z: s.door.z - nz * (Z.d / 2 + .1), yaw: s.yaw, w: Z.w, d: Z.d, door: 0, style } }; this.known.set(id, I); return I;
  }
  /* the station whose inner door you stand at */
  near(me) { const H = this.w.hospitals; if (!H) return null; for (const s of H.all()) { if (!s.police) continue; const dx = me.x - s.door.x, dz = me.z - s.door.z; if (dx * dx + dz * dz > 900) continue; this.load().catch(() => {}); const c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = dx * c - dz * n, b = dx * n + dz * c; if (Math.abs(a) < 1.9 && b > -.4 && b < 1.5 && Math.abs(me.y - s.y) < 1.6) return this.info(s); } return null; }
  /* ---- people ---- */
  one(name, seed, o, law) {
    const w = this.w, H = this.i.H, p = toWorld(H, o.x, o.z), y = H.base + .01, r = (k, s = 815) => h1(seed, k, s), look = law ? { jacket: 0x14284b, pants: 0x0f1623, skin: pick(SKIN, r(1)), hair: 0x15110d, trim: 0x0a0e18 } : { jacket: pick(TOPS, r(2)), pants: pick([0x2a3138, 0x4a4f55, 0x39465c], r(3)), skin: pick(SKIN, r(1)), hair: pick(HAIR, r(4)), trim: 0x2a2d30 }, ac = w.a.combat.add('civilian', p.x - w.origin.x, p.z - w.origin.z, H.yaw + (o.yaw || 0), { y, palette: look });
    ac.brain = null; ac.civilian = ac.noRespawn = true; ac.name = name; if (law) ac.lookTag = 'law'; same(ac, w.wardrobe, 'station' + seed, law ? 'law' : undefined); ac.streetFloor = () => y; ac.groundFn = () => ac.streetFloor; dress(ac, { tall: .95 + r(5) * .1, hat: law && !o.bare ? 'cap' : null, vest: null, bag: null, hue: law ? .0155 : r(6) }); if (o.seat) { ac.character.poser = seated(.46, seed); ac.frozen = true; } this.i.people.push({ ...o, ac, l: 0, seed, name, x: p.x, z: p.z, u: o.x, v: o.z, sus: 0, up: 0, still: true }); return ac;
  }
  staff() {
    const i = this.i, I = i.H.I, P = i.H.plans[0]; if (I.post === 'cell') return; const hour = this.w.a.env.p.time, r = k => h1(I.seed + i.day, k, 817), g = P.posts; this.stats.in++; this.one('Desk sergeant', I.seed + 1, { ...g.desk, bare: true }, true); this.one('Constable', I.seed + 2, { ...g.guard, talk: SAY.guard }, true); if (hour > 6 && hour < 22) this.one('Constable', I.seed + 3, { ...g.clerk, bare: true, talk: SAY.clerk }, true);
    const seats = [...P.seats].sort((a, b) => h1(Math.round(a.x * 10), Math.round(a.z * 10), I.seed % 997) - h1(Math.round(b.x * 10), Math.round(b.z * 10), I.seed % 997)), n = Math.round((hour > 7 && hour < 20 ? 3 : 1) + r(1) * 2); for (let k = 0; k < n; k++) this.one('Somebody waiting', I.seed + 10 + k + i.day * 31, { ...seats[k], seat: true, talk: SAY.wait });
  }
  /* ---- the desk ---- */
  spots(P) { const g = P.posts.desk; return g && !this.on ? [[g.at.x, g.at.z, 1.7, 'Speak to the desk sergeant', 'post:desk']] : []; }
  desk() { const w = this.w, H = this.i.H; return (w.police?.stations || []).find(s => s.desk && Math.hypot(s.x - H.x, s.z - H.z) < 90)?.desk; }
  do() {
    const w = this.w, H = this.i.H, m = w.life.daily.law.me, job = w.life.work, o = this.desk(), wanted = w.police?.stars > 0; if (wanted) return w.shell.talk('Desk sergeant', H.name, 'He looks at you. He looks at the sheet on his desk. He looks at you again.', [['life:in:post:give', 'Hand yourself in'], ['close', 'Wrong building. Sorry']], 'The front desk');
    return w.shell.talk('Desk sergeant', H.name, m.owed ? 'There is a balance on your file. We take cash, and we take it seriously.' : m.yard ? 'One car in the yard with your name on the form. The form also has a price on it.' : m.arrests > 2 ? 'Through the front door this time. My mother will not believe me.' : 'Good day. Reporting something, collecting somebody, or looking for work?', [...(m.owed ? [['life:law:owed', 'Pay what I owe', 'R ' + m.owed]] : []), ...(m.yard ? [['life:in:post:yard', 'Fetch my car', 'It waits out front']] : []), ...(o && !job.on ? [['life:in:post:work', 'Ask about work', 'Shifts from this desk']] : []), ['life:in:post:ask', 'What is going on out there?'], ['close', 'Nothing, thank you']], 'The front desk');
  }
  act(k) {
    const w = this.w, H = this.i.H; w.play.close(); if (this.on) return k === 'skip' ? this.skip() || (this.at === 'wait' && !this.cutting && this.go('open')) : undefined; if (H?.I.post !== 'hall') return; const law = w.life.daily.law; if (k === 'give') return law.arrest(); if (k === 'work') { const o = this.desk(); return o && w.life.work.talk(o); }
    if (k === 'yard') { if (w.play.record.credits < 450) return w.say('The yard wants R 450', 2600); this.i.leave(); const f = H.I.f; Object.assign(w.walker, { x: f.x + f.nx * (DEEP + 1.6), z: f.z + f.nz * (DEEP + 1.6), yaw: f.yaw }); w.walker.y = w.groundAt(w.walker.x, w.walker.z); return law.collect(); }
    if (k === 'ask') { const b = w.police?.bulletin?.now, t = w.life.turf?.list?.find?.(s => w.life.turf.live(s)); return w.shell.talk('Desk sergeant', H.name, b ? 'Everybody is looking for one stolen car. If you see it, do not be a hero.' : t ? 'Keep off the corners after dark. Two crews have been arguing about one of them all week.' : 'Load-shedding, two noise complaints and a goat. A good day.', [['life:in:post:back', 'Something else'], ['close', 'Thank you']], 'The front desk'); } if (k === 'back') return this.do();
  }
  /* ---- after an arrest ---- */
  get stage() { return this.on ? this.at : null; }
  get asking() { return this.on && this.at !== 'load' && this.at !== 'open' && !this.cutting; }
  /* minutes still to go, and what the key says */
  get left() { return Math.max(0, Math.ceil((HOLD - (this.held || 0)) * 60 - .001)); }
  get text() { return this.at === 'front' ? 'Skip to the release' : 'Skip remaining time · ' + this.left + ' min'; }
  key(e) { if (!this.on || !this.w.active || this.w.play.panel || this.w.shell.paused || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'e' || k === 'enter' || k === ' ' || k === 'f') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.skip(); } }
  skip() { if (!this.asking || this.t < (this.at === 'wait' ? 0 : .6)) return false; this.stats.skipped++; if (this.at === 'front') this.cut(() => this.hall()); else this.go('open'); return true; }
  dark(on) { this.w.shell?.$?.fade?.classList.toggle('on', on); }
  /* the picture goes black, something changes, and it comes back */
  cut(f) { if (this.cutting) return; this.cutting = { t: 0, f }; this.dark(true); }
  /* o: { s: station, done(shown, inside): called once, however it ends }. The screen is black already */
  begin(o) { const w = this.w; if (this.on) this.end(); this.on = true; this.o = o; this.at = 'load'; this.t = 0; this.held = 0; this.cutting = null; this.hidden = true; this.from = w.a.env.p.time; this.back = { yaw: w.a.cam.yaw, pitch: w.a.cam.pitch, dist: w.a.cam.dist }; this.stats.booked++; Object.assign(w.walker, { x: o.s.x, z: o.s.z, vx: 0, vz: 0, vy: 0, speed: 0 }); w.walker.y = w.groundAt(o.s.x, o.s.z); this.load().catch(() => {}); this.dark(true); }
  go(at) { this.at = at; this.t = 0; }
  clock(h = HOLD) { this.w.a.env.set({ time: (this.from + h) % 24 }); this.w.nightfall?.(); }
  update(dt) {
    if (!this.on) return; const w = this.w, a = w.a; this.t += dt; a.player.inv = Math.max(a.player.inv || 0, 1); if (this.cutting) { const c = this.cutting; this.dark(true); if ((c.t += dt) < LIMIT.cut) return; this.cutting = null; c.f(); return; }
    if (this.at === 'load') {
      this.dark(true); const s = this.o.s, ready = !w.tilePending(s.x, s.z) && this.t > .5; if (ready && this.ok && this.i.kit.ok && this.i.furn.ok) { const D = w.hospitals?.at({ k: 'amenity:police', x: s.x, z: s.z, name: s.name }); if (D) { this.D = D; return this.front(); } if (this.t > 2) return this.late(); } if (this.t > LIMIT.load) this.late(); return;
    }
    if (this.at === 'front') { this.D.held = 1; if (this.t > LIMIT.front) this.cut(() => this.cell()); }
    if (this.at === 'cell' || this.at === 'wait') {   // the clock of the street, counted here: a pause stops it, midnight does not matter
      this.held = Math.min(HOLD, this.held + dt * RATE); if ((this.tick = (this.tick || 0) - dt) < 0) { this.tick = 1; this.clock(this.held); } if (this.at === 'cell' && this.t > LIMIT.cell) this.wait(); else if (this.held >= HOLD) this.go('open'); else if (this.at === 'wait' && (this.hear -= dt) < 0) { this.hear = 19 + h1(Math.round(this.t), 7, 823) * 9; w.say(pick(NOISE, h1(Math.round(this.t), 9, 823)), 3200); }
    }
    if (this.at === 'open') { const u = Math.min(1, this.t / 1.2); this.clock(this.held + (HOLD - this.held) * u); if (this.t > LIMIT.open) this.cut(() => this.hall()); }
    if (this.leaf) this.leaf.rotation.y = GATE.open * swing(this.at, this.t);
  }
  /* no door to show, or the streets never came: outside, as always */
  late() { this.stats.late++; this.clock(); const o = this.o; this.end(); o.done(false); }
  /* the station from the street, with the car that brought you */
  front() {
    const w = this.w, D = this.D, u = Math.sin(D.yaw), v = Math.cos(D.yaw), k = Math.min(D.deep - .3, DEEP + 1.4), me = w.walker; this.go('front'); Object.assign(me, { x: D.door.x + u * k, z: D.door.z + v * k, yaw: D.yaw + Math.PI, vx: 0, vz: 0, speed: 0 }); me.y = w.groundAt(me.x, me.z); if (w.police?.mesh) { const c = this.car = { m: w.police.mesh('policevan'), x: me.x + u * 3.2, z: me.z + v * 3.2, yaw: D.yaw + Math.PI / 2, v: 0 }; this.shot = this.spot(D); if (this.shot[0] > 9 && w.ko.rescue.room(c)) { c.m.position.set(c.x - w.origin.x, w.groundAt(c.x, c.z), c.z - w.origin.z); c.m.rotation.y = c.yaw; w.group.add(c.m); } else this.car = null; }
    this.dark(false); w.say(this.name(D) + ' · ' + pretty(this.from), 3000);
  }
  cell() { const w = this.w; this.drop(); const key = cellOf(Math.floor(h1(w.life.daily.law.me.arrests, 3, 819) * 1e4)), I = this.info(this.D, key), S = this.i.planOf(I).seats[0]; this.i.go(I, { u: 0, v: 0 }); if (!this.i.H) return this.late(); const p = toWorld(this.i.H, S.x, S.z), me = w.walker; Object.assign(me, { x: p.x, z: p.z, y: this.i.H.base, yaw: this.i.H.yaw + S.yaw, vx: 0, vz: 0, vy: 0, speed: 0 }); this.seat = { ...p, yaw: this.i.H.yaw + S.yaw, S }; w.a.character.poser = this.pose = seated(S.h, 3); this.hidden = false; this.hang(key); this.go('cell'); this.dark(false); }
  /* the leaf of the front, on its own hinge */
  hang(key) { const H = this.i.H, g = this.kit.get('door-' + key)?.full, at = H.plans[0].gate; if (!g || !at) return; const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(g.p, 3)); B.setAttribute('normal', new THREE.BufferAttribute(g.n, 3)); B.setAttribute('color', new THREE.BufferAttribute(g.c, 3, true)); B.setIndex(new THREE.BufferAttribute(g.i, 1)); const m = this.leaf = new THREE.Mesh(B, H.room.mat); m.position.set(at.x, 0, at.z); m.rotation.y = GATE.open; H.room.g.add(m); }
  /* from here you look out of your own eyes; the choice is put once, and the key stays on the screen */
  wait() { const w = this.w, c = w.a.cam; this.go('wait'); this.hear = 14; c.yaw = this.seat.yaw + .5 + Math.PI; c.pitch = .04; w.shell.talk('Holding room', this.name(this.D), 'One hour on the clock. Everything else is already settled.', [['life:in:post:wait', 'Wait here', this.left + ' minutes left'], ['life:in:post:skip', 'Skip remaining time', 'Straight to the release']], 'The passage'); }
  /* up, and out past the desk on your own feet */
  hall() { const w = this.w; this.drop(); this.unpose(); if (this.i.H) this.i.leave(); this.clock(); this.hidden = false; const D = this.D, o = this.o, I = this.info(D), at = this.i.planOf(I).posts.out; this.i.go(I, { u: at.x, v: at.z }); const inside = !!this.i.H; if (!inside) { const u = Math.sin(D.yaw), v = Math.cos(D.yaw); Object.assign(w.walker, { x: D.door.x + u * (DEEP + 1), z: D.door.z + v * (DEEP + 1), yaw: D.yaw }); w.walker.y = w.groundAt(w.walker.x, w.walker.z); } else { w.walker.yaw = this.i.H.yaw; w.a.cam.yaw = this.i.H.yaw + Math.PI; w.a.cam.pitch = .05; } this.end(false); o.done(true, inside); }
  unpose() { const c = this.w.a.character; if (c?.poser === this.pose) c.poser = null; this.pose = null; }
  drop() { if (this.leaf) { this.leaf.removeFromParent(); this.leaf.geometry.dispose(); this.leaf = null; } if (this.car) { this.car.m.removeFromParent(); this.car = null; } }
  end(back = true) { this.drop(); this.unpose(); if (this.i.H?.I.post === 'cell') this.i.leave(); if (back && this.back) Object.assign(this.w.a.cam, this.back); this.on = false; this.at = null; this.cutting = null; this.hidden = false; this.D = null; this.dark(false); }
  clear() { if (this.on) { const o = this.o; this.clock(); this.end(); o.done(false); } }
  /* a place in the street with a free line to the door: the widest view first, closer and straighter where the street is narrow */
  spot(D) {
    const w = this.w, s = Math.sin(D.yaw), c = Math.cos(D.yaw), at = (far, side) => [D.door.x + s * far + c * side, D.door.z + c * far - s * side], free = (far, side) => { for (const aim of [-2, 2]) { const [ax, az] = at(DEEP + 1.2, aim), [x, z] = at(far + .8, side * 1.1); for (let i = 0; i <= 14; i++) if (w.bi.inside(ax + (x - ax) * i / 14, az + (z - az) * i / 14)) return false; } const [x, z] = at(far, side), y = w.groundAt(x, z) + 2.3; return !w.cover?.between({ x: at(DEEP + .6, 0)[0], y: D.y + 2, z: at(DEEP + .6, 0)[1] }, { x, y, z }); };
    for (const far of [12.5, 11, 9.5, 8, 6.8]) for (const k of [.52, -.52, .3, -.3, 0]) if (free(far, far * k)) return [far, far * k]; return [6.2, 0];
  }
  /* where the picture is taken from while this runs. True when it has taken the camera */
  frame(cam) {
    if (!this.on || this.at === 'load') return false; const w = this.w, ox = w.origin.x, oz = w.origin.z, u = this.t;
    if (this.at === 'front') { const D = this.D, s = Math.sin(D.yaw), c = Math.cos(D.yaw), [F, K] = this.shot, far = F - u * F * .05, side = K * (1 - u * .07), x = D.door.x + s * far + c * side, z = D.door.z + c * far - s * side, g = Math.max(w.groundAt(x, z), D.y); cam.position.set(x - ox, g + 2.3 + u * .12, z - oz); cam.lookAt(D.door.x + s * 1.5 - ox, D.y + 2, D.door.z + c * 1.5 - oz); w.a.character.root.visible = false; return true; }
    const H = this.i.H; if (!H || H.I.post !== 'cell') return false; const me = w.a.character.root;
    if (this.at !== 'cell') { const S = this.seat, c = w.a.cam, f = .16, x = S.x + Math.sin(S.yaw) * f - ox, z = S.z + Math.cos(S.yaw) * f - oz, y = H.base + S.S.h + .74, q = Math.max(-.9, Math.min(.9, c.pitch)); cam.position.set(x, y, z); cam.lookAt(x - Math.sin(c.yaw) * Math.cos(q), y - Math.sin(q), z - Math.cos(c.yaw) * Math.cos(q)); me.visible = false; return true; }
    const F = H.I.F, e = ease(Math.min(1, u / LIMIT.cell)), p = toWorld(H, F.w / 2 - .7 - e * .7, F.d / 2 - .45 - e * .5), S = this.seat; cam.position.set(p.x - ox, H.base + 1.62 - e * .12, p.z - oz); cam.lookAt(S.x - ox, H.base + .86, S.z - oz); w.a.character.root.visible = true; return true;
  }
}
