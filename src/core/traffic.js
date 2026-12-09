import { Car } from './vehicle.js';
import { AiDriver } from './aidriver.js';
import { stream } from './rng.js';
const RND = stream('core/traffic');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const COLORS = ['#c9c9c9', '#2a2d33', '#8a1f1f', '#2b4f7a', '#d8d2c4', '#3d5a3a', '#b88a2a'];
const MODELS = ['coupe', 'compact', 'utility'];
// NPC traffic. Drivers follow the city plan's real roads (left-hand, like the Cape Town reference), choose straight / left / right at every junction, and obey the same
// vehicle physics as the player through the same {thr, str, brk, hb} input (aidriver.js). They watch a cone ahead for cars, the player on foot and pedestrians, brake to a
// stop behind them, honk when held up, overtake into the empty oncoming lane after a few seconds, and panic-brake (and honk) at a fast near-miss or a nearby crash.
// Not modelled: traffic signals (right of way at a junction is by who is already inside it), parking, lane changes other than overtaking.
export class Traffic {
  constructor(app, plan, count) {
    this.a = app; this.plan = plan; this.t = 0; this.list = []; this.hits = 0;
    const R = app.lv.rt, P = app.player, lines = plan.lines, n = lines.length - 1;
    for (let k = 0; k < count; k++) {
      for (let tries = 0; tries < 30; tries++) {
        const li = Math.floor(RND() * (n + 1)), axis = RND() < 0.5 ? 'x' : 'z', dir = RND() < 0.5 ? 1 : -1, u = (RND() * 2 - 1) * (plan.half - 6), T = this.place(axis, li, dir, u);
        if (Math.hypot(T.x - P.pos.x, T.z - P.pos.z) < 28 || this.list.some(o => Math.hypot(o.car.cp.x - T.x, o.car.cp.z - T.z) < 16)) continue;
        // not inside a junction box at spawn
        if (this.inJunction(T.x, T.z, 3)) continue;
        const car = new Car(app, T.x, T.y, T.z, T.yaw, { color: COLORS[Math.floor(RND() * COLORS.length)], profile: MODELS[Math.floor(RND() * 3)], id: 'traffic' + k, detailDistance: 36 });
        car.autoLights = true; car.traffic = true; car.ai = new AiDriver(car, { skill: 0.3 + RND() * 0.08, wobble: 0.01 }); R.cars.push(car);
        this.list.push({ car, axis, li, dir, blockT: 0, honkCd: RND() * 3, panic: 0, ov: 0, turn: null, lastJ: null, id: k, anger: 0 });
        break;
      }
    }
  }
  /** Point on lane `li` of `axis` at coordinate u, heading dir, left-hand traffic. */
  place(axis, li, dir, u) {
    const L = this.plan.lines[li], off = L.hw * 0.36, T = this.a.terrain;
    // axis x runs along x at z = L.pos, heading +x is yaw pi/2; axis z runs along z at x = L.pos, heading +z is yaw 0. Left of heading (x,z) is (-hz, hx)... in this engine (cos yaw, -sin yaw) is right.
    const yaw = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI), hx = Math.sin(yaw), hz = Math.cos(yaw), lx = -Math.cos(yaw), lz = Math.sin(yaw);
    const bx = axis === 'x' ? u : L.pos, bz = axis === 'x' ? L.pos : u, x = bx + lx * off, z = bz + lz * off;
    return { x, z, y: T.hAt(x, z) + 0.2, yaw, hx, hz, lx, lz, bx, bz };
  }
  inJunction(x, z, pad = 0) { const ls = this.plan.lines; let ix = false, iz = false; for (const L of ls) { if (Math.abs(x - L.pos) < L.hw + pad) ix = true; if (Math.abs(z - L.pos) < L.hw + pad) iz = true; } return ix && iz; }
  tick(dt) {
    this.t += dt; const A = this.a, P = A.player, R = A.lv.rt, plan = this.plan, lines = plan.lines, n = lines.length - 1, others = R.cars, actors = A.combat ? A.combat.actors : [];
    const pc = A.driving; const horn = (T, c) => { const d = Math.hypot(c.cp.x - P.pos.x, c.cp.z - P.pos.z); if (d < 70 && A.fx) A.fx.play('horn', clamp(0.7 - d / 110, 0.08, 0.6)); T.honkCd = 1.6 + RND() * 1.2; A.events && A.events.emit('traffic.honk', { car: c.id }); };
    for (const T of this.list) {
      const c = T.car; if (c.driven) { T.freed = true; continue; }   // somebody took the wheel: the NPC is gone from this car
      const yaw = c.yaw(), hx = Math.sin(yaw), hz = Math.cos(yaw), lx = -Math.cos(yaw), lz = Math.sin(yaw), sp = c.speed, p = c.cp;
      if (Math.abs(p.x) > plan.half + 14 || Math.abs(p.z) > plan.half + 14) { const q = this.place(T.axis, T.li, T.dir, 0), qq = this.place('x', Math.floor(n / 2), 1, 0); c.reset(qq.x, qq.y, qq.z, qq.yaw); T.axis = 'x'; T.li = Math.floor(n / 2); T.dir = 1; T.turn = null; void q; continue; }
      T.honkCd -= dt; T.panic = Math.max(0, T.panic - dt); T.anger = Math.max(0, T.anger - dt);
      // ---- junction choice: next crossing line ahead along the current line
      const u = T.axis === 'x' ? p.x : p.z, ahead = T.dir;
      let next = -1; for (let i = 0; i <= n; i++) { const d = (lines[i].pos - u) * ahead; if (d > -0.5 && (next < 0 || d < (lines[next].pos - u) * ahead)) next = i; }
      const gapJ = next >= 0 ? (lines[next].pos - u) * ahead : 1e9;
      if (T.lastJ !== null && gapJ > 30) T.lastJ = null;
      if (next >= 0 && gapJ < 16 && T.turn === null && T.lastJ !== next) {
        // straight, left or right; the ring road can't be left, and the road's end forces a turn
        const opts = []; const ownI = T.li, crossPos = lines[next].pos;
        const canStraight = (() => { for (let i = 0; i <= n; i++) if ((lines[i].pos - u) * ahead > lines[next].hw + 1 && i !== next && (lines[i].pos - u) * ahead > (crossPos - u) * ahead) return true; return false; })();
        if (canStraight) opts.push('s', 's', 's');
        // heading (hx,hz): the cross road's two directions are +/- the other axis
        for (const side of ['l', 'r']) { const tdir = T.axis === 'x' ? (side === 'l' ? (ahead > 0 ? 1 : -1) : (ahead > 0 ? -1 : 1)) : (side === 'l' ? (ahead > 0 ? -1 : 1) : (ahead > 0 ? 1 : -1)); const co = lines[ownI].pos; if ((tdir > 0 && ownI >= n) || (tdir < 0 && ownI <= 0)) continue; opts.push(side); void co; T['d' + side] = tdir; }
        T.turn = opts.length ? opts[Math.floor(RND() * opts.length)] : 's'; T.turnAt = next;
      }
      if (T.turn !== null && next >= 0 && T.turnAt === next && gapJ < 4.2) {
        const oldLi = T.li; if (T.turn !== 's') { const tdir = T['d' + T.turn]; const newAxis = T.axis === 'x' ? 'z' : 'x'; T.axis = newAxis; T.li = next; T.dir = tdir; T.lastJ = oldLi; } else T.lastJ = T.turnAt;
        T.turn = null;
      }
      // ---- lane target: a point `L` ahead on the current lane (shifted over while overtaking)
      const look = 9 + sp * 0.55, Ln = lines[T.li], off = Ln.hw * 0.36 * (T.ov > 0 ? -1 : 1);
      const ua = T.axis === 'x' ? p.x : p.z, ub = ua + T.dir * look, uc = ub + T.dir * look;
      const yawL = T.axis === 'x' ? (T.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (T.dir > 0 ? 0 : Math.PI), llx = -Math.cos(yawL), llz = Math.sin(yawL);
      const g = (uu) => ({ x: (T.axis === 'x' ? uu : Ln.pos) + llx * off, z: (T.axis === 'x' ? Ln.pos : uu) + llz * off, fx: Math.sin(yawL), fz: Math.cos(yawL) });
      c.ai.drive([g(ub), g(uc)], 0, dt);
      const I = c.input;
      // ---- awareness: nearest thing in the cone ahead (cars, the player on foot, pedestrians, a car inside the next junction)
      let gap = 1e9, what = null, ovClear = true; const scan = 7 + sp * 1.3;
      const look1 = (ox, oz, ovx, ovz, kind, o, width) => {
        const dx = ox - p.x, dz = oz - p.z, along = dx * hx + dz * hz, lat = dx * lx + dz * lz;
        const wd = kind === 'car' && Math.hypot(ovx, ovz) < 0.6 ? 1.25 : width; if (along > 0.3 && along < scan && Math.abs(lat) < wd && along - 2.4 < gap) { gap = along - 2.4; what = { kind, o, along, lat, sp: Math.hypot(ovx, ovz) }; }
        // is the oncoming lane empty for an overtake?  (it sits one lane width to my right in this engine's frame)
        if (along > -6 && along < 28 && Math.abs(lat + Ln.hw) < 2.2) ovClear = false;
        // a fast near-miss: something closing on me quickly and very close
        const rvx = ovx - c.vel.x, rvz = ovz - c.vel.z, d = Math.hypot(dx, dz), closing = d > 0.1 ? -(rvx * dx + rvz * dz) / d : 0;
        if (kind === 'car' && d < 13 && closing > 9 && Math.hypot(ovx, ovz) > 9 && T.panic <= 0) { T.panic = 1.4; if (T.honkCd <= 0) horn(T, c); }
      };
      for (const o of others) { if (o === c) continue; if (Math.hypot(o.cp.x - p.x, o.cp.z - p.z) > 60) continue; look1(o.cp.x, o.cp.z, o.vel.x, o.vel.z, 'car', o, 2.0); }
      if (!pc && P && P.alive) look1(P.pos.x, P.pos.z, P.vel ? P.vel.x : 0, P.vel ? P.vel.z : 0, 'player', P, 1.5);
      for (const a of actors) { if (!a.alive || a === P || Math.hypot(a.pos.x - p.x, a.pos.z - p.z) > scan + 4) continue; look1(a.pos.x, a.pos.z, a.vel ? a.vel.x : 0, a.vel ? a.vel.z : 0, 'ped', a, 1.5); }
      // right of way: a car already inside the junction I am about to enter
      T.ignoreJ = Math.max(0, (T.ignoreJ || 0) - dt); if (T.blockT > 7 && T.what && T.what.kind === 'junction') T.ignoreJ = 6;
      if (next >= 0 && gapJ < 14 && gapJ > lines[next].hw && !T.ignoreJ) { const J = lines[next], jx = T.axis === 'x' ? J.pos : lines[T.li].pos, jz = T.axis === 'x' ? lines[T.li].pos : J.pos; for (const o of others) { if (o === c) continue; if (Math.abs(o.cp.x - jx) < J.hw + 1.5 && Math.abs(o.cp.z - jz) < lines[T.li].hw + 1.5 && Math.abs(o.vel.x * hx + o.vel.z * hz) < 4) { const gj = gapJ - J.hw - 1; if (gj < gap) { gap = gj; what = { kind: 'junction', o, along: gj }; } } } }
      // ---- respond: stop behind it, with a comfortable deceleration; hard stop when panicked
      T.what = what && { kind: what.kind, id: what.o && (what.o.id || what.o.name), gap: +gap.toFixed(1), lat: what.lat && +what.lat.toFixed(1) }; const ob = what ? what.sp || 0 : 0;
      if (what && gap < 1e8) {
        const vMax = Math.max(0, Math.sqrt(Math.max(0, gap - 1.2) * 2 * 4.5) + ob * 0.8 - (T.panic > 0 ? 6 : 0));
        if (sp > vMax) { I.thr = 0; I.brk = clamp((sp - vMax) / 5 + (gap < 3 ? 0.5 : 0), 0.2, 1); }
        else if (gap < 6) { I.thr = Math.min(I.thr, 0.25); }
        if (gap < 1.4 || T.panic > 0 && sp > 2) I.brk = 1;
        if (sp < 0.8 && gap < 3.5) { I.hb = 1; I.thr = 0; I.brk = 0; T.blockT += dt; } else I.hb = 0;
      } else { T.blockT = Math.max(0, T.blockT - dt * 2); if (T.panic > 0) { I.thr = 0; I.brk = 1; } }
      // held up: honk, and after a few seconds go round if the oncoming lane is empty (not for pedestrians in the road, or a car stopped at the junction)
      if (T.blockT > 2.2 && T.honkCd <= 0 && what && what.kind !== 'junction') horn(T, c);
      if (T.blockT > 5.5 && what && (what.kind === 'car' || what.kind === 'player') && ovClear && T.ov <= 0 && what.sp < 1) { T.ov = 6; T.blockT = 0; T.ovObs = what.o; }
      if (T.ov > 0) { T.ov -= dt; const ob2 = T.ovObs; if (ob2) { const q = ob2.cp || ob2.pos, al = (q.x - p.x) * hx + (q.z - p.z) * hz; if (al > -4.5) T.ov = Math.max(T.ov, 0.6); else T.ov = 0; } if (T.ov <= 0) T.ovObs = null; }
      // a bump to this car: it stops, leans on the horn for a moment
      if (c.hitT > 0) { c.hitT -= dt; }
    }
  }
  /** A crash anywhere near makes every driver in earshot brake and honk. */
  alarm(x, z, r = 24) { for (const T of this.list) { const c = T.car; if (!c.driven && Math.hypot(c.cp.x - x, c.cp.z - z) < r) { T.panic = Math.max(T.panic, 1.6); T.anger = 3; } } }
  dispose() { const R = this.a.lv && this.a.lv.rt; for (const T of this.list) { if (T.car.driven) continue; T.car.dispose(); if (R) { const i = R.cars.indexOf(T.car); if (i >= 0) R.cars.splice(i, 1); } } this.list = []; }
}
