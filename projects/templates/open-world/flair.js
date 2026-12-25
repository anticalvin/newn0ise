// Driving with style: drifts, near misses, big air and flat-out runs build one score that pays when you settle down and is lost in a crash. All of it fills a boost.
// Run, seen() and holds() are pure, so node can test them. Marks is the rubber left on the road.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const BANK = 2.6, FULL = 1, BURN = .3, MOST = 8;
/* is a car sideways because it means to be: [starts, stays] */
export const holds = (slip, speed, was) => speed > (was ? 5 : 8) && slip > (was ? .13 : .24);

export class Run {
  constructor() { this.pts = 0; this.kinds = 0; this.idle = 0; this.meter = .35; this.drift = 0; this.fast = 0; this.air = 0; this.best = 0; this.line = ''; }
  get mult() { return Math.min(MOST, 1 + Math.floor(this.kinds / 2)); }
  add(n, line, fresh = true) { this.pts += n; this.idle = 0; if (fresh) this.kinds++; if (line) this.line = line; this.meter = clamp(this.meter + n / 900, 0, FULL); }
  /* s: speed m/s, slip, air (s off the ground, 0 on it), crash, burn (asking for boost), near: [{ gap, on }] passed this frame. Returns { pay, lost, boost } */
  step(dt, s) {
    const out = { pay: 0, lost: 0, boost: 0 }, v = Math.abs(s.speed);
    if (s.crash) { out.lost = Math.round(this.pts * this.mult / 10); this.clear(); return out; }
    if (!s.air && holds(s.slip, v, this.drift > 0)) { const first = this.drift < .5 && this.drift + dt >= .5; this.drift += dt; if (this.drift >= .5) this.add(dt * (30 + 110 * Math.min(.9, s.slip)) * Math.min(1.6, v / 14), 'Drift ' + this.drift.toFixed(1) + ' s', first); }
    else if (this.drift && (this.lapse = (this.lapse || 0) + dt) > .35) { this.drift = 0; this.lapse = 0; } if (holds(s.slip, v, true)) this.lapse = 0;
    for (const n of s.near || []) this.add(n.on ? 90 : 45, n.on ? 'Head-on miss' : 'Near miss');
    if (s.air) this.air = s.air; else if (this.air) { if (this.air > .55 && v > 5) this.add(this.air * 110, 'Air ' + this.air.toFixed(1) + ' s'); this.air = 0; }
    if (v > 33 && !s.air) { this.fast += dt; if (this.fast > 3) { this.add(dt * 16, this.idle > .4 ? 'Flat out' : '', this.fast - dt <= 3); } } else this.fast = 0;
    if (s.burn && this.meter > (this.lit ? 0 : .08) && v > 3) { this.lit = true; this.meter = Math.max(0, this.meter - BURN * dt); out.boost = 1; if (!this.meter) this.lit = false; } else { this.lit = false; this.meter = clamp(this.meter + .012 * dt * Math.min(1, v / 14), 0, FULL); }
    if (this.pts) { this.idle += dt; if (this.idle > BANK) { out.pay = Math.round(this.pts * this.mult / 10); this.best = Math.max(this.best, out.pay); this.clear(); } }
    return out;
  }
  clear() { this.pts = 0; this.kinds = 0; this.idle = 0; this.drift = 0; this.air = 0; this.fast = 0; this.line = ''; }
}
/* which cars you slipped past this frame. memo: Map id -> how far ahead of you it was. me: { x, z, vx, vz, yaw } */
export function seen(me, cars, memo, T) {
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw), out = [];
  for (const a of cars) {
    const dx = a.x - me.x, dz = a.z - me.z; if (Math.abs(dx) > 26 || Math.abs(dz) > 26) { memo.delete(a.id); continue; } const f = dx * s + dz * c, l = Math.abs(dx * c - dz * s), q = memo.get(a.id); if (!q) { memo.set(a.id, { f, t: -9 }); continue; }
    if (q.f > 0 && f <= 0 && q.f - f < 6 && l < 1.9 + (a.w || 1.8) / 2 && T - q.t > 4) { const v = a.v || 0, rx = me.vx - Math.sin(a.yaw) * v, rz = me.vz - Math.cos(a.yaw) * v; if (Math.hypot(rx, rz) > 11) { q.t = T; out.push({ gap: Math.max(0, l - 1.8), on: Math.cos(a.yaw - me.yaw) < -.5 && v > 3, id: a.id }); } } q.f = f;
  }
  return out;
}

