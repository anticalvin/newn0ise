// Looking and aiming on foot in the open world. One click in the world takes the mouse, so you look by moving it; Esc gives it back. Left is fire (or punch, or paint), held right is aim, in any order. I toggles aim without a mouse-button chord; right click can also toggle through Settings.
// The camera sits over the right shoulder whenever something is in your hands, so you never stand under your own mark, and comes in smoothly when you aim. The mark is as wide as the shot really spreads.
import { OPEN } from './takedown.js';
import * as THREE from 'three';
import { geoModeAllowed } from '../../../src/core/geo-pad.mjs';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
/* what each gun does to your view: kick up and sideways (rad), how fast it settles, how far it comes in, and its own mark */
export const FEEL = {
  pistol: { up: .013, side: .005, settle: 9, zoom: 15, mark: 'three' }, revolver: { up: .034, side: .009, settle: 6.5, zoom: 17, mark: 'chevron' }, smg: { up: .0068, side: .0072, settle: 10, zoom: 13, mark: 'brackets' },
  rifle: { up: .0095, side: .0042, settle: 9, zoom: 24, mark: 'cross' }, shotgun: { up: .046, side: .012, settle: 5.5, zoom: 10, mark: 'ring' }, spray: { up: 0, side: 0, settle: 9, zoom: 8, mark: 'dot' }, ball: { up: 0, side: 0, settle: 9, zoom: 3, mark: 'dot' },
};
/* half the angle a shot can leave the mark by. Standing and aiming is tight; walking opens it a little, not a lot: you can fight on the move. */
export function spreadOf(D, { aim = 0, speed = 0, bloom = 0 } = {}) { const pellets = (D.pellets || 1) > 1; return D.spread * lerp(pellets ? 1 : .62, (pellets ? .72 : .2) * (D.aim ?? 1), aim) * (1 + bloom * .7 + Math.min(1, speed / 5) * lerp(.45, .3, aim)); }
/* A shot that passes close by somebody goes to them, a little: more from the hip, hardly at all along the sights. dir is a unit vector; people: [{ x, y0, y1, z }] measured from the eye. Returns who it leaned to, or null. */
export function lean(dir, people, aim = 0, range = 60) {
  const cone = lerp(.052, .016, aim); let best = null, gap = cone;
  for (const p of people) {
    const flat = Math.hypot(p.x, p.z); if (flat < 1 || flat > range || (p.x * dir.x + p.z * dir.z) <= 0) continue; const h = Math.hypot(dir.x, dir.z) || 1e-6, y = clamp(dir.y / h * flat, p.y0, p.y1), L = Math.hypot(flat, y), x = p.x / L, Y = y / L, z = p.z / L;
    const a = Math.acos(clamp(x * dir.x + Y * dir.y + z * dir.z, -1, 1)); if (a < gap) { gap = a; best = { p, x, y: Y, z }; }
  }
  if (!best) return null; const k = lerp(.8, .55, aim) * (1 - gap / cone * .35); dir.x = lerp(dir.x, best.x, k); dir.y = lerp(dir.y, best.y, k); dir.z = lerp(dir.z, best.z, k); const n = Math.hypot(dir.x, dir.y, dir.z); dir.x /= n; dir.y /= n; dir.z /= n; return best.p;
}
/* a value that glides to where it should be without a jolt at either end: [value, speed] */
export function glide(s, to, time, dt) { const w = 2 / Math.max(.01, time), x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = s[0] - to, t = (s[1] + w * d) * dt; s[1] = (s[1] - w * t) * e; s[0] = to + (d + t) * e; return s[0]; }
/* the right stick: gentle near the middle, quick at the edge, so small corrections are easy and a turn is still fast */
export const curve = v => { const m = Math.min(1, Math.abs(v)); return Math.sign(v) * m * (.32 + .68 * m * m); };
/* how far the view has to turn, [yaw, pitch], to bring the nearest of `people` (measured from the eye) under the mark, or null when nobody is within `cone` radians. dir: where it looks now */
export function snapTo(dir, people, cone = .36, range = 45) {
  let best = null, bs = cone; const h = Math.atan2(dir.x, dir.z), p0 = Math.asin(clamp(-dir.y, -1, 1)); for (const p of people) { const flat = Math.hypot(p.x, p.z); if (flat < 1.2 || flat > range) continue; const y = p.y0 + (p.y1 - p.y0) * .6, q = Math.atan2(p.x, p.z) - h, a = Math.atan2(Math.sin(q), Math.cos(q)), b = Math.atan2(-y, flat) - p0, s = Math.hypot(a, b) + flat * .002; if (s < bs) { bs = s; best = [a, b, p]; } } return best;
}
/* the mark for a gun: `gap` in pixels from the middle to where the shot can land, `aim` 0..1, `hit` null | 'hit' | 'hurt' | 'down' */
export function mark(kind, gap, aim, hit) {
  const g = clamp(gap, 3, 46), n = v => v.toFixed(1), l = lerp(10, 7, aim), dot = `<circle r="${n(lerp(1.3, 1.7, aim))}" fill="#fff" stroke="#0b1016" stroke-width="1" stroke-opacity=".95"/>`; let d = '', more = '';
  if (kind === 'three') d = `M${n(-g - l)} 0H${n(-g)}M${n(g)} 0H${n(g + l)}M0 ${n(g)}V${n(g + l)}`;
  else if (kind === 'chevron') { d = `M${n(-g - l)} ${n(l * .55)}L${n(-g)} 0M${n(g + l)} ${n(l * .55)}L${n(g)} 0M0 ${n(g + 2)}V${n(g + l + 4)}`; }
  else if (kind === 'cross') d = `M${n(-g - l - 3)} 0H${n(-g)}M${n(g)} 0H${n(g + l + 3)}M0 ${n(g)}V${n(g + l + 3)}M0 ${n(-g)}V${n(-g - l - 3)}`;
  else if (kind === 'brackets') { const h = l * .8; d = `M${n(-g + 1)} ${n(-h)}H${n(-g - 4)}V${n(h)}H${n(-g + 1)}M${n(g - 1)} ${n(-h)}H${n(g + 4)}V${n(h)}H${n(g - 1)}`; }
  else if (kind === 'ring') { const r = Math.max(12, g); d = [45, 135, 225, 315].map(a => { const p = q => [r * Math.cos((a + q) * Math.PI / 180), r * Math.sin((a + q) * Math.PI / 180)].map(n).join(' '); return `M${p(-32)}A${n(r)} ${n(r)} 0 0 1 ${p(32)}`; }).join(''); }
  else d = 'M-12 0H-6M6 0H12M0 -12V-6M0 6V12'; // fallback visual marker, never just a dot
  if (hit) { const c = hit === 'down' ? '#ff5a4d' : hit === 'hurt' ? '#ffc24a' : '#ffffff', a = 7, b = hit === 'down' ? 17 : 14; more = `<path d="M${a} ${a}L${b} ${b}M${-a} ${a}L${-b} ${b}M${a} ${-a}L${b} ${-b}M${-a} ${-a}L${-b} ${-b}" stroke="${c}" stroke-width="${hit === 'down' ? 3.2 : 2.4}"/>`; }
  return `<svg viewBox="-70 -70 140 140" width="140" height="140" fill="none" stroke-linecap="round">${d ? `<path d="${d}" stroke="#080d14" stroke-opacity=".9" stroke-width="4.5"/><path d="${d}" stroke="#f7fbff" stroke-width="2.2"/>` : ''}${dot}${more}</svg>`;
}

