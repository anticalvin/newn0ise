// Native mapped-world CPU benchmark: no GPU, browser or FPS claim.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { streetPropSteps } from '../projects/templates/open-world/buildings.js';
import { RoadGraph,CLASSES } from '../projects/templates/open-world/roads.js';
import { Sim } from '../projects/templates/open-world/sim.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
const g=new RoadGraph(),tiles=new Map(),sources=new Map();
for(const k of ['-1_4','-2_4','0_4','1_4','1_5','2_6','3_3','4_3']){
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+k+'.json',import.meta.url)));
 const [x,z]=k.split('_').map(Number);tiles.set(k,new HeightField(d));sources.set(k,d);g.addTile(k,d,x*1000,z*1000);
}
function field(x,z){const tx=Math.floor(x/1000),tz=Math.floor(z/1000);return tiles.get(tx+'_'+tz)?.at(x-tx*1000,z-tz*1000)||0;}
const sim=new Sim(g);sim.caps={car:48,ped:70};sim.maxActors=900; // dense but bounded stress fixture
for(const k of tiles.keys())sim.populate(k,16);
let floors=0;sim.actorFloor=a=>{floors++;return field(a.x,a.z);};
const car={x:-800,z:4500,y:0,yaw:Math.PI/2,speed:42,cls:{mass:1500}};
const brawl={rigHit(){},fall(){}};
const samples={update:[],traffic:[],player:[],draw:[]};let counts={floor:0,actors:0,near:0,traffic:0,peds:0};
const timed=(key,f,save)=>{let at=performance.now();let v=f();if(save)samples[key].push(performance.now()-at);return v;};
for(let i=0;i<2400;i++){
 const save=i>=400,dt=1/30;
 car.x=-1600+i*dt*42;car.z=4500;car.y=field(car.x,car.z);car.speed=42;
 sim.obs=car;floors=0;
 timed('update',()=>sim.update(dt,car.x,car.z),save);
 timed('traffic',()=>sim.trafficHits(null,brawl),save);
 const hit=timed('player',()=>sim.hitByVehicle(car,brawl),save);
 timed('draw',()=>sim.render(0,0,(x,z)=>field(x,z)),save);
 if(save){counts.floor+=floors;counts.actors+=sim.actors.size;counts.near+=sim.stats.near;counts.traffic+=hit.cars;counts.peds+=hit.peds;}
}
const srt=s=>[...s].sort((a,b)=>a-b),q=(a,p)=>srt(a)[Math.floor(p*(a.length-1))];
const props=[];
for(const [k,d] of sources){
 const hf=tiles.get(k),gen=streetPropSteps(d,(x,z)=>hf.at(x,z),r=>!!CLASSES[r.c]?.car&&r.c!=='service'&&r.c!=='track');
 let r,ms=[];
 do{const t=performance.now();r=gen.next();ms.push(performance.now()-t);}while(!r.done);
 props.push({tile:k,lamps:r.value.lamps.length,trees:r.value.trees.length,slices:ms.length,total:ms.reduce((s,a)=>s+a,0),p95:q(ms,.95),worst:Math.max(...ms)});
}
console.log(JSON.stringify({props,frames:samples.update.length,counts,stages:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,{mean:v.reduce((s,a)=>s+a,0)/v.length,p50:q(v,.5),p95:q(v,.95),total:v.reduce((s,a)=>s+a,0)}]))},null,2));
sim.dispose();
