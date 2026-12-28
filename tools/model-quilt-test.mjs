import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {quiltPanel} from '../src/model/quilt.js';
import {evaluate,functionTable} from '../src/model/eval.js';
import {analyze,bbox,triNormal,triCount} from '../src/model/geom.js';
import {buildBVH,meshesCross} from '../src/model/bvh.js';
import {renderGeometry} from '../src/model/export.js';
const near=(a,b,tol=1e-10)=>Math.abs(a-b)<tol;
function solid(m){
 assert.ok(m.pos.every(Number.isFinite));const a=analyze(m);assert.equal(a.components,1);assert.equal(a.watertight,true);
 assert.equal(a.nonManifoldEdges,0);assert.equal(a.boundaryEdges,0);assert.equal(a.genus,0);assert.ok(a.volume>0);assert.equal(a.inverted,false);
 for(let t=0;t<triCount(m);t++)assert.ok(Math.hypot(...triNormal(m,t,false))>0,'collapsed face '+t);
}
const w=.63,d=.49,h=.034,base=.007,cols=4,rows=3,res=36,nx=cols*res,nz=rows*res,n=(nx+1)*(nz+1);
const opt={cols,rows,res,base,channel:.08,rounding:.1,gather:.11,seed:17,fullness:.98};
const H=(m,i,j)=>m.pos[(j*(nx+1)+i)*3+1]-m.pos[(j*(nx+1)+i+n)*3+1];
const triExpected=4*nx*nz+4*(nx+nz);
test('diamond and square pads are smooth bounded closed volumes with continuous base thickness',()=>{
 for(const pattern of ['diamond','square']){
   const m=quiltPanel(w,d,h,{...opt,pattern});solid(m);assert.equal(triCount(m),triExpected);assert.equal(m.pos.length,n*6);
   assert.ok(bbox(m).size.every((v,i)=>near(v,[w,h,d][i])));
   for(let k=0;k<n;k++){
     assert.equal(m.pos[k*3],m.pos[(k+n)*3]);assert.equal(m.pos[k*3+2],m.pos[(k+n)*3+2]);
     assert.equal(m.pos[(k+n)*3+1],-h/2);const v=m.pos[k*3+1]+h/2;
     assert.ok(v>=base-1e-10&&v<=h+1e-10);
   }
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     if(i===0||i===nx||j===0||j===nz||(pattern==='diamond'?((i+j)%res===0||(i-j)%res===0):(i%res===0||j%res===0)))assert.ok(near(H(m,i,j),base),'seam not clamped '+i+','+j);
   }
 }
});
test('diamond channels follow exact topological diagonal edges; real height distinguishes patch centre from valley',()=>{
 const m=quiltPanel(w,d,h,opt),edges=new Set(),key=(a,b)=>a<b?a*n+b:b*n+a;
 for(let k=0;k<m.idx.length;k+=3){const [a,b,c]=m.idx.subarray(k,k+3);if(Math.max(a,b,c)>=n)continue;edges.add(key(a,b));edges.add(key(b,c));edges.add(key(c,a));}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const a=j*(nx+1)+i,b=a+1,c=a+nx+1,e=c+1;
   if((i-j)%res===0)assert.ok(edges.has(key(a,e)),'missing descending seam edge');
   if((i+j+1)%res===0)assert.ok(edges.has(key(b,c)),'missing ascending seam edge');
 }
 // At i=1.5 cell periods, j=1 cell period both diamond coordinates are
 // halfway between seam lines; half a period farther is an exact valley.
 assert.ok(H(m,res*1.5,res)>base+(h-base)*.75);
 assert.ok(near(H(m,res*1.5,res*1.5),base));
 const square=quiltPanel(w,d,h,{...opt,pattern:'square'});
 assert.ok(H(square,res*1.5,res*1.5)>base+(h-base)*.75);
 assert.ok(near(H(square,res*1.5,res),base));
});
test('seeded gather alters actual interior vertices only; no gather is seed independent',()=>{
 const a=quiltPanel(w,d,h,opt),b=quiltPanel(w,d,h,opt),c=quiltPanel(w,d,h,{...opt,seed:18});assert.deepEqual(a,b);
 assert.deepEqual(a.idx,c.idx);assert.deepEqual(a.mat,c.mat);let max=0;
 for(let k=0;k<a.pos.length;k++){
   if(k%3!==1||k>=n*3)assert.equal(a.pos[k],c.pos[k]);max=Math.max(max,Math.abs(a.pos[k]-c.pos[k]));
 }
 assert.ok(max>.0005);assert.ok(bbox(c).size.every((v,i)=>near(v,[w,h,d][i])));
 assert.deepEqual(quiltPanel(w,d,h,{...opt,gather:0}),quiltPanel(w,d,h,{...opt,gather:0,seed:87}));
});
test('quality constraints reject collapsed dimensions, undersampling, excessive resolution, nonconvergence and invalid patterns',()=>{
 for(const [s,msg] of [
  ['quilt_panel(.4,.4,0)','positive bounded'],
  ['quilt_panel(.4,.4,.03,base=.03)','positive bounded'],
  ['quilt_panel(.4,.4,.03,res=13)','even res'],
  ['quilt_panel(.4,.4,.03,res=12,channel=.04)','channel must span'],
  ['quilt_panel(.4,.4,.03,pattern="hex")','pattern must'],
  ['quilt_panel(.4,.4,.03,cols=24,rows=24,res=48)','node or triangle budget'],
  ['quilt_panel(.9,.1,.03,cols=1,rows=1)','elongated or tall'],
  ['quilt_panel(.4,.4,.03,cols=2,rows=2,res=48,passes=32,pattern="square")','did not converge'],
  ['quilt_panel(.4,.4,.03,gather=.5)','channel must span']
 ]){const r=evaluate(s,{lint:false});assert.equal(r.ok,false,s);assert.match(r.errors[0].message,new RegExp(msg));}
 const a=evaluate('quilt_panel(.4,.4,.03)',{lint:false,maxTris:20});assert.equal(a.ok,false);assert.match(a.errors[0].message,/triangle budget/);
 const b=evaluate('quilt_panel(.4,.4,.03)',{lint:false,timeLimit:0});assert.equal(b.ok,false);assert.match(b.errors[0].message,/long/);
});
test('native registered operation supports low-resolution defaults and millimetre units without prior API changes',()=>{
 const names=functionTable().map(f=>f.name);for(const n of ['soft_panel','soft_ring','sculpt_stroke','drape_sheet','stitch_line','quilt_panel'])assert.ok(names.includes(n));
 const a=evaluate('quilt_panel(.4,.32,.025,cols=2,rows=2,res=12,base=.005)',{lint:false});
 const b=evaluate('units("mm")\nquilt_panel(400,320,25,cols=2,rows=2,res=12,base=5)',{lint:false});
 assert.ok(a.ok,JSON.stringify(a.errors));assert.ok(b.ok,JSON.stringify(b.errors));const p=a.parts[0].mesh,q=b.parts[0].mesh;
 assert.deepEqual(p.idx,q.idx);for(let i=0;i<p.pos.length;i++)assert.ok(near(p.pos[i],q.pos[i]/1000));
});
test('actual upholstery fixture clears its backing and shared textured export has finite unit normals and UVs',()=>{
 const r=evaluate(fs.readFileSync('tools/model-fixtures/quilt-upholstery.pipe','utf8'),{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));
 assert.deepEqual(r.parts.map(p=>p.name),['backing','padded_insert']);const [body,pad]=r.parts.map(p=>p.mesh);solid(body);solid(pad);
 assert.ok(near(bbox(body).max[1],bbox(pad).min[1]));assert.equal(meshesCross(buildBVH(body),buildBVH(pad)),false);
 assert.equal(triCount(body)+triCount(pad),68508);
 const g=renderGeometry(pad,38,{materials:r.materials,unit:r.unit});assert.ok(g.positions.length);assert.equal(g.positions.length,g.normals.length);assert.equal(g.uvs.length,g.positions.length/3*2);assert.ok(g.uvs.every(Number.isFinite));assert.ok(new Set(g.uvs).size>10);
 for(let k=0;k<g.normals.length;k+=3)assert.ok(near(Math.hypot(...g.normals.subarray(k,k+3)),1,1e-6));
});
test('actual native CLI exports GLB, binary STL and multi-angle PNG',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-quilt-'));
 const run=(...args)=>{const t=spawnSync(process.execPath,['--input-type=module','-e',"import {modelMain} from './tools/model-cli.mjs'; process.exitCode=await modelMain(process.argv.slice(1))",'--',...args],{encoding:'utf8',timeout:90000});assert.equal(t.status,0,t.stderr+'\n'+t.stdout);return t.stdout;};
 const recipe='tools/model-fixtures/quilt-upholstery.pipe';
 try{
   const glb=path.join(tmp,'pad.glb'),stl=path.join(tmp,'pad.stl'),png=path.join(tmp,'pad.png');run('build',recipe,'--out',glb,'--out',stl,'--textures','128');run('view',recipe,'--view','hero,top','--size','640x480','--out',png);
   const b=fs.readFileSync(glb);assert.equal(b.subarray(0,4).toString(),'glTF');const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
   assert.deepEqual(g.meshes.map(m=>m.name),['backing','padded_insert']);assert.ok(g.meshes[1].primitives.every(p=>p.attributes.NORMAL!=null&&p.attributes.TEXCOORD_0!=null));
   const s=fs.readFileSync(stl);assert.equal(s.readUInt32LE(80),68508);assert.equal(s.length,84+68508*50);assert.deepEqual([...fs.readFileSync(png).subarray(0,8)],[137,80,78,71,13,10,26,10]);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
