import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {sampleRoomSurface,furnitureUV} from '../src/room/room-materials.js';

test('room surfaces are deterministic, tile-continuous, independently rough and raised',()=>{
  for(const kind of ['wall','floor','wood','fabric']){
    const sample=sampleRoomSurface(kind,.271,.379);
    assert.deepEqual(sampleRoomSurface(kind,.271,.379),sample);
    assert.deepEqual(sampleRoomSurface(kind,.271+1,.379),sample);
    assert.deepEqual(sampleRoomSurface(kind,.271,.379+1),sample);
    const seen=new Set();
    for(let i=0;i<48;i++){const p=sampleRoomSurface(kind,i/47,.379);assert.ok([p.height,p.rough,...p.color].every(v=>Number.isInteger(v)&&v>=0&&v<=255));seen.add(p.height+','+p.rough)}
    assert.ok(seen.size>5);assert.notEqual(sample.height,sample.rough);
  }
});
test('wooden floor seam is darker, lower and rougher than board interior',()=>{
  const seam=sampleRoomSurface('floor',.25,.2),board=sampleRoomSurface('floor',.25,.25);
  assert.ok(seam.color[0]<board.color[0]&&seam.height<board.height&&seam.rough>board.rough);
});
test('furniture grain is mapped in metres with long-axis orientation',()=>{
  const geo=furnitureUV(new THREE.BoxGeometry(1.8,.03,.6),1.8,.03,.6);
  const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv,top=[];
  for(let i=0;i<p.count;i++)if(n.getY(i)>.9)top.push([uv.getX(i),uv.getY(i)]);
  assert.ok(Math.abs(Math.max(...top.map(x=>x[0]))-1.5)<1e-6);
  assert.ok(Math.abs(Math.max(...top.map(x=>x[1]))-1)<1e-6);
});
