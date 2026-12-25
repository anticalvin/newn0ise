// Things worth driving out for. Every patch of the country about three kilometres across may hide one: a shed with an old car under dust, a strongbox somebody buried, a small plane that never made it, a diamond claim nobody works.
// They are the same for everyone, stay where they are, and each can be emptied once. Nothing here is a real place or a real story. The choice of what lies where is pure; Finds puts it on the ground.
import * as THREE from 'three';
import { kit, h1 } from './stalls.js';
import { GOODS } from './goods.js';
import { fleetModel } from './traffic-models.js';
import { craftMesh } from './craftmodels.js';
import { inShadow } from './ground.js';
import { Oddities } from './oddities.js';

export const CELL = .03, SEEN = 420, NEAR = 700;
export const CLASSICS = ['karoogt', 'kewer', 'ouma'];
export const KINDS = { barn: ['An old shed', 'Look under the dust'], box: ['A strongbox', 'Try the strongbox'], plane: ['A light plane, long down', 'Search the plane'], claim: ['A diamond claim', 'Sift the gravel'], cache: ['A buried crate', 'Dig it up'] };
/* what a patch hides: null, or { kind, seed, lat, lon, id }. city: inside one of the three cities, where there are fewer and never a plane */
export function findIn(a, b, city = false) {
  const r = i => h1(a, b, 800 + i); if (r(0) > (city ? .34 : .62)) return null; const k = r(1), kind = city ? (k < .45 ? 'cache' : k < .8 ? 'box' : 'barn') : k < .3 ? 'barn' : k < .56 ? 'box' : k < .72 ? 'cache' : k < .86 ? 'plane' : 'claim';
  return { id: a + ',' + b, kind, seed: r(2), a, b, city };
}
/* spots to try inside the patch, in degrees, always in the same order */
export const spotOf = (f, i) => ({ lat: (f.a + .1 + .8 * h1(f.a, f.b, 820 + i)) * CELL, lon: (f.b + .1 + .8 * h1(f.a, f.b, 840 + i)) * CELL });
/* what is in it. A strongbox in the country is the best haul in the game; the car in a shed is worth more still to the right buyer. */
export function haul(f) {
  const s = f.seed, k = f.city ? .55 : 1, some = (...l) => l.filter(g => g && GOODS[g]);
  if (f.kind === 'box') return { cash: Math.round((9000 + s * s * 61000) * k / 100) * 100, goods: some('goldcoin', s > .4 && 'goldcoin', s > .7 && 'chain', s > .55 && 'stamps') };
  if (f.kind === 'cache') return { cash: Math.round((1500 + s * 7000) * k / 100) * 100, goods: some(s > .5 ? 'silver' : 'watch', s > .75 && 'painting', 'bottle') };
  if (f.kind === 'plane') return { cash: Math.round((4000 + s * 16000) / 100) * 100, goods: some('camera', 'goldcoin', s > .5 && 'atlas') };
  if (f.kind === 'claim') return { cash: 0, goods: some('rough', s > .6 && 'rough', s > .9 && 'rough') };
  return { cash: 0, goods: [], car: CLASSICS[Math.floor(s * 997) % CLASSICS.length], colour: [0x7d1f1c, 0x2f4d3c, 0xd9c9a0, 0x274a6e, 0xc8741f, 0xe6e2d6][Math.floor(s * 9973) % 6] };
}

