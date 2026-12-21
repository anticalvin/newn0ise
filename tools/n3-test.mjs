import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Object3D} from 'three';
import {Walker} from '../projects/templates/open-world/vehicle.js';
import {Gait,BLOCK_LEG} from '../src/core/soma/gait.js';
import {clipRoad,itinerary,locate} from '../projects/templates/open-world/navigation.js';
const data=JSON.parse(fs.readFileSync(new URL('../data/world/za/n3.json',import.meta.url)));

test('every itinerary segment exists in the road pack in its permitted direction',()=>{
  const edges=new Set();
  for(const {p,oneway} of data.roads)for(let i=1;i<p.length;i++){
    if(oneway!=='-1')edges.add(p[i-1]+'/'+p[i]);
    if(!['yes','true','1'].includes(oneway))edges.add(p[i]+'/'+p[i-1]);
  }
  for(const city of ['durban','johannesburg']){
    const p=data[city],route=itinerary(p,city);
    assert.ok(route.remaining[0]>550000 && route.remaining[0]<590000);
    for(let i=1;i<p.length;i++)assert.ok(edges.has(p[i-1]+'/'+p[i]));
    assert.equal(locate(route,...p.at(-1)).remaining,0);
    for(const town of data.towns)assert.ok(locate(route,town.lon,town.lat).distance<10000,town.n);
  }
  assert.deepEqual(data.durban.at(-1),data.johannesburg[0]);
  assert.deepEqual(data.johannesburg.at(-1),data.durban[0]);
});
test('long road segments meet on the shared chunk edge',()=>{
  assert.deepEqual(clipRoad([-100,20],[2100,460],1000),[[0,40],[1000,240]]);
  assert.deepEqual(clipRoad([-1100,20],[1100,460],1000),[[0,240],[1000,440]]);
  assert.equal(clipRoad([-100,-10],[1010,-10],1000),null);
});
test('walker stays grounded on a descending curb, can still jump',()=>{
  const w=new Walker(),world={resolve:(x,z)=>({x,z}),groundAt:x=>x>.5?-.18:0};
  for(let i=0;i<60;i++){w.update(1/60,1,0,false,false,world);assert.ok(w.onGround);}
  assert.equal(w.y,-.18);
  w.update(1/60,1,0,false,true,world);
  assert.ok(!w.onGround&&w.vy>0);
});
test('walking keeps one planted foot and limits vertical movement',()=>{
  const root=new Object3D(),ch={root,hips:root},g=new Gait(),steps=[];
  g.onStep=side=>steps.push(side);
  for(let i=0;i<240;i++){
    root.position.z+=1.9/60;
    g.update(ch,1/60,{vf:1.9,vs:0,streetWalk:true},BLOCK_LEG,()=>0,BLOCK_LEG.hipY);
    assert.ok(g.f.some(foot=>foot.mode===0));
    assert.ok(g.hipY>.88&&g.hipY<1);
  }
  assert.ok(steps.length>=6);
  for(let i=1;i<steps.length;i++)assert.notEqual(steps[i],steps[i-1]);
});

test('pedestrian contact follows rendered pavement but ignores an overhead crossing',async()=>{
  const {StreetFloor}=await import('../projects/templates/open-world/decks.js');
  const geometry={
    attributes:{position:{array:[0,.1,0, 0,.2,6, 6,.1,0, 0,5,0, 0,5,6, 6,5,0]}},
    index:{array:[0,1,2,3,4,5]}
  };
  const floor=new StreetFloor(geometry);
  assert.ok(Math.abs(floor.at(1,3,0)-.15)<1e-6);
  assert.equal(floor.at(1,3,5),5);
  assert.equal(floor.at(5,5,0),0);
});
