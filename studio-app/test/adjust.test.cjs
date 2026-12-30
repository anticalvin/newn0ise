/* Shared adjustments: one definition, same pixels from an adjustment layer and from a Graph node. No DOM needed. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const src = f => readFileSync(join(__dirname,'..',f),'utf8');
const ctx = runInNewContext(['curves','adjust','looks','lutlib','procgraph'].map(n => src(n+'.js')).join('\n')+'\n({StudioCurves,StudioAdjust,StudioLooks,StudioLutLib,StudioProc})');
const {StudioAdjust:A,StudioLooks:K,StudioLutLib:Lib,StudioProc:G,StudioCurves:C} = ctx;
const plain = v => JSON.parse(JSON.stringify(v));
const photo = (W,H) => { const o = new Uint8ClampedArray(W*H*4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y*W+x)*4; o[i] = x/W*255; o[i+1] = y/H*255; o[i+2] = (x+y)%256; o[i+3] = (x*7+y)%256; } return o; };
const sources = () => (kind,type,id,W,H) => kind === 'key' ? [id,1] : id === 'photo' ? photo(W,H) : null;
const viaGraph = (type,params,W = 24,H = 18) => {
  const g = G.create(), img = G.createNode('image'), n = G.createNode(type); img.params.layer = 'photo'; Object.assign(n.params,params); g.nodes.push(img,n);
  G.connect(g,img.id,n.id,'input'); G.connect(g,n.id,'output','input');
  const rt = new G.Runtime(g,{source:sources()}); rt.source = sources(); const r = rt.render(0,W,H); assert.equal(r.errors.size,0,[...r.errors.values()].join()); return r.image;
};

test('defaults are the identity and alpha is never touched',() => {
  for (const kind of ['levels','posterize','curves','lut']) {
    if (kind === 'posterize') continue;   /* posterize's default of 4 levels is a real effect, not an identity */
    const px = photo(8,8), before = [...px]; A.apply(kind,px,A.defaults(kind));
    assert.deepEqual([...px].filter((_,i) => i%4 !== 3),before.filter((_,i) => i%4 !== 3),kind+' default changes nothing');
    assert.ok(A.isIdentity(kind,A.defaults(kind)),kind);
  }
  for (const kind of ['levels','threshold','posterize','curves','lut']) { const px = photo(8,8), a0 = [...px].filter((_,i) => i%4 === 3); A.apply(kind,px,{...A.defaults(kind),level:90,black:30,white:200,levels:3}); assert.deepEqual([...px].filter((_,i) => i%4 === 3),a0,kind+' alpha'); }
});
test('normalize clamps, rounds integer parameters and keeps white above black',() => {
  assert.deepEqual(plain(A.normalize('levels',{black:300,white:5,gamma:99})),{black:254,gamma:4,white:255});
  assert.deepEqual(plain(A.normalize('posterize',{levels:2.6})),{levels:3});
  assert.deepEqual(plain(A.normalize('threshold',{level:'x'})),{level:128});
});
test('Levels in Layers and in Graph give the same pixels',() => {
  const p = {black:20,white:230,gamma:1.4}, W = 24, H = 18, direct = A.apply('levels',photo(W,H),p);
  assert.deepEqual([...viaGraph('levels',p)],[...direct]);
});
test('Posterize in Layers and in Graph give the same pixels, and amount mixes with the original',() => {
  const direct = A.apply('posterize',photo(24,18),{levels:3});
  assert.deepEqual([...viaGraph('posterize',{levels:3})],[...direct]);
  const half = A.apply('posterize',photo(24,18),{levels:3},.5), src = photo(24,18);
  for (let i = 0; i < src.length; i += 4) assert.ok(Math.abs(half[i]-(src[i]+(direct[i]-src[i])*.5)) <= 1);
});
test('Color lookup: the Neutral LUT is exact, a film look matches between Layers and Graph',() => {
  const neutral = {lut:{name:Lib.list[0].name,cube:Lib.cube(Lib.list[0].name)},amount:100}, px = photo(16,16), keep = [...px];
  A.apply('lut',px,neutral); assert.deepEqual([...px],keep,'neutral identity');
  const look = 'Teal and orange blockbuster', direct = A.apply('lut',photo(24,18),{lut:{name:look,cube:Lib.cube(look)},amount:100});
  assert.notDeepEqual([...direct],[...photo(24,18)],'the look changes colour');
  assert.deepEqual([...viaGraph('lut',{look})],[...direct],'Graph == Layers');
  const half = A.apply('lut',photo(24,18),{lut:{name:look,cube:Lib.cube(look)},amount:50}), full = [...direct], src = photo(24,18);
  for (let i = 0; i < src.length; i += 4) assert.ok(Math.abs(half[i]-(src[i]+(full[i]-src[i])*.5)) <= 1.5,'amount 50% is halfway');
});
test('Curves through the shared catalogue equals StudioCurves directly',() => {
  const s = C.normalize({rgb:[[0,0],[.3,.15],[.8,.9],[1,1]],g:[[0,.1],[1,.9]]});
  assert.deepEqual([...A.apply('curves',photo(12,12),{curves:s})],[...C.apply(photo(12,12),s)]);
  assert.deepEqual([...viaGraph('curves',{curve:s})],[...C.apply(photo(24,18),s)]);
});
test('Adjustment layers normalise through the same definitions, and plugin kinds register safely',() => {
  assert.deepEqual(plain(K.normalizeAdj({kind:'levels',black:10,white:200,gamma:1})),{kind:'levels',black:10,gamma:1,white:200});
  assert.equal(K.normalizeAdj({kind:'nope'}).kind,'look');
  assert.equal(K.normalizeAdj({kind:'lut',lut:{name:'Mine',cube:'x'},amount:40}).lut.name,'Mine','a loaded LUT is kept, not dropped');
  assert.throws(() => A.register('levels',{params:[],apply() {}}),/unique/);
  assert.throws(() => A.register('bad-one',{params:[{k:'a',t:'curve'}],apply() {}}),/numeric/);
  A.register('warm',{label:'Warm',params:[{k:'amt',label:'Warmth',min:0,max:100,def:0,step:1,unit:'%'}],apply(px,p) { for (let i = 0; i < px.length; i += 4) px[i] = Math.min(255,px[i]+p.amt); }});
  const px = new Uint8ClampedArray([10,10,10,255]); A.apply('warm',px,{amt:20}); assert.equal(px[0],30);
  assert.equal(K.normalizeAdj({kind:'warm',amt:500}).amt,100);
});

