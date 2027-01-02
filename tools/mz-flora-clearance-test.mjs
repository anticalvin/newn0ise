import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {Flora,landRaster} from '../projects/templates/open-world/flora.js';
import {plants,GrassField} from '../projects/templates/open-world/foliage.js';
import {BuildingIndex,streetProps} from '../projects/templates/open-world/buildings.js';
import {HeightField,terrainGeometry,landMask} from '../projects/templates/open-world/terrain.js';
import {SurfaceMap} from '../projects/templates/open-world/surface.js';
import {RoadGraph,carriageWidth,carveRoads} from '../projects/templates/open-world/roads.js';
import {canopyClear,crownRadius,roadEnvelope,grassGroundReady,grassSupport,grassRoadClear} from '../projects/templates/open-world/flora-clearance.js';
const S=plants();
const box=(id,x0,z0,x1,z1,h)=>({id,k:'house',h,p:[x0*10,z0*10,x1*10,z0*10,x1*10,z1*10,x0*10,z1*10]});
test('a full crown intersecting an actual footprint at occupied height is rejected, legal overhang and distant trees retained',()=>{
 const bi=new BuildingIndex();bi.addTile('0_0',{buildings:[box(1,1,-2,4,2,12),box(2,16,-2,19,2,1)]},0,0);
 assert(crownRadius('oak',S.oak.geo)>3);assert.equal(canopyClear(bi,()=>0,'oak',S.oak.geo,0,0,0,1,1,1,0),false);
 assert.equal(canopyClear(bi,()=>0,'oak',S.oak.geo,15,5,0,1,1,1,0),true);assert.equal(canopyClear(bi,()=>0,'oak',S.oak.geo,40,0,0,1,1,1,0),true);
});
const items=g=>{const out=[];const M=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();g?.traverse(m=>{if(!m.isInstancedMesh)return;for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);M.decompose(p,q,s);out.push({sp:m.userData.species,p:p.clone(),s:s.clone(),yaw:2*Math.atan2(q.y,q.w),key:m.userData.species+':'+M.elements.map(v=>v.toFixed(4)).join(',')});}});return out;};
test('actual Cape Town/Joburg/Durban maps remove only measured crown clashes and preserve all other placement matrices',()=>{
 let rejected=0,kept=0;for(const [city,key,style] of [['capetown','1_5','cape'],['johannesburg','0_-2','highveld'],['durban','1_-1','coast']]){
 const d=JSON.parse(fs.readFileSync('data/world/za/'+city+'/t_'+key+'.json')),f=new Flora(),hf=new HeightField(d),ox=d.tx*1000,oz=d.tz*1000,s=new SurfaceMap(1000),bi=new BuildingIndex(),graph=new RoadGraph(),H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),height=(x,z)=>H(x-ox,z-oz);
 f.style=style;s.addTile(key,d,ox,oz);bi.addTile(key,d,ox,oz);graph.addTile(key,d,ox,oz);const ok=(x,z,r,stone)=>s.vegetationOk(ox+x,oz+z,r)&&!(stone&&!graph.clearOfRoads(ox+x,oz+z,r+.4));
 const old=f.build({data:d,land:landRaster(d,1000)},H,ok,1),safe=(sp,x,y,z,sx,sy,sz,yaw)=>canopyClear(bi,height,sp,S[sp]?.geo,x+ox,y,z+oz,sx,sy,sz,yaw);
 const newer=f.build({data:d,land:landRaster(d,1000)},H,Object.assign(ok,{crown:safe}),1);
 const a=items(old),b=items(newer),bad=a.filter(t=>!safe(t.sp,t.p.x,t.p.y,t.p.z,t.s.x,t.s.y,t.s.z,t.yaw)),expected=a.filter(t=>safe(t.sp,t.p.x,t.p.y,t.p.z,t.s.x,t.s.y,t.s.z,t.yaw)).map(t=>t.key).sort();
 assert.deepEqual(b.map(t=>t.key).sort(),expected,city);assert(b.every(t=>safe(t.sp,t.p.x,t.p.y,t.p.z,t.s.x,t.s.y,t.s.z,t.yaw)),city);rejected+=bad.length;kept+=b.length;console.log(city,{old:a.length,new:b.length,bad:bad.length,keptTrees:b.filter(t=>crownRadius(t.sp,S[t.sp]?.geo)).length});
 }
 assert(rejected>0,'actual mapped clash proof must not be vacuous');assert(kept>100);
});
test('new adjacent building register prunes only a crown that actually reaches its footprint',()=>{
 const f=new Flora(),g=new T.Group(),m=new T.InstancedMesh(S.oak.geo,f.mat,2),M=new T.Matrix4();m.userData.species='oak';m.setMatrixAt(0,M.makeTranslation(997,10,500));m.setMatrixAt(1,M.makeTranslation(980,10,500));g.add(m);
 const t={ox:0,oz:0,flora:g},bi=new BuildingIndex(),w={bi,T:1000,heightAt:()=>10};bi.addTile('1_0',{buildings:[box(10,0,497,3,503,12)]},1000,0);
 assert.equal(f.pruneCrowns(w,t,{ox:1000,oz:0}),1);assert.equal(m.instanceMatrix.array[5],0);assert.equal(m.instanceMatrix.array[21],1);
});
test('road envelope sees across chunk seams and retains off-road rocks; long segments only index necessary bounded cells',()=>{
 const local=roadEnvelope([[1002,-100,1002,1100,8],[-10000000,25,10000000,25,6]],64,[-40,-40,1040,1040]);
 assert.equal(local(997,500,2),true);assert.equal(local(990,500,2),false);assert.equal(local(50,28,2),true);assert.equal(local(50,40,2),false);
 // Actual mapped lane widths, not only centre-line points.
 const d=JSON.parse(fs.readFileSync('data/world/za/capetown/t_1_5.json')),r=d.roads.find(x=>x.p.length>=4&&carriageWidth(x)>4),p=r.p,x=p[0]/10,z=p[1]/10,u=p[2]/10,v=p[3]/10,L=Math.hypot(u-x,v-z),w=carriageWidth(r),a=(x+u)/2,b=(z+v)/2,dx=(v-z)/L,dz=-(u-x)/L,q=roadEnvelope([[x,z,u,v,w]]);
 assert(q(a+dx*(w/2+1),b+dz*(w/2+1),2));assert(!q(a+dx*(w/2+3),b+dz*(w/2+3),2));
});
test('coarse grass seed fills the actual nearest 11×11 slots on first frame, identical to settled state',()=>{
 const f=new GrassField(30,.62,false),look={tip:0xa8a468,root:0x5a6434,h:.34,cover:.8},w={height:()=>5,kind:(x,z)=>x>1?1:0},c=20,cx=Math.floor(c/.62),cz=cx;f.update(c,c,0,0,w,look,'new');
 const a=f.mesh.instanceMatrix.array.slice();for(let i=0;i<120;i++)f.update(c,c,0,0,w,look,'new');const b=f.mesh.instanceMatrix.array;let live=0;for(let z=cz-5;z<=cz+5;z++)for(let x=cx-5;x<=cx+5;x++){const off=((z%30+30)%30*30+(x%30+30)%30)*16;assert.deepEqual(a.slice(off,off+16),b.slice(off,off+16));if(a[off+5]>0)live++;}assert(live>30);f.dispose();
});

