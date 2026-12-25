import { Quaternion, Vector3 } from 'three';
import { startPhysicalFall } from './fall.js';

// SI units. Reach is the largest recoverable horizontal capture offset.
// The capsule supplies stance and movement. Only an articulated fall owns bones.
export const profiles = {
  regular: { version: 1, mass: 70, grip: .76, reach: .64, response: .22 },
  light: { version: 1, mass: 54, grip: .58, reach: .52, response: .26 },
  heavy: { version: 1, mass: 94, grip: .88, reach: .72, response: .19 },
};
export function profile(value) {
  const p = typeof value === 'string' ? profiles[value] : value;
  if (p?.version !== 1) return null;
  const copy = { version: 1 };
  for (const [key,min,max] of [['mass',40,130],['grip',.1,1.5],['reach',.3,1],['response',.1,.5]]) {
    if (!Number.isFinite(p[key]) || p[key] < min || p[key] > max) return null;
    copy[key] = p[key];
  }
  return copy;
}

export class Response {
  constructor(actor, preset) {
    this.actor = actor;
    this.profile = profile(preset);
    this.slip = new Vector3();
    this.support = new Vector3();
    this.normal = new Vector3();
    this.steps = this.falls = this.recoveries = this.time = this.cool = 0;
    this.phase = 'stand';
  }
  // Contact comes from the actor's own KCC solve, before the shared controller
  // is reused by the next actor. Wall contacts must never carry a rider.
  // Rapier can pin a capsule against the top face of a kinematic box.
  // For a planted foot, sweep against all OTHER solids, then confirm the
  // top face at the destination. At edges fall back to the full KCC solve.
  move(cc,want,dt) {
    const a=this.actor, deck=this.deck;
    if (!deck || !a.onGround || a.vel.y>0) return false;
    const R=a.app.phys.R, v=deck.body.linvel();
    const delta={x:want.x+v.x*dt,y:0,z:want.z+v.z*dt};
    cc.computeColliderMovement(a.col,delta,undefined,undefined,c=>c.handle!==deck.collider.handle&&!c.isSensor());
    const m=cc.computedMovement();
    const ray=new R.Ray({x:a.pos.x+m.x,y:a.pos.y+.2,z:a.pos.z+m.z},{x:0,y:-1,z:0});
    const distance=deck.collider.castRay(ray,.4,true);
    if(distance<0 || Math.abs(m.y)>.02) return false;
    m.y=.2-distance+cc.offset()+v.y*dt;
    this.normal.set(0,1,0);
    return m;
  }
  contacts(cc) {
    const last=this.deck;
    this.deck = null;
    this.normal.set(0,0,0);
    for (let i=0; i<cc.numComputedCollisions(); i++) {
      const hit = cc.computedCollision(i);
      if (hit.normal1.y > this.normal.y) {
        this.normal.copy(hit.normal1);
        this.deck = hit.normal1.y > .65 && hit.collider?.userData?.platform || null;
      }
    }
    // Snap-to-ground can report a grounded tick without a collision manifold.
    // Verify support directly beneath the foot before releasing the stance.
    if (!this.deck && last && this.actor.vel.y<=0) {
      const {x,y,z}=this.actor.pos, R=this.actor.app.phys.R;
      const ray=new R.Ray({x,y:y+.08,z},{x:0,y:-1,z:0});
      if(last.collider.castRay(ray,.16,true)>=0) {
        this.deck=last;
        this.normal.set(0,1,0);
      }
    }
  }
  floor(center) {
    const { world, R } = this.actor.app.phys;
    const ray = new R.Ray({x:center.x,y:center.y+.12,z:center.z},{x:0,y:-1,z:0});
    const hit = world.castRay(ray,3,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,
      c => c.parent()?.isFixed() || !c.parent() || !!c.userData?.platform);
    return hit ? ray.origin.y - hit.timeOfImpact : null;
  }
  disturb(x,z) {
    const a = this.actor;
    if (a.fall) { a.fall.rig.push([x,0,z]); return; }
    this.slip.x += x / this.profile.mass;
    this.slip.z += z / this.profile.mass;
    const yaw = a.yaw;
    a.character.motion?.push(Math.cos(yaw)*x-Math.sin(yaw)*z, Math.sin(yaw)*x+Math.cos(yaw)*z, .04);
  }
  // While the chest descends, reach along the fall direction. Targets are
  // world-space rotations for the existing torque-limited shoulder motors.
  protect(rig,dt,part) {
    const v=rig.parts.torso.linvel();
    const speed=Math.hypot(v.x,v.z);
    if (v.y>-.35 || speed<.2) return;
    const down=new Vector3(0,-1,0);
    const reach=new Vector3(v.x/speed,-.7,v.z/speed).normalize();
    const target=new Quaternion().setFromUnitVectors(down,reach);
    for (const side of ['L','R']) {
      rig.target['upperArm'+side].slerp(target,1-Math.exp(-dt*13));
      rig.target['forearm'+side].slerp(target,1-Math.exp(-dt*10));
    }
    rig.drive(dt,part);
  }
  release(velocity) {
    const speed = velocity.length();
    if (!startPhysicalFall(this.actor, velocity.clone().normalize(), speed)) return false;
    this.falls++;
    this.downAt = this.time;
    this.phase = 'fall';
    this.deck = null;
    this.support.set(0,0,0);
    this.slip.set(0,0,0);
    this.cool = 0;
    return true;
  }
  plan(dt) {
    const a = this.actor, p = this.profile;
    this.time += dt;
    if (a.fall) {
      if (this.phase !== 'fall') { this.falls++; this.downAt=this.time; this.previous=null; this.cool=0; this.slip.setScalar(0); }
      this.phase='fall'; this.deck=null; this.support.setScalar(0); this.normal.setScalar(0);
      return;
    }
    if (this.phase === 'getup' && a.state === 'free' && this.downAt != null) {
      this.recoveries++;
      this.standSeconds = this.time - this.downAt;
      this.downAt = null;
    }
    if (a.dummy && this.deck && a.app.lv.rt?.soma && a.app.lv.rt.soma.controlled !== a) a.intent.mx=a.intent.mz=0;
    if (this.intent) Object.assign(a.intent,this.intent);
    if (this.brace) a.setBlock(true);
    if (this.deck && a.onGround && a.vel.y<=0) {
      const v = this.deck.body.linvel();
      if (this.previous === this.deck) {
        this.slip.x += this.support.x - v.x;
        this.slip.z += this.support.z - v.z;
      }
      this.support.copy(v);
      if (a.jumpBuf > 0 && a.state === 'free') {
        a.vel.x += v.x; a.vel.z += v.z;
      }
    } else this.support.set(0,0,0);
    this.previous = a.onGround ? this.deck : null;
    this.cool = Math.max(0,this.cool-dt);
    // Linear inverted pendulum in the support frame. Ignore intended gait
    // velocity so a commanded sprint does not look like a loss of balance.
    const speed = this.slip.length();
    const offset = speed * Math.sqrt(.94*a.scale/9.81);
    const braced = a.blocking;
    if (a.state === 'free' && offset > p.reach*(braced?1.45:1) &&
        this.release(this.slip.clone().add(this.support).setY(0))) return;
    if (a.state === 'free' && a.onGround && offset > (braced ? .24 : .14) && !this.cool) {
      this.cool = p.response;
      this.steps++;
      this.step = this.slip.clone().setLength(Math.min(p.reach,offset));
    }
    if (a.state === 'free' && this.cool && a.onGround) {
      const gain = Math.min(1,this.step.length()/(p.response*3));
      a.intent.mx = .35*a.intent.mx + gain*this.step.x/this.step.length();
      a.intent.mz = .35*a.intent.mz + gain*this.step.z/this.step.length();
      a.intent.run = false;
    }
    this.phase = a.state !== 'free' ? a.state : !a.onGround ? 'air' : this.cool ? 'step' :
      braced ? 'brace' : a.landT > .18 ? 'land' : a.speed > .2 ? 'move' : 'stand';
    if (a.onGround && a.state !== 'hit') this.slip.setLength(Math.max(0,speed-9.81*p.grip*dt*(braced?1.4:1)));
  }
  snapshot() {
    const a = this.actor, rig = a.fall?.rig;
    const com = rig ? rig.com().p : a.pos.clone().add(new Vector3(0,.94*a.scale,0));
    const capture = rig ? null : com.clone().addScaledVector(this.slip,Math.sqrt(.94*a.scale/9.81)).setY(a.pos.y);
    const jointError = rig ? Math.max(...rig.joints.map(({b})=>rig.q(b).angleTo(rig.target[b]))) : null;
    return { phase:this.phase, jointError, position:a.pos.toArray(), grounded:a.onGround, deck:!!this.deck,
      support:this.support.toArray(), normal:this.normal.toArray(), com:com.toArray(), capture:capture?.toArray(),
      bodies:rig ? Object.keys(rig.parts).length : 0, profile:{...this.profile}, steps:this.steps,
      falls:this.falls, recoveries:this.recoveries, standSeconds:this.standSeconds, time:this.time };
  }
}
