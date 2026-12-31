import test from 'node:test';import assert from 'node:assert/strict';
import {ArchitectureDetail} from '../projects/templates/open-world/architecture-detail.js';
import {FIXTURE,packedSurface} from '../projects/templates/open-world/fixture-surface.js';
import {Kit,weld} from '../projects/templates/open-world/stage.js';
test('roof fittings have three physically different surfaces, same cap and no new triangles',()=>{
 const a=new ArchitectureDetail(1000);a.roofPlant({x:0,z:0,tx:1,tz:0,width:1.6,depth:1.4,top:12,height:1.2,big:false,gmin:0,sd:.4,inside:()=>true});const g=a.geometry(),f=g.attributes.aFacade;const tags=new Set(Array.from({length:f.count},(_,i)=>f.getW(i)));assert.deepEqual([...tags].sort(),[4,5,6]);assert.ok(g.index.count/3<=1000);
});
test('native packed categories preserve tint/labels/geometry and far finish zero',()=>{
 const K=new Kit(''),names=['zinc','clearfence','tyres','patio','facebrick','picket','bookcase'],list=names.map((n,i)=>[n,i*4,0,0,0,0xffffff]),full=weld(K,list,false,0,0),far=weld(K,list,true,0,0);
 const f=full.g.attributes.packedFinish.array;const tags=i=>new Set(f.slice(full.from[i],full.from[i+1]));assert.deepEqual([...tags(0)].sort((a,b)=>a-b),[0,4,10,11]);assert.deepEqual([...tags(1)],[4]);assert.deepEqual([...tags(2)],[6]);assert.deepEqual([...tags(3)],[7]);assert.ok(tags(4).has(8)&&tags(4).has(9));assert.deepEqual([...tags(5)].sort((a,b)=>a-b),[10,11]);assert.deepEqual([...tags(6)],[0]);assert.ok(far.g.attributes.packedFinish.array.every(x=>!x));
 assert.equal(full.g.attributes.packedFinish.array.byteLength,full.g.attributes.position.count);assert.equal(packedSurface('zinc',1),0);
});
