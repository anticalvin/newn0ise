import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {foodHandPose,foodGripKind} from '../projects/templates/open-world/food-hand.js';
import {fingerStep} from '../src/core/soma/fingers.js';
const V=(...v)=>new T.Vector3(...v);
test('every ordinary food pose follows actual palm through position and rotation; upright tray and kind-specific contact',()=>{
 const q=new T.Quaternion().setFromAxisAngle(V(0,1,0),.73),frame={position:V(2,1,3),forward:V(0,0,1).applyQuaternion(q),normal:V(0,1,0),across:V(-1,0,0).applyQuaternion(q),palm:.09};
 const ch={model:{palmFrame:()=>frame}};
 for(const shape of ['cup','can','roll','stick','round','bowl','wrap','tri','pie','block','kit']){
  const p=foodHandPose(ch,shape,0);assert.ok(p.position.toArray().every(Number.isFinite));assert.ok(Math.abs(p.rotation.length()-1)<1e-6);
  assert.ok(p.contact.distanceTo(frame.position)<.02);
  const old=p.position.clone(),d=V(4,-.4,-2);frame.position.add(d);const next=foodHandPose(ch,shape,0);assert.ok(next.position.clone().sub(old).distanceTo(d)<1e-6);frame.position.sub(d);
  if(foodGripKind(shape)==='tray')assert.ok(V(0,1,0).applyQuaternion(p.rotation).dot(frame.normal)>.9999);
 }
});
test('unarmed fist and food support pose settle without changing armed or ordinary carry targets',()=>{
 const settle=ch=>{let s;for(let i=0;i<240;i++)s=fingerStep(ch,'R',1/60);return s;};
 const bare=settle({rig:[1,1],handedness:'right'});assert.ok(bare.curl[3]<.9&&bare.curl[4]<1.2&&bare.curl[5]<.5);
 const armed=settle({gun:true,rig:[1,1],handedness:'right'});assert.ok(Math.abs(armed.curl[3]-.5)<1e-5);assert.ok(Math.abs(armed.curl[7]-1.25)<1e-5);
 const tray=settle({foodHold:'tray',rig:[0,0],handedness:'right'});assert.ok(Math.abs(tray.curl[3]-.02)<1e-5);
 const laptop=settle({carryGrips:{R:{w:1}},rig:[0,0],handedness:'right'});assert.ok(Math.abs(laptop.curl[3]-.02)<1e-5);
 const food=settle({foodHold:'food',rig:[0,0],handedness:'right'});assert.ok(Math.abs(food.curl[3]-.63)<1e-5);
});
test('Basic actual character food state rests low, recovers after bite and hidden-body path never detaches prop',async()=>{
 const {Character}=await import('../src/core/character.js'),{makeShared}=await import('../src/core/glsl.js'),{Daily,foodMesh}=await import('../projects/templates/open-world/daily.js');
 const ch=new Character(makeShared(),{clips:false}),root=new T.Group();root.add(foodMesh('Gatsby'));
 const d={held:{name:'Gatsby',root},biteT:0,w:{a:{character:ch,player:{character:ch}}}};
 const step=()=>{const s={onGround:true};Daily.prototype.pose.call(d,s);ch.update(1/60,s);Daily.prototype.late.call(d);};
 for(let i=0;i<120;i++)step();const rest=ch.armR.end.getWorldPosition(V()).y;
 let peak=rest;for(let i=0;i<69;i++){d.biteT=1.15-i/60;step();peak=Math.max(peak,ch.armR.end.getWorldPosition(V()).y);}
 d.biteT=0;for(let i=0;i<120;i++)step();assert.ok(peak-rest>.2);assert.ok(Math.abs(ch.armR.end.getWorldPosition(V()).y-rest)<.02);
 const position=root.position.clone();ch.root.visible=false;Daily.prototype.inFront.call(d);assert.equal(root.visible,false);assert.ok(root.position.distanceTo(position)<1e-6);
});
