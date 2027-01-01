// Things that give way. Street furniture bursts into pieces when a car or a kick reaches it, shrubs lose their leaves, and tree trunks and boulders stop a car.
// Pieces come from one pool of 90 small boxes: nothing is allocated while you drive, and the oldest pieces go first. Everything stands again when its square kilometre is next loaded.
import * as THREE from 'three';
import { Debris } from './debris.js';
/* kind: [pieces, size (m), colours, sound, speed it takes off the car (m/s)] */
export const BREAKS = {
  bin: [8, .22, [0x2e4a3a, 0x20342a, 0xd9d2c0, 0xb8342c], 'barrel', .8], wheelie: [9, .26, [0x2f5a3c, 0x23402c, 0xe8e2d2, 0x7a5a3a], 'barrel', 1], bags: [7, .2, [0x17181a, 0x26282b, 0xd9d2c0, 0xc9a24a], 'crate', .3], cartons: [9, .26, [0xa8804c, 0x8f6b3e, 0xc09a63], 'crate', .3],
  bench: [10, .34, [0x8a6238, 0x6e4c2a, 0x2c2f31], 'crate', 1.4], box: [9, .3, [0x71827a, 0x5f6f68, 0xe3b62b], 'barrel', 2.2], hydrant: [5, .16, [0xc23a22, 0xd8c9a0], 'barrel', 1.6], sign: [4, .3, [0x8b9093, 0x1e4f93], 'barrel', .6], rail: [8, .2, [0x8f979b, 0x7b8387], 'barrel', 1.6],
  fruit: [26, .12, [0xe2862a, 0xc63a2b, 0xe8c63c, 0x7fae3f, 0x8d6b45, 0xf0e8d6], 'crate', 1.2], clothes: [16, .26, [0xd8572a, 0x1f5f6b, 0xf0c04a, 0xb8447a, 0x26356b, 0xb9bcbd], 'crate', 1], picnic: [12, .32, [0x86643f, 0x6a4d30], 'crate', 1.8]
};
export const STANDS = new Set(['bollards', 'guard']);   // these do not give way
const SOFT = /^(aloe|cactus|euphorbia|spekboom|shrub|bush|bougain|protea|banana|fynbos|hedge)/, THIN = /tuft|grass|cane|fern|log/;
const LEAF = [0x5b7a3a, 0x74904a, 0x3f5a2c, 0x8a9a55], N = 90, CELL = 12;
/* items of a street plan ([x, y, z, yaw, kind]) within reach of a moving body: r half its width, l how far ahead it is looked for */
export function struck(items, x, z, yaw, r, l) { const s = Math.sin(yaw), c = Math.cos(yaw), out = []; for (const q of items) { if (q.gone || !BREAKS[q[4]]) continue; const dx = q[0] - x, dz = q[2] - z, f = dx * s + dz * c, e = Math.abs(dx * c - dz * s); if (f > -2.4 && f < l && e < r) out.push(q); } return out; }

