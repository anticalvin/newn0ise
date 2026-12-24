import test from 'node:test';import assert from 'node:assert/strict';import {geoPad,padLabels,geoModeAllowed,sonyPad,clearGeoPad} from '../src/core/geo-pad.mjs';
function setup(){let events=[];const w={active:true,ready:true,mode:'play',a:{input:{keys:new Set()},ui:{modalOpen:()=>false},toggleMode:()=>events.push('mode')},life:{ready:()=>true,target:{kind:'home'},use:()=>events.push('use'),gyms:{}},shell:{tv:{seated:false},pause:v=>events.push('pause'+v)},play:{},summit:{nearCable:()=>null},say:()=>{},interact:()=>{events.push('enter');return {msg:'ok'}}};const p={active:true,family:'sony',touchpad:true};let last={};function frame(...keys){const cur=Object.fromEntries(keys.map(i=>[i,true]));const r=geoPad(w,p,cur,i=>cur[i]&&!last[i]);last=cur;return r;}return {w,p,events,frame};}
test('touchpad and Create fallback edge only, guard exported and open overlays',()=>{const {w,p,events,frame}=setup();frame(17);frame(17);frame();assert.deepEqual(events,['mode']);p.touchpad=false;frame(8);assert.deepEqual(events,['mode','mode']);assert.equal(geoModeAllowed(w,true),false);w.shell.paused=true;assert.equal(geoModeAllowed(w),false);});
test('Triangle enters/exits; Square routes daily action and releases hold',()=>{const {w,events,frame}=setup();frame(3);frame();frame(2);frame(2);assert.equal(w.life.holding,true);frame();assert.equal(w.life.holding,false);assert.deepEqual(events,['enter','use']);});
test('gym timing and treadmill, cancellation',()=>{const {w,events,frame}=setup();w.life.gyms={job:{id:'bag'},tap:k=>events.push(k),stop:()=>events.push('stop')};frame(0);frame(0);frame();w.life.gyms.job.id='mill';frame(14);frame();frame(15);frame();frame(1);assert.deepEqual(events,['j','a','d','stop']);});
test('fictional parked-car timing route press, hold release, cancel; no editor action',()=>{const {w,events,frame}=setup();w.law={theft:{job:{kind:'door'},press:()=>events.push('press'),stop:()=>events.push('stop')}};frame(0);frame(0);assert.equal(w.law.theft.held,true);frame();assert.equal(w.law.theft.held,false);frame(17);assert.deepEqual(events,['press']);frame();frame(1);assert.deepEqual(events,['press','stop']);});
test('controller glyph labels, keyboard fallback and cancel',()=>{const p={active:true,family:'sony',touchpad:true};assert.equal(padLabels(p).secondary,'△');assert.equal(padLabels(p).mode,'Touchpad');p.touchpad=false;assert.equal(padLabels(p).mode,'Create');p.active=false;assert.equal(padLabels(p).secondary,'F');assert.equal(sonyPad('DualSense Wireless Controller'),true);const {w,p:q,frame}=setup();frame(2);clearGeoPad(w,q);assert.equal(w.life.holding,false);});
import {Input,streamedModeKey} from '../src/core/input.js';
test('Input.poll activates actual button 17 and never uses generic editor controls during geo play',()=>{
 const {w,events}=setup(), app=w.a;
 const gp={id:'DualSense Wireless Controller',connected:true,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({value:0,pressed:false}))};
 const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator'), win=Object.getOwnPropertyDescriptor(globalThis,'window');
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[gp]}});
 Object.defineProperty(globalThis,'window',{configurable:true,value:{}});
 try {
  const input=Object.assign(Object.create(Input.prototype),{app,keys:new Set(),pointers:new Map(),pad:{prev:{},held:{},active:false},stick:[0,0],edge:{},mv:{},touchBlock:false,jumpEdge:false,brushDown:false});
  app.input=input;app.geo=w;app.mode='explore';app.ui.pad=on=>events.push('pad:'+on);app.padBrush=()=>{};app.ui.cycleGroup=()=>events.push('editor group');app.undo=()=>events.push('undo');app.boulderAtCursor=()=>events.push('boulder');
  const set=(i,on)=>{gp.buttons[i]={value:+on,pressed:on}};
  set(17,true);input.poll(1/60);input.poll(1/60);assert.deepEqual(events,['pad:true','mode']);
  set(17,false);input.poll(1/60);set(2,true);input.poll(1/60);assert.deepEqual(events,['pad:true','mode','use']);set(2,false);input.poll(1/60);
  input.setPadActive(false);assert.equal(input.geoLabels().secondary,'F');assert.equal(app.padMode,false);
  set(17,true);globalThis.window.__N0_PLAYER__=true;input.poll(1/60);assert.deepEqual(events,['pad:true','mode','use','pad:false','pad:true']);
  assert.equal(streamedModeKey({key:'Tab',target:{tagName:'CANVAS'}},w),true);
 }finally{if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;if(win)Object.defineProperty(globalThis,'window',win);else delete globalThis.window;}
});
