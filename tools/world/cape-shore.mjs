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
// The radar DEM blurs narrow harbour mouths shut, so the flood never reached Durban Bay. The dredged ship channel (centreline in region metres, half width) is opened by hand
// from the gap between the Point and the Bluff; anything paved or built still stays land.
const CHANNEL={durban:{half:95,line:[[2900,2640],[3060,2540],[3140,2320],[3270,2080],[3440,1945],[3590,1790],[3640,1480]]}}[process.argv[2]];
const inChannel=(x,z)=>!!CHANNEL&&CHANNEL.line.some(([bx,bz],i)=>{
  if(!i)return false;const [ax,az]=CHANNEL.line[i-1],ex=bx-ax,ez=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez)));
  return Math.hypot(x-ax-ex*t,z-az-ez*t)<CHANNEL.half;
});
// Water already found stays water: finer relief can leave a harbour a metre or two proud of the sea, and judging it by height alone would fill the basin in. Paving and buildings still win.
const known=new Uint8Array(N), field=new Uint8Array(N), queue=new Int32Array(N), tiles=[];
function each(t,fn){
  for(let j=0;j<=grid;j++) for(let i=0;i<=grid;i++)
    fn((j+(t.tz-z0)*grid)*W+i+(t.tx-x0)*grid,j*(grid+1)+i,i,j);
}
for(const entry of Object.values(region.tiles)){
  const t=JSON.parse(fs.readFileSync(new URL(entry.file,root)));if(!t.seaDepth)continue;
  const d=Buffer.from(t.seaDepth,'base64');each(t,(idx,k)=>{if(d[k])known[idx]=1;});
}
for(const [key,entry] of Object.entries(region.tiles)){
  const file=new URL(entry.file,root);
  const t=JSON.parse(fs.readFileSync(file)), stale=!!t.seaDepth;
  delete t.seaDepth;
  const hf=new HeightField(t);
  let had=false;each(t,idx=>{if(known[idx])had=true;});
  if(!CHANNEL&&!had&&Math.min(...hf.h)>1.65) {each(t,idx=>field[idx]=255);if(stale)tiles.push({file,t,entry});continue;}   // all land now: an old seabed must not stay behind as a hole
  tiles.push({file,t,entry});
  const {g,n}=rasterizeTile(t,t.size);
  each(t,(idx,k,i,j)=>{
    if(!known[idx]&&hf.h[k]>(t.tz<-4 ? 1.65 : .95)&&!inChannel(t.tx*region.tile+i*hf.step,t.tz*region.tile+j*hf.step)) {field[idx]=255;return;}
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
for(let i=0;i<N;i++) if(known[i]) wet(i);   // basins the flood can no longer reach past higher ground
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
