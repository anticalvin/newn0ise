// Camera math plus the actual Room simulation. No rendering capability required.
import assert from 'node:assert/strict';
import {Scene,Vector3,PerspectiveCamera} from 'three';
import {createSkate} from '../src/room/skate.js';
import {damp,wrapAngle,clearBoom,createSkateCamera} from '../src/room/skate-camera.js';
let single=damp(0,0,1,8,.5),multi=[0,0];
for(let i=0;i<30;i++)multi=damp(...multi,1,8,1/60);
assert.ok(Math.abs(single[0]-multi[0])<1e-12 && Math.abs(single[1]-multi[1])<1e-12);
assert.ok(Math.abs(wrapAngle(-Math.PI+.03-(Math.PI-.03))-.06)<1e-9);
const floor=(x,z,y)=>0;
const clipped=clearBoom([0,.060,0],[.32,.12,0],floor,(x,z,y,r)=>x>.125-r);
assert.ok(clipped[0]<.125 && clipped[0]>.01,'swept boom retracts before solid obstacle');
const ctx=new Proxy({},{get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const room=createSkate(new Scene(),{}),target=new Vector3();
assert.equal(room.cameraBlocked(2.15,.1,.3),false,'open beneath tabletop');
assert.equal(room.cameraBlocked(2.15,.1,.62),true,'tabletop solid');
assert.equal(room.cameraBlocked(-2.5,.5,.3),true,'bed side solid');
assert.equal(room.cameraBlocked(-2.5,.5,.8),false,'above bed clear');
assert.equal(room.cameraBlocked(0,0,.012),true,'floor near-plane margin');
for(const aspect of [390/844,1.78])for(const hz of [20,60,120]){
  const follow=createSkateCamera(); let worst=0,velocity=0,last=null,collision=0;
  for(const mode of ['park','mega','free']){
    room.reset(mode);follow.reset();last=null;
    const lens=new PerspectiveCamera(60,aspect,.008,30);
    for(let i=0;i<3*hz;i++){
      room.update(1/hz,{push:mode==='mega'?0:1,steer:mode==='free'?Math.sin(i/hz*2)*.4:0});
      room.cameraTarget(target);const v=follow.update(1/hz,{target:target.toArray(),heading:room.camHeading(),speed:room.speed,inAir:room.inAir,crouch:room.P.crouch,aspect,surface:(x,z,y)=>room.surface(x,z,y),blocked:room.cameraBlocked?.bind(room)});
      assert.ok(v.position.concat(v.look).every(Number.isFinite));
      assert.ok(v.position[1]>=.035 && Math.abs(v.position[0])<=2.90001 && v.position[2]>=-2.42001 && v.position[2]<=1.90001);
      lens.position.fromArray(v.position);lens.lookAt(...v.look);lens.fov=v.fov;lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
      const cam=v.position;const h=room.surface(cam[0],cam[2],cam[1]+.040);
      if(h>cam[1]-.034||room.cameraBlocked(...[cam[0],cam[2],cam[1]]))collision++;
      const p=target.clone().add(new Vector3(0,.045,0)).project(lens);
      if(p.z<1 && p.z>-1){worst=Math.max(worst,Math.abs(p.x),Math.abs(p.y));}
      if(last)velocity=Math.max(velocity,new Vector3(...v.position).distanceTo(last)*hz);
      last=new Vector3(...v.position);
    }
  }
  assert.equal(collision,0,'camera touches terrain');
  assert.ok(velocity<4,'unexpected camera snap '+[aspect,hz,velocity]);
  assert.ok(worst<.65,'rider anchor left viewport '+[aspect,hz,worst]);
  console.log('camera actual simulation',aspect.toFixed(2),hz,'max rider screen displacement',worst.toFixed(3),'max camera speed',velocity.toFixed(3));
}
