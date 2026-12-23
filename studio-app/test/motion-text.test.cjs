const {test}=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const fs=require('node:fs'), path=require('node:path');
const D=vm.runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','anim','document'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')+';StudioDocument',{crypto:require('node:crypto').webcrypto,structuredClone});
test('an envelope interpolates on the clip clock, multiplies opacity and never mutates style',()=>{
  const l={opacity:60,start:4,opacityKeys:[{t:0,v:100},{t:1,v:0},{t:3,v:80}]};
  assert.deepEqual([2,4,4.5,5,6,7,8].map(t=>D.opacityAt(l,t)),[60,60,30,0,24,48,48]);
  assert.equal(l.opacity,60); assert.equal(D.opacityAt({opacity:73},22),73);
  const trimmed={...l,start:5.3,opacityKeyOffset:1.3};
  for(const t of [5.3,5.8,6.7,7]) assert.equal(D.opacityAt(trimmed,t),D.opacityAt(l,t));
  const moved={...l,start:14}; assert.equal(D.opacityAt(moved,14.5),30);
});
test('round trip preserves editable text, rejects malformed keys and retains the trim',()=>{
  const project=D.create('square');project.layers=[D.layer('text',{text:'LIVE',opacityKeyOffset:.2,opacityKeys:[null,{t:1,v:NaN},{t:2,v:-5},{t:0,v:20},{t:0,v:120}]})];
  const out=D.normalize(JSON.parse(JSON.stringify(project))).layers[0];assert.equal(out.text,'LIVE'); assert.equal(out.opacityKeyOffset,.2);
  assert.equal(JSON.stringify(out.opacityKeys),JSON.stringify([{t:0,v:100},{t:2,v:0}]));
  delete project.layers[0].opacityKeys;assert.ok(!('opacityKeys' in D.normalize(project).layers[0]));
});
