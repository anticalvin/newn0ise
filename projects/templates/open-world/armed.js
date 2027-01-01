// People who shoot back, and the gun in anybody's hand. The models are Core's own (src/core/gunmodels.js); until one has loaded the simple stand-in is shown.
import * as THREE from 'three';
import { loadGun, makeGun } from '../../../src/core/gunmodels.js';
import { carried, shape } from './variants.js';
import { firstBox, madeOf } from './cover.js';
import { AIM, Tempo, flees, holdsFire } from './tempo.js';
import { placeOf } from './crowd.js';
import { behind, flankAt, hideOut, near, part, postAt } from './chase.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* put a real gun in a character's hand; dress(rig) may repaint it or add parts */
export function hold(ch, kind, dress) {
  if (!ch) return; ch.setGun(kind || null); if (!kind) return; const at = ch.gun;
  loadGun(kind).then(() => { if (ch.gun !== at || ch.gunKind !== kind) return; const rig = makeGun(kind); if (rig) { dress?.(rig); ch.setGunRig(rig); ch.keepGunHandVisible(); } });
}
/* a loose copy for the ground or a shop: barrel along +z */
export function loose(kind, dress) { const g = new THREE.Group(); loadGun(kind).then(() => { const rig = makeGun(kind); if (!rig || g.userData.gone) return; dress?.(rig); rig.group.rotation.y = Math.PI; rig.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(rig.group); }); return g; }

/* how many rounds before they have to load again, and how long that takes */
export const MAG = { pistol: [9, 1.9], rifle: [18, 2.4], shotgun: [5, 2.8] }, magOf = kind => MAG[kind] || MAG.pistol;
let shouted = -99, called = -99;   // the last time somebody shouted that they are out
/* your rounds went past them: whoever they passed close to gets down for a moment */
export function pressed(w, ax, az, dx, dz, far) { let n = 0; for (const e of w.a.combat.actors) { const S = e.shooter; if (!S || e.hp <= 0 || !near(ax, az, dx, dz, far, e.pos.x + w.origin.x, e.pos.z + w.origin.z)) continue; S.pressT = w.sim.time + .7 + Math.random() * .9; if (!S.post) S.postT = 0; n++; } return n; }

/* how likely one shot is to land: nearer is worse for you, moving across the line of fire is better, a roll is best. Pure, so it can be tested. */
export function hitChance(d, across, rolling, skill = .5) { if (rolling || d > 40) return 0; return clamp((.62 + skill * .3) * (1 - d / 46) * (1 - clamp(across / 7, 0, .72)), .04, .85); }

/* a round that finds the car goes into the car first: a little of it reaches you, and a car that has taken enough starts to smoke */
export function struck(w, dmg) { const P = w.a.player; if (w.driving) { const D = w.car.harm ||= { hp: 100, toe: 0 }; D.hp = Math.max(0, D.hp - dmg * .7); P.hp = Math.max(1, P.hp - dmg * .3); } else P.receiveHit?.(null, { dmg, kb: .6, stun: .1, hs: .02, trauma: .1, zone: 'chest' }, { x: 0, z: 1 }, { kind: 'bullet', unblockable: true, impulse: 30, zone: 'chest' }); w.a.camera.userData.shake = Math.min(1.2, (w.a.camera.userData.shake || 0) + .25); }

