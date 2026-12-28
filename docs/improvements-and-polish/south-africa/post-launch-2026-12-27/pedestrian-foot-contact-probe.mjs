import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const folder=resolve(process.env.N0ISE_SOURCE||'3d-detail-phase10'), load=f=>import(pathToFileURL(resolve(folder,f)));
const [{Walker},{boxPush},{Character},THREE]=await Promise.all([load('projects/templates/open-world/walker.js'),load('projects/templates/open-world/solid.js'),load('src/core/character.js'),load('node_modules/three/build/three.module.js')]);
const wall={c:[0,.8,.12],h:[4,.8,.12],q:[0,0,0,1]};
// Flat, synthetic wall with front plane z=0. Native boxPush is used exactly as a normal solid collider.
// Colliders resolve the root, but are not passed to the native Character gait.
function simulate({fps,run,wallOn=true,stationary=false,phase=0}){
 const w=new Walker(),ch=new Character({}, {motion:false,clips:false});w.z=stationary?-.38:-3-phase;w.x=0;
 let frames=0,crossFrames=0,max=0,rootMin=Infinity,rootInside=0,crossVertexMax=0,postStop=0,worst=null,shoeMax=0,shinMax=0,thighMax=0;
 const terrain=()=>0;
 const env={groundAt:terrain,resolve(x,z,r){const hit=wallOn?boxPush(x,z,r,wall,w.y):null;return hit?{...hit,moved:true}:{x,z,moved:false};}};
 const p=new THREE.Vector3();
 for(let i=0;i<fps*5;i++){
   w.update(1/fps,0,stationary?0:1,run,false,env);
   ch.root.position.set(w.x,w.y,w.z);ch.root.rotation.y=w.yaw;
   ch.update(1/fps,{speed:w.speed,vf:w.speed,vs:0,onGround:w.onGround,vy:w.vy,depth:0,leanF:w.leanF,leanR:w.leanR,stance:0,act:null,actT:0,landT:w.landT,ground:terrain});
   ch.root.updateMatrixWorld(true);
   rootMin=Math.min(rootMin,-w.z);
   if(wallOn&&w.z>-.3799)rootInside++;
   if(w.z<-.95||w.z>0.25)continue;
   frames++;let frameMax=0,n=0;
   for(const leg of [ch.legL,ch.legR])leg.up.traverse(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let j=0;j<a.count;j++){
        p.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);
        if(Math.abs(p.x)<4&&p.y>0&&p.y<1.6&&p.z>0){frameMax=Math.max(frameMax,p.z);n++;if(o.parent===leg.end)shoeMax=Math.max(shoeMax,p.z);else if(o.parent===leg.lo)shinMax=Math.max(shinMax,p.z);else if(o.parent===leg.up)thighMax=Math.max(thighMax,p.z);}
      }
   });
   if(n){crossFrames++;crossVertexMax=Math.max(crossVertexMax,n);if(w.speed<.01)postStop++;}
   if(frameMax>max){max=frameMax;worst={t:i/fps,rootZ:w.z,speed:w.speed,vertices:n};}
 }
 return {fps,run,wallOn,stationary,phase,frames,crossFrames,max:+max.toFixed(5),rootMin:+rootMin.toFixed(5),rootInside,crossVertexMax,postStop,worst,shoeMax:+shoeMax.toFixed(5),shinMax:+shinMax.toFixed(5),thighMax:+thighMax.toFixed(5),endZ:+w.z.toFixed(5)};
}
const results=[];
for(const fps of [30,60,120])for(const run of [false,true])for(const phase of [0,.17,.33])results.push(simulate({fps,run,phase}));
const controls=[30,60,120].flatMap(fps=>[simulate({fps,run:false,stationary:true}),simulate({fps,run:false,wallOn:false})]);
console.log(JSON.stringify({cases:results,controls},null,2));
const confirmed=results.filter(a=>a.wallOn&&a.crossFrames>0&&a.rootInside===0);
assert(confirmed.length>0,'expected a collision-safe root plus visible leg penetration in at least one phase');

assert(results.every(a=>a.rootInside===0));
assert(controls.filter(a=>a.stationary).every(a=>a.crossFrames===0));
assert(controls.filter(a=>!a.wallOn).every(a=>a.endZ>3));
assert(confirmed.some(a=>a.postStop>0));
