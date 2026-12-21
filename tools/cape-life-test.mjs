import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {raidState,objective} from '../projects/templates/open-world/contracts.js';
import {routeFor} from '../projects/templates/open-world/dispatch.js';
import {shiftFor,updateShift,towardHub} from '../projects/templates/open-world/shifts.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../data/world/za/'+name+'.json',import.meta.url)));
const {places,sites,track,lines}=read('cape-life');
test('Cape hubs, platforms and runways retain their mapped positions',()=>{
  assert.equal(places.length,10);
  assert.equal(lines.length,4);
  for(const [i,p] of [track[0],track.at(-1)].entries())
    assert.ok(Math.hypot(p[0]-places[i].x,p[1]-places[i].z)<65);
  for(let i=1;i<track.length;i++)assert.ok(track[i][0]>=track[i-1][0]);
});
test('shifts change activity, commute toward transit and leave locals out at night',()=>{
  const a={id:'0_0#p1',x:-700,z:4520};
  assert.equal(shiftFor(a,2),'home');
  updateShift(a,8);assert.equal(a.shift,'transit');
  const close={a:a,b:{x:-850,z:4500},c:'residential'},far={a:a,b:{x:-500,z:4500},c:'tertiary'};
  assert.equal(towardHub(a,[far,close],a),close);
  assert.equal(shiftFor(a,13),'work');
  assert.equal(shiftFor({id:'0_0#p0'},2),'local');
});
test('two cases need separate interactions and escape before the deadline',()=>{
  const j={cases:2,gate:0,gates:[{x:0,z:0},{x:6,z:0},{x:150,z:0}],elapsed:0,limit:80,hold:0};
  const go=(dt,x,held,mounted=false)=>raidState(j,dt,{x,z:0},held,mounted);
  assert.equal(go(3,0,true,true),'approach');
  assert.equal(go(.9,0,true),'taking');
  assert.equal(go(.4,0,false),'ready');
  assert.equal(go(1.4,0,true),'alarm');
  assert.equal(go(1.4,0,true),'approach');
  assert.equal(go(1.4,6,true),'alarm');
  assert.equal(go(2,6,false),'escape');
  assert.equal(go(2,150,false),'finish');
  assert.equal(go(81,150,false),'timeout');
});
test('all contracts can be approached and have an escape route on local streets',()=>{
  assert.equal(sites.length,32);
  assert.equal(new Set(sites.map(p=>p.district)).size,16);
  const errors=[];
  sites.forEach((p,i)=>{
    const roads=new RoadGraph(),b=new BuildingIndex();
    const cx=Math.floor(p.x/1000),cz=Math.floor(p.z/1000);
    for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++){
      const key=x+'_'+z,t=read('capetown/t_'+key);
      roads.addTile(key,t,x*1000,z*1000);b.addTile(key,t,x*1000,z*1000);
    }
    if(!routeFor(roads,p,'courier',i))errors.push([i,p.district,'escape']);
    for(const s of [-2,0,2]){
      const q=objective({...p,offset:p.offset-1.8},s);
      if(b.inside(q.x,q.z))errors.push([i,p.district,'access']);
    }
  });
  assert.deepEqual(errors,[]);
});
