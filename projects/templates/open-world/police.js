// A police response in the streamed world, at the places police really are. Stations are the SAPS buildings tagged amenity=police in the shipped OpenStreetMap tiles
// (data/world/za/police.json, built by tools/build-police.mjs). Crimes the player commits (hitting people with a car or fists, shooting, wrecking cars) raise heat; heat is shown as
// stars; at 1+ stars patrol cars leave the nearest station, drive the real road graph to you, and their officers (rigged Core fighters in navy) get out and chase you. Leave them behind and
// the heat cools off. The pure parts (heat, stars, station choice, waypoint following) are exported and tested in node; the cars and officers are the thin three.js and Actor layer.
import { same } from './faces.js';
import { Trail } from './chase.js';
import * as THREE from 'three';
import { fleetModel } from './traffic-models.js';
import { Shooter, struck } from './armed.js';
import { chase, entry, LONG, PART, pursue, REACH, WIDE, corners, drive, exits, finish, touch, wake, follow as retrace } from './patrolcar.js';
import { bounce, meet } from './crash.js';
import { TEMPER } from './squad.js';
import { eyes, pull } from './mood.js';
import { craftMesh } from './craftmodels.js';
import { dress } from './looks.js';
import { Bulletin, HOLD, sweep } from './wanted.js';
import { Calls, rises, weigh } from './calls.js';

const DOWN = new THREE.Vector3(0, -1, 0), TO = new THREE.Vector3();

