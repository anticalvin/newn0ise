// Street-following bench route: stitches the OSM ways named "Long Street" (Cape Town tiles) into one polyline and writes
// data/world/za/capetown/bench-route.json {name, length, pts:[[x,z]...] every ~8 m, in region metres (x east, z south)}.
// Region-local coordinates are what the open-world walker uses. Rerun after a world re-bake:  node tools/world/bench_route.mjs
import fs from 'node:fs';import {join} from 'node:path';
const D=join(import.meta.dirname,'../../data/world/za/capetown'),T=1000,ways=[];
for(const f of fs.readdirSync(D)){const m=/^t_(-?\d+)_(-?\d+)\.json$/.exec(f);if(!m)continue;const ox=+m[1]*T,oz=+m[2]*T,t=JSON.parse(fs.readFileSync(join(D,f)));
  for(const r of t.roads||[]){if(r.name!=='Long Street')continue;const p=[];for(let i=0;i<r.p.length;i+=2)p.push([ox+r.p[i]/10,oz+r.p[i+1]/10]);ways.push({id:r.id,p});}}
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.3;
// chain by endpoints, in way direction (one-way street): start from the way whose first point no other way ends at
let cur=ways.find(w=>!ways.some(o=>o!==w&&near(o.p[o.p.length-1],w.p[0])));const used=new Set(),line=[];
while(cur&&!used.has(cur.id)){used.add(cur.id);for(const q of cur.p)if(!line.length||!near(line[line.length-1],q))line.push(q);const e=cur.p[cur.p.length-1];cur=ways.find(w=>!used.has(w.id)&&near(w.p[0],e));}
const pts=[line[0]];let len=0;
for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(d/8));for(let k=1;k<=n;k++){pts.push([+(a[0]+(b[0]-a[0])*k/n).toFixed(1),+(a[1]+(b[1]-a[1])*k/n).toFixed(1)]);}len+=d;}
fs.writeFileSync(join(D,'bench-route.json'),JSON.stringify({name:'Long Street',ways:used.size,length:Math.round(len),pts})+'\n');
console.log('ways',used.size,'of',ways.length,'length',Math.round(len),'m','points',pts.length,'start',pts[0],'end',pts[pts.length-1]);
