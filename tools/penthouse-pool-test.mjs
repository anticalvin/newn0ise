// Portable native regression: copy this file to tools/ and run node --test tools/penthouse-pool-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { garden,water,overflow } from '../projects/templates/open-world/suite-garden.js';
import { POOL,ROOF,onRoof,roofFloor,inPool } from '../projects/templates/open-world/homeplan.js';
import { Walker } from '../projects/templates/open-world/walker.js';
import {createHash} from 'node:crypto';
function geom(detailProps=false) {
 const batches=[[],[],[],[],[]],boxes=[];
 const add=(geo,col,x,y,z,batch=0)=>{
  if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
  geo.translate(x,y,z);
  for(const a of ['position','normal','uv']){assert.ok(geo.attributes[a],a);assert.ok(geo.attributes[a].array.every(Number.isFinite),a);}
  const rgb=new THREE.Color(col),colors=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));batches[batch].push(geo);
 };
 const box=(X,Y,Z,w,h,d,c,solid=false,batch=0)=>{assert.ok(w>0&&h>0&&d>0,`${X} ${Y} ${Z} ${w} ${h} ${d}`);boxes.push({X,Y,Z,w,h,d,c,batch});add(new THREE.BoxGeometry(w,h,d),c,X,Y+h/2,Z,batch);};
 const pot=(X,Y,Z,r,h,c)=>add(new THREE.CylinderGeometry(r,r*.76,h,12),c,X,Y+h/2,Z);
 garden({box,pot,add,detailProps});
 const group=new THREE.Group(),sha=createHash('sha256');let tris=0,verts=0;
 for(const b of batches){if(!b.length)continue;const g=mergeGeometries(b);for(const a of ['position','normal','uv','color'])sha.update(Buffer.from(g.attributes[a].array.buffer));sha.update(Buffer.from(g.index.array.buffer));tris+=g.index.count/3;verts+=g.attributes.position.count;const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial());group.add(m);for(const o of b)o.dispose();}
 group.updateMatrixWorld(true);return {group,boxes,tris,verts,digest:sha.digest('hex')};
}
test('garden geometry is finite, deterministic, supported and agrees with pool/step plan',()=>{
const a=geom(),b=geom();assert.equal(a.digest,b.digest);const detailed=geom(true);
const box3=new THREE.Box3().setFromObject(a.group);assert.ok(box3.min.x>=-11&&box3.max.x<=11&&box3.min.z>=-21.0&&box3.max.z<=21.1, 'roof supports exact geometry: '+JSON.stringify(box3));
assert.ok(a.tris<350000,'garden triangles '+a.tris);assert.ok(detailed.tris<a.tris);
const ray=new THREE.Raycaster(),probe=(x,z)=>{ray.set(new THREE.Vector3(x,5,z),new THREE.Vector3(0,-1,0));return ray.intersectObject(a.group,true)[0]?.point.y??null;};
const row=[];
for(const [x,z] of [[0,8.15],[0,8.5],[0,8.85],[.15,9.45],[.45,11.2],[0,12.15],[0,12.42],[.4,12.78],[.2,13.2],[-.9,16.55],[8,13.0],[-8,13.0]]){
 const visual=probe(x,z),floor=roofFloor(x,z);assert.ok(visual!==null&&Math.abs(visual-floor)<.014,`ray ${x},${z}: ${visual} != ${floor}`);row.push([x,z,visual,floor]);
}
for(const q of [a,b,detailed])q.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
});
test('surface bounds agree with actual submerged basin',()=>{
for(const [x,z] of [[0,12.26],[2,13.15],[3.92,18.09]])assert.equal(inPool(x,z),true);
for(const [x,z] of [[0,12.24],[0,18.11],[4.01,13]])assert.equal(inPool(x,z),false);
});
const go=(start,push,hz,seconds)=>{
 const w=new Walker(),base=125;Object.assign(w,{x:start[0],z:start[1],y:base+roofFloor(...start),yaw:push>0?0:Math.PI});
 const world={resolve:(x,z)=>{const p=onRoof(x,z);return {x:p[0],z:p[1],moved:Math.hypot(p[0]-x,p[1]-z)>1e-6}},groundAt:(x,z)=>base+roofFloor(x,z),waterAt:(x,z)=>inPool(x,z)?base+POOL.water:null};
 let swam=false,minY=Infinity,maxY=-Infinity;
 for(let i=0;i<seconds*hz;i++){w.update(1/hz,0,push,false,false,world);swam||=w.swimming;minY=Math.min(minY,w.y);maxY=Math.max(maxY,w.y);}
 return {end:[w.x,w.z,w.y-base],swam,swimming:w.swimming,minY:minY-base,maxY:maxY-base};
};
test('native Walker goes up the exact five treads, swims and exits at 30/60/120 Hz',()=>{
const path=[];
for(const hz of [30,60,120]){
 const enter=go([0,8.05],1,hz,6.1);assert.ok(enter.swam&&enter.swimming&&enter.end[1]>12.5,'enter '+JSON.stringify({hz,enter}));
 const exit=go([0,14.1],-1,hz,5.9);assert.ok(exit.swam&&!exit.swimming&&exit.end[1]<8.8,'exit '+JSON.stringify({hz,exit}));path.push({hz,enter,exit});
}
});
test('water plane and bounded uniforms read the same plan/daylight inputs',()=>{
const wet=water({dark:.3,a:{shared:{uTime:{value:20}},weather:{rain:.2},env:{lightDir:new THREE.Vector3(.3,.8,-.4)}}});wet.geometry.computeBoundingBox();const bb=wet.geometry.boundingBox;assert.ok(Math.abs(bb.min.x+POOL.half)<1e-7&&Math.abs(bb.max.x-POOL.half)<1e-7&&Math.abs(bb.max.z-(POOL.far-POOL.near)/2)<1e-7);wet.onBeforeRender();assert.equal(wet.material.uniforms.uN.value,.3);assert.equal(wet.material.uniforms.uT.value,20);assert.equal(wet.material.uniforms.uRain.value,.2);assert.ok(wet.material.transparent&&!wet.material.depthWrite);
const fall=overflow({dark:.45,a:{shared:{uTime:{value:15}}}});fall.onBeforeRender();assert.equal(fall.name,'Infinity overflow sheet');assert.equal(fall.material.uniforms.uT.value,15);assert.equal(fall.material.uniforms.uN.value,.45);assert(fall.material.transparent&&!fall.material.depthWrite);assert(fall.position.z>POOL.far&&fall.position.z<POOL.troughFar);fall.geometry.dispose();fall.material.dispose();
wet.geometry.dispose();wet.material.dispose();
});
test('guarded roof still allows walking around and into the pool',()=>{
const seen=(start)=>{
 const q=[start],s=new Set([start.map(x=>Math.round(x*10)).join(',')]);
 while(q.length){const [a,b]=q.pop();for(const [i,j] of [[.1,0],[-.1,0],[0,.1],[0,-.1]]){const n=[a+i,b+j],p=onRoof(...n),key=n.map(x=>Math.round(x*10)).join(',');if(Math.hypot(p[0]-n[0],p[1]-n[1])>.04||s.has(key))continue;s.add(key);q.push(n);}assert.ok(s.size<50000);}
 return (u,v,r)=>[...s].some(k=>{const [x,z]=k.split(',').map(x=>+x/10);return Math.hypot(x-u,z-v)<r;});
};const r=seen([0,7.8]);for(const [x,z] of [[8,13],[-8,13],[0,15.75],[0,13],[3.5,14.5],[6.5,13.97],[-8.1,13.97]])assert.ok(r(x,z,.25));
assert.ok(!r(5,19,.25)&&!r(9.7,13,.25));
});

