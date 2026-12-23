import assert from 'node:assert/strict';
import {Scene,Raycaster,Vector3} from 'three';
import {createSkate} from '../src/room/skate.js';
const ctx=new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const scene=new Scene(),g=createSkate(scene,{});
const S=.045,T={x:2.15/S,y:.652/S,z:.1/S};
const surf=(x,z)=>g.surface((x+T.x)*S,(z+T.z)*S,1.3)/S-T.y;
g.root.updateMatrixWorld(true);
// Sample rendered ramp along each center line and compare to contact height.
let worst=0;
for(const [x0,z0,x1,z1] of [[-8.4,7,-6,7],[0,7,-2.4,7],[-4.2,3.2,-4.2,5.7],[-4.2,10,-4.2,8.5],[-1.2,2.6,2,2.6],[9.05,-5.9,9.05,-2.8],[-5.8,-2.85,-2.8,-2.85]]){
 for(let j=1;j<20;j++){const t=j/20,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
  const ray=new Raycaster(new Vector3((T.x+x)*S,3,(T.z+z)*S),new Vector3(0,-1,0));
  const hit=ray.intersectObject(g.park,true).find(h=>h.object.geometry?.type==='PlaneGeometry');
  assert.ok(hit,'missing mesh contact');
  const error=Math.abs(hit.point.y/S-T.y-surf(x,z)); worst=Math.max(error,worst);
 }
}
assert.ok(worst<.05,'render/collision discrepancy '+worst);console.log('worst render/contact discrepancy park units',worst);
for(const hz of [20,60,120]){
 for(const [name,x,z,h] of [['west',-9,7,.15],['east',.5,7,Math.PI-.15],['north',-4.6,2.65,Math.PI/2-.15],['south',-4.6,9.85,-Math.PI/2+.15]]){
  g.reset('park');Object.assign(g.P,{x:T.x+x,z:T.z+z,y:T.y+Math.max(0,surf(x,z)),h,travel:h,vh:h,sp:6});
  let top=g.P.y-T.y,airborne=0,peakSpeed=0;
  for(let i=0;i<Math.round(.8*hz);i++){g.update(1/hz,{push:1});top=Math.max(top,g.P.y-T.y);if(g.P.air)airborne++;peakSpeed=Math.max(peakSpeed,g.P.sp);assert.ok(!g.P.bail,name+' bail');}
  console.log(name,hz,top,airborne,peakSpeed,g.P.x-T.x,g.P.z-T.z);
  assert.ok(top>=1.04&&airborne===0,name+' did not ride onto funbox at '+hz);
 }
}
