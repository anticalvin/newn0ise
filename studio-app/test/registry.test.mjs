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
  const assets = {photo:{src:'data:image/png;base64,iVBORw0KGgo=',width:100,height:50}};
  const base = run([{tool:'text.add',args:{text:'Hi',id:'text-1'}},{tool:'shape.add',args:{width:200,height:200,id:'shape-1'}},{tool:'adjust.exposure',args:{exposure:.2,id:'exposure-1'}},{tool:'image.add',args:{asset:'photo',width:300,id:'image-1'}}],blank(),assets).project;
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

/* ---- batch 1: layout, masks, composing ---- */
const base1 = () => run([{tool:'shape.add',args:{width:200,height:100,id:'box1',x:100,y:100}},{tool:'shape.add',args:{width:200,height:100,id:'box2',x:400,y:400}},{tool:'shape.add',args:{width:200,height:100,id:'box3',x:900,y:1000}},
  {tool:'text.add',args:{text:'Hello',id:'title',fontSize:100}}]).project;
const at = (p,id) => p.layers.find(l => l.id === id);
test('layer.align puts a layer on an edge with a margin', () => {
  const p = base1(), r = run([{tool:'layer.align',args:{layer:'box1',to:'left',margin:40}},{tool:'layer.align',args:{layer:'box1',to:'bottom',margin:50}},{tool:'layer.align',args:{layer:'box2',to:'center'}}],p).project;
  assert.equal(at(r,'box1').x,40+100-540); assert.equal(at(r,'box1').y,1350-50-50-675); assert.equal(at(r,'box2').x,0);
  assert.match(msg(() => run([{tool:'layer.align',args:{layer:'background',to:'left'}}],p)),/text, shape and image/);
});
test('layer.distribute spaces centres evenly', () => {
  const r = run([{tool:'layer.distribute',args:{layers:['box1','box2','box3'],axis:'horizontal'}}],base1()).project;
  assert.equal(at(r,'box2').x,(at(r,'box1').x+at(r,'box3').x)/2); assert.match(msg(() => run([{tool:'layer.distribute',args:{layers:['box1','box2'],axis:'vertical'}}],base1())),/at least 3|minItems|3/);
});
test('layer.fit covers and contains', () => {
  const p = base1(), cov = run([{tool:'layer.fit',args:{layer:'box1'}}],p).project, con = run([{tool:'layer.fit',args:{layer:'box1',mode:'contain'}}],p).project;
  assert.equal(at(cov,'box1').height,1350); assert.equal(at(cov,'box1').width,2700); assert.equal(at(con,'box1').width,1080); assert.equal(at(con,'box1').height,540);
});
test('layer.crop and groups', () => {
  const assets = {photo:{src:'data:image/png;base64,iVBORw0KGgo=',width:100,height:50}};
  const p = run([{tool:'image.add',args:{asset:'photo',width:400,id:'pic1'}}],blank(),assets).project, c = run([{tool:'layer.crop',args:{layer:'pic1',left:.25,right:.25}}],p).project;
  same(at(c,'pic1').crop,[.25,0,.5,1]); assert.equal(at(c,'pic1').width,200);
  assert.match(msg(() => run([{tool:'layer.crop',args:{layer:'pic1',left:.6,right:.6}}],p)),/leaves nothing/);
  const g = run([{tool:'layer.group',args:{layers:['box1','box3'],name:'Boxes',id:'grp'}}],base1()).project;
  assert.equal(at(g,'box1').group,'grp'); assert.equal(at(g,'box3').group,'grp'); assert.equal(g.layers.findIndex(l => l.id === 'grp') < g.layers.findIndex(l => l.id === 'box1'),true);
  const u = run([{tool:'layer.ungroup',args:{layer:'grp'}}],g).project; assert.equal(at(u,'grp'),undefined); assert.equal(at(u,'box1').group,undefined);
});
test('masks: rect, gradient, layer; clear; cannot mask an adjustment', () => {
  const p = base1(), r = run([{tool:'mask.set',args:{layer:'box1',kind:'ellipse',x:50,y:50,w:300,h:200,feather:10}},{tool:'mask.set',args:{layer:'box2',kind:'gradient',toY:900}},{tool:'mask.set',args:{layer:'box3',kind:'layer',ref:'box1',channel:'luma'}}],p).project;
  assert.equal(at(r,'box1').mask.kind,'ellipse'); assert.equal(at(r,'box1').mask.w,300); assert.equal(at(r,'box2').mask.kind,'gradient'); assert.equal(at(r,'box3').mask.ref,'box1');
  assert.equal(at(run([{tool:'mask.clear',args:{layer:'box1'}}],r).project,'box1').mask,undefined);
  const adj = run([{tool:'adjust.exposure',args:{exposure:1,id:'ex1'}}],p).project;
  assert.match(msg(() => run([{tool:'mask.set',args:{layer:'ex1',kind:'rect'}}],adj)),/cannot be masked/); assert.match(msg(() => run([{tool:'mask.set',args:{layer:'box1',kind:'layer'}}],p)),/needs ref/);
});
test('adjust.clip limits an adjustment to a layer and refuses bad targets', () => {
  const p = run([{tool:'adjust.exposure',args:{exposure:1,id:'ex1'}}],base1()).project, r = run([{tool:'adjust.clip',args:{layer:'ex1',target:'title'}}],p).project;
  assert.equal(at(r,'ex1').clip,'title'); assert.equal(at(run([{tool:'adjust.clip',args:{layer:'ex1',target:''}}],r).project,'ex1').clip,undefined);
  assert.match(msg(() => run([{tool:'adjust.clip',args:{layer:'ex1',target:'ex1'}}],p)),/./);
});
test('gradient.add builds stops from canvas pixels', () => {
  const r = run([{tool:'gradient.add',args:{id:'grad',stops:[{at:1,color:'#101010'},{at:0,color:'#FF3B30'}],kind:'radial',fromX:540,fromY:675,toX:540,toY:1350}}]).project, g = at(r,'grad').gradient;
  assert.equal(g.kind,'radial'); assert.equal(g.radialMode,'center'); assert.equal(g.stops[0].color,'#ff3b30'); same(g.from,[0,0]); same(g.to,[0,675]);
  assert.match(msg(() => run([{tool:'gradient.add',args:{stops:[{at:0,color:'#ffffff'}]}}])),/at least 2|minItems|stops/);
  assert.match(msg(() => run([{tool:'gradient.add',args:{stops:[{at:2,color:'#ffffff'},{at:0,color:'#000000'}]}}])),/from 0 to 1/);
});
test('text.style and text.stack', () => {
  const p = base1(), r = run([{tool:'text.style',args:{layer:'title',letterSpacing:12,warp:'arc',bend:50}}],p).project;
  assert.equal(at(r,'title').letterSpacing,12); same(at(r,'title').warp,{style:'arc',bend:50}); assert.equal(at(run([{tool:'text.style',args:{layer:'title',warp:'none'}}],r).project,'title').warp,undefined);
  const s = run([{tool:'text.stack',args:{lines:['A','B','C'],fontSize:100,id:'ln',lineHeight:1.5}}]).project;
  same(['ln-3','ln-2','ln-1'],s.layers.filter(l => l.id.startsWith('ln')).map(l => l.id)); assert.equal(at(s,'ln-2').y,0); assert.equal(at(s,'ln-1').y,-150); assert.equal(at(s,'ln-3').y,150);
});
test('canvas colour mode and ppi', () => {
  const r = run([{tool:'canvas.colour_mode',args:{mode:'bitmap',level:100}},{tool:'canvas.ppi',args:{ppi:300}}]).project; assert.equal(r.mode,'bitmap'); assert.equal(r.bitmap.level,100); assert.equal(r.ppi,300);
  assert.equal(run([{tool:'canvas.colour_mode',args:{mode:'rgb'}}],r).project.mode,undefined);
});

