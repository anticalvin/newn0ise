import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { Struggle } from '../projects/templates/open-world/struggle.js';
import { Custody } from '../projects/templates/open-world/custody.js';
import { motion, pursuit } from '../projects/templates/open-world/action.js';
import { Haul } from '../projects/templates/open-world/haul.js';

function chase() {
  const ac = {alive:true,hp:90,pos:{x:1,y:0,z:0},stun(t){this.stunT=t;}};
  const o = {ac,alive:true,who:ac.pos};
  const w = {a:{player:{alive:true,hp:90},cam:{yaw:0}},origin:{x:0,z:0},
    shell:{},life:{},sim:{time:10},play:{},indoors:{stations:{}},brawl:{},say(){},
    police:{stars:1,seen:true,officers:[o],units:[]},driving:false,
    walker:{x:0,z:0,y:0,onGround:true}};
  const law = new Custody({w});
  law.refused = true;
  law.arrest = () => w.arrests = (w.arrests || 0) + 1;
  return {w,law,ac};
}
for (const hz of [20,60,120]) test('contact, break and cooldown at '+hz+' Hz',()=>{
  const {law,ac} = chase();
  for(let i=0;i<hz/2;i++) law.update(1/hz);
  assert.ok(law.struggle);
  law.struggle.input('key',true,true);
  for(let i=0;i<hz*3;i++) law.update(1/hz);
  assert.ok(law.cool > 4);
  assert.equal(ac.stunT,1);
  assert.equal(law.struggle,null);
});
test('tap, hold and gold timing all resolve, repeats do not count',()=>{
  const g = new Struggle();
  for(let i=0;i<5;i++) g.input('pad',true,true);
  assert.equal(g.taps,1);
  for(let i=0;i<4;i++){g.input('pad',false);g.input('pad',true,true);}
  assert.equal(g.step(.01),'free');
  const single = new Struggle();
  single.step(1.5);
  single.input('key',true,true);
  assert.equal(single.step(.01),'free');
});
test('timeout arrests once, knockout and blocked contact never arrest',()=>{
  for(const outcome of ['arrest','ko','wall','floor']){
    const {law,w,ac} = chase();
    if(outcome==='wall') w.solidAt=()=>true;
    if(outcome==='floor') ac.pos.y=3;
    for(let i=0;i<110;i++){
      if(outcome==='ko' && i===20) w.ko={down:true};
      law.update(.05);
    }
    assert.equal(w.arrests || 0,outcome==='arrest'?1:0);
    assert.ok(!law.struggle);
  }
});
test('higher heat requires recent flight and respects active shootouts',()=>{
  const {law,w}=chase();
  w.police.stars=3; w.walker.speed=0;
  const advance=()=>{for(let i=0;i<12;i++){w.sim.time+=.05;law.update(.05);}};
  advance(); assert.ok(!law.struggle);
  w.walker.speed=4; w.brawl.shotT=w.sim.time;
  advance(); assert.ok(!law.struggle);
  w.sim.time+=6; advance(); assert.ok(law.struggle);
});
test('pursuit cues rotate and disappear during search',()=>{
  const {w}=chase();
  assert.match(pursuit(w),/right/);
  w.a.cam.yaw=Math.PI;
  assert.match(pursuit(w),/left/);
  w.police.seen=false; w.police.met=true;
  assert.equal(pursuit(w),'Searching · Stay hidden');
});
test('reload takes differ in motion and return to neutral',()=>{
  const poses=[0,1,2].map(i=>motion(i,.5));
  assert.equal(new Set(poses.map(p=>p.roll)).size,3);
  for(const i of [0,1,2]) for(const t of [0,1]) for(const n of Object.values(motion(i,t))) assert.ok(Math.abs(n)<1e-6);
});
test('two physical drops can be picked up separately without loading the boot',()=>{
  const w={a:{player:{hp:99}},brawl:{weapon:'fists'},say(){},groundAt:()=>0,
    origin:{x:0,z:0},walker:{x:0,z:0,y:0,yaw:0}};
  const h=new Haul({w,group:new Group()});
  for(const id of ['laptop','tvset']) {h.lift(id,id);h.putDown();}
  h.update(.01);
  assert.equal(h.otherDrops.length,1);
  const first=h.lying.def;
  h.use({do:'again'});
  assert.equal(h.on.def,first);
  assert.notEqual(h.lying.def,first);
});
