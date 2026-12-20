// Estimate a seabed where Terrarium reports the sea surface as zero.
// Flood from the Atlantic corner, protecting built land. The shore-distance
// ramp is stored separately from land heights and road corrections.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HeightField} from '../../projects/templates/open-world/terrain.js';
import {rasterizeTile,CELL,SURF} from '../../projects/templates/open-world/surface.js';
const root=new URL('../../data/world/za/',import.meta.url), path=new URL('manifest.json',root);
const manifest=JSON.parse(fs.readFileSync(path)), region=manifest.regions[process.argv[2] || 'capetown'];
const coords=Object.keys(region.tiles).map(k=>k.split('_').map(Number));
const xs=coords.map(c=>c[0]), zs=coords.map(c=>c[1]), x0=Math.min(...xs), z0=Math.min(...zs);
const grid=region.grid, W=(Math.max(...xs)-x0+1)*grid+1, H=(Math.max(...zs)-z0+1)*grid+1, N=W*H;
const field=new Uint8Array(N), queue=new Int32Array(N), tiles=[];
function each(t,fn){
  for(let j=0;j<=grid;j++) for(let i=0;i<=grid;i++)
    fn((j+(t.tz-z0)*grid)*W+i+(t.tx-x0)*grid,j*(grid+1)+i,i,j);
}
for(const [key,entry] of Object.entries(region.tiles)){
  const file=new URL(entry.file,root);
  const t=JSON.parse(fs.readFileSync(file));
  delete t.seaDepth;
  const hf=new HeightField(t);
  if(Math.min(...hf.h)>1.65) {each(t,idx=>field[idx]=255);continue;}
  tiles.push({file,t,entry});
  const {g,n}=rasterizeTile(t,t.size);
  each(t,(idx,k,i,j)=>{
    if(hf.h[k]>(t.tz<-4 ? 1.65 : .95)) {field[idx]=255;return;}
    const x=Math.floor(i*hf.step/CELL),z=Math.floor(j*hf.step/CELL);
    for(let a=Math.max(0,z-6);a<Math.min(z+7,n);a++)
      for(let b=Math.max(0,x-6);b<Math.min(x+7,n);b++)
        if(g[a*n+b]>=SURF.PAVEMENT){field[idx]=255;return;}
  });
}
function neighbours(i,fn){
  if(i%W) fn(i-1);
  if(i%W<W-1) fn(i+1);
  if(i>=W) fn(i-W);
  if(i<N-W) fn(i+W);
}
let head=0,tail=0;
function wet(i){if(!field[i]){field[i]=254;queue[tail++]=i;}}
wet(process.argv[2]==='durban' ? N-1 : 0);
while(head<tail) neighbours(queue[head++],wet);
if(!tail) throw Error('Ocean seed blocked');
head=tail=0;
for(let i=0;i<N;i++) if(field[i]===254) neighbours(i,j=>{
  if(field[j]===0||field[j]===255){if(field[i]!==1)queue[tail++]=i;field[i]=1;}
});
while(head<tail){
  const i=queue[head++];
  neighbours(i,j=>{if(field[j]===254){field[j]=Math.min(253,field[i]+1);queue[tail++]=j;}});
}
for(const {file,t,entry} of tiles){
  const depth=Buffer.alloc((grid+1)**2);
  each(t,(idx,k)=>{if(field[idx]<254) depth[k]=Math.min(120,field[idx]*5);});
  if(depth.some(Boolean)) t.seaDepth=depth.toString('base64');
  const bytes=Buffer.from(JSON.stringify(t));
  entry.bytes=bytes.length; entry.sha256=createHash('sha256').update(bytes).digest('hex');
  fs.writeFileSync(file,bytes);
}
region.terrain.seaDepth='Estimated seabed in decimetres below sea level, uint8. Zero preserves DEM. Regenerate with tools/world/cape-shore.mjs after baking roads.';
fs.writeFileSync(path,JSON.stringify(manifest,null,1));
console.log('Ocean grid points',tail);