test('group duplicate returns actual editable members and rebinds internal masks and clips', () => {
  const p = run([
    {tool:'shape.add',args:{id:'shape-1',width:40,height:40}},
    {tool:'shape.add',args:{id:'shape-2',width:20,height:20}},
    {tool:'mask.set',args:{layer:'shape-1',kind:'layer',ref:'shape-2'}},
    {tool:'adjust.exposure',args:{id:'tone',exposure:1}},
    {tool:'adjust.clip',args:{layer:'tone',target:'shape-1'}},
    {tool:'layer.group',args:{id:'kit',layers:['shape-1','shape-2','tone']}}
  ]).project;
  const r=run([{tool:'layer.duplicate',args:{layer:'kit',id:'variant',dx:14,dy:7}}],p);
  const header=at(r.project,'variant'); assert.equal(header.type,'group');
  const kids=r.project.layers.filter(l=>l.group===header.id); assert.equal(kids.length,3);
  const masked=kids.find(l=>l.mask), tone=kids.find(l=>l.type==='adjustment');
  assert.ok(kids.some(l=>l.id===masked.mask.ref && l!==masked)); assert.equal(tone.clip,masked.id);
  assert.equal(masked.x,at(p,'shape-1').x+14); assert.equal(masked.y,at(p,'shape-1').y+7);
  assert.ok(r.changed.every(id=>at(r.project,id))); assert.equal(new Set(kids.map(k=>k.id)).size,3);
  assert.equal(at(p,'shape-1').mask.ref,'shape-2'); assert.ok(!at(p,'variant'));
  // Copying a member alone does not duplicate the group or its genuinely external mask.
  const single=run([{tool:'layer.duplicate',args:{layer:'shape-1',id:'single'}}],p).project;
  assert.equal(at(single,'single').group,'kit'); assert.equal(at(single,'single').mask.ref,'shape-2');
  const big={...p,layers:[...p.layers,...Array.from({length:114},(_,i)=>({...at(p,'shape-2'),id:'filler-'+i,group:undefined}))]};
  const before=JSON.stringify(big);
  assert.match(msg(()=>run([{tool:'layer.duplicate',args:{layer:'kit',id:'toolarge'}}],big)),/120 layers/);
  assert.equal(JSON.stringify(big),before,'over-budget duplication changes nothing');
});

