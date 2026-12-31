import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {interiorScales,interiorDiffuseBudget,windowTransmission} from '../src/core/interior-lighting.js';
import {roomLightingProfile,roomMotivatedProfile} from '../src/room/lighting-profile.js';import {registerInteriorSpot,applyInteriorSpotBudget} from '../src/core/interior-spots.js';
test('authored interior scalar leaves exterior exactly unchanged and reduces broad fill without changing source colour',()=>{
 assert.deepEqual(interiorScales(0),{hemi:1,environment:1,sun:1});assert.deepEqual(interiorScales(NaN),interiorScales(0));
 for(let a=0;a<=1;a+=.1){const p=interiorScales(a);assert.ok(p.hemi>0&&p.environment>0&&p.sun>=0&&p.sun<=1);}
 assert.equal(interiorScales(1).sun,0);assert.ok(interiorScales(.62).sun>.5);
});
test('Room has a single combined diffuse budget; closed blinds reduce daylight/spill and practicals still help',()=>{
 for(const quality of ['low','high'])for(const day of [0,1]){const base={quality,day,lamp:true,ceiling:false,skyHemi:.42+.68*day,spill:.6+2*day};
 const old=roomMotivatedProfile({...base,enabled:false,aperture:0});assert.deepEqual(old,{...roomLightingProfile(base),skyHemi:base.skyHemi,spill:base.spill});
 const open=roomMotivatedProfile({...base,aperture:1}),closed=roomMotivatedProfile({...base,aperture:0});assert.ok(open.fill+open.skyHemi<old.fill+old.skyHemi);assert.ok(closed.spill<open.spill&&closed.spill>0);assert.ok(closed.fill+closed.skyHemi>0);if(day===1)assert.ok(closed.fill+closed.skyHemi<open.fill+open.skyHemi);assert.equal(open.exposure,old.exposure);assert.ok(roomMotivatedProfile({...base,aperture:1,lamp:false}).fill<open.fill);}
});
const E={recs:new Map(),rt:new Map(),rev:1,register(id,def){this.def=def;this.id=id;}};
test('spot records create physical aimable light fixtures, bounded two-shadow cap, off and low budget',()=>{
 registerInteriorSpot(E);assert.equal(E.id,'light.spot');const params=Object.fromEntries(E.def.schema.map(f=>[f.id??f.key??f.name,f.default]));const recs=[];
 for(let i=0;i<4;i++){const r={id:'L'+i,prefab:'light.spot',parameters:{...params,color:'#ffd4a0',height:3,angle:32,tilt:30,range:12,penumbra:.35,intensity:i===3?0:42,shadow:true}};const rt=E.def.build(r);rt.object.position.x=i*3;E.recs.set(r.id,r);E.rt.set(r.id,rt);recs.push(rt);}
 const lights=recs.map(rt=>rt.object.children.find(o=>o.isSpotLight));assert.ok(lights.every(l=>l&&l.decay===2&&l.distance===12));assert.equal(lights[3].intensity,0);assert.ok(Math.abs(lights[0].target.position.z-.5)<1e-6);
 const cam=new THREE.PerspectiveCamera();cam.position.set(0,2,0);applyInteriorSpotBudget({entities:E},cam,{full:true,shadowLevel:0,compose:true});assert.deepEqual(lights.map(l=>l.castShadow),[true,true,false,false]);cam.position.set(6,2,0);applyInteriorSpotBudget({entities:E},cam,{full:true,shadowLevel:0,compose:true});assert.deepEqual(lights.map(l=>l.castShadow),[false,true,true,false]);applyInteriorSpotBudget({entities:E},cam,{full:false,shadowLevel:2,compose:false});assert.ok(lights.every(l=>!l.castShadow));recs.forEach(rt=>rt.dispose());
});
