const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const C = runInNewContext(readFileSync(join(__dirname,'..','chroma.js'),'utf8')+'\nStudioChroma');
const near = (a,b,t = 1e-3) => assert.ok(Math.abs(a-b) <= t,`${a} is not within ${t} of ${b}`);

test('OKLCH of white, black and pure red match the reference values',() => {
  const w = C.rgbToOklch(255,255,255); near(w[0],1); near(w[1],0,1e-3);
  const k = C.rgbToOklch(0,0,0); near(k[0],0); near(k[1],0);
  const r = C.rgbToOklch(255,0,0); near(r[0],.628,2e-3); near(r[1],.2577,2e-3); near(r[2],29.23,.2);
  const g = C.rgbToOklch(0,255,0); near(g[0],.8664,2e-3); near(g[2],142.5,.3);
  const b = C.rgbToOklch(0,0,255); near(b[0],.452,2e-3); near(b[2],264.05,.3);
});
test('hex to OKLCH and back is lossless for in-gamut colours',() => {
  for (const hex of ['#e9e5db','#151617','#3a7bd5','#ff6600','#00c9a7','#7a1fa2','#808080','#fefefe','#010203']) {
    const [L,c,h] = C.rgbToOklch(...C.fromHex(hex));
    assert.equal(C.toHex(C.oklchToRgb(L,c,h)),hex);
  }
});
test('out-of-gamut OKLCH keeps lightness and hue by giving up chroma',() => {
  const rgb = C.oklchToRgb(.7,.4,150);
  assert.ok(rgb.every(v => v >= 0 && v <= 255));
  const [L,c,h] = C.rgbToOklch(...rgb);
  near(L,.7,.02); assert.ok(c < .4); near(h,150,4);
});
test('HSL round trips and known values',() => {
  assert.deepEqual([...C.hslToRgb(0,1,.5)],[255,0,0]);
  assert.deepEqual([...C.hslToRgb(120,1,.25)],[0,128,0]);
  for (const hex of ['#e9e5db','#3a7bd5','#7a1fa2','#808080']) {
    const [H,S,L] = C.rgbToHsl(...C.fromHex(hex));
    assert.equal(C.toHex(C.hslToRgb(H,S,L)),hex);
  }
  const [H,S,L] = C.rgbToHsl(255,0,0); near(H,0); near(S,1); near(L,.5);
});
test('HSV round trips',() => {
  for (const hex of ['#e9e5db','#3a7bd5','#7a1fa2','#000000','#ffffff']) {
    const [h,s,v] = C.rgbToHsv(...C.fromHex(hex));
    assert.equal(C.toHex(C.hsvToRgb(h,s,v)),hex);
  }
});
test('WCAG contrast',() => {
  near(C.contrast('#000000','#ffffff'),21,.01);
  near(C.contrast('#ffffff','#ffffff'),1,.001);
  near(C.contrast('#777777','#ffffff'),4.48,.02);
  assert.equal(C.grade(21),'AAA'); assert.equal(C.grade(4.6),'AA'); assert.equal(C.grade(3.2),'AA large'); assert.equal(C.grade(1.5),'Low');
});
test('hex parsing accepts 3 and 6 digit forms only',() => {
  assert.deepEqual([...C.fromHex('#fa0')],[255,170,0]);
  assert.equal(C.fromHex('#ff00'),null); assert.equal(C.fromHex('nope'),null);
  assert.equal(C.norm('FA0'),'#ffaa00');
});
