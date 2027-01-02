// Mapped fast approach, late tile population and camera-relative birth acceptance.
// Native scene/road matrices, with actual Three camera (not synthetic heading).
import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import * as T from 'three';
import {RoadGraph} from '../projects/templates/open-world/roads.js';import {Sim} from '../projects/templates/open-world/sim.js';import {Flow,carBirthGate} from '../projects/templates/open-world/flow.js';import {gantries,gantrySteps} from '../projects/templates/open-world/buildings.js';import {HeightField} from '../projects/templates/open-world/terrain.js';import {viewTest} from '../projects/templates/open-world/lod.js';
const load=key=>JSON.parse(execFileSync('git',['show','HEAD:data/world/za/capetown/t_'+key+'.json'],{maxBuffer:40*1024*1024}));
const base=process.env.BIRTH_BASE, old=base?await import(base+'/projects/templates/open-world/flow.js'):null;const oldGantry=base?(await import(base+'/projects/templates/open-world/buildings.js')).gantries:gantries;
const camera=new T.PerspectiveCamera(55,16/9,.1,1300);
const f={x:400,z:4410},origin={x:0,z:4000},car={speed:33};
function aim(reverse=false){camera.position.set(f.x-origin.x-5,2.6,f.z-origin.z);camera.lookAt(f.x+(reverse?-100:100)-origin.x,1,f.z-origin.z);camera.updateMatrixWorld();}
function env(sim,graph){return {sim,graph,region:'capetown',ready:true,driving:true,car,a:{camera,cam:{yaw:-Math.PI/2},env:{p:{time:8}}},origin,focus:()=>f,tileAt:()=>null,tilePending:(x,z)=>!graph.byTile.has(Math.floor(x/1000)+'_'+Math.floor(z/1000))};}
function seed(fn){const real=Math.random;let s=5;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32);try{return fn();}finally{Math.random=real;}}
const isVisible=(x,z,d)=>viewTest(camera)(x-origin.x,camera.position.y-1,z-origin.z,d);
test('moving startup never creates nearby or medium visible traffic; rear view and road readiness use actual camera',()=>{
 f.x=400;aim(true);const w=env(null,{byTile:new Map([['0_4',true]])});
 const can=carBirthGate(w,f,true);
 assert.equal(can({x:250,z:4410}),false,'behind gameplay direction is now in rear view');
 assert.equal(can({x:550,z:4410}),true,'opposite actual view');
 assert.equal(can({x:425,z:4410}),false);assert.equal(can({x:1100,z:4410}),false,'unready tile even at safe distance');
 w.driving=false;assert.equal(carBirthGate(w,f,true)({x:450,z:4410}),true,'non-driving initial density preserved');
});
function trace(FlowClass){return seed(()=>{
 const graph=new RoadGraph(),sim=new Sim(graph);sim.maxActors=700;for(const k of ['-1_4','0_4']){const [x,z]=k.split('_').map(Number);graph.addTile(k,load(k),x*1000,z*1000);}
 const w=env(sim,graph),flow=new FlowClass(w);let births=0,visibleNear=0,under95=0,nearPopulation=0,moving=0,frames=0,peak=0,latest=new Set();
 // 33 m/s over actual N1 surroundings. The first 4.2 seconds are exactly the cold refill window.
 for(let i=0;i<1200;i++){f.x=120+i/60*33;aim(i>480&&i<540);sim.update(1/60,f.x,f.z);flow.update(1/60);
 for(const a of sim.actors.values())if(a.kind==='car'&&!latest.has(a.id)){const d=Math.hypot(a.x-f.x,a.z-f.z);latest.add(a.id);births++;if(d<=95)under95++;if(d<=215&&isVisible(a.x,a.z,d))visibleNear++;}
 if(i%15===0&&i>300){sim.render(origin.x,origin.z,()=>0,camera);const n=Object.values(sim.fleet).reduce((v,b)=>v+b.count,0);nearPopulation+=n;peak=Math.max(peak,n);moving += [...sim.actors.values()].filter(a=>a.kind==='car'&&a.tier!=='far'&&!a.loose&&!a.kerb&&a.v>1).length;frames++;}
 }
 const out={births,visibleNear,under95,rendered:nearPopulation/frames,moving:moving/frames,peak,pileups:sim.stats0.pileups||0};sim.dispose();return out;
 });}
test('fast Cape mapped flow fills outside visible radius, including rear-view, with bounded actual rendered traffic',()=>{
 if(old)console.log('exact baseline',trace(old.Flow));const now=trace(Flow);console.log('candidate',now);
 assert.ok(now.births>20);assert.equal(now.visibleNear,0);assert.equal(now.under95,0);assert.ok(now.rendered>20&&now.moving>15);assert.ok(now.peak<=320);
});
test('late deterministic tile load uses same birth rule without replacing live traffic',()=>{
 const g=new RoadGraph(),sim=new Sim(g);f.x=400;aim();g.addTile('0_4',load('0_4'),0,4000);const w=env(sim,g);sim.caps={car:100,ped:0};
 const existing={id:'kept',kind:'car',x:400,z:4410,vc:'sedan'};sim.actors.set(existing.id,existing);
 const before=carBirthGate(w,f,false);sim.populate('0_4',20,null,before);
 const all=[...sim.actors.values()].filter(a=>a!==existing);assert.ok(all.length>10);for(const a of all){assert.ok(before(a));assert.equal(a.px,a.x);assert.equal(a.pz,a.z);}
 assert.equal(sim.actors.get('kept'),existing);const old=new Map(sim.actors);sim.populate('0_4',20,null,before);for(const [id,a] of old)assert.equal(sim.actors.get(id),a);sim.dispose();
});
test('mapped highway signs preserve exact original placements and slice road indexing',()=>{
 let count=0,slices=0;for(const key of ['-1_4','0_4','1_4','1_5','2_6']){const d=load(key),hf=new HeightField(d),H=(x,z)=>hf.at(x,z),g=gantrySteps(d,H);let r,n=0;while(!(r=g.next()).done)n++;assert.deepEqual(r.value,oldGantry(d,H));console.log(key,'gantries',r.value.length,'slices',n);count+=r.value.length;slices+=n;}assert.ok(count>0&&slices>0);
});
test('actual GeoWorld gantry meshes attach at road stage and survive dropping near-only props',async()=>{
 const previous=globalThis.document;globalThis.document={baseURI:'http://localhost/'};
 let GeoWorld;try{({GeoWorld}=await import('../projects/templates/open-world/manager.js'));}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 const data=load('0_4'),hf=new HeightField(data),H=(x,z)=>hf.at(x,z),expected=gantries(data,H);
 assert.ok(expected.length);const world=Object.assign(Object.create(GeoWorld.prototype),{wilds:{signMat:()=>new T.MeshStandardMaterial()}});
 const tile={data,lod:'mid',group:new T.Group()},g=world.buildGantries(tile,H);while(!g.next().done){}
 assert.equal(tile.gantries.parent,tile.group);assert.ok(tile.gantries.visible);assert.deepEqual(tile.gantries.children.map(m=>m.position.toArray()),expected.map(q=>q.slice(0,3)));
 const owners=tile.gantries.children.slice();tile.props=new T.Group();tile.group.add(tile.props);world.dropProps(tile);assert.deepEqual(tile.gantries.children,owners);
 for(const [lod,dr,visible] of [['near',100,true],['mid',600,true],['far',1400,false],['mid',600,true]]){tile.lod=lod;world.applyLod(tile,dr,false);assert.equal(tile.gantries.visible,visible);assert.deepEqual(tile.gantries.children,owners);}
});
