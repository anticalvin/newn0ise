import test from 'node:test';import assert from 'node:assert/strict';import {walkAcceleration,contactTravel} from '../src/core/locomotion.js';import {walkEye,WalkView} from '../src/core/walk-view.js';import * as THREE from 'three';
test('Blank acceleration, braking and supported contact travel remain bounded',()=>{
 for(const hz of [30,60,120]){let v=0;const dt=1/hz;for(let i=0;i<hz;i++)v+=Math.min(3.6-v,walkAcceleration(26,true,v,6.2,false)*dt);assert.equal(v,3.6);for(let i=0;i<hz;i++)v=Math.max(0,v-walkAcceleration(30,false,v,6.2,false)*dt);assert.equal(v,0);}
 assert.deepEqual(contactTravel({x:1,z:2},{x:1,z:2},1/60),{x:0,z:0,speed:0});
 const ride=contactTravel({x:1,z:2},{x:1.1,z:2},.1,{x:1,z:0});assert.ok(ride.speed<1e-8);
});
test('interpolated eye respects stance, scale, teleport and rate',()=>{
 for(const hz of [30,60,120]){const s={},dt=1/hz;let y=walkEye(s,{base:0,dt,scale:1,reduced:true});assert.equal(y,1.57);for(let i=0;i<hz;i++)y=walkEye(s,{base:.18,dt,scale:1,reduced:true});assert.ok(Math.abs(y-1.75)<1e-5);y=walkEye(s,{base:.18,dt,scale:1,low:true,reduced:true});assert.ok(y<=1.01+1e-8);assert.equal(walkEye(s,{base:8,dt,scale:1.3,reduced:true}),8+1.57*1.3);}
});
test('only exact Builder lower garment slots draw, all original masks restored',()=>{
 const root=new THREE.Group(),model=new THREE.Group(),a=new THREE.Mesh(),head=new THREE.Mesh(),shoe=new THREE.Mesh();root.add(model);model.add(a,head,shoe);a.name='jeans01';head.name='head';shoe.name='shoes01';a.userData.kind=shoe.userData.kind='clothes';head.layers.set(4);
 const p={root,modelAsset:'builder',builderT:{look:{bottom:{style:'jeans01'},shoes:{style:'shoes01'}}},character:{model:{group:model}}},v=new WalkView({player:p});v.lowerBody(p);assert.equal(v.visible,2);assert.equal(head.layers.mask,0);assert.equal(a.layers.mask,1);v.restore();assert.equal(head.layers.mask,16);assert.equal(shoe.layers.mask,1);
 p.builderT.look.suit={style:'fullbody'};v.lowerBody(p);assert.equal(v.visible,0);assert.equal(root.visible,false);
});
