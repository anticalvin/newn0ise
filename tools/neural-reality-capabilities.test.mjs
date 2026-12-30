import test from 'node:test';
import assert from 'node:assert/strict';
import {fromCore,fromCoreWithReport} from '../projects/templates/neural-net/fromcore.js';
import {CAPABILITY_FORMAT,checkRealityCapabilities,REALITY_FAMILIES} from '../projects/templates/neural-net/reality-capabilities.js';
import {coreFrame,filmTRS,multiplyFrames,applyFrame} from '../projects/templates/neural-net/reality-transform.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
const vec=(a,b)=>a.forEach((v,i)=>near(v,b[i]));
const base=instances=>({format:'n0ise-world',version:1,instances});
test('capability version rejects unknown and unsupported; seven families are data only',()=>{
  assert.equal(REALITY_FAMILIES.length,7);
  assert.equal(checkRealityCapabilities(CAPABILITY_FORMAT,['staticScene','gravity']).ok,true);
  for(const x of ['vehicles','interactions','activity','https://evil.example/script.js','__proto__']) assert.equal(checkRealityCapabilities(CAPABILITY_FORMAT,[x]).ok,false);
  assert.equal(checkRealityCapabilities('v999',['staticScene']).ok,false);
});
test('grouped transform and named preset preserve real world placement and scale',()=>{
  const doc=base([
    {id:'group',prefab:'group',pos:[10,2,20],rot:[0,90,0],scale:2},
    {id:'slab',prefab:'my-plinth',parent:'group',pos:[1,3,4],params:{width:5}},
    {id:'start',prefab:'spawn',parent:'group',pos:[1,0,1],params:{yaw:0}}
  ]);
  doc.prefabs={'my-plinth':{prefab:'platform',params:{depth:2,thickness:.5}}};
  const {manifest:m,assessment}=fromCoreWithReport(doc);
  assert.equal(m.scene.things.length,1);
  const t=m.scene.things[0];vec(t.at,[18,8,18]);near(t.turn,90);near(t.scale,2);
  assert.deepEqual(t.size,[5,.5,2]);vec(m.start.slice(0,2),[12,18]);
  assert.equal(assessment.lossless,true);
  assert.deepEqual(fromCore(doc),m);
});
test('arbitrary Core XYZ rotation converts to Film YXZ with matching basis',()=>{
  const m=multiplyFrames(coreFrame({rot:[15,32,20],scale:2}),coreFrame({rot:[11,-70,25],scale:[1,2,3]}));
  const t=filmTRS(m);assert.ok(t);
  const [x,y,z]=t.turn.map(v=>v*Math.PI/180),[sx,sy,sz]=t.scale;
  const cx=Math.cos(x),qx=Math.sin(x),cy=Math.cos(y),qy=Math.sin(y),cz=Math.cos(z),qz=Math.sin(z);
  const f=[(cy*cz+qy*qx*qz)*sx,cx*qz*sx,(-qy*cz+cy*qx*qz)*sx,(-cy*qz+qy*qx*cz)*sy,cx*cz*sy,(qy*qz+cy*qx*cz)*sy,qy*cx*sz,-qx*sz,cy*cx*sz];
  vec(f,m.slice(0,9));
});
test('sheared, cyclic, unsupported gameplay is not silently accepted',()=>{
  const doc=base([{id:'g',prefab:'group',scale:[2,1,1]},{id:'s',parent:'g',type:'cube',rot:[0,45,0]},{id:'a',parent:'b',type:'cube'},{id:'b',parent:'a',type:'cube'},{id:'v',prefab:'vehicle'},{id:'door',prefab:'door'}]);
  doc.rules=[{trigger:{type:'player-interact'},actions:[{type:'show-message',text:'x'}]}];
  const {manifest,assessment}=fromCoreWithReport(doc);
  assert.equal(manifest.scene.things.length,5);
  assert.equal(assessment.lossless,false);
  assert.ok(assessment.issues.some(x=>x.capability==='vehicles'));
  assert.ok(assessment.issues.some(x=>x.capability==='interactions'));
  assert.ok(assessment.issues.some(x=>x.reason.includes('Sheared')));
  assert.ok(assessment.issues.some(x=>x.reason.includes('Cyclic')));
  assert.ok(!Object.hasOwn(manifest,'rules'));
});
test('already published or Film manifest is passed through but not called verified',()=>{
  const d={format:'n0.neural-place/1',name:'x',scene:{things:[]}};
  const r=fromCoreWithReport(d);
  assert.deepEqual(r.manifest,d);assert.equal(r.assessment.lossless,false);
  assert.throws(()=>fromCore({...base([]),version:2}),/Unsupported/);
});
