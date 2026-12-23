import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canonicalNeighbors,stitchCountryField,needsWildTerrain,terrainReport} from '../../projects/templates/open-world/terrain-seam.js';
test('country transition uses canonical edge samples even if neighbor was never streamed',async()=>{
 const calls=[],tiles={'15_11':{}},f={size:1000,at:(x,z)=>44.74+(z-774.1)*.001};
 const neighbors=await canonicalNeighbors(16,11,tiles,async key=>{calls.push(key);return f;});
 assert.deepEqual(calls,['15_11']);const a=new Float32Array(81*81).fill(41.8),out=stitchCountryField(a,1000,neighbors);
 for(let j=0;j<81;j++)assert.ok(Math.abs(out[j*81]-f.at(1000,j*12.5))<.001);
 assert.equal(out[81*40+40],a[81*40+40]);assert.equal(a[0],Math.fround(41.8));
 const j=62;for(let i=0;i<17;i++)assert.ok(Math.abs(out[j*81+i+1]-out[j*81+i])/12.5<.04,'transition has no grade spike');
});
test('orthogonal shared edges agree at corner and rural interior stays unmodified',()=>{
 const n=81,a=new Float32Array(n*n).fill(10);
 const west={size:1000,at:(_,z)=>15+z*.001},north={size:1000,at:(x,_)=>15+x*.002};
 const b=stitchCountryField(a,1000,{west,north});
 for(let i=0;i<n;i++){assert.ok(Math.abs(b[i]-north.at(i*12.5,1000))<.001);assert.ok(Math.abs(b[i*n]-west.at(1000,i*12.5))<.001);}
 assert.equal(b[40*n+40],10);assert.equal(stitchCountryField(a,1000,{}),a);
});

import { HeightField,terrainGeometry } from '../../projects/templates/open-world/terrain.js';
test('visible terrain border uses the same canonical heights at all LODs and near pavement',()=>{
 const n=9,size=80,heights=Float32Array.from({length:n*n},(_,i)=>10+i%n+Math.floor(i/n)*.6);
 const hf=new HeightField({size,grid:n-1,heights});
 for(const stride of [1,2,4]){
  const g=terrainGeometry(hf,new Array(n*n).fill(''),stride,()=>1);
  const pos=g.attributes.position.array,m=(n-1)/stride;
  for(let j=0;j<=m;j++)for(let i=0;i<=m;i++){
   if(i&&j&&i!==m&&j!==m)continue;
   const k=(j*(m+1)+i)*3;assert.ok(Math.abs(pos[k+1]-hf.at(pos[k],pos[k+2]))<.001);
  }
  g.dispose();
 }
});


test('fallback coverage survives loading and partial fade; ready terrain takes over',()=>{
 const world={tiles:new Map(),horizon:{fields:new Map()}};const k='15_11';
 assert(needsWildTerrain(world,k));world.tiles.set(k,{state:'loading'});assert(needsWildTerrain(world,k));
 world.tiles.set(k,{terrain:{},mTerrain:{userData:{u:{uFade:{value:.7}}}}});assert(needsWildTerrain(world,k));
 world.tiles.get(k).mTerrain.userData.u.uFade.value=1;assert(!needsWildTerrain(world,k));
 world.tiles.clear();world.horizon.fields.set(k,[]);assert(!needsWildTerrain(world,k));
});
test('terrain report isolates tile source and numerical mesh ranges for precise field reproduction',()=>{
 const h=new HeightField({size:1000,grid:2,heights:[20,21,22,20,21,22,20,21,22]});
 const mesh=terrainGeometry(h,new Array(9).fill(''),1);const t={hf:h,data:{country:true},state:'ready',terrain:{geometry:mesh},lod:'near'};
 const w={T:1000,tiles:new Map([['1_2',t]]),wilds:{chunks:new Map()},frame:{toLatLon:()=>({lat:-33.9,lon:18.6})},heightAt:()=>21,origin:{x:500,z:500},regionKey:'capetown'};
 const r=terrainReport(w,1500,2500),c=r.tiles.find(t=>t.key==='1_2');assert.equal(r.key,'1_2');assert.equal(c.source,'country');assert.deepEqual([c.min,c.max],[20,22]);assert(c.grade<.01);assert(Math.abs(c.meshY[1]-22)<.001);mesh.dispose();
});
