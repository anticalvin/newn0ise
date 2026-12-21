import test from 'node:test';
import assert from 'node:assert/strict';
import {OPENINGS,fitOpening,identifyBuild,wallTop,slabBottom,SLAB,sameFootprint,wallsAlongFloor} from '../src/build-room.js';
const wall=(a=[0,0],b=[5,0],props={})=>({a,b,l:0,items:[],...props});
const house=(walls=[])=>({walls,floors:[],roofs:[],stairs:[]});
test('opening fit keeps the preview on the wall and rejects overlap without touching existing openings',()=>{
  const w=wall(),d=house([w]);identifyBuild(d);
  const atEnd=fitOpening(d,w,'window',0,undefined,undefined,true);
  assert.equal(atEnd.at,OPENINGS.window.width/2+.12);assert.equal(atEnd.bottom,.9);
  const win={t:'window',at:2.2,w:1.2,id:'w1'};w.items.push(win);
  assert.match(fitOpening(d,w,'door',2.4).reason,/another opening/);
  assert.match(fitOpening(d,w,'window',2.2,1.4).reason,/another opening/);
  assert.equal(fitOpening(d,w,'window',2.2,1.4,'w1').w,1.4);
  assert.deepEqual(w.items,[win]);
  assert.match(fitOpening(d,wall([0,0],[1.1,0]),'window',.5).reason,/short/);
  assert.match(fitOpening(d,wall([0,0],[5,0],{k:.6}),'door',1).reason,/straight/);
  assert.match(fitOpening(d,wall([0,0],[5,0],{h:1.9}),'window',1).reason,/low/);
});
test('legacy walls, floors and openings gain stable distinct IDs even across a save/reload',()=>{
  const d=house([wall([0,0],[3,0],{items:[{t:'door',at:1,w:1},{t:'window',at:2.3,w:1,id:'kept'}]}),wall()]);
  d.floors.push({l:0},{l:1,id:'floor-1'});identifyBuild(d);
  const ids=()=>[...d.walls.map(x=>x.id),...d.walls[0].items.map(x=>x.id),...d.floors.map(x=>x.id)];
  assert.equal(new Set(ids()).size,6);assert.equal(d.floors[1].id,'floor-1');assert.equal(d.walls[0].items[1].id,'kept');
  assert.deepEqual(identifyBuild(JSON.parse(JSON.stringify(d))),d);
});
test('storey changes raise subsequent floors and ceilings without changing ground elevation',()=>{
  const d=house([wall(),wall([0,0],[5,0],{l:1,h:2.4})]);d.heights=[3.15];
  assert.equal(slabBottom(d,0)+SLAB,.14);assert.ok(Math.abs(slabBottom(d,1)+SLAB-3.43)<1e-8);
  assert.ok(Math.abs(slabBottom(d,2)+SLAB-6.27)<1e-8);assert.equal(wallTop(d,d.walls[0]),3.15);assert.equal(wallTop(d,d.walls[1]),2.4);
});
test('room finishes affect only perimeter walls on the selected storey',()=>{
  const f={l:0,x0:0,z0:0,x1:5,z1:3},reverse={l:1,pts:[[5,3],[5,0],[0,0],[0,3]]};
  assert.ok(sameFootprint(f,reverse));assert.ok(!sameFootprint(f,{...f,x1:6}));
  const w=wall([5,0],[0,0]),other=wall([0,0],[5,0],{l:1}),inner=wall([0,1],[5,1]),d=house([w,other,inner]);
  assert.deepEqual(wallsAlongFloor(d,f),[w]);
});
