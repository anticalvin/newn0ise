import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {lampMap,lampMapSteps,shopLampMapSteps} from '../projects/templates/open-world/lighting.js';
import {streetProps} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {CLASSES} from '../projects/templates/open-world/roads.js';

const prior=[
 ['-1_4',344,'adf64032e0e0c8c5df469653befc2b6ae51c7fac943c36b02f21392bcc32e2a9','a336fc5013353f974c9930cd3c2585bd7a2205fabb7bad6fddc2656c204c9c52'],
 ['-2_4',603,'7056a30a8c8f41eaa1049056c41648b022f4248e6fd0f06c47b157bdce6dbb5f','9c2f0ac5df46d308990a9a7a5eb455d37bf218aa0a01a5f15b8e1ff6167f2a5e'],
 ['0_4',129,'84ea3c035756355f9a933a0f79a26017c713805f8f2ba83307fc1ffe7f10d980','75d2f0928bdab8d0d6e15e5922c66b327dba4c517125ca992be1e333654420ac'],
 ['1_4',121,'153f86d52923f27c4b1c2e56f066405508280a24fec7a911a83d64bd781071a4','1ea27bbed78248fccb576b21878a3d5564b1134637575764a7eb1e8b05bed9d0'],
 ['1_5',600,'699dddc3755c3f780855e34df8dae0acd942c2e91a7af50ff50a2b82605ac6ac','883e281a233dec54dc7a746e53808ee01f0155663cc78752e804d72ee208bfd5'],
 ['2_6',254,'93f56389e17cab8beae057c4625e82f93198f1e90e0ef0ba1b900b0c62246a91','b42fdff9188931cb739dbae11f067e34021587d8ae1c046ab288d704e163b4eb'],
 ['3_3',411,'931a7dd90b6d8df45e87b85c5b8699dda3ea665ba82baa41f32e61a953d5505b','69313e684fcb65c5f191e6078306e8ff627dc1d472a64c2f4ab6226f776160ff'],
 ['4_3',490,'7082b762b4a3954fddf79dbde901f6fa4f7daecc86e9c0884ecf90f4ef683123','89a250442819087bc7d75426cd5c782c950eb4a20d368e896d57832387700768'],
 ['-3_2',210,'3c69654a1fe1d09ef231fd2f9b21ba5b0854355dcb6b6aef93ae15d9faa57e6e','d64f77cfae31ea039aceee2c94a956d0478f921c78de3bc849630af4eb51017f']
];
export function fixture(k){
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+k+'.json',import.meta.url))),hf=new HeightField(d);
 const {lamps}=streetProps(d,(x,z)=>hf.at(x,z),r=>!!CLASSES[r.c]?.car&&r.c!=='service'&&r.c!=='track');
 // Actual mapped building vertices provide repeatable early/late shop channel inputs.
 return {d,lamps,shops:d.buildings.slice(0,100).map(b=>[b.p[0]/10,b.p[1]/10])};
}
const hash=t=>createHash('sha256').update(t.image.data).digest('hex');
for(const [k,count,early,late] of prior)test('mapped lamp map exactly matches #762 initial and late channels '+k,()=>{
 const {d,lamps,shops}=fixture(k);assert.equal(lamps.length,count);
 const g=lampMapSteps(lamps,d.size,shops.slice(0,50));let r,steps=0;
 do{r=g.next();steps++;}while(!r.done);
 const tex=r.value;assert.ok(steps>100);assert.equal(tex.image.width,500);assert.equal(tex.image.height,500);assert.equal(hash(tex),early);
 const sync=lampMap(lamps,d.size,shops.slice(0,50));assert.deepEqual(sync.image.data,tex.image.data);sync.dispose();
 const v=tex.version,data=tex.image.data.slice(),s=shopLampMapSteps(tex,shops,d.size);let countSteps=0;
 do{r=s.next();countSteps++;if(!r.done){assert.equal(tex.version,v);if(countSteps%20===0)assert.deepEqual(tex.image.data,data);}}while(!r.done);
 assert.ok(countSteps>30);assert.equal(tex.version,v+1);assert.equal(hash(tex),late);
 for(let i=0;i<data.length;i+=4){assert.equal(tex.image.data[i],data[i]);assert.equal(tex.image.data[i+1],data[i+1]);assert.equal(tex.image.data[i+3],data[i+3]);}
 tex.dispose();
});
test('actual GeoWorld scheduler publishes complete new light texture and physical lamp group only after sliced job finishes',async()=>{
 const previous=globalThis.document;globalThis.document={baseURI:'http://localhost/'};
 let GeoWorld;try{({GeoWorld}=await import('../projects/templates/open-world/manager.js'));}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 const {d,lamps,shops}=fixture('-1_4');
 const world=Object.assign(Object.create(GeoWorld.prototype),{T:d.size,tiles:new Map(),nearing:()=>0,a:{env:{day:0,gloom:0}},beams:{lamps:()=>new THREE.Group()}});
 const t={key:'-1_4',mats:[{userData:{u:{uLamp:{value:null}}}}],group:new THREE.Group(),glow:shops.slice(0,50),lod:'near'};
 t.jobs=(function*(){yield* world.lightTileSteps(t,lamps);t.jobs=null;})();world.tiles.set(t.key,t);
 let frames=0;
 while(t.jobs&&frames++<1000){world.runJobs(.15);if(t.jobs){assert.equal(t.lampTex,undefined);assert.equal(t.group.children.length,0);assert.equal(t.mats[0].userData.u.uLamp.value,null);}}
 assert.ok(frames>1);assert.ok(!t.jobs);assert.equal(hash(t.lampTex),prior[0][2]);assert.equal(t.mats[0].userData.u.uLamp.value,t.lampTex);
 assert.equal(t.lampPosts.children.reduce((s,m)=>s+m.count,0),lamps.length);assert.ok(t.lampPosts.children.every(m=>m.castShadow));assert.equal(t.bulbs.geometry.attributes.position.count,lamps.length);
 t.lampTex.dispose();
});
