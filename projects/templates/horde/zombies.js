// Zombies: state machine (rise, chase, tear boards, wind-up, strike, recover, stagger, dead), pose generation for the crowd renderer, hit zones for
// bullets (head, torso, arms, legs) with limb damage that turns a walker into a crawler, and the flow-field steering that gets them to the player.
// Rendering is Crowd (instanced). Everything here is plain data plus update functions, so the smoke tests drive it without a renderer.
import { neutralPose } from '../../../src/core/crowd.js';
import { stream } from '../../../src/core/rng.js';
const RND = stream('horde/zombies');

export const SPEED = [0.9, 1.5, 2.6, 3.8], CRAWL_SPEED = 0.8, REACH = 1.05, R = 0.36;
export const ZONE_MUL = { head: 2.5, torso: 1, arm: 0.6, leg: 0.8 };
const SHIRTS = ['#3b3328', '#2c3438', '#4a2a26', '#343b2c', '#4d4a40', '#25262b', '#3d3a2f', '#5a5648'], PANTS = ['#1f2329', '#2a251c', '#1b222a', '#2e2d28', '#1d1d1d'], SKINS = ['#6e7a62', '#667058', '#7a7d6c', '#58634f', '#74705a', '#5f6a5e'], HAIRS = ['#16120e', '#211a12', '#2b241c', '#0d0d0d', '#3a3228'];
const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];

