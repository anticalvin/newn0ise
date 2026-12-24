// Taking a car nobody is in: one small game for the door, another for the engine. Both are pure arcade timing and show nothing about how a real lock or engine works.
//   Door: a mark runs round a ring; press when it crosses the gap. Each one turns it round and speeds it up. Three misses set off the alarm.
//   Engine: hold to bring the needle up, let go inside the band. Too far floods it and you wait a moment. Twice, and it runs.
import { VEHICLE_CLASSES, pickClass } from '../../../src/core/vehclasses.js';
import { board } from './boarding.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = v => ((v % 1) + 1) % 1;
/* how hard each kind is: how many turns, how wide the gap (of a full ring), how fast (rings a second) */
export const LOCKS = { sedan: [3, .15, .42], hatch: [3, .15, .42], bakkie: [3, .14, .46], metro: [4, .13, .5], taxi: [4, .13, .5], van: [4, .13, .5], suv: [5, .115, .56], sports: [6, .1, .64] };
export const newLock = (vc, skill = 0) => { const [n, gap, v] = LOCKS[vc] || LOCKS.sedan, k = clamp(skill, 0, 20) / 20; return { n, gap: gap * (1 + k * .45), v: v * (1 - k * .15), at: 0, dir: 1, gapAt: .5, done: 0, miss: 0 }; };
export function turn(L, dt) { L.at = wrap(L.at + L.dir * L.v * (1 + L.done * .09) * dt); }
/* a press: 'hit', 'open' (that was the last), 'miss' or 'alarm' (the third miss) */
export function tryLock(L, rnd = Math.random) { const d = Math.abs(wrap(L.at - L.gapAt + .5) - .5); if (d > L.gap / 2) { L.miss++; return L.miss >= 3 ? 'alarm' : 'miss'; } L.done++; L.dir = -L.dir; L.gapAt = wrap(L.at + L.dir * (.28 + rnd() * .5)); return L.done >= L.n ? 'open' : 'hit'; }
export const newStart = (skill = 0) => ({ v: 0, lo: .62, w: .16 + clamp(skill, 0, 20) * .004, got: 0, need: 2, wait: 0 });
/* one step with the key held or not: '' or 'caught', 'runs', 'flood', 'weak' */
export function crank(E, held, dt, rnd = Math.random) { if (E.wait > 0) { E.wait -= dt; E.v = Math.max(0, E.v - dt * 1.6); E.was = false; return ''; } const let_go = E.was && !held; E.was = held; if (let_go) { const ok = E.v >= E.lo && E.v <= E.lo + E.w, some = E.v > .12; E.wait = .25; if (ok) { E.got++; E.lo = .4 + rnd() * .36; return E.got >= E.need ? 'runs' : 'caught'; } return some ? 'weak' : ''; } E.v = clamp(E.v + (held ? .75 + E.v * .5 : -1.7) * dt, 0, 1.02); if (E.v >= 1) { E.wait = 1.1; return 'flood'; } return ''; }

export const CSS = `#za-shell .z-lock{position:absolute;left:min(50% + 215px,100% - 140px);bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);width:240px;padding:16px 18px;border-radius:26px;text-align:center;pointer-events:none}#za-shell .z-lock svg{width:148px;height:148px;display:block;margin:2px auto 8px}#za-shell .z-lock circle{fill:none;stroke:#ffffff26;stroke-width:9}#za-shell .z-lock .gap{stroke:#fff}#za-shell .z-lock line{stroke:#fff;stroke-width:4;stroke-linecap:round}#za-shell .z-lock text{fill:#fff;font:700 24px var(--f-ui,system-ui);text-anchor:middle}#za-shell .z-lock b{display:block;font:700 18px/1.2 var(--f-ui,system-ui);letter-spacing:-.02em}#za-shell .z-lock small{opacity:.72;font-size:13px}#za-shell .z-lock.bad{animation:zlock .22s}@keyframes zlock{25%{margin-left:-9px}75%{margin-left:9px}}@media(prefers-reduced-motion:reduce){#za-shell .z-lock.bad{animation:none}}`;
const R = 60, C2 = 2 * Math.PI * R;

