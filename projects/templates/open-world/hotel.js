// Hotels, and the people in a lobby who want to know what you are doing there. A share of the tall buildings that carry no name on the map are hotels with invented names: ask at the desk, pay, and a room upstairs is yours until the morning.
// Or do not pay. Rooms have locks, floors have a guard, and the man at the lift asks questions. isHotel(), rate(), rooms() and bluff() are pure (tools/hotel-test.mjs).
import * as THREE from 'three';
import { h1 } from './stalls.js';
import { floorPlan, core } from './insides.js';
import { clear } from './homeplan.js';

const pick = (l, r) => l[Math.min(l.length - 1, Math.floor(r * l.length))];
/* b: a building of the map. Only unnamed ones, so a real hotel is never robbed */
export const isHotel = (b, floors = Math.floor(((b.h || 4) - .4) / 3.1)) => !b.n && floors >= 3 && (/hotel/.test(b.k || '') || !/dormitory|office/.test(b.k || '') && h1(Math.abs(b.id) % 1000003, 71, 801) < .16);
export const hotelName = seed => pick(['The Cormorant', 'Hotel Marula', 'The Long Tide', 'Kestrel House Hotel', 'The Blue Gum', 'Hotel Tamboti', 'The Harbour Lamp', 'Silver Tree Hotel', 'The Half Moon', 'Hotel Agapanthus', 'The Night Heron', 'Copper Kettle Hotel'], h1(seed, 3, 803));
export const rate = (seed, floors) => 280 + Math.round(h1(seed, 5, 805) * 14 + Math.min(floors, 14) * 2.5) * 20;
export const number = (level, id) => level * 100 + id + 1;
/* a free room: never one somebody has broken into. taken(level, id); from: which to try first. null when it is full */
export function rooms(plan, floors, taken, from = 0) { const n = floors - 1; for (let i = 0; i < n; i++) { const level = 1 + (from + i) % n, U = plan(level).units || []; for (let j = 0; j < U.length; j++) { const u = U[(from * 3 + j) % U.length]; if (!taken(level, u.id)) return { level, id: u.id, seed: u.seed }; } } return null; }
/* does the guard believe you? A mask or a gun in your hand never helps, and the third story of the day is one too many */
export const bluff = (r, { mask = false, armed = false, tries = 0 } = {}) => !mask && !armed && tries < 3 && r < .68 - tries * .2;

const ASK = { hotel: ['Evening. Which room, please?', 'Lifts are for guests. Are you a guest?', 'I have not seen you before. Room number?'], flats: ['Who are you here to see?', 'Visitors sign the book. What is the flat number?', 'I know everyone who lives here. I do not know you.'], office: ['Do you have an appointment?', 'Visitors wear a card. Where is your card?', 'Which company, please? And who is expecting you?'] };
const LINE = { hotel: ['My wife has the card', 'Two floors up, I left my charger'], flats: ['Delivery, they are waiting', 'My cousin’s place, fourth door'], office: ['Here about the photocopier', 'Ten o’clock, with the lawyers'] };