export class Zombie {
  constructor(id, x, z, hp, speedClass, rng) {
    this.id = id; this.x = x; this.y = 0; this.z = z; this.yaw = 0; this.vx = 0; this.vz = 0; this.maxHp = this.hp = hp; this.sc = speedClass; this.rng = rng;
    const big = rng(); this.scale = 0.94 + rng() * 0.16; this.build = [0.9 + rng() * 0.3 + (big > 0.9 ? 0.25 : 0), 0.95 + rng() * 0.1, 0.9 + rng() * 0.3 + (big > 0.9 ? 0.2 : 0)];
    this.speed = SPEED[speedClass] * (0.9 + rng() * 0.2); this.state = 'rise'; this.t = 0; this.phase = rng() * TAU; this.atk = 0; this.groan = 1 + rng() * 4; this.dead = false; this.fall = 0; this.fallDir = rng() < 0.5 ? 1 : -1; this.sink = 0;
    this.limb = { armL: 0, armR: 0, legL: 0, legR: 0 }; this.gone = { head: false, armL: false, armR: false, legL: false, legR: false }; this.crawl = false; this.stagger = 0; this.tearT = 0; this.gate = null; this.lastHit = 0; this.limp = rng() < 0.4 ? 1 : 0; this.arms = 0.9 + rng() * 0.4; this.handle = -1;
    this.look = { shirt: pick(SHIRTS, rng), pants: pick(PANTS, rng), skin: pick(SKINS, rng), shoe: '#1c1b1a', hair: pick(HAIRS, rng), blood: rng() * 0.18, build: this.build, hairOn: rng() < 0.7 };
    this.pose = neutralPose(); this.hitDir = 0; this.seen = false; this.stuck = 0; this.px = x; this.pz = z;
  }
  get alive() { return !this.dead; }
  get radius() { return R; }
  // centre of mass for aiming, audio and hit markers
  get cy() { return this.crawl ? 0.35 : 1.1 * this.scale; }
  // hit spheres in world space for the current pose: [{x,y,z,r,zone}]
  spheres(out = []) {
    out.length = 0; const s = this.scale, c = Math.cos(this.yaw), sn = Math.sin(this.yaw), add = (lx, ly, lz, r, zone) => out.push({ x: this.x + lx * c + lz * sn, y: this.y + ly, z: this.z - lx * sn + lz * c, r: r * s, zone });
    if (this.dead && this.fall > 0.5) { const d = this.fallDir; // lying: along the ground behind (back fall) or ahead
      const f = d > 0 ? -1 : 1; if (!this.gone.head) add(0, 0.2, 1.6 * f * s, 0.14, 'head'); add(0, 0.2, 1.2 * f * s, 0.26, 'torso'); add(0, 0.2, 0.7 * f * s, 0.2, 'leg'); add(0, 0.2, 0.2 * f * s, 0.16, 'leg'); return out; }
    if (this.crawl) { if (!this.gone.head) add(0, 0.42 * s, 0.78 * s, 0.14, 'head'); add(0, 0.38 * s, 0.38 * s, 0.26, 'torso'); add(-0.1, 0.3 * s, -0.12 * s, 0.17, 'leg'); add(0.1, 0.3 * s, -0.5 * s, 0.14, 'leg'); if (!this.gone.armL) add(0.28, 0.3 * s, 0.7 * s, 0.1, 'arm'); if (!this.gone.armR) add(-0.28, 0.3 * s, 0.7 * s, 0.1, 'arm'); return out; }
    const lean = 0.08 * (this.sc + 1);
    if (!this.gone.head) add(0, 1.66 * s - 0.0, lean + 0.04, 0.14, 'head');
    add(0, 1.34, lean * 0.6, 0.26, 'torso'); add(0, 1.02, 0.02, 0.24, 'torso');
    if (!this.gone.armL) add(0.24, 1.36, 0.42 * this.arms, 0.11, 'arm'); if (!this.gone.armR) add(-0.24, 1.36, 0.42 * this.arms, 0.11, 'arm');
    if (!this.gone.legL) { add(0.1, 0.66, 0, 0.15, 'leg'); add(0.1, 0.24, 0, 0.13, 'leg'); } if (!this.gone.legR) { add(-0.1, 0.66, 0, 0.15, 'leg'); add(-0.1, 0.24, 0, 0.13, 'leg'); }
    return out;
  }
  // ray vs the hit spheres. o, d: {x,y,z}; returns {t, zone} or null
  raycast(o, d, maxT) {
    if (this.dead && this.fall < 0.15) return null; let best = null, bt = maxT; const sp = this.spheres(this._sp || (this._sp = []));
    for (const s of sp) { const ox = o.x - s.x, oy = o.y - s.y, oz = o.z - s.z, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - s.r * s.r, disc = b * b - c; if (disc < 0) continue; const t = -b - Math.sqrt(disc); if (t >= 0 && t < bt) { bt = t; best = s.zone; } else if (t < 0 && -b + Math.sqrt(disc) > 0 && bt > 0) { bt = 0; best = s.zone; } }
    return best ? { t: bt, zone: best } : null;
  }
  // apply damage from a zone. returns {dmg, killed, headshot, limb}
  hurt(dmg, zone, instaKill = false) {
    if (this.dead) return { dmg: 0, killed: false };
    const mul = ZONE_MUL[zone] || 1; let d = instaKill ? this.hp : dmg * mul; d = Math.min(d, this.hp + 1e-6); this.hp -= d; this.lastHit = 0.25; this.look.blood = Math.min(1, this.look.blood + d / this.maxHp * 0.6 + 0.02);
    let limb = null;
    if (zone === 'leg' || zone === 'arm') { const side = RND() < 0.5 ? 'L' : 'R', k = zone + side; this.limb[k] += d; if (!this.gone[k] && this.limb[k] >= this.maxHp * (zone === 'leg' ? 0.4 : 0.3) && this.hp > 0) { this.gone[k] = true; limb = k; if (zone === 'leg') this.crawl = true; } }
    if (this.hp <= 0.0001) { this.hp = 0; this.die(zone === 'head'); return { dmg: d, killed: true, headshot: zone === 'head', limb }; }
    if (zone === 'head' || d > this.maxHp * 0.12 || this.sc < 2) this.stagger = Math.max(this.stagger, zone === 'head' ? 0.35 : 0.18);
    return { dmg: d, killed: false, headshot: zone === 'head', limb };
  }
  die(head) { this.dead = true; this.state = 'dead'; this.t = 0; this.fall = 0; if (head) this.gone.head = true; this.vx = this.vz = 0; }
}

