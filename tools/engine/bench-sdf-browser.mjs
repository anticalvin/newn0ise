// Studio boolean kernel in real Chrome (Studio's import map provides three-mesh-bvh): JS + three-mesh-bvh query (what Studio used) vs Rust BVH kernel.
//   node tools/engine/bench-sdf-browser.mjs
import {withPage} from './page.mjs';import fs from 'node:fs';
const r=await withPage('/studio.html',{flags:[],mobile:false,size:[1280,800]},async ev=>{
  await new Promise(r=>setTimeout(r,2500));
  return await ev(`(async()=>{
  const THREE=await import('three');const {gridFromMesh}=await import('/src/sdf/grid.js');const {closestQuery}=await import('/src/bvh.js');
  const glue=await import('/assets/engine/n0engine.js');const mod=await glue.default({module_or_path:'/assets/engine/n0engine_bg.wasm'});const eng=new glue.N0Engine();
  const rustGrid=(p,i,{min,cell,dims,watertight,shell})=>{const n=eng.sdf_grid(p,i,Float64Array.from(min),cell,Uint32Array.from(dims),!!watertight,shell);return new Float32Array(mod.memory.buffer,eng.sdf_ptr(),n).slice();};
  const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];const out=[];
  for(const [detail,res] of [[10,64],[30,96],[30,128]]){
    const g=new THREE.IcosahedronGeometry(1,detail);const pos=g.attributes.position.array;const map=new Map(),P=[],I=[];
    for(let i=0;i<pos.length;i+=3){const k=pos[i].toFixed(5)+','+pos[i+1].toFixed(5)+','+pos[i+2].toFixed(5);let id=map.get(k);if(id===undefined){id=P.length/3;map.set(k,id);P.push(pos[i],pos[i+1],pos[i+2]);}I.push(id);}
    const positions=Float32Array.from(P),indices=Uint32Array.from(I),bounds=[-1.3,-1.3,-1.3,1.3,1.3,1.3];
    const time=(f,n)=>{const t=[];let r;for(let i=0;i<n;i++){const s=performance.now();r=f();t.push(performance.now()-s);}return [med(t),r];};
    const [tr,gr]=time(()=>gridFromMesh(positions,indices,{res,bounds,rustGrid}),3);
    const closest=await closestQuery(THREE,positions,indices);const [tb,gb]=time(()=>gridFromMesh(positions,indices,{res,bounds,closest}),3);
    let maxd=0,sign=0;for(let i=0;i<gr.data.length;i++){const a=gr.data[i],b=gb.data[i];maxd=Math.max(maxd,Math.abs(a-b));if((a<0)!==(b<0)&&Math.abs(b)>1e-4)sign++;}
    out.push({tris:indices.length/3,res,samples:gr.data.length,jsBvhMs:+tb.toFixed(1),rustMs:+tr.toFixed(1),speedup:+(tb/tr).toFixed(2),maxAbsDiff:+maxd.toExponential(1),signMismatches:sign});}
  return JSON.stringify(out);})()`);});
const o=JSON.parse(r);console.log(o.map(x=>JSON.stringify(x)).join('\n'));fs.writeFileSync('docs/engine/bench-sdf-browser.json',JSON.stringify(o,null,1));