test('layer masks reject self, unavailable targets and circular links without rewriting the source', () => {
  const p = base1(), bad = (layer,ref,project = p) => msg(() => run([{tool:'mask.set',args:{layer,kind:'layer',ref}}],project));
  assert.match(bad('box1','box1'),/cannot mask itself/);
  assert.match(bad('box1','missing'),/source layer is missing/);
  assert.match(bad('box1','background'),/picture layer/);
  const linked = run([{tool:'mask.set',args:{layer:'box1',kind:'layer',ref:'box2'}},{tool:'mask.set',args:{layer:'box2',kind:'layer',ref:'box3'}}],p).project;
  const before = JSON.stringify(linked); assert.match(bad('box3','box1',linked),/circular mask/); assert.equal(JSON.stringify(linked),before);
  const locked = run([{tool:'layer.set',args:{layer:'box1',locked:true}}],p).project;
  assert.match(bad('box1','box2',locked),/Unlock/);
  same(at(linked,'box1').mask,{kind:'layer',ref:'box2',channel:'alpha',invert:false});
  assert.equal(at(p,'box1').mask,undefined);
});
test('motion and live effects: an assistant can animate a design and keyframe an effect', () => {
  const r = run([{tool:'text.add',args:{text:'HELLO',id:'title'}},{tool:'shape.add',args:{width:200,height:200,id:'dot'}},{tool:'motion.timing',args:{duration:6,bpm:100}},{tool:'motion.auto',args:{style:'punchy'}},{tool:'motion.loop',args:{layer:'dot',style:'beat'}},
    {tool:'motion.keys',args:{layer:'dot',property:'x',keys:[{t:0,v:0},{t:2,v:1080,ease:'spring'}]}},{tool:'effect.find',args:{query:'threshold'}},{tool:'effect.add',args:{layer:'title',effect:'threshold'}}]);
  const at = id => r.project.layers.find(l => l.id === id), hit = r.results[6].effects.find(e => e.id === 'threshold'), slide = hit.params.find(p => p.max !== undefined);
  same(at('dot').anim.tracks.x.map(k => k.v),[-540,540]); assert.equal(at('dot').anim.loop.p,'beat'); assert.ok(at('title').anim.in); assert.ok(r.project.time > 0,'rests on a complete frame');
  const add = r.results[7]; assert.equal(add.node,'e1');
  const k = run([{tool:'motion.keys',args:{layer:'title',property:add.path+slide.k,keys:[{t:0,v:slide.min},{t:1,v:slide.max}]}},{tool:'effect.set',args:{layer:'title',values:{[slide.label]:slide.max}}}],r.project).project;
  assert.equal(k.layers.find(l => l.id === 'title').anim.tracks['fx.e1.'+slide.k].length,2);
  const off = run([{tool:'effect.remove',args:{layer:'title'}}],k).project.layers.find(l => l.id === 'title'); assert.equal(off.chain.nodes.some(n => n.type === 'effect'),false); assert.ok(off.chain.edges.some(e => e.to === 'output'));
  assert.match(msg(() => run([{tool:'effect.add',args:{layer:'title',effect:'thresh'}}],r.project)),/Close: .*threshold/);
  assert.match(msg(() => run([{tool:'motion.in',args:{layer:'dot',style:'letters'}}],r.project)),/works on text/);
});
