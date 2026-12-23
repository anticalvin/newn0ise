import test from 'node:test';
import assert from 'node:assert/strict';
import {roomLightingProfile,roomRenderBudget,roomScale} from '../src/room/lighting-profile.js';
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
test('adaptive downscale responds quickly and upsamples only after three sustained fast windows',()=>{
 const budget={min:.6,max:1.5};
 let r=roomScale({current:1.5,fps:20,goodSamples:0,budget});assert.ok(r.ratio<1.5);
 const slow=r.ratio;
 for(let i=0;i<2;i++){r=roomScale({current:r.ratio,fps:60,goodSamples:r.goodSamples,budget});assert.equal(r.ratio,slow);}
 r=roomScale({current:r.ratio,fps:60,goodSamples:r.goodSamples,budget});assert.ok(r.ratio>slow);
 r=roomScale({current:.6,fps:18,goodSamples:2,budget});assert.equal(r.ratio,.6);assert.equal(r.goodSamples,0);
});
