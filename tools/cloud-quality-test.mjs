import test from 'node:test';
import assert from 'node:assert/strict';
import {CloudPass, cloudSampling} from '../src/core/cloudpass.js';
import {RUNGS, scaleFor} from '../src/core/governor.js';

test('full-resolution and legacy cloud sampling retain exact existing settings', () => {
  assert.deepEqual(cloudSampling(2, 1, true), {scale:2,filter:.9});
  for(const q of [.4,.5,.75,1])for(const k of [2,3])assert.deepEqual(cloudSampling(k,q,false),{scale:k,filter:.9});
});

test('photographic cloud target never compounds governor resolution below one quarter of display', () => {
  for(const pixels of [1e6,2.5e6,8.4e6,15e6])for(let r=0;r<RUNGS.length;r++){
    const q=scaleFor(r,pixels),want=RUNGS[r].shed>0?3:2,actual=cloudSampling(want,q,true);
    assert.ok(actual.scale>=1&&actual.scale<=want);
    assert.ok(q/actual.scale>=.25-1e-8);
    assert.ok(actual.filter/ (q/actual.scale)<=1.8+1e-8);
    // no higher cloud-resolution target than the same display's unshed half-size reference
    assert.ok(q/actual.scale<=.5+1e-8);
  }
});

test('actual CloudPass sizes the adaptive render target and reconstruction taps to the display', () => {
  const p=new CloudPass();
  try{
    Object.assign(p,cloudSampling(3,.5,true));p.setSize(320,200);
    assert.equal(p.rt.width,160);assert.equal(p.rt.height,100);
    assert.equal(p.rtCloth.width,160);assert.equal(p.rtCloth.height,100);
    assert.deepEqual(p.U.px.value.toArray(),[1/160,1/100]);
    assert.deepEqual(p.lay.uniforms.dot2.value.toArray(),[.45/160,.45/100]);
    Object.assign(p,cloudSampling(2,1,true));p.setSize(640,400);
    assert.equal(p.rt.width,320);assert.equal(p.rt.height,200);
    assert.deepEqual(p.lay.uniforms.dot2.value.toArray(),[.9/320,.9/200]);
  }finally{p.dispose();}
});