export class Hotels {
  constructor(indoors) { this.i = indoors; this.w = indoors.w; this.signs = new Map(); this.t = 0; this.stats = { booked: 0, stopped: 0 }; }
  sort(I) { return I.hotel ? 'hotel' : I.kind; }
  unit(I) { return I.hotel ? 'Room' : I.kind === 'office' ? 'Suite' : 'Flat'; }
  /* is there somebody at the lift? */
  guarded(I) { return I.floors > 1 && (I.hotel || h1(I.seed, 7, 807) < (I.kind === 'office' ? .75 : .4)); }
  /* the ground floor's guard, and one upstairs on some floors. add(P, l, seed, o) as in indoors.js */
  staff(P, add) {
    const H = this.i.H, I = H.I, F = I.F, C = core(F.w, F.d), key = this.i.log(I.id).room; if (!P.lift || !this.guarded(I) || I.kind === 'office' && !this.i.who(I).open && !H.forced) return;
    if (H.level) { if (h1(I.seed, H.level, 809) > (I.hotel ? .45 : .3)) return; const s = h1(I.seed, H.level, 811) > .5 ? 1 : -1, [x, z] = clear(C.x + s * Math.min(F.w / 2 - 1.2, 4.5), (C.back + C.front) / 2, P.solid, .32); return add(P, 0, I.seed + 90 + H.level, { x, z, yaw: -s * Math.PI / 2, name: 'Security', guard: true, brave: true, lives: !(key && key.level === H.level), talk: ['Quiet floor. I like a quiet floor.', 'Ice machine is broken. Do not ask me about the ice machine.', 'Twelve hours on these feet.'] }); }
    if (this.i.log(I.id).guardOut) return; const [x, z] = clear(C.x + 1.35, C.back + .75, P.solid, .32); add(P, 0, I.seed + 90, { x, z, yaw: 0, name: 'Security', guard: true, brave: true, talk: ['Sign in, sign out. That is the whole job.', 'The cameras work. Most of them.', 'Lift is behind me.'] });
  }
  guard() { return this.i.people.find(q => q.guard && !q.up && q.ac && q.ac.hp > 0) || null; }
  /* you press the lift button. True when somebody has something to say about it */
  stop() {
    const i = this.i, H = i.H, I = H.I, L = i.log(I.id), g = !H.level && this.guard(); if (!g || L.room || L.pass || !I.hotel && I.kind === 'flats' && !i.dark && h1(I.seed, i.day, 813) > .5) return false;
    const me = this.w.walker, k = this.sort(I); g.ac.yaw = Math.atan2(me.x - g.x, me.z - g.z); this.stats.stopped++; this.w.life.event = 'in:guard';
    this.w.shell.talk('Security', H.name, pick(ASK[k], Math.random()), [...LINE[k].map((t, n) => ['life:in:guard:' + n, t]), ['life:in:guard:pay', 'Slip him something', 'R 120'], ['close', 'Never mind']], 'At the lift'); return true;
  }
  answer(v) {
    const i = this.i, w = this.w, H = i.H, g = this.guard(); if (!H || !g) return; const L = i.log(H.I.id);
    if (v === 'pay') { if (!w.life.daily.spend(120)) return; L.pass = 1; return w.say('“I saw nothing. I am looking at the plant.”', 3400); }
    const ok = bluff(h1(H.I.seed + +v * 7, i.day * 9 + (L.tries || 0), 815), { armed: w.brawl.weapon !== 'fists', tries: L.tries || 0 }); L.tries = (L.tries || 0) + 1; if (ok) { L.pass = 1; return w.say('“Go on up, then.”', 2800); }
    if (L.tries < 2) return w.say('“No. Try the truth, or try the door.”', 3400); L.guardOut = 1; i.alert(g);
  }
  /* the person behind the desk */
  desk() {
    const i = this.i, H = i.H, I = H.I, L = i.log(I.id); if (!I.hotel) return false; const R = L.room, w = this.w; w.life.event = 'in:desk';
    if (R) { w.shell.talk('Reception', H.name, `You are in ${number(R.level, R.id)}, floor ${R.level}. The lift is behind you. Breakfast is until ten, and then it is lunch.`, [['life:in:desk:up', 'Go up to the room'], ['close', 'Thank you']], 'Front desk'); return true; }
    w.shell.talk('Reception', H.name, pick(['Welcome. One night, one key, no questions about the carpet.', 'We have a room. It has a window. Some of the window has a view.', 'Travelling light, I see. Best way.'], h1(I.seed, i.day, 817)), [['life:in:desk:book', 'Book a room', 'R ' + rate(I.seed, I.floors)], ['close', 'Just looking']], 'Front desk'); return true;
  }
  act(v) {
    const i = this.i, w = this.w, H = i.H; if (!H) return; const I = H.I, L = i.log(I.id); if (v === 'up') return L.room && i.ride(L.room.level, L.room); if (v !== 'book' || L.room) return;
    const R = rooms(l => floorPlan(I.kind, I.F, I.seed, l, I.h), I.floors, (l, id) => L.took['u' + l + '/' + id], Math.floor(h1(I.seed, i.day, 819) * 97)); if (!R) return w.say('“Full. A wedding. Do not get married, my friend.”', 3400);
    if (!w.life.daily.spend(rate(I.seed, I.floors))) return; L.room = R; L.took['u' + R.level + '/' + R.id] = 1; L.took['gone/' + R.seed] = 1; this.stats.booked++; w.life.event = 'hotel:booked'; w.life.save(); w.say(`Room ${number(R.level, R.id)} is yours until the morning. Take the lift to floor ${R.level}`, 4600);
  }
  /* the bed in the room you paid for: a spot for indoors.js */
  spots(P) { const H = this.i.H, R = this.i.log(H.I.id).room; if (!R || R.level !== H.level) return []; const U = P.units?.find(u => u.id === R.id); if (!U) return []; return P.things.flatMap(T => /^(bed|single)$/.test(T.k) && Math.abs(T.x - U.cx) < U.w / 2 && Math.abs(T.z - U.cz) < U.d / 2 ? [[T.x + Math.sin(T.yaw) * (T.d / 2 + .35), T.z + Math.cos(T.yaw) * (T.d / 2 + .35), 1.3, 'Go to bed', 'hotelbed']] : []); }
  bed() { this.w.shell.talk('Your room', this.i.H.name, 'Two pillows, one of them trying.', [['life:in:bed:7', 'Sleep until morning'], ['life:in:bed:18', 'Rest until evening'], ['close', 'Not tired']], 'Room ' + number(this.i.H.level, this.i.log(this.i.H.I.id).room.id)); }

