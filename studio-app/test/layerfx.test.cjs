const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs'), {join} = require('node:path'), {runInNewContext} = require('node:vm');
const raw = runInNewContext(readFileSync(join(__dirname,'..','layerfx.js'),'utf8')+'\nStudioLayerFx');
const F = Object.fromEntries(Object.entries(raw).map(([k,v]) => [k,typeof v === 'function' ? (...a) => { const r = v(...a); return r === undefined ? r : JSON.parse(JSON.stringify(r)); } : JSON.parse(JSON.stringify(v))]));
const near = (a,b,t = 1e-6) => assert.ok(Math.abs(a-b) <= t,a+' vs '+b);

test('style: unknown keys dropped, numbers clamped, colours validated, empty is null',() => {
  assert.equal(F.normalizeStyle(null),null); assert.equal(F.normalizeStyle({}),null); assert.equal(F.normalizeStyle([]),null);
  assert.equal(F.normalizeStyle({bogus:{a:1}}),null);
  const s = F.normalizeStyle({shadow:{color:'#FF0000',opacity:900,x:-9999,y:'n',blur:-3,extra:1},stroke:{width:1000,color:'red'}});
  assert.deepEqual(s.shadow,{color:'#ff0000',opacity:100,x:-500,y:12,blur:0});
  assert.deepEqual(s.stroke,{color:'#ffffff',opacity:100,width:80});
  assert.ok(!('glow' in s));
});
test('setEffect turns effects on with defaults and off to undefined',() => {
  let s = F.setEffect(undefined,'shadow',true); assert.deepEqual(s.shadow,F.DEFAULTS.shadow);
  s = F.setEffect(s,'glow',true); assert.deepEqual(Object.keys(s),['shadow','glow']);
  s = F.setEffect(s,'shadow',false); s = F.setEffect(s,'glow',false); assert.equal(s,undefined);
  assert.ok(F.hasStyle({style:{shadow:F.DEFAULTS.shadow}})); assert.ok(!F.hasStyle({})); assert.ok(!F.hasStyle({style:{}}));
});
test('setParam clamps and ignores unknown parameters',() => {
  const s = F.setEffect(undefined,'stroke',true);
  assert.equal(F.setParam(s,'stroke','width',500).stroke.width,80);
  assert.equal(F.setParam(s,'stroke','color','#00ff00').stroke.color,'#00ff00');
  assert.equal(F.setParam(s,'stroke','color','nope').stroke.color,'#ffffff');
  assert.deepEqual(F.setParam(s,'stroke','blur',4),s); assert.deepEqual(F.setParam(s,'shadow','blur',4),s);
});
test('reach covers shadow offset plus blur, glow, and stroke',() => {
  assert.equal(F.reach(undefined),0);
  assert.equal(F.reach({shadow:{x:30,y:40,blur:10}}),70);
  assert.equal(F.reach({glow:{blur:30},stroke:{width:10}}),60);
});
test('mask: kinds validated, bitmap must be a png data url, layer needs a reference',() => {
  assert.equal(F.normalizeMask({kind:'nope'}),null); assert.equal(F.normalizeMask(null),null);
  assert.equal(F.normalizeMask({kind:'layer'}),null);
  assert.deepEqual(F.normalizeMask({kind:'layer',ref:'abc',channel:'luma',invert:true}),{kind:'layer',invert:true,ref:'abc',channel:'luma'});
  assert.equal(F.normalizeMask({kind:'bitmap',src:'https://evil/x.png'}),null);
  assert.equal(F.normalizeMask({kind:'bitmap',src:'data:image/svg+xml;base64,AAAA'}),null);
  assert.equal(F.normalizeMask({kind:'bitmap',src:'data:image/png;base64,iVBOR'}).kind,'bitmap');
  const e = F.normalizeMask({kind:'ellipse',w:-5,h:1e9,feather:5000,x:'a'}); assert.equal(e.w,1); assert.equal(e.h,16384); assert.equal(e.feather,2000); assert.equal(e.x,0);
});
test('rect and ellipse coverage, feather and invert',() => {
  const r = F.newMask('rect',1000,1000); r.feather = 0;
  assert.equal(F.coverage(r,500,500),1); assert.equal(F.coverage(r,50,50),0);
  r.invert = true; assert.equal(F.coverage(r,500,500),0); assert.equal(F.coverage(r,50,50),1);
  const e = {kind:'ellipse',x:0,y:0,w:200,h:100,feather:0,invert:false};
  assert.equal(F.coverage(e,100,50),1); assert.equal(F.coverage(e,2,2),0,'corner of the box is outside the ellipse');
  const soft = {...e,feather:40}; near(F.coverage(soft,0,50),.5,.01); assert.ok(F.coverage(soft,100,50) === 1); assert.ok(F.coverage(soft,-60,50) < .01);
});
test('gradient coverage fades from 1 at the start to 0 at the end',() => {
  const g = {kind:'gradient',from:[0,0],to:[0,100],invert:false};
  near(F.coverage(g,5,0),1); near(F.coverage(g,5,50),.5); near(F.coverage(g,5,100),0); near(F.coverage(g,5,300),0); near(F.coverage(g,5,-50),1);
  near(F.coverage({...g,invert:true},5,25),.25);
});

