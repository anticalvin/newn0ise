import assert from 'node:assert/strict';
import test from 'node:test';
import {framePlan} from '../frame-video.mjs';
const doc = {duration:2,fps:30,layers:[{type:'text'},{type:'procgraph',graph:{nodes:[{type:'time'},{type:'noise'},{type:'threshold'},{type:'output'}]}}]};
test('native portrait pixels and exact temporal sample count',()=>{
  assert.deepEqual(framePlan(doc,[1080,1920]),{plan:{width:1080,height:1920,fps:30,frames:60,seconds:2,writer:'n0ise Studio'}});
});
test('video and graph state explicitly stay on the real-time recorder',()=>{
  for(const layer of [{type:'video'},{type:'shape',look:{code:'return [Math.random(),g,b]'}},{type:'procgraph',graph:{nodes:[{type:'feedback'}]}},{type:'procgraph',graph:{nodes:[{type:'lag'}]}}]){
    assert.ok(framePlan({...doc,layers:[...doc.layers,layer]},[1080,1920]).reason);
  }
});
test('3D layers, adjustments and looks follow the timeline clock, so they export exactly',()=>{
  for(const layer of [{type:'scene'},{type:'adjustment'},{type:'text',look:{code:'return [r,g,Math.sin(t)]'}}])assert.ok(framePlan({...doc,layers:[...doc.layers,layer]},[1920,1080]).plan);
  assert.ok(framePlan({...doc,duration:61},[3840,2160]).plan,'a minute and more, in 4K');
});
test('bounds duration and memory before encoding, and says which limit',()=>{
  assert.match(framePlan({...doc,duration:1300},[1080,1920]).reason,/39000 frames.*36000/);
  assert.ok(framePlan(doc,[4096,4096]).reason);
  assert.match(framePlan({...doc,fps:144},[1080,1920]).reason,/144/);
});

test('an explicit silent render accepts only file-backed clips, never live camera',()=>{
  assert.ok(framePlan({...doc,layers:[{type:'video',videoId:'clip'}]},[128,96],{silentVideo:true}).plan);
  assert.ok(framePlan({...doc,layers:[{type:'video',videoId:'live:camera'}]},[128,96],{silentVideo:true}).reason);
});

test('indirect video graph dependencies and layer-reference masks cannot be certified yet',()=>{
  const video={type:'video',id:'source',videoId:'clip'};
  for(const layer of [
    {type:'procgraph',graph:{nodes:[{type:'layer',params:{layer:'other'}},{type:'output'}]}},
    {type:'procgraph',graph:{nodes:[{type:'layermask',params:{layer:'source'}},{type:'output'}]}},
    {type:'shape',mask:{kind:'layer',ref:'source'}}
  ])assert.match(framePlan({...doc,layers:[video,layer]},[128,96],{silentVideo:true}).reason,/layer-reference masks or graph layer inputs/);
  assert.ok(framePlan({...doc,layers:[video,{type:'shape',mask:{kind:'rect'}}]},[128,96],{silentVideo:true}).plan);
});
test('cap file-backed decoding at eight independent clip elements',()=>{
  const layers=Array.from({length:8},(_,i)=>({type:'video',videoId:'clip'+i}));
  assert.ok(framePlan({...doc,layers},[128,96],{silentVideo:true}).plan);
  assert.match(framePlan({...doc,layers:[...layers,{type:'video',videoId:'extra'}]},[128,96],{silentVideo:true}).reason,/up to eight clip decoders/);
});
