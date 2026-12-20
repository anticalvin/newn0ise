// Repair the 2026 Cape Terrarium import before the regional road bake.
// Missing pixels decoded as -32768 m hit the importer's -300 m
// clamp. Cubic interpolation produces positive ringing within two texels.
// Work in global grid coordinates so shared samples get identical values.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {decodeHM} from '../../projects/templates/open-world/terrain.js';
const dir = new URL('../../data/world/za/capetown/', import.meta.url);
const gaps = new Set(), tiles = [];
const key = (x,z) => x + z * 10000;
function visit(t,fn) {
  const n = t.grid+1;
  for(let i=0;i<t.raw.length;i++) fn(i,t.tx*t.grid+i%n,t.tz*t.grid+Math.floor(i/n));
}
for(const f of fs.readdirSync(dir).filter(f=>/^t_.*\.json$/.test(f))) {
  const path = new URL(f,dir), data = JSON.parse(fs.readFileSync(path));
  const t = {...data,path,data,raw:decodeHM(data.hm)};
  tiles.push(t);
  visit(t,(i,x,z)=>{
    if(t.raw[i]!==-3000) return;
    for(let dz=-2;dz<=2;dz++) for(let dx=-2;dx<=2;dx++) gaps.add(key(x+dx,z+dz));
  });
}
// Interpolate from the valid boundary. A constant sea level here would
// leave deep shafts on the Peninsula, where the DEM also has missing pixels.
const offsets = [-1,1,-10000,10000], values = new Map();
for (const t of tiles) visit(t,(i,x,z)=>{
  const k=key(x,z);
  if (!gaps.has(k) && offsets.some(d=>gaps.has(k+d))) values.set(k,t.raw[i]);
});
const unfilled = new Set(gaps);
function average(k) {
  let sum=0,n=0;
  for (const d of offsets) if (values.has(k+d)) {sum+=values.get(k+d);n++;}
  return n ? sum/n : null;
}
while (unfilled.size) {
  const before=unfilled.size;
  for (const k of unfilled) {
    const v=average(k);
    if (v!=null) {values.set(k,v);unfilled.delete(k);}
  }
  if (before===unfilled.size) throw Error('No DEM boundary for gap');
}
for (let pass=0;pass<400;pass++) {
  let delta=0;
  for (const k of gaps) {
    const v=average(k);
    delta=Math.max(delta,Math.abs(values.get(k)-v));
    values.set(k,v);
  }
  if (delta<.01) break;
}
const manifestFile=new URL('../manifest.json',dir);
const manifest=JSON.parse(fs.readFileSync(manifestFile)), spec=manifest.regions.capetown.horizon;
const file=new URL('../'+spec.file,dir), horizon=JSON.parse(fs.readFileSync(file));
let count=0;
for(const t of tiles) {
  let changed=false;
  const id=t.tx+'_'+t.tz, low=decodeHM(horizon.relief[id]);
  visit(t,(i,x,z)=>{
    const k=key(x,z);
    if(!gaps.has(k)) return;
    t.raw[i]=Math.round(values.get(k));
    const u=x-t.tx*t.grid, v=z-t.tz*t.grid;
    if(u%8===0 && v%8===0) low[v/8*13+u/8]=t.raw[i];
    changed=true; count++;
  });
  if(changed && process.argv.includes('--write')){
    t.data.hm=Buffer.from(t.raw.buffer).toString('base64');
    horizon.relief[id]=Buffer.from(low.buffer).toString('base64');
    fs.writeFileSync(t.path,JSON.stringify(t.data));
  }
}
if (count && process.argv.includes('--write')) {
  const bytes=Buffer.from(JSON.stringify(horizon));
  fs.writeFileSync(file,bytes);
  spec.bytes=bytes.length;
  spec.sha256=createHash('sha256').update(bytes).digest('hex');
  fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,1));
}
console.log(count,'samples. After --write run bake_roads.mjs and cape-shore.mjs.');