/* the document model carries styles and masks through normalize and drops what it should */
const D = runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','layerfx','document'].map(n => readFileSync(join(__dirname,'..',n+'.js'),'utf8')).join('\n')+'\n({D:StudioDocument})',{crypto:require('node:crypto').webcrypto,structuredClone}).D;
const base = {format:'n0ise-studio',version:2,ratio:'square'};
const lay = (id,type,extra = {}) => ({id,type,name:id,visible:true,opacity:100,blend:'source-over',x:0,y:0,scale:100,rotation:0,...extra});
test('normalize keeps clean styles and masks on a shape and survives JSON',() => {
  const doc = D.normalize({...base,layers:[lay('a','shape',{shape:'rectangle',width:100,height:100,fill:'#ff0000',style:{shadow:{blur:999,color:'#112233',junk:1}},mask:{kind:'ellipse',x:0,y:0,w:100,h:100,feather:10}})]},v => v);
  const l = doc.layers[0];
  assert.equal(l.style.shadow.blur,200); assert.equal(l.style.shadow.color,'#112233'); assert.ok(!('junk' in l.style.shadow)); assert.equal(l.mask.kind,'ellipse');
  const again = D.normalize(JSON.parse(JSON.stringify(doc)),v => v); assert.deepEqual(JSON.parse(JSON.stringify(again.layers[0].style)),JSON.parse(JSON.stringify(l.style)));
});
test('normalize refuses a mask that points at its own layer, bad styles, and styles on adjustments or groups',() => {
  const doc = D.normalize({...base,layers:[lay('a','shape',{shape:'rectangle',width:1,height:1,mask:{kind:'layer',ref:'a'},style:'bad'}),
    lay('adj','adjustment',{style:{shadow:{}}}),lay('c','crt')]},v => v);
  assert.ok(!doc.layers[0].mask && !doc.layers[0].style && !doc.layers[1].style);
});

test('linked mask status identifies a deleted source without erasing the editable reference',()=>{
  const target=lay('photo','shape',{mask:{kind:'layer',ref:'stencil',channel:'alpha',invert:false}});
  const stencil=lay('stencil','shape',{name:'Circle stencil',visible:false});
  const info=F.maskLinkInfo([target,stencil],target); assert.equal(info.status,'linked'); assert.equal(info.source.name,'Circle stencil');
  assert.equal(F.maskLinkInfo([target],target).status,'missing'); assert.equal(target.mask.ref,'stencil');
  stencil.name='Renamed stencil'; assert.equal(F.maskLinkInfo([target,stencil],target).source.name,'Renamed stencil');
  stencil.mask={kind:'layer',ref:'photo'}; assert.equal(F.maskLinkInfo([target,stencil],target).status,'invalid');
  assert.equal(F.maskLinkInfo([stencil],lay('unmasked','shape')),null);
});
