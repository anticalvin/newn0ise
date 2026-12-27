import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Shooter } from '../projects/templates/open-world/armed.js';
import { Brawl } from '../projects/templates/open-world/brawl.js';
import { Wits } from '../projects/templates/open-world/wits.js';
import { postAt } from '../projects/templates/open-world/chase.js';

test('a post requires a clear step from shelter to the firing position', () => {
  const yes = () => true;
  assert.equal(postAt(0, 12, 0, 0, yes, yes, yes, [], () => false), null);
  const q = postAt(0, 12, 0, 0, yes, yes, yes, [], (x,z,X) => X < x);
  assert.ok(q.px < q.x);
});

test('civilians distinguish local shelter from distant obstructions', () => {
  const w = new Wits({ groundAt: () => 0, cover: { between: () => ({t: 1}) } });
  const a = {x: 1, z: 0};
  assert.ok(w.sheltered(a, 12, 0));
  assert.ok(!w.sheltered({...a, leg: {}}, 12, 0));
  w.w.cover.between = () => ({t: 8});
  assert.ok(!w.sheltered(a, 12, 0));
});

for (const hz of [20, 60, 120]) test('burst interruption and reacquisition at ' + hz + ' Hz', () => {
  const player = { alive: true, isPlayer: true, pos: new Vector3(0,0,12) };
  const ac = { alive:true, hp:100, state:'free', pos:new Vector3(), intent:{}, yaw:0,
    brain:{aggro:true, combo:[]}, character:{gun:true} };
  let blocked = false, shots = 0;
  const w = { a:{player, combat:{actors:[ac, player]}}, origin:{x:0,z:0}, sim:{time:1},
    walker:{}, bi:{inside:()=>false}, groundAt:()=>0, solidAt:()=>false, cover:{between:()=>blocked} };
  const s = Object.assign(Object.create(Shooter.prototype), {ac,w,dir:new Vector3(),kind:'rifle',
    t:0, left:0, mag:18, side:1, sideT:10, kick:0, postT:99, angleT:1e9, shoot(){ shots++; }});
  const tick = () => { w.sim.time += 1/hz; s.think(1/hz, player); };
  for (let i=0; i<hz && !shots; i++) tick();
  assert.equal(shots,1);
  assert.ok(s.left);
  s.t = 0;
  blocked = true;
  tick();
  assert.equal(shots,1);
  assert.equal(s.left,0);
  assert.equal(w.tempo.on.size,0);
  blocked = false;
  w.a.combat.actors.push({pos:new Vector3(0,0,5),hp:100});
  for(let i=0;i<hz*2;i++) tick();
  assert.equal(shots,1);
  w.a.combat.actors.pop();
  for(let i=0;i<hz/2;i++) tick();
  assert.equal(shots,1);
  for(let i=0;i<hz*2;i++) tick();
  assert.ok(shots>1);
  s.pressT = w.sim.time + 1;
  tick();
  assert.equal(s.left,0);
  assert.equal(ac.intent.crouch,true);
});

test('impacts retain distinct colours and idle effects leave the draw list', () => {
  const b = new Brawl({});
  b.spark(0,0,0,0xff0000);
  b.spark(1,0,0,0x00ff00);
  b.tracer(new Vector3(),new Vector3(1,2,3));
  const c = b.sparks.geometry.attributes.color;
  assert.equal(c.getX(0),1);
  assert.equal(c.getX(10),0);
  b.stepEffects(.1);
  assert.equal(b.tracers.visible,false);
  assert.equal(b.sparks.visible,true);
  b.stepEffects(.3);
  assert.equal(b.sparks.visible,false);
});
