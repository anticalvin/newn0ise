import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from '../projects/templates/neural-net/worlds.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {PROTOCOL} from '../projects/templates/neural-net/data.js';
import {compile} from '../src/film/film.js';
import {ForestJourney,ForestRegion,forestChunk,forestStation,nearestForestStation,forestCentre,forestHeading,CHUNK,GREEN_ROUTE} from '../projects/templates/neural-net/forest-region.js';
import {forestMood,INTERLINE_CHAPTERS,JOURNEY_MOTIFS} from '../projects/templates/neural-net/journey-motifs.js';
const id=i=>'~liminal:passage:'+i;
test('eight chapters, 33 optional memory alcoves, recurring motifs, existing exact route',()=>{
 const stations=[],chapters=new Set(),motifs=new Set();
 for(let n=0;n<256;n++){const w=resolve(id(n));assert.equal(w.waymark.number,n+1);chapters.add(w.waymark.chapter);
  assert.equal(w.links.next.to[0],n<255?id(n+1):'unsent');assert.equal(w.links.prev.to[0],n?id(n-1):'unsent');
  if(w.things.memory){stations.push(n);motifs.add(w.waymark.station);assert.ok(w.things.memory.note.includes(w.waymark.chapter));assert.ok(Math.abs(w.things.memory.at[0])>3.5);assert.ok(w.things.memory.reach<=2.1);}
 }
 assert.equal(stations.length,33);assert.equal(chapters.size,INTERLINE_CHAPTERS.length);assert.equal(motifs.size,JOURNEY_MOTIFS.length);
 for(const n of [0,8,32,64,96,128,160,192,224,255]){const w=resolve(id(n)),f=compile(w.spec());assert.ok(f.counts.triangles<30000);assert.deepEqual(f.warnings,[]);assert.ok(f.meshes.every(m=>m.pos.every(Number.isFinite)));}
});
test('physical clue reach uses existing room authority; only visitor reads the note',()=>{
 const room=createRoom(),visitor=name=>{const messages=[],id=room.join(m=>messages.push(m),{v:PROTOCOL,name}),p=room.players.get(id);return{messages,p,send:m=>room.message(id,m)};},a=visitor('A'),b=visitor('B');
 a.send({k:'party',op:'ask',id:b.p.id});b.send({k:'party',op:'yes',id:a.p.id});a.send({k:'dial',to:id(0)});for(let i=0;i<60;i++)room.step(1/60);
 const m=resolve(id(0)).things.memory;
 a.send({k:'use',id:'memory'});assert.ok(!a.messages.some(x=>x.text===m.note));
 const from=[a.p.x,a.p.z],n=Math.ceil(Math.hypot(m.at[0]-from[0],m.at[1]-from[1])/.5);
 for(let i=1;i<=n;i++){for(let j=0;j<10;j++)room.step(1/60);a.send({k:'move',epoch:a.p.epoch,x:from[0]+(m.at[0]-from[0])*i/n,z:from[1]+(m.at[1]-from[1])*i/n,y:0});}
 a.send({k:'use',id:'memory'});assert.ok(a.messages.some(x=>x.text===m.note));assert.ok(!b.messages.some(x=>x.text===m.note));assert.equal(a.p.sector,id(0));assert.equal(b.p.sector,id(0));
});
test('signed forest waymarks have clear shoulders, deterministic collision and unchanged snapshots',()=>{
 const region=new ForestRegion();
 for(let i=-29;i<=29;i+=2){const station=forestStation(i);if(!station)continue;
  const a=forestChunk(i),b=forestChunk(i);assert.deepEqual(a.station,b.station);
  assert.equal(nearestForestStation(station.z).id,station.id);
  assert.ok(Math.abs(station.x-forestCentre(station.z))-station.r>10);
  assert.ok(region.resolve(station.x,station.z,.95).moved);
  assert.equal(region.resolve(forestCentre(station.z),station.z,.95).moved,false);
  const door=region.safeDoor(forestCentre(station.z),station.z,forestHeading(station.z));assert.ok(door);
  for(const p of [...a.trees,...a.stones,...a.props])assert.ok(Math.hypot(p.x-station.x,p.z-station.z)>5.4);
  const j=new ForestJourney({snapshot:{version:2,route:GREEN_ROUTE,x:forestCentre(station.z),z:station.z,yaw:forestHeading(station.z),distance:120}});
  for(let n=0;n<180;n++)j.tick(1/60,0,0,true);
  assert.ok(j.canEnter());assert.equal(j.stationHere()?.id,station.id);const before=j.snapshot();
  assert.equal(j.readWaymark()?.id,station.id);assert.equal(j.readWaymark(),null);assert.deepEqual(j.snapshot(),before);assert.ok(j.canEnter());
 }
 for(let i=-30;i<30;i++){const z=i*CHUNK,a=forestMood(z-.001),b=forestMood(z+.001);assert.ok(Math.abs(a.mist-b.mist)<.00001&&Math.abs(a.light-b.light)<.00001);}
});
