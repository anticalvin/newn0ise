// What happens after you go down. Two endings, never both. Shot: an ambulance comes, its crew carry you off, and you walk out of the nearest real hospital a few hours later with less money. Knocked out: you lie where you are, and you can wait or let the hours pass.
// Either way, if the police put you there they empty your pockets once, and then they go. Every step has a time limit, so nothing that is missing (a road, a crew, a hospital) can leave you lying there.
// The rules are pure and tested in node; Rescue puts them in the street.
import * as THREE from 'three';
import { fleetModel } from './traffic-models.js';
import { ahead } from './police.js';
import { corners, touch, LONG, WIDE } from './patrolcar.js';
import { detour, long, along } from './detour.js';
import { boxPush } from './solid.js';
import { contact as reach } from './struggle.js';
import { plate } from './homes.js';
import { dress } from './looks.js';
import { best, DEEP } from './hospitals.js';

/* a bullet that landed this long ago still counts as what put you down */
export const FRESH = 2.5, HOURS = 4, NEAR = 14000, SELF = 26;
export const LIMIT = { frisk: 9, wait: 3.2, drive: 13, crew: 9, carry: 9, away: 3.4, arrive: 5, out: 3.2 };
export const endingOf = hit => hit && hit.kind === 'bullet' && hit.ago < FRESH ? 'shot' : 'out';
/* the hospital takes an eighth of what you have, never more than R 600 and never what you do not have */
export const billFor = cash => cash <= 0 ? 0 : Math.min(Math.floor(cash), Math.max(60, Math.min(600, Math.round(cash / 80) * 10)));
/* the money of one time you went down: whoever asks first gets it, and nobody asks twice */
export class Purse { constructor() { this.frisked = this.billed = false; } frisk(cash) { if (this.frisked) return 0; this.frisked = true; return Math.max(0, Math.floor(cash)); } bill(cash) { if (this.billed || this.frisked) return 0; this.billed = true; return billFor(cash); } }
export const ORDER = ['wait', 'drive', 'crew', 'carry', 'away', 'arrive', 'out'];