let mat = null; const G = {};
function shape(kind) {
  if (G[kind]) return G[kind]; const k = kit(), RUST = 0x8a5a3c, TIN = 0x9a9890, WOOD = 0x6b5138;
  if (kind === 'barn') {
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) k.box(s * 2.6, 1.25, -2.9 + i * 1.16, .07, 2.5, 1.12, i % 3 === 1 ? RUST : TIN, 0, 0); for (const z of [-3.4, 0, 3.4]) k.box(s * 2.5, 1.35, z, .14, 2.7, .14, WOOD); }
    for (let i = 0; i < 5; i++) k.box(-2.1 + i * 1.05, 1.3, -3.45, 1.02, 2.6, .07, i % 2 ? TIN : RUST); for (const s of [-1, 1]) k.box(s * 1.42, 3.02, 0, 3.05, .07, 7.5, s > 0 ? TIN : RUST, 0, 0); k.box(0, 2.72, 3.4, 5.2, .16, .16, WOOD); k.box(-1.95, 1.2, 3.75, 1.2, 2.3, .08, WOOD, 0, .5); k.box(2.05, .3, -2.7, .7, .6, .7, WOOD); k.cyl(1.9, .45, -1.4, .29, .88, 0x35506a);
    for (const s of [-1, 1]) k.box(s * 2.58, 2.76, 0, .1, .5, 7, WOOD);
  } else if (kind === 'box') { k.box(0, .3, 0, .95, .62, .66, 0x2e3a36); k.box(0, .64, 0, 1, .07, .7, 0x26302c); k.box(0, .34, .345, .2, .2, .04, 0xc2a14a); for (const s of [-1, 1]) k.box(s * .36, .33, .34, .06, .56, .03, 0x55605a); for (let i = 0; i < 7; i++) k.ball(Math.cos(i * .9) * 1.05, .08, Math.sin(i * .9) * .85, .24, i % 2 ? 0x8a7a5c : 0x9a8b6c); k.box(1.15, .55, -.5, .05, 1.3, .05, WOOD, 0, 0); k.box(1.15, 1.12, -.5, .5, .24, .04, WOOD); }
  else if (kind === 'cache') { k.box(0, .12, 0, 1.1, .3, .75, WOOD, .06, .2); k.box(0, .29, 0, 1.12, .05, .78, 0x7d6345, .06, .2); for (let i = 0; i < 9; i++) k.ball(Math.cos(i * .7) * 1.1, .05, Math.sin(i * .7) * .95, .28, 0x8d7750); k.box(.9, .55, .6, .05, 1.15, .05, 0x8b6a43, .25); k.box(.9, .06, .72, .22, .28, .03, 0x5d6266, .25); }
  else if (kind === 'claim') { for (let i = 0; i < 16; i++) k.ball(Math.cos(i * 1.9) * (1.3 + i % 4 * .5), .16, Math.sin(i * 1.9) * (1.2 + i % 3 * .55), .4 + i % 3 * .16, [0x9a8262, 0xa08c70, 0x86725a][i % 3]); for (const s of [-1, 1]) for (const z of [-.6, .6]) k.box(s * .55, .55, z, .06, 1.1, .06, WOOD); k.box(0, 1.08, 0, 1.3, .1, 1.35, 0x7b6040, .16); k.box(0, 1.16, 0, 1.1, .03, 1.15, 0x4a4c4c, .16); k.cyl(1.7, .3, .5, .28, .55, 0x3d5a6b); for (const [x, z] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) k.box(x, .5, z, .07, 1, .07, 0xe8e2d2); }
  return G[kind] = k.done();
}

