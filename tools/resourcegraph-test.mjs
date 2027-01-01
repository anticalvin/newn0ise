import test from 'node:test';
import assert from 'node:assert/strict';
import { resourceGraph } from '../src/core/resourcegraph.js';
import { assetIds } from '../src/core/projectstore.js';
const r=(guid,deps=[],kind='model')=>({guid,deps,kind,path:guid,ref:guid,rev:1});
test('graph walks actual transitive dependencies without pulling unrelated branches',()=>{
  const records=[r('a'),r('b'),r('p',['a'],'prefab'),r('v',['p'],'prefab'),r('scene',['v','b'],'scene')];
  const g=resourceGraph(records,'p');
  assert.equal(g.inputs,1);assert.equal(g.consumers,2);
  assert.deepEqual(g.nodes.map(x=>x.guid).sort(),['a','p','scene','v']);
  assert.deepEqual(g.edges,[{from:'a',to:'p'},{from:'p',to:'v'},{from:'v',to:'scene'}]);
  assert.equal(g.issues.length,0);
  assert.equal(resourceGraph(records,'a',[],2).omitted,2);
});
test('missing inputs, unresolved refs and cycles are explicit; graph stays finite',()=>{
  const records=[r('a',['b','missing'],'prefab'),r('b',['a'],'prefab')];
  const g=resourceGraph(records,'a',[{prefab:'a',kind:'model',ref:'unknown'}]);
  assert.equal(g.cycle,true); assert.equal(g.total,3); assert.equal(g.issues.length,3);
  assert.throws(()=>resourceGraph(records,'unknown'));
});
test('packaging asset collection includes unplaced base and variant models',()=>{
  const base={ref:'base',entities:[{local:'p',prefab:'asset',parameters:{assetId:'a'}}]};
  const variant={ref:'variant',base:'base',entities:[],overrides:{p:{parameters:{assetId:'b'}}}};
  assert.deepEqual([...assetIds([{entities:[],prefabs:[base,variant]}])].sort(),['a','b']);
});
