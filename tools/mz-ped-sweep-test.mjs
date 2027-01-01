import test from 'node:test';
import assert from 'node:assert/strict';
import { Car } from '../projects/templates/open-world/vehicle.js';
import { Sim } from '../projects/templates/open-world/sim.js';
import { RoadGraph } from '../projects/templates/open-world/roads.js';
import { impact } from '../projects/templates/open-world/contacts.js';

for(const hz of [20,30,60,120]) test('actual Car/Sim high-speed visible body contact at '+hz+'Hz',()=>{
 const sim=new Sim(new RoadGraph());sim.origin={x:100,z:100};sim.actorFloor=a=>a.y||0;
 const car=new Car({physicsOnly:true});car.z=-2.5;car.speed=65;
 const a={kind:'ped',tier:'near',x:20,z:20,rig:{pos:{x:-100,z:-100}}};
 const clear={kind:'ped',tier:'near',x:1.5,z:0},deck={kind:'ped',tier:'near',x:0,z:0,y:5};
 sim.actors.set('a',a);sim.actors.set('clear',clear);sim.actors.set('deck',deck);
 sim.others=()=>[a]; // same active rig must not receive a second handoff
 let calls=0;const brawl={rigHit(){calls++;},fall(){assert.fail('unrelated body hit');}};
 const world={car,driving:true,sim,groundAt:()=>0,roadAt:()=>null,resolve:(x,z)=>({x,z,moved:false})};
 let peds=0,atContact;
 for(let i=0;i<hz/3;i++) {const dt=1/hz;sim.time+=dt;car.update(dt,1,0,false,world);const h=sim.hitByVehicle(car,brawl);peds+=h.peds;if(h.peds)atContact=impact(car,a,sim.origin);}
 assert.equal(peds,1);assert.equal(calls,1);assert.equal(car.pedSweep,null);
 if(hz===20)assert.equal(atContact,0,'endpoint-only test would miss this visible rig');
 sim.dispose();
});
