import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Launch} from '../projects/templates/open-world/coast.js';
import {RegionFrame} from '../projects/templates/open-world/georef.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {Group} from 'three';
import {buildCarModel,VEHICLES} from '../src/core/carmodel.js';

const graph=new RoadGraph();
graph.addTile('cross',{roads:[{c:'primary',p:[0,0,200,0]},{c:'residential',p:[100,-120,100,120]}]},0,0);
assert(!graph.clearOfRoads(10,7,.3));
assert(graph.clearOfRoads(15,7,.3));

globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
for(const profile in VEHICLES){
  const m=buildCarModel(profile);
  assert(m.trunk.pivot.children[0].geometry.attributes.position.count>=6);
  for(const i of [0,1,2])m.togglePanel(i);
  for(let j=0;j<60;j++)m.update(1/60);
  assert(m.trunk.pivot.rotation.x>1 && m.doors.every(d=>d.open>.98));
  m.dispose();
}

const frame=new RegionFrame(34,263000,6248000),fields=new Map();
function heightAt(x,z){
  const i=Math.floor(x/1000),j=Math.floor(z/1000),key=i+'_'+j;
  if(!fields.has(key))fields.set(key,new HeightField(JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+key+'.json',import.meta.url)))));
  return fields.get(key).at(x-i*1000,z-j*1000);
}
const walker=frame.toLocal(-33.82,18.463);
const g={walker,heightAt,a:{env:{p:{wind:.5,windAng:0}}},origin:{x:0,z:0},bi:{inside:()=>false},ocean:{heightAt:()=>0,water:{splash(){},wake:{body(){},drop(){}}}},afloat:{toss(){}}};
const craft=new Launch(new Group());
craft.toggle(walker);
for(const coords of [[-33.88,18.43],[-33.8989,18.426]]){
  const dest=frame.toLocal(...coords);
  craft.yaw=Math.atan2(dest.x-walker.x,dest.z-walker.z);
  for(let i=0;i<18000 && Math.hypot(dest.x-walker.x,dest.z-walker.z)>2;i++){
    craft.step(g,1/30,{mx:0,mz:1});
    assert(craft.speed>0,JSON.stringify(frame.toLatLon(walker.x,walker.z)));
  }
  assert(Math.hypot(dest.x-walker.x,dest.z-walker.z)<2);
}
console.log('Coast checks passed',fields.size,'tiles');
