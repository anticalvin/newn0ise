import assert from 'node:assert/strict';
import * as THREE from 'three';
import {suite} from '../projects/templates/open-world/penthouse.js';
const w={tiles:new Map([['-2_4',{hf:{at:()=>0},data:{buildings:[{id:1125233758,parts:[{id:1420022504,p:[1,2,3,4,5,6],h:100}]}]}}]]),origin:{x:-1000,z:4000}};
const h=suite(w); const s=Math.sin(h.angle),c=Math.cos(h.angle);
const world=(u,v)=>({x:h.x+c*u+s*v,z:h.z-s*u+c*v});
const local=({x,z})=>[(x-h.x)*c-(z-h.z)*s,(x-h.x)*s+(z-h.z)*c];
const clear=(a,b,u,v)=>{w.walker={...world(a,b),y:h.y};return local(h.resolve(...Object.values(world(u,v))));};
const step=.1,key=(u,v)=>Math.round(u/step)+','+Math.round(v/step),todo=[[0,-6.2]],seen=new Set([key(...todo[0])]); 
while(todo.length){
  const [a,b]=todo.pop();
  for(const [i,j] of [[step,0],[-step,0],[0,step],[0,-step]]){
    const u=a+i,v=b+j,k=key(u,v);
    if(seen.has(k))continue;
    const [x,z]=clear(a,b,u,v);
    if(Math.hypot(x-u,z-v)>.04)continue;
    seen.add(k);todo.push([u,v]);assert.ok(seen.size<90000);
  }
}
const targets=[['fridge',-5,-6.2,1.1],['wardrobe',2.9,-6.6,.85],['bed',5.27,-3.3,1.4],['desk',5.45,2.2,1.1],['couch',-2.85,1,1],['shelf',3.05,1.25,1],['basin',4.5,-.2,.8],['shower',5,-1.2,.72],['braai',6,5.6,1],['music',.4,2.2,.8],['lift',0,-6.9,.85],['west gallery',-7.45,3.8,.38],['east gallery',7.45,1.95,.38],['front terrace',0,6.5,.38],['pool centre',0,15,.38],['pool near',0,12.8,.38],['pantry',-2.30,-6.18,.68],['training bag',-5.35,12.90,.24],['left garden',-5.2,13.5,.40],['right garden',5.2,13.5,.40]];
const reach=(u,v,r)=>[...seen].some(k=>{const [a,b]=k.split(',').map(n=>+n*step);return Math.hypot(a-u,b-v)<r});
const rows=targets.map(([n,u,v,r])=>({name:n,reachable:reach(u,v,r)})); console.log(rows,seen.size);
for(const x of [-6,-3,0,3,6]){const [a,b]=clear(x,7.51,x,7.85);assert.ok(Math.abs(a-x)<.02&&Math.abs(b-7.85)<.02,'broad terrace movement blocked or snapped');}
assert.ok(rows.every(x=>x.reachable),JSON.stringify(rows.filter(x=>!x.reachable)));
const glazing=h.group.getObjectByName('Suite clear glazing');assert.ok(glazing.material.transparent && glazing.material.opacity<.15);
for(const m of h.group.children.filter(m=>m.isMesh)){const g=m.geometry;assert.ok(g.attributes.position.array.every(Number.isFinite));assert.ok(g.index?.array.every(i=>i>=0&&i<g.attributes.position.count));}
// Inspect geometry in suite-local space, so these rays test actual visible mesh
// placement instead of merely testing the collision list.
h.group.position.set(0,0,0);h.group.rotation.set(0,0,0);h.group.updateMatrixWorld(true);
const opaque=h.group.children.filter(o=>o.isMesh&&o.name.startsWith('Suite ')&&!o.material.transparent);
const ray=(a,b,objects)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),D=B.clone().sub(A);const r=new THREE.Raycaster(A,D.clone().normalize(),0,D.length());return r.intersectObjects(objects,false);};
for(const yy of [1.0,1.65,2.10]){
  for(const [n,A,B] of [
    ['front', [0,yy,4.35],[0,yy,5.42]], ['west gallery',[-6.2,yy,3.75],[-7.0,yy,3.75]],
    ['east gallery',[6.2,yy,2.0],[7.0,yy,2.0]], ['bathroom',[3.15,yy,-1.18],[3.85,yy,-1.18]],
  ]){assert.equal(ray(A,B,opaque).length,0,n+' has visible solid geometry in the clear doorway at y='+yy); assert.equal(ray(A,B,[glazing]).length,0,n+' has a glazing leaf across its opening');}
}
for(const z of [.46,1.51,2.56]){
  const A=[-6.18,2.17,z],B=[-7.02,2.17,z];
  assert.equal(ray(A,B,opaque).length,0,'window has art or opaque furniture in sightline at '+z);
  assert.ok(ray(A,B,[glazing]).length>0,'window glazing missing at '+z);
}
console.log('PASS geometry, access, guardrails, four genuine clear portals at three heights, three original art-window sightlines');h.dispose();
