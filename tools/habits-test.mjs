// What people on the pavement get up to: node tools/habits-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, doorFor, jogs, set, step } from '../projects/templates/open-world/habits.js';
const man = (o = {}) => ({ id: 'a', kind: 'ped', x: 0, z: 0, yaw: 0, speed: 1.3, hue: .3, panic: 0, ...o });
test('into a shop and out again, back to the very spot, with nobody visible while inside', () => {
  const a = man(); set(a, 'shop', 5, 2, 0, 10); let T = 0, inside = 0, last = [0, 0]; for (; T < 60 && a.trip; T += 1 / 30) { step(a, 1 / 30, T); if (a.trip) { assert.ok(Math.hypot(a.trip.x - last[0], a.trip.z - last[1]) < .06); last = [a.trip.x, a.trip.z]; } if (a.inside > T) inside++; } assert.ok(!a.trip); assert.ok(inside > 280 && inside < 320); assert.ok(Math.hypot(...last) < .1);
});
test('a fright turns them round, and a knock-down holds them where they are', () => { const a = man(); set(a, 'shop', 8, 0, 0, 10); for (let T = 0; T < 2; T += .05) step(a, .05, T); const x = a.trip.x; a.down = 5; step(a, .05, 2); assert.equal(a.trip.x, x); a.down = 0; a.panic = 99; for (let T = 2; T < 8 && a.trip; T += .05) step(a, .05, T); assert.ok(!a.trip); assert.ok(!a.inside); });
test('they get on a taxi that has stopped close by, and only then', () => { const c = { x: -3, z: 0, yaw: 0, hail: 9 }; const a = man(); assert.ok(decide(a, .45, [], [c], 0, 12)); assert.equal(a.trip.kind, 'ride'); assert.ok(!decide(man(), .45, [], [{ ...c, x: -30 }], 0, 12)); assert.ok(!decide(man({ still: {} }), .1, [], [c], 0, 12)); });
test('shops are for opening hours, and a door across the road is not theirs', () => { const d = [{ x: 4, z: 0, yaw: 0 }]; assert.ok(decide(man(), .1, d, [], 0, 12)); assert.ok(!decide(man(), .1, d, [], 0, 2)); assert.equal(doorFor([{ x: 14, z: 0 }], 0, 0), null); });
test('a few people jog, morning and evening', () => { const n = h => Array.from({ length: 1000 }, (_, i) => jogs(i / 1000, h)).filter(Boolean).length; assert.ok(n(7) > 20 && n(7) < 120); assert.equal(n(12), 0); });
import { meet, poseOf } from '../projects/templates/open-world/habits.js';
test('two who meet walk up to each other, talk face to face, and go back the way they were going', () => {
  const a = man({ id: 'a', x: 0, z: 0, yaw: 0 }), b = man({ id: 'b', x: .6, z: 5, yaw: Math.PI }); assert.ok(decide(a, .5, [], [], 0, 12, [a, b])); assert.equal(a.trip.with, b); let near = 9, spoke = 0, T = 0; for (; T < 60 && (a.trip || b.trip); T += 1 / 30) { step(a, 1 / 30, T); step(b, 1 / 30, T); if (a.trip && b.trip) { const d = Math.hypot(a.trip.x - b.trip.x, a.trip.z - b.trip.z); near = Math.min(near, d); if (poseOf(a) === 'talk' && poseOf(b) === 'talk') { spoke += 1 / 30; const at = Math.atan2(b.trip.x - a.trip.x, b.trip.z - a.trip.z); assert.ok(Math.cos(a.trip.yaw - at) > .99 && Math.cos(b.trip.yaw - at) < -.99); } } } assert.ok(near > .9 && near < 1.05, near + ''); assert.ok(spoke > 8, spoke + ''); assert.ok(!a.trip && !b.trip); assert.ok(!a.inside && !b.inside); });
