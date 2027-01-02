// Up the outside of a building. The wall you hold is the real drawn one: its triangles are read out of the city once, when you first touch it, so your hands follow cornices, balconies and corners, and the roof
// at the top is a floor you can stand on, run across and jump from. A streamed facade needs a reachable lip. Jump transfers to a new hold, or pushes away when held back.
// Skin and Climb are plain maths (tools/climb-test.mjs); Roofs feeds them from the streamed city; `pose` puts the hands and feet on the wall.
import { MOTION } from '../../../src/core/charmotion.js';
import { reachTo, stepTo } from '../../../src/core/soma/limbs.js';
import { Holds, HANG } from './holds.js';
import { Glass,idHash } from './glass.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const GAP = .36, PACE = { up: 1.75, fast: 2.75, side: 1.55, down: 2.1 }, LEAP = { far: 1.75, dur: .36, chain: 3 }, REACH = 2.15;

/* the triangles of one building (nine numbers each, region metres) */
export class Skin {
  constructor(tris) {
    this.t = tris; this.n = tris.length / 9; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, top = -1e9; for (let i = 0; i < tris.length; i += 3) { x0 = Math.min(x0, tris[i]); x1 = Math.max(x1, tris[i]); top = Math.max(top, tris[i + 1]); z0 = Math.min(z0, tris[i + 2]); z1 = Math.max(z1, tris[i + 2]); }
    Object.assign(this, { x0, x1, z0, z1, top }); this.C = Math.max(2.5, Math.max(x1 - x0, z1 - z0) / 24); this.w = Math.max(1, Math.ceil((x1 - x0) / this.C)); this.h = Math.max(1, Math.ceil((z1 - z0) / this.C)); this.cells = Array.from({ length: this.w * this.h }, () => []);
    for (let k = 0; k < this.n; k++) { const o = k * 9, a = this.cell(Math.min(tris[o], tris[o + 3], tris[o + 6]), Math.min(tris[o + 2], tris[o + 5], tris[o + 8])), b = this.cell(Math.max(tris[o], tris[o + 3], tris[o + 6]), Math.max(tris[o + 2], tris[o + 5], tris[o + 8])); for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) this.cells[j * this.w + i].push(k); }
    this.seen = new Uint32Array(this.n); this.mark = 0;
  }
  cell(x, z) { return [clamp(Math.floor((x - this.x0) / this.C), 0, this.w - 1), clamp(Math.floor((z - this.z0) / this.C), 0, this.h - 1)]; }
  /* the first thing along a ray: { t, x, y, z, nx, ny, nz } facing back at you, or null */
  ray(ox, oy, oz, dx, dy, dz, max) {
    const ex = ox + dx * max, ez = oz + dz * max; if (Math.max(ox, ex) < this.x0 - .01 || Math.min(ox, ex) > this.x1 + .01 || Math.max(oz, ez) < this.z0 - .01 || Math.min(oz, ez) > this.z1 + .01) return null;
    const a = this.cell(Math.min(ox, ex), Math.min(oz, ez)), b = this.cell(Math.max(ox, ex), Math.max(oz, ez)), T = this.t, mark = ++this.mark; let best = max, at = -1;
    for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) for (const k of this.cells[j * this.w + i]) {
      if (this.seen[k] === mark) continue; this.seen[k] = mark; const o = k * 9, e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-9) continue; const q = 1 / det, tx = ox - T[o], ty = oy - T[o + 1], tz = oz - T[o + 2], u = (tx * px + ty * py + tz * pz) * q; if (u < -1e-5 || u > 1.00001) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * q; if (v < -1e-5 || u + v > 1.00001) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * q; if (t > 1e-4 && t < best) { best = t; at = o; }
    }
    if (at < 0) return null; const ax = T[at + 3] - T[at], ay = T[at + 4] - T[at + 1], az = T[at + 5] - T[at + 2], bx = T[at + 6] - T[at], by = T[at + 7] - T[at + 1], bz = T[at + 8] - T[at + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1, s = nx * dx + ny * dy + nz * dz > 0 ? -1 / L : 1 / L; return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx: nx * s, ny: ny * s, nz: nz * s };
  }
  /* the highest floor at or under y; steeper than about 50 degrees is not a floor */
  floor(x, z, y) { let from = Math.min(y, this.top + 1); for (let i = 0; i < 6; i++) { const h = this.ray(x, from, z, 0, -1, 0, 400); if (!h) return -Infinity; if (h.ny > .62) return h.y; from = h.y - .02; } return -Infinity; }
  /* A landing needs real, walkable triangles across both feet, and head
     clearance. A narrow coping, eave or facade overhang on its own is not
     a standing destination. Gentle pitched roofs are still valid. */
  stand(x,z,ceiling){
    const h=this.floor(x,z,ceiling);
    if(!Number.isFinite(h))return null;
    for(const [dx,dz] of [[0,0],[.15,0],[-.15,0],[0,.15],[0,-.15]]){
      const X=x+dx,Z=z+dz,f=this.floor(X,Z,ceiling);
      if(!Number.isFinite(f)||Math.abs(f-h)>.23||this.ray(X,f+.035,Z,0,1,0,MOTION.mantle.headroom))return null;
    }
    return h;
  }
}

