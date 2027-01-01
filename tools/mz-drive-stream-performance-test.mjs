import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {streetProps,streetPropSteps,streetPropRoad} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {RoadGraph,CLASSES} from '../projects/templates/open-world/roads.js';
import {Sim} from '../projects/templates/open-world/sim.js';
const prior=[
 ['-1_4',344,189,'85e91b35dc3accd37a14644a640e633dc849428fe231c8bb41380e9dc63f9ac6'],
 ['-2_4',603,3,'7b939b8b249de1a33a444fea34de786f22bd55f9e63216da4505b24fb53a4e1e'],
 ['0_4',129,17,'7a8ad87ca03f59912dca3ad0c263f3a3c9613f893133e14b316e81fff3b7584b'],
 ['1_4',121,14,'8663c03756c83e1ce6bf6cbf44107cfca09ffdbeebfe941588dcbcf361b8d394'],
 ['1_5',600,135,'787b86bf99c46be3500dd6c8a14299e7600203a249a6556c94937aa60f3b3d76'],
 ['2_6',254,657,'37c40a2f4096566b002f31cf91308156d5ce5d7c66b7c7d5965072e84ed29d05'],
 ['3_3',411,118,'18548ce3dc576073f8282fa579453a0a8eaddd517a27b31eba52eef3f446beee'],
 ['4_3',490,52,'a2bb92f01811a8bb0cb760a245c9e4b70b450a1c5c9ef8287c5da999d95ffe6e']
];
const load=k=>JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+k+'.json',import.meta.url)));
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
for(const [k,lamps,trees,expected] of prior)test('mapped street props preserve exact #759 placement '+k,()=>{
 const d=load(k),h=new HeightField(d),H=(x,z)=>h.at(x,z),roadsOk=r=>!!CLASSES[r.c]?.car&&r.c!=='service'&&r.c!=='track';
 const gen=streetPropSteps(d,H,roadsOk);let result,steps=0;
 do{result=gen.next();steps++;}while(!result.done);
 assert.ok(steps>10,'sliced placement');assert.equal(result.value.lamps.length,lamps);assert.equal(result.value.trees.length,trees);assert.equal(hash(result.value),expected);
 assert.deepEqual(streetProps(d,H,roadsOk),result.value);
});
test('actual GeoWorld builder yields mapped street calculation across scheduler budgets',async()=>{
 const previous=globalThis.document;globalThis.document={baseURI:'http://localhost/'};
 let GeoWorld;try{({GeoWorld}=await import('../projects/templates/open-world/manager.js'));}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 const world=Object.assign(Object.create(GeoWorld.prototype),{T:1000,tiles:new Map(),surfaceOn:false,nearing:()=>0});
 const t={key:'-1_4',data:load('-1_4')};t.hf=new HeightField(t.data);
 t.jobs=(function*(){t.street=yield* world.streetSteps(t);t.jobs=null;})();world.tiles.set(t.key,t);
 let frames=0;while(t.jobs&&frames++<1000)world.runJobs(.15);
 assert.ok(frames>1);assert.ok(!t.jobs);assert.ok(t.steps>100);
 // The mapped Duncan update deliberately admits named lit service routes;
 // the old predicate's eight hashes above remain unchanged. Assert exact new
 // manager policy and parity with synchronous placement for this actual tile.
 assert.equal(t.street.lamps.length,407);assert.equal(t.street.trees.length,189);
 assert.equal(hash(t.street),'f812bf53ed359f7fb653fa24eba68593ea5c032541ce8a869773ba79ed01db1a');
 assert.deepEqual(t.street,streetProps(t.data,(x,z)=>t.hf.at(x,z),streetPropRoad));
});
test('player contact checks floor only for actual overlap, preserves deck separation',()=>{
 const s=new Sim(new RoadGraph()),car={x:0,z:0,y:0,yaw:0,speed:0};
 for(let i=0;i<200;i++)s.actors.set('far-'+i,{kind:'ped',tier:'near',x:10+i*.5,z:1});
 const near={kind:'ped',tier:'near',x:0,z:0,y:0},deck={...near,y:5};
 s.actors.set('near',near);s.actors.set('deck',deck);let floors=0;s.actorFloor=a=>{floors++;return a.y||0;};
 s.part(car);assert.equal(floors,2);assert.notEqual(near.x,0);assert.equal(deck.x,0);s.dispose();
});