// Pose for one zombie from its state; mutates z.pose. dt for smoothing.
export function poseZombie(z, dt) {
  const P = neutralPose(z.pose), t = z.t, sp = Math.hypot(z.vx, z.vz), k = Math.min(1, sp / 3.8), arms = z.arms;
  if (z.state === 'dead') {
    const f = Math.min(1, z.fall); P.roll = -1.5 * f * z.fallDir; P.lift = 0.13 * f; P.aL = 0.4 + 1.6 * f; P.aR = 0.2 + 1.2 * f; P.abL = 0.2 + 0.7 * f; P.abR = 0.2 + 0.9 * f; P.eL = 0.3; P.eR = 0.5; P.tL = 0.1 * f; P.tR = -0.15 * f; P.kL = 0.3 * f; P.headX = -0.4 * f * z.fallDir; P.lean = 0; return P;
  }
  if (z.crawl) {
    const w = Math.sin(z.phase); P.roll = 1.38; P.lift = 0.15; P.hipY = 0; P.aL = 2.2 + w * 0.7; P.aR = 2.2 - w * 0.7; P.eL = 0.2 + Math.max(0, -w) * 0.8; P.eR = 0.2 + Math.max(0, w) * 0.8; P.abL = 0.3; P.abR = 0.3; P.tL = -0.1 + w * 0.15; P.tR = -0.1 - w * 0.15; P.kL = 0.5; P.kR = 0.5; P.headX = -1.1; P.lean = 0;
    if (z.state === 'windup') { P.aL += 0.6; P.aR += 0.6; P.lift = 0.2; } if (z.state === 'strike') { P.aL = 3.0; P.aR = 2.6; }
    if (z.state === 'rise') { P.lift -= 0.4 * (1 - Math.min(1, t / 0.9)); }
    return P;
  }
  const ph = z.phase, a = 0.28 + k * 0.4, run = z.sc >= 2 ? 1 : 0, lm = z.limp;
  P.tL = Math.sin(ph) * a; P.tR = -Math.sin(ph) * a * (1 - 0.35 * lm); P.kL = Math.max(0, Math.cos(ph)) * (0.35 + k * 0.7); P.kR = Math.max(0, -Math.cos(ph)) * (0.35 + k * 0.7) * (1 - 0.4 * lm);
  P.hipY = -Math.abs(Math.cos(ph)) * (0.02 + k * 0.025); P.lean = 0.2 + k * 0.25 + (z.sc === 0 ? 0.12 : 0); P.twist = Math.sin(ph) * (0.12 + k * 0.1); P.tilt = Math.sin(ph) * 0.05 * (1 + lm); P.headY = Math.sin(ph * 0.5 + z.id) * 0.25; P.headX = 0.15 + Math.sin(ph * 0.35 + z.id * 2) * 0.1 + (z.sc === 0 ? 0.2 : 0);
  if (run) { P.aL = 0.5 + Math.sin(ph) * 0.9; P.aR = 0.5 - Math.sin(ph) * 0.9; P.eL = 1.3; P.eR = 1.3; P.lean += 0.15; } else { P.aL = 1.25 * arms + Math.sin(ph * 0.5) * 0.1; P.aR = 1.15 * arms + Math.sin(ph * 0.5 + 1) * 0.12; P.eL = 0.25; P.eR = 0.35 + lm * 0.2; P.abL = 0.1 + lm * 0.1; P.abR = 0.18; }
  if (sp < 0.15 && z.state !== 'windup' && z.state !== 'strike') { const b = Math.sin(t * 2 + z.id); P.tL = P.tR = 0; P.kL = P.kR = 0.04; P.aL = 0.9 + b * 0.08; P.aR = 0.8 + b * 0.08; P.lean = 0.2 + b * 0.02; P.hipY = 0; }
  if (z.state === 'windup') { const u = Math.min(1, z.atkT / z.windup), e = u * u * (3 - 2 * u); P.aL = 1.2 + 1.5 * e; P.aR = 1.2 + 1.7 * e; P.eL = 0.9 - 0.7 * e; P.eR = 0.9 - 0.7 * e; P.lean = 0.2 - 0.25 * e; P.headX = -0.35 * e; P.abL = P.abR = 0.4 * e; P.tL = P.tR = 0; P.kL = P.kR = 0.1; }
  else if (z.state === 'strike') { const u = Math.min(1, z.atkT / 0.22); P.aL = 2.7 - 1.4 * u; P.aR = 2.9 - 1.6 * u; P.eL = P.eR = 0.2; P.lean = 0.7 * (1 - u * 0.4); P.headX = 0.35; P.tL = 0.5; P.tR = -0.35; }
  else if (z.state === 'recover') { P.lean = 0.35; P.aL = 0.9; P.aR = 0.8; }
  else if (z.state === 'tear') { const sw = Math.sin(z.tearT * 7), u = Math.max(0, sw); P.aL = 2.0 + u * 0.9; P.aR = 2.0 + Math.max(0, -sw) * 0.9; P.eL = 0.3 + u * 0.5; P.eR = 0.3; P.lean = 0.3; P.tL = P.tR = 0; P.kL = P.kR = 0; P.headX = 0.1; }
  if (z.stagger > 0) { const u = Math.min(1, z.stagger / 0.3); P.lean -= 0.5 * u; P.headX -= 0.5 * u; P.aL += 0.5 * u; P.aR -= 0.3 * u; P.hipY -= 0.03 * u; }
  if (z.state === 'rise') { const u = Math.min(1, t / 0.9); P.lift = -1.2 * (1 - u); P.lean = 0.6 * (1 - u) + 0.2; P.aL = 2.4 * (1 - u) + 1.2 * u; P.aR = 2.4 * (1 - u) + 1.2 * u; }
  return P;
}