export class Finds {
  constructor(life) { this.l = life; this.w = life.w; this.on = new Map(); this.t = 0; this.group = new THREE.Group(); this.group.name = 'finds'; life.group.add(this.group); this.odd = new Oddities(this); }
  get me() { return this.l.data.me.finds ||= {}; }
  get count() { return Object.values(this.me).filter(v => v === 1).length; }
  solid(kind, x, y, z, yaw) { const box = (a, b, hw, hd, hh) => ({ c: [x + Math.cos(yaw) * a + Math.sin(yaw) * b, y + hh, z - Math.sin(yaw) * a + Math.cos(yaw) * b], h: [hw, hh, hd], q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] }); return kind === 'barn' ? [box(-2.6, 0, .12, 3.5, 1.35), box(2.6, 0, .12, 3.5, 1.35), box(0, -3.45, 2.6, .12, 1.3)] : kind === 'plane' ? [box(0, 0, .7, 3.2, .9)] : kind === 'claim' ? [box(0, 0, .6, .65, .55)] : [box(0, 0, .5, .36, .32)]; }
  /* level enough, dry, off the road and clear of walls and bushes */
  good(x, z, r) { const w = this.w, F = this.l.fauna; let lo = 1e9, hi = -1e9; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { if (!F.free(x + a, z + b) || w.freshAt(x + a, z + b) !== null) return false; const h = w.heightAt(x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < .16 * r + .35 && !w.graph.nearest(x, z, r + 7, true); }
  build(f) {
    const w = this.w; f.tries = (f.tries || 0) + 1; for (let i = 0; i < 10; i++) { const s = spotOf(f, i), p = w.frame.toLocal(s.lat, s.lon); if (w.tilePending(p.x, p.z) || !this.good(p.x, p.z, f.kind === 'barn' || f.kind === 'plane' ? 5 : 2.6)) continue; const yaw = f.seed * 6.283, y = Math.min(...[[0, 0], [2.4, 3], [-2.4, 3], [2.4, -3], [-2.4, -3]].map(([a, b]) => w.heightAt(p.x + a, p.z + b))) - .04; Object.assign(f, p, { y, yaw, lat: s.lat, lon: s.lon }); break; }
    if (f.x === undefined) return false; mat ||= inShadow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .08, side: THREE.DoubleSide })); const g = f.g = new THREE.Group(); g.rotation.y = f.yaw;
    if (f.kind === 'plane') { const m = craftMesh('trainer', Math.floor(f.seed * 5)); m.rotation.set(.1, 0, .2); m.position.y = -.35; g.add(m); } else { const m = new THREE.Mesh(shape(f.kind), mat); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (f.kind === 'barn' && !this.me[f.id]) { const q = haul(f), M = fleetModel(q.car), c = new THREE.InstancedMesh(M.geometry, M.material, 1); c.setMatrixAt(0, new THREE.Matrix4()); c.setColorAt(0, new THREE.Color(q.colour).lerp(new THREE.Color(0x9b8c70), .35)); c.castShadow = true; c.position.y = .06; c.name = 'classic'; g.add(c); f.car = c; }
    f.boxes = this.solid(f.kind, f.x, f.y, f.z, f.yaw); this.group.add(g); return true;
  }
  drop(f) { f.g?.removeFromParent(); f.car?.dispose(); f.g = f.car = null; f.x = undefined; f.boxes = null; }
  clear() { for (const f of this.on.values()) this.drop(f); this.on.clear(); this.t = 0; this.odd.clear(); }
  update(dt) {
    this.odd.update(dt); const w = this.w; for (const f of this.on.values()) if (f.g) f.g.position.set(f.x - w.origin.x, f.y, f.z - w.origin.z); if ((this.t -= dt) > 0 || w.home || !w.ready) return; this.t = 1.5; const me = w.focus(), ll = w.frame.toLatLon(me.x, me.z), A = Math.floor(ll.lat / CELL), B = Math.floor(ll.lon / CELL);
    for (let a = A - 1; a <= A + 1; a++) for (let b = B - 1; b <= B + 1; b++) { const id = a + ',' + b; if (this.on.has(id)) continue; const f = findIn(a, b, !!w.regionKey); if (f) this.on.set(id, f); }
    for (const [id, f] of this.on) { if (Math.abs(f.a - A) > 2 || Math.abs(f.b - B) > 2) { this.drop(f); this.on.delete(id); continue; } if (f.g) { if (Math.hypot(f.x - me.x, f.z - me.z) > NEAR + 250) { this.drop(f); } continue; } if ((f.tries || 0) > 12) continue; const s = spotOf(f, 0), p = w.frame.toLocal(s.lat, s.lon); if (Math.hypot(p.x - me.x, p.z - me.z) < 2300 && this.within(f, me)) this.build(f); }
  }
  /* only when one of its spots is close enough to have its ground loaded */
  within(f, me) { for (let i = 0; i < 10; i++) { const s = spotOf(f, i), p = this.w.frame.toLocal(s.lat, s.lon); if (Math.hypot(p.x - me.x, p.z - me.z) < NEAR) return true; } return false; }
  boxes(x, z) { const l = []; for (const f of this.on.values()) if (f.boxes && Math.abs(f.x - x) < 12 && Math.abs(f.z - z) < 12) l.push(...f.boxes); return l; }
  aim() { const w = this.w, me = w.walker; if (w.driving || w.home || me.swimming) return null; const odd = this.odd.aim(); if (odd) return odd; for (const f of this.on.values()) { if (!f.g || this.me[f.id]) continue; const r = f.kind === 'barn' ? 5.2 : f.kind === 'plane' ? 4.6 : 2.6; if (Math.hypot(f.x - me.x, f.z - me.z) < r) return { kind: 'find', f, text: KINDS[f.kind][1] }; } return null; }
  use(f) {
    if (f.odd) return this.odd.use(f); const w = this.w; if (f.kind === 'box') return w.law.theft.dial({ seed: Math.floor(f.seed * 1e6), title: 'The strongbox', x: f.x, z: f.z, y: f.y, slip() {}, win: () => this.win(f) });
    if (f.kind === 'barn') return w.law.theft.pick({ x: f.x, y: f.y, z: f.z, lock: 'shed', title: 'A seized door', win: () => this.win(f), lose: () => w.say('It will not budge. Try again', 2400) }); this.win(f);
  }
  win(f) {
    const w = this.w, q = haul(f), D = this.l.daily; this.me[f.id] = 1; if (q.cash) this.l.pay(q.cash); const got = q.goods.filter(g => D.goods.add(g, { by: 'found', cond: 3, place: KINDS[f.kind][0] }));
    if (q.car) { f.car?.removeFromParent(); f.car = null; const s = Math.sin(f.yaw), c = Math.cos(f.yaw); w.law.theft.enter({ x: f.x + s * 6.6, z: f.z + c * 6.6, y: f.y, yaw: f.yaw, vc: q.car, colour: q.colour, q: true, mine: true }); w.car.taken = w.car.off = false; }
    this.l.event = 'find:' + f.kind; this.l.save(); w.a.hap?.(); const names = got.map(g => GOODS[g][0].toLowerCase()); w.shell.card(q.car ? w.car.cls.name : KINDS[f.kind][0], (q.car ? 'It started. Yours, papers and all · a mechanic pays well for it' : [q.cash && 'R ' + q.cash.toLocaleString('en-ZA').replace(/,/g, ' '), ...names].filter(Boolean).join(', ')) + ' · find ' + this.count, true);
  }
  /* somebody tells you about one: the nearest you have not emptied, put on the map. Returns it, or null. */
  tip() { const w = this.w, me = w.walker; let best = null, bd = 1e9; const ll = w.latLon(), A = Math.floor(ll.lat / CELL), B = Math.floor(ll.lon / CELL); for (let a = A - 4; a <= A + 4; a++) for (let b = B - 4; b <= B + 4; b++) { const id = a + ',' + b; if (this.me[id]) continue; const f = this.on.get(id) || findIn(a, b, !!w.regionKey); if (!f) continue; const s = f.lat ? f : spotOf(f, 0), p = w.frame.toLocal(s.lat, s.lon), d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd && (f.x !== undefined || d > 900)) { bd = d; best = { f, lat: s.lat, lon: s.lon, d }; } } return best; }
  /* on the small map: a question mark once you are close, a dot when it is empty */
  marks(at, c) { const me = this.w.focus(); for (const f of this.on.values()) if (f.g && !this.me[f.id] && Math.hypot(f.x - me.x, f.z - me.z) < SEEN) at(f.x, f.z, () => { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.fillStyle = '#1b1c1e'; c.font = '800 16px system-ui'; c.textAlign = 'center'; c.fillText('?', 0, 5.6); }); }
}
