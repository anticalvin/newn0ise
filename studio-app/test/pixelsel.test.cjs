const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs'), {join} = require('node:path'), {runInNewContext} = require('node:vm');
const P = runInNewContext(readFileSync(join(__dirname,'..','pixelsel.js'),'utf8')+'\nStudioPixelSel');
const count = s => { let n = 0; for (const v of s.a) if (v) n++; return n; };
const at = (s,x,y) => s.a[y*s.w+x];
const img = (w,h,fn) => { const d = new Uint8ClampedArray(w*h*4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r,g,b,a = 255] = fn(x,y); d.set([r,g,b,a],(y*w+x)*4); } return d; };

test('rectangle and ellipse cover the expected cells and clip to the plane',() => {
  const r = P.fromRect(10,10,2,3,6,7); assert.equal(count(r),16); assert.equal(at(r,2,3),255); assert.equal(at(r,6,7),0);
  assert.equal(count(P.fromRect(10,10,-5,-5,20,20)),100);
  assert.equal(count(P.fromRect(10,10,6,7,2,3)),16,'dragging backwards is the same rectangle');
  const e = P.fromEllipse(20,20,0,0,20,20); assert.equal(at(e,10,10),255); assert.equal(at(e,0,0),0); assert.ok(count(e) > 280 && count(e) < 330,'about pi*10^2');
  assert.equal(count(P.fromEllipse(20,20,5,5,5.2,5.2)),0,'a zero-size drag selects nothing');
});
test('polygon uses even-odd and handles concave shapes and degenerate input',() => {
  const tri = P.fromPolygon(20,20,[[0,0],[20,0],[0,20]]); assert.equal(at(tri,2,2),255); assert.equal(at(tri,18,18),0);
  const ring = P.fromPolygon(20,20,[[0,0],[20,0],[20,20],[0,20],[0,0],[5,5],[15,5],[15,15],[5,15],[5,5]]);
  assert.equal(at(ring,10,10),0,'the hole stays out'); assert.equal(at(ring,2,10),255);
  assert.equal(count(P.fromPolygon(10,10,[[0,0],[5,5]])),0); assert.equal(count(P.fromPolygon(10,10,null)),0);
});
test('wand: contiguous stops at a different colour, non-contiguous finds islands, tolerance widens',() => {
  const rgba = img(10,10,(x,y) => x === 5 ? [255,0,0] : (x === 8 && y === 3 ? [250,250,250] : [250,250,250]));
  const near = P.wand(rgba,10,10,1,1,5,true); assert.equal(count(near),50,'only the left of the red wall'); assert.equal(at(near,6,0),0);
  const all = P.wand(rgba,10,10,1,1,5,false); assert.equal(count(all),90,'both sides, not the wall');
  const soft = img(10,1,(x) => [100+x*10,100,100]);
  assert.equal(count(P.wand(soft,10,1,0,0,0,true)),1); assert.ok(count(P.wand(soft,10,1,0,0,20,true)) >= 5); assert.equal(count(P.wand(soft,10,1,0,0,100,true)),10);
  assert.equal(count(P.wand(rgba,10,10,-3,4,10)),0,'a click outside selects nothing');
});
test('wand treats alpha as part of the colour (transparent is not the same as white)',() => {
  const rgba = img(4,1,(x) => x < 2 ? [255,255,255,255] : [255,255,255,0]);
  assert.equal(count(P.wand(rgba,4,1,0,0,5,false)),2);
});
test('combine modes',() => {
  const a = P.fromRect(10,10,0,0,6,10), b = P.fromRect(10,10,4,0,10,10);
  assert.equal(count(P.combine(a,b,'replace')),60); assert.equal(count(P.combine(a,b,'add')),100);
  assert.equal(count(P.combine(a,b,'subtract')),40); assert.equal(count(P.combine(a,b,'intersect')),20);
  assert.equal(count(P.combine(null,b,'add')),60,'no base: the new shape');
  const soft = P.create(10,10); soft.a.fill(128); assert.equal(P.combine(soft,P.fromRect(10,10,0,0,10,10),'subtract').a[0],0);
});
test('invert, bounds, empty',() => {
  const r = P.fromRect(10,10,2,3,6,7); const i = P.invert(r); assert.equal(count(i),84); assert.equal(count(P.invert(i)),16);
  assert.deepEqual(JSON.parse(JSON.stringify(P.bounds(r))),{x0:2,y0:3,x1:6,y1:7}); assert.equal(P.bounds(P.create(5,5)),null);
  assert.ok(P.isEmpty(P.create(5,5))); assert.ok(!P.isEmpty(r));
});
test('feather softens the edge, keeps the middle, and preserves total coverage',() => {
  const r = P.fromRect(40,40,10,10,30,30), f = P.feather(r,4);
  assert.equal(at(f,20,20),255); assert.ok(at(f,10,20) > 20 && at(f,10,20) < 235,'edge is partial'); assert.equal(at(f,0,0),0);
  const sum = s => s.a.reduce((n,v) => n+v,0); assert.ok(Math.abs(sum(f)-sum(r))/sum(r) < .01);
  assert.equal(count(P.feather(r,0)),count(r));
});
test('grow and shrink move the edge by n pixels, and shrink then grow cannot exceed the original',() => {
  const r = P.fromRect(30,30,10,10,20,20);
  assert.equal(count(P.grow(r,2)),14*14); assert.equal(count(P.shrink(r,2)),6*6); assert.equal(count(P.shrink(r,6)),0);
  assert.ok(count(P.grow(P.shrink(r,2),2)) <= count(r)); assert.equal(count(P.grow(r,0)),100);
  const full = P.fromRect(8,8,0,0,8,8); assert.equal(count(P.shrink(full,1)),64,'the plane edge is not an edge');
});
test('outline traces the boundary of a rectangle as four merged runs',() => {
  const segs = JSON.parse(JSON.stringify(P.outline(P.fromRect(10,10,2,3,6,7))));
  assert.equal(segs.length,4); const len = segs.reduce((n,[a,b,c,d]) => n+Math.abs(c-a)+Math.abs(d-b),0); assert.equal(len,16);
  assert.equal(P.outline(P.create(5,5)).length,0);
});
test('RGBA round trip and plane size cap',() => {
  const r = P.fromRect(6,6,1,1,4,4), back = P.fromRGBA(P.toRGBA(r),6,6); assert.deepEqual(Array.from(back.a),Array.from(r.a));
  assert.deepEqual(JSON.parse(JSON.stringify(P.planeSize(4000,2000))),[1024,512]); assert.deepEqual(JSON.parse(JSON.stringify(P.planeSize(500,300))),[500,300]);
});