const QUADS = 700;
/* rubber on tar: a ring of quads that fade with age */
export class Marks {
  constructor(w) { this.w = w; this.i = 0; this.last = [null, null]; this.t = 0; }
  make() {
    const g = this.g = new THREE.BufferGeometry(), P = this.P = new THREE.BufferAttribute(new Float32Array(QUADS * 12), 3), A = this.A = new THREE.BufferAttribute(new Float32Array(QUADS * 8), 2), I = []; for (let i = 0; i < QUADS; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    g.setAttribute('position', P); g.setAttribute('ink', A); g.setIndex(I); this.U = { uT: { value: 0 } }; this.at = { x: this.w.origin.x, z: this.w.origin.z };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, uniforms: this.U, vertexShader: 'attribute vec2 ink; uniform float uT; varying float vA; void main(){ vA = ink.y * clamp(1. - (uT - ink.x) / 45., 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vA; void main(){ if (vA < .01) discard; gl_FragColor = vec4(.02, .02, .022, vA); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.w.a.scene.add(this.mesh);
  }
  lift() { this.last[0] = this.last[1] = null; }
  /* k: wheel 0 or 1, at region x, z with the car facing yaw, ink 0..1 */
  put(k, x, y, z, ink) {
    if (!this.mesh) this.make(); const L = this.last[k]; if (L) { const d = Math.hypot(x - L.x, z - L.z); if (d < .3) return; if (d > 4) { this.last[k] = null; return; } const nx = (z - L.z) / d * .1, nz = -(x - L.x) / d * .1, l = L.e || [L.x - nx, L.z - nz, L.x + nx, L.z + nz], e = [x - nx, z - nz, x + nx, z + nz], ox = this.at.x, oz = this.at.z, i = this.i = (this.i + 1) % QUADS, P = this.P, A = this.A;
      P.setXYZ(i * 4, l[0] - ox, L.y, l[1] - oz); P.setXYZ(i * 4 + 1, l[2] - ox, L.y, l[3] - oz); P.setXYZ(i * 4 + 2, e[2] - ox, y, e[3] - oz); P.setXYZ(i * 4 + 3, e[0] - ox, y, e[1] - oz); for (let j = 0; j < 4; j++) A.setXY(i * 4 + j, this.t, ink); P.needsUpdate = A.needsUpdate = true; this.last[k] = { x, y, z, e }; return; }
    this.last[k] = { x, y, z };
  }
  update(dt) { this.t += dt; if (!this.mesh) return; this.U.uT.value = this.t; this.mesh.position.set(this.at.x - this.w.origin.x, 0, this.at.z - this.w.origin.z); }
  leave() { if (this.mesh) { this.mesh.removeFromParent(); this.g.dispose(); this.mesh.material.dispose(); this.mesh = null; } this.lift(); }
}

const CSS = `.w-flair{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.55);opacity:0;transition:opacity .25s}.w-flair.on{opacity:1}.w-flair b{font-size:26px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;transform:scale(var(--k,1))}.w-flair span{font-size:13px;font-weight:600;min-height:16px}.w-flair i{width:150px;height:5px;border-radius:3px;background:rgba(0,0,0,.4);overflow:hidden;display:block}.w-flair i:after{content:'';display:block;height:100%;width:100%;background:#fff;transform-origin:left;transform:scaleX(var(--m,0))}.w-flair.lost b{text-decoration:line-through;opacity:.7}@media (prefers-reduced-motion:reduce){.w-flair b{transform:none}}`;
export class Flair {
  constructor(w) { this.w = w; this.run = new Run(); this.memo = new Map(); this.marks = new Marks(w); this.kick = 0; this.zoom = 0; }
  show() { if (this.el) return; const s = document.createElement('style'); s.textContent = CSS; this.el = document.createElement('div'); this.el.className = 'w-flair'; this.el.innerHTML = '<b></b><span></span><i></i>'; this.el.setAttribute('aria-hidden', 'true'); this.el.prepend(s); (this.w.shell?.el || this.w.hud).append(this.el); this.big = this.el.querySelector('b'); this.small = this.el.querySelector('span'); }
  /* before the car moves: what the boost gives it */
  push(want) { const c = this.w.car; this.want = want && !c.off; c.push = this.on ? 1 : 0; }
  update(dt) {
    const w = this.w, c = w.car, R = this.run, ride = w.driving && !w.god && !w.life?.rides?.on; this.marks.update(dt); this.kick = Math.max(0, this.kick - dt * 4); this.zoom += ((this.on ? 1 : 0) - this.zoom) * (1 - Math.exp(-5 * dt));
    if (!ride) { if (this.el?.classList.contains('on')) this.el.classList.remove('on'); if (R.pts) R.clear(); this.on = false; c.push = 0; this.marks.lift(); this.memo.clear(); return; }
    this.show(); const T = w.sim.time, v = Math.abs(c.speed), s = Math.sin(c.yaw), k = Math.cos(c.yaw), hits = w.crash?.stats.hits || 0, crash = hits > (this.hits ?? hits) && v + 3 < (this.v0 || 0) || this.bang; this.hits = hits; this.v0 = v; this.bang = false;
    const near = v > 11 && !c.air ? seen({ x: c.x, z: c.z, yaw: c.yaw, vx: s * c.speed + k * c.lat, vz: k * c.speed - s * c.lat }, this.cars(c), this.memo, T) : [], before = R.pts, out = R.step(dt, { speed: c.speed, slip: c.slip || 0, air: c.air ? c.airT || .01 : 0, crash, burn: this.want, near });
    if (near.length) { this.kick = 1; w.a.hap?.(); w.a.fx?.play?.('whoosh', .5); } this.on = !!out.boost;
    if (out.pay > 0) { w.life.pay(out.pay); w.shell?.score?.cue?.('cash'); this.tell('R ' + out.pay, R.best === out.pay && out.pay > 60 ? 'Best run yet' : 'Paid'); } else if (out.lost > 8) this.tell('R ' + out.lost, 'Lost in the crash', true);
    if (!c.air && c.onRoad && !/Sand|Gravel|Off|Water/.test(c.terrain || '')) { const ink = clamp(((c.slip || 0) - .14) * 2.2, 0, .62) * (v > 3 ? 1 : 0); if (ink > .03) for (const i of [0, 1]) { const e = i ? .72 : -.72, x = c.x - s * 1.3 + k * e, z = c.z - k * 1.3 - s * e; this.marks.put(i, x, w.groundAt(x, z, c.y) + .025, z, ink); } else this.marks.lift(); } else this.marks.lift();
    this.toldT = Math.max(0, (this.toldT || 0) - dt); const live = R.pts > 12, on = live || this.toldT > 0 || this.on || this.want; if (on !== this.el.classList.contains('on')) this.el.classList.toggle('on', on);
    if (live && R.pts !== before || live && !this.toldT) { this.el.classList.remove('lost'); this.toldT = 0; const t = 'R ' + Math.round(R.pts * R.mult / 10) + (R.mult > 1 ? ' ×' + R.mult : ''); if (this.t0 !== t) this.big.textContent = this.t0 = t; if (this.t1 !== R.line) this.small.textContent = this.t1 = R.line; }
    else if (!live && !this.toldT && this.t0 !== '') { this.big.textContent = this.t0 = ''; this.small.textContent = this.t1 = this.on ? 'Boost' : ''; }
    const m = Math.round(R.meter * 100) / 100; if (this.m0 !== m) this.el.style.setProperty('--m', this.m0 = m); const q = (1 + this.kick * .22).toFixed(2); if (this.k0 !== q) this.el.style.setProperty('--k', this.k0 = q);
  }
  *cars(c) { const L = this.w.sim; for (const a of L.actors.values()) if (a.kind === 'car' && !a.gone && a.tier === 'near' && !a.loose && (a.x || a.z)) { if (Math.abs(a.x - c.x) > 60 || Math.abs(a.z - c.z) > 60) continue; yield a; } }
  tell(big, small, lost = false) { this.big.textContent = this.t0 = big; this.small.textContent = this.t1 = small; this.el.classList.toggle('lost', lost); this.toldT = 1.8; this.kick = 1; }
  leave() { this.marks.leave(); this.el?.remove(); this.el = null; }
}
