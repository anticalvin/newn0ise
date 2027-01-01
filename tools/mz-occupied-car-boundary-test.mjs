import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Life } from '../projects/templates/open-world/life.js';
import { WorldRig } from '../projects/templates/open-world/rig.js';
import { boxPush } from '../projects/templates/open-world/solid.js';
function fixture(yaw=0) {
 const car={x:100,z:200,y:0,yaw,speed:0,root:{visible:true},mesh:{scale:new THREE.Vector3(1.15,1,1.3),userData:{model:{dims:{W:2,L:5}}}}};
 let teleports=0;
 const w={car,driving:true,origin:{x:100,z:200},frameN:1,sim:{},a:{phys:{ready:true,teleport(){teleports++;}}},bi:{inside:()=>null,resolve:(x,z)=>({x,z})}};
 w.life=Object.assign(Object.create(Life.prototype),{w,boxes:()=>[]});
 const rig=new WorldRig(w);
 return {w,rig,car,get teleports(){return teleports;}};
}
function actor(x,y,z,D) {
 return {brain:{},pos:new THREE.Vector3(x,y,z),prev:new THREE.Vector3(x,y,z),vel:new THREE.Vector3(-2,0,0),state:'free',dry:D};
}
test('actual occupied-car query excludes vehicle for ordinary queries but exposes scaled collider for NPC boundary',()=>{
 const {w}=fixture();
 assert.equal(w.life.cars(100,200).length,0);
 const [b]=w.life.cars(100,200,true);
 assert.equal(b.h[0],1.15);assert.equal(b.h[2],3.17);assert.equal(b.playerVehicle,true);
});
for(const yaw of [0,Math.PI/3]) test('actual WorldRig boundary stops approach and recovers deep NPC overlap at yaw '+yaw,()=>{
 const f=fixture(yaw),{w,rig}=f;
 const side=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const a=actor(side.x*1.3,0,side.z*1.3);rig.walls(a);
 const [b]=w.life.cars(100,200,true);
 assert.ok(Math.hypot(a.pos.x,a.pos.z)>=1.449);
 assert.ok(!boxPush(a.pos.x+100,a.pos.z+200,.299,b,0));
 assert.ok(f.teleports>0);
 const D={x:100+side.x*1.6,z:200+side.z*1.6};
 const deep=actor(0,0,0,D);rig.walls(deep);assert.ok(Math.abs(deep.pos.x-side.x*1.6)<1e-8);assert.ok(Math.abs(deep.pos.z-side.z*1.6)<1e-8);
 const deck=actor(0,5,0);rig.walls(deck);assert.equal(deck.pos.x,0);assert.equal(deck.pos.z,0);
 const player=Object.assign(actor(0,0,0),{isPlayer:true});rig.walls(player);assert.equal(player.pos.x,0);
 const housed=Object.assign(actor(0,0,0),{housed:true});rig.walls(housed);assert.equal(housed.pos.x,0);
});
