import test from 'node:test';
import assert from 'node:assert/strict';
import {impact,respond} from '../projects/templates/open-world/contacts.js';
import {Sim} from '../projects/templates/open-world/sim.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {frontages} from '../projects/templates/open-world/yards.js';
import {bodies,fleetModel} from '../projects/templates/open-world/traffic-models.js';
import {board,finishDoor} from '../projects/templates/open-world/boarding.js';
const driver={x:0,z:0,y:0,yaw:0,speed:18};
const other={x:0,z:3.9,kind:'car',yaw:0,v:3};
test('passing, closing, crossing, reversing and separating',()=>{
  assert.equal(impact(driver,{...other,x:2,z:.8}),0);
  assert.equal(impact(driver,{...other,v:18}),0);
  assert.equal(impact(driver,{...other,v:22}),0);
  assert.equal(impact(driver,other),15);
  assert.equal(impact(driver,{...other,z:2.75,yaw:Math.PI/2}),18);
  assert.equal(impact(driver,{kind:'ped',x:1.25,z:1}),0);
  assert.equal(impact({...driver,speed:-8},{kind:'ped',x:0,z:-2}),8);
  assert.equal(impact(driver,{kind:'ped',x:0,z:-2}),0);
});
test('visible rig position wins over the simulation waypoint and ignores overpasses',()=>{
  const sim=new Sim(new RoadGraph());
  const ped={kind:'ped',tier:'near',x:0,z:1,rig:{pos:{x:2,z:-99}}};
  sim.origin={x:0,z:100};sim.actors.set('p',ped);
  assert.equal(sim.hitByVehicle({...driver}).peds,0);
  ped.rig.pos.x=0;sim.actorFloor=()=>5;
  assert.equal(sim.hitByVehicle({...driver}).peds,0);
  sim.actorFloor=()=>0;
  assert.equal(sim.hitByVehicle({...driver}).peds,1);
  sim.dispose();
});
test('bumps stay upright, medium contact staggers and hard impulses are capped',()=>{
  const hits=[],spy={rigHit:(a,o)=>hits.push(o)};
  for(const v of [4,9,40,90])respond({rig:{}},v,0,0,spy);
  assert.equal(hits.length,3);assert.ok(hits[0].soft);assert.equal(hits[0].fell,0);
  assert.equal(hits[1].fell,1);assert.equal(hits[1].push,hits[2].push);
});
test('traffic hulls match their rendered dimensions',()=>{
  for(const id of Object.keys(bodies)){
    const {geometry,material}=fleetModel(id);
    geometry.computeBoundingBox();
    const b=geometry.boundingBox,[,w,h,l]=bodies[id];
    assert.ok(Math.abs(b.max.x-b.min.x-w)<.22,id);
    assert.ok(Math.abs(b.max.z-b.min.z-l)<.13,id);
    assert.ok(Math.abs(b.max.y-h)<.1,id);
    geometry.dispose();material.dispose();
  }
});
test('short street facade wins over long side wall regardless of winding',()=>{
  for(const p of [[100,100,160,100,160,230,100,230],[100,100,100,230,160,230,160,100]]){
    const lot=frontages({tx:1,tz:5,roads:[{id:2,c:'residential',p:[0,20,350,20]}],buildings:[{k:'house',id:3,h:4,p}]},true).fronts.get(3);
    assert.equal(lot.front.nz,-1);assert.equal(lot.rear.nz,1);assert.ok(lot.wood);
  }
});
test('blocked exit uses the opposite door, and never exits into a building',()=>{
  const calls=[],model={anchors:{exitD:[-2,0,0],seat:[-.4,0,0]},setDoor:(...args)=>calls.push(args)};
  const w={car:{...driver,mesh:{scale:{x:1,z:1},userData:{model}}},walker:{},groundAt:()=>0,bi:{resolve:x=>({moved:x<0})}};
  assert.ok(board(w,false));assert.equal(w.walker.x,2);finishDoor(w);
  assert.deepEqual(calls,[[1,true],[1,false]]);
  w.bi.resolve=()=>({moved:true});assert.equal(board(w,false),false);
});

test('a driver pulls out round your parked car, clears it, and comes back to the lane',()=>{
  const sim=new Sim(new RoadGraph()),a={x:0,z:0,yaw:0};sim.parked={x:0.4,z:40,y:0};let near=99;
  for(let i=0;i<900;i++){a.z+=5/60;a.x=-(a.dodge||0);sim.goRound(a,0,1,1/60);if(Math.abs(a.z-40)<4)near=Math.min(near,Math.abs(a.x-.4));}
  assert.ok(near>2.2,'passed '+near+' m from its middle');assert.ok(Math.abs(a.dodge)<.05);
  sim.parked=null;a.dodge=1;for(let i=0;i<60;i++)sim.goRound(a,0,1,1/60);assert.equal(a.dodge,0);
});
