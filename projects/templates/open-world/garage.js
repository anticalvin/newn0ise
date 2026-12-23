// Spray shops: a real drive-in room beside the street. The roller door goes up as you come, you drive in, and the bench opens: colour, finish, wrap, wheels, glass and panel beating, on whatever car you are in.
import * as THREE from 'three';
import { kit, sign } from './stalls.js';
import { COLOURS, FINISH, GLASS, PARTS, RIMS, WRAP, applyStyle, clean, mend, price } from './style.js';

export const GHALF = [4, 5.6], GNAMES = ['Kwela Spray & Panel', 'Second Coat', 'Bay Nine Customs', 'Oxide Bodyworks'], DOOR = { w: 2.3, h: 3.35, z: 5.45 };
/* [x, z, half width, half depth, half height, middle height] */
export const GSOLID = [[-3.9, 0, .1, 5.6, 2, 2], [3.9, 0, .1, 5.6, 2, 2], [0, -5.5, 4, .1, 2, 2], [-3.15, 5.45, .85, .12, 2, 2], [3.15, 5.45, .85, .12, 2, 2], [-3.35, -3.6, .4, 1.3, .5, .5], [3.45, -4.4, .3, .8, .9, .9]], GDOOR = [0, 5.45, 2.3, .08, 1.7, 1.7];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), hex = n => '#' + n.toString(16).padStart(6, '0'), num = n => Math.round(n).toLocaleString('en-ZA');
let G = null; function parts() {
  if (G) return G; const [W, D] = GHALF, wall = 0xcfcabd, dado = 0x355a5e, dark = 0x24282c, steel = 0x8d9497, inn = 0xe7e4da;
  const low = kit(); low.box(0, -.75, 0, W * 2, 1.5, D * 2, 0x86837b); low.box(0, .006, 0, W * 2 - .3, .012, D * 2 - .3, 0x77766f); low.box(0, -.3, D + 1.5, 4.9, .6, 3.2, 0x8a877f);
  for (const s of [-1, 1]) { low.box(s * 3.95, 2, 0, .1, 4, D * 2, wall); low.box(s * 3.85, 2, 0, .1, 4, D * 2 - .1, inn); low.box(s * 3.795, .55, 0, .012, 1.1, D * 2 - .2, dado); low.box(s * 1.5, .016, -.2, .1, .006, 7.4, 0xd8b04a); }
  low.box(0, 2, -5.55, W * 2, 4, .1, wall); low.box(0, 2, -5.45, W * 2 - .2, 4, .1, inn); low.box(0, .55, -5.395, W * 2 - .3, 1.1, .012, dado); for (const z of [-3.9, 3.5]) low.box(0, .016, z, 3.1, .006, .1, 0xd8b04a);
  low.box(-3.35, .92, -3.6, .8, .07, 2.6, 0x7b5a3a); for (const z of [-4.8, -2.4]) low.box(-3.35, .45, z, .7, .9, .08, dark); for (let i = 0; i < 9; i++) { const c = Object.values(COLOURS)[i * 2 + 1][1]; low.cyl(-3.5 + (i % 2) * .26, 1.07, -4.7 + i * .27, .09, .22, 0xb9bcbd, 0, 12); low.cyl(-3.5 + (i % 2) * .26, 1.185, -4.7 + i * .27, .083, .012, c, 0, 12); }
  low.box(3.45, .9, -4.4, .6, 1.8, 1.6, 0x9c2f22); for (let i = 0; i < 5; i++) { low.box(3.14, .35 + i * .3, -4.4, .02, .26, 1.5, 0xb03a2c); low.box(3.12, .35 + i * .3, -4.4, .02, .03, .5, steel); } low.box(2.1, 1.9, -5.38, 1.8, 1.1, .02, 0x6b5237); for (let i = 0; i < 6; i++) low.box(1.45 + i * .26, 1.9, -5.35, .035, .3 + (i % 3) * .12, .02, steel);
  for (let i = 0; i < 4; i++) low.cyl(-2.4, .13 + i * .24, -4.9, .33, .22, 0x1c1d1f, 0, 18);
  const top = kit(); for (const s of [-1, 1]) top.box(s * 3.15, 2, 5.5, 1.7, 4, .18, wall); top.box(0, 3.7, 5.5, 4.7, .62, .18, wall); top.box(0, 4.06, 0, W * 2 + .3, .14, D * 2 + .4, 0x6e7274); top.box(0, 4.18, 0, W * 2 - .4, .1, D * 2 - .3, 0x7d8183); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) top.box(s * 2.36, .28 + i * .55, 5.6, .1, .275, .02, i % 2 ? 0xe3b521 : dark); for (const x of [-1.9, 1.9]) { top.box(x, 3.93, -.4, .22, .07, 7, 0xf6f4ea); }
  const door = kit(); for (let i = 0; i < 14; i++) door.box(0, -.12 - i * .24, 0, 4.6, .232, .05 + (i % 2) * .012, i === 13 ? dark : i % 2 ? 0x9fa6a8 : 0x8f9698);
  return G = { low: low.done(), top: top.done(), door: door.done() };
}
export function garageMesh(s, mat) {
  const P = parts(), g = new THREE.Group(), mk = geo => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }, low = mk(P.low), top = s.top = new THREE.Group(), door = s.door = mk(P.door); top.add(mk(P.top)); door.position.set(0, DOOR.h, DOOR.z);
  const map = sign(s.name.toUpperCase(), '#1d3b40', '#efe6d2', 512, 58, '700 34px'), board = s.board = new THREE.Mesh(new THREE.PlaneGeometry(4.5, .5), new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .12, roughness: .7 })); board.position.set(0, 3.72, 5.605); top.add(board);
  const tubes = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, 6.8), s.tube = new THREE.MeshBasicMaterial({ color: 0xfff6e2 })), t2 = tubes.clone(); tubes.position.set(-1.9, 3.885, -.4); t2.position.set(1.9, 3.885, -.4); top.add(tubes, t2); g.add(low, top, door); s.up ??= 0; g.rotation.y = s.yaw; return g;
}
const at = (s, x, z) => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw); return { x: s.x + c * x + q * z, z: s.z - q * x + c * z }; }, local = (s, x, z) => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = x - s.x, b = z - s.z; return [a * c - b * q, a * q + b * c]; };
export const CSS = `#za-shell .z-paint{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:12px 0}#za-shell .z-paint button{min-height:44px;border-radius:13px;border:2px solid #ffffff2b;cursor:pointer}#za-shell .z-paint button.on{border-color:#fff;box-shadow:inset 0 0 0 2px #0008}#za-shell .z-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0 4px}#za-shell .z-tabs .z-btn{padding:0 8px;font-size:14px}#za-shell .z-tabs .z-btn:not(.on){background:#ffffff1a;color:#fff}#za-shell .z-tabs .z-btn.on{background:#fff;color:#0c0d0e}`;

