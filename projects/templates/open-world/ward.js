// Inside a hospital: walk in from the entrance hall, be seen to at the desk, buy something at the dispensary, or wake up in a bed after the ambulance and walk out by yourself.
// The plan is wardplan.js. Drawn by indoors.js like any other building. Nothing in here can be taken, and nobody in here fights.
import * as THREE from 'three';
import { Kit } from './stage.js';
import { toWorld } from './homeplan.js';
import { SIZE, busy, fee } from './wardplan.js';
import { h1 } from './stalls.js';
import { seated } from './rig.js';
import { dress } from './looks.js';

const SCRUBS = [0x2b7f86, 0x3f6f9c, 0x5d8f6a, 0xf1f3f2], SKIN = [0x5b3a26, 0x8d5a3c, 0xc99470, 0x6a4129, 0xe0b58f, 0x3f281b], HAIR = [0x15110d, 0x2a1d15, 0x8a8782, 0x4a2f1c], TOPS = [0x7a3a34, 0x5b7083, 0xc49a4a, 0x4f6b57, 0x6b5a78, 0xd9d2c4];
const SAY = { nurse: ['Visiting is until seven. Wash your hands, please.', 'Ward is quiet. I did not say that out loud.', 'If you are looking for the canteen, so is everybody.', 'You walked in by yourself. That is a good start.'], doctor: ['Twelve hours in. Ask me something easy.', 'Rest, water, and stop doing whatever that was.', 'Nothing broken. Sit down before you fall down.'], wait: ['Number forty-one. They are on thirty-six.', 'I only came to drive somebody.', 'The machine takes coins. It does not give anything back.', 'It is always this cold in here.'], bed: ['They say tomorrow. They said that yesterday.', 'Is it raining? I cannot see from here.', 'The tea is better than you would think.'] };

