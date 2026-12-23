import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBasketball,HOOP} from '../src/room/basketball.js';
for(const hz of [20,60,120]){
  const scene=new THREE.Scene(),events=[],b=createBasketball(scene,{onBounce:type=>events.push(type)});
  assert.equal(b.root.children.length>6,true);
  assert.ok(b.shoot({power:.6}));
  assert.equal(b.shoot(),false,'only one in flight');
  const advance=t=>{for(let i=0;i<Math.round(t*hz);i++)b.tick(1/hz)};
  advance(.2);assert.equal(b.score,0);
  advance(1.1);assert.equal(b.score,1,'a timed centered shot should go through');
  advance(7);assert.equal(b.score,1);assert.equal(b.active,false);assert.ok(events.includes('floor'));
  assert.ok(b.shoot({aimX:.36,power:.6}));advance(1.3);assert.equal(b.score,1,'bad aim must miss');
  advance(7);const before=events.length;assert.ok(b.shoot({aimX:.12,power:.6}));advance(1.4);assert.ok(events.slice(before).includes('rim')&&events.slice(before).includes('backboard'));assert.equal(b.score,1);advance(7);assert.ok(b.shoot({power:.25}));advance(7);assert.equal(b.score,1,'underpowered shots miss');
  const pose=b.viewPose(),ray=new THREE.Ray(pose.pos,new THREE.Vector3(HOOP.x,HOOP.y,HOOP.z).sub(pose.pos).normalize());
  assert.ok(b.shootRay(ray,.6));advance(1.3);assert.equal(b.score,2);
  b.reset();assert.equal(b.active,false);assert.equal(b.score,0);assert.equal(b.attempts,0);
  console.log('basketball real ballistic score/miss/retry',hz,events);
}
