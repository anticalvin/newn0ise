const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs'), {join} = require('node:path'), {runInNewContext} = require('node:vm');
const raw = runInNewContext(readFileSync(join(__dirname,'..','colourkit.js'),'utf8')+'\nStudioColourKit');
/* results cross a vm realm: copy them so deepEqual compares plain values */
const K = Object.fromEntries(Object.entries(raw).map(([k,v]) => [k,typeof v === 'function' ? (...a) => { const r = v(...a); return r === undefined ? r : JSON.parse(JSON.stringify(r)); } : JSON.parse(JSON.stringify(v))]));
const near = (a,b,t = .6) => assert.ok(Math.abs(a-b) <= t,`${a} vs ${b}`);

test('Lab reference values (D65)',() => {
  const w = K.rgbToLab(255,255,255); near(w[0],100); near(w[1],0,.1); near(w[2],0,.1);
  const r = K.rgbToLab(255,0,0); near(r[0],53.24); near(r[1],80.09); near(r[2],67.2);
  const g = K.rgbToLab(0,128,0); near(g[0],46.23,.4);
  assert.deepEqual(K.rgbToLab(0,0,0).map(Math.round),[0,0,0]);
});
test('Lab round trip is lossless for sRGB colours',() => {
  for (const h of ['#e9e5db','#3a7bd5','#ff6600','#7a1fa2','#808080','#010203','#00c9a7']) assert.equal(K.hex(K.labToRgb(...K.rgbToLab(...K.rgb(h)))),h);
});
test('Lab gamut check and deltaE',() => {
  assert.ok(K.labInGamut(...K.rgbToLab(120,60,200)));
  assert.ok(!K.labInGamut(50,120,120));
  near(K.deltaE([50,0,0],[50,3,4]),5,1e-9);
});
test('HSB maps to HSV and back',() => {
  assert.deepEqual(K.rgbToHsb(255,0,0).map(Math.round),[0,100,100]);
  assert.deepEqual(K.hsbToRgb(120,100,50),[0,128,0]);
  for (const h of ['#e9e5db','#3a7bd5','#7a1fa2','#000000']) assert.equal(K.hex(K.hsbToRgb(...K.rgbToHsb(...K.rgb(h)))),h);
});
test('CMYK: pure colours, black, and the ink limit',() => {
  assert.deepEqual(K.rgbToCmyk(255,255,255),[0,0,0,0]);
  assert.deepEqual(K.rgbToCmyk(0,0,0),[0,0,0,100]);
  const c = K.rgbToCmyk(255,0,0); assert.deepEqual(c.map(Math.round),[0,100,100,0]);
  assert.deepEqual(K.cmykToRgb(0,100,100,0),[255,0,0]);
  const dark = K.rgbToCmyk(20,10,30,200); assert.ok(dark.reduce((a,b) => a+b) <= 200.001);
});
test('print preview shifts saturated colours more than greys',() => {
  const neon = K.printPreview('#00ff40'), grey = K.printPreview('#808080');
  assert.ok(neon.shift > grey.shift-1e-9); assert.match(neon.hex,/^#[0-9a-f]{6}$/);
  assert.equal(K.printPreview('nope'),null);
});
test('harmonies keep brightness and saturation, rotate hue',() => {
  assert.equal(K.harmony('#ff0000','complement')[0],'#00ffff');
  assert.equal(K.harmony('#ff0000','triad').length,2);
  assert.equal(K.harmony('#ff0000','tetrad').length,3);
  assert.equal(K.harmony('#ff0000','monochrome').length,4);
  assert.deepEqual(K.harmony('xx','triad'),[]);
  for (const kind of K.harmonies) assert.ok(K.harmony('#3a7bd5',kind).every(c => /^#[0-9a-f]{6}$/.test(c)));
});
test('contrast ratio, grades and the auto fix',() => {
  near(K.contrast('#000000','#ffffff'),21,1e-9);
  near(K.contrast('#777777','#ffffff'),4.48,.02);
  assert.equal(K.grade(21),'AAA'); assert.equal(K.grade(4.5),'AA'); assert.equal(K.grade(3.1),'AA large'); assert.equal(K.grade(2),'Fail');
  const fixed = K.fixContrast('#9a9a9a','#ffffff'); assert.ok(K.contrast(fixed,'#ffffff') >= 4.5);
  const light = K.fixContrast('#666666','#111111'); assert.ok(K.contrast(light,'#111111') >= 4.5);
  assert.equal(K.fixContrast('#000000','#ffffff'),'#000000');
});
test('gradient stops: normalise, sort, clamp, fall back',() => {
  assert.deepEqual(K.normalizeStops(null),K.defaultStops());
  const s = K.normalizeStops([{at:2,color:'#ffffff'},{at:-1,color:'#000'},{at:.5,color:'nope'}]);
  assert.deepEqual(s,[{at:0,color:'#000000'},{at:1,color:'#ffffff'}]);
  assert.equal(K.normalizeStops(Array.from({length:30},(_,i) => ({at:i/30,color:'#fff'}))).length,16);
});
test('gradient sampling, add, remove and reverse',() => {
  const s = [{at:0,color:'#000000'},{at:.5,color:'#ff0000'},{at:1,color:'#ffffff'}];
  assert.equal(K.sample(s,0),'#000000'); assert.equal(K.sample(s,.5),'#ff0000'); assert.equal(K.sample(s,1),'#ffffff');
  assert.equal(K.sample(s,.25),'#800000'); assert.equal(K.sample(s,-4),'#000000');
  const added = K.addStop(s,.25); assert.equal(added.length,4); assert.equal(added[1].color,'#800000');
  assert.equal(K.removeStop(added,1).length,3);
  assert.equal(K.removeStop(K.defaultStops(),0).length,2);
  assert.equal(K.reverseStops(s)[0].color,'#ffffff');
  assert.match(K.css(s),/linear-gradient\(90deg,#000000 0\.0%,#ff0000 50\.0%,#ffffff 100\.0%\)/);
});
test('legacy start/end gradients become two stops',() => {
  assert.deepEqual(K.stopsOf({start:'#112233',end:'#445566'}),[{at:0,color:'#112233'},{at:1,color:'#445566'}]);
  assert.equal(K.stopsOf({stops:[{at:0,color:'#000'},{at:.3,color:'#fff'},{at:1,color:'#f00'}]}).length,3);
});