  // ---------- outside: the lit name over the door ----------
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 1.6; const w = this.w, me = w.walker, seen = new Set(); if (w.home || !w.bi) return;
    for (const rec of w.bi.near(me.x, me.z, 110)) { if (seen.size > 7) break; if (rec.b.deck || !isHotel(rec.b)) continue; const I = this.i.info(rec); if (!I?.hotel) continue; seen.add(I.id); if (!this.signs.has(I.id)) this.sign(I); }
    for (const [id, s] of this.signs) if (!seen.has(id)) { s.g.removeFromParent(); s.m.map?.dispose(); s.m.dispose(); s.g.geometry.dispose(); this.signs.delete(id); } const night = this.i.dark; for (const s of this.signs.values()) { s.m.emissiveIntensity = night ? 1.25 : .12; s.g.position.set(s.x - w.origin.x, s.y, s.z - w.origin.z); }
  }
  sign(I) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#191613'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#d8c394'; g.lineWidth = 3; g.strokeRect(6, 6, 500, 84); g.fillStyle = '#f3e3bd'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 46; do g.font = `600 ${z}px Georgia,serif`; while (g.measureText(I.hotel).width > 460 && (z -= 2) > 20); g.fillText(I.hotel, 256, 50);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .1, roughness: .6 }), f = I.f, mesh = new THREE.Mesh(new THREE.BoxGeometry(3.6, .68, .14), m); mesh.rotation.y = f.yaw ?? Math.atan2(f.nx, f.nz);
    const s = { g: mesh, m, x: f.x + f.nx * .16, z: f.z + f.nz * .16, y: this.w.groundAt(f.x + f.nx * .8, f.z + f.nz * .8) + 3.15 }; this.w.group.add(mesh); mesh.position.set(s.x - this.w.origin.x, s.y, s.z - this.w.origin.z); this.signs.set(I.id, s);
  }
  dispose() { for (const s of this.signs.values()) { s.g.removeFromParent(); s.m.map?.dispose(); s.m.dispose(); s.g.geometry.dispose(); } this.signs.clear(); }
}
