import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {PracticalShadow} from '../src/core/practical-shadow.js';
import {LocalLights,streetEmitter} from '../src/core/local-lights.js';
import {buildWorld} from '../src/film/three.js';
import {resolve} from '../projects/templates/neural-net/worlds.js';import {compile} from '../src/film/film.js';
function light(x,p=100){const l=new THREE.SpotLight(0xffdd88,p,20,.6,.5,2);l.position.set(x,5,0);return l}
test('one native perspective occlusion map; stable ranking, energy and parent origin unaffected',()=>{
 const g=new THREE.Group(),a=light(-3),b=light(3),point=new THREE.PointLight(0xffffff,90000,20);g.add(a,b,point);const bank=new PracticalShadow(),eye=new THREE.Vector3(-.2,0,0);
 assert.equal(bank.update([a,b,point],eye),a);assert.ok(a.castShadow);assert.ok(!b.castShadow&&!point.castShadow);assert.equal(a.intensity,100);assert.equal(a.decay,2);assert.equal(a.shadow.mapSize.x,512);
 assert.equal(bank.update([a,b,point],eye.set(.2,0,0)),a);assert.equal(bank.update([a,b,point],eye.set(8,0,0)),b);assert.equal(a.castShadow,false);assert.equal(b.castShadow,true);
 g.position.set(100,0,200);assert.equal(bank.update([a,b],eye.set(108,0,200)),b);assert.equal(bank.update([a,b],eye.set(700,0,0)),null);assert.equal(b.castShadow,false);
});
test('actual streamed emitter bank remains six lights, shadow disabled on low/day and releases old resources',()=>{
 const g=new THREE.Group(),p=new LocalLights(g,6),eye=new THREE.Vector3(0,1.6,0);
 p.set(0,[0,6,0],[0,0,0],streetEmitter(6,1,.5));p.set(1,[4,6,0],[4,0,0],streetEmitter(6,1,.5));
 const l=p.shadows(eye,true);assert.ok(l.castShadow);let disposed=0;l.shadow.map={dispose(){disposed++}};
 p.shadows(eye,false);assert.equal(disposed,1);assert.equal(l.shadow.map,null);assert.equal(l.castShadow,false);
 p.shadows(eye,true);p.off();assert.equal(l.castShadow,false);assert.ok(p.lights.every(l=>l.intensity===0));p.dispose();assert.equal(g.children.length,0);
});
test('shared FILM world real native emitters opt into same budget; low quality disabled',()=>{
 const f={name:'spot fixture',mats:new Float32Array(),meshes:[],copies:[],lights:new Float32Array([0,5,0,50,40,30,0,-1,0,.5,.8,0,4,5,0,40,40,40,0,-1,0,-1,-1,0]),counts:{triangles:0},at:()=>null,sky:{}};
 const w=buildWorld({THREE,film:f,practicalShadows:true}),cam=new THREE.PerspectiveCamera(60,1,.1,100);cam.position.set(0,1,0);w.update(cam,600);assert.equal(w.lamps.filter(l=>l.castShadow).length,1);assert.equal(w.shadowBudget.chosen,w.lamps.find(l=>l.isSpotLight));w.practicalShadows=false;w.update(cam,600);assert.equal(w.lamps.filter(l=>l.castShadow).length,0);w.dispose();
});

test('authored Market metadata has 58 spots displaced by brighter point sources; reserve one spot near actual entry, fixed native count',()=>{const w=resolve('market'),actual=compile(w.spec()),f={...actual,mats:new Float32Array(),meshes:[],copies:[],at:()=>null};const low=buildWorld({THREE,film:f,lights:7}),hi=buildWorld({THREE,film:f,lights:7,practicalShadows:true,practicalEye:[0,1.6,31]});const cam=new THREE.PerspectiveCamera(60,1,.1,100);cam.position.set(0,1.6,31);hi.update(cam,600);assert.equal(low.lamps.filter(l=>l.isSpotLight).length,0);assert.equal(hi.lamps.length,7);assert.equal(hi.lamps.filter(l=>l.isSpotLight).length,1);assert.ok(hi.shadowBudget.chosen);assert.ok(hi.shadowBudget.chosen.position.distanceTo(cam.position)<10);low.dispose();hi.dispose();});
