/* Studio tool registry: every tool is described, validated and runs on project JSON. No browser. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deepEqual as same} from 'node:assert';   /* the registry runs in a vm realm: compare by value, not prototype */
import {Registry as R} from '../../tools/design/studio.mjs';
const blank = () => R.blank(1080,1350,'#101010');
const run = (cmds,p = blank(),assets) => R.run(p,cmds,{assets});
const msg = fn => { try { fn(); } catch (e) { assert.ok(e.design,'a message, not a crash: '+e.message); return e.message; } assert.fail('expected a rejection'); };

test('describe lists every tool with typed parameters', () => {
  const d = R.describe(); assert.equal(d.registry,1); assert.ok(d.tools.length >= 30);
  const names = d.tools.map(t => t.name); assert.equal(new Set(names).size,names.length);
  for (const t of d.tools) {
    assert.ok(t.title && t.group && t.summary,t.name); assert.equal(t.params.type,'object');
    for (const [k,s] of Object.entries(t.params.properties)) { assert.ok(s.type,`${t.name}.${k} has a type`); if (s.type === 'number' || s.type === 'integer') assert.ok(Number.isFinite(s.minimum) && Number.isFinite(s.maximum),`${t.name}.${k} has a range`); }
    for (const r of t.required) assert.ok(r in t.params.properties || r === 'layer',`${t.name} requires a known parameter ${r}`);
  }
  assert.ok(d.enums.font.includes('Anton') && d.enums.blend.includes('multiply') && d.enums.adjustment.includes('exposure'));
  JSON.stringify(d);                                         /* plain JSON, publishable as a file */
});
test('every adjustment in Studio has a tool, with ranges taken from the adjustment itself', () => {
  const d = R.describe(), exp = d.tools.find(t => t.name === 'adjust.exposure').params.properties.exposure;
  same([exp.minimum,exp.maximum,exp.default],[-4,4,0]);
});
test('every tool with an example runs on a project with the layers it needs', () => {
  const base = run([{tool:'text.add',args:{text:'Hi',id:'text-1'}},{tool:'shape.add',args:{width:200,height:200,id:'shape-1'}},{tool:'adjust.exposure',args:{exposure:.2,id:'exposure-1'}}]).project;
  const assets = {photo:{src:'data:image/png;base64,iVBORw0KGgo=',width:100,height:50}};
  for (const t of R.describe().tools) { if (!t.example) continue; const r = R.run(base,[{tool:t.name,args:t.example}],{assets}); assert.equal(r.results[0].ok,true,t.name); }
});
test('building a design: shapes, text, style, adjustment, ordering', () => {
  const r = run([{tool:'shape.add',args:{shape:'ellipse',x:540,y:560,width:600,height:600,fill:'#FF3B30',id:'sun'}},{tool:'text.add',args:{text:'HELLO',font:'Anton',fontSize:200,x:540,y:1000,id:'title'}},
    {tool:'style.set',args:{layer:'title',effect:'shadow',blur:30}},{tool:'adjust.vibrance',args:{vibrance:40,id:'vib'}},{tool:'layer.reorder',args:{layer:'sun',to:'top'}}]);
  same(r.project.layers.map(l => l.id),['sun','vib','title','background']);
  const sun = r.project.layers[0]; assert.equal(sun.fill,'#ff3b30'); assert.equal(sun.x,0); assert.equal(sun.y,-115);   /* canvas px -> offset from centre */
  assert.equal(r.project.layers[2].style.shadow.blur,30); assert.equal(r.project.layers[1].adj.vibrance,40);
  same(new Set(r.changed),new Set(['sun','title','vib']));
});
test('commands are all or nothing and the input is never mutated', () => {
  const p = blank(), before = JSON.stringify(p);
  msg(() => run([{tool:'text.add',args:{text:'ok'}},{tool:'text.edit',args:{layer:'missing',text:'x'}}],p));
  assert.equal(JSON.stringify(p),before);
});
test('bad input says what to fix', () => {
  assert.match(msg(() => run([{tool:'nope.tool'}])),/unknown tool/);
  assert.match(msg(() => run([{tool:'text.add',args:{text:'x',font:'Comic Nonsense'}}])),/font must be one of/);
  assert.match(msg(() => run([{tool:'adjust.exposure',args:{exposure:99}}])),/from -4 to 4/);
  assert.match(msg(() => run([{tool:'shape.add',args:{width:10}}])),/"height" is required/);
  assert.match(msg(() => run([{tool:'shape.add',args:{width:10,height:10,fill:'red'}}])),/#rrggbb/);
  assert.match(msg(() => run([{tool:'text.add',args:{text:'x',bogus:1}}])),/no parameter "bogus"/);
  assert.match(msg(() => run([{tool:'text.add',args:{text:'x',id:'Bad Id'}}])),/not in the right form/);
  assert.match(msg(() => run([{tool:'text.add',args:{text:'x',font:'Anton',fontWeight:300}}])),/no weight/);
  assert.match(msg(() => run([{tool:'image.add',args:{asset:'x',width:10}}])),/was not provided/);
  assert.match(msg(() => run([{tool:'layer.move',args:{layer:'background',dx:1}}])),/cannot be moved/);
  assert.match(msg(() => run([])),/non-empty/);
  assert.match(msg(() => run(Array(61).fill({tool:'canvas.rename',args:{name:'a'}}))),/at most 60/);
});
test('layer targeting: ids are stable, duplicates and deletes work, ids cannot collide', () => {
  const p = run([{tool:'text.add',args:{text:'a',id:'one'}}]).project;
  assert.match(msg(() => run([{tool:'text.add',args:{text:'b',id:'one'}}],p)),/already exists/);
  const r = run([{tool:'layer.duplicate',args:{layer:'one',dy:100,id:'two'}},{tool:'layer.delete',args:{layer:'one'}}],p);
  same(r.project.layers.map(l => l.id),['two','background']);
});
test('canvas, background and layer properties', () => {
  const r = run([{tool:'canvas.resize',args:{width:1920,height:1080}},{tool:'background.set',args:{fill:'#ffffff'}},{tool:'text.add',args:{text:'a',id:'tx'}},{tool:'layer.set',args:{layer:'tx',opacity:40,blend:'multiply',visible:false,locked:true}}]);
  same(r.project.size,[1920,1080]); assert.equal(r.project.layers.find(l => l.type === 'background').fill,'#ffffff');
  const t = r.project.layers.find(l => l.id === 'tx'); assert.equal(t.opacity,40); assert.equal(t.blend,'multiply'); assert.equal(t.visible,false); assert.equal(t.locked,true);
  assert.match(msg(() => run([{tool:'canvas.resize',args:{width:5000,height:100}}])),/from 64 to 4096/);
});
test('adjust.set changes only what is given', () => {
  const p = run([{tool:'adjust.exposure',args:{exposure:1,gamma:1.5,id:'exp'}}]).project;
  const r = run([{tool:'adjust.set',args:{layer:'exp',params:{exposure:2}}}],p), l = r.project.layers.find(x => x.id === 'exp');
  assert.equal(l.adj.exposure,2); assert.equal(l.adj.gamma,1.5);
  assert.match(msg(() => run([{tool:'adjust.set',args:{layer:'exp',params:{nope:1}}}],p)),/no parameter "nope"/);
});
