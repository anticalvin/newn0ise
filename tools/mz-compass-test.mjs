import test from 'node:test';
import assert from 'node:assert/strict';
import {compassHeading,mapFacing} from '../projects/templates/open-world/compass.js';
test('compass converts native +Z-forward yaw into region east/north bearings and wraps',()=>{
  for(const [yaw,dir,deg] of [[Math.PI,'N',0],[Math.PI/2,'E',90],[0,'S',180],[-Math.PI/2,'W',270],[3*Math.PI/4,'NE',45],[Math.PI/4,'SE',135],[-Math.PI/4,'SW',225],[-3*Math.PI/4,'NW',315],[3*Math.PI,'N',0],[-3*Math.PI,'N',0]]){const h=compassHeading(yaw);assert.equal(h.direction,dir);assert.equal(h.degrees,deg);}
  assert.equal(compassHeading(Math.PI+.001).degrees,0);
  assert.deepEqual(compassHeading(3*Math.PI/4).cardinals,['N','E']);
  assert.equal(compassHeading(NaN),null);
});
test('player heading follows actual foot or vehicle orientation, never camera/lookback',()=>{
  const w={driving:false,walker:{yaw:Math.PI},car:{yaw:Math.PI/2},a:{cam:{yaw:0}}};
  assert.equal(compassHeading(mapFacing(w)).direction,'N');
  w.a.cam.yaw=Math.PI;assert.equal(compassHeading(mapFacing(w)).direction,'N');
  w.driving=true;assert.equal(compassHeading(mapFacing(w)).direction,'E');
  w.car.yaw=-Math.PI/2;assert.equal(compassHeading(mapFacing(w)).direction,'W');
  w.driving=false;assert.equal(compassHeading(mapFacing(w)).direction,'N');
});
