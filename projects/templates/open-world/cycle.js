// Bicycles: the parked ones of the street scenes (blocks.js) can be ridden. You pedal, so the road up is slow and the road down is not. Numbers first (tools/cycle-test.mjs), then the shape and the rider.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reachTo } from '../../../src/core/soma/limbs.js';
export const MODELS = /^TW0[13456]\b/, WHEEL = .34, WHEELBASE = 1.06, CRANK = { y: .3, z: .02, r: .165 }, SADDLE = { y: .93, z: -.24 }, BARS = { y: 1.03, z: .43, x: .25 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
/* what your legs give at this speed, 0..1 of a small motor. Standing up on the pedals (sprint) goes further, until you are tired */
export const legs = (want, speed, sprint) => want <= 0 ? 0 : want * Math.max(0, 1 - Math.max(0,speed) / (sprint ? 14.5 : 11.8)) * (sprint ? .82 : .57);
/* rolling: a little is lost all the time and more in the wind; a hill gives and takes. slope: how far the front points down, radians. Metres per second after dt */
export function coast(v, slope, dt, rough = false) { const g = Math.sin(slope) * 7.2, d = Math.sign(v) * (.12 + v * v * .0042 + (rough ? .35 : 0)); let n = v + (g - d) * dt; if (Math.sign(v) && Math.sign(n) !== Math.sign(v) && Math.abs(g) < .3) n = 0; return clamp(n, -1.3, 17.5); }
/* one leg, hip to pedal, seen from the side: how far the thigh and the shin turn. Two bones and a knee that points forward */
export function leg(hip, foot, thigh, shin) { const dy = foot.y - hip.y, dz = foot.z - hip.z, d = clamp(Math.hypot(dy, dz), Math.abs(thigh - shin) + .01, thigh + shin - .004), to = Math.atan2(-dz, -dy); return { up: to - Math.acos(clamp((thigh * thigh + d * d - shin * shin) / (2 * thigh * d), -1, 1)), lo: PI - Math.acos(clamp((thigh * thigh + shin * shin - d * d) / (2 * thigh * shin), -1, 1)) }; }
/* where a pedal is: side 1 left, -1 right */
export const pedal = (a, side) => ({ y: CRANK.y - Math.cos(a + (side < 0 ? PI : 0)) * CRANK.r, z: CRANK.z + Math.sin(a + (side < 0 ? PI : 0)) * CRANK.r });

// ---------- the shape ----------
const PAINT = [0x8f2f28, 0x2c5470, 0xc9923a, 0x3f6650, 0x2b2e31, 0xb9b4a6], STEEL = 0x9aa0a3, DARK = 0x1c1e20;
const dye = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const rod = (a, b, r, hex) => { const v = new THREE.Vector3(...a), u = new THREE.Vector3(...b).sub(v), g = new THREE.CylinderGeometry(r, r, u.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u.clone().normalize())); g.translate(v.x + u.x / 2, v.y + u.y / 2, v.z + u.z / 2); return dye(g, hex); };
let mat = null, shared = null; const frames = new Map();
function parts() {
  if (shared) return shared; mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .25 }); const w = [dye(new THREE.TorusGeometry(WHEEL - .02, .021, 7, 30).rotateY(PI / 2), DARK), dye(new THREE.TorusGeometry(WHEEL - .045, .01, 5, 30).rotateY(PI / 2), STEEL), rod([-.045, 0, 0], [.045, 0, 0], .022, STEEL)]; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; w.push(rod([i % 2 ? .03 : -.03, 0, 0], [0, Math.cos(a) * (WHEEL - .05), Math.sin(a) * (WHEEL - .05)], .0032, STEEL)); }
  const r = CRANK.r, c = [dye(new THREE.CylinderGeometry(.082, .082, .008, 22).rotateZ(PI / 2).translate(-.05, 0, 0), STEEL), rod([-.075, 0, 0], [.075, 0, 0], .018, STEEL), rod([.07, 0, 0], [.07, -r, 0], .011, STEEL), rod([-.07, 0, 0], [-.07, r, 0], .011, STEEL)]; return shared = { wheel: mergeGeometries(w), crank: mergeGeometries(c), pedal: dye(new THREE.BoxGeometry(.09, .022, .075), DARK) };
}
function frame(paint) {
  if (frames.has(paint)) return frames.get(paint); const P = PAINT[paint % PAINT.length], W = .53, bb = [0, CRANK.y, CRANK.z], seat = [0, .8, -.19], head = [0, .84, .36], low = [0, .72, .385], g = [rod(bb, seat, .018, P), rod(seat, head, .017, P), rod(bb, low, .021, P), rod(head, low, .024, P), rod(seat, [0, SADDLE.y - .03, SADDLE.z], .013, STEEL), rod(head, [0, BARS.y, BARS.z - .06], .014, STEEL), rod([-BARS.x, BARS.y, BARS.z - .04], [BARS.x, BARS.y, BARS.z - .04], .012, STEEL)];
  for (const s of [-1, 1]) { g.push(rod([s * .045, WHEEL, -W], [s * .02, bb[1], bb[2]], .01, P), rod([s * .045, WHEEL, -W], [s * .02, .78, -.18], .009, P), rod([s * .045, WHEEL, W], [s * .03, .72, .39], .012, P), rod([s * BARS.x, BARS.y, BARS.z - .04], [s * (BARS.x - .015), BARS.y - .008, BARS.z - .15], .017, DARK), rod([s * .19, BARS.y - .01, BARS.z - .02], [s * .24, BARS.y - .035, BARS.z + .03], .006, STEEL)); }
  g.push(dye(new THREE.SphereGeometry(.1, 12, 7).scale(.78, .3, 1.35).translate(0, SADDLE.y, SADDLE.z), DARK), dye(new THREE.BoxGeometry(.05, .03, .02).translate(0, .72, -.24), 0x9c211c), dye(new THREE.SphereGeometry(.035, 9, 7).translate(0, .93, .44), 0xe8e2cf)); const m = mergeGeometries(g); frames.set(paint, m); return m;
}
/* a bicycle that can move: userData.tick(dt, _, _, speed) turns the wheels, .turn is how far round the pedals are */
export function cycleMesh(paint = 0) {
  const S = parts(), root = new THREE.Group(), add = (g, p = root) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; p.add(m); return m; }; add(frame(paint)); const wheels = [.53, -.53].map(z => { const m = add(S.wheel); m.position.set(0, WHEEL, z); return m; }), crank = add(S.crank), feet = [1, -1].map(() => add(S.pedal)); const D = root.userData = { turn: .9, kick: 0, furl() {}, tick(dt, p = 0, side = 0, v = 0) { for (const w of wheels) w.rotation.x += v * dt / WHEEL; if (D.kick > .02 && v > .1) D.turn += dt * clamp(v / 2.15 / WHEEL, 1.5, 9.5); crank.rotation.x = -D.turn; crank.position.set(0, CRANK.y, CRANK.z); for (const [i, s] of [[0, 1], [1, -1]]) { const q = pedal(D.turn, s); feet[i].position.set(s * .115, q.y, q.z); } } }; D.tick(0); return root;
}


