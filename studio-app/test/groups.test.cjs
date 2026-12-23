/* Groups: flat header + members, repaired after every edit. No DOM needed. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {webcrypto} = require('node:crypto');
const src = f => readFileSync(join(__dirname,'..',f),'utf8');
const D = runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','anim','document'].map(n => src(n+'.js')).join('\n')+'\n({D:StudioDocument})',{crypto:webcrypto,structuredClone}).D;
const L = (id,extra = {}) => ({id,type:'shape',...extra}), G = (id,extra = {}) => ({id,type:'group',...extra});
const ids = a => a.map(l => l.id).join(',');
test('repairGroups pulls members under their header in their existing order',() => {
  assert.equal(ids(D.repairGroups([L('a'),G('g'),L('b',{group:'g'}),L('x'),L('c',{group:'g'})])),'a,g,b,c,x');
  assert.equal(ids(D.repairGroups([L('b',{group:'g'}),L('a'),G('g'),L('c',{group:'g'})])),'a,g,b,c','a member above its header is pulled below it');
});
test('repairGroups frees members of a missing header, drops empty groups, never nests',() => {
  const out = D.repairGroups([L('a',{group:'gone'}),G('g'),G('h',{group:'g'}),L('b',{group:'h'})]);
  assert.equal(ids(out),'a,h,b'); assert.ok(!out[0].group,'orphan freed'); assert.ok(!out[1].group,'a group cannot be a member');
});
test('normalize keeps groups and collapsed state, and old projects are unchanged',() => {
  const base = {format:'n0ise-studio',version:2,ratio:'square'};
  const layer = (id,t,extra = {}) => ({id,type:t,name:id,visible:true,opacity:100,blend:'source-over',x:0,y:0,scale:100,rotation:0,...extra});
  const doc = D.normalize({...base,layers:[layer('g','group',{collapsed:true,opacity:60}),layer('a','crt',{group:'g'}),layer('b','crt',{group:'g'}),layer('z','crt')]},v => v);
  assert.equal(ids(doc.layers),'g,a,b,z'); assert.equal(doc.layers[0].collapsed,true); assert.equal(doc.layers[0].opacity,60); assert.equal(doc.layers[1].group,'g');
  const plain = D.normalize({...base,layers:[layer('a','crt'),layer('b','crt')]},v => v);
  assert.ok(plain.layers.every(l => !('group' in l) && !('collapsed' in l)));
  assert.equal(D.normalize({...base,layers:[layer('g','group'),layer('a','crt',{group:'nope'})]},v => v).layers.length,1,'an empty group is dropped, an orphan is freed');
});