test('Image mode: gray and bitmap are a final stage, alpha is kept, RGB is untouched, settings persist',() => {
  const {webcrypto} = require('node:crypto');
  const D = runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','anim','document'].map(n => src(n+'.js')).join('\n')+'\n({D:StudioDocument})',{crypto:webcrypto,structuredClone}).D;
  const px = photo(10,10), keep = [...px];
  A.applyMode(px,{}); assert.deepEqual([...px],keep,'no mode = untouched');
  A.applyMode(px,{mode:'rgb'}); assert.deepEqual([...px],keep);
  const g = A.applyMode(new Uint8ClampedArray(keep),{mode:'gray'});
  for (let i = 0; i < g.length; i += 4) { assert.ok(g[i] === g[i+1] && g[i+1] === g[i+2]); assert.equal(g[i+3],keep[i+3]); assert.equal(g[i],Math.round(.2126*keep[i]+.7152*keep[i+1]+.0722*keep[i+2])); }
  const b = A.applyMode(new Uint8ClampedArray(keep),{mode:'bitmap',bitmap:{level:100}});
  for (let i = 0; i < b.length; i += 4) { assert.ok(b[i] === 0 || b[i] === 255); assert.equal(b[i+3],keep[i+3]); assert.equal(b[i],g[i] >= 100 ? 255 : 0); }
  const doc = D.normalize({format:'n0ise-studio',version:2,ratio:'square',layers:[],ppi:300,mode:'bitmap',bitmap:{level:90}},v => v);
  assert.equal(doc.ppi,300); assert.equal(doc.mode,'bitmap'); assert.equal(doc.bitmap.level,90);
  const plainDoc = D.normalize({format:'n0ise-studio',version:2,ratio:'square',layers:[]},v => v);
  assert.ok(!('mode' in plainDoc) && !('ppi' in plainDoc),'old projects gain nothing');
  assert.equal(D.normalize({format:'n0ise-studio',version:2,ratio:'square',layers:[],mode:'cmyk'},v => v).mode,undefined,'unknown modes are not invented');
});

