import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {stitchLine} from '../src/model/stitchline.js';
import {evaluate,functionTable} from '../src/model/eval.js';
import {analyze,bbox,triNormal,triCount} from '../src/model/geom.js';
import {buildBVH,meshesCross} from '../src/model/bvh.js';
const near=(a,b,tol=1e-10)=>Math.abs(a-b)<tol;
function solids(m,n){
 assert.ok(m.pos.every(Number.isFinite));
 const a=analyze(m);assert.equal(a.components,n);assert.equal(a.watertight,true);
 assert.equal(a.nonManifoldEdges,0);assert.equal(a.boundaryEdges,0);assert.ok(a.volume>0);assert.equal(a.inverted,false);
 for(let t=0;t<triCount(m);t++)assert.ok(Math.hypot(...triNormal(m,t,false))>0,'degenerate triangle '+t);
}
const straight=[[0,0,0],[.4,0,0]],circle=Array.from({length:96},(_,k)=>[.15*Math.cos(k*Math.PI/48),0,.15*Math.sin(k*Math.PI/48)]);
test('straight seam contains closed rounded strands at exact pitch with intentional empty gaps',()=>{
 const m=stitchLine(straight,.02,.011,.001);solids(m,20);assert.equal(triCount(m),5200);
 const verts=132;assert.equal(m.pos.length,20*verts*3);
 let prev=null;
 for(let i=0;i<20;i++){
   const b=bbox({pos:m.pos.slice(i*verts*3,(i+1)*verts*3)});
   assert.ok(near((b.min[0]+b.max[0])/2,.01+i*.02));
   assert.ok(b.min[1]>=-1e-10&&b.max[1]>.003);
   assert.ok(b.min[0]>0&&b.max[0]<.4&&b.size[0]>.012);
   if(prev)assert.ok(b.min[0]-prev.max[0]>.006);prev=b;
 }
});
test('repeat build is byte deterministic; row_gap and lateral are genuine geometry controls',()=>{
 const opts={rows:2,rowGap:.008,lateral:.002,lift:.0016,rise:.0008};
 const a=stitchLine(straight,.02,.011,.001,opts),b=stitchLine(straight,.02,.011,.001,opts);assert.deepEqual(a,b);solids(a,40);
 const h=a.pos.length/2,left=bbox({pos:a.pos.slice(0,h)}),right=bbox({pos:a.pos.slice(h)});
 assert.ok(near((left.min[2]+left.max[2])/2,-.002));assert.ok(near((right.min[2]+right.max[2])/2,.006));
 assert.ok(right.min[2]-left.max[2]>.0059);assert.ok(left.min[1]>.0005);assert.ok(right.min[1]>.0005);
 const v=stitchLine([[0,0,0],[0,.4,0]],.02,.011,.001,{normal:[0,0,1],lift:.0015});
 solids(v,20);assert.ok(bbox(v).min[2]>.00049);
});
test('closed path wraps at uniform arc pitch with no doubled endpoint; per-point normals raise above curved surfaces',()=>{
 const a=stitchLine(circle,.02,.011,.001,{closed:true});solids(a,47);
 assert.deepEqual(a,stitchLine([...circle,circle[0]],.02,.011,.001,{closed:true}));
 const b=stitchLine(circle,.02,.011,.001,{closed:true,normals:circle.map(p=>[p[0],0,p[2]]),lift:.0015,rise:.001});solids(b,47);
 let min=Infinity;for(let i=0;i<b.pos.length;i+=3)min=Math.min(min,Math.hypot(b.pos[i],b.pos[i+2]));assert.ok(min>.1504);
 assert.deepEqual(b,stitchLine(circle,.02,.011,.001,{closed:true,normals:circle.map(p=>[p[0],0,p[2]]),lift:.0015,rise:.001}));
});
test('unsupported curves, undersized gaps or radius, invalid normals and budgets report clean model errors',()=>{
 for(const [s,msg] of [
 ['stitch_line([[0,0,0],[.4,0,0]],.01,.009,.001)','invalid relief dimensions'],
 ['stitch_line([[0,0,0],[.4,0,0]],.02,.011,.003)','invalid relief dimensions'],
 ['stitch_line([[0,0,0],[.4,0,0]],.02,.011,.001,rows=5)','one to four rows'],
 ['stitch_line([[0,0,0],[0,.4,0]],.02,.011,.001)','surface normal points along'],
 ['stitch_line([[0,0,0],[.4,0,0],[.4,0,0]],.02,.011,.001)','duplicate or collapsed'],
 ['stitch_line([[0,0,0],[.4,0,0],[0,0,0]],.02,.011,.001)','reverses direction'],
 ['stitch_line([[0,0,0],[.4,0,0]],.02,.011,.001,normals=[[0,1,0],[0,-1,0]])','normals oppose'],
 ['stitch_line([[0,0,0],[.4,0,0]],.02,.011,.001,closed=true)','three distinct'],
 ['stitch_line([[0,0,0],[100,0,0]],.02,.011,.001)','triangle budget'],
 ['stitch_line([[0,0,0],[.4,0,0]],.02,.011,.001,radial=100)','sampling limits']
 ]){
  const r=evaluate(s,{lint:false});assert.equal(r.ok,false,s);assert.match(r.errors[0].message,new RegExp(msg));
 }
 const a=evaluate('stitch_line([[0,0,0],[.4,0,0]],.02,.011,.001)',{lint:false,maxTris:40});assert.equal(a.ok,false);assert.match(a.errors[0].message,/triangle budget/);
});
test('shared DSL accepts native paths and assigned materials; existing APIs remain available',()=>{
 const names=functionTable().map(f=>f.name);for(const n of ['stitch_line','soft_panel','soft_ring','sculpt_stroke','drape_sheet','sweep','along'])assert.ok(names.includes(n),n);
 const r=evaluate('thread = stitch_line(path([-.21,.14,-.12],[-.095,.14,-.08],[.095,.14,-.08],[.21,.14,-.12],bend=.035),.014,.008,.00105,rise=.0011,lift=.0017,rows=2,row_gap=.009) | mat("cream thread","#e1c7a0",roughness=.75,sheen=.35)',{lint:false});
 assert.equal(r.ok,true,JSON.stringify(r.errors));
 const m=r.parts[0].mesh;solids(m,62);assert.ok(m.mat.every(i=>i>0));assert.equal(r.materials[m.mat[0]].name,'cream thread');
});
test('real leather seat fixture topology and authored thread/body clearance',()=>{
 const s=fs.readFileSync('tools/model-fixtures/stitch-seat.pipe','utf8'),r=evaluate(s,{lint:false});assert.equal(r.ok,true,JSON.stringify(r.errors));
 assert.equal(r.parts.length,4);const [body,...threads]=r.parts;assert.equal(body.name,'seat_pad');solids(body.mesh,1);
 assert.equal(triCount(body.mesh),43312);const tree=buildBVH(body.mesh);
 for(const [i,p] of threads.entries()){
   solids(p.mesh,[254,62,62][i]);assert.equal(meshesCross(tree,buildBVH(p.mesh)),false,p.name);
   assert.ok(bbox(p.mesh).min[1]>.1402);assert.ok(bbox(p.mesh).max[1]<.145);
 }
 assert.equal(r.parts.reduce((n,p)=>n+triCount(p.mesh),0),142592);
});
test('actual native CLI GLB, STL and multi-angle PNG preserve the four-part fixture',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-stitch-test-'));
 const run=(...args)=>{
  const r=spawnSync(process.execPath,['--input-type=module','-e',"import {modelMain} from './tools/model-cli.mjs'; process.exitCode=await modelMain(process.argv.slice(1))",'--',...args],{encoding:'utf8',timeout:90000});
  assert.equal(r.status,0,r.stderr+'\n'+r.stdout);return r.stdout;
 };
 const recipe='tools/model-fixtures/stitch-seat.pipe';
 try{
  const glb=path.join(tmp,'seat.glb'),stl=path.join(tmp,'seat.stl'),png=path.join(tmp,'seat.png');
  run('build',recipe,'--out',glb,'--out',stl,'--textures','128');
  run('view',recipe,'--view','hero,top','--size','640x480','--out',png);
  const b=fs.readFileSync(glb);assert.equal(b.subarray(0,4).toString(),'glTF');
  const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()),names=g.meshes.map(x=>x.name);assert.deepEqual(names,['seat_pad','border_thread','front_thread','rear_thread']);
  const s=fs.readFileSync(stl);assert.equal(s.readUInt32LE(80),142592);assert.equal(s.length,84+142592*50);
  assert.deepEqual([...fs.readFileSync(png).subarray(0,8)],[137,80,78,71,13,10,26,10]);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
