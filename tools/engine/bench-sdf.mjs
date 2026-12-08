// Studio boolean kernel: mesh -> SDF grid, the built-in JS spatial-hash query (the fallback in src/sdf/grid.js) vs the Rust BVH kernel. Node. Studio's own JS path uses three-mesh-bvh from the CDN import map, which is not installed here, so it is not measured.
//   node tools/engine/bench-sdf.mjs
import fs from 'node:fs';import * as THREE from 'three';import {initSync,N0Engine} from '../../assets/engine/n0engine.js';
import {gridFromMesh} from '../../src/sdf/grid.js';const mod=initSync({module:fs.readFileSync(new URL('../../assets/engine/n0engine_bg.wasm',import.meta.url))});const eng=new N0Engine();
const rustGrid=(p,i,{min,cell,dims,watertight,shell})=>{const n=eng.sdf_grid(p,i,Float64Array.from(min),cell,Uint32Array.from(dims),!!watertight,shell);return new Float32Array(mod.memory.buffer,eng.sdf_ptr(),n).slice();};
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
const out=[];
for(const [detail,res] of [[10,64],[30,96],[30,128]]){
  const g=new THREE.IcosahedronGeometry(1,detail).toNonIndexed();const pos=g.attributes.position.array;
  // weld: index by exact position
  const map=new Map(),P=[],I=[];for(let i=0;i<pos.length;i+=3){const k=pos[i].toFixed(5)+','+pos[i+1].toFixed(5)+','+pos[i+2].toFixed(5);let id=map.get(k);if(id===undefined){id=P.length/3;map.set(k,id);P.push(pos[i],pos[i+1],pos[i+2]);}I.push(id);}
  const positions=Float32Array.from(P),indices=Uint32Array.from(I),bounds=[-1.3,-1.3,-1.3,1.3,1.3,1.3],tris=indices.length/3;
  const time=(f,n)=>{const t=[];let r;for(let i=0;i<n;i++){const s=performance.now();r=f();t.push(performance.now()-s);}return [med(t),r];};
  const [tr,gr]=time(()=>gridFromMesh(positions,indices,{res,bounds,rustGrid}),5);
  const [th,gh]=time(()=>gridFromMesh(positions,indices,{res,bounds}),1);const tb=th,gb=gh;
  let maxd=0,sign=0;for(let i=0;i<gr.data.length;i++){const a=gr.data[i],b=gb.data[i];maxd=Math.max(maxd,Math.abs(a-b));if((a<0)!==(b<0)&&Math.abs(b)>1e-4)sign++;}
  const row={tris,res,samples:gr.data.length,jsHashMs:+th.toFixed(1),rustMs:+tr.toFixed(1),speedup:+(th/tr).toFixed(1),maxAbsDiff:+maxd.toExponential(1),signMismatches:sign};console.log(JSON.stringify(row));out.push(row);
  if(maxd>2e-3||sign>0){console.error('parity FAIL');process.exit(1);}
}
fs.writeFileSync(new URL('../../docs/engine/bench-sdf-node.json',import.meta.url),JSON.stringify(out,null,1));
