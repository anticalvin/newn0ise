import * as THREE from 'three';
import { AiDriver } from './aidriver.js';

// Resolve roles by tags so the scene can be moved and edited without changing IDs.
export class QuayJob {
  static create(rt) {
    const records = rt.a.entities.recs;
    const role = (list,name) => list.find(o => records.get(o.fromEntity)?.tags.includes(name));
    const marker = name => [...records.values()].find(r => r.tags.includes(name));
    const roles = [role(rt.actors,'security'),role(rt.actors,'marksman'),role(rt.cars,'getaway'),role(rt.cars,'patrol'),marker('diamond'),marker('refuge')];
    if (roles.every(Boolean)) return new QuayJob(rt.a,...roles);
    rt.a.ui.toast('Missing a Quay Job role. Check guards, cars, diamond and refuge.');
  }
  constructor(a,guard,gunner,car,police,loot,end) {
    Object.assign(this,{a,guard,gunner,car,police,loot,end,stage:0,shots:0,clock:0,delay:1.3});
    // A short opening exchange leaves room for the gunfight.
    guard.hp = guard.maxHp = 38;
    guard.noRespawn = gunner.noRespawn = true;
    gunner.character.setGun('pistol');
    gunner.sentry = (dt,p) => this.watch(dt,p);
    this.banner = document.createElement('div');
    this.banner.style.cssText='position:fixed;top:7%;left:50%;transform:translateX(-50%);background:#091021e6;color:white;border-top:2px solid #ffd67a;padding:12px 24px;border-radius:6px;text-align:center;font:600 15px system-ui;pointer-events:none;z-index:21';
    this.banner.innerHTML='<div style="font:700 10px system-ui;letter-spacing:.24em;color:#ffd67a;margin-bottom:5px">BLACKWATER　 /　 THE QUAY JOB</div><span></span>';
    document.body.append(this.banner);
    this.lamps = [-1,1].map(s=>{
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.48,.13,.23),new THREE.MeshBasicMaterial({color:s<0?0x258aff:0xff303d}));
      lamp.position.set(.25*s,police.p.H-.75,0);
      police.mesh.add(lamp);
      return lamp;
    });
  }
  watch(dt,p) {
    const e=this.gunner, a=this.a;
    if (!e.alive || e.fall || e.state!=='free' || !p.alive || this.stage>1) return;
    const dir=p.pos.clone().sub(e.pos), distance=dir.length();
    if (distance>25 || distance<.1) return;
    dir.normalize();
    e.yaw=Math.atan2(dir.x,dir.z);
    const ph=a.phys, from=e.pos.clone(); from.y+=1.32;
    const blocked=ph.world.castRay(new ph.R.Ray(from,dir),distance,true,ph.R.QueryFilterFlags.EXCLUDE_KINEMATIC,undefined,e.col);
    if (blocked || (this.guard.alive && e.hp===e.maxHp)) { e.weaponPose={mode:'idle'}; return; }
    this.delay-=dt;
    e.weaponPose={mode:'aim',direction:dir,recoil:Math.max(0,(this.delay-1.6)*5)};
    if (this.delay>0) return;
    this.delay=1.8; this.shots++;
    const muzzle=e.character.muzzleWorld(new THREE.Vector3());
    a.fx.play('pistol',.75,e.pos);
    a.fx.spark(muzzle.x,muzzle.y,muzzle.z,dir.x,dir.z,6,[1,.8,.4],5);
    const miss = p.state==='dodge' || Math.abs(p.vel.x*dir.z-p.vel.z*dir.x)>3.2;
    const impact = p.pos.clone().setY(p.pos.y+1.25);
    if (miss) impact.addScaledVector(p.vel,-.25);
    a.guns.trace(muzzle,impact);
    if (!miss) p.receiveHit(e,{dmg:8,kb:.6,stun:.11,hs:.02,trauma:.12},dir,
      {kind:'bullet',unblockable:true,impulse:32,point:impact,dir3:dir,zone:'chest'});
  }
  step(dt) {
    const {a,guard,gunner,car,police}=this,p=a.player;
    const range = (r,pos=p.pos) => Math.hypot(pos.x-r.transform.position[0],pos.z-r.transform.position[2]);
    this.clock+=dt;
    if (!guard.alive && this.stage===0) this.stage=1;
    if (!gunner.alive && this.stage===1) this.stage=2;
    if (this.stage===2 && range(this.loot)<3.1 && a.input.keys.has('e')) {
      const gem=a.entities.rt.get(this.loot.id)?.object;
      if (gem) { this.gem=gem; gem.visible=false; }
      this.stage=3;
    }
    if (this.stage===3 && a.driving===car) {
      police.ai=new AiDriver(police,{skill:.93});
      this.stage=4;
      this.pursuitTime=0;
    }
    if (this.stage===4) {
      this.pursuitTime+=dt;
      // Clear the storefront before steering across the road.
      const target=police.cp.z>37 ? {x:7,z:31} : car.cp,dx=target.x-police.cp.x,dz=target.z-police.cp.z,d=Math.hypot(dx,dz)||1;
      const gate={x:target.x,z:target.z,fx:dx/d,fz:dz/d};
      police.ai.drive([gate,{...gate,x:gate.x+gate.fx*12,z:gate.z+gate.fz*12}],0,dt);
      // Close the gap without driving straight through the rear bumper.
      const gap=car.cp.distanceTo(police.cp);
      const closing=police.speed-car.speed;
      const safe=8+Math.max(0,closing)*1.35;
      if (gap<safe || (gap<25 && closing>3)) {
        police.input.thr=0;
        police.input.brk=Math.min(1,Math.max(.15,(safe-gap)*.12+closing*.1));
      }
      if (this.pursuitTime>1 && a.driving===car && range(this.end,car.cp)<10) {
        this.stage=5;
        Object.assign(police.input,{thr:0,str:0,brk:1,hb:1});
      }
    }
    this.lamps.forEach((l,i)=>l.visible=this.stage>=3 && this.stage<5 && Math.floor(this.clock*7)%2===i);
    const label=['Defeat security  ·  J punch   K kick   C dodge','Armed guard  ·  1 pistol   Right aim   Left fire',
      'Take the diamond  ·  E at the gold case','Alarm triggered  ·  F at the orange coupe',
      a.driving===car ? 'Police pursuit  ·  Reach the blue arch  '+Math.ceil(range(this.end,car.cp))+' m' : 'Return to the orange coupe',
      'Job complete   /   Diamond recovered'][this.stage];
    if (label!==this.label) { this.banner.lastChild.textContent=label; this.label=label; }
  }
  dispose() {
    this.banner.remove();
    if (this.gem) this.gem.visible=true;
    this.gunner.character.setGun(null);
    for (const l of this.lamps) { l.removeFromParent(); l.material.dispose(); l.geometry.dispose(); }
  }
}