/* The brain of somebody with a pistol: keep a distance, bring it up where you can see it, then shoot in short strings. Close in they fight with their hands. */
const WAY = { lo: 7, hi: 17, more: 0, slow: 1, dig: 1 };   // how somebody goes about it unless their squad says otherwise (squad.js)
const solid = w => w.solidAt ? (x, z) => w.solidAt(x, z) : (x, z) => w.bi.inside(x, z);
export class Shooter {
  constructor(world, ac, kind = 'pistol', law = false) { Object.assign(this, { w: world, ac, kind, law, at: { pos: new THREE.Vector3() }, t: 1.1 + Math.random() * .6, left: 0, side: Math.random() < .5 ? 1 : -1, sideT: 2, kick: 0, dir: new THREE.Vector3(), mag: magOf(kind)[0], postT: .8 + Math.random() * 2 }); ac.shooter = this; this.model = law ? 'std' : carried(kind, Math.random()); this.dress = r => shape(r, kind, this.model); hold(ac.character, kind, this.dress); ac.sentry = (dt, P) => this.think(dt, P); }
  rearm() { hold(this.ac.character, this.kind, this.dress); this.t = .9; this.lost = null; }
  /* the gun was shot out of their hand. Most carry a second one and go for it; the others come at you with their hands. Nobody stands there with nothing to do */
  disarm() { const T = this.w.sim.time; this.lost = { t: T, spare: this.law || Math.random() < .6 ? T + 1.5 + Math.random() * 1.3 : Infinity }; this.left = this.tell = this.sprayN = 0; this.post = this.hide = this.goal = this.spot = null; this.w.tempo?.done(this, T); }
  bare(dt, P) {
    const e = this.ac, w = this.w, T = w.sim.time, L = this.lost, it = e.intent, B = e.brain; e.weaponPose = null; it.crouch = false; if (!L) { it.mx = it.mz = 0; e.faceTarget = false; return; } if (!e.alive || e.fall || e.state !== 'free' && e.state !== 'attack') { if (L.spare < Infinity) L.spare = Math.max(L.spare, T + .9); return; }
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; if (T > L.spare && e.state === 'free' && d > 2.4) { this.kind = 'pistol'; this.model = this.law ? 'std' : carried('pistol', Math.random()); this.mag = Math.min(7, magOf('pistol')[0]); this.loadT = 0; this.shaky = true; this.rearm(); return; }
    if (!P.alive) { it.mx = it.mz = 0; return; } B.aggro = true; if (d < 3.2 || L.spare === Infinity && T > L.t + .6) { if (d > 34) this.dash(P.pos.x + w.origin.x, P.pos.z + w.origin.z); else B.update(dt, P); return; }
    e.faceTarget = true; e.target = P; it.run = false; it.walk = true; it.analog = true; const k = d < 12 ? -.8 : 0; it.mx = dx / d * k - dz / d * this.side * .5; it.mz = dz / d * k + dx / d * this.side * .5;   /* backing off while they reach for it */
  }
  /* rounds that go past you, to keep you where you are: while somebody else has the turn to aim, and on the run. They never hit */
  spray(dt, P, d, nx, nz, see) {
    const w = this.w, T = w.sim.time, e = this.ac; if (this.loadT || this.mag <= 0 || d < 5 || d > 46 || (this.hotT || 0) < .9 || T < (this.pressT || 0) || !see && !(this.unseen < 6)) { if (this.sprayN > 0) { this.sprayN = 0; w.tempo?.spent(this); } return false; } const Q = w.tempo ||= new Tempo(); this.sprayT = (this.sprayT ?? .5 + Math.random()) - dt;
    if (!(this.sprayN > 0)) { if (this.sprayT > 0) return false; if (this.obstructed(nx, nz, d, P) || !see && !this.clearTo(e.pos.x + w.origin.x, e.pos.z + w.origin.z, P) || !Q.loose(this, T)) { this.sprayT = .15 + Math.random() * .2; return false; }   /* behind a car or a low wall they fire at what you are behind, never through a house */ this.sprayN = 2 + Math.floor(Math.random() * 3); this.sprayT = .22; }
    e.faceTarget = true; e.target = P; e.yaw += wrap(Math.atan2(nx, nz) - e.yaw) * Math.min(1, dt * 9); this.dir.set(P.pos.x - e.pos.x, P.pos.y - .2 - e.pos.y, P.pos.z - e.pos.z).normalize(); e.weaponPose = { mode: this.kick > .2 ? 'fire' : 'aim', direction: this.dir, recoil: this.kick, reload: 0 }; if (this.sprayT > 0) return true;
    if (this.obstructed(nx, nz, d, P)) { this.sprayN = 0; this.sprayT = .4; Q.spent(this); return false; } this.shoot(P, d, nx, nz, true); if (--this.sprayN > 0) this.sprayT = this.kind === 'rifle' ? .16 : this.kind === 'shotgun' ? .8 : .3 + Math.random() * .12; else { this.sprayT = (1.2 + Math.random() * 1.6) * (this.way0 || WAY).slow; Q.spent(this); } return true;
  }
  /* nothing solid between two people */
  sees(a, b) { const w = this.w, at = solid(w); if (this.hidden(a, b)) return false; if (w.home?.visit && w.indoors.H) return !w.indoors.wall(a.x + w.origin.x, a.z + w.origin.z, b.x + w.origin.x, b.z + w.origin.z); const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.ceil(d / .8); for (let i = 1; i < n; i++) if (at(a.x + w.origin.x + dx * i / n, a.z + w.origin.z + dz * i / n)) return false; return !this.walled(a, b); }
  /* a wall, a container or a parked car in the way, higher than the part of you that shows. Looked at a few times a second */
  walled(a, b) { const w = this.w, c = w.cover, T = w.sim.time; if (!c) return false; if (T < (this.lookT || 0) && this.lookB === b) return this.lookR; this.lookT = T + .16; this.lookB = b; const y = b === w.a.player.pos && w.walker.duck ? .72 : 1.3, ox = w.origin.x, oz = w.origin.z; return this.lookR = !!c.between({ x: a.x + ox, y: a.y + 1.45, z: a.z + oz }, { x: b.x + ox, y: b.y + y, z: b.z + oz }); }
  /* you are down behind a car: it stands between you and them */
  hidden(a, b) {
    const w = this.w; if (!w.walker.duck || w.driving || w.home || b !== w.a.player.pos) return false; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, ox = w.origin.x, oz = w.origin.z; if (d < 4) return false;
    const over = (x, z) => { const X = b.x + ox - x, Z = b.z + oz - z, f = X * ux + Z * uz; return f > .4 && f < 4.2 && Math.abs(X * uz - Z * ux) < 1.5; }; if (w.car?.root.visible && over(w.car.x, w.car.z)) return true; for (const c of w.sim.actors.values()) if (c.kind === 'car' && c.tier === 'near' && !c.gone && over(c.x, c.z)) return true; return false;
  }
  /* a clear way on foot between two places in region metres, a step at a time */
  open(ax, az, bx, bz) { const w = this.w, at = solid(w), d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) if (at(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; const y = w.groundAt(ax, az) + .7; return !w.cover?.between({ x: ax, y, z: az }, { x: bx, y: w.groundAt(bx, bz) + .7, z: bz }); }
  /* run at a place (region metres), gun down */
  dash(x, z, run = true) { const e = this.ac, w = this.w, dx = x - w.origin.x - e.pos.x, dz = z - w.origin.z - e.pos.z, d = Math.hypot(dx, dz) || 1, it = e.intent; it.mx = dx / d; it.mz = dz / d; it.run = run && d > 1.2; it.walk = !it.run; e.faceTarget = false; e.yaw += wrap(Math.atan2(dx, dz) - e.yaw) * .2; e.weaponPose = { mode: it.run ? 'run' : 'ready' }; return d; }
  /* is something in the way of a line from you to there, h metres up? Furniture of the street, walls, and cars that stand still */
  screened(X, Z, P, h, y) { const w = this.w, px = P.pos.x + w.origin.x, pz = P.pos.z + w.origin.z; if (w.cover?.between({ x: X, y: y + h, z: Z }, { x: px, y: P.pos.y + 1.3, z: pz })) return true; if (h > 1.2) return false; for (const u of w.police?.units || []) if (Math.abs(u.speed || u.v || 0) < .6 && behind(u, X, Z, px, pz)) return true; for (const c of w.sim.actors.values()) if (c.kind === 'car' && c.tier === 'near' && !c.gone && Math.abs(c.speed || 0) < .4 && Math.abs(c.x - X) + Math.abs(c.z - Z) < 6 && behind(c, X, Z, px, pz)) return true; return false; }
  clearTo(X, Z, P) { const w = this.w, px = P.pos.x + w.origin.x, pz = P.pos.z + w.origin.z, at = solid(w), d = Math.hypot(px - X, pz - Z), n = Math.ceil(d / .8); for (let i = 1; i < n; i++) if (at(X + (px - X) * i / n, Z + (pz - Z) * i / n)) return false; return true; }
  /* a post: down behind a car, a wall or a corner between strings, a step out to shoot, and back. After a while they give it up and come closer. 1: running to it, 2: at it */
  dig(T, P, d, x, z) {
    const w = this.w, y = this.ac.pos.y; if (d < 6 || d > 30 || w.driving) { this.post = null; return 0; }
    if (this.post && (T > this.postEnd || T > (this.postLook || 0) && (this.postLook = T + .8, !this.screened(this.post.x, this.post.z, P, .75, y)
      || this.screened(this.post.px, this.post.pz, P, 1.45, y)
      || !this.open(this.post.x, this.post.z, this.post.px, this.post.pz)))) { this.post = null; this.postT = T + 1.5 + Math.random() * 2.5; }
    if (!this.post) { if (T < this.postT || (this.way0 || WAY).dig < .3) return 0; this.postT = T + 1.8 / (this.way0 || WAY).dig + Math.random(); const taken = []; for (const o of w.a.combat.actors) if (o !== this.ac && o.shooter?.post && o.hp > 0) taken.push(o.shooter.post); this.post = postAt(x, z, P.pos.x + w.origin.x, P.pos.z + w.origin.z, (X, Z) => this.screened(X, Z, P, .75, y), (X, Z) => !this.screened(X, Z, P, 1.45, y) && this.clearTo(X, Z, P), (X, Z) => !w.bi.inside(X, Z) && this.open(x, z, X, Z), taken, (a, b, c, d) => this.open(a, b, c, d)); if (!this.post) return 0; this.postEnd = T + 9 + Math.random() * 6; this.postBy = T + 4; this.postLook = T + .8; }
    const out = (this.left > 0 || this.t < .75) && !this.loadT && T > (this.pressT || 0), Q = this.post; if (Math.hypot(Q.x - x, Q.z - z) < .6) this.there = Q; if (this.there === Q) { const a = out ? Q.px : Q.x, b = out ? Q.pz : Q.z, ex = a - x, ez = b - z, m = Math.hypot(ex, ez); this.stepX = m > .28 ? ex / m : 0; this.stepZ = m > .28 ? ez / m : 0; this.out = out && m < .5; return 2; } if (T > this.postBy) { this.post = null; this.postT = T + 3; return 0; } return 1;
  }
  /* you run and do not shoot: nobody in uniform puts a round in your back below four stars. They come after you, and they say so */
  chase(P, d, nx, nz, see) {
    const w = this.w, m = w.walker, T = w.sim.time; if (!this.law || !see || w.home || w.driving || !holdsFire(w.police?.stars || 0, flees(m.vx || 0, m.vz || 0, nx, nz, T - (w.brawl.shotT ?? -99)))) return false;
    this.tell = this.left = 0; w.tempo?.done(this, T); this.post = this.hide = null; this.t = Math.max(this.t, .8); { const q = d > 5 ? placeOf(w, this.ac, P, Math.min(3.4, d * .3)) : { x: P.pos.x + w.origin.x, z: P.pos.z + w.origin.z }; this.dash(q.x, q.z); } if (T - shouted > 9 && d < 28) { shouted = T; w.say(['“Stop! Police!”', '“Stand still!”', '“There! After them!”'][Math.floor(T) % 3], 1800); } return true;
  }
  /* what they do when they are not simply standing and shooting: out of sight they follow, hit they get behind something, and in a group they take turns to go round you. True while they are on the move. */
  manoeuvre(dt, P, d, nx, nz, see) {
    const e = this.ac, w = this.w, T = w.sim.time, x = e.pos.x + w.origin.x, z = e.pos.z + w.origin.z, px = P.pos.x + w.origin.x, pz = P.pos.z + w.origin.z; if (w.home) return false;
    if (e.hp < (this.hp0 ?? e.hp) && !(T < (this.duckT || 0)) && d > 5 && !this.post) { this.duckT = T + 5; const y = e.pos.y; this.hide = hideOut(x, z, px, pz, (X, Z) => !!w.cover?.between({ x: px, y: P.pos.y + 1.3, z: pz }, { x: X, y: y + .9, z: Z }), (X, Z) => !w.bi.inside(X, Z) && this.open(x, z, X, Z)); this.hideT = T + (e.hp < (e.maxHp || 100) * .35 ? 6 : 3.2); } this.hp0 = e.hp;
    if (this.hide && T < this.hideT) { if (Math.hypot(this.hide.x - x, this.hide.z - z) > .5) { this.dash(this.hide.x, this.hide.z); return true; } if (T < this.hideT - 1.2) { e.intent.mx = e.intent.mz = 0; e.weaponPose = { mode: 'ready' }; return true; } this.hide = null; }
    if (T >= this.hideT) this.hide = null;
    this.dug = 0; if (this.post && !this.hide) { this.dug = this.dig(T, P, d, x, z); if (this.dug === 1) { this.dash(this.post.x, this.post.z); this.t = Math.max(this.t, .5); this.spray(dt, P, d, nx, nz, see); return true; } if (this.dug) return false; }
    this.unseen = see ? 0 : (this.unseen || 0) + dt; if (!see) { const L = w.police?.trail; if (!L || !this.law && this.unseen > 16) return false;   /* a crew looks for you for a while, the police for as long as they are after you */ if (T > (this.wayT || 0)) { this.wayT = T + .35; this.way = L.next(x, z, (X, Z) => this.open(x, z, X, Z)); } if (!this.way || Math.hypot(this.way.x - x, this.way.z - z) < .45) return false; this.dash(this.way.x, this.way.z); this.t = Math.max(this.t, .55); return true; }
    if (d > ((this.way0 || WAY).hi > 20 ? 30 : 25)) { const q = placeOf(w, e, P, 10); this.dash(q.x, q.z); this.t = Math.max(this.t, .3); this.spray(dt, P, d, nx, nz, see); return true; }   /* each to a place of their own, firing as they come */
    const J = part(this.slot || 0); if (!this.post && !(J.role === 'flank' && this.going && this.goal) && this.dig(T, P, d, x, z)) return true;
    if (J.role === 'flank' && d > 6) { if (T > (this.legT || 0)) { this.legT = T + (this.going ? 2.2 + Math.random() : 1.7); this.going = !this.going; if (this.going) { const q = flankAt(px, pz, nx, nz, J.side, Math.min(11, Math.max(7, d * .75))); this.goal = !w.bi.inside(q.x, q.z) && this.open(x, z, q.x, q.z) ? q : null; } } if (this.going && this.goal && this.dash(this.goal.x, this.goal.z) > .8) { this.t = Math.max(this.t, .3); this.spray(dt, P, d, nx, nz, see); return true; } }
    return false;
  }
  /* nobody stands in a knot, or in the line of somebody else's fire: step away from whoever is close, sideways to you */
  room(it, nx, nz) {
    const e = this.ac; let push = 0; for (const o of this.w.a.combat.actors) { if (o === e || o.isPlayer || o.hp <= 0 || !o.sentry) continue; const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z, d = Math.hypot(dx, dz); if (d > 3.4) continue; const side = -dx * nz + dz * nx; push += (Math.abs(side) < .05 ? this.side : -Math.sign(side)) * (1 - d / 3.4); }
    if (Math.abs(push) < .12) return; const k = Math.max(-1, Math.min(1, push * 1.8)); it.mx = it.mx * .5 - nz * k; it.mz = it.mz * .5 + nx * k; const m = Math.hypot(it.mx, it.mz); if (m > 1) { it.mx /= m; it.mz /= m; }
  }
  // An interrupted burst must yield its turn and show a new aim cue.
  think(dt, P) {
    if (this.law && this.w.life?.daily?.law?.struggle) {
      this.ac.intent.mx = this.ac.intent.mz = 0;
      this.ac.weaponPose = { mode: 'ready' };
      this.tell = this.left = 0;
      this.w.tempo?.done(this, this.w.sim.time);
      this.t = Math.max(this.t, .9);
      return;
    }
    this.engaged = false;
    this.decide(dt, P);
    if (!this.engaged && (this.left || this.tell)) {
      this.left = this.tell = 0;
      this.w.tempo?.done(this, this.w.sim.time);
      this.t = Math.max(this.t, .35);
    }
  }
  /* no shot from here for a moment, whatever is in the way: go where there is one, rather than wait behind a thing you cannot fire over. True while on the way */
  angle(dt, P, d, nx, nz, see, T) {
    const e = this.ac, w = this.w, x = e.pos.x + w.origin.x, z = e.pos.z + w.origin.z;
    if (this.spot) { if (T > this.spotT || see && !this.obstructed(nx, nz, d, P) && Math.hypot(this.spot.x - x, this.spot.z - z) < 1.2) this.spot = null; else { this.dash(this.spot.x, this.spot.z); this.t = Math.max(this.t, .3); this.spray(dt, P, d, nx, nz, see); return true; } }
    const stuck = !this.loadT && T > (this.pressT || 0) && (!see || this.obstructed(nx, nz, d, P)); this.blind = stuck ? (this.blind || 0) + dt : Math.max(0, (this.blind || 0) - dt * 2); if (this.blind < 1.6 || T < (this.angleT || 0)) return false;
    this.blind = 0; this.angleT = T + 2.5; const y = e.pos.y, a0 = Math.atan2(nx, nz); let best = null, bc = 1e9;
    for (const r of [2.5, 5, 8]) for (let k = 0; k < 10; k++) { const a = a0 + k * Math.PI / 5, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, D = Math.hypot(P.pos.x + w.origin.x - X, P.pos.z + w.origin.z - Z); if (D < 5 || D > 28 || w.bi.inside(X, Z)) continue; let c = r + Math.abs(D - 13) * .25; for (const o of w.a.combat.actors) if (o !== e && o.shooter && o.hp > 0 && Math.hypot(o.pos.x + w.origin.x - X, o.pos.z + w.origin.z - Z) < 1.6) c += 8; if (c >= bc || !this.clearTo(X, Z, P) || this.screened(X, Z, P, 1.45, y) || !this.open(x, z, X, Z)) continue; bc = c; best = { x: X, z: Z }; }
    if (!best) return false; w.tempo?.done(this, T); this.left = this.tell = 0; this.post = this.hide = this.goal = null; this.postT = T + 5 + Math.random() * 3; this.spot = best; this.spotT = T + 3.5; return true;
  }
  obstructed(nx, nz, distance, target) {
    const a = this.ac.pos;
    for (const other of this.w.a.combat.actors) {
      if (other === this.ac || other === target || other.isPlayer || other.hp <= 0 || other.fall) continue;
      const x = other.pos.x - a.x, z = other.pos.z - a.z, along = x * nx + z * nz;
      if (along > .2 && along < distance - .3 && Math.abs(x * nz - z * nx) < .48 &&
          Math.abs(other.pos.y - a.y - (target.pos.y - a.y) * along / distance) < 1.25) return true;
    }
    return false;
  }
  decide(dt, P) {
    const e = this.ac, w = this.w, B = e.brain, it = e.intent; if (e.hp <= 0) { it.mx = it.mz = 0; e.weaponPose = null; e.faceTarget = false; return; } if (!e.character.gun) return this.bare(dt, P);
    this.kick = Math.max(0, this.kick - dt * 6); e.weaponPose = null; it.crouch = false; const T0 = w.sim.time, [full, slow] = magOf(this.kind); if (this.mag <= 0 && !this.loadT) { this.loadT = T0 + slow; if (this.law && T0 - called > 18 && !w.home && Math.hypot(P.pos.x - e.pos.x, P.pos.z - e.pos.z) < 24) { called = T0; w.say('“Loading! Cover me!”', 1800); } } if (this.loadT && T0 >= this.loadT) { this.loadT = 0; this.mag = full; } if (!e.alive || e.fall || e.state !== 'free') { this.t = Math.max(this.t, .7); if (e.alive && !e.fall && e.state === 'attack') B.update(dt, P); return; }
    const inCar = w.driving && (this.law || B.aggro); if (inCar) { P = this.at; P.alive = w.a.player.alive; P.pos.set(w.car.x - w.origin.x, (w.car.y || 0) - .1, w.car.z - w.origin.z); } if (this.law && B) B.aggro = true;
    const dx = P.pos.x - e.pos.x, dz = P.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; const far = this.kind === 'rifle' ? 62 : 44; if (B.aggro && P.alive && !inCar && !w.home && d > far && d < (this.law ? 150 : 95)) { const L = this.law || d < 95 ? placeOf(w, e, P, 12) : null, W = (this.unseen = this.sees(e.pos, P.pos) ? 0 : (this.unseen || 0) + dt) && w.police?.trail; let to = L; if (W) { if (T0 > (this.wayT || 0)) { this.wayT = T0 + .5; const x = e.pos.x + w.origin.x, z = e.pos.z + w.origin.z; this.way = W.next(x, z, (X, Z) => this.open(x, z, X, Z)); } to = this.way || L; } if (this.law || (this.unseen || 0) < 16) { this.dash(to.x, to.z); return; } }   /* out of range: they come, they do not stand and wait for you to walk back in */
    if (!B.aggro || d > far || w.driving && !inCar || !P.alive) { it.mx = it.mz = 0; e.weaponPose = { mode: 'ready' }; e.faceTarget = false; if (!B.aggro && d < 11) B.aggro = true; return; }
    if (!inCar && (d < 2.6 || B.combo.length)) { B.update(dt, P); this.t = Math.max(this.t, .8); return; }   // too close for a gun
    e.target = P; e.faceTarget = true; e.combatT = 2; e.wantBlock = false; it.run = false; it.analog = true; it.walk = true; e.yaw += wrap(Math.atan2(nx, nz) - e.yaw) * Math.min(1, dt * 8);
    // Do not use a stale sight sample on a firing frame.
    if (this.t <= dt && (this.left || this.tell)) this.lookT = 0;
    this.hotT = (this.hotT || 0) + dt; const see = this.sees(e.pos, P.pos); (w.tempo ||= new Tempo()).here(this, T0); const clear = see && !this.loadT && this.mag > 0 && T0 >= (this.pressT || 0) && !this.obstructed(nx, nz, d, P), brave = clear && !(this.law && holdsFire(w.police?.stars || 0, flees(w.walker.vx || 0, w.walker.vz || 0, nx, nz, T0 - (w.brawl.shotT ?? -99)))) && w.tempo.hush(this, T0); if (brave) { this.dug = 0; this.t = Math.min(this.t, this.tell ? AIM : .05); }
    if (!brave) { if (!inCar && this.chase(P, d, nx, nz, see)) return; if (!inCar && this.angle(dt, P, d, nx, nz, see, T0)) return; if (!inCar && this.manoeuvre(dt, P, d, nx, nz, see)) return; } if ((this.sideT -= dt) < 0) { this.side = -this.side; this.sideT = 1.4 + Math.random() * 2; } const Y = this.way0 || WAY, near = d < Y.lo ? -.7 : d > Y.hi || !see ? .9 : 0, across = this.left > 0 ? 0 : .5; it.mx = nx * near - nz * this.side * across; it.mz = nz * near + nx * this.side * across;
    const held = this.dug === 2 && !inCar, down = T0 < (this.pressT || 0); if (held) { it.mx = this.stepX; it.mz = this.stepZ; } else this.room(it, nx, nz); it.crouch = !inCar && (down || !!this.loadT || held && !this.out && !this.stepX && !this.stepZ);
    if (this.loadT) { const k = clamp(1 - (this.loadT - T0) / slow, 0, 1); if (!held) { it.mx = -nx * .6 - nz * this.side * .4; it.mz = -nz * .6 + nx * this.side * .4; } this.dir.set(nx, -.1, nz).normalize(); e.weaponPose = { mode: 'reload', direction: this.dir, recoil: 0, reload: Math.sin(k * Math.PI) }; this.t = Math.max(this.t, .5); return; } if (down && !inCar) { this.t = Math.max(this.t, .35); e.weaponPose = { mode: 'ready' }; return; }
    const P0 = w.tempo, stars = this.law ? w.police?.stars || 0 : 0;
    if (held && !this.out) { e.weaponPose = { mode: 'ready' }; this.t = this.t < .75 ? Math.max(.12, this.t - dt * .2) : this.t - dt; return; }
    if (!see) { e.weaponPose = { mode: 'ready' }; this.t = Math.max(this.t, .45); this.tell = 0; P0.done(this, T0); this.spray(dt, P, d, nx, nz, false); return; }
    if (this.t <= dt && this.obstructed(nx, nz, d, P)) {
      e.weaponPose = { mode: 'ready' };
      this.t = .4;
      return;
    }
    this.engaged = true;
    this.dir.set(dx, P.pos.y + 1.2 - e.pos.y - 1.4, dz).normalize(); e.weaponPose = { mode: this.kick > .2 ? 'fire' : 'aim', direction: this.dir, recoil: this.kick, reload: 0 }; if ((this.t -= dt) > 0) { if (this.waits) this.spray(dt, P, d, nx, nz, see); return; }
    if (this.left <= 0 && !P0.ask(this, T0, stars)) { this.t = .12 + Math.random() * .12; this.waits = true; return; }   /* somebody else has the turn: fire past you meanwhile */
    if (this.waits) { this.waits = false; if (this.sprayN > 0) { this.sprayN = 0; P0.spent(this); } }
    if (this.left <= 0 && !this.tell) { this.tell = 1;
      // Let the opening draw read, then vary recovery by weapon.
      this.t = AIM + (this.shots ? 0 : .32);
       return; }   /* the gun comes up and settles before the first round, where you can see it */
    if (this.left <= 0) this.left = (this.kind === 'rifle' ? 2 : 1) + Math.floor(Math.random() * 3) + (this.way0 || WAY).more; this.shoot(P, d, nx, nz); this.t = --this.left > 0
      ? (this.kind === 'rifle' ? .23 : this.kind === 'shotgun' ? .86 : .35) + Math.random() * .12
      : (1.75 + Math.random() * 1.25) * (this.way0 || WAY).slow; if (this.left <= 0) { this.tell = 0; P0.done(this, T0); }
  }
  shoot(P, d, nx, nz, wide = false) {
    const w = this.w, e = this.ac, p = w.walker, m = e.character.muzzleWorld(new THREE.Vector3()), inCar = P === this.at, across = inCar ? Math.abs(w.car.speed) * .6 : Math.abs(p.vx * nz - p.vz * nx), hit = !wide && Math.random() < (this.shaky ? .7 : 1) * hitChance(d, across, !!w.brawl.roll, e.brain?.skill) * (p.duck ? .7 : p.slide ? .4 : 1); this.kick = 1;
    const at = P.pos.clone(); at.y += 1.2; if (!hit) { const s = (Math.random() < .5 ? -1 : 1) * (wide ? .8 + Math.random() * 1.3 : .5 + Math.random() * .7); at.x += -nz * s + nx * 8; at.z += nx * s + nz * 8; at.y += Math.random() * .5; }
    const ox = w.origin.x, oz = w.origin.z; if (!hit && w.cover && !w.home) { const A = { x: m.x + ox, y: m.y, z: m.z + oz }, D = { x: at.x + ox - A.x, y: at.y - A.y, z: at.z + oz - A.z }, L = Math.hypot(D.x, D.y, D.z) || 1; D.x /= L; D.y /= L; D.z /= L; const q = firstBox(w.cover.solids(A.x, A.z, at.x + ox, at.z + oz), A, D, L, .3); if (q) { at.set(A.x + D.x * q.t - ox, A.y + D.y * q.t, A.z + D.z * q.t - oz); w.cover.mark(at.x + ox, at.y, at.z + oz, q.n, madeOf(q.b.of?.[0]), false); } }   /* a miss goes into whatever is behind you or in front of you */
    if (!hit && w.cover && !w.home) { const X = at.x + ox, Z = at.z + oz, L = Math.hypot(X - p.x, Z - p.z) || 1; for (let i = 1; i < 26; i++) { const x = p.x + (X - p.x) / L * i * .5, z = p.z + (Z - p.z) / L * i * .5; if (!w.bi.inside(x, z)) continue; const y = at.y; w.cover.shell([x, y, z], { x: m.x + ox, y: m.y, z: m.z + oz }, { x: nx, y: 0, z: nz }); break; } }   /* the shop window behind you */
    w.a.fx?.play?.('pistol', clamp(1 - d / 60, .2, .8), e.pos); w.brawl.tracer(m, at);
    // Only mark an actual hit or a tracer that reached the player's depth.
    const travel = (at.x - e.pos.x) * nx + (at.z - e.pos.z) * nz;
    if (!inCar && (hit || travel >= d) && d < 42) {
      w.brawl.incoming = { x:-nx, z:-nz, hit, until:w.sim.time + (hit ? .58 : .32) }; w.threat?.shot(e, -nx, -nz, hit);
    }
    const flash = w.brawl.flash;
    if (flash && flash.intensity < 2) { flash.position.copy(m); flash.intensity = this.kind === 'rifle' ? 5 : 4; }
    w.brawl.spark(m.x, m.y, m.z, 0xffc070); w.brawl.report('shot', e.pos.x + w.origin.x, e.pos.z + w.origin.z, .7, 50, 8, 'rival'); this.shots = (this.shots || 0) + 1; this.mag--; w.tempo?.heard(w.sim.time);
    if (hit && inCar) { w.brawl.spark(at.x, at.y - .3, at.z, 0xffd090); return struck(w, 9); }
    if (hit) P.receiveHit(e, { dmg: 9, kb: .8, stun: .14, hs: .02, trauma: .12, zone: 'chest' }, { x: nx, z: nz }, { kind: 'bullet', unblockable: true, impulse: 40, point: at, zone: 'chest' });
  }
}
