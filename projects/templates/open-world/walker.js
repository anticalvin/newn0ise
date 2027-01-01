// You on foot. The stick or the keys say where you want to go; the body has weight and gets there: it builds up speed, leans into a turn, plants a foot to turn back, slides along a wall it
// runs into and feels it. Kinematic, on the streamed ground (see vehicle.js for why). The moves over things come from parkour.js, the poses from src/core/character.js.
import { MOTION } from '../../../src/core/charmotion.js';   // mantle heights and durations come from the shared traversal profile
import { LOCO } from '../../../src/core/locomotion.js';   // how long an early or a late jump still counts: one number for every character
import { traverse } from './parkour.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const PACE = { walk: 1.55, run: 4.5, sprint: 6.1, aim: 1.75, swim: 1.65, crawl: 2.8, duck: 1.4 };   // m/s
const TIME = { over: .5, climbover: 1.05, vault: .5, high: .85 }, HOP = .82;   // HOP: the highest thing you go over without asking, when nobody pressed run

export const SLIDE = { from: 4.2, kick: 7.4 };

export class Walker {
  constructor() { this.x = 0; this.z = 0; this.y = 0; this.vy = 0; this.yaw = 0; this.speed = 0; this.onGround = true; this.vx = 0; this.vz = 0; this.grade = this.leanF = this.leanR = this.landT = this.fresh = this.touch = this.cool = this.ask = 0; this.late = 9; this.top = null; this.auto = this.hop = false; this.face = null; this.bump = null; this.duck = false; this.low = 0; this.slide = null; }
  /* down low, up again, or, from a run, down and sliding. Returns what happened, or null when the body has something else to do */
  crouch() {
    if (this.c || this.m || this.swimming || !this.onGround) return null; if (this.slide) { this.slide = null; this.duck = true; return 'low'; }
    if (this.speed > SLIDE.from && this.face === null) { this.slide = { t: 0, v: Math.max(this.speed + 1.3, SLIDE.kick), x: this.vx / this.speed, z: this.vz / this.speed }; this.duck = false; return 'slide'; }
    this.duck = !this.duck; return this.duck ? 'low' : 'up';
  }
  /* a slide keeps its line, bends a little with the stick, runs further downhill, and ends on your feet if you are still running */
  stepSlide(dt, mx, mz, run) {
    const s = this.slide; s.t += dt; s.v = Math.max(0, s.v - (5.2 + this.grade * 14) * dt); const m = Math.hypot(mx, mz); if (m > .2) { const a = Math.atan2(s.x, s.z), d = wrap(Math.atan2(mx, mz) - a), n = a + clamp(d, -1.1 * dt, 1.1 * dt); s.x = Math.sin(n); s.z = Math.cos(n); }
    this.vx = s.x * s.v; this.vz = s.z * s.v; this.speed = s.v; this.running = this.turning = false; if (s.v < 2.6 || s.t > 1.5 || !this.onGround) { this.slide = null; this.duck = this.onGround && !(run || m > .6); this.fresh = .6; }
  }
  /* turn what you ask for into a velocity */
  steer(dt, mx, mz, run) {
    const ask = Math.hypot(mx, mz), slow = !run && this.top !== null && !this.swimming, want = slow && ask > .05 ? 1 : Math.min(1, ask), moving = want > .05, swim = !!this.swimming, mul = this.mul || 1; let sp = Math.hypot(this.vx, this.vz);
    this.running = !!run && want > .1; const straight = this.running && sp > PACE.run * .9 && !this.turning; this.fresh = clamp(this.fresh + (straight ? dt : -dt * 3), 0, 1.5);   // a sprint builds up
    if (this.face !== null && !swim) {   // aiming or in a fight: feet go where you ask, eyes stay on the target
      const top = (this.duck ? PACE.duck : run ? 2.9 : PACE.aim) * mul, k = 1 - Math.exp(-(moving ? 5.5 : 8) * dt), s = moving ? top / Math.max(1, ask) : 0; this.vx += (mx * s - this.vx) * k; this.vz += (mz * s - this.vz) * k; this.speed = Math.hypot(this.vx, this.vz); this.turning = false; return;
    }
    const top = swim ? (run ? PACE.crawl : PACE.swim) * mul : (run ? PACE.run + (PACE.sprint - PACE.run) * ease(this.fresh / 1.5) : slow ? this.top : PACE.walk) * mul * (this.duck && !swim ? Math.min(1, PACE.duck / (slow ? Math.max(PACE.duck, this.top) : PACE.walk)) : 1) * (1 - .38 * ease((this.grade - .15) / .75)), goal = Math.atan2(mx, mz); let dir = sp > .3 ? Math.atan2(this.vx, this.vz) : moving ? goal : this.yaw; this.turning = false;
    if (!moving) sp = Math.max(0, sp - (swim ? .5 + sp * 1.1 : 2.6 + sp * 1.9) * dt);   // water lets you glide, tar does not
    else {
      const off = wrap(goal - dir);
      if (!swim && (sp > 2.6 || this.plant) && Math.abs(off) > 2.1) { this.turning = this.plant = true; sp = Math.max(0, sp - 13 * dt); if (sp < 1.1) { dir = goal; this.plant = false; } }   // turning back at a run: plant, then go
      else {
        this.plant = false; const rate = swim ? 3 : 7.6 / (1 + sp * .26) + 11 * Math.max(0, 1 - sp / 2.6);   /* slow feet turn on the spot, fast ones need room */ dir += clamp(off, -rate * dt, rate * dt); this.turning = Math.abs(off) > .5;
        const aim = top * want * (1 - (sp > 2.4 ? .4 : .15) * Math.min(1, Math.abs(off) / 1.6)), up = swim ? 2.8 : run || slow && sp > PACE.walk ? 2.1 + 3.6 * Math.max(0, 1 - sp / PACE.run) : 4.2; sp = sp < aim ? Math.min(aim, sp + up * dt) : Math.max(aim, sp - (swim ? 2 : 9) * dt);
      }
    }
    this.vx = Math.sin(dir) * sp; this.vz = Math.cos(dir) * sp; this.speed = sp;
  }
  /* what the body does about it: which way it faces and how it leans */
  carry(dt, v0) {
    const goal = this.face !== null ? this.face : this.speed > .15 ? Math.atan2(this.vx, this.vz) : this.yaw, before = this.yaw; this.yaw += wrap(goal - this.yaw) * (1 - Math.exp(-(this.swimming ? 6 : this.face !== null ? 13 : 9) * dt));
    const rate = clamp(wrap(this.yaw - before) / Math.max(dt, 1e-3), -7, 7), acc = (this.speed - v0) / Math.max(dt, 1e-3);
    this.leanR += (clamp(-rate * this.speed / 15, -.9, .9) - this.leanR) * Math.min(1, dt * 7); this.leanF += (clamp(acc / 7, -1, 1) - this.leanF) * Math.min(1, dt * 9); this.landT *= Math.exp(-6.5 * dt);
  }
  update(dt, mx, mz, run, jump, w) {
    this.cool = Math.max(0, this.cool - dt); this.touch = Math.max(0, this.touch - dt); this.bump = null;
    this.ask = jump ? LOCO.jbuf + dt : Math.max(0, this.ask - dt); if (this.onGround) { this.late = 0; this.hop = false; } else this.late += dt;   // pressed a little early: it waits for the ground
    if (this.m || this.c) this.low *= Math.exp(-12 * dt); if (this.m) {
      if(this.m.barrier && !w.barrierLanding?.(this.m.to.x,this.m.to.y,this.m.to.z) || this.m.roof && !w.roofLanding?.(this.m.to.x,this.m.to.y,this.m.to.z)){this.m=null;this.onGround=false;this.vy=0;this.cool=.3;return;}
      Object.assign(this.m, { mx, mz, run }); this.stepMantle(dt); return;
    }
    if (this.c) { this.ask = 0; this.stepClimb(dt, run, jump, w); return; }
    this.low += ((this.slide ? 1 : this.duck && !this.swimming ? .62 : 0) - this.low) * (1 - Math.exp(-12 * dt)); if (this.swimming || jump) { this.duck = false; if (this.slide && jump) { this.vx *= .94; this.vz *= .94; this.slide = null; } }
    if (this.duck && run && Math.hypot(mx, mz) > .5) this.duck = false;   // asked to run: up and away
    if (this.duck && this.onGround && !this.cool && w.brink && Math.hypot(mx, mz) > .4) { const d = Math.hypot(mx, mz), c = w.brink(this.x, this.y, this.z, mx / d, mz / d); if (c) { this.duck = false; this.c = c; this.vx = this.vz = this.vy = this.speed = 0; this.onGround = false; this.face = null; this.leanF = this.leanR = 0; this.onGrip?.(); return; } }
    const ready = this.onGround || !this.hop && !this.swimming && this.vy <= 0 && this.late <= LOCO.coyote, go = this.ask > 0 && ready;   // pressed a little late: the edge still counts
    const v0 = this.speed, vx0 = this.vx, vz0 = this.vz; if (this.slide) this.stepSlide(dt, mx, mz, run); else this.steer(dt, mx, mz, run); this.carry(dt, v0);
    // over the thing in front: at a run without asking, or when you jump at it
    if (!this.swimming && !this.cool && w.near && ready && Math.hypot(mx, mz) > .1 && (go || this.onGround && this.speed > 3.6)) {
      const d = Math.hypot(mx, mz), ux = mx / d, uz = mz / d, reach=go ? 1.15 + this.speed * .06 : .42 + this.speed * .1,
        m = (go&&this.onGround&&w.barrierMantle?.(this.x,this.y,this.z,ux,uz,reach)) || traverse(w, this.x, this.z, this.y, ux, uz, reach) || (go&&this.onGround&&w.roofMantle?.(this.x,this.y,this.z,ux,uz,reach));
      if (m && (go || m.type === 'over' && (!this.auto || m.height <= HOP) && (this.vx * ux + this.vz * uz) > 3.4)) { this.begin(m, ux, uz); return; }
    }
    // no way over it: up it. From the ground when you jump at it; in the air whenever you fly into something and keep going
    if (!this.swimming && !this.cool && w.grip && Math.hypot(mx, mz) > .3 && (ready ? go : this.vy < 3.4 && w.high?.(this) > .42)) {
      const d = Math.hypot(mx, mz), c = w.grip(this.x, this.y, this.z, mx / d, mz / d, this.onGround ? 1 : .62 + this.speed * .05); if (c) { this.ask = 0; this.c = c; if (this.onGround) c.run(this.speed); this.vx = this.vz = this.vy = this.speed = 0; this.onGround = false; this.face = null; this.leanF = this.leanR = 0; this.onGrip?.(); return; }
    }
    let nx = this.x + (vx0 + this.vx) / 2 * dt, nz = this.z + (vz0 + this.vz) / 2 * dt;   // the way between the two speeds: you stop in the same place at any frame rate
    const r = w.resolve(nx, nz, 0.38, null);
    if (r.moved) {   // slide along it: only the part of the speed that goes into the wall is lost
      const px = r.x - nx, pz = r.z - nz, n = Math.hypot(px, pz); if (n > 1e-5) { const ax = px / n, az = pz / n, into = -(this.vx * ax + this.vz * az); if (into > 0) { this.vx += ax * into; this.vz += az * into; this.speed = Math.hypot(this.vx, this.vz); if (!this.touch && into > 1.5) this.bump = { x: -ax, z: -az, force: into }; if (into > .05) this.touch = .3; } }
      /* caught on the end of something with free floor beside it: a shoulder's turn and past it, instead of standing there pushing */
      const ask = Math.hypot(mx, mz); if (ask > .3 && this.speed < .5 && this.onGround) { const ux = mx / ask, uz = mz / ask; for (const s of [this.slip || 1, -(this.slip || 1)]) { const sx = uz * s, sz = -ux * s, tx = this.x + sx * .3 + ux * .22, tz = this.z + sz * .3 + uz * .22; if (w.resolve(tx, tz, .38, null).moved || w.resolve(this.x + sx * .12, this.z + sz * .12, .38, null).moved) continue; this.slip = s; this.vx += sx * .9; this.vz += sz * .9; this.speed = Math.hypot(this.vx, this.vz); break; } }
    }
    nx = r.x; nz = r.z;
    const support = (x,z,y) => w.walkGroundAt ? w.walkGroundAt(x,z,y) : w.groundAt(x,z,y);
    const g0 = support(this.x, this.z, this.y), g1 = support(nx, nz, this.y), run1 = Math.hypot(nx - this.x, nz - this.z);
    if ((!w.ocean && g1 < -1.1) || (this.onGround && run1 > 1e-4 && (g1 - g0) / run1 > 1.1 && g1 - g0 > 0.5)) { this.vx = this.vz = 0; this.speed = 0; }   // deep sea or a cliff: stop
    else if (this.cliffs && w.near && this.onGround && this.speed > 0.3 && this.probe(g0, w)) { /* outdoors only: the side of a staircase is no ledge. A mantle began, or the rock is too steep to walk */ if (!this.m) { this.vx *= 0.2; this.vz *= 0.2; this.speed = 0; } }
    else { this.x = nx; this.z = nz; }
    this.grade += ((run1 > 1e-3 ? clamp((g1 - g0) / run1, -1, 1) : 0) - this.grade) * (1 - Math.exp(-4 * dt));
    const floor = support(this.x, this.z, this.y), ground = Math.max(floor,w.topAt?.(this.x,this.z,this.y)??-Infinity,w.barrierSupport?.(this.x,this.z,this.y)??-Infinity,w.roofSupport?.(this.x,this.z,this.y)??-Infinity);
    const fresh = (w.freshAt || w.waterAt)?.call(w, this.x, this.z) ?? null, sea = fresh !== null ? fresh : w.ocean && ground < 0 ? w.ocean.heightAt(this.x,this.z) : -Infinity, bed = fresh !== null ? ground - fresh : ground;
    const pool = w.waterAt ? .45 : 0;   /* a roof pool is waist deep: you swim in it as soon as you push off */
    this.swimming = bed < (this.swimming ? -.75 : -1.05) + pool && this.y < sea+.12;
    this.swim = (this.swim||0) + (Number(this.swimming)- (this.swim||0))*(1-Math.exp(-6*dt));
    if(this.swim<.01)this.swim=0;
    if(this.swimming){
      this.onGround=false; this.ask=0; this.hop=true;
      const D=this.dive||0; this.vy += ((sea-.95-D-this.y)*30-9*this.vy)*dt;
      this.y=Math.max(ground,sea-1.16-D-(D>.1?.3:0),this.y+this.vy*dt);
      return;
    }
    // Follow curbs and shallow downhill steps without starting a fall animation.
    if (this.onGround && !go && this.y-ground<=Math.max(.26,run1*1.2) && ground-this.y<=.5) {
      this.y=ground; this.vy=0; return;
    }
    if (go) { this.vy = 4.7 + Math.min(.6, this.speed * .09); this.onGround = false; this.hop = true; this.ask = 0; }
    const vy0 = this.vy; this.vy -= (this.vy < 0 ? 21 : 17) * dt; this.y += (vy0 + this.vy) / 2 * dt;   // hangs a touch at the top, comes down with weight
    if (this.y <= ground) { if (!this.onGround && this.vy < -3) { this.landT = clamp(-this.vy / 13, .15, 1); this.onLand?.(-this.vy); } this.y = ground; this.vy = 0; this.onGround = true; } else if (this.y > ground + 0.05) this.onGround = false;
    if (this.onGround && ground - this.y < 0.6) this.y = ground;
  }
  begin(m, ux, uz) {
    const keep = Math.max(0, this.vx * ux + this.vz * uz), long = Math.hypot(m.to.x - this.x, m.to.z - this.z) + .2; this.ask = 0; this.hop = true; this.m = { ...m, t: 0, dur: m.type === 'over' ? clamp(long / Math.max(3.4, keep), .4, .85) : m.type === 'vault' ? clamp(long / Math.max(2.6, keep * .8), .38, TIME.vault) : TIME[m.type], from: { x: this.x, y: this.y, z: this.z }, dir: { x: ux, z: uz }, keep }; this.yaw = Math.atan2(ux, uz); this.vx = this.vz = this.vy = 0; this.onGround = false; this.landT = 0; if (this.onMantle) this.onMantle(m.type, m.height);
  }
  /* on a wall (climb.js). this.pad: the stick itself, right and up, because on a wall up is up wherever you look */
  stepClimb(dt, run, jump, w) {
    const c = this.c, p = this.pad || { x: 0, y: 0 }, out = c.step(dt, p.x, p.y, run, jump, (x, z, y) => w.groundAt(x, z, y)); this.x = c.x; c.lift *= Math.exp(-9 * dt); this.y = c.y + c.lift; this.z = c.z; this.yaw += wrap(c.yaw - this.yaw) * (1 - Math.exp(-14 * dt)); this.vx = this.vz = this.vy = 0; this.speed = 0; this.onGround = false; if (!out) return; this.c = null;
    if (out.top) { this.begin(out.top, -c.nx, -c.nz); return; } this.cool = .3; if (out.off) { [this.vx, this.vy, this.vz] = out.off; this.speed = Math.hypot(this.vx, this.vz); this.yaw = Math.atan2(this.vx, this.vz); } else { this.onGround = true; this.vy = 0; }
  }
  letGo() { this.c = null; this.cool = .45; }
  /* Mountain rock: ground steeper than about 45 degrees ahead stops you, unless the ledge is a mantle (shared traversal limits: vault up to 1.05 m, climb up to 1.75 m) or a marked scramble. True if blocked or mantling. */
  probe(g0, w) {
    const d = Math.hypot(this.vx, this.vz) || 1, ux = this.vx / d, uz = this.vz / d, reach = 0.9, gp = w.groundAt(this.x + ux * reach, this.z + uz * reach, this.y) - g0;
    if (gp / reach <= 1.0) return false; if (w.summit && w.summit.climbAllowed(this.x, this.z)) return false;
    const P = MOTION.mantle, top = w.groundAt(this.x + ux * (reach + 0.9), this.z + uz * (reach + 0.9), this.y) - g0;
    if (gp >= P.minLow && gp <= P.high && top >= gp - 0.35 && !this.cool) { this.begin({ type: gp <= P.vault ? 'vault' : 'high', height: gp, edge: { x: this.x + ux * .6, y: this.y + gp, z: this.z + uz * .6 }, to: { x: this.x + ux * (reach + 0.5), y: this.y + gp, z: this.z + uz * (reach + 0.5) } }, ux, uz); return true; }
    return true;
  }
  stepMantle(dt) {
    const m = this.m, x0 = this.x, z0 = this.z; m.t += dt; const k = m.k = clamp(m.t / m.dur, 0, 1), F = m.from, T = m.to, mix = q => { this.x = F.x + (T.x - F.x) * q; this.z = F.z + (T.z - F.z) * q; }; this.vy = 0; this.onGround = false;
    if (m.type === 'over') { mix(k); const lift = m.edge.y + .1 - F.y, end = T.y - F.y; this.y = F.y + end * k + Math.sin(Math.min(1, k * 1.02) * Math.PI) ** .8 * Math.max(.1, lift - end * .5); }
    else if (m.type === 'climbover') {   // hang, pull, swing the legs across, drop
      const up = ease((k - .06) / .46), across = ease((k - .42) / .46), top = m.edge.y - .18, back = .34; mix(0); const ex = m.edge.x - m.dir.x * back, ez = m.edge.z - m.dir.z * back, a = ease(k / .14);
      this.x = F.x + (ex - F.x) * a; this.z = F.z + (ez - F.z) * a; this.x += (T.x - this.x) * across; this.z += (T.z - this.z) * across; const drop = clamp((k - .72) / .28, 0, 1); this.y = F.y + (top - F.y) * up + (T.y - top) * drop * drop + Math.sin(across * Math.PI) * .16;
    } else if(m.roof&&m.edge.y>T.y+.055){ // clear a real parapet before moving across it
      const peak=m.edge.y+.08;mix(ease((k-.49)/.36));
      this.y=F.y+(peak-F.y)*ease(k/.52)+(T.y-peak)*ease((k-.84)/.16);
    } else { const low = m.type === 'vault', rise = low ? ease(k / .7) : ease(k / .58), fw = low ? ease(k) : ease((k - .38) / .62); mix(fw); this.y = F.y + (T.y - F.y) * rise + (low ? Math.sin(k * Math.PI) * .1 : 0); }
    this.speed = Math.hypot(this.x - x0, this.z - z0) / Math.max(dt, 1e-4);   // how fast you really move, all the way over
    if (k >= 1) {
      const [out, ux, uz] = this.stepOff(m); this.x = T.x; this.z = T.z; this.y = T.y; this.m = null; this.cool = MOTION.mantle.cooldown * .6; this.onGround = true; this.vx = ux * out; this.vz = uz * out; this.speed = out; this.landT = m.type === 'climbover' ? .4 : .2; }
  }
  /* off the top and into the next stride: with the way still asked for you keep what you came with; let go and you only step down */
  stepOff(m) {
    if(m.barrier)return [0,m.dir.x,m.dir.z]; // settle onto the cap; no automatic crossing or carry speed
    const a = Math.hypot(m.mx || 0, m.mz || 0), D = m.dir, way = Math.atan2(D.x, D.z), off = a > .2 ? wrap(Math.atan2(m.mx, m.mz) - way) : 9, base = m.type === 'over' ? m.keep * .95 : m.type === 'climbover' ? 1.4 : 1.6; if (Math.abs(off) > 1.2) return [0, D.x, D.z];
    const goal = m.run ? PACE.run : Math.min(PACE.run, (this.top ?? PACE.walk) * Math.min(1, a / .5)), out = m.type === 'over' ? Math.max(base, Math.min(goal, 2.8)) : m.type === 'vault' ? Math.max(base, Math.min(goal, Math.max(2.8, m.keep * .85))) : Math.max(base, Math.min(goal, 3.2)), y = way + clamp(off, -.6, .6); return [out, Math.sin(y), Math.cos(y)];
  }
  /* for the character: which pose, how far into it, and where the hands hold (region metres) */
  climbing() {
    const m = this.m; if (!m) return null; const k = m.k || 0, low = m.type === 'over' || m.type === 'vault', rx = -m.dir.z, rz = m.dir.x, at = s => ({ x: m.edge.x + m.dir.x * .06 + rx * s, y: m.edge.y + .02, z: m.edge.z + m.dir.z * .06 + rz * s });
    const hold = low ? ease(k / .16) * (1 - ease((k - .5) / .16)) : ease(k / .1) * (1 - ease((k - .56) / .16));
    return { act: low ? 'vault' : 'climb', t: k * .6, hands: { w: hold, R: low ? null : at(.24), L: at(low ? -.1 : -.24) } };
  }
}
