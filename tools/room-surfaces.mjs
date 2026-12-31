// Paints the room's materials with the engine's own procedural surfaces (n0-trace bake_material), as tileable pictures.
// node tools/room-surfaces.mjs   ->  assets/room-surf/<name>-{c,n,r}.webp   (needs python3 with Pillow for WebP)
import fs from 'node:fs';import {spawnSync} from 'node:child_process';
import init,{bake_material} from '../assets/engine/trace/n0trace.js';
import {material,pack} from '../src/film/materials.js';
await init({module_or_path:fs.readFileSync(new URL('../assets/engine/trace/n0trace_bg.wasm',import.meta.url))});
// name: [material, metres across one tile, pixels, floor?]
export const SURF={
  wall:[{from:'whitewall',color:'#dcdedb',color2:'#cfd2ce',wear:.12,bump:.9},1.5,1024,false],
  floor:[{from:'oak',color:'#8d5f38',color2:'#5c3a20',rough:.34,wear:.16},1.8,1024,true],
  walnut:[{from:'darkwood',color:'#5d3a24',color2:'#2d1a0f',rough:.36,wear:.05,scale:2.4,bump:.12},1.2,1024,false],
  concrete:[{from:'concrete',color:'#b4b1aa',rough:.62,wear:.45,p1:9,scale:.35,bump:.5},.5,1024,true],
  ply:[{from:'plywood',color:'#caa371',color2:'#ab8450',rough:.5,wear:.12,scale:.25,bump:.35},.5,512,true],
  linen:[{from:'linen',color:'#e2dccf',color2:'#cfc7b6'},.3,512,false],
  denim:[{from:'cloth',color:'#8d949c',color2:'#a7adb3',p2:.5,wear:.4},.3,512,false],
  carpet:[{from:'carpet',color:'#c9c2b4',color2:'#a49b8a'},.5,512,true]
};
fs.mkdirSync('assets/room-surf',{recursive:true});
for(const [name,[m,metres,size,floor]] of Object.entries(SURF)){
  const b=bake_material(new Float32Array(pack(material(m))),size,metres,floor,0),n=size*size*4,raw=`/tmp/room-surf-${name}.raw`;
  fs.writeFileSync(raw,b.subarray(0,n*3));
  const r=spawnSync('python3',['-I','-c',`import sys
from PIL import Image
n,s=sys.argv[1],int(sys.argv[2]);d=open(f'/tmp/room-surf-{n}.raw','rb').read();k=s*s*4
for i,(t,q) in enumerate((('c',82),('n',84),('r',78))):
    Image.frombytes('RGBA',(s,s),d[i*k:(i+1)*k]).convert('RGB').save(f'assets/room-surf/{n}-{t}.webp',quality=q,method=6)`,name,String(size)],{stdio:'inherit'});
  if(r.status)process.exit(r.status);fs.unlinkSync(raw);
}
