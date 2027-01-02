import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {plants} from '../projects/templates/open-world/foliage.js';
import {Flora} from '../projects/templates/open-world/flora.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {SurfaceMap} from '../projects/templates/open-world/surface.js';
import {fitTreeDetail,TREE_DETAIL,TREE_DETAIL_RADIUS,TREE_DETAIL_LIMIT,TREE_DETAIL_TRIANGLES} from '../projects/templates/open-world/tree-detail.js';
const S=plants(),sources=JSON.parse(fs.readFileSync('assets/world/trees/sources.json')),geos={};
const root=g=>{const box=new T.Box3(),p=g.attributes.position,a=g.attributes.aSway,v=new T.Vector3();for(let i=0;i<p.count;i++)if(p.getY(i)<g.boundingBox.min.y+.35&&a.getX(i)===0)box.expandByPoint(v.fromBufferAttribute(p,i));return box.getCenter(v);};
test('accepted original archived tree file merges into the foliage shader contract, preserving old LOD bounds and stem plan',async()=>{
 for(const [sp,n] of Object.entries(TREE_DETAIL)){const b=fs.readFileSync('assets/world/trees/'+sp+'.glb');assert.equal(createHash('sha256').update(b).digest('hex'),sources[sp].sha256);
  const scene=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene,g=geos[sp]=fitTreeDetail(scene,S[sp].geo);
  assert.equal(g.attributes.position.count/3,n);assert.deepEqual(Object.keys(g.attributes),['position','normal','color','uv','aSway']);
  assert.equal(g.boundingBox.min.distanceTo(S[sp].geo.boundingBox.min),0);assert.equal(g.boundingBox.max.distanceTo(S[sp].geo.boundingBox.max),0);
  const a=root(g),c=root(S[sp].geo);assert.ok(Math.hypot(a.x-c.x,a.z-c.z)<.15,sp);assert.ok(g.attributes.aSway.array.some(v=>v>.1));assert.ok(g.attributes.aSway.array.some(v=>v===0));for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite));
  console.log(sp,{triangles:n,rootPlanDelta:Math.hypot(a.x-c.x,a.z-c.z),bounds:g.boundingBox.getSize(new T.Vector3()).toArray()});
 }
});
function mapped(city,key,style){
 const d=JSON.parse(fs.readFileSync('data/world/za/'+city+'/t_'+key+'.json')),f=new Flora(),hf=new HeightField(d),ox=d.tx*1000,oz=d.tz*1000,s=new SurfaceMap(1000);f.style=style;s.addTile(key,d,ox,oz);
 const g=f.build({data:d},(x,z)=>hf.at(x,z),(x,z,r)=>s.vegetationOk(ox+x,oz+z,r),1),scene=new T.Scene();g.position.set(ox,0,oz);scene.add(g,f.near);scene.updateMatrixWorld(true);return {d,f,g,scene,ox,oz};
}
const matrixKey=m=>Array.from(m.elements).map(v=>v.toFixed(4)).join(',');
function allNear(f){const rows=[],M=new T.Matrix4();for(const q of Object.values({...f.nearN,...Object.fromEntries(Object.entries(f.detailN).map(([k,v])=>['detail:'+k,v]))})){if(!q.visible)continue;for(let i=0;i<q.count;i++){q.getMatrixAt(i,M);rows.push(q.userData.species+':'+matrixKey(M));}}return rows.sort();}
test('actual streamed regional tiles keep every near matrix exactly once and preserve light LOD, collision, and budget across detail adoption/rebase',()=>{
 for(const [city,key,style,sp] of [['capetown','1_5','cape','silver'],['johannesburg','0_-2','highveld','jacaranda'],['durban','1_-1','coast','banana']]){const {f,g,scene,ox,oz}=mapped(city,key,style),m=g.children.find(q=>q.userData.species===sp);assert(m?.count>0,sp);const M=new T.Matrix4();m.getMatrixAt(0,M);const x=M.elements[12]+ox,z=M.elements[14]+oz,origin={x:0,z:0};
  f.follow(x,z,origin);const baseline=allNear(f),light=m.geometry;assert.ok(baseline.length);
  Object.assign(f.details.geos,geos);f.at=null;f.follow(x,z,origin);assert.deepEqual(allNear(f),baseline);assert.equal(f.stats.treeDetail>0,sp==="banana");assert(f.stats.treeDetail<=TREE_DETAIL_LIMIT);assert(f.stats.treeDetailTriangles<=TREE_DETAIL_TRIANGLES);assert.equal(m.geometry,light);assert.equal(light,S[sp].lite);assert.equal(f.S[sp].solid,undefined);
  const rocks=f.rockIndex(g);assert(rocks instanceof Map);const before=f.stats.treeDetail;
  f.at=null;f.follow(x+TREE_DETAIL_RADIUS+150,z,origin);assert.equal(f.stats.treeDetail<=TREE_DETAIL_LIMIT,true);assert.equal(f.nearN[sp]?.geometry??S[sp].geo,S[sp].geo);
  g.position.x-=1000;f.at=null;scene.updateMatrixWorld(true);f.follow(x-1000,z,{x:1000,z:0});assert.equal(f.stats.treeDetail,before);console.log(city,{actualTrees:m.count,near:baseline.length,detail:before,triangles:f.stats.treeDetailTriangles});f.drop(g);
 }
});