export class Aim {
  constructor(world) { this.w = world; this.out = [0, 0]; this.in = [0, 0]; this.kick = [0, 0]; this.mine = false; this.l = this.r = false; this.latched = false; this.over = 0; this.hit = null; this.hitT = 0; this.v = new THREE.Vector3(); }
  get armed() { return this.w.brawl.weapon !== 'fists'; }
  get canvas() { return this.w.a.renderer?.domElement || this.w.a.canvas; }
  get locked() { return !!document.pointerLockElement && document.pointerLockElement === this.canvas; }
  /* may the mouse belong to the game right now? */
  free() { const w = this.w; return geoModeAllowed(w) && w.mode === 'play' && !w.god && !w.home?.computer; }
  bind() {
    if (this.bound) return; this.bound = true;
    const ev = e => this.buttons(e); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup']) addEventListener(n, ev, true);
    addEventListener('mousemove', e => { if (this.locked && this.w.active) this.look(e.movementX, e.movementY); });
    addEventListener('blur', () => this.drop());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.drop(); });
    addEventListener('keydown', e => this.key(e), true);
    document.addEventListener('pointerlockchange', () => {
      if (this.locked) { this.had = true; return; } this.drop(); const was = this.had, mine = this.mine; this.had = this.mine = false;
      if (was && !mine && this.w.active && this.free() && document.hasFocus()) this.w.shell?.pause?.(true);   // Esc: the browser keeps that key for itself, so opening the menu is done here
    });
  }
  take() { const c = this.canvas; if (!c?.requestPointerLock || this.locked || matchMedia('(pointer:coarse)').matches) return; try { c.requestPointerLock()?.catch?.(() => {}); } catch { /* refused: dragging still looks around */ } }
  give() { this.drop(); if (this.locked) { this.mine = true; document.exitPointerLock(); } }
  get clickToggle() { return this.w.shell?.ui?.aimClick === 'toggle'; }
  canLatch() { return this.armed && this.w.brawl.gunOut && !this.w.eyes?.on && this.free() && this.w.brawl.canAttack(); }
  clearLatch() { if (this.latched) this.w.brawl.aiming = false; this.latched = false; }
  toggleLatch() {
    if (!this.canLatch()) return false;
    this.latched = !this.latched;
    this.w.brawl.aiming = this.latched || (this.r && !this.clickToggle);
    return true;
  }
  key(e) {
    const t = e.target;
    if (e.key?.toLowerCase() !== 'i' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|IFRAME)$/.test(t?.tagName || '') ||
        t?.closest?.('[role=dialog],[data-ui-allow]') || !this.canLatch()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) { this.w.a.input?.setPadActive?.(false); this.toggleLatch(); if (this.latched) this.take(); }
  }
  drop() {
    const B = this.w.brawl;
    if (this.l) B.held = false;
    if (this.r) B.guard = false;
    if (this.r || this.latched) B.aiming = false;
    this.latched = this.l = this.r = false;
  }
  /* which buttons are down is read from every mouse event: a second button pressed while the first is held sends no event of its own, and a release can get lost */
  buttons(e) {
    if (e.type === 'pointerdown' && e.button === 1 && this.w.active && (e.target === this.canvas || this.locked)) { e.preventDefault(); this.w.eyes.toggle(); }
    if (e.pointerType && e.pointerType !== 'mouse') return; const w = this.w, B = w.brawl, here = e.target === this.canvas || this.locked; if (!w.active) return;
    if (e.type === 'pointercancel') { this.drop(); return; }
    if (this.latched && (!this.canLatch() || !B.aiming)) this.clearLatch();
    if (e.type === 'pointerdown' && here && this.free() && !this.locked) { this.take(); if (!this.armed) return; }   // the first click with empty hands only takes the mouse
    const ok = B.canAttack(), l = !!(e.buttons & 1) && ok && (this.l || here) && (this.armed || this.locked), r = !!(e.buttons & 2) && ok && (this.r || here);
    if (r !== this.r) {
      this.r = r;
      if (this.armed && this.clickToggle && this.canLatch()) {
        if (r) this.toggleLatch();
      } else {
        B.aiming = this.armed && (this.latched || r);
        B.guard = r && !this.armed;
      }
    }
    if (l !== this.l) { this.l = l; B.held = l; if (l) B.trigger(); }
  }
  /* mouse travel to view, slower along the sights and slower still while the mark is on somebody */
  look(mx, my) {
    if (!this.free()) return; const s = window.__n0look ?? 1, k = .0021 * s * lerp(1, this.w.brawl.weapon === 'spray' ? .8 : .52, this.in[0]) * (this.armed && this.over > 0 ? .62 : 1), c = this.w.a.cam; mx = clamp(mx, -180, 180); my = clamp(my, -180, 180);
    c.yaw -= mx * k; c.pitch = clamp(c.pitch + my * k, this.low(), 1.45);
  }
  /* somebody who is after you, not somebody walking past */
  foes(cam) { return this.w.brawl.marks(cam.position).filter(q => q.a.foe || q.a.rig?.foe || q.a.rig?.shooter || q.a.kind === 'cop' || this.w.police?.officers.some(o => o.who === q.a)); }
  /* the right stick with a gun up: eased at the middle, slower while the mark is on somebody, and carried along a little when they move. Gives back what to turn by this frame */
  pad(rx, ry, dt) {
    const w = this.w, on = this.armed && this.out[0] > .3; if (!on) { this.tail = null; return [rx * 2.4 * dt, ry * 1.6 * dt]; } const i = this.in[0], slow = lerp(1, .5, i) * (this.over > 0 ? lerp(.8, .52, i) : 1); let x = curve(rx) * 2.7 * slow * dt, y = curve(ry) * 1.8 * slow * dt;
    if (this.pull && this.pullT > 0) { this.pullT -= dt; const q = this.toward(this.pull); if (!q) this.pull = null; else { const k = 1 - Math.exp(-17 * dt); x -= q[0] * k; y += q[1] * k; if (Math.hypot(q[0], q[1]) < .012) this.pullT = 0; } }
    else if (i > .5 && this.over > 0) { const cam = w.a.camera, q = snapTo(cam.getWorldDirection(this.v), this.foes(cam), .09); if (q) { const t = this.tail; if (t && t.a === q[2].a) { const d = Math.atan2(q[2].x, q[2].z) - t.h, m = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(m) < .06) x -= m * .55; } this.tail = { a: q[2].a, h: Math.atan2(q[2].x, q[2].z) }; } else this.tail = null; } else this.tail = null;
    return [x, y];
  }
  toward(a) { const cam = this.w.a.camera; return snapTo(cam.getWorldDirection(this.v), this.foes(cam).filter(q => q.a === a), 1.2); }
  /* the moment the gun comes up on a controller: the view goes to whoever is nearly under it already */
  raise() { const w = this.w; if (!w.a.input.pad.active || !this.armed || !w.brawl.gunOut) return; const cam = w.a.camera, q = snapTo(cam.getWorldDirection(this.v), this.foes(cam)); this.pull = q ? q[2].a : null; this.pullT = q ? .3 : 0; }
  /* how far up you can look: all the way on foot, hardly at all behind a car */
  low() { const w = this.w; return w.driving || w.tour?.mode || w.launch?.root.visible || w.god ? .03 : -.95; }
  shot(id, steady = 1) { const F = FEEL[id] || FEEL.pistol, k = steady * lerp(1, .8, this.in[0]); this.kick[0] += F.up * k; this.kick[1] += (Math.random() - .5) * 2 * F.side * k; }
  struck(what) { const rank = { hit: 1, hurt: 2, down: 3 }; if (this.hitT > 0 && rank[what] < rank[this.hit]) return; this.hit = what; this.hitT = what === 'down' ? .34 : .22; }
  /* every frame, before the camera is placed */
  update(dt) {
    const w = this.w, B = w.brawl, c = w.a.cam; if (this.latched && (!this.canLatch() || !B.aiming)) this.clearLatch(); else if (this.latched && w.a.input?.pad?.active) this.latched = false; if (B.aiming && !this.wasUp) this.raise(); this.wasUp = B.aiming; if (this.locked && !this.free()) this.give(); const foot = !w.driving && !w.god && !w.tour?.mode && !w.launch?.root.visible && (!w.home || !!w.home.visit);
    glide(this.out, foot && this.armed && !w.walker.swimming ? 1 : 0, .28, dt); glide(this.in, foot && this.armed && B.aiming ? 1 : 0, B.aiming ? .15 : .22, dt); this.hitT = Math.max(0, this.hitT - dt); this.over = Math.max(0, this.over - dt);
    /* the kick goes into the view quickly and three quarters of it comes back by itself */
    const F = FEEL[B.weapon] || FEEL.pistol, q = 1 - Math.exp(-26 * dt); for (const i of [0, 1]) { const d = this.kick[i] * q; this.kick[i] -= d; if (i) c.yaw += d; else c.pitch = Math.max(this.low(), c.pitch - d); this.back = this.back || [0, 0]; this.back[i] += d * .75; const r = this.back[i] * (1 - Math.exp(-F.settle * dt)); this.back[i] -= r; if (i) c.yaw -= r; else c.pitch += r; }
    if ((this.scan = (this.scan || 0) - dt) < 0 && this.out[0] > .5) { this.scan = .08; const cam = w.a.camera, d = cam.getWorldDirection(this.v).clone(); if (lean(d, B.marks(cam.position), this.in[0])) this.over = .16; }
  }
  /* the view: how far it sits to the right, how far back, how high, and the lens */
  place(dist) { const o = this.out[0], i = this.in[0], F = FEEL[this.w.brawl.weapon] || FEEL.pistol; const can = this.w.brawl.weapon === 'spray' || this.w.brawl.weapon === 'ball'; return { side: (can ? .36 : .5) * o + (can ? 0 : .1) * i, dist: lerp(lerp(dist, Math.min(dist, 3.5), o), can ? 2.7 : 1.95, i), up: (can ? .3 : .1) * o + (can ? 0 : .06) * i, zoom: (can ? F.zoom : this.w.brawl.def(this.w.brawl.weapon)?.zoom ?? F.zoom) * i }; }
  draw(el, D, fov) {
    const w = this.w, B = w.brawl, fists = B.weapon === 'fists';
    const ammo = B.arsenal.state, loading = B.arsenal.reloading;
    const low = ammo && D && ammo.mag <= D.mag * .25;
    const text = fists ? (B.down.open > 0 ? 'COUNTER' : B.streak > 1 ? B.streak + ' HITS' : '')
      : loading ? 'RELOADING' : low ? (ammo.mag ? ammo.mag + ' LEFT' : ammo.reserve ? 'RELOAD' : 'EMPTY') : '';
    const fill = fists ? (B.down.open > 0 ? B.down.open / OPEN : B.comboT / .95)
      : loading ? B.arsenal.reloadProgress : low ? ammo.mag / D.mag : 0;
    const bare = fists || this.out[0] < .3 || (w.eyes.k > .6 && this.hitT <= 0);
    el.hidden = !B.canAttack() || (bare && !text);
    if (el.hidden) return;
    const F = FEEL[B.weapon] || FEEL.pistol, i = this.in[0];
    const gap = D ? Math.tan(spreadOf(D, { aim: i, speed: w.walker.speed, bloom: B.recoil * D.steady })) * innerHeight / 2 / Math.tan(fov * Math.PI / 360) : 4, hit = this.hitT > 0 ? this.hit : null; if (B.weapon === 'spray' || B.weapon === 'ball') { const p = (B.weapon === 'ball' ? w.ball : w.graffiti).nib(fov), k = 'can' + p.key; if (k !== this.key) { this.key = k; el.innerHTML = p.svg(); } return; }
    const width = Math.round(60 * Math.min(1, Math.max(0, fill)));
    const key = (bare ? 'bare' : F.mark + gap.toFixed(0) + i.toFixed(1) + hit) + text + width;
    if (key === this.key) return;
    this.key = key;
    const svg = bare ? '<svg viewBox="-70 -70 140 140" width="140" height="140"></svg>' : mark(F.mark, gap, i, hit);
    const ink = fists ? '#a6f5df' : loading ? '#93cfff' : '#ffce72';
    const badge = `<g fill="${ink}"><rect x="-44" y="43" width="88" height="23" rx="4" fill="#080f19" opacity=".83"/>
      <text x="0" y="56" text-anchor="middle" font-family="system-ui" font-weight="750" font-size="10" letter-spacing="1">${text}</text>
      <rect x="-30" y="60" width="60" height="2" opacity=".22"/><rect x="-30" y="60" width="${width}" height="2"/></g>`;
    el.innerHTML = text ? svg.replace('</svg>', badge + '</svg>') : svg;
  }
}