// Tire contact is a circle in its own rotated plane, not the bottom of an
// axis-aligned bounding box. Leaning about the old origin used to push the
// tire below the road, and car-sized suspension sampled metres away.
const Q=new THREE.Quaternion(),E=new THREE.Euler(),AX=new THREE.Vector3(),DOWN=new THREE.Vector3(),HUB=new THREE.Vector3(),TANGENT=new THREE.Vector3(),P=new THREE.Vector3();
function cycleSamples(x,z,y,pitch,yaw,bank,ground){
  Q.setFromEuler(E.set(pitch,yaw,bank,'YXZ'));AX.set(1,0,0).applyQuaternion(Q);
  DOWN.set(0,-1,0).addScaledVector(AX,AX.y).normalize().multiplyScalar(WHEEL+.001);
  TANGENT.crossVectors(AX,DOWN);
  const points=[];
  for(const axle of [WHEELBASE/2,-WHEELBASE/2]){
    HUB.set(0,WHEEL,axle).applyQuaternion(Q);
    // Sample the lower rolling arc as it reaches a curb, not just directly
    // below the hub. The front part of a round tire meets a riser first.
    const sample=(a,side=0)=>{
      // The torus tire is 21 mm thick; test the shoulders only at contact
      // and where they straddle a discontinuity.
      P.copy(HUB).addScaledVector(DOWN,Math.cos(a)).addScaledVector(TANGENT,Math.sin(a)).addScaledVector(AX,side);
      const px=x+P.x,pz=z+P.z,base=ground(px,pz,y);
      if(Number.isFinite(base)&&Math.abs(base-y)<.8){const p={x:px,z:pz,ground:base,low:P.y+y,raise:base-(P.y+y),axle,a};points.push(p);return p;}
    };
    const scan=side=>{
      let prev;
      for(const a of [-1,-.75,-.5,-.25,0,.25,.5,.75,1]){
        const p=sample(a,side);
        if(prev&&p&&Math.abs(prev.ground-p.ground)>.025){
          // Locate the actual authored step/riser to within 1.6 cm of arc
          // parameter. On ordinary asphalt there are no extra terrain queries.
          let lo=prev,hi=p;
          for(let k=0;k<4;k++){const mid=sample((lo.a+hi.a)/2,side);if(!mid)break;if(Math.abs(mid.ground-lo.ground)<Math.abs(mid.ground-hi.ground))lo=mid;else hi=mid;}
        }
        prev=p;
      }
    };
    scan(0);const a=sample(0,-.018),b=sample(0,.018);
    if(a&&b&&Math.abs(a.ground-b.ground)>.015){scan(-.018);scan(.018);}
  }
  return points;
}
export function cycleContact(x,z,y,pitch,yaw,bank,ground){
  const original=pitch;let points=cycleSamples(x,z,y,pitch,yaw,bank,ground),best={pitch,points,gap:Infinity};
  // A tire meets the step before its hub crosses it. Balance the two wheel
  // contact requirements by a bounded pitch correction, then raise the whole
  // rigid bike only as much as needed. This avoids lifting the rear off the
  // ground just because the front reached a curb (or vice versa).
  for(let i=0;i<5;i++){
    const front=Math.max(-Infinity,...points.filter(p=>p.axle>0).map(p=>p.raise)),rear=Math.max(-Infinity,...points.filter(p=>p.axle<0).map(p=>p.raise));
    if(!Number.isFinite(front)||!Number.isFinite(rear))break;
    const gap=Math.abs(rear-front);if(gap<best.gap)best={pitch,points,gap};if(gap<.006)break;
    const next=clamp(pitch+.85*Math.atan2(rear-front,WHEELBASE),original-.28,original+.28);
    if(Math.abs(next-pitch)<.003)break;
    pitch=next;points=cycleSamples(x,z,y,pitch,yaw,bank,ground);
  }
  points=best.points;pitch=best.pitch;const offset=points.length?Math.max(...points.map(p=>p.raise))+.003:0;
  return {offset:clamp(offset,-.3,.3),points,pitch};
}

