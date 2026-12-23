// After bake_roads and cape-shore. With --skyline only the distant relief and towers are written, the decks are left alone: enough after heights.py. Leave ground intact under overpasses.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HeightField} from '../../projects/templates/open-world/terrain.js';
import {CLASSES,resample} from '../../projects/templates/open-world/roads.js';
const root=new URL('../../data/world/za/',import.meta.url), path=new URL('manifest.json',root);
const manifest=JSON.parse(fs.readFileSync(path)), region=manifest.regions.capetown;
const nodes=new Map(), queue=[], roads=[], skyline=[], relief={};
for(const [key,entry] of Object.entries(region.tiles)){
  const t=JSON.parse(fs.readFileSync(new URL(entry.file,root))),hf=new HeightField(t);
  const ox=t.tx*t.size,oz=t.tz*t.size;
  // Shared 83 m border samples. Only tall massing survives.
  const h=new Int16Array(169);
  for(let j=0;j<=12;j++)for(let i=0;i<=12;i++) h[j*13+i]=Math.round(10*hf.h[j*8*hf.n+i*8]);
  relief[key]=Buffer.from(h.buffer).toString('base64');
  for(const b of t.buildings){
    if(b.h<28)continue;
    const xs=b.p.filter((_,i)=>i%2===0),zs=b.p.filter((_,i)=>i%2);
    const x=(Math.min(...xs)+Math.max(...xs))/20,z=(Math.min(...zs)+Math.max(...zs))/20;
    skyline.push([Math.round(x+ox),Math.round(z+oz),Math.round(hf.at(x,z)),Math.round(b.h),
      Math.min(65,Math.round((Math.max(...xs)-Math.min(...xs))*.074)),Math.min(65,Math.round((Math.max(...zs)-Math.min(...zs))*.074))]);
  }
  for(const [index,r] of t.roads.entries()){
    if(!CLASSES[r.c]?.car || r.tunnel==='yes') continue;
    const bridge=r.bridge && r.bridge!=='no';
    if(!bridge && !/^(motorway|trunk|primary|secondary|tertiary|residential)/.test(r.c)) continue;
    const pts=[];
    for(let i=0;i<r.p.length;i+=2)pts.push([r.p[i]/10,r.p[i+1]/10]);
    let prev;
    const chain=resample(pts,5).map(([x,z])=>{
      const X=ox+x,Z=oz+z,k=Math.round(X*100)*10000000+Math.round(Z*100);
      let n=nodes.get(k);
      if(!n){
        const ground=hf.at(x,z);
        n={x:X,z:Z,ground,y:ground,links:[]};nodes.set(k,n);
      }
      if(prev && prev!==n){prev.links.push(n); n.links.push(prev);}
      prev=n;
      return n;
    });
    roads.push({key,index,chain});
    if(bridge){
      const major=/^(motorway|trunk|primary|secondary)/.test(r.c);
      const lift=major ? 5.8*Math.min(3,Math.max(1,Number(r.layer)||1)) : 2.2;
      for(const n of chain){
        const y=Math.max(n.ground+lift,chain[0].ground,chain.at(-1).ground);
        if(y>n.y){n.y=y;queue.push(n);}
      }
    }
  }
}
// Grade the approaches along connected ways, including across tile boundaries.
// Limit propagation on steep descents so the new deck meets the hillside.
for(let i=0;i<queue.length;i++){
  const n=queue[i];
  for(const b of n.links){
    const d=Math.hypot(b.x-n.x,b.z-n.z);
    const y=Math.min(n.y-.08*d,b.ground+n.y-n.ground-.042*d);
    if(y>b.y+.005){b.y=y;queue.push(b);}
  }
}
const patches=new Map();
for(const {key,index,chain} of roads){
  if(!chain.some(n=>n.y>n.ground+.03)) continue;
  if(!patches.has(key)) patches.set(key,[]);
  patches.get(key).push([index,chain.map(n=>Math.round(n.y*100))]);
}
if(!process.argv.includes('--skyline')) for(const [key,entry] of Object.entries(region.tiles)){
  const file=new URL(entry.file,root), t=JSON.parse(fs.readFileSync(file));
  if(!patches.has(key)&&!t.roads.some(r=>r.deck))continue;
  for(const r of t.roads)delete r.deck;
  for(const [index,deck] of patches.get(key)||[]) t.roads[index].deck=deck;
  const bytes=Buffer.from(JSON.stringify(t));
  fs.writeFileSync(file,bytes);entry.bytes=bytes.length;
  entry.sha256=createHash('sha256').update(bytes).digest('hex');
}
const file='capetown/horizon.json';
const {land}=JSON.parse(fs.readFileSync(new URL(file,root)));   // horizon-land.mjs writes this part
const bytes=Buffer.from(JSON.stringify({relief,skyline,land}));
fs.writeFileSync(new URL(file,root),bytes);
region.horizon={file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
region.terrain.deck='Estimated height in centimetres per resampled 5 m station. Not surveyed clearance.';
fs.writeFileSync(path,JSON.stringify(manifest,null,1));
console.log({tiles:patches.size,towers:skyline.length,bytes:bytes.length});