const CTX = (W,H) => ({w:W,h:H,scale:1});
const rgba = (...v) => new Uint8ClampedArray(v);
test('catalogue: every adjustment keeps alpha, and its default is the identity where it should be',() => {
  for (const kind of ['brightcontrast','exposure','vibrance','huesat','colorbalance','replacecolor','channelmixer','shadowhighlight','unsharp']) {
    const d = A.defaults(kind); if (kind === 'shadowhighlight') d.shadows = 0; if (kind === 'unsharp') d.amount = 0;
    const px = photo(12,12), keep = [...px]; A.apply(kind,px,d,1,CTX(12,12)); assert.deepEqual([...px],keep,kind+' default is the identity');
  }
  for (const kind of Object.keys(A.defs)) {
    const px = photo(12,12), a0 = [...px].filter((_,i) => i%4 === 3); A.apply(kind,px,A.defaults(kind),1,CTX(12,12));
    assert.deepEqual([...px].filter((_,i) => i%4 === 3),a0,kind+' alpha');
    assert.ok(A.def(kind).label && A.def(kind).group,kind+' has a label and a group');
  }
});
test('catalogue: each adjustment does what its name says',() => {
  const mid = rgba(128,128,128,255);
  assert.ok(A.apply('brightcontrast',new Uint8ClampedArray(mid),{brightness:40,contrast:0})[0] > 128);
  assert.ok(A.apply('brightcontrast',rgba(200,200,200,255),{brightness:0,contrast:50})[0] > 200 && A.apply('brightcontrast',rgba(60,60,60,255),{brightness:0,contrast:50})[0] < 60);
  const up = A.apply('exposure',new Uint8ClampedArray(mid),{exposure:1,offset:0,gamma:1})[0], down = A.apply('exposure',new Uint8ClampedArray(mid),{exposure:-1,offset:0,gamma:1})[0];
  assert.ok(up > 128 && down < 128); assert.ok(Math.abs(Math.pow(up/255,2.2)/Math.pow(128/255,2.2)-2) < .08,'+1 EV doubles linear light');
  const dull = rgba(140,120,110,255), vivid = rgba(250,20,20,255);
  const spread = px => Math.max(px[0],px[1],px[2])-Math.min(px[0],px[1],px[2]);
  assert.ok(spread(A.apply('vibrance',new Uint8ClampedArray(dull),{vibrance:80,saturation:0})) - spread(dull) > spread(A.apply('vibrance',new Uint8ClampedArray(vivid),{vibrance:80,saturation:0})) - spread(vivid),'vibrance lifts dull colours more than vivid ones');
  assert.equal(spread(A.apply('huesat',rgba(200,80,40,255),{hue:0,saturation:-100,lightness:0})),0,'saturation -100 is gray');
  const turned = A.apply('huesat',rgba(255,0,0,255),{hue:120,saturation:0,lightness:0}); assert.ok(turned[1] > 240 && turned[0] < 20,'hue +120 turns red to green');
  const warm = A.apply('colorbalance',new Uint8ClampedArray(mid),{...A.defaults('colorbalance'),miCR:60,miYB:-60,preserve:0}); assert.ok(warm[0] > warm[2]);
  const bw = A.apply('blackwhite',rgba(255,0,0,255, 0,0,255,255),A.defaults('blackwhite')); assert.ok(bw[0] === bw[1] && bw[1] === bw[2]); assert.ok(bw[0] > bw[4],'reds are lighter than blues with the default mix');
  assert.ok(A.apply('blackwhite',rgba(255,0,0,255),{...A.defaults('blackwhite'),w0:0})[0] < 5,'red slider at 0 darkens reds');
  const tint = A.apply('photofilter',new Uint8ClampedArray(mid),{color:'#ec8a00',density:80,preserve:0}); assert.ok(tint[0] > tint[2]);
  const swap = A.apply('channelmixer',rgba(200,50,10,255),{...A.defaults('channelmixer'),m00:0,m02:100,m20:100,m22:0}); assert.deepEqual([...swap],[10,50,200,255]);
  assert.deepEqual([...A.apply('invert',A.apply('invert',rgba(10,20,30,255),{}),{})],[10,20,30,255]);
  const ds = A.apply('desaturate',rgba(200,50,10,255),{}); assert.ok(ds[0] === ds[1] && ds[1] === ds[2]);
  const gm = A.apply('gradientmap',rgba(0,0,0,255, 255,255,255,255),{dark:'#001133',mid:'#808080',light:'#ffee99',midpoint:50}); assert.deepEqual([...gm],[0,17,51,255,255,238,153,255]);
  const ramp = new Uint8ClampedArray(64*4); for (let i = 0; i < 64; i++) { const v = 90+i/2; ramp.set([v,v,v,255],i*4); }
  const eq = A.apply('equalize',new Uint8ClampedArray(ramp),{}); assert.ok(eq[63*4]-eq[4] > ramp[63*4]-ramp[4]+40,'equalize stretches a narrow range');
  const near = A.apply('replacecolor',rgba(250,10,10,255, 10,10,250,255),{source:'#ff0000',fuzziness:60,hue:120,saturation:0,lightness:0}); assert.ok(near[1] > near[0],'near colour replaced'); assert.deepEqual([...near.slice(4)],[10,10,250,255],'far colour untouched');
});
test('catalogue: unsharp mask raises edge contrast, leaves flat areas; shadows/highlights lift dark regions',() => {
  const W = 24,H = 8, edge = new Uint8ClampedArray(W*H*4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) edge.set(x < W/2 ? [90,90,90,255] : [160,160,160,255],(y*W+x)*4);
  const out = A.apply('unsharp',new Uint8ClampedArray(edge),{amount:200,radius:2,threshold:0},1,CTX(W,H));
  const at = (a,x) => a[(4*W+x)*4]; assert.ok(at(out,W/2-1) < 90 && at(out,W/2) > 160,'overshoot on both sides of the edge'); assert.equal(at(out,1),90,'flat area untouched'); assert.equal(at(out,W-2),160);
  const thr = A.apply('unsharp',new Uint8ClampedArray(edge),{amount:200,radius:2,threshold:200},1,CTX(W,H)); assert.deepEqual([...thr],[...edge],'threshold protects small differences');
  const dark = new Uint8ClampedArray(W*H*4); for (let i = 0; i < dark.length; i += 4) dark.set([30,30,30,255],i);
  assert.ok(A.apply('shadowhighlight',new Uint8ClampedArray(dark),{shadows:70,highlights:0,radius:5},1,CTX(W,H))[0] > 60);
  const bright = new Uint8ClampedArray(W*H*4); for (let i = 0; i < bright.length; i += 4) bright.set([240,240,240,255],i);
  assert.ok(A.apply('shadowhighlight',new Uint8ClampedArray(bright),{shadows:0,highlights:70,radius:5},1,CTX(W,H))[0] < 215);
});
test('catalogue: every graph-capable adjustment gives the same pixels as its layer',() => {
  for (const kind of Object.keys(A.defs)) {
    if (['levels','posterize','lut','curves','threshold','unsharp'].includes(kind)) continue;
    const params = A.defaults(kind); const keys = Object.keys(params).filter(k => typeof params[k] === 'number'); if (keys.length) params[keys[0]] = Math.min(A.def(kind).params.find(q => q.k === keys[0]).max,params[keys[0]]+7);
    const direct = A.apply(kind,photo(24,18),params,1,CTX(24,18));
    assert.deepEqual([...viaGraph(kind,params)],[...direct],kind+': Graph == Layers');
  }
});

