import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNGS} from '../src/core/governor.js';
import {roomLightingProfile,roomRenderBudget,roomPicture} from '../src/room/lighting-profile.js';
test('lighting retains visible ambient at night in both modes, practical switches influence bounce',()=>{
 for(const quality of ['low','high']){
  const p=(day,lamp=false,ceiling=false)=>roomLightingProfile({day,quality,lamp,ceiling});
  assert.ok(p(0).fill>0&&p(0).fill<1);
  assert.ok(p(0,true).fill>p(0).fill);
  assert.ok(p(0,true,true).fill>p(0,true).fill);
  assert.ok(p(0).exposure>p(1).exposure);
  assert.ok(p(1).environment>p(0).environment);
  assert.ok(p(0,true,true).warmFraction<=1);
 }
 assert.ok(roomLightingProfile({day:0,quality:'high'}).fill<roomLightingProfile({day:0,quality:'low'}).fill);
});
test('Cinematic night keeps local lights dominant instead of broad gray fill',()=>{
 const night=roomLightingProfile({day:0,quality:'high',lamp:true,ceiling:false});
 assert.ok(night.fill>=.20&&night.fill<=.30);
 assert.ok(night.environment>=.35&&night.environment<=.45);
 assert.ok(night.exposure>=1.0&&night.exposure<=1.10);
});
test('pixel budgets bound desktop 4k, mobile high DPR and respect low native DPR',()=>{
 for(const mobile of [true,false])for(const quality of ['low','high'])for(const [width,height,dpr] of [[390,844,3],[3840,2160,2],[1280,720,.8]]){
  const b=roomRenderBudget({width,height,dpr,mobile,quality});
  assert.ok(b.max<=dpr&&b.min<=b.max&&width*height*b.max**2<=b.pixels+.001);
  if(mobile)assert.ok(b.max<=1);
 }
});
test('a slow machine gives up pixels and lens first; the screen stays sharp and the chosen look stays on',()=>{
 const width=1440,height=900,budget=roomRenderBudget({width,height,dpr:2,mobile:false,quality:'high'}),at=rung=>roomPicture({rung,budget,width,height,quality:'high'});
 assert.equal(budget.max,2);let last=at(0);assert.deepEqual(last,{canvas:2,scale:1,lens:true,mirror:true,ao:true,samples:4});
 for(let r=1;r<RUNGS.length;r++){const p=at(r);assert.equal(p.canvas,2);assert.ok(p.scale<=last.scale&&p.scale>=.4);assert.ok(p.samples>=2);for(const k of ['lens','mirror','ao'])assert.ok(last[k]||!p[k]);last=p;}
});
test('Fast never draws the room smaller than three quarters of its own size',()=>{
 const width=1920,height=1080,budget=roomRenderBudget({width,height,dpr:1,mobile:false,quality:'low'});
 for(let r=0;r<RUNGS.length;r++){const p=roomPicture({rung:r,budget,width,height,quality:'low'});assert.ok(p.canvas>=.75&&p.canvas<=1);assert.equal(p.scale,1);}
});
