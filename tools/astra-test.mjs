import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {Walker,Car} from '../projects/templates/open-world/vehicle.js';
import {Touring} from '../projects/templates/open-world/touring.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';

function flat() {
  return {walker:new Walker(),ready:true,mode:'play',a:{cam:{yaw:0,dist:6,pitch:.1},input:{keys:new Set()}},
    group:new THREE.Group(),launch:{root:{visible:false}},brawl:{holster(){}},say(){},
    tilePending:()=>false,groundAt:()=>5,heightAt:()=>5,resolve:(x,z)=>({x,z}),
    bi:{inside:()=>null},roadAt:()=>null,ocean:{heightAt:()=>0}};
}
test('quarter stick gives quarter walking speed and diagonals are capped',()=>{
  const g=flat(),w=g.walker;
  for(let i=0;i<90;i++) w.update(1/60,.25,0,false,false,g);
  assert.ok(Math.abs(w.speed-.475)<.01);
  for(let i=0;i<90;i++) w.update(1/60,1,1,false,false,g);
  assert.ok(Math.abs(w.speed-1.9)<.01);
});
test('leaving the motorway preserves momentum and sand slows the car progressively',()=>{
  const g=flat(),c=new Car({physicsOnly:true});
  c.speed=31;
  c.update(1/60,1,0,false,g);
  assert.ok(c.speed>30 && c.speed<31);
  g.surface={nameAt:()=> 'beach'};
  for(let i=0;i<240;i++)c.update(1/60,1,0,false,g);
  assert.ok(c.speed<16 && c.speed>6 && c.traction<.6);
});
test('bike dismount keeps the travelled position, flight returns to takeoff and water landing exits locally',()=>{
  const g=flat(),w=g.walker;g.inStore=()=>false;const t=new Touring(g);
  t.start('bike');
  for(let i=0;i<120;i++) t.step(1/60,{mx:0,mz:1});
  t.stop();
  const start=w.z;
  assert.ok(start<-3);
  t.start('plane');t.step(.05,{mx:1,mz:1});
  assert.ok(w.y>310 && w.z<start);
  t.stop();assert.equal(w.z,start);assert.equal(g.a.cam.dist,6);
  t.start('plane');g.heightAt=()=>-4;g.a.input.keys.add(' ');w.y=1.7;
  t.step(.05,{mx:0,mz:0});assert.ok(t.landed);
  t.stop();assert.ok(w.z<start);
});
test('reverse one-way segments and motorway directions agree across tile boundaries',()=>{
  const g=new RoadGraph();
  g.addTile('a',{roads:[{id:1,c:'primary',oneway:'-1',p:[9900,0,10000,0]}]},0,0);
  g.addTile('b',{roads:[{id:2,c:'motorway',p:[100,0,0,0]}]},1000,0);
  const a={x:990,z:0},b={x:1010,z:0};
  assert.equal(g.route(a,b),null);
  assert.equal(g.route(b,a).length,3);
  assert.equal(g.route(a,b,{walk:true}).length,3);
  g.closed.add(1);assert.equal(g.route(b,a),null);
});
test('indexed destinations fall inside their source regions',()=>{
  const read=f=>JSON.parse(fs.readFileSync(new URL('../data/world/za/'+f,import.meta.url)));
  const {places}=read('destinations.json'),{regions}=read('manifest.json');
  assert.ok(places.length>2800);
  for(const p of places){
    const [s,w,n,e]=regions[p.region].bbox;
    assert.ok(p.n && p.lat>=s-.01 && p.lat<=n+.01 && p.lon>=w-.01 && p.lon<=e+.01,p.n);
  }
});

test('national roads, relief, and local destinations load into separate datasets',async t=>{
  const base = new URL('../data/world/za/',import.meta.url);
  t.mock.method(globalThis,'fetch',async url=>new Response(fs.readFileSync(new URL(url))));
  globalThis.document = {baseURI:new URL('../',import.meta.url).href};
  try {
    const {DataProvider}=await import('../projects/templates/open-world/data.js');
    const provider=new DataProvider(base.href),nat=await provider.getNational();
    assert.ok(nat.roads.length>40000 && nat.places.length>=748);
    assert.equal(provider.dem.data.length,provider.dem.cols*provider.dem.rows);
    assert.ok(provider.destinations.some(p=>p.n.includes('Bootlegger')));
  } finally {delete globalThis.document;}
});

test('Sea Point has no elevation spikes and the inland terrain stays above sea level',()=>{
  const field=name=>{
    const t=JSON.parse(fs.readFileSync(new URL('../data/world/za/capetown/t_'+name+'.json',import.meta.url)));
    const b=Buffer.from(t.hm,'base64');
    return new Int16Array(b.buffer,b.byteOffset,b.length/2);
  };
  assert.ok(Math.max(...field('-5_2'))<100);
  assert.ok(Math.min(...field('-3_13'))>0);
});
