import test from 'node:test';import assert from 'node:assert/strict';
import {spinPlan,spinPosition,fitSpinPose,muxSpin,webpFrame} from '../src/turntable-video.js';
const plan=spinPlan({width:1500,height:1000,edge:640,seconds:2,fps:12});
test('bounded native aspect, even dimensions, exact frame count',()=>{
 assert.deepEqual(plan,{width:640,height:426,seconds:2,fps:12,frames:24});
 for(const args of [{width:0},{height:Infinity},{seconds:120},{fps:0},{edge:8000}])
 assert.throws(()=>spinPlan({width:50,height:80,edge:640,seconds:4,fps:24,...args}));
});
test('one orbit about the existing focus, no duplicate endpoint',()=>{
 const p=[4,2,-2],t=[1,0,-2],P=i=>spinPosition(p,t,i,24);
 assert.deepEqual(P(0),p);assert.deepEqual(P(12),[-2,2,-2.0000000000000004]);assert.notDeepEqual(P(23),P(0));
 for(let i=0;i<24;i++){let [x,y,z]=P(i);assert.equal(y,2);assert.ok(Math.abs(Math.hypot(x-t[0],z-t[2])-3)<1e-10);}
 assert.ok(Math.abs(P(24)[2]-p[2])<1e-10);
});
test('reject empty/partial packet or incompatible native WebP encoder',async()=>{
 assert.throws(()=>muxSpin(plan,[]));await assert.rejects(webpFrame({toBlob:done=>done(new Blob(['png'],{type:'image/png'}))}));
});

test('a tall, offset subject stays inside the safe frame at every angle of a 9:16 orbit',()=>{
  const aspect=9/16,plan=spinPlan({width:1600,height:900,edge:1920,seconds:6,fps:24,format:'portrait'});
  assert.deepEqual([plan.width,plan.height,plan.frames],[1080,1920,144]);
  const points=[[7,-1,3],[7,3,2],[10,-1,4],[9,1,8]],p0={p:[2,3,4],t:[0,1,0],near:.05,far:200,fov:36,zoom:1.2};
  const pose=fitSpinPose(p0,points,aspect);assert.notDeepEqual(pose.p,p0.p);
  for(let i=0;i<360;i++){const p=spinPosition(pose.p,pose.t,i,360),d=p.map((x,k)=>x-pose.t[k]),len=Math.hypot(...d),z=d.map(n=>n/len),hz=Math.hypot(z[0],z[2]),right=[z[2]/hz,0,-z[0]/hz],up=[-z[0]*z[1]/hz,hz,-z[2]*z[1]/hz];
    const dot=(a,b)=>a.reduce((n,v,k)=>n+v*b[k],0),tv=Math.tan(pose.fov*Math.PI/360)/pose.zoom;
    for(const q of points){const r=q.map((x,k)=>x-p[k]),depth=-dot(r,z);assert.ok(depth>=pose.near&&depth<=pose.far);
      assert.ok(Math.abs(dot(r,right)/(depth*tv*aspect))<=.890001);assert.ok(Math.abs(dot(r,up)/(depth*tv))<=.890001);}
  }
});