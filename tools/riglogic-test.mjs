import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createRigLogic,parseDnaJson,loadRigLogic,validateDna} from '../src/hx/riglogic.js';
import {createRigFaceBridge,simpleControlsFromAU} from '../src/hx/riglogic-face.js';
import {createFaceDriver,createFaceState,setAU,stepFace,morphWeights} from '../src/hx/face.js';
const txt=fs.readFileSync(new URL('../data/riglogic/demo.dna.json',import.meta.url),'utf8');
const rig=()=>createRigLogic(parseDnaJson(txt));
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-5,`${m||''} ${a} != ${b}`);

test('loads and reports counts',()=>{const r=rig();assert.deepEqual(r.counts,{gui:7,raw:7,psd:1,blendShapes:8,animatedMaps:1,joints:1,jointGroups:1});});
test('conditional chain: jaw .5 takes the first interval only, 1 takes the second',()=>{const r=rig();
  near(r.evaluate({CTRL_C_jaw_open:.5}).blendShapes[6],.5,'.5');near(r.evaluate({CTRL_C_jaw_open:1}).blendShapes[6],.75,'1');near(r.evaluate({CTRL_C_jaw_open:.25}).blendShapes[6],.25,'.25');});
test('out-of-range GUI value matches no interval and outputs 0 (as the C++ table does)',()=>{near(rig().evaluate({CTRL_C_jaw_open:2}).blendShapes[6],0);});
test('joint delta = matrix * inputs (jaw rotation y)',()=>{const o=rig().evaluate({CTRL_C_jaw_open:1});near(o.jointDeltas[4],7.5);near(o.jointDeltas[1],0);});
test('PSD multiplies its inputs and drives corrective blendshape + joint',()=>{const o=rig().evaluate({CTRL_L_mouth_cornerPull:1,CTRL_C_jaw_open:1});near(o.blendShapes[7],.75);near(o.jointDeltas[1],-1.5);near(o.jointDeltas[4],7.5);
  near(rig().evaluate({CTRL_L_mouth_cornerPull:1}).blendShapes[7],0,'no jaw -> no psd');});
test('animated map conditional: below range 0, in range linear',()=>{const r=rig();near(r.evaluate({CTRL_L_mouth_cornerPull:.1}).animatedMaps[0],0);near(r.evaluate({CTRL_L_mouth_cornerPull:.6}).animatedMaps[0],.5);});
test('buffers are reused and zeroed between evaluations',()=>{const r=rig();r.evaluate({CTRL_C_jaw_open:1});near(r.evaluate({}).blendShapes[6],0);});
test('malformed DNA is rejected with a readable error',()=>{assert.throws(()=>parseDnaJson('{nope'),/did not parse/);assert.throws(()=>parseDnaJson({definition:{}}),/Unsupported/);
  const d=JSON.parse(txt);d.behavior.blendShapeChannels.outputIndices[0]=99;assert.ok(validateDna(d).length);assert.throws(()=>createRigLogic(d),/Invalid DNA/);});
test('loadRigLogic resolves null when the file is missing or invalid',async()=>{
  let err;assert.equal(await loadRigLogic('x',{fetchFn:async()=>({ok:false,status:404}),onError:e=>err=e}),null);assert.match(err.message,/404/);
  assert.equal(await loadRigLogic('x',{fetchFn:async()=>({ok:true,text:async()=>'junk'})}),null);
  assert.ok(await loadRigLogic('x',{fetchFn:async()=>({ok:true,text:async()=>txt})}));});

const fakeH=()=>({S:{expr:{}},expr(){},setBoneEuler(){}});
function run(driver,setup){setup(driver);let w;for(let i=0;i<120;i++)w=driver.update(1/60);return w;}
test('bridge maps rig output onto n0ise morphs',()=>{const b=createRigFaceBridge(rig());assert.ok(b.ready);
  const w=b.evaluate({smile:.6,blink:1,browUp:.4,jaw:1});near(w['mouth-corner-puller'],.6);near(w['eye-left-closure'],1);near(w['eye-right-closure'],1);near(w['eyebrows-left-up'],.4);near(w['mouth-open'],.75);});
test('face driver: with no rig the weights are exactly the AU weights (no regression)',()=>{
  const a=createFaceDriver({H:fakeH()}),b=createFaceDriver({H:fakeH(),rigBridge:createRigFaceBridge(null)});
  const f=d=>d.preset('grin');assert.deepEqual(run(a,f),run(b,f));assert.equal(b.rigSource,false);});
test('face driver: rig drives smile/jaw when present, and other morphs stay on AUs',()=>{
  const base=createFaceDriver({H:fakeH()}),d=createFaceDriver({H:fakeH(),rigBridge:createRigFaceBridge(rig())});
  const f=x=>x.preset('grin');const wb=run(base,f),wd=run(d,f);assert.equal(d.rigSource,true);
  near(wd['mouth-corner-puller'],1);near(wd['mouth-open'],.2);assert.equal(wd['nose-compression'],wb['nose-compression']);});
test('face driver falls back cleanly when the rig throws mid-run',()=>{
  const r=rig();const bridge=createRigFaceBridge(r);r.evaluate=()=>{throw new Error('boom');};
  const base=createFaceDriver({H:fakeH()}),d=createFaceDriver({H:fakeH(),rigBridge:bridge});const f=x=>x.preset('smile');
  assert.deepEqual(run(d,f),run(base,f));assert.equal(bridge.ready,false);assert.equal(d.rigSource,false);});
test('perf: evaluation of the demo rig is well under a frame',()=>{const r=rig();const t=performance.now();for(let i=0;i<20000;i++)r.evaluate({CTRL_C_jaw_open:i%2,CTRL_L_mouth_cornerPull:.5});
  const per=(performance.now()-t)/20000;console.log('demo rig ms/eval',per.toFixed(5));assert.ok(per<0.5);});