export class Smash {
  constructor(world) {
    this.w = world; this.d = new Debris(world); this.n = 0; this.live = new Float32Array(N); this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.r = new Float32Array(N * 4); this.s = new Float32Array(N * 3); this.stats = { broken: 0, shrubs: 0, trunks: 0 }; this.signTilts = [];
    const m = this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .8 }), N); m.frustumCulled = false; m.castShadow = true; m.name = 'pieces'; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { m.setMatrixAt(i, z); m.setColorAt(i, new THREE.Color(0xffffff)); } m.visible = false;
    this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.c = new THREE.Color();
  }
  burst(x, y, z, n, size, colours, vx, vz, up = 2.6, flat = false) {
    for (let k = 0; k < n; k++) { const i = this.n++ % N, j = i * 3, u = () => Math.random() - .5; this.live[i] = 4 + Math.random() * 3; this.p.set([x + u() * .8, y + .2 + Math.random() * .8, z + u() * .8], j); this.v.set([vx * (.35 + Math.random() * .6) + u() * 3, up * (.5 + Math.random()), vz * (.35 + Math.random() * .6) + u() * 3], j); this.r.set([Math.random() * 6, Math.random() * 6, u() * 14, u() * 14], i * 4); this.s.set(flat ? [size, size * .12, size * .7] : [size * (.5 + Math.random()), size * (.25 + Math.random() * .5), size * (.5 + Math.random() * .8)], j); this.mesh.setColorAt(i, this.c.setHex(colours[k % colours.length])); } this.mesh.instanceColor.needsUpdate = true;
  }
  /* one item of a tile's street plan gives way. S is the clutter set it belongs to. */
  break(S, q, vx = 0, vz = 0, force = 1) {
    if (q.gone) return; const w = this.w, B = BREAKS[q[4]], x = q[0] + S.t.ox, z = q[2] + S.t.oz, C = w.clutter;
    // Kerb signs use the same intact, base-pivot fall as mapped road signs.
    // Do not hide or shatter their original coloured instance at higher speed.
    if (q[4] === 'sign' && q[6] && Math.hypot(vx,vz)>0) { q.gone=true; const v=Math.hypot(vx,vz); this.signTilts.push({S,q,dx:vx/v,dz:vz/v,t:0}); this.stats.broken++; w.a.fx?.play?.(B[3], Math.min(1,.35+force*.5), {x:x-w.origin.x,y:q[1]+.5,z:z-w.origin.z}); w.a.hap?.(); return; }
    q.gone = true; const whole = this.d.shatter(q[4], q[6]?.geometry, x, q[1], z, q[3], vx, vz, force); C.hide(S, q); this.burst(x, q[1], z, whole ? Math.min(4, B[0]) : B[0], whole ? B[1] * .45 : B[1], B[2], vx, vz); this.stats.broken++; w.a.fx?.play?.(B[3], Math.min(1, .35 + force * .5), { x: x - w.origin.x, y: q[1] + .5, z: z - w.origin.z }); w.a.hap?.();
    if (q[4] === 'fruit' || q[4] === 'clothes') w.sim.events.emit('crash', x, z, { strength: .7, radius: 30, ttl: 12, by: 'car' });
  }
  // The original instance is always present, including the impact frame. Once
  // settled its matrix stays in the streamed tile until normal unload/reset.
  tiltSigns(dt) {
    const w=this.w;
    this.signTilts=this.signTilts.filter(f=>{
      const {S,q,dx,dz}=f;if(w.clutter?.sets.get(S.t.key)!==S)return false;
      f.t=Math.min(.5,f.t+dt);
      const rise=w.groundAt(q[0]+S.t.ox+dx*2.5,q[2]+S.t.oz+dz*2.5)-q[1];
      const max=Number.isFinite(rise)?Math.min(1.48,Math.acos(Math.max(0,Math.min(.95,(rise+.16)/2.5)))):1.48;
      const a=max*(1-(1-f.t/.5)**3);
      this.q.setFromAxisAngle(this.a.set(dz,0,-dx),a).multiply(new THREE.Quaternion().setFromAxisAngle(this.b.set(0,1,0),q[3]));
      q[6].setMatrixAt(q[7],this.M.makeRotationFromQuaternion(this.q).setPosition(q[0],q[1],q[2]));q[6].instanceMatrix.needsUpdate=true;
      return f.t<.5;
    });
  }
  /* a thing of a street scene (stage.js). Heavy ones stand; they are solid. */
  scene(S, q, vx, vz, force) {
    const w = this.w, m = w.stage.kit.get(q[0]); if (!m || q.gone) return; const x = q[1] + S.t.ox, z = q[3] + S.t.oz; w.stage.hide(S, q); this.d.shatter(q[0], m.full.i.length > 9000 ? m.far : m.full, x, q[2], z, q[4], vx, vz, force); this.stats.broken++; w.a.fx?.play?.('crate', Math.min(1, .3 + force * .6), { x: x - w.origin.x, y: q[2] + .5, z: z - w.origin.z }); w.a.hap?.(); w.sim.events.emit('crash', x, z, { strength: .5 + force * .3, radius: 26, ttl: 10, by: 'car' });
  }
  /* shrubs and trunks near a point, from the tile's own planting; each mesh is sorted into 12 m squares the first time a car comes near it */
  plants(t, x, z) {
    const all = [], F = this.w.flora.S; for (const root of [t.flora, t.props]) root?.traverse?.(m => { if (m.isInstancedMesh && m.count) { let sp = m.userData.species; if (sp === undefined) { sp = Object.keys(F).find(k => F[k].geo === m.geometry) || ''; m.userData.species = sp; } if (sp && F[sp]) all.push(m); } });
    const out = [], k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); for (const m of all) { let g = m.userData.grid; if (!g) { g = m.userData.grid = new Map(); const A = m.instanceMatrix.array; for (let i = 0; i < m.instanceMatrix.count; i++) { const X = A[i * 16 + 12], Z = A[i * 16 + 14], s = Math.hypot(A[i * 16], A[i * 16 + 1], A[i * 16 + 2]); if (s < .05) continue; const q = Math.floor(X / CELL) + ',' + Math.floor(Z / CELL); let l = g.get(q); if (!l) g.set(q, l = []); l.push([X, Z, s, i, A[i * 16 + 13]]); } } const l = g.get(k); if (l) for (const v of l) if (!v.gone) out.push([m, v, F[m.userData.species].small, m.userData.species]); } return out;
  }
  drive(car, dt) {
    const w = this.w, sp = car.speed, a = Math.abs(sp); if (a < 2.2) return; const t = w.tileAt(car.x, car.z); if (!t) return; const S = w.clutter?.sets.get(t.key), x = car.x - t.ox, z = car.z - t.oz, yaw = sp > 0 ? car.yaw : car.yaw + Math.PI, vx = Math.sin(yaw) * a, vz = Math.cos(yaw) * a;
    if (S) for (const c of S.cells.values()) { if (Math.abs(c.x - car.x) > 112 || Math.abs(c.z - car.z) > 112) continue; for (const q of struck(c.small, x, z, yaw, 1.35, 2.9 + a * dt * 2)) { this.break(S, q, vx, vz, a / 14); car.speed -= Math.sign(sp) * Math.min(Math.abs(car.speed) * .5, BREAKS[q[4]][4]); } }
    if (w.stage) for (const o of w.stage.touch(car.x, car.z, yaw, 1.3, 2.7 + a * dt * 2)) { this.scene(o.S, o.q, vx * .8, vz * .8, a / 13); car.speed -= Math.sign(sp) * Math.min(Math.abs(car.speed) * .4, .3 + o.weight * .5); }
    const hit = w.streetlife?.wreck(car.x, car.z, yaw, 3.6 + a * dt * 2); if (hit) { const B = BREAKS[/clothes|shoes|extras|barber/.test(hit.kind) ? 'clothes' : 'fruit'], y = w.groundAt(hit.x, hit.z); this.burst(hit.x, y + .5, hit.z, B[0], B[1], B[2], vx, vz); this.stats.broken++; w.a.fx?.play?.('crate', Math.min(1, .5 + a / 28), { x: hit.x - w.origin.x, y: y + .6, z: hit.z - w.origin.z }); w.a.hap?.(); w.sim.events.emit('crash', hit.x, hit.z, { strength: .8, radius: 32, ttl: 12, by: 'car' }); car.speed -= Math.sign(sp) * Math.min(Math.abs(car.speed) * .5, 1.8); }
    const s = Math.sin(yaw), c = Math.cos(yaw), px = x + s * 1.9, pz = z + c * 1.9; for (const [m, v, small, name] of this.plants(t, px, pz)) {
      const dx = v[0] - x, dz = v[1] - z, f = dx * s + dz * c, e = Math.abs(dx * c - dz * s), rock = name === 'rock' || name === 'granite'; if (THIN.test(name)) continue; if ((small || SOFT.test(name)) && !rock) { if (f < -1 || f > 2.6 || e > 1.1 || a < 5) continue; v.gone = true; const cut = /aloe|cactus|euphorbia|spekboom|protea|banana/.test(name) && this.d.shatter(name, m.geometry, v[0] + t.ox, v[4], v[1] + t.oz, 0, vx, vz, .5 + a / 20, v[2]); m.setMatrixAt(v[3], this.M.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; this.burst(v[0] + t.ox, v[4] + .2, v[1] + t.oz, cut ? 4 : 9, .13, LEAF, vx, vz, 3, true); this.stats.shrubs++; if ((this.rust || 0) < performance.now()) { this.rust = performance.now() + 120; w.a.fx?.play?.('stepSand', .9, { x: car.x - w.origin.x, y: car.y + .4, z: car.z - w.origin.z }); } }
      else { const R = rock ? .42 * v[2] : .2 + .1 * v[2]; if (rock && v[2] < 1 || f < 0 || f > 2.15 + R || e > .85 + R || car.y > v[4] + 3) continue; w.onImpact(Math.min(1, a / 12)); car.speed = -Math.sign(sp) * Math.min(2.5, a * .22); const back = 2.2 + R - f; car.x -= s * back; car.z -= c * back; if (!rock) this.burst(v[0] + t.ox, v[4] + 2.4, v[1] + t.oz, Math.min(14, 3 + a | 0), .12, LEAF, 0, 0, 1, true); this.stats.trunks++; break; }
    }
  }
  /* a kick or a punch at whatever stands in front of you */
  hit(power = 1) { const w = this.w, p = w.walker; if (w.life?.gyms?.strike(p, power)) return true; if (w.stage) for (const o of w.stage.touch(p.x, p.z, p.yaw, .7, 1.5)) if (o.weight < .8) { this.scene(o.S, o.q, Math.sin(p.yaw) * 2.4, Math.cos(p.yaw) * 2.4, .3); return true; } const t = w.tileAt(p.x, p.z), S = t && w.clutter?.sets.get(t.key); if (S) for (const c of S.cells.values()) if (Math.abs(c.x - p.x) < 112 && Math.abs(c.z - p.z) < 112) for (const q of struck(c.small, p.x - t.ox, p.z - t.oz, p.yaw, .8, 1.7)) if (Math.hypot(q[0] + t.ox - p.x, q[2] + t.oz - p.z) < 1.9 && !/bench|box|hydrant|sign|rail|picnic/.test(q[4])) { this.break(S, q, Math.sin(p.yaw) * 3, Math.cos(p.yaw) * 3, .3); return true; } return !!w.panes?.strike(); }
  update(dt) {
    this.d.update(dt); const w = this.w; if (!this.mesh.parent) w.group.add(this.mesh); if (w.driving && w.car) this.drive(w.car, dt); this.tiltSigns(dt); let any = false; const ox = w.origin.x, oz = w.origin.z;
    for (let i = 0; i < N; i++) { if (this.live[i] <= 0) continue; any = true; const j = i * 3, k = i * 4; this.live[i] -= dt; this.v[j + 1] -= 9.8 * dt; for (let e = 0; e < 3; e++) this.p[j + e] += this.v[j + e] * dt; const g = w.groundAt(this.p[j], this.p[j + 2]) + this.s[j + 1] * .5; if (this.p[j + 1] < g) { this.p[j + 1] = g; this.v[j + 1] = Math.abs(this.v[j + 1]) > 1 ? -this.v[j + 1] * .32 : 0; for (const e of [0, 2]) this.v[j + e] *= .62; this.r[k + 2] *= .5; this.r[k + 3] *= .5; } this.r[k] += this.r[k + 2] * dt; this.r[k + 1] += this.r[k + 3] * dt;
      const f = this.live[i] <= 0 ? 0 : Math.min(1, this.live[i] / .6); this.mesh.setMatrixAt(i, this.M.compose(this.a.set(this.p[j] - ox, this.p[j + 1], this.p[j + 2] - oz), this.q.setFromEuler(this.e.set(this.r[k], this.r[k + 1], 0)), this.b.set(this.s[j] * f, this.s[j + 1] * f, this.s[j + 2] * f))); }
    this.mesh.visible = any; if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
