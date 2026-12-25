// The basketball: a real ball you carry, bounce, aim and throw anywhere. It flies, hits walls, boards and rims, and rolls to a stop; the one in your hand and the one on the ground are the same ball.
import * as THREE from 'three';
import { wallHit } from './graffiti.js';

export const R = .12, RIM = .225, G = 9.81, BEST = .72;
const RIMAT = [0, 3.05, .3], BOARD = { x: .9, y0: 2.9, y1: 4, z: .025 };
const turn = (h, x, z) => { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [h.x + x * c + z * s, h.z - x * s + z * c]; };
/* the middle of a hoop's ring. h: { x, y, z, yaw } as stage.js puts the model down */
export const rimOf = h => { const [x, z] = turn(h, RIMAT[0], RIMAT[2]); return { x, y: h.y + RIMAT[1], z }; };
/* the throw that drops through a ring from here: a high arc, like a person's */
export function lob(o, t, deg = 54) { const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz) || .01, h = t.y - o.y; const a = Math.atan(Math.max(Math.tan(deg * Math.PI / 180), 1.2 + 2 * h / d)) /* never flatter than fifty degrees as it comes down, or it clips the ring */, c = Math.cos(a), v = Math.sqrt(G * d * d / (2 * c * c * Math.max(.05, d * Math.tan(a) - h))); return { vx: dx / d * v * c, vy: v * Math.sin(a), vz: dz / d * v * c, v }; }
/* how full the ring is after t seconds of holding: up in a little under a second, then back and forth */
export const charge = t => { const k = (t / .95) % 2; return k < 1 ? k : 2 - k; };
/* how far off a throw is: nothing in the good stretch, more the further from it */
export const miss = p => { const e = p - BEST; return Math.abs(e) < .075 ? 0 : (e - Math.sign(e) * .075) * .55; };
/* one step of flight. env: { ground(x, z, y), walls(a, d, len) -> wallHit's answer, boxes: [{ c, h, q }], hoops }. Answers what happened: 'floor', 'wall', 'rim', 'board', 'in' */
export function fly(b, dt, env) {
  const out = []; const n = Math.max(1, Math.ceil(dt * 240)), s = dt / n;
  const bounce = (nx, ny, nz, e, what) => { const v = b.vx * nx + b.vy * ny + b.vz * nz; if (v >= 0) return; b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; b.vz -= (1 + e) * v * nz; if (v < -.5) out.push([what, -v]); };
  for (let i = 0; i < n; i++) {
    b.vy -= G * s; const y0 = b.y, len = Math.hypot(b.vx, b.vz);
    if (env.walls && len > .05) { const w = env.walls(b, { x: b.vx / len, y: 0, z: b.vz / len }, len * s + R); if (w) bounce(w.nx, 0, w.nz, .62, 'wall'); }
    b.x += b.vx * s; b.y += b.vy * s; b.z += b.vz * s;
    for (const o of env.boxes || []) { const a = 2 * Math.atan2(o.q[1], o.q[3]), sn = Math.sin(a), cs = Math.cos(a), dx = b.x - o.c[0], dz = b.z - o.c[2], p = [dx * cs - dz * sn, b.y - o.c[1], dx * sn + dz * cs], q = p.map((v, k) => Math.max(-o.h[k], Math.min(o.h[k], v))), d = p.map((v, k) => v - q[k]); let l = Math.hypot(...d); if (l >= R) continue; let m = d; if (l < 1e-6) { const k = [0, 1, 2].sort((A, B) => (o.h[A] - Math.abs(p[A])) - (o.h[B] - Math.abs(p[B])))[0]; m = [0, 0, 0]; m[k] = Math.sign(p[k]) || 1; l = -(o.h[k] - Math.abs(p[k])); } else m = d.map(v => v / l); const N = [m[0] * cs + m[2] * sn, m[1], -m[0] * sn + m[2] * cs], push = R - l; b.x += N[0] * push; b.y += N[1] * push; b.z += N[2] * push; bounce(...N, .6, 'wall'); }
    for (const h of env.hoops || []) {
      const sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), dx = b.x - h.x, dz = b.z - h.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, ly = b.y - h.y; if (Math.abs(lx) > 1.4 || Math.abs(lz) > 1.6) continue;
      if (ly > BOARD.y0 - R && ly < BOARD.y1 + R && Math.abs(lx) < BOARD.x + R * .6 && Math.abs(lz) < BOARD.z + R) { const k = lz >= 0 ? 1 : -1; const back = k * (BOARD.z + R) - lz; b.x += sn * back; b.z += cs * back; bounce(sn * k, 0, cs * k, .62, 'board'); }
      const rx = lx - RIMAT[0], rz = lz - RIMAT[2], ry = ly - RIMAT[1], r = Math.hypot(rx, rz);
      if (r > 1e-4) { const ex = rx - rx / r * RIM, ez = rz - rz / r * RIM, l = Math.hypot(ex, ry, ez), lim = R + .012; if (l < lim && l > 1e-6) { const N = [ex / l, ry / l, ez / l], push = lim - l, wx = N[0] * cs + N[2] * sn, wz = -N[0] * sn + N[2] * cs; b.x += wx * push; b.y += N[1] * push; b.z += wz * push; bounce(wx, N[1], wz, .5, 'rim'); } }
      const was = y0 - h.y - RIMAT[1]; if (was > 0 && b.y - h.y - RIMAT[1] <= 0 && b.vy < 0 && r < RIM - .02 && !b.scored) { b.scored = true; out.push(['in', 1]); b.vx *= .35; b.vz *= .35; }
    }
    const g = env.ground(b.x, b.z, b.y); if (b.y < g + R) { b.y = g + R; const v = -b.vy; if (v > .55) { b.vy = v * .74; out.push(['floor', v]); } else b.vy = 0; const sx = (env.ground(b.x + .3, b.z, b.y) - env.ground(b.x - .3, b.z, b.y)) / .6, sz = (env.ground(b.x, b.z + .3, b.y) - env.ground(b.x, b.z - .3, b.y)) / .6; if (Math.abs(sx) + Math.abs(sz) < 1.2) { b.vx -= G * .6 * sx * s; b.vz -= G * .6 * sz * s; } const f = Math.exp(-(b.vy ? 6 : .9) * s); b.vx *= f; b.vz *= f; if (!b.vy && Math.hypot(b.vx, b.vz) < .12 && Math.hypot(sx, sz) < .05) { b.vx = b.vz = 0; } }
  }
  return out;
}
/* what is drawn in the middle of the screen: how hard you throw, and the stretch that goes in */
export const meter = (p, near) => { const a = v => { const t = (v * 270 - 135) * Math.PI / 180; return `${(Math.sin(t) * 24).toFixed(2)} ${(-Math.cos(t) * 24).toFixed(2)}`; }, arc = (u, v) => `M${a(u)}A24 24 0 ${(v - u) * 270 > 180 ? 1 : 0} 1 ${a(v)}`; return `<svg viewBox="-70 -70 140 140" width="140" height="140" fill="none" stroke-linecap="round"><circle r="1.8" fill="#fff" stroke="#000" stroke-opacity=".35"/>${p === null ? '' : `<path d="${arc(0, 1)}" stroke="#000" stroke-opacity=".4" stroke-width="7"/>${near ? `<path d="${arc(BEST - .075, BEST + .075)}" stroke="#fff" stroke-opacity=".45" stroke-width="7"/>` : ''}<path d="${arc(0, Math.max(.01, p))}" stroke="#fff" stroke-width="3.5"/>`}</svg>`; };