export class Theft {
  constructor(law) { this.law = law; this.w = law.w; this.job = null; this.alarms = []; this.held = false; this.stats = { opened: 0, started: 0, alarms: 0 }; }
  get skill() { return this.w.life?.data?.me?.cars || 0; }
  /* the nearest car with nobody in it: a parked row, or one knocked loose */
  find(r = 3.3) {
    const w = this.w, m = w.walker; let best = null, bd = r; const see = (x, z, y, o) => { const s = Math.sin(o.yaw), c = Math.cos(o.yaw), X = m.x - x, Z = m.z - z, d = Math.hypot(Math.max(0, Math.abs(X * s + Z * c) - 1.9), Math.max(0, Math.abs(X * c - Z * s) - .85)); if (d < Math.min(bd, 1.5) && Math.abs(y - m.y) < 1.4) { bd = d; best = { x, z, y, ...o }; } };
    const t = w.tileAt(m.x, m.z), S = t && w.clutter?.sets.get(t.key); if (S) for (const q of S.cars) if (Math.abs(q[0] + t.ox - m.x) < 5 && Math.abs(q[2] + t.oz - m.z) < 5) see(q[0] + t.ox, q[2] + t.oz, q[1], { yaw: q[3], vc: q[4], colour: q[5], q });
    for (const b of w.crash?.loose || []) if (!b.a && Math.abs(b.roll) < .3 && b.still > 0 && Math.abs(b.x - m.x) < 5 && Math.abs(b.z - m.z) < 5) see(b.x, b.z, b.y, { yaw: b.yaw, vc: b.vc, colour: b.colour, b });
    return best;
  }
  /* F beside one */
  use() { const w = this.w; if (this.job) { this.stop(); return { ok: true, msg: 'Left it' }; } if (w.driving || w.home || w.god || !w.region) return null; const c = this.find(); if (!c) return null; w.brawl.holster(); if (c.b?.open) { this.enter(c); return { ok: true, msg: 'In the car' }; } const m = w.walker; m.vx = m.vz = m.speed = 0; m.yaw = Math.atan2(c.x - m.x, c.z - m.z); this.job = { kind: 'door', c, L: newLock(c.vc, this.skill), t: 0 }; this.pane(); return { ok: true, msg: 'Press '+w.a.input.geoLabels().timing+' when the mark is in the gap' }; }
  /* hands at the door handle, for the street's character state (brawl.js) */
  pose() { const J = this.job; if (J?.kind !== 'door') return null; const m = this.w.walker, o = this.w.origin, c = J.c, s = Math.sin(c.yaw), k = Math.cos(c.yaw), X = m.x - c.x, Z = m.z - c.z, f = clamp(X * s + Z * k, -1.4, 1.4), l = Math.sign(X * k - Z * s) || 1, hand = (d, y) => ({ x: c.x + k * l * .93 + s * (f + d) - o.x, y: c.y + y + Math.sin(J.t * 9 + d) * .012, z: c.z - s * l * .93 + k * (f + d) - o.z }); return { speed: 0, vf: 0, vs: 0, stance: 0, act: null, actT: 0, onGround: true, vy: 0, hands: { w: 1, R: hand(-l * .1, .86), L: hand(l * .1, .92) } }; }
  holds() { return this.job?.kind === 'door'; }
  key(e) { const J = this.job; if (!J) return; const k = e.key.toLowerCase(), up = e.type === 'keyup'; if (!/^(j|e| |enter|w|a|s|d|arrowup|arrowdown|arrowleft|arrowright|escape|q|tab|b|k|y|g)$/.test(k)) return; if (up) { if (/^(j|e| |enter)$/.test(k)) this.held = false; return; } e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (k === 'escape') return this.stop(); if (J.kind === 'door' && /^(w|a|s|d|arrow.*)$/.test(k) && J.t > .4) return this.stop(); if (/^(j|e| |enter)$/.test(k)) { this.held = true; if (J.kind === 'door') this.press(); } }
  press() {
    const J = this.job, w = this.w; if (!J || J.kind !== 'door' || J.t < .3 || J.over) return; const r = tryLock(J.L), at = { x: J.c.x - w.origin.x, y: J.c.y + .9, z: J.c.z - w.origin.z }; w.a.hap?.();
    if (r === 'hit' || r === 'open') w.a.fx?.play?.('reload', .5, at); else { w.a.fx?.play?.('block', .6, at); this.el.classList.remove('bad'); void this.el.offsetWidth; this.el.classList.add('bad'); }
    if (r === 'alarm') this.alarm(J.c); if (r === 'open' || r === 'alarm') { const c = J.c; if (r === 'open') { this.stats.opened++; this.stop(); this.enter(c); } else this.stop(); }
  }
  alarm(c) { const w = this.w; this.stats.alarms++; this.alarms.push({ c, t: 14, n: 0 }); w.say('The alarm is going. Get away, or be quick', 3200); w.sim.events.emit('hazard', c.x, c.z, { strength: .8, radius: 50, ttl: 14 }); if (this.law.seen(c.x, c.z)) w.sim.events.emit('theft', c.x, c.z, { strength: .5, radius: 45, ttl: 12, by: 'player' }); }
  /* you get in; the car you came in stays where it stands, as a parked one */
  enter(c) {
    const w = this.w, car = w.car; if (car.root.visible && Math.hypot(car.x - c.x, car.z - c.z) < 260 && car.mesh.userData.model) { const K = w.crash, b = K.free({ vc: car.clsId, x: car.x, z: car.z, yaw: car.yaw, ...K.sizeOf(car.clsId), vx: 0, vz: 0, w: 0 }, car.bodyMat.color.getHex()); b.colour = car.bodyMat.color.getHex(); b.open = !car.off; }
    if (c.q) w.clutter.clearAt(c.x, c.z, .3); else w.crash.settle(c.b); const id = VEHICLE_CLASSES[c.vc] ? c.vc : pickClass(.1); car.setClass(id); car.taken = true; car.bodyMat.color.setHex(c.colour ?? 0x8a8f92); Object.assign(car, { x: c.x, z: c.z, yaw: c.yaw, speed: 0, lat: 0, spin: 0, steer: 0, air: false, y: w.groundAt(c.x, c.z, c.y), off: !c.b?.open }); car.root.visible = true; w.stuck = 0; w.nearK = null;
    board(w, true); w.driving = true; w.a.cam.dist = Math.min(8, Math.max(w.a.cam.dist, 6.4)); if (this.law.seen(c.x, c.z)) w.sim.events.emit('theft', c.x, c.z, { strength: .6, radius: 45, ttl: 15, by: 'player' });
  }
  stop() { this.job = null; this.held = false; this.el?.remove(); this.el = null; }
  pane() {
    const J = this.job, door = J.kind === 'door', el = this.el = document.createElement('div'); el.className = 'z-lock z-glass'; el.setAttribute('role', 'status'); el.innerHTML = `<b>${door ? 'Locked' : 'Start the engine'}</b><small data-lock-hint></small><svg viewBox="0 0 148 148" aria-hidden="true"><circle cx="74" cy="74" r="${R}"/><circle class="gap" cx="74" cy="74" r="${R}"/><line/><text x="74" y="82"></text></svg><small data-lock-cancel></small>`; this.w.shell.el.append(el); this.hint(); this.els = { gap: el.querySelector('.gap'), line: el.querySelector('line'), text: el.querySelector('text') };
  }
  hint(){if(!this.job||!this.el)return;const L=this.w.a.input.geoLabels(),door=this.job.kind==='door';this.el.querySelector('[data-lock-hint]').textContent=door?L.timing+' when the mark is in the gap':'Hold '+L.timing+', let go in the band';this.el.querySelector('[data-lock-cancel]').textContent=(this.w.a.input.pad.active?L.cancel:L.secondary)+' to '+(door?'leave it':'get out');}
  draw(at, from, len, text) { this.hint(); const E = this.els, a = at * 2 * Math.PI - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); E.gap.setAttribute('stroke-dasharray', `${len * C2} ${C2}`); E.gap.setAttribute('transform', `rotate(${from * 360 - 90} 74 74)`); for (const [k, v] of [['x1', 74 + c * 48], ['y1', 74 + s * 48], ['x2', 74 + c * 72], ['y2', 74 + s * 72]]) E.line.setAttribute(k, v.toFixed(1)); if (E.text.textContent !== text) E.text.textContent = text; }
  update(dt) {
    const w = this.w; for (const A of [...this.alarms]) { A.t -= dt; if ((A.n -= dt) < 0) { A.n = .62; const p = { x: A.c.x - w.origin.x, y: A.c.y + 1, z: A.c.z - w.origin.z }, r = w.a.fx?.audio?.state === 'running' && w.a.fx.sound && w.a.fx.dest(p, .5); if (r) for (const f of [430, 545]) w.a.fx.tone('square', f, f, .3, r.vol * .22, { node: r.node }); w.crash?.puff.emit(0, p.x, p.y, p.z, 0, .4, 0, .3, .5, 1, .6, .15); } if (A.t <= 0) this.alarms.splice(this.alarms.indexOf(A), 1); }
    if (w.driving && w.car.off && !this.job && !w.boarding && !w.life.rides.on) { this.job = { kind: 'engine', E: newStart(this.skill), t: 0 }; this.held = false; this.pane(); }
    const J = this.job; if (!J) return; J.t += dt; if (w.play.panel || w.knocked) return this.stop();
    if (J.kind === 'door') { if (w.driving || Math.hypot(J.c.x - w.walker.x, J.c.z - w.walker.z) > 6) return this.stop(); const L = J.L; turn(L, dt); this.draw(L.at, L.gapAt - L.gap / 2, L.gap, String(L.n - L.done)); return; }
    if (!w.driving || !w.car.off) return this.stop(); const E = J.E, r = crank(E, this.held, dt), at = { x: w.car.x - w.origin.x, y: w.car.y + .6, z: w.car.z - w.origin.z }; w.car.speed = 0; w.car.lat = 0; if (this.held && E.wait <= 0 && (J.s = (J.s || 0) - dt) < 0) { J.s = .11; w.a.fx?.play?.('grab', .5 + E.v * .4, at); w.a.camera.userData.shake = Math.max(w.a.camera.userData.shake || 0, .04 + E.v * .05); }
    this.draw(.12 + E.v * .76, .12 + E.lo * .76, E.w * .76, E.got + '/' + E.need); if (r === 'caught') w.a.fx?.play?.('rack', .6, at); else if (r === 'flood' || r === 'weak') { w.a.fx?.play?.('thud', .5, at); this.el.classList.remove('bad'); void this.el.offsetWidth; this.el.classList.add('bad'); if (r === 'flood') this.held = false; }
    if (r === 'runs') { w.car.off = false; this.stats.started++; const me = w.life.data.me; me.cars = (me.cars || 0) + 1; w.life.save(); w.a.fx?.play?.('heavy', .5, at); w.a.hap?.(); this.stop(); w.shell.card(w.car.cls.name, 'It is yours for now', true); }
  }
  dispose() { this.stop(); }
}
