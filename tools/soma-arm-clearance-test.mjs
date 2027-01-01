// Shared Character animator/rig pose regression, no renderer required.
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {Character} from '../src/core/character.js';
import {makeShared} from '../src/core/glsl.js';
import {Sway} from '../src/core/soma/sway.js';
import {blockWalkArms} from '../src/core/soma/walk-arms.js';
const P=()=>new T.Vector3(),measure=(a,b)=>a.getWorldPosition(P()).distanceTo(b.getWorldPosition(P()));
for(const scale of [.7,1,1.35])test('ordinary gait protects both scaled arms without changing the owner swing at '+scale,()=>{
 const ch=new Character(makeShared(),{clips:false,scale});ch.t=0;ch.sway=new Sway(3);let yaw=0,bad=0,deep=0,spread=0;const range=[Infinity,-Infinity];
 const a=ch.armR,upper=measure(a.up,a.lo),lower=measure(a.lo,a.end);
 for(let i=0;i<900;i++){
  const t=i/60,v=t<3?1.5:t<6?3.6:t<9?6.2:t<12?2:-1.5,turn=Math.sin(t*1.7)*2;
  ch.root.rotation.y=yaw+=turn/60;ch.root.position.x+=Math.sin(yaw)*v/60;ch.root.position.z+=Math.cos(yaw)*v/60;
  ch.update(1/60,{speed:Math.abs(v),vf:v,vs:0,onGround:true,ground:()=>0,leanR:turn*.3});
  assert.ok(ch.freeArmSwing);const g=ch.walkArmClearance;g.prepare();
  for(const [arm,side] of [[ch.armR,-1],[ch.armL,1]]){g.capture(arm,ch.root,side);const h=g.score();if(h>.035)bad++;deep=Math.max(deep,h);const u=arm.lo.getWorldPosition(P()).sub(arm.up.getWorldPosition(P())).normalize().applyQuaternion(ch.root.getWorldQuaternion(new T.Quaternion()).invert());spread+=Math.abs(u.x);}
  assert.ok(Math.abs(measure(a.up,a.lo)-upper)<1e-6);assert.ok(Math.abs(measure(a.lo,a.end)-lower)<1e-6);
  range[0]=Math.min(range[0],a.up.rotation.x);range[1]=Math.max(range[1],a.up.rotation.x);
 }
 assert.ok(bad<=18&&deep<.22,JSON.stringify({bad,deep}));assert.ok(spread/1800<.35,'relaxed shoulder posture remains');assert.ok(range[1]-range[0]>.6,'walking/sprint swing remains visible');
});
test('guard leaves a clear pose unchanged, and a real inward crossing is corrected within relaxed shoulder/forearm bounds',()=>{
 const ch=new Character(makeShared(),{clips:false}),g=blockWalkArms(ch),a=ch.armR;
 a.up.rotation.set(-.4,0,-.55);a.lo.rotation.set(-.3,0,0);g.prepare();const q=a.up.quaternion.clone();assert.equal(g.apply(a,ch.root,-1),0);assert.equal(a.up.quaternion.angleTo(q),0);
 // upper arm points inward across the body and the hand is down at the hip.
 a.up.rotation.set(-.2,-.04,.3);a.lo.rotation.set(-.32,.13,0);
 g.prepare();g.capture(a,ch.root,-1);assert.ok(g.score()>.08);const el=a.lo.quaternion.clone(),up=measure(a.up,a.lo),low=measure(a.lo,a.end);
 assert.ok(g.apply(a,ch.root,-1)>.02);g.capture(a,ch.root,-1);assert.ok(g.score()<.02);
 assert.ok(g.lastShoulder<=.16&&g.lastElbow<=.22);assert.ok(a.lo.quaternion.angleTo(el)<=.221);assert.ok(Math.abs(measure(a.up,a.lo)-up)<1e-6);assert.ok(Math.abs(measure(a.lo,a.end)-low)<1e-6);
});
test('authored carry, contact, seated, crouched and external poses do not invoke the free walk correction',()=>{
 const ch=new Character(makeShared(),{clips:false});let calls=0;ch.walkArmClearance=blockWalkArms(ch);ch.walkArmClearance.apply=()=>{calls++;};
 const states=[{act:'brolly',actT:1,actHold:true},{act:'carry2',actT:1,actHold:true},{hands:{w:1,R:{x:-.4,y:1.2,z:.45}}},{act:'sit',actT:1,actHold:true},{crouch:true},{riding:true},{swim:1},{drive:{w:1}}];
 for(const s of states){ch.update(1/60,{speed:1,vf:1,onGround:true,...s});assert.equal(ch.freeArmSwing,false);}
 ch.poser=()=>{};ch.update(1/60,{speed:1,vf:1,onGround:true});assert.equal(ch.freeArmSwing,false);assert.equal(calls,0);
});

test('relaxed idle must not drift toward an A/T pose, and fitted actors never receive a duplicate source guard',()=>{const ch=new Character(makeShared(),{clips:false});ch.sway=new Sway(3);let max=0;for(let i=0;i<120;i++){ch.update(1/60,{speed:0,vf:0,vs:0,onGround:true,ground:()=>0});for(const a of [ch.armR,ch.armL]){const v=a.lo.getWorldPosition(P()).sub(a.up.getWorldPosition(P())).normalize().applyQuaternion(ch.root.getWorldQuaternion(new T.Quaternion()).invert());max=Math.max(max,Math.abs(v.x));}}assert.ok(max<.23,'idle upper arm close to torso: '+max);let calls=0;ch.walkArmClearance.apply=()=>{calls++;};ch.model={rigged:true,sync(){}};ch.update(1/60,{speed:1.6,vf:1.6,onGround:true,ground:()=>0});assert.equal(calls,0);});
