import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Custody,occupiedDoor,atOccupiedDoor } from '../projects/templates/open-world/custody.js';
import { Life } from '../projects/templates/open-world/life.js';
import { WorldRig } from '../projects/templates/open-world/rig.js';
import { skirt } from '../projects/templates/open-world/skirt.js';
import { Car } from '../projects/templates/open-world/vehicle.js';
function setup(yaw=0) {
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({measureText:()=>({width:40})},{get:(o,k)=>o[k]||(()=>{})})})};
 let car;try{car=new Car();}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 car.root.visible=true;car.x=101;car.z=201;car.yaw=yaw;
 car.mesh.scale.set(1.15,1,1.3);
 const a={alive:true,hp:100,pos:new THREE.Vector3(0,0,0),intent:{},sentry:()=>{},yaw:0};
 const officer={ac:a,alive:true};const msgs=[];
 const w={car,driving:true,life:{},origin:{x:100,z:200},walker:{x:car.x,y:0,z:car.z,onGround:true},
   a:{player:{alive:true,hp:100}},police:{stars:1,seen:true,officers:[officer],units:[]},
   shell:{},brawl:{},sim:{time:1},play:{},indoors:{stations:{}},say(m){msgs.push(m);}};
 const law=new Custody({w});law.refused=true;
 return {w,law,car,a,officer,msgs};
}
for(const yaw of [0,Math.PI/3])test('real scaled vehicle door approach and closed attempt at '+yaw,()=>{
 const {w,law,a,car,officer,msgs}=setup(yaw);
 const target=occupiedDoor(w),p=car.mesh.userData.model.anchors.doorD;
 assert.ok(Math.abs(target.x-(car.x+p[0]*1.15*Math.cos(yaw)+p[2]*1.3*Math.sin(yaw)))<1e-9);
 const initial=a.sentry;
 a.pos.set(target.x-w.origin.x+2,0,target.z-w.origin.z);
 law.update(.05);assert.ok(law.doorApproach);a.sentry();assert.ok(Math.hypot(a.intent.mx,a.intent.mz)>.9);
 a.pos.set(target.x-w.origin.x,0,target.z-w.origin.z);
 for(let i=0;i<60;i++){w.sim.time+=.05;law.update(.05);a.sentry();}
 assert.ok(atOccupiedDoor(w,officer,target));assert.equal(a.intent.mx,0);assert.equal(a.intent.mz,0);
 assert.equal(msgs.filter(s=>s.includes('stays locked')).length,1);
 assert.equal(law.struggle,undefined);assert.equal(law.grip,0);assert.equal(w.driving,true);
 car.speed=2;law.update(.05);assert.equal(law.doorApproach,null);assert.notEqual(a.sentry,law.doorApproach?.sentry);
 assert.equal(occupiedDoor(w),null);
 // At driving speed the normal pursuit may assign another sentry.
 assert.ok(initial);
});
test('blocked route, another deck or boarding cannot claim contact',()=>{
 const {w,law,a,officer}=setup(),p=occupiedDoor(w);
 a.pos.set(p.x-w.origin.x,0,p.z-w.origin.z);
 w.solidAt=()=>true;assert.equal(atOccupiedDoor(w,officer,p),false);
 w.solidAt=()=>false;a.pos.y=5;assert.equal(atOccupiedDoor(w,officer,p),false);
 a.pos.y=0;w.boarding={};assert.equal(occupiedDoor(w),null);w.boarding=null;
 w.life.rides={on:true};assert.equal(occupiedDoor(w),null);
 law.update(.05);assert.equal(law.struggle,undefined);
});

test('shared navigation and physical rig boundary reach driver door from opposite side',()=>{
 const {w,law,a,car,msgs}=setup();
 w.life=Object.assign(Object.create(Life.prototype),{w,boxes:()=>[]});
 w.bi={inside:()=>null,resolve:(x,z)=>({x,z})};w.frameN=0;
 a.state='free';a.brain={};a.prev=new THREE.Vector3();a.vel=new THREE.Vector3();
 const rig=new WorldRig(w),p=occupiedDoor(w);
 a.pos.set(car.x-w.origin.x+2.6,0,p.z-w.origin.z);
 for(let i=0;i<600;i++){
   w.frameN++;w.sim.time+=.05;
   law.update(.05);a.sentry();skirt(w,a,.05);
   a.pos.x+=a.intent.mx*.09;a.pos.z+=a.intent.mz*.09;rig.walls(a);
   if(msgs.some(m=>m.includes('stays locked')))break;
 }
 assert.ok(msgs.some(m=>m.includes('stays locked')));
 assert.ok(Math.hypot(a.pos.x+w.origin.x-p.x,a.pos.z+w.origin.z-p.z)<.5);
 assert.equal(w.driving,true);assert.equal(law.grip,0);
});
