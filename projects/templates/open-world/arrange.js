// Move your own furniture. In a house you own: look at a piece, pick it up, walk it round the room, turn it, put it down where it fits, put it away, or buy another. It stays the way you left it.
// What changed is kept on the deed as plain JSON: set['0/3'] = [x, z, yaw] moved, 0 put away; add = [{ l, k, x, z, a, t }] bought. The rules are pure (tools/arrange-test.mjs); no piece may stand in a door, a wall, the stairs or another piece.
import * as THREE from 'three';
import { THINGS, reach } from './insides.js';
import { Room } from './homes.js';
import { toHome, toWorld } from './homeplan.js';

export const PRICE = { bed: 4200, single: 2300, night: 600, wardrobe: 2600, dresser: 1900, sofa: 3900, chair: 1200, tv: 5400, books: 1400, desk: 1800, counter: 3200, fridge: 4800, bath: 3600, basin: 900, shower: 3400, washer: 3900, plant: 260, side: 1100, drums: 4400, guitars: 3800, easel: 700, weights: 2400, bike: 2200, trophies: 1500, tank: 2100, sewing: 1700, bar: 3300, records: 1900, arcade: 6200, pool: 7800, piano: 8900, bench: 800 };
export const NAME = { bed: 'Double bed', single: 'Single bed', night: 'Bedside table', wardrobe: 'Wardrobe', dresser: 'Dresser', sofa: 'Sofa', chair: 'Armchair', tv: 'Television', books: 'Bookcase', desk: 'Desk', counter: 'Kitchen counter', fridge: 'Fridge', bath: 'Bath', basin: 'Basin', shower: 'Shower', washer: 'Washing machine', plant: 'Pot plant', side: 'Sideboard', drums: 'Drum kit', guitars: 'Guitars', easel: 'Easel', weights: 'Weights', bike: 'Exercise bike', trophies: 'Trophy case', tank: 'Fish tank', sewing: 'Sewing table', bar: 'Home bar', records: 'Record player', arcade: 'Arcade machine', pool: 'Pool table', piano: 'Piano', bench: 'Bench' };
const PAGES = [['Living room', ['sofa', 'chair', 'tv', 'side', 'books', 'plant', 'tank', 'records']], ['Bedroom', ['bed', 'single', 'night', 'wardrobe', 'dresser', 'desk']], ['Kitchen and bath', ['counter', 'fridge', 'washer', 'bath', 'basin', 'shower']], ['For fun', ['piano', 'drums', 'guitars', 'pool', 'arcade', 'bar', 'weights', 'bike', 'easel', 'sewing', 'trophies', 'bench']]];
const TURN = Math.PI / 12, clean = v => Math.round(v * 1000) / 1000;

