// Native mapped walking CPU stages; no browser/physical rig solver/GPU FPS claim.
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import * as THREE from 'three';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {Sim} from '../projects/templates/open-world/sim.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
const g=new RoadGraph(),tiles=new Map(),ids=['-2_4','-1_4','-2_3','-1_3','-2_5','-1_5','0_4','0_5','1_4','1_5','2_6','3_3','4_3'];
let route;
for(const k of ids){
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+k+'.json',import.meta.url))),[x,z]=k.split('_').map(Number);
 tiles.set(k,new HeightField(d));g.addTile(k,d,x*1000,z*1000);
 if(k==='-2_4'){const r=d.roads.find(r=>r.id===4263033);route=[r.p[0]/10+x*1000,r.p[1]/10+z*1000,r.p[2]/10+x*1000,r.p[3]/10+z*1000];}
}
const [ax,az,bx,bz]=route,L=Math.hypot(bx-ax,bz-az),hx=(bx-ax)/L,hz=(bz-az)/L;
function field(x,z){const tx=Math.floor(x/1000),tz=Math.floor(z/1000);return tiles.get(tx+'_'+tz)?.at(x-tx*1000,z-tz*1000)||0;}
const sim=new Sim(g);sim.caps={car:130,ped:240};sim.maxActors=8200;sim.scheduled=true;
for(const k of tiles.keys())sim.populate(k,9,{x:ax,z:az});
let floors=0,drawFloors=0,rigDrawFloors=0;
sim.actorFloor=a=>{floors++;return field(a.x,a.z);};
const oldFloor=sim.floorFor;
sim.floorFor=function(a,...args){drawFloors++;if(a.rig&&!a.rig.plain)rigDrawFloors++;return oldFloor.call(this,a,...args);};
const eye=new THREE.PerspectiveCamera(70,16/9,.05,1000),foot={x:ax,z:az,y:0},brawl={rigHit(){},fall(a){a.down=sim.time+3;}};
let samples={update:[],contact:[],draw:[]},counts={actors:0,near:0,nearCars:0,nearPeds:0,floors:0,drawFloors:0,rigDrawFloors:0,oldPairUpper:0,worldContacts:0};
const timed=(key,f,save)=>{const t=performance.now(),v=f();if(save)samples[key].push(performance.now()-t);return v;};
const rigIds=new Set();
for(let i=0;i<1200;i++){
 const save=i>=300,dt=1/30,d=Math.min(L-1,1+i*dt*1.4);
 foot.x=ax+hx*d-hz*4;foot.z=az+hz*d+hx*4;foot.y=field(foot.x,foot.z);
 sim.foot=foot;floors=drawFloors=rigDrawFloors=0;
 timed('update',()=>sim.update(dt,foot.x,foot.z),save);
 if(i===200){
   // Existing renderer's ownership switch: bounded subset represents promoted
   // full-rig owners; their physical animation is deliberately not timed.
   for(const a of [...sim.actors.values()].filter(a=>a.kind==='ped'&&a.tier==='near').sort((a,b)=>Math.hypot(a.x-foot.x,a.z-foot.z)-Math.hypot(b.x-foot.x,b.z-foot.z)).slice(0,18)){a.rig={plain:false,pos:new THREE.Vector3(a.x,a.y||0,a.z)};rigIds.add(a.id);}
 }
 for(const id of rigIds){const a=sim.actors.get(id);if(a?.rig)a.rig.pos.set(a.x,field(a.x,a.z),a.z);}
 let cars=0,peds=0;for(const a of sim.actors.values())if(a.tier==='near'&&!a.gone){if(a.kind==='car'&&a.v>2.5&&!(a.wreck>sim.time)&&!(a.stopT>sim.time))cars++;else if(a.kind==='ped'&&!a.dead)peds++;}
 const hit=timed('contact',()=>sim.trafficHits(foot,brawl),save);
 eye.position.set(foot.x-hx*4,foot.y+2.5,foot.z-hz*4);eye.lookAt(foot.x+hx*10,foot.y+1,foot.z+hz*10);eye.updateMatrixWorld(true);
 timed('draw',()=>sim.render(0,0,(x,z)=>field(x,z),eye),save);
 if(save){counts.actors+=sim.actors.size;counts.near+=sim.stats.near;counts.nearCars+=cars;counts.nearPeds+=peds;counts.floors+=floors;counts.drawFloors+=drawFloors;counts.rigDrawFloors+=rigDrawFloors;counts.oldPairUpper+=cars*peds;counts.worldContacts+=!!hit;}
}
const q=(a,p)=>[...a].sort((a,b)=>a-b)[Math.floor(p*(a.length-1))];
console.log(JSON.stringify({frames:samples.update.length,route,counts,stages:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,{mean:v.reduce((s,n)=>s+n,0)/v.length,p50:q(v,.5),p95:q(v,.95),worst:Math.max(...v)}]))},null,2));
sim.dispose();