test('if one runs off the other does not stand there talking to nobody', () => { const a = man({ id: 'a' }), b = man({ id: 'b', z: 5, yaw: Math.PI }); meet(a, b, 0, 40); for (let T = 0; T < 6; T += .05) { step(a, .05, T); step(b, .05, T); } a.panic = 99; let T = 6; for (; T < 20 && b.trip; T += .05) { step(a, .05, T); step(b, .05, T); } assert.ok(T < 12, T + ''); });
test('nobody stops for a stranger who is busy, going the same way or far off', () => { const go = o => decide(man(), .5, [], [], 0, 12, [man({ id: 'b', z: 5, yaw: Math.PI, ...o })]); assert.ok(go({})); assert.ok(!go({ yaw: 0 })); assert.ok(!go({ z: 20 })); assert.ok(!go({ still: {} })); assert.ok(!go({ kind: 'car' })); });
test('somebody leaving home is done at the pavement: they do not go back to the last corner of the path', () => { const a = { speed: 1, trip: { kind: 'step', x: 0, z: 0, tx: 5, tz: 5, hx: 5, hz: 5, via: [[5, 0]], yaw: 0, look: null, go: 1, stay: .1 } }; let T = 0; while (a.trip && T < 30) { step(a, .05, T); T += .05; } assert.equal(a.trip, null); assert.ok(T < 11, 'took ' + T.toFixed(1)); });

test('nobody stops for a chat, a door or a call in the road', () => { const road = x => !(x > 1 && x < 5), b = () => man({ id: 'b', x: 6, z: .5, yaw: Math.PI }), a = man({ id: 'a', x: 0, z: 0, yaw: 0 }); assert.ok(!decide(a, .5, [], [], 0, 12, [a, b()], road)); assert.ok(!a.trip); assert.ok(decide(a, .5, [], [], 0, 12, [a, b()], () => true)); assert.ok(!decide(man(), .1, [{ x: 7, z: 0, yaw: 0 }], [], 0, 12, [], road)); assert.ok(!decide(man({ x: 3 }), .95, [], [], 0, 12, [], road)); assert.ok(decide(man({ x: 0 }), .95, [], [], 0, 12, [], road)); });

import { activeConversation, chooseLabels, SHOW_DISTANCE, KEEP_DISTANCE } from '../projects/templates/open-world/conversation-label.js';
test('a topic belongs to one real reciprocal meetup, not the mutable seeds or a frame timer', () => {
  const a=man({id:'a',seed:1}), b=man({id:'b',seed:2,z:5,yaw:Math.PI}), actors=new Map([[a.id,a],[b.id,b]]);
  meet(a,b,0,20); const metadata=a.trip.conversation;
  assert.equal(metadata,b.trip.conversation); assert.ok(metadata.topic); assert.equal(activeConversation(a,0,actors),null,'walking to meetup');
  let T=0; for(;T<4;T+=.05){for(const p of [a,b]){step(p,.05,T);if(p.trip){p.x=p.trip.x;p.z=p.trip.z;}}}
  assert.equal(a.trip.go,0); assert.equal(b.trip.go,0);
  for(let i=0;i<600;i++){a.seed=i*971;b.seed=i*13;const q=activeConversation(a,T+i/60,actors);assert.equal(q.topic,metadata.topic);assert.equal(q.key,activeConversation(b,T+i/60,actors).key);}
  actors.set(b.id,{...b});assert.equal(activeConversation(a,T,actors),null,'same id recycled to another object');actors.set(b.id,b);
  b.panic=30;assert.equal(activeConversation(a,T,actors),null);b.panic=0;
  b.trip.go=-1;assert.equal(activeConversation(a,T,actors),null);b.trip.go=0;
  assert.equal(activeConversation(a,a.trip.until,actors),null,'expired');
});

test('label slots are stable while active, with a bounded show/keep distance hysteresis',()=>{
  const c=(key,distance)=>({key,distance});
  let selected=chooseLabels([], [c('a',17),c('b',19)],1);
  assert.deepEqual(selected.map(x=>x.key),['a']);
  for(const d of [SHOW_DISTANCE-0.1,SHOW_DISTANCE+0.1,KEEP_DISTANCE-0.1]){
    selected=chooseLabels(['a'],[c('b',1),c('a',d)],1);assert.equal(selected[0].key,'a');
  }
  assert.deepEqual(chooseLabels(['a'],[c('a',KEEP_DISTANCE+.1),c('b',1)],1).map(x=>x.key),['b']);
  assert.deepEqual(chooseLabels(['a'],[c('c',1)],1).map(x=>x.key),['c'],'retire ended label');
  assert.equal(chooseLabels([],Array.from({length:100},(_,i)=>c('crowd'+i,1))).length,7);
});