// A sill needs a real upward-facing surface at hand height. Probe just
// outside the facade for trim and just inside for recessed windows or roofs.
export function handhold(s, x, y, z, nx, nz, reach = .48) {
  for (const d of [.09, -.09, .23]) {
    const X = x + nx * d, Z = z + nz * d;
    const h = s.ray(X, y + reach, Z, 0, -1, 0, 2 * reach);
    if (!h || h.ny < .72) continue;
    const clear = s.ray(X, h.y + .02, Z, 0, 1, 0, .19);
    if (!clear && !s.ray(x + nx * .55, h.y + .09, z + nz * .55, -nx, 0, -nz, .54 - d)) return h;
  }
  return null;
}

/* you on a wall. skin: what is held; n: which way the wall faces (away from the building) */
export class Climb {
  constructor(skin, hit, x, y, z) { this.s = skin; this.nx = hit.nx; this.nz = hit.nz; this.flat(); this.phase = 0; this.up = this.side = 0; this.leap = null; this.t = 0; this.x = x; this.y = y; this.z = z; this.px = hit.x + this.nx * GAP; this.pz = hit.z + this.nz * GAP; this.lift = 0; this.wait = false; this.sw = this.swV = this.was = 0; }
  /* onto the wall from the ground: the faster you came, the higher your first steps carry you */
  run(speed) { const k = clamp((speed - 2.5) / 4, 0, 1); this.leap = { t: 0, x: 0, y: .75 + k * .75, dur: LEAP.dur * (1 + k * .3), n: 0, run: k }; }
  flat() { const L = Math.hypot(this.nx, this.nz) || 1; this.nx /= L; this.nz /= L; }
  get yaw() { return Math.atan2(-this.nx, -this.nz); }
  /* which way is right, facing the wall */
  right(nx = this.nx, nz = this.nz) { return [nz, -nx]; }
  /* the wall in front of a spot at a height, looked for from well outside so a balcony is met and not walked into */
  wall(x, y, z, from = 1.7, deep = 1.15) { const h = this.s.ray(x + this.nx * from, y, z + this.nz * from, -this.nx, 0, -this.nz, from + deep); return h && Math.hypot(h.nx, h.nz) > .55 ? h : null; }
  /* ix right, iy up, -1..1. Returns null while you hang on, or { top } | { off: [vx, vy, vz] } | { ground: true } */
  step(dt, ix, iy, run, jump, groundAt) {
    if (this.H) return this.swing(dt, ix, iy, run, jump, groundAt);
    if (this.anchored && !this.leap && this.t > .16) {
      // Follow a continuous sill sideways. Transfer to a different one only on jump.
      const [rx,rz] = this.right(), x = this.px - this.nx * GAP, z = this.pz - this.nz * GAP;
      const transfer = jump && iy >= -.3;
      if (transfer || Math.abs(ix) > .1) {
        const length = Math.hypot(ix,iy);
        const dx = transfer ? (length > .2 ? ix / length : 0) * LEAP.far : Math.sign(ix) * .24;
        const dy = transfer ? (length > .2 ? iy / length : 1) * LEAP.far : 0;
        if (!handhold(this.s, x + rx * dx, this.y + 1.65 + dy, z + rz * dx, this.nx, this.nz, transfer ? .55 : .42)) {
          if (transfer) this.blocked?.();
          jump = false; ix = 0;
        }
      }
      if (iy < -.1 && !jump && !handhold(this.s,x,this.y+1.4,z,this.nx,this.nz,.45)) iy = 0;
      if (iy > .1 && !jump && !this.ledge(this.px,this.y,this.pz)) iy = 0;
    }
    this.t += dt; const [rx, rz] = this.right(), L = Math.hypot(ix, iy), m = L > 1 ? 1 / L : 1;
    if (this.wait) { if (L < .3 || this.t > .9) this.wait = false; else { ix = iy = 0; } }   /* over an edge backwards: the push that took you there is not a climb */
    const out = run ? 5.6 : 4.5; if (jump && this.t > .16) { if (iy < -.3) return { off: [this.nx * out + rx * ix * 2.6, run ? 5.2 : 4.6, this.nz * out + rz * ix * 2.6] }; if (!this.leap) this.jump(ix, iy, L, 0); else if (!this.anchored && this.leap.t > .4) this.next = true; }   /* pressed before the last one lands: they run into each other */
    let vu, vs; if (this.leap) { const l = this.leap; l.t += dt / l.dur; const v = LEAP.far / LEAP.dur * 1.5 * (1 - (2 * Math.min(1, l.t) - 1) ** 2); vu = l.y * v; vs = l.x * v; if (l.t >= 1) { this.leap = null; if (this.next) { this.next = false; this.jump(ix, iy, L, Math.min(LEAP.chain, l.n + 1)); } } }
    else { const beat = .5 + .5 * Math.abs(Math.sin(this.phase * Math.PI)); vu = iy * m * (iy < 0 ? PACE.down * (run ? 2.1 : 1) : run ? PACE.fast : PACE.up) * beat * 1.2; vs = ix * m * PACE.side * (run ? 1.45 : 1) * beat * 1.2; }
    const k = 1 - Math.exp(-16 * dt); this.up += (vu - this.up) * (this.leap ? 1 : k); this.side += (vs - this.side) * (this.leap ? 1 : k); { const w = Math.min(dt, .04); this.swV += (-150 * (this.sw + this.side * .1) - 9 * this.swV) * w - (this.up < -1 && this.was >= -1 ? .8 : 0); this.sw = clamp(this.sw + this.swV * w, -.5, .5); this.was = this.up; }   /* the body hangs from the hands: it lags, swings through and settles */
    this.phase += Math.hypot(this.up, this.side) * dt / (this.leap ? 1.2 : .56);
    let nx = this.px + rx * this.side * dt, nz = this.pz + rz * this.side * dt, y = this.y + this.up * dt; const sg = Math.sign(this.side);
    // into an inside corner: the other wall takes over
    if (Math.abs(this.side) > .05) { const h = this.s.ray(this.px, y + 1.1, this.pz, rx * sg, 0, rz * sg, GAP + Math.abs(this.side) * dt); if (h && Math.hypot(h.nx, h.nz) > .8) { this.turn(h); return null; } }
    let hit = this.wall(nx, y + 1.35, nz) || this.wall(nx, y + .5, nz);
    // past an outside corner: round it
    if (!hit && Math.abs(this.side) > .02) { const bx = nx - this.nx * (GAP + .42) + rx * sg * .5, bz = nz - this.nz * (GAP + .42) + rz * sg * .5, h = this.s.ray(bx, y + 1.1, bz, -rx * sg, 0, -rz * sg, 1.4); if (h && Math.hypot(h.nx, h.nz) > .8) { this.turn(h); return null; } nx = this.px; nz = this.pz; hit = this.wall(nx, y + 1.35, nz) || this.wall(nx, y + .5, nz); this.side = 0; }
    // the top: nothing in front of the hands any more, and a floor behind it
    if (this.up > .02 || iy > .1) { const hand = this.wall(nx, y + 1.85, nz, .9, 1.1); if (!hand || hand.t > .9 + GAP + .62) { const T = this.ledge(nx, y, nz); if (T) return T; if (!this.wall(nx, y + 1.35, nz)) { y = this.y; this.up = Math.min(0, this.up); this.leap = null; } } }
    if (hit) { const wx = hit.x + this.nx * GAP, wz = hit.z + this.nz * GAP, out = (wx - nx) * this.nx + (wz - nz) * this.nz, q = out > 0 ? 1 - Math.exp(-18 * dt) : 1 - Math.exp(-10 * dt); nx += this.nx * out * q; nz += this.nz * out * q; const a = Math.atan2(this.nx, this.nz), b = Math.atan2(hit.nx, hit.nz), d = wrap(b - a) * (1 - Math.exp(-12 * dt)); if (Math.abs(wrap(b - a)) < 1.2) { this.nx = Math.sin(a + d); this.nz = Math.cos(a + d); } }
    this.px = nx; this.pz = nz; this.y = y; this.x += (nx - this.x) * (1 - Math.exp(-22 * dt)); this.z += (nz - this.z) * (1 - Math.exp(-22 * dt));
    const g = groundAt(this.px, this.pz, this.y); if (this.y <= g + .02 && this.up <= 0 && this.t > .3) { this.y = g; return { ground: true }; } return null;
  }
  /* ---- from hold to hold (holds.js): along a sill hand over hand, and a leap to the next window. at: the hold { i, u, y, a, b } ---- */
  body(q) { const w = this.H.at(q.i, q.u), nx = this.nx, nz = this.nz; this.nx = w.nx; this.nz = w.nz; let h = null; for (const y of [q.y - .55, q.y - 1.2, q.y - .12]) { const o = this.wall(w.x, y, w.z); if (o && (!h || (o.x - h.x) * w.nx + (o.z - h.z) * w.nz > 0)) h = o; } this.nx = nx; this.nz = nz; return h && { x: h.x + w.nx * GAP, y: q.y - HANG, z: h.z + w.nz * GAP, nx: w.nx, nz: w.nz, hx: w.x, hz: w.z }; }
  take(q) { const b = this.body(q); if (!b) return false; this.at = q; this.to = b; return true; }
  /* start a leap to a hold. false: nothing there to hold, or something in the way */
  spring(q) {
    const b = this.body(q); if (!b) return false; const dx = b.x - this.px, dy = b.y - this.y, dz = b.z - this.pz, d = Math.hypot(dx, dy, dz); if (d < .05) return false;
    const h = this.s.ray(this.px + this.nx * .12, this.y + 1.05, this.pz + this.nz * .12, dx / d, dy / d, dz / d, d); if (h && h.t < d - .3) return false;
    const L = Math.hypot(dx, dy, dz); this.leap = { t: 0, dur: .2 + Math.min(L, 3.4) * .125, from: { x: this.px, y: this.y, z: this.pz, nx: this.nx, nz: this.nz }, body: b, q, d: L, was: this.at }; return true;
  }
  hop(ix, iy, far) {
    const A = this.at; for (const q of this.H.reach(A.i, A.u, A.y, ix, iy, far).slice(0, 7)) if (this.spring(q)) return true;
    if (iy > .3) { const x = this.px - this.nx * GAP, z = this.pz - this.nz * GAP; for (const up of [1.05, 1.95]) { const h = handhold(this.s, x, A.y + up, z, this.nx, this.nz, .5); if (h && h.y > A.y + .3 && this.spring({ i: A.i, u: A.u, y: h.y, a: A.u - .45, b: A.u + .45 })) return true; } }
    return false;
  }
  swing(dt, ix, iy, run, jump, groundAt) {
    this.t += dt; const [rx, rz] = this.right(), L = Math.hypot(ix, iy); if (this.wait) { if (L < .3 || this.t > .9) this.wait = false; else { ix = iy = 0; } }
    this.rest = Math.max(0, (this.rest || 0) - dt); const px = this.px, py = this.y, pz = this.pz;
    if (jump && iy < -.3 && this.t > .16) { const o = run ? 5.6 : 4.5; return { off: [this.nx * o + rx * ix * 2.6, run ? 5.2 : 4.6, this.nz * o + rz * ix * 2.6] }; }
    if (this.leap) {
      const l = this.leap; if (jump && l.t > .35) this.next = true; l.t = Math.min(1, l.t + dt / l.dur); const e = ease(l.t), f = l.from, b = l.body, arc = Math.sin(e * Math.PI), out = arc * (.07 + l.d * .07); let nx = f.nx + (b.nx - f.nx) * e, nz = f.nz + (b.nz - f.nz) * e; const m = Math.hypot(nx, nz); if (m > .1) { nx /= m; nz /= m; } else { nx = b.nx; nz = b.nz; }
      const corner = 1 - (f.nx * b.nx + f.nz * b.nz); this.nx = nx; this.nz = nz; this.px = f.x + (b.x - f.x) * e + nx * (out + arc * corner * .35); this.pz = f.z + (b.z - f.z) * e + nz * (out + arc * corner * .35); this.y = f.y + (b.y - f.y) * e + arc * .06 * l.d * (b.y >= f.y ? 1 : .2);
      if (l.t >= 1) { this.leap = null; this.at = l.q; this.to = l.body; this.rest = l.q.y < l.was?.y ? .1 : run ? .05 : .15; this.swV += clamp((l.body.x - f.x) * rx + (l.body.z - f.z) * rz, -1.5, 1.5) * -1.1; this.sink = Math.min(.12, l.d * .055); this.landed?.(l.d); }
    } else {
      const A = this.at, s = this.H.hand(A.i), leap = jump || this.next; this.next = false; let done = false;
      if (iy > .3) { const T = this.ledge(this.px, this.y, this.pz); if (T && (this.s.low === undefined || T.top.to.y > this.s.low - .5)) return T; }
      if (leap && this.t > .16) done = this.hop(L > .3 ? ix : 0, L > .3 ? iy : 1, 3.25);
      if (!done && L > .3 && Math.abs(ix) >= Math.abs(iy)) { const u = clamp(A.u + s * ix * (run ? 1.75 : 1.15) * dt, Math.min(A.a + .14, A.u), Math.max(A.b - .14, A.u)); if (Math.abs(u - A.u) > 1e-4) { const q = { ...A, u }, b = this.body(q); if (b) { const jut = (b.x - this.to.x) * this.nx + (b.z - this.to.z) * this.nz; if (Math.abs(jut) < .5) { this.at = q; this.to = b; } } } else if (!this.rest) done = this.hop(ix, 0, run ? 2.7 : 2.2); }
      else if (!done && L > .3 && !this.rest) {
        done = this.hop(ix, iy, run ? 2.8 : 2.35);
        if (!done && iy > .3) { const T = this.ledge(this.px, this.y, this.pz); if (T) return T; }
        if (!done && iy < -.3) { const g = groundAt(this.px, this.pz, this.y); if (this.y - g < 2.6) return { off: [this.nx * .5, -.4, this.nz * .5] }; }
      }
      if (!done && leap) this.blocked?.();
      if (!this.leap) { const k = 1 - Math.exp(-20 * dt), B = this.to; this.sink = (this.sink || 0) * Math.exp(-7 * dt); this.px += (B.x - this.px) * k; this.pz += (B.z - this.pz) * k; this.y += (B.y - this.sink - this.y) * k; const m = Math.hypot(this.nx + (B.nx - this.nx) * k, this.nz + (B.nz - this.nz) * k) || 1; this.nx = (this.nx + (B.nx - this.nx) * k) / m; this.nz = (this.nz + (B.nz - this.nz) * k) / m; }
    }
    const i = 1 / Math.max(dt, .004); this.up = clamp((this.y - py) * i, -6, 6); this.side = clamp(((this.px - px) * rx + (this.pz - pz) * rz) * i, -6, 6); this.phase += Math.abs(this.side) * dt / .5;
    { const w = Math.min(dt, .04); this.swV += (-120 * (this.sw + this.side * .05) - 7 * this.swV) * w; this.sw = clamp(this.sw + this.swV * w, -.42, .42); } this.x = this.px; this.z = this.pz; return null;
  }
  jump(ix, iy, L, n) { const q = L > .2 ? [ix / L, iy / L] : [0, 1], k = 1 + n * .09; this.next = false; this.leap = { t: 0, x: q[0] * k, y: q[1] * k, dur: LEAP.dur * (1 - n * .06), n }; }
  turn(h) { this.nx = h.nx; this.nz = h.nz; this.flat(); this.px = h.x + this.nx * GAP; this.pz = h.z + this.nz * GAP; }
  /* somewhere to stand within reach over the edge */
  ledge(x, y, z) {
    const s=this.s,wx=x-this.nx*GAP,wz=z-this.nz*GAP;
    // The reached physical lip may be a parapet above the true floor, or
    // the eave just below a walkable slope. Don't mistake the narrow lip
    // for the landing, and don't force a dry high step through the parapet.
    const lip=handhold(s,wx,y+1.85,wz,this.nx,this.nz,.4);
    for(const deep of [.42,.62,.95,1.25]){
      const tx=wx-this.nx*deep,tz=wz-this.nz*deep,top=s.stand(tx,tz,y+REACH+.5);
      if(top===null||top<=y+.35||top>=y+REACH+.35)continue;
      if(top>=y+REACH&&(!lip||lip.y>y+REACH||top-lip.y>.4))continue;
      const edgeY=Math.max(top,lip?.y??top);
      const front=this.wall(x,Math.max(y+.3,edgeY-.12),z),e=front||{x:wx,z:wz};
      return {top:{type:'high',height:top-y,edge:{x:e.x-this.nx*.08,y:edgeY,z:e.z-this.nz*.08},to:{x:tx,y:top,z:tz},roof:!!s.rec}};
    }
    return null;
  }
}

