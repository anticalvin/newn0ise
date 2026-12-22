import test from 'node:test';import assert from 'node:assert/strict';
import {spinPlan,spinPosition,muxSpin,webpFrame} from '../src/turntable-video.js';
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
