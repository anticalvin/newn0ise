// Repair the 2026 Cape Terrarium import before the regional road bake.
// Near-shore missing pixels decoded as -32768 m hit the importer's -300 m
// clamp. Cubic interpolation produces positive ringing within two texels.
// Work in global grid coordinates so shared samples get identical values.
import fs from 'node:fs';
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
let count=0;
for(const t of tiles) {
  let changed=false;
  visit(t,(i,x,z)=>{
    if(!gaps.has(key(x,z))) return;
    t.raw[i]=-15; // estimated shallow water, not a bathymetric measurement
    changed=true; count++;
  });
  if(changed && process.argv.includes('--write')){
    t.data.hm=Buffer.from(t.raw.buffer).toString('base64');
    fs.writeFileSync(t.path,JSON.stringify(t.data));
  }
}
console.log(count,'coastal samples. Run node tools/world/bake_roads.mjs after --write.');