/* the buildings near you whose outside has been read, and the roofs that come with them */
export class Roofs {
  constructor(world) { this.w = world; this.map = new Map(); this.tick = 0; }
  read(rec) {
    const w = this.w, t = w.tiles.get(rec.tile); if (!t?.bld?.length || t.jobs) return undefined; if (w.landmarks?.has?.(rec.id)) return null;   /* undefined: still being built, ask again */ const m = 1.7, x0 = rec.x0 - t.ox - m, x1 = rec.x1 - t.ox + m, z0 = rec.z0 - t.oz - m, z1 = rec.z1 - t.oz + m, out = [], faces=new Map(), shop = t.shops?.get(rec.id)?.mesh;
    for (const M of shop ? [shop, ...t.bld] : t.bld) { const A=M.geometry.attributes,P = A.position.array, I = M.geometry.index.array, inside = i => P[i] > x0 && P[i] < x1 && P[i + 2] > z0 && P[i + 2] < z1; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3; if (!inside(a)) continue; const b = I[k + 1] * 3, c = I[k + 2] * 3; if (inside(b) && inside(c)) {
      out.push(P[a] + t.ox, P[a + 1], P[a + 2] + t.oz, P[b] + t.ox, P[b + 1], P[b + 2] + t.oz, P[c] + t.ox, P[c + 1], P[c + 2] + t.oz);
      // Each rendered vertical facet carries its real bay/seeding and local floor height.
      if(A.aFacade&&A.aStyle&&A.aBase&&A.normal){
        const i=a/3,j=b/3,l=c/3,flag=A.aFacade.getW(i),h=A.aFacade.getZ(i),raw=A.aStyle.getY(i),sd=raw<-.5?raw+2:raw,nx=A.normal.getX(i),nz=A.normal.getZ(i);
        if(h>0&&Math.abs(flag)>.5&&Math.abs(sd-idHash(rec.id*31+7))<.00001&&Math.hypot(nx,nz)>.9){
          const ids=[i,j,l].sort((u,v)=>A.aFacade.getX(u)-A.aFacade.getX(v)),u=ids[0],v=ids[2];
          if(A.aFacade.getX(u)<.01&&A.aFacade.getX(v)>Math.abs(flag)-.01){
            const x=P[u*3]+t.ox,z=P[u*3+2]+t.oz,X=P[v*3]+t.ox,Z=P[v*3+2]+t.oz;
            faces.set([x,z,X,Z].join(),{x,z,X,Z,nx,nz,h,base:A.aBase.getX(i),style:Math.floor(A.aStyle.getX(i)+.5),sd,door:flag>0,quiet:raw<-.5});
          }
        }
      }
    } } }
    if (out.length < 72) return null; const s = new Skin(Float32Array.from(out)); s.rec = rec; s.meshes=t.bld; s.facades=[...faces.values()]; let low = 1e9; const p = rec.pts, n = p.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2] / n; cz += p[i * 2 + 1] / n; }
    for (let i = 0; i < n; i++) { const L = Math.hypot(cx - p[i * 2], cz - p[i * 2 + 1]) || 1, x = p[i * 2] + (cx - p[i * 2]) / L * .7, z = p[i * 2 + 1] + (cz - p[i * 2 + 1]) / L * .7, y = s.floor(x, z, 1e3); if (y > -1e3) low = Math.min(low, y); } s.low = low < 1e8 ? low : s.top; rec.low = s.low - .35; return s;
  }
  get(rec) { let s = this.map.get(rec); if(s&&s.rec&&!this.live(s)){this.map.delete(rec);s=undefined;} if (s === undefined && (s = this.read(rec)) !== undefined) this.map.set(rec, s); return s; }
  near(x, z, r) { const out = []; for (const rec of this.w.bi.near(x, z, r)) if (x > rec.x0 - r && x < rec.x1 + r && z > rec.z0 - r && z < rec.z1 + r) out.push(rec); return out; }
  live(s){const t=s.rec&&this.w.tiles.get(s.rec.tile);return !!(t?.bld?.length&&!t.jobs&&t.bld===s.meshes);}
  support(x,z,y){
    let best=-Infinity;
    for(const s of this.map.values())if(s&&this.live(s)&&x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)
      best=Math.max(best,s.floor(x,z,y+.12));
    return best;
  }
  landing(x,y,z){
    for(const s of this.map.values())if(s&&this.live(s)&&x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1){
      const h=s.stand(x,z,y+.3);if(h!==null&&Math.abs(h-y)<.045)return true;
    }
    return false;
  }
  /* Low mapped buildings have no street-prop box. Resolve their actual
     roof triangles before falling back to a high facade handhold. */
  mantle(x,y,z,dx,dz,reach){
    if(this.w.home||this.w.inStore?.(2,x,z))return null;
    let best=null;
    for(const rec of this.near(x,z,reach+1.8)){
      const s=this.get(rec);if(!s||!this.live(s))continue;
      for(const h0 of [.52,.93,1.3]){
        const h=s.ray(x,y+h0,z,dx,0,dz,reach);
        if(!h||Math.hypot(h.nx,h.nz)<.7||-(h.nx*dx+h.nz*dz)<.5||best&&h.t>=best.d)continue;
        const c=new Climb(s,h,x,y,z),m=c.ledge(c.px,y,c.pz)?.top;
        if(!m||m.height<MOTION.mantle.minLow||m.height>MOTION.mantle.high||m.edge.y-y>MOTION.mantle.high||!this.landing(m.to.x,m.to.y,m.to.z))continue;
        m.type=m.height<=MOTION.mantle.vault?'vault':'high';
        best={...m,d:h.t};
      }
    }
    return best;
  }
  /* a wall to hold in this direction, or null */
  grip(x, y, z, dx, dz, reach) {
    let best = null; if (this.w.home || this.w.inStore?.(2, x, z)) return null;   /* the shop you can walk into has walls of its own */
    for (const rec of this.near(x, z, reach + 1.8)) { const s = this.get(rec); if (!s) continue; const h = s.ray(x - dx * .3, y + 1.3, z - dz * .3, dx, 0, dz, reach + .3) || s.ray(x-dx*.3,y+.75,z-dz*.3,dx,0,dz,reach+.3); if (h && Math.hypot(h.nx, h.nz) > .75 && (!best || h.t < best.h.t)) best = { s, h }; }
    if (!best || -(best.h.nx * dx + best.h.nz * dz) < .5) return null; const c = new Climb(best.s, best.h, x, y, z);
    if (this.hang?.(c, best.s, best.h, y, x, z)) return c;
    const lip = handhold(best.s, best.h.x, y + 2.06, best.h.z, c.nx, c.nz, .92);
    const blocked = () => {
      if (this.w.sim.time < (this.hintUntil || 0)) return;
      this.hintUntil = this.w.sim.time + 3;
      this.w.say('No handhold · Aim for a sill or ledge', 1400);
    };
    if (!lip) { blocked(); return null; }
    c.anchored = true;
    c.blocked = blocked;
    c.run = () => {
      const rise = clamp(lip.y - y - 1.65, .08, 1.4);
      c.leap = { t:0, x:0, y:rise / LEAP.far, dur:LEAP.dur, n:0, run:0 };
    };
    return c;
  }
  /* the holds of one building, worked out the first time you touch it */
  holds(s) { const rec = s.rec, w = this.w; if (!rec?.b || rec.b.mh) return null; if (s.holds === undefined) { const base = Glass.prototype.floor.call({ w }, rec); s.holds = new Holds(rec.b, rec.pts, rec.area, base, e => [2.5, 4.5, 7].some(d => w.streetAt?.(e.x + e.tx * e.L / 2 + e.nx * d, e.z + e.tz * e.L / 2 + e.nz * d))); for(const e of s.holds.e){let best=.65;for(const F of s.facades||[]){if(e.nx*F.nx+e.nz*F.nz<.95)continue;const d=Math.max(Math.hypot(e.x-F.x,e.z-F.z),Math.hypot(e.x+e.tx*e.L-F.X,e.z+e.tz*e.L-F.Z));if(d<best){best=d;e.face=F;}}} } return s.holds; }
  hints(c) {
    const w = this.w; c.blocked = () => { if (w.sim.time < (this.hintUntil || 0)) return; this.hintUntil = w.sim.time + 3; w.say('Too far · Go along and try another window', 1400); };
    c.landed = d => { w.a.hap?.(); w.a.fx?.play?.('thud', Math.min(.55, .14 + d * .12)); };
  }
  /* catch the nearest window you can get your hands on. x, z: where you stand */
  hang(c, s, h, y, x, z) {
    const H = this.holds(s), F = H?.find(h.x, h.z, c.nx, c.nz); if (!F) return false; const list = H.on(F.i).filter(q => q.y > y + 1.3 && q.y < y + 3.5).map(q => ({ ...q, u: clamp(F.u, Math.min(q.a + .16, (q.a + q.b) / 2), Math.max(q.b - .16, (q.a + q.b) / 2)) })).filter(q => Math.abs(q.u - F.u) < 1.9).sort((p, q) => Math.abs(p.u - F.u) * 1.4 + Math.abs(p.y - y - 2.4) - Math.abs(q.u - F.u) * 1.4 - Math.abs(q.y - y - 2.4));
    c.H = H; c.px = x; c.pz = z; c.at = { i: F.i, u: F.u, y: y + HANG, a: F.u, b: F.u }; for (const q of list) if (c.spring(q)) { this.hints(c); c.run = () => {}; return true; } c.H = c.at = null; c.leap = null; c.px = h.x + c.nx * GAP; c.pz = h.z + c.nz * GAP; return false;
  }
  /* low at the edge of a roof, going over: turn round and hang from it. Null while there is roof ahead, or nothing much below */
  brink(x, y, z, dx, dz) {
    for (const s of this.map.values()) {
      if (!s || y < s.low - .35 || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || Math.abs(s.floor(x, z, y + .3) - y) > .4) continue; if (s.floor(x + dx * .55, z + dz * .55, y + .3) > y - 2.4) return null;
      const h = s.ray(x + dx * 1.5, y - .5, z + dz * 1.5, -dx, 0, -dz, 2.2); if (!h || h.nx * dx + h.nz * dz < .55) return null; const c = new Climb(s, h, h.x + h.nx * GAP, y - 1.92, h.z + h.nz * GAP); c.lift = 1.92; c.wait = true; const H = this.holds?.(s), F = H?.find(h.x, h.z, c.nx, c.nz); if (F) { const q = { i: F.i, u: F.u, y: y, a: F.u - .5, b: F.u + .5 }; c.H = H; if (c.take(q)) this.hints(c); else c.H = null; } return c;
    } return null;
  }
  /* the roof under your feet, if you are up there */
  at(x, z, y) { let best = -Infinity; for (const s of this.map.values()) { if (!s || x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue; const h = s.floor(x, z, y + .45); if (h > best) best = h; } return best; }
  /* walls, lift houses and parapets that stand on the roof */
  push(r, y, rad) { for (const s of this.map.values()) { if (!s || y < s.low - .35 || r.x < s.x0 - 1 || r.x > s.x1 + 1 || r.z < s.z0 - 1 || r.z > s.z1 + 1) continue; for (const lift of [.55, 1.2]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a), h = s.ray(r.x, y + lift, r.z, dx, 0, dz, rad); if (h && Math.hypot(h.nx, h.nz) > .7) { const p = rad - h.t; r.x -= dx * p; r.z -= dz * p; r.moved = true; } } } }
  update(dt) { const w = this.w.walker; if ((this.tick -= dt) > 0) return; this.tick = .12; const high = w.c || !w.onGround || w.y > this.w.heightAt(w.x, w.z) + 2; if (high) for (const rec of this.near(w.x, w.z, 9)) if (!this.map.has(rec) && this.get(rec) !== undefined) break; for (const [rec, s] of this.map) if (w.x < rec.x0 - 45 || w.x > rec.x1 + 45 || w.z < rec.z0 - 45 || w.z > rec.z1 + 45 || !this.w.tiles.has(rec.tile)) { delete rec.low; this.map.delete(rec); void s; } }
}

