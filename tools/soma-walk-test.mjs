import assert from 'node:assert/strict';
import { Group } from 'three';
import { Gait, BLOCK_LEG } from '../src/core/soma/gait.js';

// Default W speed is 3.6 m/s. Running used to start at 2.8 and lift both feet.
for (const hz of [24, 60, 120]) for (const speed of [1.4, 3.6]) {
  const root=new Group(), gait=new Gait(), heights=[], contacts=new Set();
  gait.onStep=side=>contacts.add(side);
  for (let i=0; i<4*hz; i++) {
    root.position.z+=speed/hz;
    gait.update({root,hips:root},1/hz,{vf:speed,vs:0},BLOCK_LEG,()=>0,BLOCK_LEG.hipY);
    assert.ok(gait.f.some(f=>f.mode===0),'walking lost both contacts');
    heights.push(gait.hipY);
  }
  assert.equal(contacts.size,2,'both feet must advance');
  assert.ok(Math.max(...heights)-Math.min(...heights)<.05,'flat-ground pelvis bounce');
}
console.log('SOMA walking passed at 24, 60 and 120 Hz');