test('mapped grass rests on exact rendered triangles and excludes full clump from tar while retaining real verges',()=>{
 let floated=0,tar=0,live=0;for(const [city,key] of [['capetown','1_5'],['johannesburg','0_-2'],['durban','1_-1']]){
  const d=JSON.parse(fs.readFileSync('data/world/za/'+city+'/t_'+key+'.json')),hf=new HeightField(d),surface=new SurfaceMap(1000),graph=new RoadGraph();surface.addTile('0_0',d,0,0);graph.addTile('0_0',d,0,0);if(!hf.baked)carveRoads(hf,d);const terrain=terrainGeometry(hf,landMask(d),1,(x,z,q)=>surface.pavedNear('0_0',x,z,q)),tile={data:d,hf,terrain,land:true,ox:0,oz:0},w={tileAt:()=>tile,heightAt:(x,z)=>hf.at(x,z),surfaceOn:true,graph};
  tile.grassGroundPending=true;assert(!grassGroundReady(tile));tile.grassGroundPending=false;assert(grassGroundReady(tile));
  let bad=0,road=0,kept=0;for(let z=.8;z<1000;z+=3)for(let x=.8;x<1000;x+=3){if(!surface.vegetationOk(x,z,.35))continue;const h=grassSupport(w,x,z);if(hf.at(x,z)-h>.08)bad++;if(!grassRoadClear(w,x,z,0))road++;else if(grassRoadClear(w,x,z,.65))kept++;assert.equal(h,hf.seen(x,z));}floated+=bad;tar+=road;live+=kept;console.log(city,{bad,road,kept});terrain.dispose();
 }assert(floated>0&&tar>0&&live>100,'reproduce real raster and DEM mismatch without clearing all grass');
 // Actual instance field respects extent supplied by the coarse and fine geometries.
 for(const blades of [false,true]){const f=new GrassField(30,.62,blades),look={tip:0xa8a468,root:0x5a6434,h:.34,cover:1},w={height:()=>7,kind:()=>1,clear:(x,z,r)=>Math.abs(x-20)>2+r};for(let i=0;i<120;i++)f.update(20,20,0,0,w,look,'mapped');let live=0;for(let i=0;i<f.mesh.count;i++){const m=f.mesh.instanceMatrix.array,o=i*16;if(!m[o+5])continue;assert(Math.abs(m[o+12]-20)>2);assert(Math.abs(m[o+13]-(7-(blades?.012:.03)))<.00001);live++;}assert(live>0);f.dispose();}
});