test('Grain: deterministic, seeded, scale-independent, alpha kept, Graph == Layers',() => {
  const flat = (W,H,v = 128,a = 255) => { const o = new Uint8ClampedArray(W*H*4); for (let i = 0; i < o.length; i += 4) { o[i] = o[i+1] = o[i+2] = v; o[i+3] = a; } return o; };
  const run = (W,H,scale,p,v) => { const px = flat(W,H,v); A.apply('grain',px,{...A.defaults('grain'),...p},1,{w:W,h:H,scale}); return px; };
  assert.deepEqual([...run(20,20,1,{})],[...run(20,20,1,{})],'same seed, same grain');
  assert.notDeepEqual([...run(20,20,1,{seed:1})],[...run(20,20,1,{seed:2})],'another seed, another pattern');
  assert.deepEqual([...run(20,20,1,{amt:0})],[...flat(20,20)],'amount 0 is the identity');
  assert.notDeepEqual([...run(20,20,1,{})],[...flat(20,20)],'default grain changes pixels');
  /* size is in artboard pixels: the same grain at 1x and 2x render scale, each 1x pixel covers a 2x2 block */
  const a = run(16,16,1,{size:2}), b = run(32,32,2,{size:2});
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) for (const [dx,dy] of [[0,0],[1,1]]) assert.equal(b[((2*y+dy)*32+2*x+dx)*4],a[(y*16+x)*4],'grain pattern is resolution independent');
  /* monochrome has equal channels; colour grain does not */
  const mono = run(12,12,1,{color:0}); for (let i = 0; i < mono.length; i += 4) assert.ok(mono[i] === mono[i+1] && mono[i+1] === mono[i+2]);
  const col = run(12,12,1,{color:100}); assert.ok([...col].some((v,i) => i%4 === 0 && v !== col[i+1]),'colour grain varies per channel');
  /* every blend mode runs and differs; alpha is never written */
  const modes = A.def('grain').params.find(q => q.k === 'mode').opts; assert.deepEqual(plain(modes),['Normal','Overlay','Soft light']);
  const outs = modes.map(mode => run(12,12,1,{mode,amt:80})); assert.ok(outs[0].some((v,i) => v !== outs[1][i]) && outs[1].some((v,i) => v !== outs[2][i]));
  const half = flat(8,8,128,77); A.apply('grain',half,A.defaults('grain'),1,{w:8,h:8,scale:1}); for (let i = 3; i < half.length; i += 4) assert.equal(half[i],77);
  /* bad values are clamped or reset; an unknown blend falls back */
  const n = A.normalize('grain',{amt:500,size:-4,color:'x',mode:'nope',seed:1.4}); assert.deepEqual(plain(n),{amt:100,size:1,color:0,mode:'Normal',seed:1});
  assert.deepEqual(plain(K.normalizeAdj({kind:'grain',amt:40,mode:'Overlay'})),{kind:'grain',amt:40,size:2,color:0,mode:'Overlay',seed:1});
});

