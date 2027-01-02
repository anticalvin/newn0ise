import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const ctx=new Proxy({}, {get:(t,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(4*(w||x)*(h||y))}):/Gradient/.test(k)?()=>({addColorStop(){}}):()=>{},set:(t,k,v)=>(t[k]=v,true)});
globalThis.document||={createElement:()=>({getContext:()=>ctx,width:1,height:1,style:{}})};
const {Car}=await import('../projects/templates/open-world/vehicle.js');
const {Crashes,harm}=await import('../projects/templates/open-world/crash.js');
const {frontSeats,posePlayerInCar,releasePlayerCar}=await import('../projects/templates/open-world/vehicle-occupants.js');
const {Character}=await import('../src/core/character.js');const {makeShared}=await import('../src/core/glsl.js');const {cockpitView}=await import('../src/core/perspective.js');const {GROUND}=await import('../src/core/carmodel.js');
const V=(...a)=>new THREE.Vector3(...a),maxDelta=g=>{let n=0;const a=g.attributes.position.array,b=g.userData.rest;if(b)for(let i=0;i<a.length;i+=3)n=Math.max(n,Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]));return n;};
const fingerprint=o=>{const list=[];o.traverse(q=>{if(q.isMesh)list.push({g:q.geometry,p:Float32Array.from(q.geometry.attributes.position.array)});});return list;};
for(const id of ['sedan','citi','sports','taxi','truck'])test(id+' severe side impact keeps cabin floor, actual seat and wheel intact while side skin deforms',()=>{
 const c=new Car();c.setClass(id);c.root.visible=true;c.apply(0,0);const m=c.mesh.userData.model;frontSeats(m);const dims=m.dims;
 const w={group:new THREE.Group(),car:c,a:{character:new Character(makeShared(),{clips:false})},life:{rides:{on:null}}},cr=new Crashes(w);
 const S=[...fingerprint(m.seats[0]),...fingerprint(m.seats[1]),...fingerprint(m.steeringWheel),...fingerprint(m.cabinTub)];
 const seatX=m.seats[0].position.x;assert.ok(seatX>=-.4&&seatX<=-.31);
 const p=V(-dims.W/2,.62,m.seats[0].position.z),dir=V(1,0,0),hpBefore=c.power;
 for(let i=0;i<4;i++)cr.bend(c,p,dir,harm(25));
 assert.equal(c.harm.hp,0);assert.equal(c.power,.35);assert.ok(hpBefore>c.power);assert.equal(c.toe,p.z>.8?.035:0);
 for(const f of S){assert.deepEqual(f.g.attributes.position.array,f.p);assert.ok(!c.harm.skin.some(s=>s.m.geometry===f.g));}
 for(const g of m.dentMeshes)assert.ok(maxDelta(g.geometry)<=.5002);
 const door=m.doors[0].pivot;const deltas=[];door.traverse(o=>{if(o.isMesh)deltas.push(maxDelta(o.geometry));});assert.ok(Math.max(...deltas)>.035,JSON.stringify(deltas));
 c.root.updateWorldMatrix(true,true);const ray=new THREE.Raycaster();let probes=0;
 for(const x of [-.5,-.28,0,.28,.5].map(v=>v*(dims.W-.18)*.92))for(let z=dims.cabin[0]+.08;z<dims.cabin[1]-.36;z+=.15){ray.set(c.mesh.localToWorld(V(x,GROUND+dims.H,z)),V(0,-1,0));assert.ok(ray.intersectObject(m.cabinTub).length,JSON.stringify([x,z]));probes++;}
 for(let i=0;i<8;i++)posePlayerInCar(w,1/60);const h=w.a.character.hips.getWorldPosition(V()),anchor=m.seats[0].localToWorld(V(0,.13,-.02));assert.ok(h.distanceTo(anchor)<.002);assert.equal(m.seats[0].position.x,seatX);
 const cam=new THREE.PerspectiveCamera(60,1.5,.4,1000);assert.ok(cockpitView(cam,c.mesh,m,Math.PI,.15));assert.equal(cam.near,.045);const wheel=m.steeringWheel.getWorldPosition(V()).project(cam);assert.ok(wheel.y>=-1.05&&wheel.y<=1.05);
 releasePlayerCar(w);console.log(id,{probes,skin:c.harm.skin.length,damage:Math.max(...deltas),seatX});
});
