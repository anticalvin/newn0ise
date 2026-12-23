import test from 'node:test';
import assert from 'node:assert/strict';
import {streetProps} from '../projects/templates/open-world/buildings.js';
import {shopWall,frontageRoads} from '../projects/templates/open-world/places.js';
import {pedestrianRoad,nearestStreetWalk} from '../projects/templates/open-world/streetlife.js';
import {CLASSES,RoadGraph,roadIndex} from '../projects/templates/open-world/roads.js';
const H=()=>0;
const road=(id,c,z,y=null)=>({id,c,oneway:'yes',p:[1000,z*10,9000,z*10],...(y===null?{}:{deck:Array(161).fill(y*100)})});
test('parallel same-height viaducts exclude every lane pole but retain outside parapet lights',()=>{
  const tile={size:1000,roads:[road(123,'motorway',500,10),road(456,'motorway',512,10)],areas:[],buildings:[]};
  const ix=roadIndex(tile,H),out=streetProps(tile,H,()=>true);
  assert(out.lamps.length>10);
  for(const [x,y,z] of out.lamps)assert(!ix.coverSame(x,z,.14,null,1,y));
});
test('true grade separation retains a legitimate parapet lamp above another roadway',()=>{
  const tile={size:1000,roads:[road(123,'motorway',500,10),road(456,'motorway',512),road(789,'motorway',488)],areas:[],buildings:[]};
  const ix=roadIndex(tile,H),out=streetProps(tile,H,()=>true).lamps;
  const decks=out.filter(p=>p[1]===10);
  assert(decks.length>10);assert(decks.some(([x,y,z])=>ix.coverSame(x,z,.14,null,0,0)),'projected overlap on the lower level is allowed');
  assert(decks.every(([x,y,z])=>!ix.coverSame(x,z,.14,null,1,y)));
});
test('no pole on the ground, on a ramp or under a footbridge runs up through what is above it',()=>{
  const tile={size:1000,roads:[road(123,'motorway',500,4),{...road(456,'motorway',500,10),p:[5000,1000,5000,9000]}],areas:[],buildings:[]};
  const out=streetProps(tile,H,()=>true).lamps,low=out.filter(p=>p[1]===4); assert(low.length>10); assert(low.every(([x])=>Math.abs(x-500)>5));
  assert.equal(streetProps(tile,H,()=>true,null,null,()=>true).lamps.length,0);
});
test('tile boundary remains clear of poles when neighbor tile not indexed',()=>{
  const tile={size:1000,roads:[{id:11,c:'motorway',p:[0,5000,10000,5000],deck:Array(201).fill(1000)}],areas:[],buildings:[]};
  const out=streetProps(tile,H,()=>true).lamps;
  assert(out.length>10); assert(out.every(([x,,z])=>x>=12&&x<=988&&z>=12&&z<=988));
});
const box=(id,h,x,z,w,d,mh=0)=>({id,h,mh,p:[x*10,z*10,(x+w)*10,z*10,(x+w)*10,(z+d)*10,x*10,(z+d)*10]});
const pick=(d,x,z)=>shopWall(d,d.buildings.map(b=>[b.p[0]/10,b.p[1]/10]),x,z,34,()=>true,null,5,new Map(),frontageRoads(d),(u,v)=>!roadIndex(d,H).coverSame(u,v,.28,null,0,0));
test('storefront requires a ground-access street and actually rendered ground floor, not shed or parent outline',()=>{
  const parent={...box(4,18,100,510,800,40),parts:[box(5,5,200,514,20,26)]};
  const residential=road(1,'residential',500);
  const d={roads:[residential],buildings:[parent]}; const f=pick(d,210,512);
  assert(f&&f.building.id===5);assert.equal(f.pz,514);
  assert.equal(pick({...d,roads:[road(1,'motorway',500)]},210,512),null);
  assert.equal(pick({...d,buildings:[box(6,1.1,200,514,20,26)]},210,512),null);
  assert.equal(pick({...d,buildings:[{...parent,parts:[box(7,12,200,514,20,26,5)]}]},210,512),null);
});
test('pedestrians can use mapped sidewalks and actual footways but not highway margins, ramps, inaccessible decks',()=>{
  const e=(c,r={})=>({c,cls:CLASSES[c],r:{c,...r}});
  assert(!pedestrianRoad(e('motorway')));assert(!pedestrianRoad(e('trunk_link')));assert(!pedestrianRoad(e('primary_link')));
  assert(!pedestrianRoad(e('trunk')));assert(pedestrianRoad(e('trunk',{sidewalk:'both'})));
  assert(pedestrianRoad(e('residential')));assert(!pedestrianRoad(e('primary',{sidewalk:'no'})));
  assert(!pedestrianRoad(e('primary',{deck:[0,100]})));assert(pedestrianRoad(e('footway',{bridge:'yes'})));
  const g=new RoadGraph();g.addTile('a',{roads:[{id:1,c:'motorway',p:[0,50,1000,50]},{id:2,c:'residential',p:[0,200,1000,200]}]},0,0);
  assert.equal(nearestStreetWalk(g,50,5).edge.r.id,2,'shop crowd exits by real sidewalk not nearer motorway');
});
