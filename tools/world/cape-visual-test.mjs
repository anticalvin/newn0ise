import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HeightField} from '../../projects/templates/open-world/terrain.js';
import {suite} from '../../projects/templates/open-world/penthouse.js';
import {rasterizeTile,SURF} from '../../projects/templates/open-world/surface.js';
import {buildGeometry} from '../../projects/templates/open-world/buildings.js';
import {roadGeometries,toGeometry} from '../../projects/templates/open-world/roads.js';
const root=new URL('../../data/world/za/',import.meta.url);
const {tiles}=JSON.parse(fs.readFileSync(new URL('manifest.json',root))).regions.capetown;
const fields=new Map();
let homeTile;
for(const [key,entry] of Object.entries(tiles)){
  const bytes=fs.readFileSync(new URL(entry.file,root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  const data=JSON.parse(bytes),hf=new HeightField(data);
  fields.set(key,hf);
  if(key==='-2_4') homeTile={data,hf};
  if(key==='-2_4'||key==='-3_4'){
    const {geometry}=buildGeometry(data,()=>0);
    assert.equal(geometry.attributes.aFacade.count,geometry.attributes.position.count);
    assert.ok(geometry.attributes.aFacade.array.every(Number.isFinite));
    geometry.dispose();
  }
}
let edges=0;
for(const [key,hf] of fields){
  const [x,z]=key.split('_').map(Number),n=hf.n;
  const right=fields.get((x+1)+'_'+z), below=fields.get(x+'_'+(z+1));
  for(let i=0;i<n;i++){
    if(right) assert.equal(hf.h[i*n+n-1],right.h[i*n],key);
    if(below) assert.equal(hf.h[(n-1)*n+i],below.h[i],key);
  }
  edges+=Number(!!right)+Number(!!below);
}
const home=suite({tiles:new Map([['-2_4',homeTile]]),origin:{x:0,z:0}});
assert.ok(home.y>118);
const outside=home.resolve(10000,10000);
assert.ok(Math.hypot(outside.x-home.x,outside.z-home.z)<12);
home.dispose();
const p=[0,0,200,0,200,200,0,200];
for(const order of [['park','beach'],['beach','park']]){
  assert.equal(rasterizeTile({areas:order.map(k=>({k,p}))},20).g[5],SURF.BEACH);
}
const road={id:42,c:'motorway',bridge:'yes',lanes:3,p:[0,0,800,200,1400,200]};
const geo=toGeometry(roadGeometries({roads:[road]},()=>1,new Set()).major);
assert.equal(geo.attributes.aRoad.count,geo.attributes.position.count);
assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count));
assert.ok(geo.attributes.position.array.every(Number.isFinite));
console.log({tiles:fields.size,edges,home:home.y});