export class ZombieManager {
  constructor(opt) { this.map = opt.map; this.crowd = opt.crowd; this.rng = opt.rng || Math.random; this.list = []; this.nextId = 1; this.ev = opt.on || (() => {}); this.cap = opt.cap || 40; this.dir = { x: 0, z: 0 }; this.frame = 0; this.attackers = 0; }
  get alive() { let n = 0; for (const z of this.list) if (!z.dead) n++; return n; }
  spawn(req, spawnPoints) {
    if (this.list.filter(z => z.handle >= 0).length >= this.cap) return null; const h = this.crowd.alloc(); if (h < 0) return null;
    const sp = spawnPoints[Math.floor(this.rng() * spawnPoints.length) % spawnPoints.length], z = new Zombie(this.nextId++, sp[0] + (this.rng() - 0.5) * 1.6, sp[1] + (this.rng() - 0.5) * 1.6, req.hp, req.speed, this.rng);
    z.handle = h; z.windup = Math.max(0.34, 0.55 - 0.02 * req.speed * 3); this.crowd.setLook(h, z.look); this.list.push(z); this.ev('spawn', z); return z;
  }
  remove(z) { this.crowd.release(z.handle); z.handle = -1; const i = this.list.indexOf(z); if (i >= 0) this.list.splice(i, 1); }
  clear() { for (const z of [...this.list]) this.remove(z); }
  // damage by zone; returns the hurt() result plus the zombie
  damage(z, dmg, zone, extra = {}) { const r = z.hurt(dmg, zone, extra.insta); if (r.killed) { z.state = 'dead'; z.t = 0; this.ev('kill', z, r); } else this.ev('hurt', z, r); if (r.limb) this.ev('limb', z, r); return r; }
  update(dt, P) {
    // P: { x, z, alive, dmg(d, dir), crouch }; flow field target is the player
    this.frame++; const map = this.map, nav = map.nav, d = this.dir; let att = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const z = this.list[i]; z.t += dt; z.lastHit = Math.max(0, z.lastHit - dt); z.stagger = Math.max(0, z.stagger - dt); z.groan -= dt;
      if (z.dead) { z.fall = Math.min(1, z.fall + dt * 2.2); if (z.t > 5.5) z.sink += dt * 0.5; if (z.t > 9) { this.remove(z); continue; } this.pose(z, dt); continue; }
      const dx = P.x - z.x, dz = P.z - z.z, dist = Math.hypot(dx, dz); z._d = dist;
      if (z.state === 'rise') { if (z.t > 0.9) z.state = 'chase'; this.pose(z, dt); continue; }
      let mx = 0, mz = 0, want = z.crawl ? CRAWL_SPEED : z.speed, moving = true;
      if (z.state === 'windup') { z.atkT += dt; moving = false; if (z.atkT >= z.windup) { z.state = 'strike'; z.atkT = 0; if (P.alive && Math.hypot(P.x - z.x, P.z - z.z) < REACH + 0.45) { this.ev('attack', z, { dir: Math.atan2(dx, dz) }); } } }
      else if (z.state === 'strike') { z.atkT += dt; moving = false; if (z.atkT >= 0.22) { z.state = 'recover'; z.atkT = 0; } }
      else if (z.state === 'recover') { z.atkT += dt; moving = false; if (z.atkT >= 0.7) { z.state = 'chase'; z.atkT = 0; } }
      else if (z.state === 'tear') {
        moving = false; const g = z.gate; z.tearT += dt; if (!g || g.boards <= 0) { z.state = 'chase'; z.gate = null; }
        else if (z.tearT >= 1.5) { z.tearT = 0; g.boards--; this.ev('board', z, g); if (g.boards <= 0) { z.state = 'chase'; z.gate = null; } }
        if (z.stagger > 0.1) { /* staggers keep tearing */ }
      }
      else {
        // chase: straight at the player when the line is clear and close, else downhill on the flow field
        const dirDist = nav.dir(z.x, z.z, d); let tx = d.x, tz = d.z;
        if (dist < 9 && nav.clear(z.x, z.z, P.x, P.z)) { tx = dx / (dist || 1); tz = dz / (dist || 1); }
        if (!isFinite(dirDist) && dist > 1) { tx = dx / (dist || 1); tz = dz / (dist || 1); }
        mx = tx; mz = tz;
        // a boarded window ahead: stand at it and tear the boards
        const g = map.gateNear(z.x, z.z, 1.6); if (g && g.boards > 0) { const out = (z.x - g.x) * g.nx + (z.z - g.z) * g.nz; if (out > 0.2 && out < 1.6 && Math.abs(mx * g.nx + mz * g.nz) > 0.0) { const sx = (g.spotOut.x - z.x), sz = (g.spotOut.z - z.z), sd = Math.hypot(sx, sz); if (sd < 0.45 + (g.hold > 2 ? 0.4 : 0)) { z.state = 'tear'; z.gate = g; z.tearT = 0.4; } else { mx = sx / sd; mz = sz / sd; } } }
        if (dist < REACH && P.alive && z.state === 'chase') { z.state = 'windup'; z.atkT = 0; z.atkCool = 0; }
        if (z.state === 'chase' && dist < REACH * 0.85) moving = false;
      }
      if (z.stagger > 0.12 && z.state !== 'tear') { moving = false; }
      // separation from other zombies
      let sx = 0, sz = 0; for (const o of this.list) { if (o === z || o.dead) continue; const ox = z.x - o.x, oz = z.z - o.z, od = Math.hypot(ox, oz); if (od < 0.85 && od > 1e-4) { const k = (0.85 - od) / 0.85; sx += ox / od * k; sz += oz / od * k; } }
      if (moving) { const wantSpeed = want * (z.stagger > 0 ? 0.3 : 1); const tvx = (mx + sx * 0.9) * wantSpeed, tvz = (mz + sz * 0.9) * wantSpeed; z.vx = damp(z.vx, tvx, 7, dt); z.vz = damp(z.vz, tvz, 7, dt); } else { z.vx = damp(z.vx, sx * 1.2, 8, dt); z.vz = damp(z.vz, sz * 1.2, 8, dt); }
      z.x += z.vx * dt; z.z += z.vz * dt; const pp = { x: z.x, z: z.z }; map.resolve(pp, R, false); z.x = pp.x; z.z = pp.z;
      const sp = Math.hypot(z.vx, z.vz); if (sp > 0.12) { const ty = Math.atan2(z.vx, z.vz); z.yaw += wrap(ty - z.yaw) * Math.min(1, dt * (z.state === 'tear' ? 0 : 7)); } if (z.state === 'windup' || z.state === 'strike' || z.state === 'tear') { const ty = z.state === 'tear' && z.gate ? Math.atan2(-z.gate.nx, -z.gate.nz) : Math.atan2(dx, dz); z.yaw += wrap(ty - z.yaw) * Math.min(1, dt * 9); }
      z.phase += sp * dt / (z.crawl ? 0.35 : 0.62); if (z.groan <= 0 && !z.dead) { z.groan = 3 + this.rng() * 5; this.ev('groan', z, { dist }); }
      if (z.state === 'windup' || z.state === 'strike') att++;
      this.pose(z, dt);
    }
    // keep the player and zombies apart (soft): zombies are pushed, the player is nudged
    this.attackers = att;
  }
  pose(z, dt) {
    const near = z._d === undefined || z._d < 18 || (this.frame + z.id) % 3 === 0; z.atkT = z.atkT || 0;
    const P = near ? poseZombie(z, dt) : z.pose;
    if (Math.abs(z.look.blood - (z.painted ?? -1)) > 0.04) { z.painted = z.look.blood; this.crowd.setLook(z.handle, z.look); }
    if (z.hero) { if (!z.blanked) { this.crowd.blank(z.handle); z.blanked = true; } } else { z.blanked = false; this.crowd.set(z.handle, z.x, z.y - z.sink, z.z, z.yaw, z.scale, P, z.gone); }
  }
}
