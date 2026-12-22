import test from 'node:test';
import assert from 'node:assert/strict';
import {planDetailPng,flipPngRows} from '../src/detail-png.js';

const caps={maxWidth:8192,maxHeight:8192,sampleCounts:[4,2],transmissionSamples:4};
const plan=(width,height,extra)=>planDetailPng({...caps,width,height,...extra});
const checked=(width,height,extra)=>{
  const p=plan(width,height,extra);
  assert.ok(p);
  assert.ok(p.width>=width&&p.height>=height);
  assert.ok(Math.abs(p.width/p.height-width/height)<.002);
  assert.ok(p.estimatedBytes<=p.budget);
  return p;
};
test('detail is real native width/height, independent of viewport DPR',()=>{
  const a=checked(960,540),b=checked(1280,720);
  assert.equal(a.width,3072);
  assert.equal(a.height,1728);
  assert.deepEqual(a,b);
  assert.ok(Math.max(a.width,a.height)*a.transmissionScale<=1280);
});
test('glass and AA are constrained independently and budgets bound square/portrait output',()=>{
  const square=checked(848,848);
  const phone=checked(390,650,{small:true});
  for(const p of [square,phone]){
    assert.ok(p.samples===0||p.samples===2||p.samples===4);
    assert.ok(p.estimatedBytes>0);
  }
  assert.ok(Math.max(phone.width,phone.height)<=2048);
  assert.ok(phone.height*phone.transmissionScale<=768);
  assert.ok(phone.budget<square.budget);
  assert.equal(plan(700,400,{sampleCounts:[]}).samples,0);
  const wide=checked(900,252);
  assert.ok(wide.samples>0,'use hardware-supported MSAA when it fits instead of always disabling it');
});
test('hardware dimensions and already-maxed devices do not silently scale down',()=>{
  const limited=checked(850,500,{maxWidth:2048,maxHeight:1100});
  assert.ok(limited.width<=2048&&limited.height<=1100);
  assert.equal(plan(1800,960,{maxWidth:1800,maxHeight:990}),null);
  assert.equal(plan(0,10),null);
});
test('RGBA readback flips exactly once, including odd-height centre row',()=>{
  const source=new Uint8Array([1,2,3,255,4,5,6,255,7,8,9,255]);
  assert.equal(flipPngRows(source,1,3),source);
  assert.deepEqual([...source],[7,8,9,255,4,5,6,255,1,2,3,255]);
});