test('Clip to layer: stable id links, hidden or deleted targets, refusals and no cycles',() => {
  const {webcrypto} = require('node:crypto');
  const D = runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','anim','document'].map(n => src(n+'.js')).join('\n')+'\n({D:StudioDocument})',{crypto:webcrypto,structuredClone}).D;
  const L = [{id:'g',type:'adjustment',visible:true,opacity:100,clip:'p'},{id:'p',type:'image',visible:true,opacity:100},{id:'adj2',type:'adjustment',visible:true,opacity:100},{id:'grp',type:'group',visible:true,opacity:100},{id:'kid',type:'shape',visible:true,opacity:100,group:'grp'}];
  const g = L[0], state = () => D.clipState(L,g);
  assert.equal(state(),'ok'); assert.equal(D.clipState(L,L[2]),'none');
  L.reverse(); assert.equal(state(),'ok','reordering never retargets: the link is an id'); L.reverse();
  L[1].visible = false; assert.equal(state(),'hidden'); L[1].visible = true; L[1].opacity = 0; assert.equal(state(),'hidden','fully transparent target counts as hidden'); L[1].opacity = 100;
  L[3].visible = false; g.clip = 'kid'; assert.equal(state(),'hidden','hidden group hides its members'); L[3].visible = true; g.clip = 'p';
  g.clip = 'gone'; assert.equal(state(),'missing'); g.clip = 'p';
  assert.match(D.clipRefusal(L,g,'g'),/itself/); assert.match(D.clipRefusal(L,g,'adj2'),/adjustment/); assert.match(D.clipRefusal(L,g,'grp'),/group/); assert.match(D.clipRefusal(L,g,'zzz'),/gone/);
  assert.equal(D.clipRefusal(L,g,'p'),''); assert.match(D.clipRefusal(L,L[1],'p'),/Only an adjustment/);
  g.clip = 'adj2'; assert.equal(state(),'missing','a hand-edited clip onto an adjustment is treated as invalid, so no cycle can render');
  /* load: the id survives, a self reference is dropped, non-adjustments never carry it */
  const proj = D.create('square'); proj.layers = [{...D.layer('adjustment',{id:'a',adj:{kind:'grain'}}),clip:'a'},{...D.layer('adjustment',{id:'b',adj:{kind:'grain'}}),clip:'a'},{...D.layer('shape',{id:'c',shape:'rectangle',width:10,height:10}),clip:'a'}];
  const back = D.normalize(JSON.parse(JSON.stringify(proj))); assert.equal(back.layers[0].clip,undefined); assert.equal(back.layers[1].clip,'a'); assert.equal(back.layers[2].clip,undefined);
});

