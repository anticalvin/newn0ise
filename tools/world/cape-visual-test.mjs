import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HeightField} from '../../projects/templates/open-world/terrain.js';
import {suite} from '../../projects/templates/open-world/penthouse.js';
import {rasterizeTile,SURF} from '../../projects/templates/open-world/surface.js';
import {buildGeometry} from '../../projects/templates/open-world/buildings.js';
import {Decks} from '../../projects/templates/open-world/decks.js';
import {RegionFrame} from '../../projects/templates/open-world/georef.js';
import {CLASSES,resample,roadGeometries,toGeometry} from '../../projects/templates/open-world/roads.js';
const root=new URL('../../data/world/za/',import.meta.url);
const {tiles}=JSON.parse(fs.readFileSync(new URL('manifest.json',root))).regions.capetown;
const fields=new Map();
let homeTile, crossings=0;
const frame=new RegionFrame(34,263000,6248000);
const stops=[[-33.92,18.423],[-33.873,18.505],[-33.952,18.377],[-34.04,18.36],[-34,18.46]].map(ll=>({...frame.toLocal(...ll),dist:Infinity}));
const parent=new Map();
function find(k){
  while(parent.has(k)){const p=parent.get(k);parent.set(k,parent.get(p)??p);k=p;}
  return k;
}
for(const [key,entry] of Object.entries(tiles)){
  const bytes=fs.readFileSync(new URL(entry.file,root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  const data=JSON.parse(bytes),hf=new HeightField(data);
  fields.set(key,hf);
  for(const r of data.roads){
    if(!CLASSES[r.c]?.car)continue;
    let prev;
    for(let i=0;i<r.p.length;i+=2){
      const x=data.tx*10000+r.p[i],z=data.tz*10000+r.p[i+1],id=x*1000000+z;
      const a=find(id),b=find(prev);
      if(prev!=null&&a!==b)parent.set(a,b);
      prev=id;
      for(const stop of stops){
        const dist=(stop.x-x/10)**2+(stop.z-z/10)**2;
        if(dist<stop.dist)Object.assign(stop,{dist,id});
      }
    }
    if(r.c!=='motorway'||r.bridge!=='yes'||!r.deck)continue;
    const decks=new Decks(),height=(x,z)=>hf.at(x,z);
    roadGeometries({roads:[r]},height,new Set(),decks);
    const [a,b]=resample([[r.p[0]/10,r.p[1]/10],[r.p[2]/10,r.p[3]/10]],5);
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,g=height(x,z),y=(r.deck[0]+r.deck[1])/200;
    if(y-g<5)continue;
    assert.equal(decks.at(x,z,g,g),g);
    assert.ok(Math.abs(decks.at(x,z,g,y)-y)<.25);
    crossings++;
  }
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

console.log({crossings,stops:stops.map(s=>[Math.round(Math.sqrt(s.dist)),find(s.id)])});
assert.ok(crossings>10);
assert.ok(stops.every(s=>s.dist<300**2 && find(s.id)===find(stops[0].id)));
