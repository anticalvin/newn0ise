import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import {normalizeMassing,footprintArea,compactMassing} from '../projects/templates/open-world/massing.js';
import {buildGeometry,truthOf,BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {frontages} from '../projects/templates/open-world/yards.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Blocks} from '../projects/templates/open-world/skyline.js';
import {FORESHORE_CROWN} from '../projects/templates/open-world/foreshore-crown.js';
import {GROUND} from '../projects/templates/open-world/ground.js';
const root=new URL('../data/world/za/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',root)));
function load(s){const file=fs.readFileSync(new URL(s,root)),[region,name]=s.split('/');const record=name==='blocks.bin'?manifest.regions[region].blocks:manifest.regions[region].tiles[name.slice(2,-5)];assert.equal(crypto.createHash('sha256').update(file).digest('hex'),record.sha256);return file;}
const data=f=>JSON.parse(load(f));
test('actual tiny Cape buildings are compact one-storey utility masses; all original footprints and existing door mappings retained',()=>{
 let n=0;
 for(const path of ['capetown/t_-3_3.json','capetown/t_-1_3.json','capetown/t_-2_4.json','johannesburg/t_-3_-6.json','durban/t_0_0.json']){
  const raw=data(path),tile=normalizeMassing(raw),before=frontages(raw,path.startsWith('capetown')),after=frontages(tile,path.startsWith('capetown'));
  assert.deepEqual([...after.ways.keys()],[...before.ways.keys()]);
  assert.equal(tile.buildings.length,raw.buildings.length);const H=new HeightField(raw);
  const changed=tile.buildings.filter((b,i)=>b!==raw.buildings[i]);
  console.log(path,changed.length);
  for(const b of changed){const old=raw.buildings.find(q=>q.id===b.id);assert.equal(b.p,old.p);assert.equal(b.h,3.2);assert.ok(footprintArea(b.p)<9);assert.ok(!before.ways.has(b.id));assert.equal(truthOf(b).fields.height.originalInference,old.h);
   const g0=buildGeometry({...raw,buildings:[old]},(x,z)=>H.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),null,{mid:true}).geometry;
   const g1=buildGeometry({...tile,buildings:[b]},(x,z)=>H.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),null,{mid:true}).geometry;g0.computeBoundingBox();g1.computeBoundingBox();
   for(const a of ['x','z']){assert.equal(g0.boundingBox.min[a],g1.boundingBox.min[a]);assert.equal(g0.boundingBox.max[a],g1.boundingBox.max[a]);}
   assert.ok(g0.boundingBox.max.y>g1.boundingBox.max.y,JSON.stringify({id:b.id,h:old.h,old:g0.boundingBox.max.y,new:g1.boundingBox.max.y}));g0.dispose();g1.dispose();n++;
  }
 }
 assert.ok(n>=45);
});
test('never reinterpret sourced heights, named/addressed/part/elevated records, or enterable 9m² footprint',()=>{
 const b={id:1,k:'yes',hs:'inferred',h:8,p:[0,0,20,0,20,30,0,30]};assert.ok(compactMassing(b).compactMassing);
 for(const patch of [{hs:'tag'},{hs:'levels'},{hs:'estimate'},{k:'house'},{n:'Home'},{st:'Street'},{hn:'12'},{mh:0},{parts:[{id:2}]},{shop:'kiosk'},{am:'school'},{p:[0,0,30,0,30,30,0,30]}]){const c={...b,...patch};assert.equal(compactMassing(c),c);}
});
test('Foreshore crown is on the actual highest mapped roof part, stays one object across far-to-near ownership handoff, and is dark by day',()=>{
 const t=data('capetown/t_-1_3.json'),H=new HeightField(t),b=t.buildings.find(b=>b.id===FORESHORE_CROWN.id),p=b.parts.find(p=>p.id===FORESHORE_CROWN.part);assert.equal(p.h,90.6);
 const X=p.p.filter((_,i)=>!(i%2)).map(x=>x/10),Z=p.p.filter((_,i)=>i%2).map(x=>x/10);
 const x=FORESHORE_CROWN.x+1000,z=FORESHORE_CROWN.z-3000,inside=(x,z)=>{let on=false;for(let i=0,j=X.length-1;i<X.length;j=i++)if((Z[i]>z)!==(Z[j]>z)&&x<(X[j]-X[i])*(z-Z[i])/(Z[j]-Z[i])+X[i])on=!on;return on;};
 for(let i=0;i<16;i++){const angle=i*Math.PI/8;assert.ok(inside(x+1.95*Math.cos(angle),z+1.95*Math.sin(angle)),i);}
 const roof=Math.max(...X.map((u,i)=>H.at(u,Z[i])))+p.h;assert.ok(FORESHORE_CROWN.y<roof&&FORESHORE_CROWN.y+1.2>roof);
 const file=load('capetown/blocks.bin'),buffer=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),B=new Blocks(buffer,null,'capetown');
 assert.ok(B.foreshore);const crown=B.foreshore;
 const world={origin:{x:-1000,z:3000},tiles:new Map()};GROUND.uNight.value=0;B.update(world);assert.equal(crown.children[1].material.emissiveIntensity,0);
 const n=B.shown;world.tiles.set('-1_3',{state:'ready',lod:'mid',key:'-1_3',mBld:{userData:{u:{uFade:{value:1}}}}});GROUND.uNight.value=1;B.update(world);
 assert.ok(B.shown<n);assert.equal(B.foreshore,crown);assert.equal(crown.parent,B.mesh);assert.equal(crown.children[1].material.emissiveIntensity,2.1);
 const count=crown.children.reduce((n,o)=>n+o.geometry.index.count/3,0);console.log({triangles:count,roof});assert.ok(count<=4500);
 const box=new THREE.Box3().setFromObject(crown);assert.ok(box.max.y>138&&box.max.y<=140);
 const D=new Blocks(buffer,null,'durban');assert.ok(!D.foreshore);D.dispose();B.dispose();GROUND.uNight.value=0;
});