export class Garages {
  constructor(life) { this.l = life; this.w = life.w; this.tab = 'colour'; this.done = null; }
  get isOpen() { return !!this.at && this.w.play.panel === 'talk'; }
  update(dt) {
    const w = this.w, me = w.driving ? w.car : w.walker, S = this.l.stalls, s = S.near(me.x, me.z, 30, 'garage'); if (this.last && this.last !== s) this.last.want = 0; this.last = s; for (const q of this.moving ||= new Set()) this.slide(q, dt); if (!s?.mesh) return;
    const [x, z] = local(s, me.x, me.z), inside = Math.abs(x) < 3.8 && z > -5.5 && z < 5.4, front = Math.abs(x) < 7 && z > 5 && z < 17; s.want = inside || front && (w.driving || z < 10) ? 1 : 0; this.moving.add(s);
    if (w.driving && inside && z < 1.6 && z > -3 && Math.abs(w.car.speed) < 1.4 && !w.car.off && this.done !== s) { w.car.speed = w.car.lat = 0; this.open(s); } if (this.done && (!inside || !w.driving) && this.done === s) this.done = null; if (inside && this.w.driving && this.w.a.cam.dist > 6.4) this.w.a.cam.dist = 6.4;
  }
  slide(s, dt) { const v = s.up ?? 0, n = v + Math.sign((s.want || 0) - v) * Math.min(Math.abs((s.want || 0) - v), dt * .62); if (n !== v && (s.clank = (s.clank || 0) - dt) < 0) { s.clank = .16; const w = this.w, p = at(s, 0, 5.5); w.a.fx?.play?.('shell', .5, { x: p.x - w.origin.x, y: s.y + 3, z: p.z - w.origin.z }); } s.up = n; if (s.door) s.door.scale.y = Math.max(.045, 1 - n); if (n === (s.want || 0) && !s.want) this.moving.delete(s); }
  /* ---- the bench ---- */
  open(s) { const c = this.w.car; this.at = s; this.done = s; s.want = 0; this.was = clean(c.style); this.base = c.bodyMat.color.getHex(); this.now = { ...this.was }; this.tab = 'colour'; const cam = this.w.a.cam; this.cam = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }; if (s.top) s.top.visible = false; if (s.door) s.door.visible = false; this.render(); this.look(); }
  /* a slow sway across the front of the car, which the shop has turned to face the door; the car sits left of the bench */
  look() {
    cancelAnimationFrame(this.raf); const w = this.w, c = w.car, s = this.at, still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), cam = w.a.camera; const o = at(s, 0, -.7); Object.assign(c, { x: o.x, z: o.z, yaw: s.yaw, y: w.groundAt(o.x, o.z, s.y), speed: 0, lat: 0, spin: 0, steer: 0, roll: 0, pitch: 0 }); w.walker.x = c.x; w.walker.z = c.z; c.apply(w.origin.x, w.origin.z);
    const f = () => { if (!this.isOpen) return this.shut(); this.raf = requestAnimationFrame(f); const a = (still ? .5 : .5 + Math.sin((performance.now() - t0) / 4200) * .42), len = c.cls.len, d = 2.6 + len * .78, wide = innerWidth / innerHeight, q = at(s, Math.sin(a) * 3.35, -.7 + Math.cos(a) * d + .6), r = wide > 1.2 ? 1.5 : 0, l = at(s, Math.cos(a) * r, -.6 - Math.sin(a) * r); cam.position.set(q.x - w.origin.x, s.y + 1.85 + len * .06, q.z - w.origin.z); cam.lookAt(l.x - w.origin.x, s.y + .75, l.z - w.origin.z); cam.updateMatrixWorld(true); }; f();
  }
  /* closed without paying: the car goes back to how it came in */
  shut() { const s = this.at; if (!s) return; this.at = null; cancelAnimationFrame(this.raf); if (s.top) s.top.visible = true; if (s.door) s.door.visible = true; s.want = 1; if (this.cam) Object.assign(this.w.a.cam, this.cam, { yaw: this.w.car.yaw + Math.PI }); this.wear(this.was); }
  wear(st) { const c = this.w.car; if (!st.colour) c.bodyMat.color.setHex(this.base); applyStyle(c, st); }
  render(msg) {
    const w = this.w, cash = w.play.record.credits, n = this.now, T = PARTS[this.tab], cost = price(this.was, n), fix = mend(w.car.harm), tabs = { colour: 'Colour', finish: 'Finish', wrap: 'Wrap', second: 'Wrap colour', rims: 'Wheels', glass: 'Glass' }, last = document.activeElement?.dataset?.z;
    const body = this.tab === 'colour' || this.tab === 'second' ? `<div class="z-paint">${Object.entries(COLOURS).map(([id, [name, c]]) => `<button data-z="life:spray:set:${id}" class="${n[this.tab] === id ? 'on' : ''}" aria-pressed="${n[this.tab] === id}" aria-label="${name}" title="${name}" style="background:${hex(c)}"></button>`).join('')}</div>` : `<div class="z-menu">${Object.entries(T).map(([id, q]) => `<button class="z-row" data-z="life:spray:set:${id}" aria-pressed="${n[this.tab] === id}"><span>${esc(q[0])}</span><span>${n[this.tab] === id ? 'On' : this.was[this.tab] === id ? 'Yours' : q[1] ? 'R ' + q[1] : 'R 60'}</span></button>`).join('')}</div>`;
    w.shell.open(`<header><b>${esc(this.at.name)}</b><span>R ${num(cash)}</span></header><p style="margin:6px 0 0;opacity:.72">${esc(w.car.cls.name)}</p>${fix ? `<button class="z-row" data-z="life:spray:fix"${cash < fix ? ' disabled' : ''}><span>Panel beating<small>Straight panels, a healthy engine, true steering</small></span><span>R ${num(fix)}</span></button>` : ''}<div class="z-tabs">${Object.entries(tabs).map(([id, t]) => `<button class="z-btn${this.tab === id ? ' on' : ''}" data-z="life:spray:tab:${id}">${t}</button>`).join('')}</div>${body}<footer style="margin-top:14px;display:flex;gap:10px"><button class="z-btn" data-z="life:spray:pay"${!cost || cash < cost ? ' disabled' : ''}>${cost ? 'Spray it<i>R ' + num(cost) + '</i>' : 'Nothing changed'}</button><button class="z-btn" data-z="close">Drive out</button></footer>`, this.at.name, true);
    const t = w.shell.$.talk; (last && [...t.querySelectorAll('button')].find(b => b.dataset.z === last && !b.disabled))?.focus({ preventScroll: true }); if (msg) w.shell.note(msg);
  }
  act(a) {
    if (!this.at) return; const w = this.w, [z, id] = a.split(':'), R = w.play.record; if (z === 'tab' && Object.hasOwn(PARTS, id)) this.tab = id; else if (z === 'set' && Object.hasOwn(PARTS[this.tab], id)) { this.now = { ...this.now, [this.tab]: id }; this.wear(this.now); w.a.fx?.play?.('click', .6); }
    else if (z === 'fix') { const n = mend(w.car.harm); if (!n || R.credits < n) return this.render('Not enough money'); this.l.pay(-n); this.mend(); w.a.fx?.play?.('rack', .8); return this.render('Good as new'); }
    else if (z === 'pay') { const n = price(this.was, this.now); if (!n) return; if (R.credits < n) return this.render('Not enough money'); this.l.pay(-n); this.was = { ...this.now }; this.base = w.car.bodyMat.color.getHex(); w.a.fx?.play?.('whoosh', 1); w.a.hap?.(); this.l.save(); w.save(); if (w.police && w.police.stars && w.police.stars < 3 && !this.l.w.law?.seen(this.at.x, this.at.z)) { w.police.heat = 0; return this.render('New paint. Nobody is looking for this car'); } return this.render('Done. It looks good'); }
    this.render();
  }
  /* straight again: a fresh body in the same clothes */
  mend() { const c = this.w.car, col = c.bodyMat.color.getHex(), st = clean(c.style); c.setClass(c.clsId); c.bodyMat.color.setHex(col); applyStyle(c, st); }
  way() { const w = this.w, me = w.focus(), s = this.l.stalls.near(me.x, me.z, 4000, 'garage'); w.play.close(); if (!s) return w.say('No spray shop in the streets around you', 3000); const p = at(s, 0, 9), l = w.frame.toLatLon(p.x, p.z); this.l.setNav({ lat: l.lat, lon: l.lon, n: s.name }); }
}