/* half width and half depth of a piece standing at this angle, as a box along the walls */
export function box(T, yaw = T.yaw) { const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)); return [(T.w * c + T.d * s) / 2, (T.w * s + T.d * c) / 2]; }
/* its own entry in the list of solid boxes */
const entry = (P, T) => P.solid.findIndex(q => q[4] === 1 && Math.abs(q[0] - T.x) < 1e-3 && Math.abs(q[1] - T.z) < 1e-3);
export function move(P, T, x, z, yaw) { const i = entry(P, T); if (i >= 0) P.solid.splice(i, 1); T.x = x; T.z = z; T.yaw = yaw; const [a, b] = box(T); P.solid.push([x, z, a, b, 1]); }
export function away(P, T) { const i = entry(P, T); if (i >= 0) P.solid.splice(i, 1); T.gone = true; }
/* the saved changes put onto a fresh floor plan, before anything is drawn. level: which storey */
export function apply(P, deed, level) {
  for (const [k, v] of Object.entries(deed?.set || {})) { const [l, n] = k.split('/').map(Number), T = l === level && P.things[n]; if (!T) continue; if (!v) away(P, T); else if (v.every(Number.isFinite)) move(P, T, ...v); }
  (deed?.add || []).forEach((q, i) => { const S = q && THINGS[q.k]; if (!S || q.l !== level || !PRICE[q.k]) return; const T = { k: q.k, x: q.x, z: q.z, yaw: q.a, w: S[0], d: S[1], h: S[2], room: 'own', tone: q.t || .5, own: i }; P.things.push(T); const [a, b] = box(T); P.solid.push([T.x, T.z, a, b, 1]); });
  return P;
}
/* may it stand here: inside the walls, touching nothing, no doorway shut, and you can still get from where you stand to every room. at: [x, z] of you */
export function fits(P, W, D, T, x, z, yaw, at = null) {
  const [a, b] = box(T, yaw), e = .015; if (Math.abs(x) + a > W / 2 - .02 || Math.abs(z) + b > D / 2 - .02) return false;
  for (const q of P.solid) if (q[4] !== 2 && Math.abs(q[0] - x) < q[2] + a - e && Math.abs(q[1] - z) < q[3] + b - e) return false;
  for (const g of P.doors || []) { const r = (g.w || .9) / 2 + .1; if (Math.abs(g.x - x) < a + (g.along === false ? .55 : r) && Math.abs(g.z - z) < b + (g.along === false ? r : .55)) return false; }
  if (P.stair) { const S = P.stair; if (x + a > S.x0 - .1 && x - a < S.x1 + .1 && z + b > S.lo - .8 && z - b < S.hi + .8) return false; }
  if (at) { if (Math.abs(at[0] - x) < a + .2 && Math.abs(at[1] - z) < b + .2) return false; const can = reach({ ...P, solid: [...P.solid, [x, z, a, b, 1]] }, W, D, ...at); for (const r of P.rooms) { if (r.x1 - r.x0 < 1.2 || r.z1 - r.z0 < 1.2) continue; let ok = false; for (let i = 1; i < 6 && !ok; i++) for (let j = 1; j < 6 && !ok; j++) ok = can(r.x0 + (r.x1 - r.x0) * i / 6, r.z0 + (r.z1 - r.z0) * j / 6, .3); if (!ok) return false; } }
  return true;
}
/* with its back to a wall when it is close to one: [x, z, yaw] */
export function snap(P, W, D, T, x, z, yaw, near = .38) {
  const turn = Math.round(yaw / TURN) * TURN, square = Math.abs(Math.sin(turn * 2)) < .02; if (!square) return [x, z, turn]; const [a, b] = box(T, turn); let bx = null, bz = null, dx = near, dz = near;
  const X = (e, s) => { const v = e + s * (a + .02), d = Math.abs(v - x); if (d < dx) { dx = d; bx = v; } }, Z = (e, s) => { const v = e + s * (b + .02), d = Math.abs(v - z); if (d < dz) { dz = d; bz = v; } };
  X(-W / 2 + .02, 1); X(W / 2 - .02, -1); Z(-D / 2 + .02, 1); Z(D / 2 - .02, -1); for (const q of P.solid) { if (q[4]) continue; if (Math.abs(q[1] - z) < q[3] + b) { X(q[0] + q[2], 1); X(q[0] - q[2], -1); } if (Math.abs(q[0] - x) < q[2] + a) { Z(q[1] + q[3], 1); Z(q[1] - q[3], -1); } }
  return [bx ?? x, bz ?? z, turn];
}