// ---------- the rider ----------
const at = new THREE.Vector3();
/* hips on the saddle (or above it), feet on the pedals, hands on the bars. mesh: the bicycle; up: standing on the pedals 0..1 */
export function rider(c, mesh, up = 0) {
  const T = mesh.userData.turn, sway = Math.sin(T) * .035 * up, by = SADDLE.y + .105 + up * .13, bz = SADDLE.z + .04 + up * .2; for (const o of [c.body, c.hips, c.chest, c.headG]) o.rotation.set(0, 0, 0); c.body.position.set(sway, by, bz); c.body.rotation.z = -sway; c.spine.rotation.set(.56 + up * .12, 0, 0); c.headG.rotation.set(-.42 - up * .1, 0, 0);
  for (const [g, s] of [[c.legL, 1], [c.legR, -1]]) { const q = pedal(T, s), hip = { y: by + g.up.position.y, z: bz + g.up.position.z }, k = leg(hip, { y: q.y + .1, z: q.z - .07 }, Math.abs(g.lo.position.y) || .42, Math.abs(g.end.position.y) || .42); g.up.rotation.set(k.up, 0, .015 * s); g.lo.rotation.set(k.lo, 0, 0); g.end.rotation.set(-(k.up + k.lo) + .12 + Math.sin(T + (s < 0 ? PI : 0)) * .16, 0, 0); }
  mesh.updateMatrixWorld(true); c.root.updateMatrixWorld(true); for (const [g, s] of [[c.armL, 1], [c.armR, -1]]) { g.up.rotation.set(-1.1, 0, .16 * s); g.lo.rotation.set(-.3, 0, 0); g.up.updateMatrixWorld(true); reachTo(c, g, at.set(BARS.x * s, BARS.y + .03, BARS.z - .1).applyMatrix4(mesh.matrixWorld), 1); }
}

