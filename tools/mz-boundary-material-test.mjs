import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
import {buildGeometry} from '../projects/templates/open-world/buildings.js';
import {roadGeometries,toGeometry,FINISH} from '../projects/templates/open-world/roads.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Kit,weld} from '../projects/templates/open-world/stage.js';
test('native barrier parts have explicit tags, preserve open gaps and the original budget',()=>{
 const names=['vibracrete','plaster','spiked','picket','wirefence','zinc','barrier','hedge'],K=new Kit(''),list=names.map((x,i)=>[x,i*4,0,0,0,0xffffff,-1,1]),full=weld(K,list,false,0,0),far=weld(K,list,true,0,0),f=full.g.attributes.packedFinish.array;
 const k=i=>[...new Set(f.slice(full.from[i],full.from[i+1]))].sort((a,b)=>a-b);
 assert.deepEqual(k(0),[7,9]);assert.deepEqual(k(1),[7,9]);assert.deepEqual(k(2),[4,7,9]);assert.deepEqual(k(3),[10,11]);assert.deepEqual(k(4),[5,10]);assert.deepEqual(k(5),[0,4,10,11]);assert.deepEqual(k(6),[4,6]);assert.deepEqual(k(7),[0]);assert.ok(far.g.attributes.packedFinish.array.every(x=>x===0));assert.equal(f.byteLength,full.g.attributes.position.count);
});
test('actual Long Street mapped building has boundary-specific finish and preserved far massing',tctx=>{
 let tile;try{const path=[process.env.LONG_STREET_TILE,'data/world/za/capetown/t_-2_4.json','long-street-tile.json'].find(p=>p&&existsSync(p));tile=JSON.parse(readFileSync(path));}catch{tctx.skip('packed Long Street tile unavailable');return;}tile.region='capetown';tile.buildings=tile.buildings.slice(0,220);const hf=new HeightField(tile),a=buildGeometry(tile,(x,z)=>hf.at(x,z),undefined,{street:()=>true,pave:()=>true}),c=buildGeometry(tile,(x,z)=>hf.at(x,z),undefined,{street:()=>true,pave:()=>true,mid:true});const t=a.geometry.attributes.aFacade;let count=0;for(let i=0;i<t.count;i++)if(t.getZ(i)===0&&[7,9].includes(t.getW(i)))count++;assert.ok(count>100);assert.ok(c.triangles<a.triangles);console.log('mapped boundary vertices',count,a.count,a.triangles,c.triangles);
});
test('motorway concrete barrier and high primary steel guardrail have distinct triangle tags without road-material spill',()=>{
 const tile={roads:[{id:1,c:'motorway',p:[1500,3000,3500,3000],lanes:'2'},{id:2,c:'primary',p:[1500,6000,3500,6000],lanes:'2'}],buildings:[],ends:[],country:false};
 const out=roadGeometries(tile,(x,z)=>Math.abs(z-600)<7?20:Math.abs(z-600)<9?12:10,new Set());let concrete=0,steel=0;for(const a of Object.values(out)){const g=toGeometry(a);if(!g)continue;const f=g.attributes.aRoad;for(let i=0;i<g.index.count;i+=3){const z=[0,1,2].map(j=>f.getZ(g.index.array[i+j]));if(z.includes(FINISH.barrier)){assert.ok(z.every(x=>x===FINISH.barrier));concrete++;}if(z.includes(FINISH.guardrail)){assert.ok(z.every(x=>x===FINISH.guardrail));steel++;}}}assert.ok(concrete>0);assert.ok(steel>0);console.log('barrier/guardrail triangles',concrete,steel);
});
