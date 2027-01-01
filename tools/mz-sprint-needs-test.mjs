// Movement needs remain intentional; only the resumed hunger hint changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Input} from '../src/core/input.js';
import {Stride} from '../projects/templates/open-world/stride.js';
import {Walker} from '../projects/templates/open-world/walker.js';
import {fresh,speed,eat} from '../projects/templates/open-world/body.js';
import {Gyms} from '../projects/templates/open-world/gym.js';
const flat={resolve:(x,z)=>({x,z,moved:false}),groundAt:()=>0};
test('real Input.poll Shift and L3 route feed Stride and Walker at full and empty food; eating restores original running pace',()=>{
 const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator'),win=Object.getOwnPropertyDescriptor(globalThis,'window');
 const gp={index:0,id:'DualSense Wireless Controller',connected:true,axes:[0,-1,0,0],buttons:Array.from({length:18},()=>({value:0,pressed:false}))};let active=false;
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>active?[gp]:[]}});Object.defineProperty(globalThis,'window',{configurable:true,value:{}});
 try{
  const world={ready:true,active:true,mode:'play',shell:{tv:{seated:false}},play:{},walker:{swimming:false},life:{ready:()=>false,gyms:{}},brawl:{weapon:'fists',canAttack:()=>true}},app={geo:world,mode:'explore',ui:{modalOpen:()=>false,pad(){}},padBrush(){}};
  world.a=app;const input=Object.assign(Object.create(Input.prototype),{app,keys:new Set(),pointers:new Map(),pad:{prev:{},held:{},active:false},stick:[0,0],edge:{},mv:{},touchBlock:false,jumpEdge:false,brushDown:false});app.input=input;
  const run=(usePad,food,held)=>{active=usePad;input.keys.clear();if(usePad){gp.buttons[10]={value:+held,pressed:held};}else{input.keys.add('w');if(held)input.keys.add('shift');}
   const w=new Walker(),s=new Stride(),b={...fresh(),food};w.mul=speed(b);world.walker=w;let seen=0;for(let i=0;i<240;i++){const f=input.poll(1/60),g=s.step(1/60,f.mx,f.mz,{mode:'hold',held:f.run,can:true});w.top=g.top;w.auto=g.auto;w.update(1/60,f.mx,f.mz,g.run,false,flat);seen+=g.run;}return {speed:w.speed,seen};};
  const walk=run(false,80,false),fed=run(false,80,true),empty=run(false,0,true),pad=run(true,80,true),padEmpty=run(true,0,true);
  console.log({walk,fed,empty,pad,padEmpty});
  assert(walk.speed<3.1&&fed.speed>6&&empty.speed>5&&empty.speed<fed.speed);assert.equal(fed.seen,240);assert.equal(empty.seen,240);assert.equal(pad.seen,240);assert.equal(padEmpty.seen,240);assert(Math.abs(pad.speed-fed.speed)<.01&&Math.abs(padEmpty.speed-empty.speed)<.01);
  const b={...fresh(),food:0};eat(b,60);assert.equal(speed(b),speed(fresh()));
 }finally{if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;if(win)Object.defineProperty(globalThis,'window',win);else delete globalThis.window;}
});
test('resuming hungry announces once, repeated ticks do not spam, recovery and worsening announce again',()=>{
 const b={...fresh(),food:8},msgs=[],g=Object.assign(Object.create(Gyms.prototype),{w:{a:{player:{hp:90,maxHp:120}},say:m=>msgs.push(m)},l:{daily:{me:{body:b}}},b});
 g.live(1/60);assert.match(msgs[0],/running speed/);g.live(1/60);assert.equal(msgs.length,1);
 b.food=0;g.live(1/60);assert.match(msgs.at(-1),/Running is slower/);g.live(1/60);assert.equal(msgs.length,2);
 b.food=80;g.live(1/60);assert.equal(msgs.length,2);b.food=8;g.live(1/60);assert.equal(msgs.length,3);
});
