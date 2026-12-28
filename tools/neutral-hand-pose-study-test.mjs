import assert from 'node:assert/strict';
import test from 'node:test';
import {ordinaryPhonePose,ordinaryPhonePoseGrid,articulatedOrdinaryPhonePoseGrid,measuredMarkerLengthChange} from './neutral-hand-pose-study.mjs';
import {GRIP} from '../src/core/phone/grip.js';
test('zero candidate reproduces source target values',()=>{
  assert.deepEqual(ordinaryPhonePose().pose,GRIP);
});
test('chain perturbation changes only the authored ordinary phone index and thumb directions',()=>{
  const before=JSON.stringify(GRIP),r=ordinaryPhonePose({indexRear_deg:12,thumb_deg:9,thumbDirection:'diagonal'});
  assert.notDeepEqual(r.pose.fingers[2],GRIP.fingers[2]);assert.notDeepEqual(r.pose.thumb,GRIP.thumb);
  for(const id of [3,4,5])assert.deepEqual(r.pose.fingers[id],GRIP.fingers[id]);
  for(const k of ['knuckle','aim','palm','fore'])assert.deepEqual(r.pose[k],GRIP[k]);
  assert.equal(JSON.stringify(GRIP),before);
  assert.ok(r.authoring.maxRelativeSegmentAngleChange_deg<1e-8);
  assert.ok(r.authoring.maxDirectionChange_deg<=12+1e-8);
});
test('bounded 111 unique nonzero candidates preserve source chain angles',()=>{
  const grid=ordinaryPhonePoseGrid();
  assert.equal(grid.length,111);assert.equal(new Set(grid.map(x=>JSON.stringify(x.authoring))).size,111);
  for(const x of grid){assert.ok(x.authoring.maxRelativeSegmentAngleChange_deg<1e-8);assert.ok(x.authoring.maxDirectionChange_deg<=18+1e-8);}
});
test('invalid or excessive authoring angles rejected',()=>{
  for(const input of [{indexRear_deg:20},{thumb_deg:30},{thumb_deg:NaN},{thumbDirection:'unknown'}])assert.throws(()=>ordinaryPhonePose(input),/Outside bounded/);
});
test('rounded marker length difference is measured without claiming exact physical contact',()=>{
  const a={1:[[0,0,0],[1,0,0],[2,0,0],[3,0,0]]},b={1:[[0,0,0],[0,1,0],[0,2,0],[0,3.001,0]]};
  const r=measuredMarkerLengthChange(a,b);assert.equal(r.compared,3);assert.ok(Math.abs(r.maximumAbsoluteDifference_m-.001)<1e-9);
});

test('90 bounded articulated variants preserve distal relative bend, leave palm and other fingers unchanged',()=>{
  const g=articulatedOrdinaryPhonePoseGrid();assert.equal(g.length,90);
  for(const x of g){
    assert.ok(x.authoring.indexDistalAngleChange_deg<1e-8);
    assert.ok(x.authoring.maxRelativeSegmentAngleChange_deg<=18+1e-8);
    assert.ok(x.authoring.maxDirectionChange_deg<=18+1e-8);
    for(const id of [3,4,5])assert.deepEqual(x.pose.fingers[id],GRIP.fingers[id]);assert.deepEqual(x.pose.palm,GRIP.palm);
  }
});