test('Selective HSL wraps through red and protects neutrals, blue and alpha',()=>{
  const px=new Uint8ClampedArray([255,0,4,45,121,121,121,99,0,0,255,17]);
  A.apply('hueband',px,{target:'#ff0400',rotate:120,width:12});
  assert(px[1]>250 && px[0]<6);
  assert.deepEqual([...px.slice(3)],[45,121,121,121,99,0,0,255,17]);
});
test('Selective grades match across Graph and Layers',()=>{
  for (const [kind,p] of [['hueband',{rotate:-60,width:80}],['tritonegrade',{strength:45,pivot:30}]]) {
    const data=photo(24,18), original=[...data];
    assert.deepEqual([...A.apply(kind,data,{})],original);
    const direct=A.apply(kind,data,p);
    assert.notDeepEqual([...direct],original);
    assert.deepEqual([...viaGraph(kind,p)],[...direct]);
    for(let i=3;i<data.length;i+=4) assert.equal(data[i],original[i]);
  }
});

test('Picture clipping: stable separate links, stack base, closed missing links, groups, undo and round trip',() => {
  const {webcrypto} = require('node:crypto');
  const D = runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','anim','document'].map(n => src(n+'.js')).join('\n')+'\n({D:StudioDocument})',{crypto:webcrypto,structuredClone}).D;
  const p = D.create('square');
  const a = D.layer('shape',{id:'a',shape:'rectangle',width:100,height:100});
  const b = D.layer('shape',{id:'b',shape:'ellipse',width:100,height:100});
  const c = D.layer('shape',{id:'c',shape:'rectangle',width:100,height:100});
  p.layers = [a,b,c];
  assert.equal(D.pictureClipBelow(p.layers,b).id,'c');
  b.pictureClip = 'c';
  assert.equal(D.pictureClipBelow(p.layers,a).id,'c','stack shares the underlying base');
  a.pictureClip = 'c';
  assert.equal(D.pictureClipState(p.layers,a),'ok');
  assert.match(D.pictureClipRefusal(p.layers,c,'a'),/below/);
  assert.match(D.pictureClipRefusal(p.layers,a,'a'),/itself/);
  c.visible = false; assert.equal(D.pictureClipState(p.layers,a),'hidden'); c.visible = true;
  c.opacity = 0; assert.equal(D.pictureClipState(p.layers,a),'hidden'); c.opacity = 100;
  c.start=3;c.dur=2; assert.equal(D.pictureClipState(p.layers,a,2),'hidden'); assert.equal(D.pictureClipState(p.layers,a,3),'ok'); delete c.start;delete c.dur;
  assert.equal(D.pictureClipState([a,b],a),'missing','deleting a base does not reveal the child');
  assert.equal(D.pictureClipState([c,a,b],a),'missing','moving base above disables link, not retargets');
  assert.equal(D.pictureClipState(p.layers,a),'ok','restoring order reactivates original base');
  const back = D.normalize(JSON.parse(JSON.stringify(p))); assert.equal(back.layers[0].pictureClip,'c');
  const copies = D.copyLayers(p.layers,l => 'copy-'+l.id); assert.equal(copies[0].pictureClip,'copy-c'); assert.equal(copies[1].pictureClip,'copy-c');
  assert.equal(D.copyLayers([a],l => 'copy-'+l.id)[0].pictureClip,'c','single duplicate shares original base');
  const rendered = D.pictureClipRenderList(p.layers,[a]); assert.deepEqual(Array.from(rendered,l=>l.id),['a','c']); assert.equal(rendered[1].__clipOnly,true);
  const h = D.layer('group',{id:'h'}); c.group='h'; assert.match(D.pictureClipRefusal([a,b,h,c],a,'c'),/same group/);
  a.group='h';b.group='h';h.visible=false; assert.equal(D.pictureClipState([h,a,b,c],a),'hidden');
  const stack=D.history(); stack.push({doc:D.copy(p)}); delete a.pictureClip; assert.equal(stack.step('undo',{doc:D.copy(p)}).doc.layers[0].pictureClip,'c');
});
