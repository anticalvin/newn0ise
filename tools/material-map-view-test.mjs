import test from 'node:test';
import assert from 'node:assert/strict';
import {scalarMapPreview,reliefInput} from '../src/material-map-view.js';
test('packed roughness reads green and applies the actual roughness multiplier',()=>{
  const bytes=new Uint8ClampedArray([255,80,200,10,0,200,80,0]);
  assert.deepEqual([...scalarMapPreview(bytes,1,.5)],[40,40,40,255,100,100,100,255]);
});
test('metalness reads blue, gain clips and height reads red',()=>{
  assert.deepEqual([...scalarMapPreview(new Uint8ClampedArray([8,20,200,255]),2,2)],[255,255,255,255]);
  assert.deepEqual([...scalarMapPreview(new Uint8ClampedArray([8,20,200,255]),0)],[8,8,8,255]);
});
test('actual normal-map shader precedence does not advertise hidden bump as active',()=>{
  const n={},h={};
  assert.deepEqual(reliefInput({normalMap:n,bumpMap:h}),{texture:n,label:'Normal · data',hiddenHeight:true});
  assert.equal(reliefInput({bumpMap:h}).texture,h);
  assert.equal(reliefInput({}).texture,null);
});
