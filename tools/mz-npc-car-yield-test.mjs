import test from 'node:test';
import assert from 'node:assert/strict';
import {Sim,tread} from '../projects/templates/open-world/sim.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {aside,respond} from '../projects/templates/open-world/contacts.js';
const car={x:100,z:100,y:0,yaw:0,speed:1.8};
function setup(pose='stand'){
  const sim=new Sim(new RoadGraph());sim.time=30;sim.actorFloor=()=>0;
  const a={kind:'ped',id:'yield',tier:'near',x:100.6,z:103.1,yaw:0,seed:12,hue:.3,still:{x:100.6,z:103.1,pose,yaw:0},ox:0,oz:0};
  sim.actors.set(a.id,a);return {sim,a};
}
test('approaching vehicle queues bounded steps, no positional snap, visible proxy gait follows real displacement',()=>{
  for(const hz of [30,60,120]){const {sim,a}=setup();try{
    const x=a.x,z=a.z;sim.part(car);assert.ok(a.carStep);assert.equal(a.x,x);assert.equal(a.z,z);
    tread(a,a.x,a.z,sim.time);a.dx=a.x;a.dz=a.z;
    let moved=0,amp=0;for(let i=0;i<hz*.5;i++){sim.time+=1/hz;sim.shove(a,1/hz);sim.place(a);
      const d=Math.hypot(a.x-a.dx,a.z-a.dz);assert.ok(d<=1.65/hz+1e-8);moved+=d;
      tread(a,a.x,a.z,sim.time);a.dx=a.x;a.dz=a.z;amp=Math.max(amp,a.gaitA||0);}
    assert.ok(moved>.25&&amp>.15,{moved,amp});
    assert.equal(aside(car,a),null);
  }finally{sim.dispose();}}
});
test('parked, departing, different elevation, and seated actors do not receive a walk command merely from approach',()=>{
 for(const [v,pose,y] of [[0,'stand',0],[-1.8,'stand',0],[1.8,'stand',5],[1.8,'sit',0]]){
   const {sim,a}=setup(pose);try{sim.actorFloor=()=>y;sim.part({...car,speed:v});assert.equal(a.carStep,undefined);assert.equal(a.x,100.6);}finally{sim.dispose();}
 }
});
test('actual overlap still clears the solid car, gentle response follows bounded walking instead of velocity slide',()=>{
 const {sim,a}=setup();try{a.z=101.5;a.still.z=a.z;const m=aside(car,a);assert.ok(m);sim.part({...car});const clear=aside(car,a);assert.ok(!clear||Math.hypot(clear.x,clear.z)<1e-6);
 respond(a,2,0,sim.time,{});sim.time+=1/60;const ox=a.ox,oz=a.oz;sim.shove(a,1/60);assert.equal(a.vx,0);assert.equal(a.vz,0);assert.ok(Math.hypot(a.ox-ox,a.oz-oz)<=1.65/60+1e-8);
 }finally{sim.dispose();}
});

import * as THREE from 'three';
import {Phys,loadRapier} from '../src/core/phys.js';
import {Combat} from '../src/core/combat.js';
import {HitPhysics} from '../src/core/hitphys.js';
import {makeShared} from '../src/core/glsl.js';
import {WorldRig} from '../projects/templates/open-world/rig.js';
test('actual Rapier SOMA actor receives guided foot movement rather than a direct root change',async()=>{
 const {sim,a}=setup(),R=await loadRapier();
 const app={scene:new THREE.Scene(),env:{p:{time:12,wind:0}},terrain:{hAt:()=>0},shared:makeShared(),fx:{play(){},dustPuff(){}},slowmo(){},geo:{active:true},props:{items:[]},boulders:{items:[]}};
 const p=app.phys=new Phys(app);p.R=R;p.world=new R.World({x:0,y:-9.81,z:0});p.ready=true;p.eq=new R.EventQueue(true);p.cc=p.world.createCharacterController(.02);p.world.createCollider(R.ColliderDesc.cuboid(50,.1,50).setTranslation(0,-.1,0));app.combat=new Combat(app);app.hitphys=new HitPhysics(app);
 sim.origin={x:100,z:100};const w={a:app,sim,origin:sim.origin,walker:{x:100,z:100},actorFloor:()=>0,tilePending:()=>false,home:null,bi:{inside:()=>null,resolve:(x,z)=>({x,z})},life:{boxes:()=>[],cars:()=>[]}};
 const rig=new WorldRig(w,{max:2,near:26,far:42});rig.keepFloor=()=>{};
 try{const ac=rig.spawn(a);const before=ac.pos.clone();sim.part(car);assert.ok(ac.pos.equals(before));let max=0,travel=0;
 for(let i=0;i<60;i++){sim.time+=1/60;sim.shove(a,1/60);sim.place(a);const was=ac.pos.clone();rig.update(1/60);max=Math.max(max,ac.pos.distanceTo(was));travel=Math.max(travel,ac.pos.distanceTo(before));}
 assert.ok(travel>.15&&max<.10,JSON.stringify({travel,max}));assert.ok(ac.cm&&ac.onGround&&ac.guided);
 }finally{rig.drop(a.id);sim.dispose();p.world.free();}
});
