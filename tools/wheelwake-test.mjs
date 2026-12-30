import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {WheelWake,wakeRates,wheelSurface,streamedWheelWake,rapierWheelWake} from '../src/core/wheelwake.js';
import {Car} from '../projects/templates/open-world/vehicle.js';
import {raise} from '../projects/templates/open-world/dust.js';
const q=(z,more={})=>({x:0,y:0,z,vx:0,vz:18,speed:18,slip:.3,wet:0,grounded:true,surface:'Gravel',normal:{x:0,y:1,z:0},...more});
test('surface wake rates distinguish rolling dry asphalt, wet spray, dirt, sand and airborne',()=>{
 assert.deepEqual(wakeRates({surface:'asphalt',speed:25}),{dust:0,spray:0,mark:0,kind:'Road'});
 assert.ok(wakeRates(q(0,{surface:'Road'})).mark>0);
 assert.ok(wakeRates(q(0,{surface:'Sand'})).dust>wakeRates(q(0,{surface:'Off-road'})).dust);
 assert.equal(wakeRates(q(0,{surface:'Sand',wet:1})).dust,0);
 assert.ok(wakeRates(q(0,{surface:'Road',wet:.8,slip:0})).spray>0);
 assert.ok(wakeRates(q(0,{surface:'Water',wet:0})).spray>0);
 assert.deepEqual(wakeRates(q(0,{grounded:false})),{dust:0,spray:0,mark:0,kind:'Gravel'});
 assert.equal(wheelSurface('forest'),'Off-road');assert.equal(raise('Gravel',15,0,1)[1],0);
});
test('fixed pools, contact continuity, dry/wet lifetime, rebasing, camera ordering and disposal',()=>{
 const scene=new THREE.Scene(),w=new WheelWake(scene,{particles:120,marks:200,seed:8});
 const camera=new THREE.PerspectiveCamera(55,1,.1,300);camera.position.set(0,3,-12);
 for(let i=0;i<600;i++){const z=i*.30;w.sample('wheel1',q(z),1/60);w.sample('wheel2',q(z,{x:1,surface:'Road',wet:.9}),1/60);w.tick(1/60,{camera,originZ:i>300?90:0});}
 const s=w.stats;assert.ok(s.totalDust>100&&s.totalSpray>100&&s.totalMarks>200);assert.ok(s.particles<=120&&s.marks<=200&&s.tracks<=96);assert.equal(w.cloud.geometry.instanceCount,s.particles);assert.equal(w.marks.geometry.drawRange.count,s.marks*6);
 assert.ok(w.order.every((p,i)=>!i||p.sort<=w.order[i-1].sort));
 const p=w.order[0];assert.ok(Math.abs(w.at.getZ(0)-(p.z-90))<.00003);
 const before=s.totalMarks;w.sample('wheel1',q(900),1/60);w.tick(1/60);assert.equal(w.stats.totalMarks,before,'teleport never bridges a skid ribbon');
 for(let i=0;i<1000;i++){w.sample('extra'+i,q(0),1/60);w.tick(1/60);}assert.ok(w.track.size<=96);
 for(let i=0;i<60*36;i++)w.tick(1/60);assert.equal(w.stats.particles,0);assert.equal(w.stats.marks,0);assert.equal(w.stats.tracks,0);assert.equal(w.cloud.visible,false);assert.equal(w.marks.visible,false);
 w.dispose();assert.equal(scene.children.length,0);
});
test('unchanged actual streamed Car motion matches with and without wheel wake, including loose-surface steering and braking',()=>{
 const region={groundAt:(x,z)=>.3*Math.sin(z*.04),roadAt:()=>({d:0,edge:{cls:{w:8},c:'track',r:{surface:'gravel'}}}),resolve:(x,z)=>({x,z,moved:false})};
 const a=new Car({physicsOnly:true}),b=new Car({physicsOnly:true}),scene=new THREE.Scene(),wake=new WheelWake(scene);
 for(let i=0;i<720;i++){const t=i/60,th=t<8?.8:0,steer=t>4&&t<6?.4:0,brake=t>8&&t<10;
  a.update(1/60,th,steer,brake,region);b.update(1/60,th,steer,brake,region);
  streamedWheelWake(wake,b,region,0,1/60,{brake});wake.tick(1/60);
  for(const k of ['x','z','y','yaw','speed','lat','pitch','roll'])assert.equal(a[k],b[k],k+' physics unchanged');
 }
 assert.ok(wake.stats.totalDust>100&&wake.stats.totalMarks>20);wake.dispose();
});
test('Rapier contact adapter uses sampled suspension mount and pose, rejects liftoff and leaves physical wheel state alone',()=>{
 const scene=new THREE.Scene(),w=new WheelWake(scene),car={p:{mass:1200,wr:.3,wwidth:.24},wheelDef:[{pos:[.7,.75,1.3],front:false}],wp:[{c:true,s:.34,rad:.3}],wheelState:[{lost:false,fz:12000,kappa:.45,alpha:.12,normal:{x:0,y:1,z:0}}],input:{hb:0},speed:18,braking:false,body:{linvel:()=>({x:0,y:0,z:18}),translation:()=>({x:0,y:0,z:2}),rotation:()=>({x:0,y:0,z:0,w:1})}};
 const app={weather:{wet:.8},levelSurface:'wet'};
 const before=JSON.stringify(car.wheelState);
 for(let i=0;i<180;i++){rapierWheelWake(w,car,app,1/60,.45);w.tick(1/60);}
 assert.ok(w.stats.totalSpray>20);assert.equal(JSON.stringify(car.wheelState),before);const n=w.stats.totalSpray;
 car.wp[0].c=false;for(let i=0;i<90;i++){rapierWheelWake(w,car,app,1/60,.45);w.tick(1/60);}assert.equal(w.stats.totalSpray,n);assert.equal(w.stats.particles,0);w.dispose();
});