export class Arrange {
  constructor(deeds) { this.d = deeds; this.w = deeds.w; this.on = false; this.held = null; this.pick = null; this.t = 0; globalThis.addEventListener?.('keydown', e => this.key(e), true); }
  get i() { return this.d.i; }
  get H() { return this.i.H; }
  get can() { const H = this.H; return !!H && this.w.home === H && this.d.owns(H.I) && !this.i.busy; }
  deed() { const k = this.d.key(this.H.I); return this.d.list.find(q => q.k === k); }
  start() { if (!this.can) return false; const w = this.w; if (w.life.haul.on) { w.say('Put down what you are carrying first', 2200); return false; } w.brawl.holster?.(); w.sitting?.stand?.(); this.on = true; w.a.hap?.(); w.life.event = 'home:arrange'; this.show(); return true; }
  stop() { if (!this.on) return; if (this.held) this.back(); this.on = false; this.mark?.removeFromParent(); this.pick = null; if (this.bar) this.bar.hidden = true; this.w.life.save(); }
  toggle() { return this.on ? this.stop() : this.start(); }
  /* E, R, X, C or the four buttons of the pad */
  key(e) {
    if (!this.w.active || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || this.w.play.panel || this.w.shell.paused || this.w.a.phone?.open) return; const k = e.key.toLowerCase();
    if (k === 'b' && this.can) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.toggle(); return; } if (!this.on) return;
    const v = { e: 'use', enter: 'use', r: 'turn', '[': 'left', ']': 'turn', x: 'away', delete: 'away', c: 'shop', escape: 'back' }[k]; if (!v) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat || v === 'turn' || v === 'left') this.do(v);
  }
  do(v) {
    const w = this.w; if (!this.on) return; w.a.hap?.(); if (v === 'back') return this.held ? this.back() : this.stop(); if (v === 'shop') return this.held ? null : this.shop();
    if (v === 'turn' || v === 'left') { if (this.held) this.held.yaw += v === 'turn' ? TURN * 3 : -TURN; return; }
    if (v === 'use') { if (this.held) return this.place(); if (this.pick) this.lift(this.pick); return; }
    if (v === 'away') { const T = this.held?.T || this.pick; if (!T) return; if (this.held) this.drop(); const D = this.deed(), new1 = T.own !== undefined; if (new1) { const q = D.add[T.own]; D.add.splice(T.own, 1); if (q) w.life.pay(Math.round(PRICE[q.k] / 2)); } else (D.set ||= {})[T.key] = 0; this.again(); w.say(new1 ? 'Sold for half' : 'Put away. C brings back everything you put away', 2400); }
  }
  /* every piece of this storey with the name it is saved under */
  list() { const H = this.H, l = H.plans.length > 1 ? this.i.L : H.level, P = H.plans[this.i.L]; P.things.forEach((T, n) => { if (T.own === undefined) T.key = l + '/' + n; }); return { P, l, all: P.things.filter(T => !T.gone && T.w && T.k !== 'art') }; }
  aim() { const w = this.w, H = this.H, c = w.a.cam, [u, v] = toHome(H, w.walker.x, w.walker.z), y = c.yaw + Math.PI - H.yaw; return { u, v, s: Math.sin(y), c: Math.cos(y), far: Math.max(1.1, Math.min(3.2, 1.55 / Math.tan(Math.max(.3, c.pitch + .32)))) }; }
  lift(T) { const { P } = this.list(), i = entry(P, T); this.held = { T, yaw: T.yaw, was: [T.x, T.z, T.yaw], hidden: i >= 0 ? P.solid.splice(i, 1)[0] : null, P }; this.ghost(T); T.gone = true; this.redraw(); this.w.a.fx?.play?.('thud', .25); }
  /* the piece itself, see-through, on its own */
  ghost(T) { this.clearGhost(); const R = this.model = new Room(this.i.kit, 'ghost'), S = { ...T, x: 0, z: 0, yaw: 0, gone: false }; if (!this.i.model(R, S, THINGS[T.k]?.[0])) R.box(0, T.h / 2, 0, T.w, T.h, T.d, 0xd8d2c4); R.finish(null, null); R.g.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = .72; } }); this.H.group.add(R.g); }
  clearGhost() { this.model?.dispose(); this.model = null; }
  drop() { const h = this.held; if (!h) return; h.T.gone = false; if (h.hidden) h.P.solid.push(h.hidden); this.held = null; this.clearGhost(); }
  back() { const h = this.held; if (!h) return; this.drop(); if (h.fresh) { this.w.life.pay(PRICE[h.T.k]); this.w.say('Money back', 1400); } else this.redraw(); }
  place() {
    const h = this.held, w = this.w; if (!h.ok) { w.a.fx?.play?.('click', .4); return w.say('It does not fit there', 1500); } const D = this.deed(), at = h.at.map(clean); if (h.fresh) (D.add ||= []).push({ l: this.list().l, k: h.T.k, x: at[0], z: at[1], a: at[2], t: clean(h.T.tone) }); else if (h.T.own !== undefined) Object.assign(D.add[h.T.own], { x: at[0], z: at[1], a: at[2] }); else (D.set ||= {})[h.T.key] = at;
    this.drop(); w.a.fx?.play?.('thud', .5); this.again(); w.life.save();
  }
  again() { this.pick = null; this.i.again(); this.w.life.save(); }
  /* only the picture: the plan is already what it should be */
  redraw() { this.i.repaint?.(); }
  shop() { const D = this.deed(), gone = Object.values(D.set || {}).some(v => !v); this.w.shell.talk('Furniture', 'Delivered now', 'It comes in one piece and nobody has to read the instructions.', [...PAGES.map(([n], i) => ['life:in:own:shelf' + i, n]), ...(gone ? [['life:in:own:restore', 'Bring back what I put away']] : []), ['close', 'Nothing today']], this.H.name); }
  shelf(i) { const p = PAGES[i]; if (p) this.w.shell.talk('Furniture', p[0], 'Half the price back if you change your mind.', [...p[1].map(k => ['life:in:own:get-' + k, NAME[k], 'R ' + PRICE[k]]), ['life:in:own:shop', 'Back']], this.H.name); }
  use(k) {
    if (k === 'arrange') { this.start(); return true; } if (k === 'shop') { this.start(); this.shop(); return true; } if (k.startsWith('shelf')) { this.shelf(+k.slice(5)); return true; } if (k === 'restore') { const D = this.deed(); for (const q in D.set || {}) if (!D.set[q]) delete D.set[q]; this.w.play.close(); this.again(); return true; }
    if (k.startsWith('get-')) { const n = k.slice(4), S = THINGS[n]; if (!S || !PRICE[n]) return true; this.w.play.close(); const D = this.deed(); if ((D.add || []).length >= 60) { this.w.say('The house is full', 2000); return true; } if (!this.w.life.daily.spend(PRICE[n])) return true; if (!this.on) this.start(); const T = { k: n, x: 0, z: 0, yaw: 0, w: S[0], d: S[1], h: S[2], room: 'own', tone: Math.random() }; this.held = { T, yaw: Math.round((this.w.a.cam.yaw - this.H.yaw) / (Math.PI / 2)) * Math.PI / 2, fresh: true, P: this.list().P }; this.ghost(T); return true; } return false;
  }
  update(dt) {
    if (!this.on) return; if (!this.can || this.w.ko?.down) { if (!this.H) { this.held = null; this.model = null; this.on = false; if (this.bar) this.bar.hidden = true; this.mark = null; return; } return this.stop(); }
    const { P, all } = this.list(), F = this.H.I.F, A = this.aim(), storey = this.i.L * 2.9, y = (this.w.walker.y - this.H.base) > 1.4 ? this.H.plans.length > 1 ? this.i.floor(this.w.walker.x, this.w.walker.z) - this.H.base : storey : 0; this.t += dt; const h = this.held;
    if (h) { const T = h.T, [a, b] = box(T, h.yaw), r = Math.max(A.far, .5 + Math.min(a, b) + .25), q = snap(P, F.w, F.d, T, A.u + A.s * r, A.v + A.c * r, h.yaw); h.at = q; const k = q.map(v => v.toFixed(2)).join(); if (k !== h.k) { h.k = k; h.ok = fits(P, F.w, F.d, T, ...q, [A.u, A.v]); } this.model?.g.position.set(q[0], y, q[1]); if (this.model) this.model.g.rotation.y = q[2]; this.outline(T, ...q, y, h.ok ? 0xffffff : 0xd0543c); }
    else { let best = null, bs = .55; for (const T of all) { const dx = T.x - A.u, dz = T.z - A.v, d = Math.hypot(dx, dz), al = dx * A.s + dz * A.c; if (d > 3.6 || al < .1) continue; const off = Math.abs(dx * A.c - dz * A.s) / Math.max(.4, Math.max(T.w, T.d) / 2 + .2), s = 1.3 - off * .6 - d * .16; if (s > bs) { bs = s; best = T; } } this.pick = best; if (best) this.outline(best, best.x, best.z, best.yaw, y, 0xffffff); else if (this.mark) this.mark.visible = false; }
    this.show();
  }
  outline(T, x, z, yaw, y, col) { if (!this.mark) { this.mark = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ transparent: true, opacity: .85 })); } const m = this.mark; if (m.parent !== this.H.group) this.H.group.add(m); m.visible = true; m.material.color.setHex(col); m.scale.set(T.w + .05, T.h + .05, T.d + .05); m.position.set(x, y + T.h / 2 + .03, z); m.rotation.y = yaw; }
  show() {
    if (!this.bar) { const e = this.bar = document.createElement('div'); e.className = 'z-glass'; e.setAttribute('role', 'status'); Object.assign(e.style, { position: 'absolute', left: '50%', bottom: 'calc(26px + env(safe-area-inset-bottom))', transform: 'translateX(-50%)', padding: '10px 16px', borderRadius: '16px', font: '600 13px/1.5 var(--f-ui,system-ui)', whiteSpace: 'nowrap', pointerEvents: 'none' }); this.w.shell.el?.append(e); }
    const L = this.w.a.input.geoLabels(), pad = this.w.a.input.pad?.active, k = pad ? { use: L.jump, turn: L.use, away: L.secondary, shop: L.right, back: L.cancel } : { use: 'E', turn: 'R', away: 'X', shop: 'C', back: 'Esc' }, T = this.held?.T || this.pick, n = T ? NAME[T.k] || 'This' : '', s = this.held ? `${n}   ${k.use} put down   ${k.turn} turn   ${k.away} ${T.own !== undefined || this.held.fresh ? 'sell' : 'put away'}   ${k.back} never mind` : T ? `${n}   ${k.use} pick up   ${k.away} ${T.own !== undefined ? 'sell' : 'put away'}   ${k.shop} buy   ${k.back} done` : `Look at a piece of furniture   ${k.shop} buy   ${k.back} done`; this.bar.hidden = !!this.w.play.panel; if (s !== this.last) { this.last = s; this.bar.textContent = s; this.bar.style.whiteSpace = 'pre'; }
  }
}
