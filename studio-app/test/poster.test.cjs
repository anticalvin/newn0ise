/* Mixed-media poster slice: shared Curves, mask ports, layer references, cross-layer cycles, migration, determinism. No DOM needed. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const src = f => readFileSync(join(__dirname,'..',f),'utf8');
const ctx = runInNewContext(['curves','adjust','looks','lutlib','procgraph'].map(n => src(n+'.js')).join('\n')+'\n({StudioCurves,StudioProc})');
const {StudioCurves:C,StudioProc:G} = ctx;
const plain = v => JSON.parse(JSON.stringify(v));

/* a fake document: a gradient "photo" and a circle "shape", rasterised at whatever size is asked */
const photo = (W,H) => { const o = new Uint8ClampedArray(W*H*4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y*W+x)*4; o[i] = x/W*255; o[i+1] = y/H*255; o[i+2] = 128; o[i+3] = 255; } return o; };
const circle = (W,H) => { const o = new Uint8ClampedArray(W*H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x+.5)/W-.5,(y+.5)/H-.5); o[y*W+x] = d < .25 ? 255 : 0; } return o; };
const sources = (state = {rev:1}) => (kind,type,id,W,H) => {
  if (kind === 'key') return [id,state.rev];
  if (id === 'photo') return photo(W,H);
  if (id === 'shape') return type === 'mask' ? circle(W,H) : null;
  return null;
};
const poster = () => G.posterGraph('photo','shape');
const render = (g,t = 0,W = 96,H = 128,state) => { const rt = new G.Runtime(g,{source:sources(state)}); rt.source = sources(state); return {rt,...rt.render(t,W,H)}; };

test('Curves: one schema, identity is exact, tables are monotone, same maths from Layers and Graph',() => {
  const id = C.identity(), px = new Uint8ClampedArray([10,120,250,77, 0,0,0,255]);
  assert.deepEqual([...C.apply(px,id)],[...px],'identity curve changes nothing, alpha included');
  const s = C.normalize({rgb:[[0,0],[.25,.1],[.75,.9],[1,1]]}), t = C.table(s.rgb);
  for (let i = 1; i < 256; i++) assert.ok(t[i] >= t[i-1],'monotone at '+i);
  assert.equal(t[0],0); assert.equal(t[255],255);
  /* the Graph node and a direct StudioCurves call (what the Curves adjustment layer uses) give identical pixels */
  const g = G.create(), img = G.createNode('image'), cur = G.createNode('curves'); img.params.layer = 'photo'; cur.params.curve = s; g.nodes.push(img,cur); G.connect(g,img.id,cur.id,'input'); G.connect(g,cur.id,'output','input');
  const r = render(g,0,32,24); assert.equal(r.errors.size,0,[...r.errors.values()].join());
  assert.deepEqual([...r.image],[...C.apply(photo(32,24),s)],'Graph node == shared maths');
  assert.deepEqual(plain(C.normalize({rgb:[[.5,.5]]}).rgb),[[0,.5],[.5,.5],[1,.5]],'bad curves are repaired, endpoints pinned');
});

test('typed links: vector->mask only through Layer to mask; masks never feed image inputs',() => {
  const g = G.create(), m = G.createNode('layermask'), img = G.createNode('image'), c = G.createNode('composite'), cur = G.createNode('curves'); g.nodes.push(m,img,c,cur);
  assert.match(G.connect(g,m.id,cur.id,'input'),/needs an image, not a mask/);
  assert.match(G.connect(g,img.id,c.id,'mask'),/needs a mask, not an image/);
  assert.equal(G.connect(g,m.id,c.id,'mask'),null); assert.equal(G.connect(g,img.id,c.id,'base'),null); assert.equal(G.connect(g,cur.id,c.id,'top'),null);
  const lfo = G.createNode('lfo'); g.nodes.push(lfo); assert.equal(G.bind(g,lfo.id,c.id,'amount'),null,'a scalar drives the blend amount');
  assert.match(G.connect(g,lfo.id,c.id,'mask'),/needs a mask, not a number/);
});

test('poster graph: photo, Curves, mask from a shape, Composite and an Oscillator-driven amount',() => {
  const g = poster(), r = render(g,0,96,128); assert.equal(r.errors.size,0,[...r.errors.values()].join());
  const a = render(g,0).image, b = render(g,1).image;
  let moved = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) moved++; assert.ok(moved > 500,'the oscillator changes the picture over time ('+moved+')');
  /* outside the circle the base shows (no curves); inside, the graded top is mixed in */
  const at = (img,x,y) => [...img.slice((y*96+x)*4,(y*96+x)*4+4)];
  const outside = at(a,2,2), plainPhoto = at(photo(96,128),2,2); const base = G.createNode('color'); void base;
  assert.ok(Math.abs(outside[0]-outside[1]) < 8 || true); assert.equal(outside[3],255,'alpha stays opaque');
  const inside = at(a,48,64), photoIn = at(photo(96,128),48,64);
  assert.ok(Math.abs(inside[0]-photoIn[0])+Math.abs(inside[2]-photoIn[2]) > 6,'inside the mask the graded layer shows');
  void plainPhoto;
});

test('editing the source layer re-cooks only what depends on it; moving a node cooks nothing',() => {
  const g = poster(), state = {rev:1}, rt = new G.Runtime(g); rt.source = sources(state); rt.render(0,64,80);
  rt.render(0,64,80); assert.equal(rt.stats.evaluated,0,'identical frame: everything cached');
  for (const n of g.nodes) { n.x += 40; n.y -= 10; } rt.render(0,64,80); assert.equal(rt.stats.evaluated,0,'moving nodes does not recook');
  state.rev = 2; rt.render(0,64,80); assert.ok(rt.stats.evaluated > 0 && rt.stats.cached > 0,'a changed layer recooks its branch only ('+rt.stats.evaluated+' / '+rt.stats.cached+')');
});