export const STARS = [0.5, 1.6, 3.2, 5.5, 8.5];          // heat needed for 1 to 5 stars
/* what each star brings. One: a stop, or a hand on your shoulder if you walk off. From two they draw. Three: more of them, with vests, and road blocks. Four: rifles. Five: the helicopter as well. */
export const RANK = [null, { units: 1, men: 1, v: 19, says: 'They want a word' }, { units: 2, men: 2, v: 24, gun: 'pistol', says: 'They have drawn their guns' }, { units: 3, men: 3, v: 27, gun: 'pistol', hp: 110, block: true, says: 'They are shooting to stop you' }, { units: 3, men: 4, v: 30, gun: 'rifle', hp: 150, block: true, says: 'Rifles, and every road ahead of you' }, { units: 4, men: 5, v: 32, gun: 'rifle', hp: 180, block: true, air: true, says: 'The helicopter is up' }];
export const TOP = 12;
/* seconds from the first star to the first car, and then between one car and the next: they have to come from somewhere */
export const FIRST = 9, NEXT = [0, 20, 9, 6, 5, 4], soon = stars => stars > 1 ? 3 : FIRST;   /* shots fired: whoever is nearest comes now */
/* how many are still in it: on their feet, or down so recently that nobody has come in their place. GAP: seconds between one getting out and the next */
export const GAP = 1.6, REST = 15, afoot = l => l.reduce((n, o) => n + (o.alive || (o.deadT || 0) < REST ? 1 : 0), 0);
export const CRIME = { crash: 0.9, fight: 0.9, hazard: 0.4, shot: 0.35, kill: 1.2, theft: 1.1 };
export const starsOf = h => STARS.reduce((n, t) => n + (h >= t ? 1 : 0), 0);
export const unitsFor = stars => RANK[Math.max(0, Math.min(5, stars))]?.units || 0;
/* start a car this many metres of road from you, not at a station across town: { x, z, path } from a found route */
export function closer(from, path, far = 300) { let L = 0; for (let i = path.length - 1; i > 0; i--) { const a = path[i], b = path[i - 1]; L += Math.hypot(a.x - b.x, a.z - b.z); if (L > far) return { x: b.x, z: b.z, path: path.slice(i) }; } return { x: from.x, z: from.z, path }; }
export function nearestStation(list, x, z, maxD = 4000) { let best = null, bd = maxD; for (const s of list) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } } return best ? { station: best, d: bd } : null; }
/* far from where they last saw you, and nobody has since */
export const AWAY = 340, away = (last, me, unseen) => !!last && (unseen || 0) > 3 && Math.hypot(me.x - last.x, me.z - last.z) > AWAY;
export const cool = (heat, dt, hidden) => Math.max(0, heat - dt * (hidden ? 0.09 : 0.012));   // heat fades quickly once nobody is near, slowly while they are on you
/* What being seen does. In sight it never fades, and running from them makes it worse, up to a limit. Out of sight they search where they last saw you, and only after LOST seconds does it start to go. */
export const LOST = 12;
export function hunt(heat, dt, { seen, unseen, met, runs, cap = TOP }) { if (seen) return runs ? Math.max(heat, Math.min(cap, heat + dt * .035)) : heat; return cool(heat, dt, met && unseen > LOST); }
/* a new route starts at a crossing that may already be behind the car: go on along the street it is on, never back to the start of it */
export function ahead(u, path) { while (path.length > 1) { const a = path[0], b = path[1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz; if (L2 < 1) { path.shift(); continue; } const t = ((u.x - a.x) * dx + (u.z - a.z) * dz) / L2, off = Math.abs((u.x - a.x) * dz - (u.z - a.z) * dx) / Math.sqrt(L2); if (t > 0 && t < 1.05 && off < 14) u.from = path.shift(); else break; } return path; }
/* steer a point toward the next waypoint: returns the new heading and the speed for this step (slower for sharp turns), consuming reached waypoints */
export function follow(u, path, dt, vmax = 19) {
  while (path.length > 1 && Math.hypot(path[0].x - u.x, path[0].z - u.z) < 7) path.shift();
  const w = path[0]; if (!w) return false; const want = Math.atan2(w.x - u.x, w.z - u.z); let d = ((want - u.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  u.yaw += Math.max(-1, Math.min(1, d)) * Math.min(1, dt * 3.2) * Math.min(1, 0.4 + u.v / 8);
  const tv = vmax * Math.max(0.28, 1 - Math.abs(d) / 1.4); u.v += Math.max(-9 * dt, Math.min(5 * dt, tv - u.v)); u.x += Math.sin(u.yaw) * u.v * dt; u.z += Math.cos(u.yaw) * u.v * dt; return true;
}

/* can somebody standing at a see you at b? Buildings, and any wall or container higher than the part of you that shows, are in the way */
export function sightline(w, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) if (w.solidAt ? w.solidAt(ax + dx * i / n, az + dz * i / n) : w.bi.inside(ax + dx * i / n, az + dz * i / n)) return false; if (d < 1.5 || !w.cover) return true;
  return !w.cover.between({ x: ax, y: w.groundAt(ax, az) + 1.6, z: az }, { x: bx, y: (w.driving ? w.car.y || 0 : w.walker.y) + (w.driving ? 1.2 : w.walker.duck ? .7 : 1.45), z: bz });
}

export const ONCE = 45;   // seconds: more shots in the same house are the same phone call
export class Police {
  constructor(world) { this.trail = new Trail(); this.w = world; this.heat = 0; this.stars = 0; this.units = []; this.stations = []; this.loaded = false; this.g = new THREE.Group(); this.g.name = 'police'; world.group.add(this.g); this.t = 0; this.flash = 0; this.msgT = 0; this.officers = []; this.stats = { dispatched: 0, officers: 0, maxStars: 0 }; this.bulletin = new Bulletin(this); this.calls = new Calls(this);
    this.mat = { body: new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.5 }), band: new THREE.MeshStandardMaterial({ color: 0x14284b, roughness: 0.6 }), red: new THREE.MeshBasicMaterial({ color: 0x551111 }), blue: new THREE.MeshBasicMaterial({ color: 0x111155 }), glass: new THREE.MeshStandardMaterial({ color: 0x1a222b, roughness: 0.2 }) };
    this.geo = { body: new THREE.BoxGeometry(1.9, 0.75, 4.7), cab: new THREE.BoxGeometry(1.7, 0.6, 2.2), band: new THREE.BoxGeometry(1.92, 0.3, 4.72), bar: new THREE.BoxGeometry(0.5, 0.14, 0.3) };
    this.off = world.sim.events.on(e => this.crime(e));
  }
  async load() {
    if (this.loaded) return; this.loaded = true; try { const r = await fetch(new URL('data/world/za/police.json', document.baseURI)); const j = await r.json(); const reg = this.w.regionKey; this.stations = reg ? j.stations.filter(s => s.region === reg) : this.w.land.pois(this.w.focus().x, this.w.focus().z, 9000, p => p.k === 'amenity:police').map(p => ({ x: p.x, z: p.z, name: p.n || 'SAPS' })); } catch (e) { this.stations = []; }
  }
  /* somebody phoned about a break-in: one star and a car, whatever they imagine. More only for what you then do */
  called() { if (this.heat < 1) this.heat = Math.max(this.heat, 1); }
  /* can somebody in uniform see this spot right now? */
  eye(x, z) { const w = this.w; return this.officers.some(o => o.alive && !o.in && Math.hypot(o.who.x - x, o.who.z - z) < 55 && sightline(w, o.who.x, o.who.z, x, z)) || this.units.some(u => u.state !== 'leave' && Math.hypot(u.x - x, u.z - z) < 60 && sightline(w, u.x, u.z, x, z)); }
  crime(e) { if (e.by !== 'player' || e.car || this.w.life?.work?.on && this.w.life.work.allowed(e) || this.w.life?.hideouts?.own(e)) return;   /* a stolen car is a matter of who saw it: wanted.js */ const k = CRIME[e.kind]; if (!k) return; const H = this.w.indoors?.H; if (H && e.kind === 'shot') { const n = H.shots = (H.shots || 0) + 1, again = this.w.sim.time - (H.shotT ?? -1e9) < ONCE; if (n > 1 && again && !this.officers.some(o => o.in && o.alive)) return; H.shotT = this.w.sim.time; }   /* one building, one report of gunfire */ const n = weigh(e.kind, k, e.strength || 1), cop = this.officers.some(o => Math.hypot(o.who.x - e.x, o.who.z - e.z) < 1.3);
    if (!cop && /^(fight|kill)$/.test(e.kind) && this.w.life?.foes?.some(f => f.who && Math.hypot(f.who.x - e.x, f.who.z - e.z) < 1.4)) return;   /* somebody who came at you, or lives by the same rules, has nothing to say to the police */
    if (cop || this.stars > 0 && this.seen || H || this.eye(e.x, e.z)) return this.add(0, rises(this.heat, e.kind, n, cop)); this.calls.tell(e.x, e.z, e.kind, n); }   // nobody saw it: nobody comes. Somebody did: calls.js
  add(h, to = 0) { this.heat = Math.min(TOP, Math.max(to, this.heat + h)); }
  /* a marked car from the same lofted bodies as the traffic, with two lamps that flash: mostly the double-cab with the canopy, sometimes the saloon */
  mesh(kind = 'policevan') {
    const van = kind === 'policevan', { geometry, material } = (Police.models ||= {})[kind] ||= fleetModel(kind), g = new THREE.Group(), m = new THREE.Mesh(geometry, material), lamp = (x, src) => { const l = new THREE.Mesh(this.geo.bar, src.clone()); l.position.set(x, van ? 1.9 : 1.48, van ? .06 : -0.22); g.add(l); return l; };
    m.castShadow = true; m.userData.shared = true; g.add(m); g.userData = { r: lamp(-0.28, this.mat.red), bl: lamp(0.28, this.mat.blue) }; g.traverse(o => { if (o.isMesh) o.userData.shared = true; }); return g;
  }
  dispatch(st) {
    const w = this.w, u = { id: ++this.stats.dispatched, x: st.x, z: st.z, yaw: 0, v: 0, path: [], plan: -9, state: 'respond', st, m: this.mesh(this.stats.dispatched % 3 ? 'policevan' : 'police'), officers: [], arrived: 0 }; u.yaw = Math.atan2(w.walker.x - st.x, w.walker.z - st.z);
    // start on the road next to the station
    const n = w.graph.nearest(st.x, st.z, 120, true); if (n) { const E = n.edge, A = E.a, B = E.b; u.x = A.x + (B.x - A.x) * n.t; u.z = A.z + (B.z - A.z) * n.t; }
    this.g.add(u.m); this.units.push(u); return u;
  }
  plan(u) { const w = this.w, me = w.driving ? w.car : w.walker, L = this.last, k = L && (this.unseen || 0) > 1.5 ? Math.min(60, 8 + this.unseen * 2) : 0, to = k ? { x: L.x + Math.cos(u.id * 2.4 + this.t * .2) * k, z: L.z + Math.sin(u.id * 2.4 + this.t * .2) * k } : { x: me.x, z: me.z }, r = w.graph.route({ x: u.x, z: u.z }, to, { maxNodes: 4000 }), onto = w.graph.nearest(to.x, to.z, 160, true), E = onto?.edge; if (!r) { u.path = []; u.plan = this.t; if (!u.near) this.anew(u, me); return; } u.path = finish(r.map(p => ({ x: p.x, z: p.z })), onto, E); u.from = null; ahead(u, u.path); u.plan = this.t;
    if (!u.near) { u.near = true; for (let far = this.stars > 1 ? 120 : 190; far < 420; far += 16) { const c = closer(u, u.path, far); if (c.x === u.x && c.z === u.z) break; const q = { x: c.x, z: c.z, yaw: c.path[0] ? Math.atan2(c.path[0].x - c.x, c.path[0].z - c.z) : u.yaw }; if (this.units.some(o => o !== u && Math.hypot(o.x - q.x, o.z - q.z) < 12) || this.shown(q, me) || corners(q.x, q.z, q.yaw).some(k => w.bi.inside(k[0], k[1]))) continue; Object.assign(u, q, { path: c.path, v: 14, from: { x: c.x, z: c.z } }); break; } } }
  /* no way through from there: it was on patrol somewhere near instead */
  anew(u, me) { const w = this.w, n = (u.tryN = (u.tryN || 0) + 1), a = u.id * 2.1 + n * 1.3, R = 420 - n * 25, q = n < 10 && w.graph.nearest(me.x + Math.cos(a) * R, me.z + Math.sin(a) * R, 160, true); if (n >= 10) return this.remove(u); if (q && !this.units.some(o => o !== u && Math.hypot(o.x - q.x, o.z - q.z) < 14)) { u.x = q.x; u.z = q.z; } u.plan = -9; }
  /* everything a police car must not drive into: the others, the traffic, your car, the cars of a road block, people who are down */
  bodies(u, all = true) { const w = this.w, l = [], A = w.ko?.rescue.body; if (A && A !== u) l.push({ x: A.x, z: A.z, yaw: A.yaw, v: A.v }); for (const o of this.units) if (o !== u && Math.abs(o.x - u.x) + Math.abs(o.z - u.z) < 60) l.push(o); for (const b of this.blocks || []) for (const c of b.cars) if (Math.abs(c.x - u.x) + Math.abs(c.z - u.z) < 60) l.push({ x: c.x, z: c.z, yaw: c.yaw, v: 0 }); if (all) for (const c of w.sim.actors.values()) if (c.kind === 'car' && !c.gone && Math.abs(c.x - u.x) + Math.abs(c.z - u.z) < 50) l.push({ x: c.x, z: c.z, yaw: c.yaw, v: (c.v || 0) * Math.cos(c.yaw - u.yaw) }); if (all) for (const b of w.clutter?.boxes(u.x, u.z, 30) || []) if (b.h[0] > .7 && b.h[2] > 1.6) l.push({ x: b.c[0], z: b.c[2], yaw: 2 * Math.atan2(b.q[1], b.q[3]), l: b.h[2], w: b.h[0], v: 0 }); if (w.car?.root.visible) l.push({ mine: true, x: w.car.x, z: w.car.z, yaw: w.car.yaw, v: Math.max(0, w.car.speed * Math.cos(w.car.yaw - u.yaw)) }); return l; }
  /* out of your sight and getting nowhere: on past the trouble, where there is room */
  hop(u) { u.jam = 0; let L = 0, a = u; for (let i = 0; i < u.path.length - 1; i++) { const b = u.path[i], c = u.path[i + 1]; L += Math.hypot(b.x - a.x, b.z - a.z); a = b; if (L < 18) continue; const q = { x: b.x, z: b.z, yaw: Math.atan2(c.x - b.x, c.z - b.z) }, all = this.bodies(q); if (this.shown(q, this.w.walker) || all.some(o => o !== u && touch(q, o, 1)) || corners(q.x, q.z, q.yaw).some(k => this.w.bi.inside(k[0], k[1]))) continue; Object.assign(u, q, { v: 8, path: u.path.slice(i + 1), from: { x: b.x, z: b.z }, lane: undefined, back: 0 }); return; } }
  /* one step along its road. Its box moves with it, so nobody walks through it and it stops a round */
  go(u, dt, vmax) { const w = this.w; if ((u.lookT = (u.lookT || 0) - dt) < 0) { u.lookT = .12; u.all = this.bodies(u, this.shown(u, w.driving ? w.car : w.walker)); } drive(u, u.path, dt, vmax, { bodies: u.all, wall: (x, z) => !!w.bi.inside(x, z) }); const y = w.groundAt(u.x, u.z, (u.y ?? w.heightAt(u.x, u.z)) + .6); u.y = y; const b = u.box ||= { c: [0, 0, 0], h: [WIDE, .85, LONG], q: [0, 0, 0, 1], of: ['police car'] }; b.c[0] = u.x; b.c[1] = y + .85; b.c[2] = u.z; b.q[1] = Math.sin(u.yaw / 2); b.q[3] = Math.cos(u.yaw / 2); }
  update(dt) {
    const w = this.w; this.t += dt; this.flash += dt; if (!this.loaded) this.load();
    const me = w.driving ? { x: w.car.x, z: w.car.z } : { x: w.walker.x, z: w.walker.z }, near = nearestStation(this.stations, me.x, me.z), ring = this.bulletin.update(dt, me) === 'ring'; if (ring) this.heat = Math.max(this.heat, HOLD); this.quiet = ring && this.heat < 1;   /* a star because of the car: nobody is sent, they keep their eyes open */
    this.beat(dt, me); this.calls.update(dt);
    this.markers(me); const prev = this.stars; this.stars = starsOf(this.heat); this.hudStars(); this.stats.maxStars = Math.max(this.stats.maxStars, this.stars);
    if (this.quiet || this.stars && !prev) this.since = this.t; if (this.stars > prev && !this.quiet) { w.say(this.stars + (this.stars === 1 ? ' star' : ' stars') + ' · ' + (near || this.stars > 1 ? RANK[this.stars].says : 'no police station near here, nobody comes'), 4200); }
    if (this.stars === 0 && prev > 0 && this.met0) w.say('Police have lost you', 2600);
    // dispatch up to the star count from the nearest station
    for (const o of this.officers) { o.who.x = o.ac.pos.x + w.origin.x; o.who.z = o.ac.pos.z + w.origin.z; o.who.dead = o.ac.hp <= 0 || o.ac.state === 'dead'; if (o.who.dead) { o.alive = false; o.deadT = (o.deadT || 0) + dt; if (o.deadT > 40) { this.dismiss(o); break; } } }
    this.look(dt, me);
    this.met0 = this.stars ? this.met0 || !this.quiet : false; const R = RANK[this.stars], on = this.units.filter(u => u.state === 'respond' && !this.spent(u)).length; if (R && !this.quiet && on < R.units && this.join(me)) this.lastDispatch = this.t; else if (R && !this.quiet && on < R.units && this.t - this.since > soon(this.stars) && this.t - (this.lastDispatch ?? -99) > NEXT[this.stars]) { const st = near && near.d < 1200 && near.station || ((near || this.stars > 1) && this.t - (this.since || 0) > soon(this.stars) ? this.patrol(me) : null); if (st && !this.units.some(o => Math.hypot(o.x - st.x, o.z - st.z) < 14)) { this.dispatch(st); this.lastDispatch = this.t; } }
    if (w.driving && this.stars) wake(this.wake ||= [], me.x, me.z, w.car.speed); else if (this.wake) this.wake.length = 0;
    let closest = 1e9;
    for (const u of [...this.units]) {
      const d = Math.hypot(u.x - me.x, u.z - me.z); closest = Math.min(closest, d);
      if (u.state === 'beat') this.round(u, dt, me);
      if (this.stars === 0 && u.state === 'respond' && !(u.wait > this.t)) { u.state = 'leave'; u.path = []; }
      if (u.state === 'respond') {
        if (u.broke) { this.lame(u, dt, me, d); if (!this.units.includes(u)) continue; }
        else if (this.tail(u, dt, me, d)) { this.place(u); continue; }
        if (u.broke) { this.place(u); continue; }
        this.cutoff(u, me, d);
        if (this.t - u.plan > 2.5 || !u.path.length) this.plan(u);
        const fast = w.driving && Math.abs(w.car.speed) > 6, left = u.path.length === 1 ? Math.hypot(u.path[0].x - u.x, u.path[0].z - u.z) : 1e9, queue = u.hold && (u.hold.arrived || u.hold === undefined) && d < 60, there = !(fast && this.stars > 1) && (d < 16 + 9 * this.units.filter(o => o !== u && o.arrived && Math.hypot(o.x - me.x, o.z - me.z) < 60).length || left < 5 && d < 170 || queue);
        if (u.arrived && (d > Math.max(70, u.off + 40) || fast && d > 26)) this.recall(u); if (u.boardT) this.board(u, dt, me); else if (u.arrived) this.unload(u, dt);
        this.go(u, dt, there || u.arrived ? 0 : chase(this.stars, fast ? w.car.speed : 0, d, R?.v || 21)); if (there && u.v < .6 && !u.arrived) { u.arrived = this.t; u.off = d; w.sim.events.emit('hazard', u.x, u.z, { strength: .4, radius: 26, ttl: 25, by: null }); this.spawnOfficers(u); }
        else if (!there && !u.arrived && u.jam > 8 && d < 90) { u.arrived = this.t; u.off = d; this.spawnOfficers(u); }   // it cannot get any closer: on foot from here
        else if (!u.arrived && u.jam > 3 && !this.shown(u, me)) this.hop(u);
      } else if (u.state === 'leave') { if (!u.path.length || this.t - u.plan > 4) { const to = { x: u.st.x, z: u.st.z }, r = w.graph.route({ x: u.x, z: u.z }, to, { maxNodes: 4000 }); u.path = ahead(u, r ? r.map(p => ({ x: p.x, z: p.z })) : [to]); u.plan = this.t; u.from = null; } this.go(u, dt, u.wait > this.t ? 0 : 14); if (Math.hypot(u.x - u.st.x, u.z - u.st.z) < 25 || d > 260 || u.jam > 9 && !this.shown(u, me)) this.remove(u); }
      if (!this.units.includes(u)) continue; this.place(u);
    }
    if (!w.driving && !w.home) this.trail.drop(me.x, me.z, this.t); else if (w.driving) this.trail.clear(); this.officers.filter(o => o.alive).forEach((o, i) => { if (o.gun) o.gun.slot = i; }); this.arm(R); this.block(dt, R, me); this.air(dt, R, me);
    // heat cools faster once no unit is near, and officers stand down
    { const mv = w.driving ? Math.abs(w.car.speed) : Math.hypot(w.walker.vx || 0, w.walker.vz || 0); this.heat = hunt(this.heat, dt, { seen: this.seen, unseen: (this.unseen || 0) / pull(w.life?.mood?.fame || 0), met: this.units.some(u => u.arrived || u.met), runs: mv > (w.driving ? 9 : 3.2) && this.stars > 1, cap: STARS[3] + .4 }); } if (this.stars && this.stars < 3 && !ring && away(this.last, me, this.unseen)) this.heat = Math.max(0, this.heat - dt * .28);   /* one or two stars belong to the streets they happened in */ if (this.heat < 0.05) this.heat = 0;   // running from people who can see you earns more stars, as far as four; the fifth you have to earn with something worse
    if (this.marks) { const on = Math.floor(this.flash * 2) % 2 === 0; for (const g of this.marks.values()) g.children.find(o => o.userData.lamp)?.material.color.setHex(on ? 0x4d8dff : 0x1b3470); }
    if (this.stars === 0) this.standDown(dt);
  }
  /* its body in the street, and its lamps */
  place(u) { const w = this.w; if (u.y === undefined) u.y = w.heightAt(u.x, u.z); u.m.position.set(u.x - w.origin.x, u.y, u.z - w.origin.z); u.m.rotation.y = u.yaw; const on = Math.floor(this.flash * 6) % 2 === 0, off = u.state === 'beat' || u.broke; u.m.userData.r.material.color.setHex(!off && on ? 0xff2a2a : 0x551111); u.m.userData.bl.material.color.setHex(!off && !on ? 0x3a6bff : 0x111155); }
  /* close enough to see you drive: off the plan of the streets and after the car itself (patrolcar.js). True while it is on you */
  tail(u, dt, me, d) {
    const w = this.w, c = w.car; if (!w.driving || this.stars < 2 || w.home || u.boardT || this.t < (u.offT || 0) || d > REACH * 2.2 || c.air && d > 30 || Math.abs((c.y || 0) - (u.y ?? c.y ?? 0)) > 7) { u.on = false; return false; }
    if (Math.abs(c.speed) < 3) u.slowT = (u.slowT || 0) + dt; else u.slowT = 0; if (u.arrived) { if (Math.abs(c.speed) < 6) return u.on = false; this.recall(u); return false; } if (u.slowT > 1.1 && d < 22) { u.on = false; return false; }   /* you stopped: the road plan parks it and they get out */
    if ((u.eyeT2 = (u.eyeT2 || 0) - dt) < 0) { u.eyeT2 = .25; u.clear = d < 14 || d < REACH && sightline(w, u.x, u.z, me.x, me.z); u.near0 = this.bodies(u).filter(b => b.mine !== true); } const line0 = u.clear ? null : retrace(this.wake ||= [], u); if (!u.clear && !line0) { u.on = false; return false; }   /* out of sight: along the way you went, as long as it is on it */
    if (!u.on) { u.on = true; u.path = []; this.stats.tails = (this.stats.tails || 0) + 1; if (this.t - (this.toldTail ?? -99) > 30) { this.toldTail = this.t; w.say(this.units.filter(o => o.on).length > 1 ? 'They are all over you' : 'They are right behind you', 1900); } }
    const line = this.units.filter(o => o.on && !o.broke), i = Math.max(0, line.indexOf(u)), part = this.stars < 3 ? i ? 'tail' : 'pit' : PART[i % 3], top = chase(this.stars, c.speed, d, 24) + 5; pursue(u, line0 || { x: me.x, z: me.z, yaw: c.yaw, v: c.speed }, line0 ? 'line' : part, dt, top, { bodies: u.near0, wall: (x, z) => !!w.bi.inside(x, z) }); u.met = true;
    if (u.stuck > 1.1) { u.offT = this.t + 3; u.stuck = 0; u.plan = -9; u.back = 1; } this.stand(u); this.shove(u); if (this.stars > 2) this.window(u, dt, me, d); return true;
  }
  /* its box and its height, after any move */
  stand(u) { const w = this.w, y = w.groundAt(u.x, u.z, (u.y ?? w.heightAt(u.x, u.z)) + .6), b = u.box ||= { c: [0, 0, 0], h: [WIDE, .85, LONG], q: [0, 0, 0, 1], of: ['police car'] }; u.y = y; b.c[0] = u.x; b.c[1] = y + .85; b.c[2] = u.z; b.q[1] = Math.sin(u.yaw / 2); b.q[3] = Math.cos(u.yaw / 2); }
  /* metal on metal: momentum both ways, your car swings round, and a hard one costs them too */
  shove(u) {
    const w = this.w, K = w.crash; if (!K || w.car.bike && Math.abs(w.car.speed) < 2) return; const a = K.mine(), b = { x: u.x, z: u.z, yaw: u.yaw, W: WIDE * 2, L: LONG * 2, m: 1850, vx: Math.sin(u.yaw) * u.v, vz: Math.cos(u.yaw) * u.v, w: 0 }, h = meet(a, b, .14); if (!h) return; const r = bounce(a, b, h, .12, .4); if (!r) return;
    a.w = Math.max(-1.9, Math.min(1.9, a.w)); K.give(a); u.v = Math.max(0, b.vx * Math.sin(u.yaw) + b.vz * Math.cos(u.yaw)); u.hp = (u.hp ?? 100) - Math.max(0, r.b - 2.5) * 7; this.stats.rams = (this.stats.rams || 0) + 1;
    if (r.into > 1.6 && this.t - (u.bangT ?? -9) > .35) { u.bangT = this.t; K.mark(a, h, r.a, -1); K.noise(h, r.into, null, false); w.a.camera.userData.shake = Math.min(1, (w.a.camera.userData.shake || 0) + r.into * .05); } if (u.hp <= 0) this.wreck(u);
  }
  /* out of the chase: it rolls to a stop and steams, whoever can gets out, and another one is on its way */
  wreck(u) { if (u.broke) return; u.broke = this.t; u.on = false; u.path = []; this.stats.wrecks = (this.stats.wrecks || 0) + 1; this.w.a.fx?.play?.('barrel', .8, u.m.position); this.w.say('That one is out of it', 1700); this.lastDispatch = this.t; }
  /* rounds in a police car: enough of them and it goes no further */
  hitCar(x, z, dmg) { for (const u of this.units) if (!u.broke && Math.hypot(u.x - x, u.z - z) < 3.2) { u.hp = (u.hp ?? 100) - dmg * .3; if (u.hp <= 0) this.wreck(u); return true; } return false; }
  lame(u, dt, me, d) { u.v = Math.max(0, u.v - 7 * dt); const x = u.x + Math.sin(u.yaw) * u.v * dt, z = u.z + Math.cos(u.yaw) * u.v * dt; if (!corners(x, z, u.yaw).some(k => this.w.bi.inside(k[0], k[1]))) { u.x = x; u.z = z; } else u.v = 0; this.stand(u); if (u.v < .3 && d < 70 && !this.w.driving) { if (!u.arrived) { u.arrived = this.t; u.off = d; this.spawnOfficers(u); } this.unload(u, dt); } if ((u.steamT = (u.steamT || 0) - dt) < 0) { u.steamT = .25; const o = this.w.origin; this.w.brawl.spark(u.x + Math.sin(u.yaw) * 2 - o.x, u.y + 1, u.z + Math.cos(u.yaw) * 2 - o.z, 0x9aa0a6); } if (d > 190 && !this.shown(u, me)) this.remove(u); }
  /* whoever sits beside the driver leans out and fires, from three stars */
  window(u, dt, me, d) {
    if (d > 32 || (u.shotT = (u.shotT ?? 1.6) - dt) > 0) return; const w = this.w; u.burst = (u.burst || 0) + 1; u.shotT = u.burst % 3 ? .28 : 1.5 + Math.random() * 1.5; const a = new THREE.Vector3(u.x + Math.cos(u.yaw) * .9 - w.origin.x, u.y + 1.25, u.z - Math.sin(u.yaw) * .9 - w.origin.z), hit = w.a.player.alive && Math.random() < .34 * (1 - Math.min(.6, d / 50)), k = hit ? .3 : 1.6, q = new THREE.Vector3(me.x - w.origin.x + (Math.random() - .5) * k * 2, (w.car.y || 0) + .8, me.z - w.origin.z + (Math.random() - .5) * k * 2);
    w.brawl.tracer(a, q); w.brawl.spark(q.x, q.y, q.z, hit ? 0xffd090 : 0xd8c8a0); w.a.fx?.play?.('pistol', Math.max(.25, .8 - d / 50), a); this.stats.window = (this.stats.window || 0) + 1; if (hit) struck(w, this.stars > 3 ? 7 : 5);
  }
  /* nobody catches a fast car from behind across a whole town: one that is out of your sight and a long way back takes another street, and comes out ahead of you, at the side, or close behind */
  cutoff(u, me, d) {
    const w = this.w, c = w.car; if (!w.driving || Math.abs(c.speed) < 7 || this.stars < 2 || u.arrived || u.boardT || d < 130 || this.t < (u.cutT || 0) || this.shown(u, me) || (this.unseen || 0) > 9) return; u.cutT = this.t + 1.2;
    for (let i = 0; i < 4; i++) { const [a, r] = entry(this.cutN = (this.cutN || 0) + 1), A = c.yaw + a, n = w.graph.nearest(me.x + Math.sin(A) * r, me.z + Math.cos(A) * r, 60, true); if (!n || !n.edge.cls?.car || n.edge.len < 12 || n.edge.r?.deck || n.edge.r?.tunnel) continue; const q = { x: n.x, z: n.z, yaw: 0 }, D = Math.hypot(q.x - me.x, q.z - me.z); if (D < 85 || this.shown(q, me) || D < 190 && Math.abs(a) < 1.6 && sightline(w, q.x, q.z, me.x, me.z) || w.tilePending?.(q.x, q.z) || this.units.some(o => o !== u && Math.hypot(o.x - q.x, o.z - q.z) < 16)) continue;
      const R = w.graph.route(q, { x: me.x, z: me.z }, { maxNodes: 1500 }); if (!R || R.length < 2) continue; let L = 0; for (let k = 1; k < R.length; k++) L += Math.hypot(R[k].x - R[k - 1].x, R[k].z - R[k - 1].z); if (L > D * 2 + 80) continue; const path = ahead(q, R.map(p => ({ x: p.x, z: p.z }))), to = path[0]; q.yaw = Math.atan2(to.x - q.x, to.z - q.z); if (corners(q.x, q.z, q.yaw).some(k => w.bi.inside(k[0], k[1])) || this.bodies(q).some(o => touch(q, o, .8))) continue;
      Object.assign(u, { x: q.x, z: q.z, yaw: q.yaw, y: undefined, path, v: Math.min(24, Math.abs(c.speed)), from: { x: q.x, z: q.z }, lane: undefined, back: 0, jam: 0, near: true, plan: this.t, on: false }); this.stand(u); this.stats.cuts = (this.stats.cuts || 0) + 1; return; }
  }
  /* where they are looking for you once nobody sees you: it grows while they have nothing to go on. Both maps draw it */
  get zone() { const L = this.last; return this.stars && !this.quiet && L && !this.seen && (this.unseen || 0) > 1.5 ? { x: L.x, z: L.z, r: Math.min(AWAY, 50 + this.unseen * 9) } : null; }
  /* can anybody in uniform see you? looked at five times a second */
  look(dt, me) {
    const w = this.w; if ((this.lookT = (this.lookT || 0) - dt) > 0) { if (!this.seen) this.unseen = (this.unseen || 0) + dt; return; } this.lookT = .2; const hid = !!(w.home || w.indoors?.H), low = w.trespass?.hidden, clear = (x, z) => (!low || Math.hypot(x - me.x, z - me.z) < 5) && sightline(w, x, z, me.x, me.z), night = (w.dark || 0) > .5 && !w.driving ? .65 : 1, far = eyes(w.life?.mood?.fame || 0);
    this.seen = !!this.stars && !hid && (!!this.fly?.over || this.officers.some(o => o.alive && !o.in && Math.hypot(o.who.x - me.x, o.who.z - me.z) < 62 * night * far && clear(o.who.x, o.who.z)) || this.units.some(u => u.state === 'respond' && !this.spent(u) && Math.hypot(u.x - me.x, u.z - me.z) < 95 * night * far && clear(u.x, u.z)));
    if (hid && w.home?.visit && this.stars && this.officers.some(o => o.in && o.alive && o.sees)) this.seen = true;
    if (hid && w.home?.visit && w.home.known && w.home.known < 150 && this.stars && !this.officers.some(o => o.in && o.alive)) { this.unseen = 0; this.last = { x: w.home.returnTo.x, z: w.home.returnTo.z }; return; }   /* somebody told them which house: they come to the door (household.js) */
    if (this.seen) { if ((this.unseen || 0) > LOST) w.say('They have seen you', 1800); this.unseen = 0; this.last = { x: me.x, z: me.z }; this.met = true; } else { const was = this.unseen || 0; this.unseen = was + .2; if (this.met && this.stars && was <= 4 && this.unseen > 4) w.say('They have lost sight of you · stay hidden', 2600); } if (!this.stars) { this.met = false; this.last = null; this.unseen = 0; }
  }
  /* the way round for an officer with something in between: along the path you took; null when they can come straight at you */
  way(o) { const w = this.w, T = this.t; if (w.home || w.driving) return null; if (T > (o.wayT || 0)) { o.wayT = T + .35; const x = o.who.x, z = o.who.z, open = (X, Z) => sightline(w, x, z, X, Z) && !w.cover?.between({ x, y: w.groundAt(x, z) + .7, z }, { x: X, y: w.groundAt(X, Z) + .7, z: Z }); o.way = open(w.walker.x, w.walker.z) ? null : this.trail.next(x, z, open); } return o.way && Math.hypot(o.way.x - o.who.x, o.way.z - o.who.z) > .4 ? o.way : null; }
  /* the car that is always somewhere about: one, on its rounds, lamps off. It comes from out of sight and goes on past; when something happens near it, it is the first one there */
  beat(dt, me) {
    const w = this.w; if ((this.beatT = (this.beatT ?? 14) - dt) > 0) return; this.beatT = 4; if (!w.region || w.home || this.quietDay || this.units.length || this.stars && !this.quiet || !this.stations.length) return;
    for (let i = 0; i < 6; i++) { const a = this.t * 2.3 + i * 1.05, n = w.graph.nearest(me.x + Math.cos(a) * 270, me.z + Math.sin(a) * 270, 90, true); if (!n || !n.edge.cls?.car || n.edge.len < 14) continue; const E = n.edge, q = { x: n.x, z: n.z, yaw: Math.atan2(E.b.x - E.a.x, E.b.z - E.a.z) }, d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 170 || this.shown(q, me) || corners(q.x, q.z, q.yaw).some(k => w.bi.inside(k[0], k[1])) || this.bodies(q).some(o => touch(q, o, 1))) continue;
      const u = this.dispatch({ x: q.x, z: q.z, name: 'Patrol' }); Object.assign(u, q, { state: 'beat', legs: 0, near: true }); this.stats.beats = (this.stats.beats || 0) + 1; this.beatT = 30; return; }
  }
  /* its rounds: past where you are, not to you, then on to somewhere else; once it is far behind it is gone */
  round(u, dt, me) {
    const w = this.w, d = Math.hypot(u.x - me.x, u.z - me.z); if (d > 460 || u.jam > 14 && !this.shown(u, me)) return this.remove(u);
    const K = this.bulletin.now, hunt = K && Math.hypot(me.x - K.x, me.z - K.z) < K.r + 60 ? K : null; if (hunt && u.hunt !== hunt) { u.hunt = hunt; u.legs = 0; u.path = []; u.plan = -9; }   /* a car is wanted here: go and look for it */
    if (!u.path.length || u.path.length === 1 && Math.hypot(u.path[0].x - u.x, u.path[0].z - u.z) < 8) { if (this.t - (u.plan || -9) < 1.2) return this.go(u, dt, 0); u.plan = this.t; const a = u.id * 2.4 + u.legs * 2.2, r = 60 + (u.legs * 67 + 67) % 170, to = hunt ? sweep(hunt, u.legs) : [me.x + Math.cos(a) * r, me.z + Math.sin(a) * r], n = (u.legs++, w.graph.nearest(to[0], to[1], 120, true)), way = n && w.graph.route({ x: u.x, z: u.z }, { x: n.x, z: n.z }, { maxNodes: 3000 }); if (way?.length > 1) { u.path = way.map(p => ({ x: p.x, z: p.z })); u.from = null; ahead(u, u.path); } }
    this.go(u, dt, this.quiet ? 9 : 11);
  }
  /* whoever is on their rounds close by takes the call */
  join(me) { const u = this.units.find(u => u.state === 'beat' && Math.hypot(u.x - me.x, u.z - me.z) < 420); if (!u) return false; u.state = 'respond'; u.near = true; u.plan = -9; return true; }
  /* a car whose officers are all down brings nobody: another one is sent */
  spent(u) { if (u.broke) return true; if (!u.met || !u.arrived) return false; const mine = this.officers.filter(o => o.u === u); if (mine.some(o => o.alive)) u.live = true; return !!u.live && !mine.some(o => o.alive); }
  /** a blue lamp, a sign and two parked patrol cars at every real station near the player */
  markers(me) {
    if (!this.loaded || this.t - (this.mt || -9) < 1) return; this.mt = this.t; const w = this.w; this.marks = this.marks || new Map();
    for (const s of this.stations) {
      const d = Math.hypot(s.x - me.x, s.z - me.z), has = this.marks.get(s);
      if (d < 900 && !has) { if (w.tilePending(s.x, s.z)) continue; const g = w.hospitals?.at({ k: 'amenity:police', x: s.x, z: s.z, name: s.name }) ? new THREE.Group() : this.stationMesh(s);   /* a station with a front door of its own needs no post in the ground */ this.g.add(g); this.marks.set(s, g); }
      else if (d > 1300 && has) { this.g.remove(has); has.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); this.marks.delete(s); }
      const g = this.marks.get(s); if (g) g.position.set(s.x - w.origin.x, w.heightAt(s.x, s.z), s.z - w.origin.z);
    }
  }
  stationMesh(s) {
    const g = new THREE.Group(), post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 7.5, 8), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6, metalness: 0.4 })), sign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 0.12), new THREE.MeshStandardMaterial({ color: 0x14339a, roughness: 0.5 })),
      band = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.14), new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.5 })), lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshBasicMaterial({ color: 0x4d8dff }));
    post.position.y = 3.75; sign.position.set(0, 6.3, 0); band.position.set(0, 6.3, 0); lamp.position.set(0, 7.75, 0); lamp.userData.lamp = true; g.add(post, sign, band, lamp);
    const yaw = (Math.abs(Math.round(s.x * 7 + s.z * 3)) % 4) * Math.PI / 2;
    for (let i = 0; i < 2; i++) { const c = this.mesh(i ? 'police' : 'policevan'); c.userData.parked = true; c.position.set(-5.5 + i * 3.2, 0, 5.5); c.rotation.y = yaw + Math.PI / 2 * 0; g.add(c); }
    return g;
  }
  hudStars() {
    if (this.w.shell) return;   // the shell draws them
    const w = this.w; if (!w.hud) return;
    if (!this.el) { const e = this.el = document.createElement('div'); e.className = 'gstars'; e.setAttribute('aria-live', 'polite');
      Object.assign(e.style, { position: 'fixed', top: 'calc(64px + env(safe-area-inset-top))', right: '14px', font: '700 20px system-ui,sans-serif', letterSpacing: '3px', color: '#fff', textShadow: '0 1px 6px rgba(0,0,0,.7)', pointerEvents: 'none', zIndex: 29 }); (document.getElementById('ui') || document.body).appendChild(e); }
    const k = this.stars + '/' + Math.ceil(this.heat * 4); if (k === this.hk) return; this.hk = k;
    this.el.style.display = this.stars ? '' : 'none'; this.el.textContent = '★'.repeat(this.stars) + '☆'.repeat(Math.max(0, 5 - this.stars));
    this.el.style.color = this.stars >= 3 ? '#ff6b6b' : '#ffe27a'; this.el.title = 'Wanted level';
  }
  /* two in every car. They get out one after the other, and only while there are fewer on their feet than the stars allow */
  spawnOfficers(u) { u.met = true; u.seats ??= 2; u.outT = Math.min(u.outT ?? .5, .5); }
  unload(u, dt) {
    if (!(u.seats > 0) || (u.outT -= dt) > 0 || !this.stars || afoot(this.officers) >= (RANK[this.stars]?.men || 0)) return; u.outT = GAP; const w = this.w, i = 2 - u.seats;
    const q = exits(u, i, (x, z) => !w.bi.resolve(x, z, .4, null).moved && !this.officers.some(o => o.alive && Math.hypot(o.who.x - x, o.who.z - z) < .7) && !this.units.some(o => o !== u && touch({ x, z, yaw: 0, l: .3, w: .3 }, o))); if (!q) return; u.seats--; this.post(q.x, q.z, u.yaw, i, u);
  }
  /* back to the car at a run, and in, before it moves off. Nobody is taken off the street while you can see them */
  board(u, dt, me) {
    let left = 0; u.boardT += dt; for (const o of [...this.officers]) { if (o.u !== u || o.in || !o.alive) continue; const dx = u.x - o.who.x, dz = u.z - o.who.z, d = Math.hypot(dx, dz) || 1; if (d < 2.7 || u.boardT > 9 || u.boardT > .4 && !this.shown(o.who, me)) { this.dismiss(o); u.seats = Math.min(2, (u.seats || 0) + 1); continue; } left++; o.ac.goal = { x: u.x, z: u.z, t: this.w.sim.time }; o.ac.faceTarget = o.ac.wantBlock = false; o.ac.sentry = () => { const I = o.ac.intent; I.walk = false; I.run = true; I.mx = dx / d; I.mz = dz / d; }; }
    if (!left) { u.boardT = 0; u.arrived = 0; u.plan = -9; }
  }
  /* one more officer on the street, at a place in region metres */
  post(x, z, yaw, i, u) { const w = this.w, ac = w.a.combat.add('brawler', x - w.origin.x, z - w.origin.z, yaw, { palette: { jacket: 0x14284b, pants: 0x0f1623, skin: i ? 0x8d5a3c : 0xb98363, hair: 0x15110d, trim: 0x0a0e18 } }); this.uniform(ac, i); if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; } const o = { ac, alive: true, u, who: this.badge(ac, i) }; this.officers.push(o); this.stats.officers++; return o; }
  uniform(ac, i) { dress(ac, { tall: 1 + i * .03, hat: 'cap', bag: null, hue: .0155 }); ac.noRespawn = true; ac.officer = true; ac.lookTag = 'law'; if (ac.face === undefined) same(ac, this.w.wardrobe, 'officer' + this.stats.officers, 'law'); ac.name = 'officer'; const hp = RANK[this.stars]?.hp; if (hp) ac.hp = ac.maxHp = hp; }
  badge(ac, i) { const o = this.w.origin; return { kind: 'ped', tier: 'near', foe: true, rig: ac, seed: i + 3, x: ac.pos.x + o.x, z: ac.pos.z + o.z, vest: this.stars >= 4 ? 3 : this.stars >= 3 ? 1 : 0 }; }
  /* no station anywhere near: a highway patrol comes along the road from out of sight */
  patrol(me) { const w = this.w, a = this.t * 1.7; for (let i = 0; i < 6; i++) { const n = w.graph.nearest(me.x + Math.cos(a + i) * 420, me.z + Math.sin(a + i) * 420, 160, true); if (n) return { x: n.x, z: n.z, name: 'Highway patrol' }; } return null; }
  /* you drove off: they get back in and come after you */
  recall(u) { if (u.boardT) return; u.boardT = .001; for (const o of this.officers) if (o.u === u && o.alive) { o.kind = null; o.gun = null; o.ac.weaponPose = null; o.ac.character.setGun(null); if (o.ac.brain) o.ac.brain.aggro = false; o.back = true; } }
  /* the stars decide whether they carry a gun in the hand, whatever they came with */
  arm(R) {
    const w = this.w; for (const o of this.officers) { if (o.held) continue; const want = R?.gun || null; if (o.ac.hp <= 0 || o.ac.state === 'dead') { if (o.gun && !o.dropped) { o.dropped = true; w.brawl.lay(o.kind === 'rifle' ? 'rifle' : 'pistol', o.ac.pos.x + w.origin.x, o.ac.pos.z + w.origin.z, 0, 8); o.ac.character.setGun(null); } continue; }
      if (o.back || want === (o.kind || null)) continue; o.kind = want; if (want) { o.gun = new Shooter(w, o.ac, want, true); o.gun.way0 = TEMPER[['steady', 'careful', this.stars > 2 ? 'hot' : 'steady', 'careful'][this.officers.indexOf(o) & 3]]; o.gun.t = 1.4 + Math.random(); } else { o.gun = null; o.ac.sentry = null; o.ac.weaponPose = null; o.ac.character.setGun(null); } }
  }
  /* two cars across the road ahead of you, once you are really moving */
  block(dt, R, me) {
    const w = this.w; this.blocks ||= []; for (const b of [...this.blocks]) { const d = Math.hypot(b.x - me.x, b.z - me.z); if (!this.stars || d > 320 || this.t - b.t > 70) { for (const c of b.cars) this.g.remove(c.m); this.blocks.splice(this.blocks.indexOf(b), 1); continue; } for (const c of b.cars) { c.m.position.set(c.x - w.origin.x, c.y, c.z - w.origin.z); const on = Math.floor(this.flash * 6) % 2 === 0; c.m.userData.r.material.color.setHex(on ? 0xff2a2a : 0x551111); c.m.userData.bl.material.color.setHex(on ? 0x111155 : 0x3a6bff); } if (d < 45 && !b.out) { b.out = { x: b.x, z: b.z, yaw: b.yaw }; this.spawnOfficers(b.out); } if (b.out) this.unload(b.out, dt); }
    if (!R?.block || !w.driving || Math.abs(w.car.speed) < 9 || this.blocks.length || this.t - (this.lastBlock || -99) < (this.stars > 3 ? 20 : 32)) return; this.lastBlock = this.t - 20; const c = w.car, n = w.graph.nearest(c.x + Math.sin(c.yaw) * 190, c.z + Math.cos(c.yaw) * 190, 40, true); if (!n || n.edge.r?.deck || n.edge.len < 12) return;
    const e = n.edge, yaw = Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z), wide = Math.min(4.2, (e.cls.w || 7) / 2), b = { x: n.x, z: n.z, yaw, t: this.t, cars: [] }; for (const s of [-1, 1]) { const x = n.x + Math.cos(yaw) * s * wide * .62, z = n.z - Math.sin(yaw) * s * wide * .62, m = this.mesh(s > 0 ? 'policevan' : 'police'), a = yaw + Math.PI / 2 + s * .22; m.rotation.y = a; this.g.add(m); b.cars.push({ x, z, y: w.groundAt(x, z), yaw: a, m, box: { c: [x, w.groundAt(x, z) + .8, z], h: [.98, .9, 2.35], q: [0, Math.sin(a / 2), 0, Math.cos(a / 2)] } }); } this.blocks.push(b); this.lastBlock = this.t;
  }
  /* could you be looking at it? */
  shown(u, me) { const d = Math.hypot(u.x - me.x, u.z - me.z); return d < 45 || d < 190 && (!this.w.sim.sight || this.w.sim.sight(u.x, u.z, d)); }
  boxes(x, z) { const l = []; for (const u of this.units) if (u.box && Math.abs(u.x - x) < 20 && Math.abs(u.z - z) < 20) l.push(u.box); for (const b of this.blocks || []) if (Math.abs(b.x - x) < 20 && Math.abs(b.z - z) < 20) for (const c of b.cars) l.push(c.box); return l; }
  /* the helicopter: circles you, lights you up at night and keeps you seen. It has fuel for ninety seconds, then it is away for a minute. */
  air(dt, R, me) {
    const w = this.w, F = this.fly; if (!F) { if (!R?.air || this.t - (this.landed || -99) < 60 || !w.tileAt(me.x, me.z)) return; const m = craftMesh('heli', 1), beam = new THREE.Mesh(new THREE.ConeGeometry(7, 1, 24, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: 0xdfe9ff, transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.name = 'beam'; this.g.add(m, beam); this.fly = { m, beam, a: 0, t: 0, x: me.x + 380, z: me.z + 260, y: w.heightAt(me.x, me.z) + 90, vx: 0, vz: 0, shot: 4 }; return; }
    F.t += dt; F.a += dt * .32; const leave = !R?.air || F.t > 90, tx = leave ? F.x + 60 : me.x + Math.cos(F.a) * 24, tz = leave ? F.z + 60 : me.z + Math.sin(F.a) * 24, ty = Math.max(w.heightAt(F.x, F.z), w.heightAt(me.x, me.z)) + (leave ? 110 : 40), k = 1 - Math.exp(-dt * .9), px = F.x, pz = F.z; let dx = tx - F.x, dz = tz - F.z; const L = Math.hypot(dx, dz), v = Math.min(46, L * .8) / (L || 1); F.vx += (dx * v - F.vx) * k; F.vz += (dz * v - F.vz) * k; F.x += F.vx * dt; F.z += F.vz * dt; F.y += (ty - F.y) * (1 - Math.exp(-dt * .7)); void px; void pz;
    const far = Math.hypot(F.x - me.x, F.z - me.z), inside = !!(w.home || w.indoors?.H); F.over = !leave && far < 90 && !inside; const sp = Math.hypot(F.vx, F.vz); F.m.position.set(F.x - w.origin.x, F.y, F.z - w.origin.z); if (sp > 2) { const y = Math.atan2(F.vx, F.vz); F.m.rotation.y += Math.atan2(Math.sin(y - F.m.rotation.y), Math.cos(y - F.m.rotation.y)) * Math.min(1, dt * 1.6); } F.m.rotation.x = Math.min(.22, sp * .006); F.m.userData.tick?.(dt, 1, 0, 0);
    const gy = w.groundAt(me.x, me.z), hx = me.x - F.x, hz = me.z - F.z, hy = F.y - gy; F.beam.visible = F.over && (w.dark || 0) > .25; if (F.beam.visible) { const len = Math.hypot(hx, hz, hy); F.beam.position.copy(F.m.position); F.beam.scale.set(1, len, 1); F.beam.quaternion.setFromUnitVectors(DOWN, TO.set(hx / len, -hy / len, hz / len)); }
    if (F.over && (F.shot -= dt) < 0) { F.shot = 3.2 + Math.random() * 2.4; const P = w.a.player, a = F.m.position.clone(), mv = w.driving ? Math.abs(w.car.speed) : Math.hypot(w.walker.vx || 0, w.walker.vz || 0), hit = P.alive && Math.random() < .42 * (1 - Math.min(.8, mv / 26)); for (let i = 0; i < 3; i++) { const q = new THREE.Vector3(me.x - w.origin.x + (hit ? 0 : 1.2 + Math.random() * 2), gy + (hit ? 1 : 0), me.z - w.origin.z + (hit ? 0 : Math.random() * 2 - 1)); w.brawl.tracer(a, q); if (!hit) w.brawl.spark(q.x, q.y + .1, q.z, 0xd8c8a0); } w.a.fx?.play?.('pistol', .35, a); if (hit) struck(w, 7); }
    if (leave && (far > 420 || F.t > 130)) { this.landed = this.t; this.ground(); }
  }
  ground() { const F = this.fly; if (!F) return; this.g.remove(F.m, F.beam); F.beam.geometry.dispose(); F.beam.material.dispose(); this.fly = null; }
  /* it is over: they put it away, walk back to the car and drive off. Whoever is out of sight or takes too long is simply gone */
  standDown(dt = 0) {
    const w = this.w, me = w.walker; for (const o of [...this.officers]) { if (o.in && w.indoors?.H && o.alive) continue; if (o.in || !o.alive) { if (o.in || (o.gone = (o.gone || 0) + dt) > 14) this.dismiss(o); continue; } const u = o.u && this.units.includes(o.u) ? o.u : null; if (o.kind) { o.kind = null; o.gun = null; o.ac.weaponPose = null; o.ac.character.setGun(null); } o.gone = (o.gone || 0) + dt; const to = u || { x: o.who.x * 2 - me.x, z: o.who.z * 2 - me.z }, dx = to.x - o.who.x, dz = to.z - o.who.z, d = Math.hypot(dx, dz) || 1; if (u) u.wait = this.t + .6; o.ac.goal = u ? { x: u.x, z: u.z, t: w.sim.time } : null;
      o.ac.faceTarget = false; if (o.ac.brain) o.ac.brain.aggro = false; o.ac.sentry = () => { const I = o.ac.intent; I.run = false; I.analog = I.walk = true; I.mx = dx / d; I.mz = dz / d; o.ac.wantBlock = false; }; const far = Math.hypot(o.who.x - me.x, o.who.z - me.z); if (u && d < 2.6 || o.gone > 16 || far > 60) this.dismiss(o); }
  }
  dismiss(o) { this.w.a.combat.remove(o.ac); this.officers.splice(this.officers.indexOf(o), 1); }
  remove(u) { this.g.remove(u.m); this.units.splice(this.units.indexOf(u), 1); }
  dispose() { this.calls.dispose(); this.ground(); if (this.off) this.off(); if (this.el) this.el.remove(); this.el = null; for (const o of [...this.officers]) this.dismiss(o); for (const u of [...this.units]) this.remove(u); this.w.group.remove(this.g); }
}