test('no invisible fence at flush side coping; broad approach and protected spill lip',()=>{
  const base=125,world={resolve:(x,z)=>{const p=onRoof(x,z);return {x:p[0],z:p[1],moved:Math.hypot(p[0]-x,p[1]-z)>1e-6}},groundAt:(x,z)=>base+roofFloor(x,z),waterAt:(x,z)=>inPool(x,z)?base+POOL.water:null};
  for(const s of [-1,1])for(const hz of [30,60,120]){
    const w=new Walker();Object.assign(w,{x:s*5.45,z:13.5,y:base+ROOF.deck,yaw:-s*Math.PI/2});
    let swam=false;for(let i=0;i<2*hz;i++){w.update(1/hz,-s,0,false,false,world);swam ||= w.swimming;}
    assert(swam&&w.swimming&&Math.abs(w.x)<POOL.half,JSON.stringify({hz,s,x:w.x,swam}));
  }
  for(const u of [-7.5,0,7.5])assert.deepEqual(onRoof(u,8.50),[u,8.50]);
  assert.deepEqual(onRoof(0,30),[0,POOL.far-.3]);
  assert(Math.abs(roofFloor(POOL.half+.08,15)-ROOF.deck)<1e-8);
  // Every CLI slot is supported by the same height plan and has a matching
  // collision record. No old raised pool or unbounded waterfall destination.
  for(const key of ['loungers','tables','lanterns','planters','olives','palms'])for(const [x,z] of ROOF[key]){
    assert.equal(roofFloor(x,z),ROOF.deck,key);assert(ROOF.solid.some(s=>s[0]===x&&s[1]===z),key);
  }
});
