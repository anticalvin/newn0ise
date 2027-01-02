// What stops a body that is falling or lying: the walls of the houses round it, parked and standing cars, and everything solid on the street. On their feet people have rig.walls(); somebody thrown by a shot or a car
// is thirteen loose parts, and without these an arm goes through the wall, or a whole person through a door. Only falling bodies feel them (the groups of cage.js), and they are there only while somebody is down.
import { CAGE } from './cage.js';
import { cellOf } from './sim.js';
import { toWorld } from './homeplan.js';
import { RISE, THINGS } from './insides.js';
const REACH = 5, THICK = .7;
/* the coarse floor (rig.keepFloor) is in group 16. A body with a piece of real street under it (ground()) does not feel it: between two of its points, four metres apart, it runs over kerbs and under humps */
export const COARSE = (17 << 16) | 0xffff, ON_STREET = (4 << 16) | (0xffff & ~17 | 8), CARS = (8 << 16) | 4;
const PATCH = 15, CELL = .45;
/* the walls of one building near a place, each a slab with its outer face on the wall: { x, y, z, hx, hy, hz, yaw } in region metres. pts: [x, z, ...] */
export function wallSlabs(pts, x, z, y0, y1, reach = REACH) {
  const n = pts.length / 2, out = []; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += pts[i * 2] * pts[j * 2 + 1] - pts[j * 2] * pts[i * 2 + 1]; } const side = A > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], dx = pts[j * 2] - ax, dz = pts[j * 2 + 1] - az, L = Math.hypot(dx, dz); if (L < .05) continue; const u = ((x - ax) * dx + (z - az) * dz) / L, t = Math.max(0, Math.min(L, u)); if (Math.hypot(ax + dx * t / L - x, az + dz * t / L - z) > reach) continue;
    const a = Math.max(0, u - reach), b = Math.min(L, u + reach), m = (a + b) / 2, nx = side * dz / L, nz = -side * dx / L;   /* outward */
    out.push({ x: ax + dx * m / L - nx * THICK / 2, y: (y0 + y1) / 2, z: az + dz * m / L - nz * THICK / 2, hx: (b - a) / 2, hy: (y1 - y0) / 2, hz: THICK / 2, yaw: Math.atan2(-dz, dx) });
  } return out;
}
export class Solids {
  constructor(world) { this.w = world; this.map = new Map(); this.streets = new Map(); this.cars = new Map(); this.t = 0; this.at = ''; }
  get size() { return this.map.size; }
  update() {
    const w = this.w, P = w.a.phys; if (!P?.ready || !P.world) return; const falls = P.falls, o = w.origin, at = o.x + ',' + o.z; if (this.of !== P.world || this.at !== at) { this.clear(); this.of = P.world; this.at = at; }
    if (!falls.size) { if (this.map.size || this.streets.size || this.cars.size) this.clear(); this.t = 0; return; } this.ground(P, falls); this.traffic(P, falls); let k = ''; for (const ac of falls) { const p = ac.fall.rig.parts.pelvis.translation(); k += Math.round(p.x / 1.5) + ',' + Math.round(p.y/.8) + ','+Math.round(p.z / 1.5) + ';'; } const plans=w.indoors?.H?.plans;if (k === this.key && this.plans===plans && w.frameN < this.t) return; this.key = k; this.plans=plans;this.t = w.frameN + 20;
    const want = new Map(); for (const ac of falls) this.round(ac, want);
    for (const [q, c] of this.map) if (!want.has(q)) { try { P.world.removeCollider(c, false); } catch { /* the world was rebuilt */ } this.map.delete(q); }
    for (const [q, b] of want) if (!this.map.has(q)) this.map.set(q, P.world.createCollider(P.R.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x - o.x, b.y, b.z - o.z).setRotation(b.q || { x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }).setFriction(.6).setRestitution(.05).setCollisionGroups(CAGE)));
  }
  round(ac,want) {
    const w=this.w,o=w.origin,p=ac.fall.rig.parts.pelvis.translation(),x=p.x+o.x,z=p.z+o.z;const indoors=w.indoors?.H;
    const g=v=>Math.round(v*100),low=p.y-2,high=p.y+2.8;
    const box=b=>{if(!b||b.gone||!b.c?.every(Number.isFinite)||!b.h?.every(Number.isFinite)||!b.q?.every(Number.isFinite)||Math.hypot(b.h[0],b.h[2])<.06||b.c[1]+b.h[1]<low||b.c[1]-b.h[1]>high||Math.hypot(b.c[0]-x,b.c[2]-z)>REACH+Math.hypot(b.h[0],b.h[2]))return;
      const key='b'+[...b.c,...b.h,...b.q].map(g).join(',');want.set(key,{x:b.c[0],y:b.c[1],z:b.c[2],hx:Math.max(.04,b.h[0]),hy:Math.max(.04,b.h[1]),hz:Math.max(.04,b.h[2]),q:{x:b.q[0],y:b.q[1],z:b.q[2],w:b.q[3]}});};
    if(indoors&&(ac.housed||ac.isPlayer)){
      // Indoor Cage already owns the walls/floors. Its soft flag omits
      // furniture, so resolve only nearby declared-solid furniture from the
      // active, editable room plan at actual height and rotation.
      for(const [i,P] of indoors.plans.entries()){
        const base=indoors.base+i*RISE;if(base>high||base+P.high<low)continue;
        for(const T of [...P.things,...P.isles]){
          if(T.gone||!(T.h>.06&&T.w>.04&&T.d>.04)||!P.solid.some(s=>s[4]===1&&Math.hypot(s[0]-T.x,s[1]-T.z)<.04))continue;
          const h=Math.min(T.h,THINGS[T.k]?.[2]??T.h),at=toWorld(indoors,T.x,T.z),yaw=(indoors.yaw??indoors.angle)+(T.yaw||0);
          box({c:[at.x,base+(T.up||0)+h/2,at.z],h:[T.w/2,h/2,T.d/2],q:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)]});
        }
      }
      return;
    }
    if(ac.housed||ac.isPlayer&&w.home)return;
    const inn=w.bi.inside(x,z);
    for(const rec of w.bi.near(x,z,REACH)){
      if(rec.ghost||rec===inn&&!ac.outside||x<rec.x0-REACH||x>rec.x1+REACH||z<rec.z0-REACH||z>rec.z1+REACH||rec.top<low||w.storeActive&&rec.id===w.store?.id)continue;
      // The footprint's low field is a climb/roof limit, not an exterior
      // vertical collision test. Use the actual exterior top and a local
      // vertical envelope around the falling body (including limbs).
      const y1=Math.min(rec.top??high,high);if(y1<=low)continue;
      wallSlabs(rec.pts,x,z,low,y1).forEach(b=>want.set('w'+rec.id+'_'+[b.x,b.z,b.hx,b.hz,b.y,b.hy,b.yaw].map(g).join(','),b));
    }
    // Same declared solid-object registry as walking/navigation. Include
    // adjacent tile owners when the bounded fall envelope crosses a seam.
    const queried=new Set(),sample=(X,Z)=>{const tile=w.tileAt?.(X,Z);if(queried.has(tile))return;queried.add(tile);for(const b of w.life.boxes(X,Z))box(b);};
    sample(x,z);if(w.tileAt)for(const [dx,dz] of [[-REACH,0],[REACH,0],[0,-REACH],[0,REACH],[-REACH,-REACH],[-REACH,REACH],[REACH,-REACH],[REACH,REACH]])sample(x+dx,z+dz);
    for(const b of w.shopWalls?.(x,z,REACH)||[])box(b);
  }
  /* the street itself under everybody who is down, every half metre of it: kerbs, steps, ramps and bridge decks as you see them */
  ground(P, falls) {
    const w = this.w, o = w.origin; for (const [ac, s] of this.streets) if (!falls.has(ac) || !ac.fall) { try { P.world.removeCollider(s.col, false); } catch { /* the world was rebuilt */ } this.streets.delete(ac); }
    for (const ac of falls) {
      if (ac.housed || ac.isPlayer && (w.home || w.indoors?.H)) continue; const f = ac.isPlayer ? (x, z) => w.groundAt(x + o.x, z + o.z, ac.pos.y + .5) : ac.streetFloor; if (!f) continue;
      const p=ac.fall.rig.parts.pelvis.translation(),s=this.streets.get(ac),h0=f(p.x,p.z);
      if(!Number.isFinite(h0))continue;
      const refs=[];
      for(const [dx,dz] of [[0,0],[-3,-3],[-3,3],[3,-3],[3,3]]){
        const t=w.tileAt?.(p.x+o.x+dx,p.z+o.z+dz);refs.push(t?.roadMeshes,t?.hf?.drawn);
      }
      if(s&&s.rig===ac.fall.rig&&s.gen===w.heightGen&&Math.abs(s.h0-h0)<.02&&refs.every((v,i)=>v===s.refs[i])&&Math.hypot(p.x-s.x,p.z-s.z)<1.5)continue;
      const n = PATCH, verts = new Float32Array(n * n * 3), faces = new Uint32Array((n - 1) ** 2 * 6); let q = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = p.x + (i - (n - 1) / 2) * CELL, z = p.z + (j - (n - 1) / 2) * CELL, h = f(x, z); verts[k * 3] = x; verts[k * 3 + 1] = (Number.isFinite(h) && h < p.y + .9 ? h : h0) + .012; verts[k * 3 + 2] = z; if (i && j) { faces[q++] = k - n - 1; faces[q++] = k - 1; faces[q++] = k - n; faces[q++] = k - 1; faces[q++] = k; faces[q++] = k - n; } }
      const col = P.world.createCollider(P.R.ColliderDesc.trimesh(verts, faces).setFriction(1).setRestitution(0).setCollisionGroups(CAGE)); if (s) try { P.world.removeCollider(s.col, false); } catch { /* the world was rebuilt */ }
      this.streets.set(ac, { col, x: p.x, z: p.z, rig: ac.fall.rig, gen:w.heightGen,h0,refs }); for (const b of Object.values(ac.fall.rig.parts)) for (let i = 0; i < b.numColliders(); i++) b.collider(i).setCollisionGroups(ON_STREET);
    }
  }
  /* Cars near somebody who is down, moving or not: a bonnet and a cabin that travel with the car, so a body is carried, rolls over it and drops off it. Low things go under the sills */
  traffic(P, falls) {
    const w = this.w, o = w.origin, R = P.R, want = new Map(), C = w.sim.cells, near = (x, z) => { for (const ac of falls) { if (ac.housed) continue; const p = ac.fall.rig.parts.pelvis.translation(); if (Math.abs(p.x + o.x - x) < 9 && Math.abs(p.z + o.z - z) < 9) return true; } return false; };
    for (const ac of falls) { if (ac.housed || !C) continue; const p = ac.fall.rig.parts.pelvis.translation(), i0 = Math.floor((p.x + o.x) / 14), j0 = Math.floor((p.z + o.z) / 14); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const a of C.get(cellOf(i0 + i, j0 + j)) || []) if (!a.gone && near(a.x, a.z)) want.set(a, [w.sim.long(a), w.actorFloor(a.x, a.z, a)]); }
    const c = w.car; if (c?.root?.visible && near(c.x, c.z)) want.set(c, [c.mesh?.userData.model?.dims?.L || 4.3, c.y]);
    for (const [a, b] of this.cars) if (!want.has(a)) { try { P.world.removeRigidBody(b); } catch { /* the world was rebuilt */ } this.cars.delete(a); }
    for (const [a, [long, y]] of want) {
      const at = { x: a.x - o.x, y, z: a.z - o.z }, q = { x: 0, y: Math.sin(a.yaw / 2), z: 0, w: Math.cos(a.yaw / 2) }; let b = this.cars.get(a);
      if (!b) {
        b = P.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y, at.z).setRotation(q)); this.cars.set(a, b); const tall = long > 6.5, half = long / 2 - .1, add = (hx, hy, hz, cy, cz) => P.world.createCollider(R.ColliderDesc.roundCuboid(hx - .08, hy - .08, hz - .08, .08).setTranslation(0, cy, cz).setFriction(.35).setRestitution(.06).setCollisionGroups(CARS), b);
        if (tall) add(1.1, 1.2, half, 1.5, 0); else { add(.86, .33, half, .59, 0); add(.68, .3, half * .5, 1.12, -half * .08); }
      } else if (Math.hypot(b.translation().x - at.x, b.translation().z - at.z) > 6) { b.setTranslation(at, true); b.setRotation(q, true); } else { b.setNextKinematicTranslation(at); b.setNextKinematicRotation(q); }
    }
  }
  clear() { const Q = this.w.a.phys; if (Q?.world && Q.world === this.of) { for (const s of this.streets.values()) try { Q.world.removeCollider(s.col, false); } catch { /* the world was rebuilt */ } for (const b of this.cars.values()) try { Q.world.removeRigidBody(b); } catch { /* the world was rebuilt */ } } this.streets.clear(); this.cars.clear(); const P = this.w.a.phys; if (P?.world && P.world === this.of) for (const c of this.map.values()) try { P.world.removeCollider(c, false); } catch { /* the world was rebuilt */ } this.map.clear(); this.key = ''; }
}
/* every part of a fallen body stays on top of the ground under it, not only its middle. floor(x, z) in scene metres; how: metres of flesh below the middle of each part */
const THICKNESS = { pelvis: .095, torso: .1, head: .095, thighL: .065, thighR: .065 };
const shapeMemo=new WeakMap();
// Actual rotated collider support, rather than a fixed centre thickness.
// SOMA's rigid parts use centred cuboids, capsules, and a spherical head.
export function supportDeficit(k,b,floor) {
  const t=b.translation(),ground=floor(t.x,t.z);
  if(!b.numColliders?.()||!b.rotation)return Number.isFinite(ground)?ground+(THICKNESS[k]||.055)+.005-t.y:0;
  let shape=shapeMemo.get(b);
  if(!shape){const q=b.collider(0).shape;shape=q?.type===1?{kind:'box',h:q.halfExtents}:q?.type===2?{kind:'capsule',r:q.radius,l:q.halfHeight}:q?.type===0?{kind:'ball',r:q.radius}:null;if(shape)shapeMemo.set(b,shape);}
  if(!shape)return Number.isFinite(ground)?ground+(THICKNESS[k]||.055)+.005-t.y:0;
  const q=b.rotation(),x=q.x,y=q.y,z=q.z,w=q.w, X=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],Y=[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],Z=[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];
  let max=-Infinity;
  const sample=(x,y,z)=>{const h=floor(x,z);if(Number.isFinite(h))max=Math.max(max,h+.004-y);};
  const bound=shape.kind==='box'?Math.abs(X[1])*shape.h.x+Math.abs(Y[1])*shape.h.y+Math.abs(Z[1])*shape.h.z:shape.r+(shape.l||0)*Math.abs(Y[1]);
  if(Number.isFinite(ground)&&t.y-bound>ground+.5)return ground+bound-t.y;
  if(shape.kind==='box'){
    const h=shape.h;
    for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])sample(t.x+X[0]*i*h.x+Y[0]*j*h.y+Z[0]*k*h.z,t.y+X[1]*i*h.x+Y[1]*j*h.y+Z[1]*k*h.z,t.z+X[2]*i*h.x+Y[2]*j*h.y+Z[2]*k*h.z);
    for(const [axis,e] of [[X,h.x],[Y,h.y],[Z,h.z]])for(const sign of [-1,1])sample(t.x+axis[0]*e*sign,t.y+axis[1]*e*sign,t.z+axis[2]*e*sign);
  } else {
    const r=shape.r,half=shape.l||0,rr=r*Math.SQRT1_2;
    for(const s of half?[-1,0,1]:[0]){
      const px=t.x+Y[0]*half*s,py=t.y+Y[1]*half*s,pz=t.z+Y[2]*half*s;
      sample(px,py-r,pz);
      for(const [a,b] of [[rr,0],[-rr,0],[0,rr],[0,-rr]])sample(px+a,py-rr,pz+b);
    }
  }
  return Number.isFinite(max)?max:0;
}
export function above(parts, floor, groundedDragDt=0) {
  const whole=supportDeficit('pelvis',parts.pelvis,floor);let n=0;
  if (whole > .25) for (const b of Object.values(parts)) { const t = b.translation(), v = b.linvel(); b.setTranslation({ x: t.x, y: t.y + whole, z: t.z }, true); if (v.y < 0) b.setLinvel({ x: v.x, y: 0, z: v.z }, true); n++; }
  for (const [k,b] of Object.entries(parts)) {
    const t=b.translation(),up=supportDeficit(k,b,floor),v=b.linvel();
    if(up>=.004&&up<=1.4){b.setTranslation({x:t.x,y:t.y+up,z:t.z},up>.02);if(v.y<0)b.setLinvel({x:v.x*.92,y:0,z:v.z*.92},up>.02);n++;}
    // An analytic street support correction can hold a part millimetres above
    // the triangle collider, so its contact friction is never generated. Only
    // a settled NPC part actually touching the mapped floor receives equivalent
    // tangential drag; airborne/fresh falls keep their own physical momentum.
    if(groundedDragDt>0&&up>=-.025&&up<=.20&&Math.abs(v.y)<.65){const k=Math.exp(-4.5*groundedDragDt),now=b.linvel();if(Math.hypot(now.x,now.z)>.025)b.setLinvel({x:now.x*k,y:now.y,z:now.z*k},false);}
  }
  return n;
}
