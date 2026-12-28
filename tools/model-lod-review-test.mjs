import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { evaluate, toGLB } from '../src/model/index.js';
import { decimate } from '../src/model/solids.js';
import { buildBVH } from '../src/model/bvh.js';
import { analyze } from '../src/model/geom.js';
import { lodReview, compareProjection, writeLODReview } from './model-lod-review.mjs';
import { COMMANDS, modelMain } from './model-cli.mjs';

const checked=src=>{const r=evaluate(src,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const opts={lods:[.5,.2],samples:48,maskSize:24};
const glbJSON=b=>{const l=new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(12,true);return JSON.parse(new TextDecoder().decode(b.subarray(20,20+l)));};
const source=`assembly sample()
  frame = open_grid(.4,.35,6,5,.012,.02,border=.02)|mat("steel")
  cap = rbox(.2,.15,.08,.012,segs=12)|mat("chrome")|move(.35,0,0)
  label = box(.12,.03,.005)|mat("white tiles")|move(.35,0,.05)
end
object=sample()
`;

test('LOD review uses exact legacy per-part decimation and does not mutate default exports',()=>{
  const r=checked(source),before=toGLB(r,{textureSize:64}),q=lodReview(r,opts).report;
  assert.deepEqual(toGLB(r,{textureSize:64}),before);
  assert.equal(q.source.triangles,r.parts.reduce((s,p)=>s+p.mesh.idx.length/3,0));
  const j=glbJSON(toGLB(r,{textureSize:64,lods:opts.lods}));
  for(const l of q.levels){
    let sum=0;
    for(const row of l.parts){
      const p=r.parts.find(p=>p.name===row.name),direct=decimate(p.mesh,Math.max(8,Math.round(p.mesh.idx.length/3*l.requestedShare)));
      assert.equal(row.actualTriangles,direct.idx.length/3);assert.equal(row.after.genus,analyze(direct).genus);
      const n=j.nodes.find(n=>n.name===row.exportedNode);assert.ok(n);
      assert.ok(j.scenes[0].nodes.includes(j.nodes.indexOf(n)),'LOD root is visible by default in ordinary glTF');
      const mesh=j.meshes[n.mesh],tris=mesh.primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0);
      assert.equal(tris,row.actualTriangles);assert.equal(mesh.primitives.length,row.after.materialPrimitives);
      assert.equal(j.accessors[mesh.primitives[0].attributes.POSITION].count,row.after.exportVertexReferences);
      sum+=tris;
    }
    assert.equal(l.triangles,sum);
  }
  assert.equal(q.totalTriangleReferencesIfAllLevelsVisible,q.source.triangles+q.levels.reduce((n,l)=>n+l.triangles,0));
});

test('tight budget is honest when topology limits grille reduction; holes and names remain measured',()=>{
  const r=checked('grille=open_grid(.4,.35,18,20,.003,.005,border=.009)|mat("steel")');
  const a=lodReview(r,{...opts,lods:[.2],budget:1700,maskSize:80}).report.levels[0],row=a.parts[0];
  assert.equal(row.before.genus,360);assert.equal(row.after.genus,360);assert.equal(row.topologyChanged,false);
  assert.ok(row.actualTriangles>row.requestedTriangles);assert.equal(a.budgetPass,false);
  assert.ok(row.risks.includes('TARGET_MISSED'));
  assert.equal(row.exportedNode,'grille_LOD1');
  assert.ok(row.projections.find(p=>p.axis==='z').union>0);
});

test('axis-grid aperture comparison detects filled holes in actual geometry, not merely same bounds',()=>{
  const a=checked('grille=open_grid(.4,.35,6,5,.012,.02,border=.02)|mat("steel")').parts[0].mesh,
    b=checked('panel=box(.4,.35,.02)|mat("steel")').parts[0].mesh;
  const p=compareProjection(buildBVH(a),buildBVH(b),2,96);
  assert.ok(p.added>p.width*p.height*.45);assert.equal(p.lost,0);assert.ok(p.changedFraction>.45);
  assert.equal(p.after.reduce((s,x)=>s+x,0),p.width*p.height);
  const same=compareProjection(buildBVH(a),buildBVH(a),2,96);assert.equal(same.added,0);assert.equal(same.lost,0);
});

test('physical distances, material area/seam metrics and normal policy loss are explicit',()=>{
  const a=checked('units("mm")\nbody=rbox(420,400,90,30,segs=10)|mat("steel")|paint(front,"oak")|surface_normals(weight="angle",crease=60)');
  const row=lodReview(a,{...opts,lods:[.2],deviation:.000001}).report.levels[0].parts[0];
  assert.equal(row.materials.before.slots.length,2);
  assert.ok(row.materials.before.seamLength_m>0);
  assert.ok(row.materials.before.area_m2>.1&&row.materials.before.area_m2<1);
  assert.ok(row.bounds_m.before.max[0]>.2&&row.bounds_m.before.max[0]<.22);
  assert.ok(row.maxSampledDeviation_m>0&&row.maxSampledDeviation_m<.1);
  assert.ok(row.risks.includes('SAMPLED_DEVIATION_EXCEEDED'));
  assert.equal(row.normalPolicyLost,true);
  assert.ok(row.risks.includes('NORMAL_POLICY_LOST'));
});

test('reports deterministic and bounds/refuses unreasonable requests',()=>{
  const r=checked(source);
  assert.deepEqual(lodReview(r,opts).report,lodReview(r,opts).report);
  for(const bad of [{lods:[.2,.5]},{lods:[.5,.5]},{lods:[1]},{samples:2049},{maskSize:129},{budget:0},{deviation:-1},{limit:13},{only:['nothing']}])assert.throws(()=>lodReview(r,{...opts,...bad}));
  const one=lodReview(r,{...opts,only:['object.frame']}).report;
  assert.equal(one.source.parts,1);
  assert.equal(one.levels[0].parts[0].name,'object.frame');
});

test('CLI is additive and writes actual matched comparison and aperture images only to a new directory',()=>{
  assert.ok(COMMANDS.includes('lod-review'));
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'n0-lod-')),out=path.join(root,'new');
  try {
    const r=checked('grille=open_grid(.25,.2,6,5,.009,.012,border=.014)|mat("steel")');
    const data=writeLODReview(r,{lods:[.4],samples:32,maskSize:32,limit:1,views:['front']},out);
    const l=data.levels[0],files=['report.json',l.comparison.file,l.projectionFiles[0].file];
    assert.equal(l.projectionFiles[0].part,'grille');
    files.forEach(f=>assert.ok(fs.statSync(path.join(out,f)).size>100));
    for(const f of files.slice(1))assert.equal(fs.readFileSync(path.join(out,f)).subarray(1,4).toString(),'PNG');
    assert.throws(()=>writeLODReview(r,{lods:[.4]},out),/already exists/);
  } finally {fs.rmSync(root,{recursive:true,force:true});}
});

test('sanitized dotted LOD names are flagged and the real CLI honors budget/selection',async()=>{
  const r=checked('assembly shape()\n a=box(.2,.3,.03)\nend\nobj=shape()\nobj_a=box(.2,.3,.03)|move(.5,0,0)');
  const data=lodReview(r,{...opts,lods:[.5]}).report;
  assert.deepEqual(data.sanitizedNameCollisions,[{baseName:'obj_a',sourceNames:['obj.a','obj_a']}]);
  const old=console.log,lines=[];try{
    console.log=x=>lines.push(String(x));
    assert.equal(await modelMain(['lod-review','x=box(1,1,1)','--lods','.5','--budget','2','--mask-size','16','--samples','32','--json']),0);
  }finally{console.log=old;}
  const j=JSON.parse(lines.join('\n'));assert.equal(j.schema,'n0ise.model-lod-review.v1');assert.equal(j.levels[0].budgetPass,false);
});
