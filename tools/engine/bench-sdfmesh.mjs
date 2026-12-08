// SDF bake (surface nets) in real Chrome: JS mesher vs Rust core, same recipes. Parity (positions/indices) and time.
//   node tools/engine/bench-sdfmesh.mjs
import { withPage } from './page.mjs'; import fs from 'node:fs';
const r = await withPage('/studio.html', { flags: [], mobile: false, size: [1280, 800] }, async ev => {
  await new Promise(r => setTimeout(r, 2500));
  return await ev(`(async()=>{
  const S=window.__studio; await S.initRust(); const R=S.rust;
  const rm=await import('/src/sdf/rustmesh.js'); const rc=await import('/src/core/rustcore.js'); const mesh=await import('/src/sdf/mesh.js'); const pr=await import('/src/sdf/presets.js');
  Object.assign(rc.rust,{ok:R.ok,eng:R.eng,mem:R.mem}); // the direct import is a second copy of the module; share the live engine
  const sph=(r,pos,extra={})=>({t:'sphere',r,pos,...extra}), box=(size,pos,extra={})=>({t:'box',size,pos,...extra});
  const recipes={
    starter:pr.STARTER,
    parts:{sdf:1,res:96,tree:{t:'union',k:0.1,children:[box([1,0.3,0.6],[0,0.15,0]),{t:'cylinder',r:0.2,h:0.8,pos:[0.3,0.6,0]},{t:'torus',R:0.4,r:0.08,pos:[0,0.9,0],rot:[90,0,0]},{t:'subtract',k:0.05,children:[sph(0.45,[-0.4,0.5,0]),sph(0.3,[-0.4,0.7,0.2])]},{t:'roundbox',size:[0.4,0.4,0.4],r:0.08,pos:[0.5,0.2,0.4],mat:1}]}},
    twisted:{sdf:1,res:96,tree:{t:'union',children:[box([0.5,1.4,0.5],[0,0.7,0],{twist:90,noise:{amp:0.03,freq:6,seed:3}}),{t:'capsule',h:0.6,r:0.15,pos:[0.5,0.3,0],mirror:'x',bend:40}]}},
  };
  const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]; const out=[];
  for(const [name,rec] of Object.entries(recipes)) for(const res of [48,96,128]){
    const run=(rust)=>{const t=[];let m;for(let i=0;i<3;i++){const s=performance.now();m=mesh.bakeRecipe(rec,{res,rust});t.push(performance.now()-s);}return [med(t),m];};
    const [tj,mj]=run(false), [tr,mr]=run(true);
    let maxd=0; const same=mj.positions.length===mr.positions.length&&mj.indices.length===mr.indices.length;
    if(same) for(let i=0;i<mj.positions.length;i++) maxd=Math.max(maxd,Math.abs(mj.positions[i]-mr.positions[i]));
    out.push({recipe:name,res,verts:mj.positions.length/3,sameCounts:same,maxPosDiff:+maxd.toExponential(1),jsMs:+tj.toFixed(1),rustMs:+tr.toFixed(1),speedup:+(tj/tr).toFixed(2),hashJs:mesh.hashMesh(mj),hashRust:mesh.hashMesh(mr)});}
  return JSON.stringify(out);})()`);
});
const o = JSON.parse(r); console.log(o.map(x => JSON.stringify(x)).join('\n')); fs.writeFileSync('docs/engine/bench-sdfmesh.json', JSON.stringify(o, null, 1));
