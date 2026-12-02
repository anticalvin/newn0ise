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
  assert.throws(() => A.register('bad-one',{params:[{k:'a',t:'color'}],apply() {}}),/numeric/);
  A.register('warm',{label:'Warm',params:[{k:'amt',label:'Warmth',min:0,max:100,def:0,step:1,unit:'%'}],apply(px,p) { for (let i = 0; i < px.length; i += 4) px[i] = Math.min(255,px[i]+p.amt); }});
  const px = new Uint8ClampedArray([10,10,10,255]); A.apply('warm',px,{amt:20}); assert.equal(px[0],30);
  assert.equal(K.normalizeAdj({kind:'warm',amt:500}).amt,100);
});

test('Image mode: gray and bitmap are a final stage, alpha is kept, RGB is untouched, settings persist',() => {
  const {webcrypto} = require('node:crypto');
  const D = runInNewContext(['graph-model','curves','adjust','looks','lutlib','procgraph','document'].map(n => src(n+'.js')).join('\n')+'\n({D:StudioDocument})',{crypto:webcrypto,structuredClone}).D;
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
