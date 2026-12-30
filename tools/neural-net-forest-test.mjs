import test from 'node:test';
import assert from 'node:assert/strict';
import {ForestJourney,ForestRegion,forestCentre,forestHeading,forestGround,forestChunk,forestClimate,chunkAt,CHUNK,WINDOW} from '../projects/templates/neural-net/forest-region.js';
import {FOREST_ID} from '../projects/templates/neural-net/forest-address.js';
import {resolve,dial} from '../projects/templates/neural-net/worlds.js';
import {ATLAS} from '../projects/templates/neural-net/atlas.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {PROTOCOL} from '../projects/templates/neural-net/data.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function steerToRoad(j){const c=j.car,look=Math.max(8,Math.abs(c.speed)*.9),desired=Math.atan2(forestCentre(c.z+look)-c.x,look);return clamp(wrap(desired-c.yaw)*1.7,-.7,.7);}
test('deterministic signed chunks and forest road agree across boundaries; caches remain bounded',()=>{
 for(const i of [-100000,-4,-1,0,1,12345]){
  const a=forestChunk(i),b=forestChunk(i);assert.deepEqual(a.trees,b.trees);assert.deepEqual(a.plants,b.plants);assert.ok(a.climate.dryness<.30?a.trees.length>200:a.trees.length>=0);assert.deepEqual(a.climate,b.climate);assert.ok(a.trees.every(t=>Math.abs(t.x-forestCentre(t.z))>=9&&t.z>=a.start&&t.z<a.start+CHUNK));
  const z=i*CHUNK;assert.ok(Math.abs(forestGround(forestCentre(z),z-.0001)-forestGround(forestCentre(z),z+.0001))<.0001);
 }
 const w=new ForestRegion();for(let i=-60;i<=60;i++){w.chunk(i);assert.ok(w.cache.size<=WINDOW*2+5);}
 assert.notEqual(forestChunk(0).trees[0].x,forestChunk(1).trees[0].x);
});
test('actual streamed Car drives through dozens of chunks, stops before local door, then restores exact parked coordinates',()=>{
 const j=new ForestJourney(),seen=new Set();let max=null;
 for(let i=0;i<60*100;i++){j.tick(1/60,.56,steerToRoad(j),false);seen.add(chunkAt(j.car.z));
  assert.ok(j.region.cache.size<=WINDOW*2+5);assert.ok(!j.door,'door cannot appear while throttle is held');assert.ok(Math.abs(j.car.x-forestCentre(j.car.z))<6.2);max=Math.max(max||0,j.car.speed);
 }
 assert.ok(seen.size>25&&j.distance>1800&&max>15);assert.ok(j.car.speed>10);
 j.tick(1/60,0,0,true);assert.equal(j.canEnter(),false);
 for(let i=0;i<360;i++)j.tick(1/60,0,0,true);
 assert.ok(j.canEnter());const d=j.door;assert.ok(!j.region.resolve(d.x,d.z,.95).moved);assert.ok(Math.abs(d.x-forestCentre(d.z))>ROAD_MARGIN);
 const snapshot=j.snapshot(),restored=new ForestJourney({snapshot});assert.deepEqual(restored.snapshot(),snapshot);assert.equal(restored.car.speed,0);assert.equal(restored.door,null);
 j.tick(1/60,.5,0,false);assert.equal(j.canEnter(),false);assert.equal(j.door,null);
 console.log('drive proof', {chunks:seen.size,metres:j.distance,top:max,cache:j.region.cache.size,generated:j.region.generated});
});
const ROAD_MARGIN=5.3;
test('actual Car capsule collision meets a modeled trunk; recovery puts it back on the road without losing journey distance',()=>{
 const j=new ForestJourney(), t=forestChunk(0).trees.find(q=>q.x-forestCentre(q.z)>9.5&&q.x-forestCentre(q.z)<15.5&&[2.5,3,4,5,6,7].every(d=>!j.region.resolve(q.x-d,q.z,1).moved));assert.ok(t,'clear approach to a real tree');
 j.car.x=t.x-6;j.car.z=t.z;j.car.y=j.region.groundAt(j.car.x,j.car.z);j.car.yaw=Math.PI/2;j.car.speed=7.5;
 assert.ok(j.region.resolve(t.x,t.z,1).moved);let peak=0;for(let i=0;i<220;i++){j.tick(1/60,.8,0,false);peak=Math.max(peak,j.car.x);}
 assert.ok(j.region.impacts>0,'tree collision reached Core car strike path');assert.ok(peak<t.x+.5,'car did not drive through target trunk');
 const old=j.distance,z=j.car.z;j.recover();assert.equal(j.distance,old);assert.equal(j.car.z,z);assert.equal(j.car.x,forestCentre(z));assert.equal(j.car.speed,0);
});
test('normal Neural-Net room links enter local forest and return to it from reservoir; remote roster does not broadcast generated private location',()=>{
 assert.equal(dial('The Green Distance'),FOREST_ID);assert.ok(ATLAS.find(f=>f.id==='motion').places.includes(FOREST_ID));assert.equal(resolve(FOREST_ID).private,true);
 const room=createRoom(),make=n=>{let inbox=[],id=room.join(m=>inbox.push(m),{v:PROTOCOL,name:n});return {p:room.players.get(id),inbox,send:m=>room.message(id,m)};},a=make('Driver'),b=make('Observer');
 const settle=()=>{for(let i=0;i<60;i++)room.step(1/60);};
 a.send({k:'dial',to:'road'});settle();const link=resolve('road').links.forest;a.p.x=link.at[0];a.p.z=link.at[1];a.send({k:'go',link:'forest'});assert.equal(a.p.sector,FOREST_ID);
 const mask=b.inbox.findLast(m=>m.k==='roster')?.players.find(p=>p.name==='Driver');assert.equal(mask?.sector,null);
 settle();a.send({k:'dial',to:'reservoir'});assert.equal(a.p.sector,'reservoir');settle();const back=resolve('reservoir').links.forest;a.p.x=back.at[0];a.p.z=back.at[1];a.send({k:'go',link:'forest'});assert.equal(a.p.sector,FOREST_ID);
});

test('roadside details are deterministic, have collision bins, and keep the shoulder passage unobstructed',()=>{
 for(let i=-30;i<=30;i++){
  const a=forestChunk(i),b=forestChunk(i);assert.deepEqual(a.props,b.props);assert.ok(a.props.length<=9);
  for(const p of a.props){
   assert.ok(Math.abs(p.x-forestCentre(p.z))-p.r>8.45);
   assert.ok(p.z>=a.start&&p.z<a.start+CHUNK);
   assert.ok(a.bins.get(Math.floor(p.x/6)+','+Math.floor((p.z-a.start)/6)).includes(p));
   assert.ok(new ForestRegion().resolve(p.x,p.z,.95).moved);
  }
  for(const p of a.plants.filter(p=>p.verge))assert.ok(Math.abs(p.x-forestCentre(p.z))>=8.2);
 }
});