export class Wards {
  constructor(indoors) { this.i = indoors; this.w = indoors.w; this.kit = new Kit(indoors.kit.base, 'ward'); this.known = new Map(); this.stats = { in: 0, seen: 0, woke: 0 }; }
  get ok() { return !!this.kit.ok; }
  /* the furniture joins what the rooms are drawn with */
  load() { return this.loading ||= Promise.all([this.i.furn.load(), this.i.kit.ok || this.i.kit.load()]).then(() => this.i.furnish()).then(() => this.kit.load()).then(K => { for (const m in K.m) { this.i.furn.m[m] = K.m[m]; const k = m.split('~')[0], l = this.i.sorts[k] ||= []; if (!l.includes(m)) l.push(m); } }).catch(e => { this.loading = null; throw e; }); }
  info(s) {
    const id = 'ward' + Math.round(s.door.x) + '_' + Math.round(s.door.z), had = this.known.get(id); if (had) return had; const nx = Math.sin(s.yaw), nz = Math.cos(s.yaw), seed = Math.floor(h1(Math.round(s.door.x), Math.round(s.door.z), 797) * 1e6), I = { id, ward: s.place.n || s.place.name || 'The clinic', kind: 'hospital', seed, h: 4, floors: 1, number: 1, y: s.y + .06, f: { x: s.door.x, z: s.door.z, nx, nz, yaw: s.yaw }, F: { x: s.door.x - nx * (SIZE.d / 2 + .1), z: s.door.z - nz * (SIZE.d / 2 + .1), yaw: s.yaw, w: SIZE.w, d: SIZE.d, door: 0 } }; this.known.set(id, I); return I;
  }
  /* the hospital whose inner door you stand at */
  near(me) { const H = this.w.hospitals; if (!H) return null; for (const s of H.all()) { if (s.police) continue; const dx = me.x - s.door.x, dz = me.z - s.door.z; if (dx * dx + dz * dz > 900) continue; this.load().catch(() => {}); const c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = dx * c - dz * n, b = dx * n + dz * c; if (Math.abs(a) < 1.9 && b > -.4 && b < 1.5 && Math.abs(me.y - s.y) < 1.6) return this.info(s); } return null; }
  /* after the ambulance: beside a bed, on your own feet */
  wake(s) { const i = this.i; if (!this.ok || !i.kit.ok || !i.furn.ok || i.busy || i.H || this.w.home) return false; const I = this.info(s), P = this.i.planOf(I), b = P.beds.find(q => !q.bay); if (!b) return false; this.stats.woke++; /* the screen is black already */ i.go(I, { u: b.x, v: b.z + Math.cos(b.yaw) * 1.75, woke: b }); return true; }
  /* ---- people ---- */
  one(name, seed, o, look) { const w = this.w, H = this.i.H, p = toWorld(H, o.x, o.z), y = H.base + .01, ac = w.a.combat.add('civilian', p.x - w.origin.x, p.z - w.origin.z, H.yaw + (o.yaw || 0), { y, palette: look }); ac.brain = null; ac.civilian = ac.noRespawn = true; ac.name = name; if (!o.seat) ac.lookTag = 'medic'; ac.streetFloor = () => y; ac.groundFn = () => ac.streetFloor; dress(ac, { tall: .95 + h1(seed, 3, 799) * .1, hat: null, vest: null, bag: null, hue: h1(seed, 4, 799) }); if (o.seat) { ac.character.poser = seated(.46, seed); ac.frozen = true; } this.i.people.push({ ...o, ac, l: 0, seed, name, x: p.x, z: p.z, u: o.x, v: o.z, sus: 0, up: 0, still: true }); return ac; }
  staff() {
    const i = this.i, I = i.H.I, P = i.H.plans[0], hour = this.w.a.env.p.time, r = (k, s = 801) => h1(I.seed + i.day, k, s), pick = (l, k) => l[Math.floor(r(k) * l.length)], person = (k, top, pants) => ({ jacket: top, pants, skin: pick(SKIN, k), hair: pick(HAIR, k + 40), trim: top }); this.stats.in++;
    const [wait, taken] = busy(hour, r(1)), g = P.posts, S = pick(SCRUBS.slice(0, 3), 2); this.one('Sister at the desk', I.seed + 1, { ...g.desk }, person(3, S, 0x22333a)); if (hour > 7 && hour < 20) this.one('Dispensary', I.seed + 2, { ...g.pharm }, person(4, 0xf1f3f2, 0x3a4652)); this.one('Nurse', I.seed + 3, { ...g.nurse, talk: SAY.nurse }, person(5, S, S)); this.one('Doctor', I.seed + 4, { ...g.doctor, talk: SAY.doctor }, person(6, 0xf1f3f2, 0x2a3138));
    const seats = [...P.seats].sort((a, b) => h1(Math.round(a.x * 10), Math.round(a.z * 10), I.seed % 997) - h1(Math.round(b.x * 10), Math.round(b.z * 10), I.seed % 997)); for (let k = 0; k < Math.min(wait, seats.length); k++) this.one('Somebody waiting', I.seed + 10 + k, { ...seats[k], seat: true, talk: SAY.wait }, person(10 + k, pick(TOPS, 20 + k), pick([0x2a3138, 0x4a4f55, 0x39465c], 30 + k)));
    let n = 0; for (const [k, b] of P.beds.entries()) { if (n >= taken || i.H.woke === b || Math.abs(b.x - (i.H.woke?.x ?? 99)) < .1 && Math.abs(b.z - (i.H.woke?.z ?? 99)) < .1 || r(k, 803) > .72) continue; n++; this.patient(b, I.seed + 50 + k, pick(SKIN, 60 + k), pick(HAIR, 70 + k)); }
  }
  patient(b, seed, skin, hair) { const H = this.i.H, g = new THREE.Group(), m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9 }), top = b.bay ? 1.02 : .8, body = new THREE.Mesh(new THREE.CapsuleGeometry(.19, 1.02, 5, 14).rotateX(Math.PI / 2).scale(1.25, .66, 1), m([0xbfd4d6, 0xd8dcd2, 0xa9bfce][seed % 3])), fold = new THREE.Mesh(new THREE.BoxGeometry(.62, .035, .2), m(0xf4f5f2)), head = new THREE.Mesh(new THREE.SphereGeometry(.105, 18, 14).scale(.88, 1, 1.12), m(skin)), cap = new THREE.Mesh(new THREE.SphereGeometry(.112, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5).rotateX(-1.25).scale(.92, 1, 1.1), m(hair)); body.position.set(0, top + .06, .2); fold.position.set(0, top + .19, -.32); head.position.set(0, top + .15, -b.d / 2 + .42); cap.position.set(0, top + .155, -b.d / 2 + .4); for (const o of [body, fold, head, cap]) { o.castShadow = o.receiveShadow = true; g.add(o); } g.position.set(b.x, 0, b.z); g.rotation.y = b.yaw; H.group.add(g); const e = b.d / 2 + .5, p = toWorld(H, b.x + Math.sin(b.yaw) * e, b.z + Math.cos(b.yaw) * e); this.i.people.push({ bed: g, l: 0, seed, x: p.x, z: p.z, u: b.x, v: b.z, sus: 0, up: 0, asleep: true, still: true, patient: true, talk: seed % 2 ? SAY.bed : null }); }
  /* ---- what E does ---- */
  spots(P) { const g = P.posts; return [[g.desk.at.x, g.desk.at.z, 1.3, 'Speak to the sister', 'ward:desk'], ...(this.i.people.some(q => q.name === 'Dispensary') ? [[g.pharm.at.x, g.pharm.at.z, 1.1, 'Dispensary', 'ward:pharm']] : [])]; }
  cost() { const w = this.w, p = w.a.player; return fee(p.hp, p.maxHp || 120, w.play.record.credits); }
  do(id) {
    const w = this.w, sh = w.shell, p = w.a.player, most = p.maxHp || 120, H = this.i.H, hurt = p.hp < most * .97, open = id === 'ward:desk'; if (open) return sh.talk('The sister on duty', H.name, hurt ? p.hp < most * .4 ? 'She looks at you, and then at the floor behind you. “Sit. Now.”' : '“Name, and where does it hurt?”' : '“You look fine to me. Are you visiting?”', [...(hurt ? [['life:in:ward:heal', 'Be seen to', this.cost() ? 'R ' + this.cost() : 'Free']] : []), ['life:in:ward:rest', 'Sit and wait an hour'], ['close', hurt ? 'It is nothing' : 'Just visiting']], 'Reception');
    return sh.talk('Dispensary', H.name, 'Plasters, cough sweets, and a queue that is only you.', [['life:in:ward:kit', 'Plasters and something for the pain', 'R 45'], ['close', 'Not today']], 'Dispensary');
  }
  act(k) {
    const w = this.w, p = w.a.player, most = p.maxHp || 120; w.play.close(); if (!this.i.H?.I.ward) return; if (k === 'heal') { const c = this.cost(); return w.shell.fade(() => { if (c) w.life.pay(-c); p.hp = most; w.a.env.set({ time: (w.a.env.p.time + .5) % 24 }); this.stats.seen++; w.life.event = 'ward:seen'; w.life.save(); w.shell.card('Good as new', c ? 'R ' + c + ' · keep the bandage dry' : 'No charge · keep the bandage dry', true); }); }
    if (k === 'rest') return w.shell.fade(() => { w.a.env.set({ time: (w.a.env.p.time + 1) % 24 }); w.nightfall?.(); p.hp = Math.min(most, p.hp + 20); w.life.gyms.rested?.(1); this.i.staffAgain(); w.say('An hour of somebody else’s magazines', 2800); });
    if (k === 'kit') { if (w.play.record.credits < 45) return w.say('You are short of R 45', 2400); w.life.pay(-45); p.hp = Math.min(most, p.hp + 45); w.a.fx?.play?.('pickup', .7); w.life.save(); return w.say('That helps', 2200); }
  }
}