/* the front of the building nearest to a point: from its middle out towards the street until the wall ends, then on to where there is room for a stretcher. `inside` tells whether a point is in a building */
export function entrance(p, road, inside, R = 90) {
  const deep = (x, z) => inside(x, z) && [[4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => inside(x + a, z + b)); let B = deep(p.x, p.z) ? p : null;
  for (let r = 4; r <= R && !B; r += 4) for (let i = 0, n = Math.ceil(r * 1.6); i < n && !B; i++) { const a = i / n * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (deep(x, z)) B = { x, z }; } if (!B) return null;
  const dx = road.x - B.x, dz = road.z - B.z, L = Math.hypot(dx, dz); if (L < 6) return null; const ux = dx / L, uz = dz / L; let k = 0; while (k < L && inside(B.x + ux * k, B.z + uz * k)) k += .4; k += .5; let m = k; while (m < Math.min(L - 1, k + 9) && !inside(B.x + ux * (m + 1), B.z + uz * (m + 1))) m += .4; if (m - k < 2.5) return null;
  return { x: B.x + ux * m, z: B.z + uz * m, yaw: Math.atan2(ux, uz), door: { x: B.x + ux * k, z: B.z + uz * k } };
}

const WHITE = { jacket: 0x2f7d5c, pants: 0x1d4a3c, skin: 0x8d5a3c, hair: 0x15110d, trim: 0xf2c62e }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* flat on your back, for the pose of the body on the stretcher */
export function lying(c) { const set = (o, x, y, z) => o.rotation.set(x, y, z); c.body.rotation.set(-Math.PI / 2, 0, 0); c.body.position.set(0, .13, 0); c.hips.rotation.set(0, 0, 0); c.spine.rotation.set(0, 0, 0); c.headG.rotation.set(.12, .2, 0); for (const [g, s] of [[c.legL, 1], [c.legR, -1]]) { set(g.up, 0, 0, .05 * s); set(g.lo, .06, 0, 0); set(g.end, .3, 0, 0); } for (const [g, s] of [[c.armL, 1], [c.armR, -1]]) { set(g.up, .04, 0, .16 * s); set(g.lo, -.14, 0, 0); } }

/* seconds the hospital's streets may take to arrive */
const WAIT = 9;
/* what makes a white van an ambulance: band, name, lamps. A fresh set for each van. */
export function ambulance() { const g = new THREE.Group(), lamps = []; const band = new THREE.MeshStandardMaterial({ color: 0xd8432e, roughness: .55 }); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.012, .26, 4.3), band); b.position.set(s * 1.008, 1.05, -.45); g.add(b); const p = plate('AMBULANCE', 2, .36, '#1f6b5a', '#f4f6f5'); p.position.set(s * 1.016, 1.72, -.8); p.rotation.y = s * Math.PI / 2; g.add(p); } for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, .13, .28), new THREE.MeshBasicMaterial({ color: 0x511 })); l.position.set(s * .5, 2.62, .7); g.add(l); lamps.push(l); } return { g, lamps }; }
export class Rescue {
  constructor(world) { this.w = world; this.on = false; this.g = new THREE.Group(); this.g.name = 'rescue'; this.n = 0; this.men = []; this.stage = null; this.stats = { shot: 0, out: 0, frisked: 0, hospital: 0 }; this.eye = new THREE.Vector3(); this.at = new THREE.Vector3(); }
  get cash() { return this.w.play.record?.credits ?? 0; }
  /* the player went down. Returns how it ends. */
  begin(how) {
    const w = this.w, P = w.police; this.on = true; this.id = ++this.n; this.how = how; this.purse = new Purse(); this.no = new Set(); this.home = null; this.t = 0; this.stage = how === 'shot' ? 'wait' : null; this.done = false; this.stats[how]++; this.law = (P?.stars || 0) > 0 ? { t: 0, o: null } : null; this.name = null; return how;
  }
  /* they have seen enough: one of them comes over, empties your pockets, and they all go */
  frisk(dt) {
    const L = this.law, w = this.w, P = w.police, me = w.walker; if (!L) return; L.t += dt; const men = P.officers.filter(o => o.alive), d = o => Math.hypot(o.who.x - me.x, o.who.z - me.z);
    if (!L.o || !L.o.alive) L.o = men.sort((a, b) => d(a) - d(b))[0] || null; for (const o of men) if (o !== L.o) { o.ac.sentry = null; o.ac.weaponPose = null; o.ac.intent.mx = o.ac.intent.mz = 0; o.ac.sentry = still; }
    const o = L.o; let end = L.t > LIMIT.frisk + (L.closing ? 7 : 0) || !o && L.t > 4, got1 = false; if (o) { const k = d(o); o.ac.weaponPose = null; o.ac.sentry = (dt2, p) => { void dt2; const dx = me.x - o.who.x, dz = me.z - o.who.z, m = Math.hypot(dx, dz) || 1, go = m > 1.15; o.ac.yaw = Math.atan2(dx, dz); o.ac.wantBlock = false; o.ac.intent.run = m > 7; o.ac.intent.mx = go ? dx / m : 0; o.ac.intent.mz = go ? dz / m : 0; void p; }; if ((L.lookT = (L.lookT || 0) - dt) <= 0) { L.lookT = .8; L.closing = k < (L.last ?? 1e9) - .5; L.last = k; } const beside = k < 1.6 && reach(w, o); L.near = beside ? (L.near || 0) + dt : 0; if (L.near > 1.3) end = got1 = true; else if (L.skip) got1 = k < 45 && Math.abs(o.ac.pos.y - me.y) < 4 && (L.closing || beside); }   /* coming over takes as long as it takes, within reason. Somebody who cannot get to you takes nothing */
    if (!end) return; this.law = null; const got = o && got1 ? this.purse.frisk(this.cash) : 0; if (got) { w.life.pay(-got); this.stats.frisked++; w.a.fx?.play?.('pickup', .7); } w.say(!o ? 'The police have gone' : got ? 'They took your R ' + got + ' and left' : !got1 ? 'They could not get to you, and left' : 'They went through your pockets, found nothing, and left', 4200); P.heat = 0; P.stars = 0; P.standDown?.(); w.life.save();
  }
  update(dt) {
    if (!this.on) return; const w = this.w; this.frisk(dt); if (!this.stage) return; this.t += dt; if (!this.g.parent) w.group.add(this.g);
    if (this.van) this.flash(dt); this[this.stage](dt);
  }
  next(s) { this.eyeAt = s === 'carry' ? this.eyeAt : undefined; this.stage = s; this.t = 0; }
  /* ---- the shot ending, step by step ---- */
  wait() { if (this.law || this.t < LIMIT.wait) return; this.outside(); this.call(); this.next('drive'); }
  /* shot indoors: they bring you out to the front door */
  outside() { const w = this.w; if (w.home) { const H = w.home, to = H.returnTo; if (w.indoors.H) w.indoors.leave(); else w.street?.(); if (to) Object.assign(w.walker, { x: to.x, z: to.z, y: w.groundAt(to.x, to.z) }); this.free(); } }
  /* the ragdoll is put away and the body is a figure again, lying down */
  free() { const w = this.w, P = w.a.player, me = w.walker; if (!P.alive || P.fall || P.state !== 'free') P.respawn(me.x - w.origin.x, me.z - w.origin.z, me.yaw, me.y); P.hp = Math.max(1, P.hp * .2); P.inv = 60; this.flat = true; w.a.character.poser = this.pose ||= c => lying(c); }
  call() {
    const w = this.w, me = w.walker, n = w.graph?.nearest(me.x, me.z, 90, true); this.kerb = n ? { x: n.x, z: n.z } : { x: me.x + 6, z: me.z }; const m = fleetModel('courier'), v = this.van = { m: new THREE.Group(), x: this.kerb.x, z: this.kerb.z, yaw: 0, v: 13, path: [], lamps: [], id: 9000 + this.n, y: undefined, box: { c: [0, 0, 0], h: [WIDE, 1.1, LONG], q: [0, 0, 0, 1], of: ['police car'] } }, body = new THREE.Mesh(m.geometry, m.material); body.castShadow = true; v.m.add(body);
    const A = ambulance(); v.m.add(A.g); v.lamps.push(...A.lamps);
    if (n) { let far = null; for (let i = 0; i < 8 && !far; i++) { const a = me.yaw + Math.PI + i * .78, q = w.graph.nearest(this.kerb.x + Math.cos(a) * 85, this.kerb.z + Math.sin(a) * 85, 40, true), r = q && Math.hypot(q.x - me.x, q.z - me.z) > 45 && w.graph.route(q, this.kerb, { maxNodes: 1500 }); if (r?.length) far = { q, r }; } if (far) { Object.assign(v, { x: far.q.x, z: far.q.z }); v.path = ahead(v, [...far.r.map(p => ({ x: p.x, z: p.z })), { ...this.kerb }]); if (v.path[0]) v.yaw = Math.atan2(v.path[0].x - v.x, v.path[0].z - v.z); } else { const e = n.edge; v.yaw = Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z); } }
    this.room(v); this.g.add(v.m); this.put(v); w.sim.events?.emit('siren', v.x, v.z, { strength: .5, radius: 90, ttl: 10 });
  }
  put(v) { const w = this.w; v.m.position.set(v.x - w.origin.x, w.groundAt(v.x, v.z), v.z - w.origin.z); v.m.rotation.y = v.yaw; if (v.box) { v.box.c[0] = v.x; v.box.c[1] = v.m.position.y + .85; v.box.c[2] = v.z; v.box.q[1] = Math.sin(v.yaw / 2); v.box.q[3] = Math.cos(v.yaw / 2); } }
  /* what stands on the street because of it: nobody and nothing goes through the ambulance */
  get body() { const v = this.van; return v && v.m.visible && this.stage !== 'arrive' ? v : null; }
  boxes(x, z) { const v = this.van; return v?.box && v.m.visible && Math.abs(v.x - x) + Math.abs(v.z - z) < 20 ? [v.box] : []; }
  /* somewhere it can stand: not in another car and not in a wall, as near as there is on this street */
  room(v) { const w = this.w, P = w.police, all = P?.bodies(v) || [], ok = (x, z) => !all.some(o => touch({ x, z, yaw: v.yaw }, o, .25)) && !corners(x, z, v.yaw).some(c => w.bi.inside(c[0], c[1])), s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (let f = 0; f < 40; f += 2.5) for (const k of f ? [f, -f] : [0]) for (const r of [0, 1.2, -1.2, 2.4, -2.4]) { const x = v.x + s * k + c * r, z = v.z + c * k - s * r; if (ok(x, z)) { v.x = x; v.z = z; return true; } } return false; }
  /* can the bed and the two with it stand here? */
  fits(x, z) { const w = this.w; if (w.bi.resolve(x, z, .45, null).moved) return false; const y = w.groundAt(x, z); if (!this.near || Math.hypot(this.near.x - x, this.near.z - z) > 7) this.near = { x, z, l: w.life.boxes(x, z).filter(b => b !== this.van?.box), cars: w.police.bodies(this.van || { x, z, yaw: 0 }) }; return !this.near.l.some(b => boxPush(x, z, .45, b, y)) && !this.near.cars.some(o => touch({ x, z, yaw: 0, l: .4, w: .4 }, o, .05)) && !(this.van?.m.visible && touch({ x, z, yaw: 0, l: .35, w: .35 }, this.van, .05)); }
  path(a, b) { this.near = null; return detour(a, b, (x, z) => this.fits(x, z)); }
  flash(dt) { this.ft = (this.ft || 0) + dt; const on = Math.floor(this.ft * 6) % 2; this.van.lamps.forEach((l, i) => l.material.color.setHex(on === i ? 0xff3a2a : 0x551111)); this.put(this.van); for (const c of this.men) if (c.ac) { c.x = c.ac.pos.x + this.w.origin.x; c.z = c.ac.pos.z + this.w.origin.z; } }
  drive(dt) { const v = this.van, d = Math.hypot(v.x - this.kerb.x, v.z - this.kerb.z), late = this.t > LIMIT.drive, near = d < 7 || (v.jam > 2.5 || late) && d < 34 && Math.hypot(v.x - this.w.walker.x, v.z - this.w.walker.z) < 38;
    if (!late || near) this.w.police.go(v, dt, near ? 0 : d < 26 ? 8 : 17); if (late && !near) { this.dark(true); if (this.t < LIMIT.drive + .5) return; Object.assign(v, this.kerb, { v: 0 }); this.room(v); this.put(v); this.dark(false); } else if (!near || v.v > .8) return; v.v = 0; this.staff(this.rear()); this.route = this.path(this.rear(), { x: this.w.walker.x, z: this.w.walker.z }); this.next('crew'); }
  rear(k = 3.5) { const v = this.van; return { x: v.x - Math.sin(v.yaw) * k, z: v.z - Math.cos(v.yaw) * k }; }
  staff(at) { const w = this.w; for (let i = 0; i < 2; i++) { const x = at.x + (i ? .8 : -.8), z = at.z + (i ? .4 : -.4), ac = w.a.combat.add('civilian', x - w.origin.x, z - w.origin.z, 0, { palette: { ...WHITE, skin: i ? 0xd9a67e : 0x6a4129 } }); ac.brain = null; ac.civilian = ac.noRespawn = true; ac.name = 'Paramedic'; ac.lookTag = 'medic'; dress(ac, { tall: 1 + i * .03, hat: null, vest: 'medic', bag: null, hue: .3 }); ac.streetFloor = (a, b) => w.groundAt(a + w.origin.x, b + w.origin.z); ac.groundFn = () => ac.streetFloor; this.men.push({ ac, x, z }); } }
  /* walk one of them to a place; true when there */
  walk(c, x, z, run, face) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), I = c.ac.intent, there = d < .3; I.analog = true; I.run = run && d > 2.5; I.walk = !I.run; I.mx = there ? 0 : dx / d; I.mz = there ? 0 : dz / d; if (there && face !== undefined) c.ac.yaw += wrap(face - c.ac.yaw) * .2; return there; }
  /* the stretcher: a bed on wheels, and you on it */
  bed() { const g = new THREE.Group(), m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .6 }), box = (w, h, d, y, c, x = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); }; box(.6, .1, 1.95, .72, 0xf1f3f2); box(.64, .05, 2, .65, 0x7d868b); for (const x of [-.24, .24]) { box(.03, .03, 1.7, .3, 0x7d868b, x); for (const z of [-.75, .75]) { box(.03, .62, .03, .34, 0x9aa3a8, x, z); box(.05, .12, .12, .07, 0x22262a, x, z); } } for (const x of [-.31, .31]) box(.02, .1, 1, .84, 0xd8432e, x); box(.42, .08, .3, .8, 0xffffff, 0, -.78); this.g.add(g); return this.cot = g; }
  /* move the stretcher, you and the two at its ends to one place */
  roll(x, z, yaw, dt, run) {
    const w = this.w, me = w.walker, y = w.groundAt(x, z), s = Math.sin(yaw), c = Math.cos(yaw); this.cot.position.set(x - w.origin.x, y, z - w.origin.z); this.cot.rotation.y = yaw + Math.PI; Object.assign(me, { x, z, y: y + .77, yaw: yaw + Math.PI, vx: 0, vz: 0, vy: 0, speed: 0 }); this.men.forEach((m, i) => { const k = i ? -1.42 : 1.42; this.walk(m, x + s * k, z + c * k, run, yaw); if (Math.hypot(m.x - x - s * k, m.z - z - c * k) > 2.6) this.stand(m, x + s * k, z + c * k); }); void dt;
  }
  stand(m, x, z) { const w = this.w, ac = m.ac; m.x = x; m.z = z; ac.pos.set(x - w.origin.x, w.groundAt(x, z), z - w.origin.z); ac.prev.copy(ac.pos); ac.vel.set(0, 0, 0); w.a.phys.teleport?.(ac); }
  /* they run over with it and stop on either side of you */
  crew(dt) { const me = this.w.walker, a = Math.atan2(me.x - this.van.x, me.z - this.van.z); this.look(this.view(me, this.side(me, 1.35), .42, 5.2), .42, 5.2, dt); let near = 0; this.men.forEach((m, i) => { const s = i ? -1 : 1, W = this.route; m.leg ||= 1; if (W && m.leg < W.length - 1) { const q = W[m.leg]; if (Math.hypot(q.x - m.x, q.z - m.z) < .9) m.leg++; else { this.walk(m, q.x, q.z, true); return; } } if (this.walk(m, me.x + Math.cos(a) * s * .8, me.z - Math.sin(a) * s * .8, true, Math.atan2(me.x - m.x, me.z - m.z)) || Math.hypot(m.x - me.x, m.z - me.z) < 1.2) near++; }); if (near < 2 && this.t < LIMIT.crew) return; this.sum = (this.sum || 0) + 1; if (!this.lift) { this.lift = this.t; this.w.say('“Stay with us. You are going to be fine.”', 3600); } if (this.t < this.lift + 1.4 && this.t < LIMIT.crew + 1.4) return; this.lift = 0; this.dark(true); if (!this.dim) this.dim = this.t; if (this.t < this.dim + .5) return; this.dim = 0; this.free(); if (!this.cot) this.bed(); this.from = { x: me.x, z: me.z }; this.to = this.rear(2.9); this.route = this.path(this.from, this.to); if (!this.route) { this.route = [this.to, { ...this.to }]; this.from = { ...this.to }; }   /* no way round for a bed: they have you at the doors when the picture comes back */ this.dark(false); this.next('carry'); }
  /* where the picture is taken from: the first of these that has nothing between it and what happens. Looked for once in every step */
  view(p, yaw, pitch, dist) {
    const w = this.w; if (this.eyeOf === this.stage + '/' + Math.round(this.t * .4) && this.eyeAt !== undefined) return this.eyeAt; this.eyeOf = this.stage + '/' + Math.round(this.t * .4); const y = w.groundAt(p.x, p.z) + 1.1, clear = a => { const x = p.x + Math.sin(a) * dist * Math.cos(pitch), z = p.z + Math.cos(a) * dist * Math.cos(pitch), Y = y + dist * Math.sin(pitch), v = this.van; for (let i = 1; i <= 8; i++) { const X = p.x + (x - p.x) * i / 8, Z = p.z + (z - p.z) * i / 8; if (w.bi.inside(X, Z) || v?.m.visible && touch({ x: X, z: Z, yaw: 0, l: .2, w: .2 }, v, .1)) return false; } return !w.cover?.between({ x: p.x, y, z: p.z }, { x, y: Y, z }); };
    const from = this.eyeAt !== undefined && clear(this.eyeAt) ? this.eyeAt : null; if (from !== null) return from; for (const o of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7]) if (clear(yaw + o)) return this.eyeAt = yaw + o; return this.eyeAt = yaw;
  }
  /* a view from the pavement, so that the van is never between you and the picture */
  side(p, turn) { const v = this.van, s = Math.sign(wrap(Math.atan2(p.x - v.x, p.z - v.z) - v.yaw)) || 1; return v.yaw + s * turn; }
  /* along the way that was found, bed and all. Gives how far along it is. */
  slide(T, dt) { const u = Math.min(1, this.t / T), e = u * u * (3 - 2 * u), W = this.route || [this.from, this.to], q = along(W, long(W) * e); this.turn = this.t <= dt || this.turn === undefined ? q.yaw : this.turn + wrap(q.yaw - this.turn) * Math.min(1, dt * 5); this.roll(q.x, q.z, this.turn, dt, false); return u; }
  carry(dt) { const L = long(this.route), u = this.slide(Math.min(LIMIT.carry, Math.max(2.2, L / 1.9)), dt); this.look(this.view(this.w.walker, this.side(this.from, 2.2), .4, 6.2), .4, 6.2, dt); if (u < 1) return; this.cot.visible = false; this.hide(true); for (const m of this.men) this.w.a.combat.remove(m.ac); this.men = []; const v = this.van, G = this.w.graph, a = G?.nearest(v.x + Math.sin(v.yaw) * 130, v.z + Math.cos(v.yaw) * 130, 90, true), r = a && G.route({ x: v.x, z: v.z }, { x: a.x, z: a.z }, { maxNodes: 1500 }); v.v = 0; v.path = r?.length > 1 ? ahead(v, r.map(p => ({ x: p.x, z: p.z }))) : []; v.from = null; v.jam = v.back = v.turnT = 0; this.next('away'); }
  /* the doors close and it drives off with you in the back */
  away(dt) { const v = this.van, w = this.w; if (this.t > .7 && v.path.length) w.police.go(v, dt, 12); this.look(v.yaw + Math.PI, .2, 6.4, dt); if (this.t > LIMIT.away - .8) this.dark(true); if (this.t > LIMIT.away) this.land(); }
  /* the nearest hospital on the map. None in reach: they patch you up in the back, and let you out where it happened. */
  hospital() { const w = this.w, me = this.home || w.walker; const b = best(w.land?.pois?.(me.x, me.z, NEAR, q => /^amenity:(hospital|clinic)$/.test(q.k)) || [], me.x, me.z, NEAR * 4, this.no); return b && { x: b.x, z: b.z, k: b.k, name: b.n || 'The clinic' }; }
  land() { const w = this.w; this.home ||= { x: w.walker.x, z: w.walker.z };   /* where it happened: set once, and the place to go back to if the hospital never loads */
    this.place = this.hospital(); if (!this.place) return this.leave(); this.stats.hospital++; this.arrived = false; Object.assign(w.walker, { x: this.place.x, z: this.place.z, vx: 0, vz: 0, vy: 0, speed: 0 }); this.van.m.visible = false; this.next('arrive'); }
  /* its front: where the ambulance stops, and the wall you go in at */
  ground() { const H = this.w.hospitals?.at(this.place); if (H) { const u = Math.sin(H.yaw), v = Math.cos(H.yaw), k = Math.max(DEEP + 1.4, H.deep - .4); this.front = H; this.w.indoors.wards.load().catch(() => {}); return { x: H.door.x + u * k, z: H.door.z + v * k, yaw: H.yaw, door: { x: H.door.x + u * .95, z: H.door.z + v * .95 } }; } const w = this.w, s = this.place, n = w.graph?.nearest(s.x, s.z, 220, true), e = n && entrance(s, n, (x, z) => !!w.bi.inside(x, z)); if (e) return e; const f = w.life.daily.law.front(s); if (f.yaw === undefined) return null; const dx = -Math.sin(f.yaw), dz = -Math.cos(f.yaw); let k = 1; while (k < 16 && !w.bi.inside(f.x + dx * (k + .7), f.z + dz * (k + .7))) k += .4; return { x: f.x, z: f.z, yaw: f.yaw, door: { x: f.x + dx * k, z: f.z + dz * k } }; }
  arrive(dt) {
    const w = this.w, me = w.walker; if (!this.arrived) { const f = !w.tilePending(this.place.x, this.place.z) && this.t > .4 && this.ground(); if (!f) { if (this.t > WAIT) { this.place = this.front = null; this.leave(); } return; } if (!this.front && this.no.size < 3) { this.no.add(Math.round(this.place.x) + ',' + Math.round(this.place.z)); const next = this.hospital(); if (next) { this.place = next; Object.assign(w.walker, { x: next.x, z: next.z }); this.t = 0; return; } }   /* no front door on a street: the next one */ this.arrived = true; this.t = 0; this.spot = f; const v = this.van; Object.assign(v, { x: f.x + Math.sin(f.yaw) * 3.4, z: f.z + Math.cos(f.yaw) * 3.4, yaw: f.yaw + Math.PI / 2, v: 0, y: undefined }); v.m.visible = true; this.room(v); this.put(v); const a = { x: f.x + Math.sin(f.yaw) * 1.4, z: f.z + Math.cos(f.yaw) * 1.4 }; this.from = a; this.to = f.door; this.route = null; this.cot.visible = true; this.hide(false); this.staff(a); Object.assign(me, a); w.a.cam.yaw = f.yaw + .7; w.a.cam.pitch = .26; this.dark(false); w.say(this.place.name, 3600); return; }
    if (this.front) this.front.held = 2; const u = this.slide(LIMIT.arrive - .9, dt); this.look(this.spot.yaw + .7, .26, 7, dt); if (u > .82) this.dark(true); if (this.t > LIMIT.arrive) this.leave();
  }
  /* hours later, on your own feet */
  leave() {
    const w = this.w, me = w.walker, f = this.spot; for (const m of this.men) w.a.combat.remove(m.ac); this.men = []; if (this.cot) this.cot.visible = false; if (this.van) this.van.m.visible = false; this.hide(false); this.flat = false; if (w.a.character?.poser === this.pose) w.a.character.poser = null; this.free2(); w.a.env.set({ time: (w.a.env.p.time + HOURS) % 24 }); w.nightfall?.();
    const at = f ? f.door : this.home || me, to = f || at; Object.assign(me, { x: at.x, z: at.z, y: w.groundAt(at.x, at.z), vx: 0, vz: 0, vy: 0, speed: 0, yaw: to.yaw ?? me.yaw }); this.from = { ...at }; this.to = { x: to.x, z: to.z }; const due = this.purse.bill(this.cash); if (due) w.life.pay(-due); if (this.front && w.indoors.wards.wake(this.front)) { const name = this.place?.name || 'The clinic'; this.end(); setTimeout(() => w.shell.card('On your feet', name + (due ? ' · R ' + due : '') + ' · the way out is past the desk', true), 900); w.life.save(); w.save(); return; } w.a.cam.yaw = (to.yaw ?? me.yaw) - .35; w.a.cam.pitch = .16; this.dark(false); w.shell.card(this.place ? 'Discharged' : 'Patched up', (this.place?.name || 'At the side of the road') + (due ? ' · R ' + due : ''), true); this.next('out');
  }
  free2() { const w = this.w, P = w.a.player, me = w.walker; if (!P.alive || P.fall || P.state !== 'free') P.respawn(me.x - w.origin.x, me.z - w.origin.z, me.yaw, me.y); P.hp = Math.round((P.maxHp || 120) * .8); P.inv = 3; }
  out(dt = 0) { if (this.front) this.front.held = 2; const w = this.w, me = w.walker, L = Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z), T = Math.min(LIMIT.out, L / 1.5), u = T > .1 ? Math.min(1, this.t / T) : 1; if (u < 1) { const yaw = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z), v = L / T; Object.assign(me, { x: this.from.x + (this.to.x - this.from.x) * u, z: this.from.z + (this.to.z - this.from.z) * u, yaw, speed: v, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v }); me.y = w.groundAt(me.x, me.z); if (u > .3) this.look(yaw + Math.PI - .2, .16, 4.6, dt * 1.5); return; } this.end(); w.life.save(); w.save(); }
  /* ---- shared ---- */
  look(yaw, pitch, dist, dt) { const c = this.w.a.cam, k = 1 - Math.exp(-2.6 * dt); c.yaw += wrap(yaw - c.yaw) * k; c.pitch += (pitch - c.pitch) * k; c.dist += (dist - c.dist) * k; }
  dark(on) { this.w.shell?.$?.fade?.classList.toggle('on', on); }
  hide(on) { this.hidden = on; }
  /* straight to the end of it */
  skip() { if (!this.stage || this.stage === 'out' || this.skipping) return false; this.skipping = true; this.dark(true); const id = this.id; setTimeout(() => { if (id !== this.id) return; this.skipping = false; if (!this.on || !this.stage || this.stage === 'out') return; if (this.law) { this.law.t = 1e3; this.law.skip = true; this.frisk(0); } this.outside(); if (!this.spot && this.stage === 'arrive') { this.t = Math.max(this.t, WAIT - 3); return; }   /* on the way already: a little longer, then back to where it happened */ if (!this.spot) { this.home ||= { x: this.w.walker.x, z: this.w.walker.z }; this.place = this.hospital(); if (!this.cot) this.bed(); if (!this.van) this.call(); if (this.place) return this.land(); } this.leave(); }, 700); return true; }
  end() { const w = this.w; if (this.law) { this.law.t = 1e3; this.law.skip = true; this.frisk(0); } for (const m of this.men) w.a.combat.remove(m.ac); this.men = []; if (this.pose && w.a.character?.poser === this.pose) w.a.character.poser = null; this.flat = false; this.hide(false); this.dark(false); for (const o of [this.van?.m, this.cot]) if (o) { o.removeFromParent(); o.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.map?.dispose?.(); q.material.dispose(); } }); } this.van = this.cot = this.spot = this.place = this.front = null; this.stage = null; this.on = false; this.g.removeFromParent(); if (w.ko.down) w.ko.finish(); }
}
const still = function () {};
