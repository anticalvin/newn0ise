// Actual streamed simulation, crash ownership and Three.js mesh/particle state.
// node --test tools/mz-traffic-continuity-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Sim} from '../projects/templates/open-world/sim.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {Crashes} from '../projects/templates/open-world/crash.js';
import {Clutter} from '../projects/templates/open-world/clutter.js';
import {bodies,fleetModel} from '../projects/templates/open-world/traffic-models.js';
import {Particles} from '../src/core/vdamage.js';
const m=new T.Matrix4(),scale=new T.Vector3(),point=new T.Vector3();
const pose=(mesh,i=0)=>{mesh.getMatrixAt(i,m);return {size:scale.setFromMatrixScale(m).toArray(),at:point.setFromMatrixPosition(m).toArray()};};
const car=(id,vc,x,z)=>({id,vc,kind:'car',x,z,px:x,pz:z,tier:'near',v:0,yaw:0,hue:.31,seed:18,acc:0,t:.5,dir:1,speed:1});
function simFixture(){const sim=new Sim(new RoadGraph());sim.fx=sim.fz=0;return sim;}
test('all 22 distant silhouettes retain exact authored fleet dimensions at a bounded triangle cost',()=>{
 for(const id of Object.keys(bodies)){
   const n=fleetModel(id,true), f=fleetModel(id,true,true,n.geometry);
   const a=n.geometry,b=f.geometry;
   a.computeBoundingBox();b.computeBoundingBox();
   for(const k of ['min','max'])assert.ok(a.boundingBox[k].distanceTo(b.boundingBox[k])<1e-5,id+' '+k);
   assert.ok(b.attributes.position.count/3<1000,id);
   assert.ok(b.attributes.position.count/a.attributes.position.count<.3,id);
   assert.ok(b.attributes.paintMask.count===b.attributes.position.count,id);
   a.dispose();b.dispose();n.material.dispose();f.material.dispose();
 }
});
test('traffic does not inherit a preceding pedestrian scale; LOD hysteresis tracks actor identity',()=>{
 const sim=simFixture(),p={id:'ped',kind:'ped',x:3,z:8,px:3,pz:8,tier:'near',yaw:0,hue:.5,seed:1,acc:0,traits:{z:0}},a=car('taxi','taxi',3,119);
 sim.actors.set(p.id,p);sim.actors.set(a.id,a);
 const to=z=>{a.z=a.pz=z;sim.render(0,0,()=>0);const k=a.distantCar?'far:taxi':'taxi',b=sim.fleet[k];assert.equal(b.count,1,k);assert.ok(pose(b).size.every(s=>Math.abs(s-1)<1e-6));assert.equal(sim.fleet[a.distantCar?'taxi':'far:taxi'].count,0);return k;};
 assert.equal(to(119),'taxi');assert.equal(to(121),'far:taxi');assert.equal(to(110),'far:taxi');assert.equal(to(99),'taxi');
 assert.equal(sim.actors.get(a.id),a);sim.dispose();
});
test('wreck takes its own real pose before the next render and remains visibly at the collision site',()=>{
 const sim=simFixture(),a=car('moving','taxi',8,20),scene=new T.Scene(),group=new T.Group(),camera=new T.PerspectiveCamera(60,1,.1,300);
 camera.position.set(0,2,0);camera.lookAt(0,1,20);
 const w={sim,a:{scene,camera,cam:{yaw:0}},group,origin:{x:0,z:0},walker:{x:0,z:0},car:{x:0,z:0},driving:true,actorFloor:()=>0,groundAt:()=>0};
 const crash=new Crashes(w);sim.actors.set(a.id,a);
 const b=crash.free(crash.body(a));assert.equal(a.loose,b);assert.equal(b.mesh.userData.trafficActor,a.id);assert.deepEqual(pose(b.mesh).at.map(x=>+x.toFixed(3)),[8,.02,20]);
 sim.render(0,0,()=>0);assert.equal(sim.fleet.taxi.count,0);assert.equal(sim.fleet['far:taxi'].count,0);assert.equal(b.mesh.parent,crash.group);
 b.still=12;b.x+=5;crash.pose(b);crash.rejoin(b);assert.equal(a.loose,b);assert.equal(crash.loose.length,1);assert.equal(pose(b.mesh).at[0],13);
 // Rear-view can rotate the actual rendered camera without changing gameplay yaw.
 const front={x:0,y:0,z:80},back={x:0,y:0,z:-80},close={x:0,y:0,z:10};
 camera.lookAt(0,1,80);assert.equal(crash.seen(front),true);assert.equal(crash.seen(back),false);
 camera.lookAt(0,1,-80);assert.equal(crash.seen(front),false);assert.equal(crash.seen(back),true);assert.equal(crash.seen(close),true);
 // An old lane cannot advance while a separate collision body owns the pose.
 const t=a.t;assert.equal(sim.advance(a,12),true);assert.equal(a.t,t);
 crash.clear();assert.equal(crash.loose.length,0);sim.dispose();
});
test('parked removal hides exactly both slots and removes only its own collider, including at a tile seam',()=>{
 const geom=new T.BoxGeometry(),mat=new T.MeshBasicMaterial(),near=new T.InstancedMesh(geom,mat,2),far=new T.InstancedMesh(geom,mat,2);
 const q=(z,i)=>{const box={c:[1001,.75,z],h:[.86,.75,2.1]},r=[1,0,z,0,'sedan',0xaa4422];r.slots=[[near,i],[far,i]];r.box=box;
 for(const mesh of [near,far])mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(1,0,z));return r;};
 const a=q(50,0),b=q(55,1),unrelated={c:[999,.75,50],h:[.86,.75,2.1]},S={t:{ox:1000,oz:0},cars:[a,b],boxes:[a.box,b.box,unrelated]},w={tileAt:x=>({key:x>=1000?'east':'west'})},clutter=new Clutter(w);clutter.sets.set('east',S);
 const candidates=clutter.collisionCars(999,50);assert.equal(candidates.length,2);assert.ok(candidates.some(c=>c.q===a&&c.x===1001));
 clutter.clearAt(1001,50,.3);assert.deepEqual(S.cars,[b]);assert.deepEqual(S.boxes,[b.box,unrelated]);
 for(const mesh of [near,far]){assert.deepEqual(pose(mesh,0).size,[0,0,0]);assert.deepEqual(pose(mesh,1).at,[1,0,55]);}
});
test('MZANZI smoke honours emission alpha and origin rebasing without changing spark or default pool rules',()=>{
 const scene=new T.Scene(),p=new Particles({scene},5,{readableSmoke:true}),q=new Particles({scene},5);
 for(const a of [p,q]){a.emit(1,15,2,30,0,0,0,2,.5,.3,.3,.3,.4);a.emit(0,15,2,30,0,0,0,2,.04,1,.7,.3,1);a.update(.02);}
 assert.ok(p.alpha[0]>.19&&p.alpha[0]<.21);assert.equal(q.alpha[0],.5);assert.equal(p.alpha[1],q.alpha[1]);p.translate(-1000,3000);
 assert.equal(p.pos[0],-985);assert.equal(p.pos[2],3030);assert.equal(p.smoke[0],1);assert.equal(p.smoke[1],0);p.dispose();q.dispose();
});
test('real player collision promotes exactly one parked car on the other side of a streamed boundary',()=>{
 const sim=simFixture(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,300),mat=new T.MeshBasicMaterial(),geo=new T.BoxGeometry();
 const near=new T.InstancedMesh(geo,mat,2),far=new T.InstancedMesh(geo,mat,2);
 const q=(z,i)=>{const box={c:[1002,.75,z],h:[.86,.75,2.1]},r=[2,0,z,Math.PI/2,'sedan',0xaa4422];r.slots=[[near,i],[far,i]];r.box=box;for(const mesh of [near,far])mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(Math.PI/2).setPosition(2,0,z));return r;};
 const a=q(50,0),b=q(55,1),S={t:{key:'east',ox:1000,oz:0},cars:[a,b],boxes:[a.box,b.box]},w={sim,a:{scene,camera,cam:{yaw:0}},group:scene,origin:{x:1000,z:0},walker:{x:999,z:50},car:{x:999,z:50,y:0,yaw:Math.PI/2,speed:5.5,lat:0,spin:0,air:false},driving:true,actorFloor:()=>0,groundAt:()=>0,tileAt:x=>({key:x>=1000?'east':'west'}),smash:{burst(){}}};
 w.clutter=new Clutter(w);w.clutter.sets.set('east',S);const crash=new Crashes(w);
 assert.ok(crash.before(1/60)>0);assert.equal(crash.stats.parked,1);assert.equal(crash.loose.length,1);
 assert.deepEqual(S.cars,[b]);assert.deepEqual(S.boxes,[b.box]);assert.deepEqual(pose(far,0).size,[0,0,0]);assert.deepEqual(pose(far,1).at,[2,0,55]);
 assert.ok(crash.loose[0].mesh.visible);assert.ok(crash.loose[0].vx>0);
 crash.clear();sim.dispose();
});
test('swept high-speed angled contact reaches a narrow NPC outside both endpoint OBBs',async()=>{
 const {meet,sweptMeet}=await import('../projects/templates/open-world/crash.js');const sim=simFixture(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,500);camera.position.set(100,2,100);camera.lookAt(100,1,120);
 const a=car('swept','sedan',103,101.3);a.yaw=-Math.PI/4;sim.actors.set(a.id,a);const w={sim,group:scene,origin:{x:0,z:0},walker:{x:100,z:100},car:{x:100,z:100,y:0,yaw:0,speed:90,lat:0,spin:0,air:false},driving:true,actorFloor:()=>0,groundAt:()=>0,a:{scene,camera,cam:{yaw:0}},smash:{burst(){}},walls:(x,z)=>({x,z,moved:false})};
 const crash=new Crashes(w),me=crash.mine(),npc=crash.body(a),end={...me,z:me.z+me.vz*.05};assert.equal(meet(me,npc),null);assert.equal(meet(end,npc),null);assert.ok(sweptMeet(me,end,npc),'swept box crosses only between endpoints');assert.ok(crash.before(.05)>1.1);assert.equal(a.loose,crash.loose[0]);assert.equal(a.loose.mesh.userData.trafficActor,a.id);assert.ok(a.loose.mesh.visible);assert.ok(w.car.speed<90);sim.render(0,0,()=>0);assert.equal(sim.fleet.sedan.count,0);assert.equal(sim.fleet['far:sedan'].count,0);
 const owned=a.loose;w.walker.x=900;w.walker.z=900;for(let i=0;i<8;i++){sim.time+=.05;crash.update(.05);}assert.equal(a.loose,owned);assert.equal(crash.loose.length,1);assert.ok(owned.mesh.visible);crash.clear();sim.dispose();
});
