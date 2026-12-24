const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const V = runInNewContext(readFileSync(join(__dirname,'..','viewport.js'),'utf8')+'\nStudioViewport');

test('fit centres the artboard and fills the stage when ratios match', () => {
  const flush = V.fitTransform(1000,500,800,400);
  assert.equal(flush.flush,true); assert.equal(flush.zoom,.8); assert.equal(JSON.stringify(flush.pan),'{"x":0,"y":0}');
  const margin = V.fitTransform(1920,1080,800,600);
  assert.equal(margin.flush,false); assert.ok(margin.zoom < 800/1920); assert.equal(margin.pan.y,-33);   /* centred in the space above a 66px floating toolbar */
  assert.equal(V.fitTransform(1920,1080,800,600,false,0).pan.y+0,0);
});
test('a small artboard is enlarged to fill the stage instead of floating at 100%', () => {
  const f = V.fitTransform(300,200,372,557,true); assert.ok(Math.abs(300*f.zoom-360) < 1e-6);
  assert.equal(V.fitTransform(64,64,4000,3000).zoom,4);
});
test('only an empty Fill workspace canvas follows the stage', () => {
  const doc = {layers:[],artboards:[{}]};
  assert.equal(V.followsStage(true,doc,'canvas'),true); assert.equal(V.followsStage(true,doc,'split'),false); assert.equal(V.followsStage(false,doc,'canvas'),false);
  assert.equal(V.followsStage(true,{layers:[{}]},'canvas'),false); assert.equal(V.followsStage(true,{layers:[],artboards:[{},{}]},'canvas'),false);
});
test('zoom about a point keeps that point of the artboard under the cursor', () => {
  const v = V.create(), stage = {left:0,top:0,width:800,height:600};
  const z = V.zoomAbout(v,{x:600,y:200,stage,w:1000,h:800,value:1});
  const z2 = V.zoomAbout(z,{x:600,y:200,stage,w:1000,h:800,value:2});
  const art = (view,x,y) => ({x:(x-400-view.pan.x)/view.zoom+500,y:(y-300-view.pan.y)/view.zoom+400});
  const a = art(z,600,200), b = art(z2,600,200);
  assert.ok(Math.abs(a.x-b.x) < 1e-9 && Math.abs(a.y-b.y) < 1e-9);
  assert.equal(z2.fitted,false);
});
test('a locked viewport ignores zoom from every path and counts the blocked attempts', () => {
  const v = V.create(true), stage = {left:0,top:0,width:800,height:600};
  const before = JSON.stringify({zoom:v.zoom,pan:v.pan});
  for (const value of [.1,.5,3,4]) { const r = V.zoomAbout(v,{x:100,y:100,stage,w:500,h:500,value}); assert.equal(r,v); }
  assert.equal(JSON.stringify({zoom:v.zoom,pan:v.pan}),before); assert.equal(v.blocked,4);
  assert.equal(V.allow(v,'pan'),false); v.locked = false; assert.equal(V.allow(v,'pan'),true);
});
test('zoom is clamped between a small floor and 400 percent', () => {
  const v = V.create(), stage = {left:0,top:0,width:800,height:600};
  assert.equal(V.zoomAbout(v,{x:0,y:0,stage,w:500,h:500,value:99}).zoom,4);
  assert.equal(V.zoomAbout(v,{x:0,y:0,stage,w:500,h:500,value:.0001}).zoom,.05);
});

test('phone fit is as large as the screen allows and centres between the bars', () => {
  const tall = V.fitPhone(1080,2340,390,845,60,740);
  assert.ok(Math.abs(tall.zoom-Math.min(390/1080,845/2340)) < 1e-9); assert.ok(Math.abs(tall.pan.y) < 1);
  const square = V.fitPhone(1440,1440,390,844,60,740);
  assert.equal(square.zoom,390/1440); assert.equal(square.pan.y,(60+740)/2-422);
  const story = V.fitPhone(1080,1920,390,844,200,844);   /* may not be pushed off the screen */
  assert.ok(Math.abs(story.pan.y) <= (844-1920*story.zoom)/2+1e-9);
});
