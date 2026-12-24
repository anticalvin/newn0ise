const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs'), {join} = require('node:path'), {runInNewContext} = require('node:vm');
const R = runInNewContext(readFileSync(join(__dirname,'..','retouch.js'),'utf8')+'\nStudioRetouch',{Math,Uint8Array,Uint8ClampedArray,Float32Array,Int32Array});
const fill = (w,h,f) => { const s = R.surface(w,h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x,y); for (let k = 0; k < 4; k++) s.data[(y*w+x)*4+k] = c[k] ?? 255; } return s; };
const at = (s,x,y) => Array.from(s.data.slice((y*s.w+x)*4,(y*s.w+x)*4+4));
const run = (s,o,pts) => { const k = R.stroke(s,o); pts.forEach(p => k.to(...p)); return k.finish(); };

test('paint covers its path once, leaves the rest alone and reports what changed',() => {
  const s = fill(60,40,() => [255,255,255]); const b = run(s,{tool:'paint',size:10,hardness:100,strength:50,color:[0,0,0]},[[10,20],[50,20],[10,20]]);
  assert.deepEqual(at(s,30,20),[128,128,128,255]); assert.deepEqual(at(s,30,5),[255,255,255,255]); assert.ok(b[0] <= 5 && b[2] >= 55 && b[1] >= 13);
});
test('paint onto nothing keeps its own colour at a soft edge',() => { const s = R.surface(40,40); run(s,{tool:'paint',size:30,hardness:0,color:[200,40,10]},[[20,20]]); const p = at(s,28,20); assert.ok(p[3] > 5 && p[3] < 250); assert.ok(Math.abs(p[0]-200) < 3 && Math.abs(p[1]-40) < 3); });
test('erase then restore gives the picture back, and a selection fences the stroke in',() => {
  const s = fill(30,30,() => [10,200,30]), original = s.data.slice(), gate = new Uint8Array(900); for (let i = 0; i < 900; i++) gate[i] = i%30 < 15 ? 255 : 0;
  run(s,{tool:'erase',size:20,hardness:100,gate},[[15,15]]); assert.equal(at(s,12,15)[3],0); assert.equal(at(s,18,15)[3],255);
  run(s,{tool:'restore',size:40,hardness:100,original},[[15,15]]); assert.deepEqual(at(s,12,15),[10,200,30,255]);
});
test('clone copies from the offset',() => { const s = fill(60,20,x => x < 30 ? [255,0,0] : [0,0,255]); run(s,{tool:'clone',size:8,hardness:100,offset:[30,0]},[[12,10]]); assert.deepEqual(at(s,12,10),[0,0,255,255]); assert.deepEqual(at(s,25,10),[255,0,0,255]); });
test('heal takes texture but keeps the local colour',() => {
  const s = fill(120,40,(x,y) => { const n = (x*7+y*13)%2 ? 12 : -12, b = x < 60 ? 180 : 80; return [b+n,b+n,b+n]; }); for (let y = 16; y < 24; y++) for (let x = 26; x < 34; x++) s.data.set([20,0,0,255],(y*120+x)*4);
  run(s,{tool:'heal',size:16,hardness:80,offset:[60,0]},[[30,20]]); let m = 0; for (let y = 17; y < 23; y++) for (let x = 27; x < 33; x++) m += at(s,x,y)[0]/36; assert.ok(Math.abs(m-180) < 14,'mean '+m);
});
test('dodge lightens, burn darkens, sponge moves saturation',() => {
  const g = () => fill(20,20,() => [120,90,60]), mid = s => at(s,10,10), sum = p => p[0]+p[1]+p[2], sat = p => Math.max(...p.slice(0,3))-Math.min(...p.slice(0,3)); const o = {size:16,hardness:100}, a = {};
  for (const t of ['dodge','burn','saturate','desaturate']) { const s = g(); run(s,{...o,tool:t},[[10,10]]); a[t] = mid(s); } assert.ok(sum(a.dodge) > 270 && sum(a.burn) < 270); assert.ok(sat(a.saturate) > 60 && sat(a.desaturate) < 4);
});
test('blur softens an edge and sharpen steepens it',() => { const g = () => fill(40,40,x => x < 20 ? [80,80,80] : [160,160,160]), step = s => at(s,20,20)[0]-at(s,19,20)[0], b = g(), h = g(); run(b,{tool:'blur',size:24,hardness:50},[[20,20],[22,20],[18,20]]); run(h,{tool:'sharpen',size:24,hardness:50},[[20,20]]); assert.ok(step(b) < 60); assert.ok(step(h) > 80); });
test('smudge drags colour, push moves it, and liquify keeps the far picture',() => {
  const g = () => fill(80,40,x => x < 40 ? [255,0,0] : [0,0,255]); for (const tool of ['smudge','push']) { const s = g(); run(s,{tool,size:24,hardness:60,strength:100},[[34,20],[56,20]]); assert.ok(at(s,46,20)[0] > 120,tool+' '+at(s,46,20)); assert.deepEqual(at(s,75,2),[0,0,255,255]); }
  for (const tool of ['bloat','pinch','twirl']) { const s = g(), before = s.data.slice(); run(s,{tool,size:30},[[42,20],[42,20],[42,20]]); assert.ok(s.data.some((v,i) => v !== before[i]),tool); assert.deepEqual(at(s,2,2),[255,0,0,255]); }
});
test('remove fills a spot from its surroundings',() => {
  const stripe = (x,y) => ((x+y)%12) < 6 ? [200,180,140] : [90,120,70], s = fill(160,120,(x,y) => (x-80)**2+(y-60)**2 < 144 ? [255,0,255] : stripe(x,y)); const t = Date.now();
  run(s,{tool:'remove',size:34,hardness:100},[[80,60]]); let err = 0,pink = 0,n = 0; for (let y = 50; y < 70; y++) for (let x = 70; x < 90; x++) { const p = at(s,x,y), q = stripe(x,y); n++; if (p[0] > 200 && p[1] < 60) pink++; if (Math.abs(p[0]-q[0]) > 60) err++; }
  assert.equal(pink,0); assert.ok(err/n < .2,'wrong stripe '+err/n); assert.ok(Date.now()-t < 6000); assert.deepEqual(at(s,10,10).slice(0,3),stripe(10,10));
});
test('remove on a big photo stays quick and never leaves holes',() => { const s = fill(1600,1200,(x,y) => [x/8,y/6,120]), t = Date.now(); run(s,{tool:'remove',size:200,hardness:100},[[700,600],[900,600]]); assert.ok(Date.now()-t < 5000,'took '+(Date.now()-t)); const p = at(s,800,600); assert.ok(Math.abs(p[0]-100) < 40 && p[3] === 255,String(p)); });
test('perspective lands on its corners and an identity quad changes nothing inside',() => {
  const s = fill(40,40,(x,y) => [x*6,y*6,0]), same = R.perspective(s,[[0,0],[40,0],[40,40],[0,40]],40,40); assert.ok(Math.abs(at(same,20,10)[0]-120) <= 3);
  const t = R.perspective(s,[[10,0],[30,0],[40,40],[0,40]],40,40); assert.equal(at(t,2,2)[3],0); assert.equal(at(t,20,20)[3],255); const H = R.homography([[10,0],[30,0],[40,40],[0,40]]), q = H[6]+H[7]+1; assert.ok(Math.abs((H[0]+H[1]+H[2])/q-40) < 1e-6);
});