export class Ball {
  constructor(world) { this.w = world; this.b = null; this.t = 0; this.down = false; this.game = null; this.spin = new THREE.Vector3(1, 0, 0); this.stats = { thrown: 0, scored: 0, caught: 0 }; }
  get on() { return this.w.brawl.weapon === 'ball'; }
  /* in your hand, not lying somewhere */
  get have() { return !this.b; }
  mesh() {
    const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0xc8642a, roughness: .78 }), line = new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: .9 }); g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), skin));
    for (const [rx, ry, r, off] of [[0, 0, R, 0], [Math.PI / 2, 0, R, 0], [0, Math.PI / 2, R * .82, R * .57], [0, Math.PI / 2, R * .82, -R * .57]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .0035, 5, 36), line); m.rotation.set(rx, ry, 0); m.position.x = off; g.add(m); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  }
  say() { return this.b ? 'Basketball · go and get it' : 'Basketball'; }
  take() { this.w.say('Basketball · hold click or J, let go in the bright part of the ring · walk to the ball to pick it up · 8 put away', 5200); }
  /* the hoops round a place, found once a tile */
  hoops(x, z, r = 16) { const out = []; for (const S of this.w.stage?.sets.values() || []) { if (x < S.t.ox - r || z < S.t.oz - r || x > S.t.ox + 1000 + r || z > S.t.oz + 1000 + r) continue; S.hoops ||= S.L.items.filter(q => q[0] === 'hoop'); for (const q of S.hoops) { const h = { x: q[1] + S.t.ox, y: q[2], z: q[3] + S.t.oz, yaw: q[4] }; if (Math.hypot(h.x - x, h.z - z) < r) out.push(h); } } return out; }
  /* the hoop you are looking at */
  target() { const w = this.w, p = w.walker, d = w.a.camera.getWorldDirection(this.dir ||= new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1; let best = null, bd = .9; for (const h of this.hoops(p.x, p.z, 14)) { const t = rimOf(h), x = t.x - p.x, z = t.z - p.z, D = Math.hypot(x, z), k = (x * d.x + z * d.z) / (D * l || 1); if (D > .7 && k > bd) { bd = k; best = t; } } return best; }
  hand() { const p = this.w.walker, y = p.yaw; return { x: p.x + Math.sin(y) * .35 - Math.cos(y) * .18, y: p.y + 2.02, z: p.z + Math.cos(y) * .35 + Math.sin(y) * .18 }; }
  aimed(p) { const o = this.hand(), t = this.target(); if (t) { const v = lob(o, t), k = 1 + miss(p); return { o, t, vx: v.vx * k, vy: v.vy * (1 + miss(p) * .4), vz: v.vz * k }; } const d = this.w.a.camera.getWorldDirection(this.dir ||= new THREE.Vector3()), v = 3 + p * 12; return { o, t: null, vx: d.x * v, vy: d.y * v + 1.8 + p * 2.6, vz: d.z * v }; }
  throw(p) { const a = this.aimed(p), w = this.w; this.b = { ...a.o, vx: a.vx, vy: a.vy, vz: a.vz, age: 0, still: 0, clean: true, from: a.t ? Math.hypot(a.o.x - a.t.x, a.o.z - a.t.z) : 0 }; this.stats.thrown++; w.a.fx?.play?.('whoosh', .35); w.a.hap?.(); if (this.game) this.game.n++; w.life.event = 'throw'; }
  /* five throws at the hoop you chose */
  play(s, done) { this.game = { s, n: 0, hits: 0, done, x: s.x, z: s.z }; if (!this.on) this.w.brawl.equip('ball'); this.w.say('Five throws. Hold, and let go in the bright part of the ring', 4200); }
  end() { const G = this.game; this.game = null; G?.done?.(G.hits, G.n); }
  back() { this.b = null; this.stats.caught++; this.w.a.fx?.play?.('pickup', .4); this.w.a.hap?.(); }
  nib() { const p = this.down && !this.b ? charge(this.t) : null, near = p !== null && !!this.aim; return { key: 'ball' + (p === null ? '' : p.toFixed(2)) + near, svg: () => meter(p, near) }; }
  update(dt) {
    const w = this.w, B = w.brawl, me = w.walker, ox = w.origin.x, oz = w.origin.z; if (!this.on && !this.b && !this.m?.visible) { this.down = false; return; }
    if (!this.m) { this.m = this.mesh(); this.m.name = 'basketball'; w.group.add(this.m); } else if (!this.m.parent) w.group.add(this.m);
    if (this.on && (w.driving || w.home || w.tour?.mode)) B.holster(); const can = this.on && B.canAttack(), ch = w.a.character;
    if (this.on && ch?.gun && !ch.gun.userData.ball) { ch.setGunModel(this.mesh(), R * 2, -1); ch.gun.userData.ball = true; }
    /* hold and let go. Anything that takes the hands away drops the throw instead of making it */
    const press = can && !this.b && !!(B.held || B.mdown); if (press) { this.t = this.down ? this.t + dt : 0; this.down = true; this.aim = this.target(); const a = this.aim ? Math.atan2(this.aim.x - me.x, this.aim.z - me.z) : w.a.cam.yaw + Math.PI, d = Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)); me.yaw += d * Math.min(1, dt * 14); } else if (this.down) { this.down = false; if (can && !this.b && this.t > .05) this.throw(charge(this.t)); }
    if (this.on) B.aiming = press || !!(can && w.aim.r);
    if (ch?.gun && this.on) ch.gun.visible = !this.b && B.aiming;
    const b = this.b; let show = false;
    if (b) {
      b.age += dt; const near = Math.hypot(b.x - me.x, b.z - me.z), v = Math.hypot(b.vx, b.vz), hs = this.hoops(b.x, b.z, 9), recs = [...w.bi.near(b.x, b.z, 4 + v * .1)], boxes = w.stage?.boxes(b.x, b.z, 2.5) || [];
      for (const [what, k] of fly(b, Math.min(dt, .05), { ground: (x, z, y) => w.groundAt(x, z, y), walls: (o, d, l) => wallHit(recs, o, d, Math.max(.06, l)), boxes, hoops: hs })) { if (what === 'in') { this.stats.scored++; if (this.game) this.game.hits++; w.life.event = 'hoop'; w.a.hap?.(); w.a.fx?.play?.('whoosh', .5); w.say((b.clean ? 'Swish' : 'It drops') + (b.from > 6.6 ? ' · from way out' : '') + (this.game ? ` · ${this.game.hits} of ${this.game.n}` : ''), 1800); } else { if (what === 'rim' || what === 'board') b.clean = false; w.a.fx?.play?.(what === 'rim' ? 'barrel' : 'thud', Math.min(.5, k * .07), { x: b.x - ox, y: b.y, z: b.z - oz }); } }
      const roll = Math.hypot(b.vx, b.vz); if (roll > .05) { this.spin.set(b.vz / roll, 0, -b.vx / roll); this.m.rotateOnWorldAxis(this.spin, roll / R * dt * (b.vy ? .35 : 1)); }
      show = true; this.m.position.set(b.x - ox, b.y, b.z - oz);
      const level = Math.abs(b.y - me.y - .9) < 1.4; if (b.age > .6 && near < 1.05 && level && !w.driving && !w.home) this.back(); else if (near > 45 || b.age > 90 || !Number.isFinite(b.x + b.y + b.z)) { this.b = null; if (this.on) w.say('Someone throws the ball back to you', 2200); }
      if (this.game && this.game.n >= 5 && (b.scored && b.age > .4 || b.age > 3.2)) this.end();
    } else if (can && !B.aiming && !me.swimming) {
      /* bounced beside you as you go; the floor takes it halfway through each beat */
      const beat = me.speed > .4 ? .56 : .72, k0 = this.k || 0, k = this.k = (k0 + dt / beat) % 1, h = me.speed > 5 ? 1.02 : .92, y = h - (h - R) * (1 - Math.abs(2 * k - 1)) ** (k < .5 ? 1.7 : .8), s = me.yaw, f = .24 + Math.min(.3, me.speed * .05); if (k0 < .5 && k >= .5) w.a.fx?.play?.('thud', .1, { x: me.x - ox, y: me.y, z: me.z - oz });
      const x = me.x + Math.sin(s) * f - Math.cos(s) * .34, z = me.z + Math.cos(s) * f + Math.sin(s) * .34; this.m.position.set(x - ox, Math.max(me.y, me.onGround === false ? me.y : w.groundAt(x, z, me.y + .5)) + y, z - oz); this.m.rotateOnWorldAxis(this.spin.set(Math.cos(s), 0, -Math.sin(s)), dt * 5); show = true;
    }
    this.m.visible = show;
    if (this.game && (Math.hypot(me.x - this.game.x, me.z - this.game.z) > 24 || !this.on && !b)) { if (this.game.n) this.end(); else { this.game = null; } }
  }
  clear() { this.b = null; this.game = null; this.down = false; this.m?.removeFromParent(); }
}