// ---------- finding one, and riding ----------
/* the nearest parked bicycle of a street scene, as something venues.reach can hand on. Not the one on the work stand */
export function parked(w, C, x, z, most = 1.9) {
  const G = w.stage; if (!G?.kit.ok) return null; let best = null, bd = most, bs = null; for (const S of G.sets.values()) { const X = x - S.t.ox, Z = z - S.t.oz; if (X < -3 || Z < -3 || X > 1003 || Z > 1003) continue; for (const c of S.cells.values()) { if (Math.abs(c.x - X) > c.half + 3 || Math.abs(c.z - Z) > c.half + 3) continue; for (const q of c.things) { if (q.gone || !MODELS.test(q[0])) continue; const d = Math.hypot(q[1] - X, q[3] - Z); if (d < bd && Math.abs(q[2] - w.groundAt(q[1] + S.t.ox, q[3] + S.t.oz, w.walker.y)) < .18) { bd = d; best = q; bs = S; } } } } if (!best) return null;
  return best.ride ||= { id: 'cycle', c: C, x: best[1] + bs.t.ox, z: best[3] + bs.t.oz, y: best[2], yaw: best[4], paint: Math.floor(Math.abs(best[1] * 7 + best[3] * 3)) % PAINT.length, from: { S: bs, q: best }, site: null, mesh: null, home: { x: best[1] + bs.t.ox, z: best[3] + bs.t.oz, y: best[2], yaw: best[4] } };
}
/* out of the rack: the scenery gives it up, and you start where there is room */
export function unpark(w, o) {
  const F = o.from; if (!F) return; o.from = null; w.stage.hide(F.S, F.q); w.venues.items.push(o); const open = (x, z) => !w.bi.inside(x, z) && !w.bi.resolve(x, z, .5, null).moved && !w.life.boxes(x, z).some(b => Math.abs(b.c[1] - o.y) < b.h[1] + 1 && inBox(b, x, z, .45)); if (open(o.x, o.z)) return;
  for (let d = .8; d < 4.5; d += .5) for (let k = 0; k < 8; k++) { const a = o.yaw + PI + k * PI / 4, x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; if (open(x, z) && Math.abs(w.heightAt(x, z) - o.y) < .8) { o.x = x; o.z = z; o.y = w.groundAt(x, z, o.y + .5); return; } }
}
const inBox = (b, x, z, r) => { const a = 2 * Math.atan2(b.q[1], b.q[3]), dx = x - b.c[0], dz = z - b.c[2]; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.h[0] + r && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.h[2] + r; };
/* one frame: legs into the shared car model, then the hill and the wind. b: the body (vehicle.js Car) */
export function ride(w, b, mesh, input, brake, track, dt) {
  b.pedal=true;const sprint = !!input.run && (me.wind = clamp(me.wind - dt / 9, 0, 1)) > 0; if (!input.run) me.wind = clamp(me.wind + dt / 14, 0, 1); const go = legs(input.mz, b.speed, sprint), stop = brake || input.mz < -.1 && b.speed > .4;
  // Pedalling is not a tiny throttle command on a heavy sedan. Integrate
  // one longitudinal acceleration (leg power, gravity and rolling/wind drag)
  // before movement so there is no second drag or frame-late speed clamp.
  const rough=b.terrain==='Sand'||b.terrain==='Gravel'||b.terrain==='Off-road';
  b.pedalAccel=input.mz<-.1&&!stop&&b.speed<.4?-1.25:7.5*go+(coast(b.speed,b.pitch,dt,rough)-b.speed)/Math.max(dt,.001);
  b.update(dt, stop ? 0 : go, -input.mx, stop, track); mesh.userData.kick = go; me.up += ((sprint && go > .02 ? 1 : 0) - me.up) * Math.min(1, dt * 5);
  /* cars are solid, and people get out of the way */
  for (const c of w.life.cars(b.x, b.z)) { if (!inBox(c, b.x, b.z, .4)) continue; const dx = b.x - c.c[0], dz = b.z - c.c[2], a = 2 * Math.atan2(c.q[1], c.q[3]), u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a), pu = c.h[0] + .4 - Math.abs(u), pv = c.h[2] + .4 - Math.abs(v), U = pu < pv ? Math.sign(u || 1) * pu : 0, V = pu < pv ? 0 : Math.sign(v || 1) * pv; b.x += U * Math.cos(a) + V * Math.sin(a); b.z += -U * Math.sin(a) + V * Math.cos(a); if (Math.abs(b.speed) > 3) { w.a.fx?.play?.('rock', .5); w.a.hap?.(); } b.speed *= .3; }
  if ((me.look -= dt) < 0) { me.look = .12; if (b.speed > 1.5) for (const p of w.sim.actors.values()) { if (p.kind !== 'ped' || p.tier === 'far' || Math.abs(p.x - b.x) > 5 || Math.abs(p.z - b.z) > 5) continue; const dx = p.x - b.x, dz = p.z - b.z, f = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw), e = Math.abs(dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw)); if (f > 0 && f < 4 && e < .8) { if (!(p.panic > w.sim.time)) { p.panic = w.sim.time + 1.4; if (!(me.bell > w.sim.time)) { me.bell = w.sim.time + 2; w.a.fx?.play?.('pickup', .5); } } if (f < .7) b.speed *= .4; } } }
}
const me = { wind: 1, up: 0, look: 0, bell: 0 };
export const standing = () => me.up;
export function resetCycleRide(){Object.assign(me,{wind:1,up:0,look:0,bell:0});}
