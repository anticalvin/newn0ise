// Car against car. Every vehicle is a box with a mass: a hit passes momentum and spin between both of them, bends the bodywork where it landed, and the one that was struck slides, spins and can go over.
// The rules (meet, bounce, slide, roll, dent) are plain functions; Crashes ties them to the car you drive, the traffic and the parked rows. Shapes are boxes on the ground plane; the bodywork is only drawn bent.
import * as THREE from 'three';
import { bodies } from './traffic-models.js';
import { respond } from './contacts.js';
import { Particles } from '../../../src/core/vdamage.js';
import { GROUND } from '../../../src/core/carmodel.js';
import { disposeTrafficVisual } from './vehicle-occupants.js';
import { viewTest } from './lod.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), MAX = 24;
/* two boxes {x, z, yaw, W, L}: the way out from a to b, how deep, and where they touch. null when apart */
export function meet(a, b, grow = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, R = (Math.hypot(a.W, a.L) + Math.hypot(b.W, b.L)) / 2 + grow; if (dx * dx + dz * dz > R * R) return null;
  const s = Math.sin(a.yaw), c = Math.cos(a.yaw), u = Math.sin(b.yaw), v = Math.cos(b.yaw); let depth = Infinity, nx = 0, nz = 0;
  for (const [i, j] of [[s, c], [c, -s], [u, v], [v, -u]]) { const d = i * dx + j * dz, o = ((a.L + grow * 2) * Math.abs(i * s + j * c) + (a.W + grow * 2) * Math.abs(i * c - j * s) + b.L * Math.abs(i * u + j * v) + b.W * Math.abs(i * v - j * u)) / 2 - Math.abs(d); if (o <= 0) return null; if (o < depth) { depth = o; const g = d < 0 ? -1 : 1; nx = i * g; nz = j * g; } }
  let px = 0, pz = 0, n = 0; const inside = (o, x, z, m) => { const S = Math.sin(o.yaw), C = Math.cos(o.yaw), X = x - o.x, Z = z - o.z; return Math.abs(X * S + Z * C) <= o.L / 2 + m && Math.abs(X * C - Z * S) <= o.W / 2 + m; };
  for (const [p, q] of [[a, b], [b, a]]) { const S = Math.sin(p.yaw), C = Math.cos(p.yaw); for (const f of [-1, 0, 1]) for (const e of [-1, 1]) { const x = p.x + S * f * p.L / 2 + C * e * p.W / 2, z = p.z + C * f * p.L / 2 - S * e * p.W / 2; if (inside(q, x, z, .02 + grow)) { px += x; pz += z; n++; } } }
  if (!n) { px = (a.x + b.x) / 2; pz = (a.z + b.z) / 2; n = 1; } return { nx, nz, depth: depth - grow, px: px / n, pz: pz / n };
}
// Continuous translation of two oriented boxes over the player's predicted step.
// A narrow perpendicular car can be entirely between the sampled endpoints.
export function sweptMeet(a,end,b){
  const sx=Math.sin(a.yaw),sz=Math.cos(a.yaw),bx=Math.sin(b.yaw),bz=Math.cos(b.yaw),dx=end.x-a.x,dz=end.z-a.z,rx=b.x-a.x,rz=b.z-a.z;let enter=0,exit=1;
  for(const [x,z] of [[sx,sz],[sz,-sx],[bx,bz],[bz,-bx]]){
    const r=(a.L*Math.abs(x*sx+z*sz)+a.W*Math.abs(x*sz-z*sx)+b.L*Math.abs(x*bx+z*bz)+b.W*Math.abs(x*bz-z*bx))/2, v=dx*x+dz*z, q=rx*x+rz*z;
    if(Math.abs(v)<1e-10){if(Math.abs(q)>=r)return null;continue;}
    const lo=(q-r)/v,hi=(q+r)/v;enter=Math.max(enter,Math.min(lo,hi));exit=Math.min(exit,Math.max(lo,hi));if(enter>=exit)return null;
  }
  if(exit<=0||enter>=1)return null;
  // A tiny advance inside the interval gives the existing exact SAT contact a positive depth.
  const t=Math.min(exit-1e-8,enter+Math.min(.002/Math.max(.001,Math.hypot(dx,dz)),(exit-enter)*.5)),pose={...end,x:a.x+dx*t,z:a.z+dz*t};
  const contact=meet(pose,b);return contact?{t,pose,contact}:null;
}
const inertia = o => o.m * (o.W * o.W + o.L * o.L) / 12;
/* pass momentum along the touch: bodies carry vx, vz, w (turn rate) and m. Returns how hard, or null when they are already parting */
export function bounce(a, b, h, e = .16, mu = .32) {
  const ax = h.px - a.x, az = h.pz - a.z, bx = h.px - b.x, bz = h.pz - b.z, Ia = inertia(a), Ib = inertia(b), rel = () => [(b.vx + b.w * bz) - (a.vx + a.w * az), (b.vz - b.w * bx) - (a.vz - a.w * ax)], push = (j, nx, nz) => { a.vx -= nx * j / a.m; a.vz -= nz * j / a.m; a.w -= (az * nx - ax * nz) * j / Ia; b.vx += nx * j / b.m; b.vz += nz * j / b.m; b.w += (bz * nx - bx * nz) * j / Ib; }, eff = (nx, nz) => 1 / (1 / a.m + 1 / b.m + (az * nx - ax * nz) ** 2 / Ia + (bz * nx - bx * nz) ** 2 / Ib);
  let [rx, rz] = rel(); const vn = rx * h.nx + rz * h.nz; if (vn >= 0) return null; const j = -(1 + e) * vn * eff(h.nx, h.nz); push(j, h.nx, h.nz);
  [rx, rz] = rel(); const tx = -h.nz, tz = h.nx, vt = rx * tx + rz * tz, jt = clamp(-vt * eff(tx, tz), -mu * j, mu * j); push(jt, tx, tz); return { into: -vn, j, a: j / a.m, b: j / b.m };
}
/* a car nobody drives: tyres drag far more sideways than forwards, and the spin dies out */
export function slide(o, dt, grip = 1) {
  const s = Math.sin(o.yaw), c = Math.cos(o.yaw); let f = o.vx * s + o.vz * c, l = o.vx * c - o.vz * s; const over = Math.abs(o.roll || 0) > .6, kf = (over ? 5.5 : 3.6) * grip * dt, kl = (over ? 5.5 : 8) * grip * dt; f -= Math.sign(f) * Math.min(Math.abs(f), kf); l -= Math.sign(l) * Math.min(Math.abs(l), kl); o.vx = s * f + c * l; o.vz = c * f - s * l;
  o.w -= Math.sign(o.w) * Math.min(Math.abs(o.w), (2.6 + Math.abs(o.w) * .5) * grip * dt); o.x += o.vx * dt; o.z += o.vz * dt; o.yaw += o.w * dt; return Math.hypot(o.vx, o.vz) < .08 && Math.abs(o.w) < .03;
}
/* over it goes: it can lie on its wheels, on either side or on the roof, with an edge to tip across between them */
export function roll(o, dt) { o.rollV = ((o.rollV || 0) - 15 * Math.sin(4 * (o.roll || 0)) * dt) * Math.exp(-1.7 * dt); o.roll = (o.roll || 0) + o.rollV * dt; const q = Math.PI / 2; if (Math.abs(o.rollV) < .08 && Math.abs(Math.sin(4 * o.roll)) < .06) { o.roll = Math.round(o.roll / q) * q; o.rollV = 0; } return o.rollV === 0; }
/* long triangles are cut so there is something to bend; every attribute is kept */
export function finer(geo, edge = .36, cap = 24000) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (let pass = 0; pass < 3; pass++) {
    const P = g.attributes.position.array, T = P.length / 9, cut = []; let k = 0; for (let t = 0; t < T; t++) { let m = 0; for (let i = 0; i < 3; i++) { const a = t * 9 + i * 3, b = t * 9 + (i + 1) % 3 * 3; m = Math.max(m, Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2])); } cut.push(m > edge && T + k * 3 < cap); if (cut[t]) k++; } if (!k) break;
    const out = new THREE.BufferGeometry(); for (const [name, A] of Object.entries(g.attributes)) { const z = A.itemSize, src = A.array, dst = new src.constructor((T + k * 3) * 3 * z); let o = 0; const put = (a, b) => { for (let i = 0; i < z; i++) dst[o++] = a === b ? src[a * z + i] : (src[a * z + i] + src[b * z + i]) / 2; }; for (let t = 0; t < T; t++) { const a = t * 3, b = a + 1, c = a + 2; if (!cut[t]) { put(a, a); put(b, b); put(c, c); } else for (const q of [[a, a, a, b, c, a], [a, b, b, b, b, c], [c, a, b, c, c, c], [a, b, b, c, c, a]]) { put(q[0], q[1]); put(q[2], q[3]); put(q[4], q[5]); } } out.setAttribute(name, new THREE.BufferAttribute(dst, z, A.normalized)); } g.dispose(); g = out;
  } g.userData.rest = Float32Array.from(g.attributes.position.array); g.userData.own = true; return g;
}
/* folds in sheet metal: broad waves with a few sharper creases, the same at the same place on the car whichever part it belongs to */
export function fold(x, y, z) { const a = Math.sin(x * 5.3 + 1.7 * Math.sin(z * 3.1 + y * 2.3)), b = Math.sin(z * 7.9 + 1.3 * Math.sin(x * 4.7 + 1.1)), c = 1 - Math.abs(Math.sin(x * 6.1 + z * 4.3 + y * 5.9)); return .5 + .28 * a * b + .3 * c * c - .1; }
/* corners that shared a smooth normal before the hit keep sharing one after it */
function weld(g) { const P = g.userData.rest, N = g.attributes.normal?.array, ids = new Map(), out = new Int32Array(P.length / 3); for (let i = 0; i < out.length; i++) { const o = i * 3, k = Math.round(P[o] * 500) + ',' + Math.round(P[o + 1] * 500) + ',' + Math.round(P[o + 2] * 500) + (N ? ',' + Math.round(N[o] * 3) + ',' + Math.round(N[o + 1] * 3) + ',' + Math.round(N[o + 2] * 3) : ''); let id = ids.get(k); if (id === undefined) ids.set(k, id = ids.size); out[i] = id; } g.userData.sum = new Float32Array(ids.size * 3); return out; }
/* push the skin near p along d (both in the shape's own space; `to` takes that space to the car's). Never more than .5 m from where it began */
export function dent(g, p, d, depth, r, scale = 1, to = null, guard = null) {
  const P = g.attributes.position, A = P.array, N = g.attributes.normal?.array, B = g.userData.rest, hit = new Set(), V = new THREE.Vector3(); let top = 0; for (let i = 0; i < A.length; i += 3) { const x = B[i] - p.x, y = (B[i + 1] - p.y) * .8, z = B[i + 2] - p.z, q = (x * x + y * y + z * z) / (r * r); if (q >= 1) continue; V.set(B[i], B[i + 1], B[i + 2]); if (to) V.applyMatrix4(to); const n = fold(V.x, V.y, V.z), w = (1 - q) ** 1.3 * depth * (.45 + .9 * n); let X = A[i] - B[i] + d.x * w, Y = A[i + 1] - B[i + 1] + d.y * w + (n - .42) * w * .4, Z = A[i + 2] - B[i + 2] + d.z * w; const L = Math.hypot(X, Y, Z), cap = .5 / scale; if (L > cap) { X *= cap / L; Y *= cap / L; Z *= cap / L; } A[i] = B[i] + X; A[i + 1] = B[i + 1] + Y; A[i + 2] = B[i + 2] + Z; if(guard)guard(A,B,i);top = Math.max(top, Math.hypot(A[i]-B[i],A[i+1]-B[i+1],A[i+2]-B[i+2])); hit.add(Math.floor(i / 9)); }
  if (N && hit.size) { const W = g.userData.weld ||= weld(g), S = g.userData.sum; S.fill(0); const face = t => { const o = t * 9, ax = A[o + 3] - A[o], ay = A[o + 4] - A[o + 1], az = A[o + 5] - A[o + 2], bx = A[o + 6] - A[o], by = A[o + 7] - A[o + 1], bz = A[o + 8] - A[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (let k = 0; k < 3; k++) { const w = W[t * 3 + k] * 3; S[w] += x; S[w + 1] += y; S[w + 2] += z; } }; for (let t = 0; t < A.length / 9; t++) face(t);
    for (const t of hit) for (let k = 0; k < 3; k++) { const o = t * 9 + k * 3, w = W[t * 3 + k] * 3, L = Math.hypot(S[w], S[w + 1], S[w + 2]); if (L < 1e-12) continue; N[o] = S[w] / L; N[o + 1] = S[w + 1] / L; N[o + 2] = S[w + 2] / L; } }
  if (hit.size) { P.needsUpdate = true; if (N) g.attributes.normal.needsUpdate = true; } return top;
}
/* what a knock of dv (m/s) costs: bodywork, engine, and you */
export const harm = dv => ({ depth: clamp((dv - 1.2) * .045, 0, .42), r: clamp(.55 + dv * .055, .5, 1.5), car: dv < 2.5 ? 0 : (dv - 2.5) * 4.2, you: dv < 8 ? 0 : Math.round((dv - 8) * 4.5) });

const size = vc => { const [, W, H, L] = bodies[vc] || bodies.sedan; return { W, L, H: H || 1.45, m: 185 * W * L }; };
/* the four ways out of a car for someone standing in it, nearest first: [x, z, how far], or null when they are clear of it */
export function exits(b, x, z, r = .3) { const s = Math.sin(b.yaw), k = Math.cos(b.yaw), X = x - b.x, Z = z - b.z, f = X * s + Z * k, l = X * k - Z * s, F = b.L / 2 + r, S = b.W / 2 + r; if (Math.abs(f) >= F || Math.abs(l) >= S) return null; return [[k, -s, S - l], [-k, s, S + l], [s, k, F - f], [-s, -k, F + f]].sort((p, q) => p[2] - q[2]); }
/* whose fault: you, if you were the one closing in. n points from you to them. Being driven into is nobody's crime but theirs */
export const fault = (me, b, h) => { const mine = me.vx * h.nx + me.vz * h.nz, theirs = -(b.vx * h.nx + b.vz * h.nz); return mine > 2 && mine >= theirs; };
export class Crashes {
  constructor(world) { this.w = world; this.loose = []; this.n = 0; this.group = new THREE.Group(); this.group.name = 'wrecks'; world.group.add(this.group); this.M = new THREE.Matrix4(); this.stats = { hits: 0, rolled: 0, parked: 0 }; this.soft = new Map(); }
  get puff() { const w = this.w; if(!this.pts){ this.puffOrigin={...w.origin}; this.pts=new Particles({ scene: w.a.scene, renderer: w.a.renderer, terrain: { hAt: (x, z) => w.groundAt(x + w.origin.x, z + w.origin.z) } }, 420,{readableSmoke:true}); } this.alignPuffs(); return this.pts; }
  alignPuffs(){ const p=this.puffOrigin,o=this.w.origin;if(!this.pts||!p)return;const x=p.x-o.x,z=p.z-o.z;if(x||z){this.pts.translate(x,z);this.puffOrigin={...o};} }
  mine() { const c = this.w.car, d = c.mesh?.userData.model?.dims, sx = c.mesh?.scale.x || 1, sz = c.mesh?.scale.z || 1, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { car: c, x: c.x, z: c.z, yaw: c.yaw, W: d ? d.W * sx : 1.8, L: d ? d.L * sz : 4.2, m: c.cls?.mass || 1400, vx: s * c.speed + k * c.lat, vz: k * c.speed - s * c.lat, w: c.spin || 0 }; }
  give(b) { const c = b.car, s = Math.sin(c.yaw), k = Math.cos(c.yaw); c.speed = b.vx * s + b.vz * k; c.lat = b.vx * k - b.vz * s; c.spin = clamp(b.w, -4, 4); c.x = b.x; c.z = b.z; }
  sizeOf(vc) { return size(vc); }
  body(a) { if (a.loose) return a.loose; this.w.sim.look(a); const S = size(a.vc), v = a.v || 0; return { a, x: a.x, z: a.z, yaw: a.yaw, ...S, vx: Math.sin(a.yaw) * v, vz: Math.cos(a.yaw) * v, w: 0 }; }
  /* a car becomes a free body with its own bent shape; the oldest one that nobody looks at goes back first */
  free(b, colour) {
    if (b.free) return b; const w = this.w; if (this.loose.length >= MAX) { const old = this.spare(); if (old) this.settle(old); }
    const F = w.sim.fleet[b.a?.vc || b.vc] || w.sim.fleet.sedan, mesh = new THREE.InstancedMesh(finer(F.geometry), F.material, 1); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; const c = new THREE.Color(); if (colour != null) c.setHex(colour); else { const a = b.a, K = w.sim.look(a); a.vc === 'taxi' ? c.setHex(0xf3eee1) : K.color ? c.setHSL(...K.color) : c.setHSL(a.hue, a.hue > .6 ? .05 : .45, a.hue > .6 ? .55 : .4); } mesh.setColorAt(0, c); this.group.add(mesh);
    if (colour != null) b.colour = colour; Object.assign(b, { free: true, mesh, y: this.floor(b, b.x, b.z), vy: 0, roll: 0, rollV: 0, hp: 100, still: 0, t: 0 }); if (b.a) { b.a.loose = b; b.a.v = 0; b.a.stopT = 0; b.a.vx = b.a.vz = 0; b.lane = [b.x, b.z, b.yaw]; } mesh.userData.trafficActor = b.a?.id;
    const detail=b.a&&w.sim.occupancy?.take(b.a.id);if(detail){b.detail=detail;this.group.add(detail.root);mesh.visible=false;detail.root.visible=true;detail.root.updateMatrixWorld(true);const inv=detail.root.matrixWorld.clone().invert(),wheels=new Set(detail.model.wheels||[]),skin=[];const visit=o=>{if(o===detail.driver||wheels.has(o))return;if(o.isMesh&&o.geometry?.attributes.position&&!o.isInstancedMesh&&!o.material?.isShaderMaterial)skin.push({m:o,to:inv.clone().multiply(o.matrixWorld)});for(const child of o.children)visit(child);};visit(detail.root);b.detailSkin=skin;}
    this.loose.push(b); this.pose(b); return b; // before hiding the traffic instance, install its physical pose immediately
  }
  /* could you be looking at it: ahead of the camera, or close enough to hear it go */
  seen(b) { const w = this.w, f = w.driving ? w.car : w.walker, dx = b.x - f.x, dz = b.z - f.z, d = Math.hypot(dx, dz); if(d<25)return true;if(d>=240)return false;const camera=w.a.camera;if(camera?.isCamera)return viewTest(camera)(b.x-w.origin.x,b.y||0,b.z-w.origin.z,d);const c=w.a.cam?.yaw||0;return -Math.sin(c)*dx-Math.cos(c)*dz>d*.2; }
  /* which one can go when there are too many: never one in view, the furthest first */
  spare() { let o = null, bd = 0; const f = this.w.driving ? this.w.car : this.w.walker; for (const b of this.loose) { if (this.seen(b)) continue; const d = Math.hypot(b.x - f.x, b.z - f.z) + (b.still > 6 ? 60 : 0); if (d > bd) { bd = d; o = b; } } return o; }
  /* back into the traffic, but only from where it stands: if its lane is somewhere else, or gone, it stays a car at the side of the road */
  rejoin(b) {
    const a=b.a;
    // place() normally returns the loose body's position, not its lane. Never
    // retire a visible wreck on that false match (it snapped back metres away).
    // Keep a dented car at the collision site until it is no longer visible.
    if(!this.seen(b)) return this.settle(b);
    b.still=1; b.stay=(b.stay||0)+1;
  }
  floor(b, x, z) { return b.a ? this.w.actorFloor(x, z, b.a) : this.w.groundAt(x, z, b.y); }
  /* done with: a parked car or a wreck is cleared away, a car that can still drive finds its lane again */
  settle(b) { const i = this.loose.indexOf(b); if (i >= 0) this.loose.splice(i, 1); b.mesh.removeFromParent(); b.mesh.geometry.dispose(); b.mesh.dispose(); if(b.detail)disposeTrafficVisual(b.detail.root);const a = b.a; if (!a || a.loose !== b) return; a.loose = null; a.wreck = 0; a.ox = a.oz = 0; a.twist = 0; if (this.w.sim.place(a)) { a.ox = b.x - a.x; a.oz = b.z - a.z; if (Math.hypot(a.ox, a.oz) > 7) a.ox = a.oz = 0; else { a.twist = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)); this.w.sim.place(a); } a.px = a.x; a.pz = a.z; } }
  /* where a hit lands, seen from the car: bend the panels, throw sparks and glass, wear the engine down */
  mark(b, h, dv, sign) {
    const H = harm(dv); if (dv < 1.3) return; const s = Math.sin(b.yaw), k = Math.cos(b.yaw), X = h.px - b.x, Z = h.pz - b.z, p = new THREE.Vector3(clamp(X * k - Z * s, -b.W / 2, b.W / 2), .62, clamp(X * s + Z * k, -b.L / 2, b.L / 2)), nx = h.nx * sign, nz = h.nz * sign, d = new THREE.Vector3(nx * k - nz * s, -.06, nx * s + nz * k).normalize();
    if (b.free) { dent(b.mesh.geometry, p, d, H.depth, H.r); b.hp -= H.car;
      if(b.detailSkin)for(const S of b.detailSkin){S.inv ||= S.to.clone().invert();const q=p.clone().add(new THREE.Vector3(0,GROUND,0)).applyMatrix4(S.inv),v=d.clone().transformDirection(S.inv),sc=S.to.getMaxScaleOnAxis();if(!S.m.geometry.boundingSphere)S.m.geometry.computeBoundingSphere();const bs=S.m.geometry.boundingSphere;if(bs.center.distanceTo(q)>bs.radius+H.r/sc)continue;this.cut(S);dent(S.m.geometry,q,v,H.depth/sc,H.r/sc,sc,S.to);}
    } else if (b.car) this.bend(b.car, p, d, H);
    const w = this.w, x = h.px - w.origin.x, z = h.pz - w.origin.z, y = (b.y ?? b.car?.y ?? 0) + .55, U = () => Math.random() - .5; for (let i = 0; i < Math.min(26, dv * 2.2); i++) this.puff.emit(0, x, y, z, U() * 7 + b.vx * .4, Math.random() * 3.4, U() * 7 + b.vz * .4, .25 + Math.random() * .5, .035, 1, .72, .34); if (dv > 5) for (let i = 0; i < Math.min(24, dv * 1.6); i++) this.puff.emit(2, x + U(), y + .35, z + U(), U() * 5 + b.vx * .5, Math.random() * 3, U() * 5 + b.vz * .5, 1 + Math.random(), .05, .78, .88, .9);
    if (dv > 6) w.smash.burst(h.px, y - .4, h.pz, Math.min(9, dv * .6 | 0), .16, [0x1b1d1f, 0x2a2d30, 0xb9bcbd], b.vx * .5 + nx * 3, b.vz * .5 + nz * 3, 2.2, true);
  }
  skin(car) {
    const D = car.harm ||= { hp: 100, toe: 0 }, m = car.mesh; if (D.skin) return D.skin; D.skin = []; m.updateWorldMatrix(true,true);
    const inv = m.parent.matrixWorld.clone().invert(), model=m.userData.model,modelInv=m.matrixWorld.clone().invert(), wheels=new Set(car.wheels);
    // The stock model already declares its deformable exterior. Never bend
    // the wheel, seat, upholstery, footwell, dashboard or mixed static trim
    // while their game/animation anchors remain stationary.
    const exterior=model?.cabinTub?new Set([...model.dentMeshes,...model.glassMeshes,...model.lights.heads,...model.lights.tails]):null;
    if(exterior)model.trunk?.pivot?.traverse(o=>{if(o.isMesh)exterior.add(o);});
    const walk=o=>{if(wheels.has(o))return;
      if(o.isMesh&&(!exterior||exterior.has(o))&&o.geometry?.attributes.position&&!o.isInstancedMesh&&!o.material?.isShaderMaterial){
        const S={m:o,to:inv.clone().multiply(o.matrixWorld)};
        if(exterior){const M=modelInv.clone().multiply(o.matrixWorld),back=M.clone().invert(),p=model.dims,A=new THREE.Vector3(),B=new THREE.Vector3();const door=model.doors.find(d=>{let q=o;while(q&&q!==m){if(q===d.pivot)return true;q=q.parent;}return false;});
          // Preserve room for the seated character. Only the near-side
          // stock cabin skin has a local inward limit; longitudinal crumple,
          // detached/open door movement, bonnet/boot and engine damage remain.
          S.guard=(v,rest,i)=>{if(door&&(Math.abs(door.pivot.rotation.y)>.25||door.hang))return;A.fromArray(rest,i).applyMatrix4(M);
            const edge=Math.min(A.z-p.cabin[0],p.cabin[1]-A.z),side=Math.sign(A.x);if(Math.abs(A.x)<p.W*.31||edge<=0||A.y<-.57||A.y>p.H-.73)return;
            B.fromArray(v,i).applyMatrix4(M);const min=Math.min(Math.abs(A.x),p.W*.5-.12),amount=clamp(edge/.22,0,1),limit=Math.min(Math.abs(A.x),min)*amount;
            if(side*B.x>=limit)return;B.x=side*limit;B.applyMatrix4(back).toArray(v,i);
          };}
        D.skin.push(S);
      }
      for(const c of o.children)walk(c);
    };walk(m);return D.skin;
  }
  cut(S) { const old = S.m.geometry, sc = S.to.getMaxScaleOnAxis(); if (old.userData.own) return false; const g = S.m.geometry = finer(old, .3 / sc, 4000); if (!old.userData.shared) old.dispose(); g.userData.weld = weld(g); g.computeBoundingSphere(); g.boundingSphere.radius += .5 / sc; return true; }
  /* the car you drive is many meshes: each is cut once, the first time it is bent */
  bend(car, p, d, H) { const m = car.mesh; if (!m || !H.depth) return; const D = car.harm ||= { hp: 100, toe: 0 }; D.hp = Math.max(0, D.hp - H.car); if (p.z > .8 && H.car > 14) D.toe = clamp(D.toe + Math.sign(p.x || .1) * -.006 * H.car / 14, -.035, .035); car.power = D.hp > 60 ? 1 : .35 + .65 * D.hp / 60; car.toe = D.toe;
    this.skin(car);
    for (const S of D.skin) { S.inv ||= S.to.clone().invert(); const q = p.clone().applyMatrix4(S.inv), v = d.clone().transformDirection(S.inv), sc = S.to.getMaxScaleOnAxis(); if (!S.m.geometry.boundingSphere) S.m.geometry.computeBoundingSphere(); const bs = S.m.geometry.boundingSphere; if (bs.center.distanceTo(q) > bs.radius + H.r / sc) continue; this.cut(S); dent(S.m.geometry, q, v, H.depth / sc, H.r / sc, sc, S.to,S.guard); } }
  /* a wall, a pole or a hard landing (manager.onImpact): n is the face you met */
  wall(car, into, nx, nz) { const b = this.mine(); b.car = car; const s = Math.sin(b.yaw), k = Math.cos(b.yaw), f = -(nx * s + nz * k), l = -(nx * k - nz * s), t = Math.min(b.L / 2 / Math.max(1e-3, Math.abs(f)), b.W / 2 / Math.max(1e-3, Math.abs(l))); this.mark(b, { px: b.x + (s * f + k * l) * t, pz: b.z + (k * f - s * l) * t, nx, nz }, into, 1); this.hurt(into); }
  hurt(dv) { const n = harm(dv).you, P = this.w.a.player; if (!n || !P || this.w.god || this.w.carCoasting) return; P.hp = Math.max(1, (P.hp || 120) - n); this.w.a.camera.userData.shake = Math.min(1.2, (this.w.a.camera.userData.shake || 0) + dv * .05); }
  level(a, y) { return Math.abs((a.loose ? a.loose.y : this.w.actorFloor(a.x, a.z, a)) - y) < 1.7; }
  /* before you move: whatever stands where the car is about to be */
  before(dt) {
    const w = this.w, c = w.car, sp = Math.hypot(c.speed, c.lat), me = this.mine(), T = w.sim.time; let any = 0; const ahead = { ...me, x: me.x + me.vx * dt, z: me.z + me.vz * dt };
    const hit = b => {
      // Entering at speed: the endpoint may already be so deep that the shortest separating axis is the wrong collision normal.
      // Use the first swept contact whenever the starting boxes were separate, keeping overlap recovery unchanged.
      let h=meet(ahead,b);const swept=!meet(me,b)&&sweptMeet(me,ahead,b);if(swept){ahead.x=swept.pose.x;ahead.z=swept.pose.z;h=swept.contact;}if(!h)return;const was = { ...b }, own = fault(ahead, b, h), r = bounce(ahead, b, h); if (r) { any = Math.max(any, r.into); if (r.b > 1.1 || b.free) { const L = b.free ? b : this.free(b); if (!b.free) Object.assign(L, { vx: b.vx, vz: b.vz, w: b.w }); L.still = 0; L.t = 0; L.by = own ? undefined : 'traffic'; this.tip(L, h, r.b); if (r.into > 1.6) this.mark(L, h, r.b, 1); } else { Object.assign(b, { vx: was.vx, vz: was.vz, w: 0 }); if (b.a) { b.a.stopT = T + 1.2; b.a.v = 0; } } if (r.into > 1.6) { this.mark(ahead, h, r.a, -1); this.hurt(r.a); this.noise(h, r.into, b.a, own); } }
      const share = b.free ? b.m / (ahead.m + b.m) : 1; ahead.x -= h.nx * h.depth * share; ahead.z -= h.nz * h.depth * share; if (b.free) { b.x += h.nx * h.depth * (1 - share); b.z += h.nz * h.depth * (1 - share); } any = Math.max(any, .01);
    };
    const reach=Math.max(9,sp*dt+Math.max(me.L,me.W)/2+5), candidates=[];
    for(const a of w.sim.actors.values())if(a.kind==='car'&&!a.gone&&a.tier!=='far'&&Math.abs(a.x-c.x)<reach&&Math.abs(a.z-c.z)<reach&&(a.x||a.z)&&!c.air&&this.level(a,c.y))candidates.push(this.body(a));
    for(const b of this.loose)if(!b.a&&Math.abs(b.x-c.x)<reach&&Math.abs(b.z-c.z)<reach&&!c.air&&Math.abs(b.y-c.y)<1.7)candidates.push(b);
    // Process contacts from the front of the swept path rather than Map insertion order.
    const ordered=candidates.map(b=>({b,t:sweptMeet(me,ahead,b)?.t??(meet(ahead,b)?1:Infinity)})).filter(o=>Number.isFinite(o.t)).sort((a,b)=>a.t-b.t);
    for(const o of ordered)hit(o.b);
    if (sp > 3.2) { const probe = { ...ahead, x: ahead.x + me.vx / sp * .55, z: ahead.z + me.vz / sp * .55 };
      for(const {S,q,x,z} of w.clutter?.collisionCars(c.x,c.z,reach)||[]){
        if(Math.abs(q[1]-c.y)>1.7)continue;
        const b={vc:q[4],x,z,yaw:q[3],...size(q[4]),vx:0,vz:0,w:0};
        if(!meet(probe,b,.05)&&!sweptMeet(me,ahead,b))continue;
        // Install the loose visual/physical owner before removing the precise parked record.
        const L=this.free(b,q[5]);w.clutter.removeCars(S,[q]);L.vx=L.vz=L.w=0;this.stats.parked++;hit(L);
      }
    }
    if (any) { ahead.x -= ahead.vx * dt; ahead.z -= ahead.vz * dt; this.give(ahead); } return any;
  }
  tip(L, h, dv) { const s = Math.sin(L.yaw), k = Math.cos(L.yaw), side = h.nx * k - h.nz * s; if (dv * Math.abs(side) > 7.5) { L.rollV = -Math.sign(side) * Math.min(7.5, (dv * Math.abs(side) - 6) * .95); L.vy = Math.min(3.4, dv * .2); this.stats.rolled++; } else if (dv > 9) L.vy = Math.min(1.8, dv * .1); }
  noise(h, into, a, own = true) { const w = this.w, n = Math.min(1, into / 15), at = { x: h.px - w.origin.x, y: w.car.y + .6, z: h.pz - w.origin.z }; this.stats.hits++; w.a.fx?.play?.(n > .5 ? 'rock' : 'crate', .4 + .6 * n, at); if (n > .5) w.a.fx?.play?.('barrel', n, at); w.a.hap?.(); if (into > 3) { this.told = (this.told || 0) + 1; w.sim.events.emit('crash', h.px, h.pz, { strength: n, radius: 45, ttl: 30, by: own ? 'player' : 'traffic' }); w.sim.events.emit('hazard', h.px, h.pz, { strength: 1, radius: 40, ttl: 12 }); if (a) a.panic = Math.max(a.panic || 0, w.sim.time + 4); } }
  /* two of the traffic, from sim.contacts */
  pair(a, b) { const A = this.body(a), B = this.body(b), h = meet(A, B, .1); if (!h) return false; const r = bounce(A, B, h); if (!r) return false; for (const [o, dv, s] of [[A, r.a, -1], [B, r.b, 1]]) { const v = { vx: o.vx, vz: o.vz, w: o.w }; this.free(o); Object.assign(o, v); o.still = o.t = 0; this.tip(o, h, dv); this.mark(o, h, dv, s); } const w = this.w; w.a.fx?.play?.('rock', Math.min(1, r.into / 14), { x: h.px - w.origin.x, y: A.y + .6, z: h.pz - w.origin.z }); return true; }
  /* nobody walks through a car, moving or not */
  foot(dt) { const w = this.w, m = w.walker; if (w.driving || w.god || w.tour.mode || w.launch.root.visible) return; const near = [...w.sim.actors.values()].filter(a => a.kind === 'car' && !a.gone && a.tier === 'near' && Math.abs(a.x - m.x) < 9 && Math.abs(a.z - m.z) < 9 && this.level(a, m.y)).map(a => this.body(a)); for (const b of this.loose) if (!b.a && Math.abs(b.x - m.x) < 9 && Math.abs(b.z - m.z) < 9 && Math.abs(b.y - m.y) < 1.7) near.push(b);
    for (const b of near) { const o = exits(b, m.x, m.z); if (!o) continue; const free = ([i, j, d]) => { const X = m.x + i * (d + .02), Z = m.z + j * (d + .02); return !w.walls(X, Z, .3, null).moved && !near.some(c => c !== b && exits(c, X, Z)); }, [i, j, d] = o[0][2] < .12 ? o[0] : o.find(free) || o[0], step = Math.min(d, 7 * dt + .02), q = w.resolve(m.x + i * step, m.z + j * step, .3, null);   // out by the nearest side that is open
      m.x = q.x; m.z = q.z; const v = m.vx * i + m.vz * j; if (v < 0) { m.vx -= i * v; m.vz -= j * v; } } }
  pose(b) {
    const w=this.w,o=b.roll,cy=b.H/2,M=this.M.makeTranslation(b.x-w.origin.x,b.y+.02+cy*Math.abs(Math.cos(o))+b.W/2*Math.abs(Math.sin(o)),b.z-w.origin.z);
    M.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(b.pitch||0,b.yaw,-o,'YXZ'))).multiply(new THREE.Matrix4().makeTranslation(0,-cy,0));
    b.mesh.setMatrixAt(0,M);b.mesh.instanceMatrix.needsUpdate=true;if(b.detail){M.multiply(new THREE.Matrix4().makeTranslation(0,-GROUND,0)).decompose(b.detail.root.position,b.detail.root.quaternion,b.detail.root.scale);b.detail.root.updateMatrixWorld(true);b.mesh.visible=false;}
  }
  update(dt) {
    this.alignPuffs();
    const w = this.w, T = w.sim.time, focus=w.focus?.()||(w.driving?w.car:w.walker); this.foot(dt); for (let i = this.loose.length - 1; i >= 0; i--) {
      const b = this.loose[i], a = b.a, far = Math.hypot(b.x - focus.x, b.z - focus.z); b.t += dt; const mineNow = a?.gone && w.driving && Math.hypot(w.car.x - b.x, w.car.z - b.z) < 5; if (a && (a.gone || w.sim.actors.get(a.id)!==a) && !mineNow && a.loose === b && far < 240 && this.seen(b)) { a.loose = null; b.vc = a.vc; b.a = null; }   /* the traffic let go of it, but it still stands there */ else if (far > 260 || a && (a.gone || a.loose !== b) || !a && b.still > 90 && far > 60 && !this.seen(b)) { this.settle(b); continue; }
      const moving = b.still === 0 || b.vx || b.vz || b.w; if (moving) {
        const v = Math.hypot(b.vx, b.vz), steps = Math.max(1, Math.ceil(v * dt / .6)); let rest = true; for (let s = 0; s < steps; s++) { rest = slide(b, dt / steps, b.vy > 0 || b.y > this.floor(b, b.x, b.z) + .1 ? .1 : 1) && rest; const S = Math.sin(b.yaw), K = Math.cos(b.yaw); for (const f of [1, -1]) { const X = b.x + S * f * b.L * .32, Z = b.z + K * f * b.L * .32, q = w.walls(X, Z, b.W * .48, null); if (!q.moved) continue; const nx0 = q.x - X, nz0 = q.z - Z, n = Math.hypot(nx0, nz0); if (n < 1e-4) continue; const nx = nx0 / n, nz = nz0 / n; b.x += nx0; b.z += nz0; const W = { x: X - nx * 60, z: Z - nz * 60, W: 1, L: 1, m: 1e9, vx: 0, vz: 0, w: 0, yaw: 0 }, r = bounce(W, b, { nx, nz, px: X - nx * b.W * .4, pz: Z - nz * b.W * .4 }, .12); if (r && r.b > 2) { this.mark(b, { nx, nz, px: X - nx * b.W * .5, pz: Z - nz * b.W * .5 }, r.b, 1); w.a.fx?.play?.('crate', Math.min(1, r.b / 12), { x: X - w.origin.x, y: b.y + .5, z: Z - w.origin.z }); } } }
        for (const o of w.sim.actors.values()) { if (o === a || o.gone || o.tier !== 'near' || Math.abs(o.x - b.x) > 8 || Math.abs(o.z - b.z) > 8 || !this.level(o, b.y)) continue; if (o.kind === 'car') { const B = this.body(o), h = meet(b, B); if (!h) continue; const r = bounce(b, B, h); if (r && r.b > 1.1) { const q = { vx: B.vx, vz: B.vz, w: B.w }; this.free(B); Object.assign(B, q); B.still = B.t = 0; this.tip(B, h, r.b); this.mark(B, h, r.b, 1); this.mark(b, h, r.a, -1); } b.x -= h.nx * h.depth * .5; b.z -= h.nz * h.depth * .5; if (B.free) { B.x += h.nx * h.depth * .5; B.z += h.nz * h.depth * .5; } } else if (v > 3 && !(o.hitT > T) && !o.dead && meet(b, { x: o.x, z: o.z, yaw: 0, W: .5, L: .5 })) respond(o, v, Math.atan2(b.vx, b.vz), T, w.brawl, b.by); }
        const m = w.walker; if (v > 3.5 && !w.driving && !w.tour.mode && Math.abs(b.y - m.y) < 1.7 && meet(b, { x: m.x, z: m.z, yaw: 0, W: .7, L: .7 })) w.hitPlayer({ yaw: Math.atan2(b.vx, b.vz) }, v);
        const up = roll(b, dt); b.vy -= 14 * dt; b.y += b.vy * dt; const g = this.floor(b, b.x, b.z); if (b.y <= g) { if (b.vy < -2.5) w.a.fx?.play?.('thud', .7, { x: b.x - w.origin.x, y: g, z: b.z - w.origin.z }); b.y = g; b.vy = 0; } b.still = rest && up && b.y <= g ? b.still + dt : 0; if (b.still > .4) { b.vx = b.vz = b.w = 0; b.still = Math.max(b.still, .5); }
        const S = Math.sin(b.yaw), K = Math.cos(b.yaw), q = b.L * .32, gf = this.floor(b, b.x + S * q, b.z + K * q), gb = this.floor(b, b.x - S * q, b.z - K * q); b.pitch = Math.atan2(gb - gf, q * 2); b.dirty = true;
      } else b.still += dt;
      if (a) { a.wreck = T + 1; const fine = b.hp > 45 && Math.abs(b.roll) < .3; if (fine && b.still > 5 + (a.id?.length || 0) % 4) { this.rejoin(b); if (!this.loose.includes(b)) continue; } }
      if (b.hp < 55 && far < 90 && (b.puffT = (b.puffT || 0) - dt) < 0) { b.puffT = b.hp < 20 ? .09 : .2; const S = Math.sin(b.yaw), K = Math.cos(b.yaw), g = b.hp < 20 ? .16 : .55; this.puff.emit(1, b.x + S * b.L * .36 - w.origin.x, b.y + .95, b.z + K * b.L * .36 - w.origin.z, .2, .9, .1, 2 + Math.random(), .5, g, g, g, .4); }
      if(b.detail&&far>65&&!this.seen(b)){disposeTrafficVisual(b.detail.root);b.detail=null;b.detailSkin=null;}this.pose(b);if(b.detail)b.detail.root.visible=far<240;else b.mesh.visible=far<240;
      if(b.a && b.a.loose===b){b.a.x=b.a.px=b.x;b.a.z=b.a.pz=b.z;b.a.yaw=b.yaw;}
    }
    if (w.driving && w.car?.mesh && this.group.parent) { const l = this.skin(w.car), t = performance.now(); w.car.harm.done ||= 0; while (w.car.harm.done < l.length && performance.now() - t < 1) this.cut(l[w.car.harm.done++]); }   // got ready a little at a time while you drive, so the first crash costs no frame
    const c = w.car, D = c?.harm; if (D && D.hp < 45 && c.root.visible && (this.my = (this.my || 0) - dt) < 0) { this.my = D.hp < 15 ? .07 : .16; const S = Math.sin(c.yaw), K = Math.cos(c.yaw), g = D.hp < 15 ? .16 : .6; this.puff.emit(1, c.x + S * 1.6 - w.origin.x, c.y + 1, c.z + K * 1.6 - w.origin.z, S * c.speed * .5, .9, K * c.speed * .5, 1.8, .5, g, g, g, .4); } if (this.pts) this.pts.update(dt);
  }
  clear() { while (this.loose.length) this.settle(this.loose[0]); this.pts?.dispose(); this.pts=null; this.puffOrigin=null; }
}