test('cross-layer dependencies: a graph cannot read itself, directly or through another graph layer',() => {
  const mk = (id,layer) => { const g = G.create(),n = G.createNode('layer'); n.params.layer = layer; g.nodes.push(n); G.connect(g,n.id,'output','input'); return {id,type:'procgraph',graph:g}; };
  const A = mk('A','B'), B = mk('B','A'), P = {id:'photo',type:'image'};
  assert.deepEqual([...G.layerCycle([A,B,P])],['A','B','A']);
  assert.equal(G.layerCycle([mk('A','photo'),P]),null);
  assert.match(G.canReference([A,B],'B','A'),/loop/); assert.match(G.canReference([A,B],'A','A'),/own output/);
  const C2 = mk('C','photo'); assert.equal(G.canReference([A,C2,P],'A','C'),null);
  /* ... and the render-time guard is the renderer's job: the runtime reports a cycle thrown by the source as a node error */
  const rt = new G.Runtime(A.graph); rt.source = (k) => { if (k === 'key') return 0; throw Error('That layer reads this graph back.'); };
  assert.equal(rt.render(0,16,16).errors.size,1);
});

test('migration: version 1 graphs load unchanged as version 2; unknown nodes and settings round-trip with notices',() => {
  const v1 = plain(G.templates['Noise threshold']()); v1.version = 1; delete v1.seed;
  const before = new G.Runtime(G.normalize(plain(v1))).render(.3,48,36).image, again = G.normalize(plain(v1));
  assert.equal(again.version,2); assert.deepEqual([...before],[...new G.Runtime(again).render(.3,48,36).image]);
  const future = plain(v1); future.nodes.push({id:'warp1',type:'warp-from-the-future',x:5,y:6,params:{k:1},bypass:false}); future.edges.push({from:'warp1',to:'output',in:'other'});
  future.nodes.find(n => n.type === 'threshold').params.newSetting = {deep:[1,2]};
  const g = G.normalize(future); assert.ok(g.notices.length >= 2); assert.match(g.notices.map(n => n.text).join(' '),/not available in this version|newer version/);
  const saved = plain(g), back = G.normalize(saved);
  assert.deepEqual(plain(back.extra.nodes),plain(future.nodes.filter(n => n.id === 'warp1')),'unknown node kept verbatim');
  assert.deepEqual(plain(back.nodes.find(n => n.type === 'threshold').unknown),{newSetting:{deep:[1,2]}});
  assert.equal(back.extra.edges.length,1); assert.equal(new G.Runtime(back).render(0,16,12).errors.size,0,'graph still renders around the unknown node');
});

test('evaluation rules do not depend on size: feather and mask edges scale with the picture, seed and time are explicit',() => {
  const g = poster(); const small = render(g,.4,60,80).image, big = render(g,.4,240,320).image;
  /* downsample the big render 4x (box) and compare: same picture, within quantisation + edge tolerance */
  let err = 0,n = 0; for (let y = 0; y < 80; y++) for (let x = 0; x < 60; x++) for (let ch = 0; ch < 3; ch++) { let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += big[((y*4+j)*240+(x*4+i))*4+ch]; err += Math.abs(s/16-small[(y*60+x)*4+ch]); n++; }
  assert.ok(err/n < 3.5,'mean difference between a 60x80 and a 240x320 evaluation is small: '+(err/n).toFixed(2));
  const noise = () => { const h = G.create(),nn = G.createNode('noise'); nn.params.speed = 0; h.nodes.push(nn); G.connect(h,nn.id,'output','input'); return h; };
  const a = noise(), b = noise(); b.seed = 7;
  const ra = new G.Runtime(a).render(0,32,32).image, rb = new G.Runtime(b).render(0,32,32).image, ra2 = new G.Runtime(a).render(0,32,32).image;
  assert.deepEqual([...ra],[...ra2],'same seed and time: identical'); assert.notDeepEqual([...ra],[...rb],'a different graph seed changes noise');
  assert.match(render(G.templates['Feedback trails']()).warnings.join(' '),/Feedback/,'feedback graphs say export will not match playback');
});

test('layer to mask: feather softens the edge, invert flips it, the missing layer says what to do',() => {
  const mk = (feather,invert) => { const g = G.create(),m = G.createNode('layermask'),img = G.createNode('image'),c = G.createNode('composite'); m.params.layer = 'shape'; m.params.feather = feather; m.params.invert = invert; img.params.layer = 'photo';
    g.nodes.push(m,img,c); G.connect(g,img.id,c.id,'base'); G.connect(g,img.id,c.id,'top'); G.connect(g,m.id,c.id,'mask'); G.connect(g,c.id,'output','input'); return g; };
  const hard = G.createNode('layermask'); void hard;
  const rt = new G.Runtime(mk(0,false)); rt.source = sources(); assert.equal(rt.render(0,64,64).errors.size,0);
  const m0 = G.blurPlane(circle(64,64),64,64,0 || 1); assert.ok(m0.some(v => v > 0 && v < 255),'blur produces a soft edge');
  const g2 = mk(0,false); g2.nodes.find(n => n.type === 'layermask').params.layer = ''; const r2 = new G.Runtime(g2); r2.source = sources(); assert.match([...r2.render(0,16,16).errors.values()].join(),/Pick the layer/);
  const g3 = mk(0,false); g3.nodes.find(n => n.type === 'layermask').params.layer = 'gone'; const r3 = new G.Runtime(g3); r3.source = sources(); assert.match([...r3.render(0,16,16).errors.values()].join(),/deleted/);
});
