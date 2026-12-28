import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {evaluate,functionTable} from '../src/model/eval.js';
import {softPanel,softRing} from '../src/model/softskin.js';
import {analyze,bbox,triNormal,triCount} from '../src/model/geom.js';
import {buildBVH,closestDist,rayFirst,insideMesh} from '../src/model/bvh.js';
const epsilon=1e-10;
const same=(a,b,tol=epsilon)=>Math.abs(a-b)<=tol;
const panel={nx:112,nz:96,rounding:.28,seam:.021,edge:.003,gather:.095,pleats:22,seed:37};
const ring={around:240,across:64,seam:.015,edge:.003,gather:.095,pleats:28,seed:19};
function solid(m,genus){
 assert.ok(m.pos.every(Number.isFinite));
 const a=analyze(m);assert.equal(a.components,1);assert.equal(a.nonManifoldEdges,0);assert.equal(a.boundaryEdges,0);assert.equal(a.watertight,true);
 assert.equal(a.genus,genus);assert.ok(a.volume>0);assert.equal(a.inverted,false);
 for(let t=0;t<triCount(m);++t)assert.ok(Math.hypot(...triNormal(m,t,false))>0,'zero face '+t);
}
function graphs(m,n,d){
 assert.equal(m.pos.length,n*6);
 for(let i=0;i<n;++i){
  assert.equal(m.pos[i*3],m.pos[(i+n)*3]);
  assert.equal(m.pos[i*3+2],m.pos[(i+n)*3+2]);
  assert.ok(m.pos[i*3+1]-m.pos[(i+n)*3+1]>=d-epsilon);
 }
}
test('soft panel is watertight, exactly dimensioned and positively separated',()=>{
 const m=softPanel(.85,.7,.22,panel),n=(panel.nx+1)*(panel.nz+1);
 solid(m,0);graphs(m,n,.003);assert.deepEqual(bbox(m).size,[.85,.22,.7]);
 assert.equal(triCount(m),4*panel.nx*panel.nz+4*(panel.nx+panel.nz));
 for(let j=0;j<=panel.nz;++j)for(let i=0;i<=panel.nx;++i){
   if(i!==0&&j!==0&&i!==panel.nx&&j!==panel.nz)continue;
   const k=j*(panel.nx+1)+i;
   assert.ok(same(m.pos[k*3+1],.0015)&&same(m.pos[(k+n)*3+1],-.0015));
 }
});
test('actual welded bead has a raised crest, separated trough and then bulk beyond it',()=>{
 const m=softPanel(.85,.7,.22,{...panel,gather:0}),mid=panel.nx/2,nxv=panel.nx+1;
 const y=j=>m.pos[(j*nxv+mid)*3+1],z=j=>m.pos[(j*nxv+mid)*3+2];
 assert.ok(same(y(0),.0015));
 assert.ok(y(6)-y(0)>.0019);assert.ok(y(6)-y(8)>.0017);
 assert.ok(Math.abs(z(6)+.35)<.008); // actual measured bead near sewn edge
 assert.ok(y(13)>.04); // then relaxed bulk, not just a flat lip
});
test('seeded gathers are deterministic geometry; calm surface ignores seed and exact bounds remain stable',()=>{
 const a=softPanel(.85,.7,.22,panel),b=softPanel(.85,.7,.22,panel);
 assert.deepEqual(a,b);
 const changed=softPanel(.85,.7,.22,{...panel,seed:38}),calm=softPanel(.85,.7,.22,{...panel,gather:0});
 const calm2=softPanel(.85,.7,.22,{...panel,gather:0,seed:204});
 assert.deepEqual(calm,calm2);assert.deepEqual(a.idx,changed.idx);assert.deepEqual(a.idx,calm.idx);
 assert.notDeepEqual(a.pos,changed.pos);
 const n=a.pos.length/3; let largest=0;
 for(let i=0;i<n;i++){assert.equal(a.pos[i*3],calm.pos[i*3]);assert.equal(a.pos[i*3+2],calm.pos[i*3+2]);largest=Math.max(largest,Math.abs(a.pos[i*3+1]-calm.pos[i*3+1]));}
 assert.ok(largest>.006,'real fold displacement: '+largest);assert.deepEqual(bbox(a).size,bbox(calm).size);
});
test('annular object has genuinely open centre and measured inscribed clearance',()=>{
 const m=softRing(.8,.39,.25,ring);solid(m,1);graphs(m,ring.around*(ring.across+1),.003);
 assert.deepEqual(bbox(m).size,[1.6,.25,1.6]);
 const tree=buildBVH(m),min=.39*Math.cos(Math.PI/ring.around);
 assert.ok(same(closestDist(tree,[0,0,0]),min,1e-9));
 assert.equal(rayFirst(tree,[0,1,0],[0,-1,0]),null);
 assert.equal(insideMesh(tree,[.595,0,0]),true);
 for(let i=0;i<ring.around;++i){
  for(const j of [0,ring.across]){
   const v=(j*ring.around+i)*3,n=ring.around*(ring.across+1);
   assert.ok(same(Math.hypot(m.pos[v],m.pos[v+2]),j===0?.39:.8));
   assert.ok(same(m.pos[v+1],.0015)&&same(m.pos[v+n*3+1],-.0015));
  }
 }
 const b=softRing(.8,.39,.25,ring);assert.deepEqual(m,b);
});
test('undersampled pleats/seam, nonconvergence, invalid arguments and memory budgets fail explicitly',()=>{
 for(const [s,msg] of [
  ['soft_panel(.85,.7,.22,nx=32,nz=32,pleats=24)','undersamples'],
  ['soft_panel(.85,.7,.22,nx=32,nz=32,seam=.003,gather=0)','too narrow'],
  ['soft_panel(.85,.7,.22,steps=32)','did not converge'],
  ['soft_panel(.85,.7,.22,nx=256,nz=128)','node or triangle budget'],
  ['soft_panel(.85,.7,.22,rounding=.5)','rounding'],
  ['soft_ring(.8,.81,.25)','radii'],
  ['soft_ring(.8,.39,.25,around=126)','divisible by 4'],
  ['soft_ring(.8,.39,.25,gather=.5)','invalid seam']
 ]){
   const r=evaluate(s,{lint:false});assert.equal(r.ok,false,s);assert.match(r.errors[0].message,new RegExp(msg));
 }
 const a=evaluate('soft_ring(.8,.39,.25)',{lint:false,maxTris:50});assert.equal(a.ok,false);assert.match(a.errors[0].message,/triangle budget/);
 const b=evaluate('soft_panel(.85,.7,.22,nx=112,nz=96)',{lint:false,timeLimit:0});assert.equal(b.ok,false);assert.match(b.errors[0].message,/long/);
});
test('shared language supports units, defaults and previous sculpt/drape APIs',()=>{
 const table=functionTable().map(f=>f.name);
 for(const n of ['soft_panel','soft_ring','sculpt_stroke','drape_sheet'])assert.ok(table.includes(n));
 const a=evaluate('soft_panel(.85,.7,.22,nx=64,nz=64,gather=.07,seed=31)',{lint:false});
 const b=evaluate('units("mm")\nsoft_panel(850,700,220,nx=64,nz=64,gather=.07,seed=31)',{lint:false});
 assert.equal(a.ok,true,JSON.stringify(a.errors));assert.equal(b.ok,true,JSON.stringify(b.errors));
 const p=a.parts[0].mesh,q=b.parts[0].mesh;assert.deepEqual(p.idx,q.idx);
 for(let i=0;i<p.pos.length;i++)assert.ok(same(p.pos[i],q.pos[i]/1000,1e-9));
 assert.equal(evaluate('soft_ring(.8,.39,.25)',{lint:false}).ok,true);
});
test('actual CLI builds both props, export retains clear geometry and creates multi-angle CPU output',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-softskin-test-'));
 const run=(...args)=>{
  const r=spawnSync(process.execPath,['--input-type=module','-e',"import {modelMain} from './tools/model-cli.mjs'; process.exitCode=await modelMain(process.argv.slice(1))",'--',...args],{encoding:'utf8',timeout:60000});
  assert.equal(r.status,0,r.stderr+'\n'+r.stdout);return r.stdout;
 };
 const recipe='tools/model-fixtures/soft-props.pipe';
 try{
   const glb=path.join(tmp,'props.glb'),stl=path.join(tmp,'props.stl'),png=path.join(tmp,'props.png');
   run('build',recipe,'--out',glb,'--out',stl,'--textures','128');
   run('view',recipe,'--view','hero,top','--size','640x480','--out',png);
   const b=fs.readFileSync(glb);assert.equal(b.subarray(0,4).toString(),'glTF');
   const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());const names=g.meshes.map(x=>x.name);assert.ok(names.includes('cushion')&&names.includes('pool_float'));
   const s=fs.readFileSync(stl);assert.equal(s.readUInt32LE(80),106240);assert.equal(s.length,84+106240*50);
   assert.deepEqual([...fs.readFileSync(png).subarray(0,8)],[137,80,78,71,13,10,26,10]);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