/* hands and feet on the wall. Diagonal pairs move together: right hand with left foot, left hand with right foot. ch: the character; c: the Climb; ox, oz: the scene's origin */
const REST = [[.25, 1.9, 1], [-.25, 1.9, 0], [.17, .14, 0], [-.17, .14, 1]];
/* hanging: both hands on the sill, feet against the wall, and in a leap the hands go first and the knees come up */
function hung(ch, c, dt, ox, oz) {
  const [rx, rz] = c.right(), k = ch.root.scale.x || 1, l = c.leap, A = l?.was || c.at, e = l ? ease(clamp((l.t - .12) / .62, 0, 1)) : 0, wave = l ? 0 : Math.sin(c.phase * Math.PI * 2) * Math.min(1, Math.abs(c.side) * 1.6), air = l ? Math.sin(l.t * Math.PI) : 0;
  const grab = (q, s) => { const p = c.H.at(q.i, q.u), R = [p.nz, -p.nx], y = q.y; return { x: p.x + R[0] * s + p.nx * .07, y, z: p.z + R[1] * s + p.nz * .07 }; }, hand = (s, first) => { const lead = l && Math.sign(c.side || s) === Math.sign(s) ? .1 : 0, a = grab(A, s), t = l ? ease(clamp((l.t - .12 + lead) / .62, 0, 1)) : 0; if (!l) return grab({ ...A, u: A.u + c.H.hand(A.i) * wave * .13 * first }, s); const b = grab(l.q, s); return { x: a.x + (b.x - a.x) * t + c.nx * air * .16, y: a.y + (b.y - a.y) * t + air * .1, z: a.z + (b.z - a.z) * t + c.nz * air * .16 }; };
  const foot = (s, y) => { const up = air * .34, X = c.px + rx * (s - c.sw * .3), Z = c.pz + rz * (s - c.sw * .3), Y = c.y + y * k + up, h = c.wall(X, Y, Z, .8, .9), g = .13 + air * .16; return h && Math.abs((h.x - c.px) * c.nx + (h.z - c.pz) * c.nz) < GAP + .4 ? { x: h.x + c.nx * g, y: Y, z: h.z + c.nz * g } : { x: X - c.nx * (GAP - g), y: Y, z: Z - c.nz * (GAP - g) }; };
  ch.body.rotation.set(.06 + air * .2, 0, c.sw); ch.body.position.set(c.sw * .3, .97 - air * .05 + .015 * Math.sin(c.t * 2), -.03); ch.hips.rotation.set(-.05 - air * .2, 0, c.sw * .6); ch.spine.rotation.set(-.04, 0, -c.sw * .4); ch.headG.rotation.set(l && l.body.y < l.from.y - .2 ? .4 : -.4, clamp((l ? (l.body.x - l.from.x) * rx + (l.body.z - l.from.z) * rz : c.side) * -.45, -.8, .8), 0); void e;
  const F = p => ({ x: p.x - ox, y: p.y, z: p.z - oz }); reachTo(ch, ch.armR, F(hand(.23, 1)), 1); reachTo(ch, ch.armL, F(hand(-.23, -1)), 1); stepTo(ch, ch.legR, F(foot(.16, .3)), 1); stepTo(ch, ch.legL, F(foot(-.16, .12)), 1);
}
export function pose(ch, c, dt, ox, oz) {
  if (c.H) return hung(ch, c, dt, ox, oz);
  const [rx, rz] = c.right(), P = c.pins ||= REST.map(() => null), half = Math.floor(c.phase * 2) & 1, step = c.half !== undefined && c.half !== half; c.half = half; const v = Math.hypot(c.up, c.side), lead = Math.min(.27, v * .16), ux = v > .05 ? c.side / v : 0, uy = v > .05 ? c.up / v : 0, k = ch.root.scale.x || 1;
  REST.forEach(([s, y, set], i) => {
    const at = (a, b) => { const x = c.px + rx * a, z = c.pz + rz * a, h = c.wall(x, c.y + b, z, .8, .9), gap = i < 2 ? .035 : .13; return h ? { x: h.x + c.nx * gap, y: h.y, z: h.z + c.nz * gap } : { x: x - c.nx * (GAP - gap), y: c.y + b, z: z - c.nz * (GAP - gap) }; };
    const p = P[i] ||= { at: at(s, y * k), t: 1 }, off = Math.hypot(p.at.x - (c.px + rx * s), p.at.z - (c.pz + rz * s)) + Math.abs(p.at.y - c.y - y * k);
    if (p.t >= 1 && (step && set === half && v > .05 || off > GAP + .62 || v < .05 && off > GAP + .3 && set === (Math.floor(c.t * 3) & 1))) { p.from = p.at; p.to = at(s + ux * lead, y * k + uy * lead); p.t = 0; }
    if (p.t < 1) { p.t = Math.min(1, p.t + dt / (c.leap ? .11 : .17)); const e = ease(p.t), arc = Math.sin(e * Math.PI) * .09; p.at = { x: p.from.x + (p.to.x - p.from.x) * e + c.nx * arc, y: p.from.y + (p.to.y - p.from.y) * e, z: p.from.z + (p.to.z - p.from.z) * e + c.nz * arc }; }
  });
  const sway = (P[0].at.y - P[1].at.y) * .22; const lp = c.leap ? Math.sin(Math.min(1, c.leap.t) * Math.PI) : 0; ch.body.rotation.set(.1 + lp * .16, 0, sway * .5 + c.sw); ch.body.position.set(sway * .25 + c.sw * .3, .97 + .02 * Math.sin(c.t * 2), -.03); ch.hips.rotation.set(-.05, 0, -sway * .7 + c.sw * .5); ch.spine.rotation.set(-.06, 0, sway * .6); ch.headG.rotation.set(c.up < -.2 ? .35 : -.42, clamp(-c.side * .35, -.6, .6), 0);
  const F = i => ({ x: P[i].at.x - ox, y: P[i].at.y, z: P[i].at.z - oz }); reachTo(ch, ch.armR, F(0), 1); reachTo(ch, ch.armL, F(1), 1); stepTo(ch, ch.legR, F(2), 1); stepTo(ch, ch.legL, F(3), 1);
}
