// Before/after audit regressions: actual scripts, topology/order and material oracles,
// bounded canonical comparison, and matched-frame CPU evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { evaluate } from '../src/model/eval.js';
import { bbox } from '../src/model/geom.js';
import { modelDiff,renderModelComparison,DIFF_MAX_CANONICAL_PART } from './model-diff.mjs';

const run=src=>{const r=evaluate(src,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const panel=(notch=0.77,color='#3c6356',rough=0.32)=>`door = poly([[0,0],[1,0],[1,1],[0.6,${notch}],[0.4,1],[0,1]]) | extrude(0.08) | mat("panel","${color}",roughness=${rough},metallic=0.48)\nframe = rbox(1.1,0.1,0.1,0.018) | move(0.5,-0.1,0) | mat("brushed steel")`;
const onlyChange=d=>{assert.equal(d.changes.length,1);return d.changes[0];};

test('same-size/same-count source geometry edit cannot pass as unchanged',()=>{
  const A=run(panel()),B=run(panel(0.70)),d=modelDiff(A,B),c=onlyChange(d);
  assert.equal(c.name,'door'); assert.equal(c.kind,'modified'); assert.equal(d.summary.unchanged,1);
  assert.deepEqual(c.before.bounds_m,c.after.bounds_m);assert.equal(c.before.triangles,c.after.triangles);assert.equal(c.before.vertices,c.after.vertices);
  assert.equal(c.geometry.positionsChanged,true);assert.equal(c.geometry.indicesChanged,false);assert.equal(c.geometry.orientedTriangleSetChanged,true);
  assert.ok(Math.abs(c.geometry.orderedVertexDelta.max_m-0.07)<1e-10);
  assert.equal(c.material.appearanceDefinitionsChanged,false);assert.equal(c.material.faceAppearanceChanged,false);
  assert.match(d.lines[0],/triangle set changed/);assert.match(d.lines[0],/0.07 m/);
});

test('same mesh material-only edit enumerates nested property changes, without claiming geometry changed',()=>{
  const A=run(panel()),B=run(panel(0.77,'#214e70',0.57)),d=modelDiff(A,B),c=onlyChange(d);
  assert.equal(c.geometry.orderedPayloadChanged,false);assert.equal(c.geometry.orientedTriangleSetChanged,false);
  assert.equal(c.material.appearanceDefinitionsChanged,true);assert.equal(c.material.faceAppearanceChanged,true);
  assert.deepEqual(c.material.definitions[0].fields.map(x=>x.field),['color','roughness']);assert.equal(c.material.definitions[0].fields[1].before,0.32);
  const weather=(seed)=>`a = box(1) | mat("coat", "#346956", look="car paint", coat=0.75, weather="chips", wear=0.3, wear_seed=${seed}, wear_depth=0.0003, scale=0.32)`;
  const w=onlyChange(modelDiff(run(weather(7)),run(weather(19))));
  assert.equal(w.geometry.orderedPayloadChanged,false);
  assert.ok(w.material.definitions.some(x=>x.fields.some(f=>f.field==='pattern.weather.seed')));
});

test('material registry index reorder is not a face assignment or appearance change',()=>{
  const defs1='cream = material("cream","#f2ead1")\nblue = material("blue","#214e70")',defs2='blue = material("blue","#214e70")\ncream = material("cream","#f2ead1")',body='\na = box(1) | mat(cream)\nb = sphere(0.3,16) | move(2,0,0) | mat(blue)';
  const A=run(defs1+body),B=run(defs2+body);
  assert.notEqual(A.parts[0].mesh.mat[0],B.parts[0].mesh.mat[0]);
  const d=modelDiff(A,B);assert.deepEqual(d.lines,[]);assert.equal(d.summary.unchanged,2);
});

test('a face assignment swap with the same two materials and counts is detected',()=>{
  const base='cream = material("cream","#f2ead1")\nblue = material("blue","#214e70")\na = box(1) | mat(cream) | ';
  const c=onlyChange(modelDiff(run(base+'paint(top,blue)'),run(base+'paint(bottom,blue)')));
  assert.equal(c.geometry.orderedPayloadChanged,false);assert.equal(c.material.appearanceDefinitionsChanged,false);assert.equal(c.material.appearanceUsageChanged,false);
  assert.equal(c.material.faceAppearanceChanged,true);
  assert.equal(c.material.assignmentBasis,'ordered faces with identical index buffer');
});

test('canonical oriented triangle comparison tolerates reindex/cyclic/reorder, but detects reversed winding and retessellation',()=>{
  const A=run('a = box(1) | mat("steel")'),p=A.parts[0],m=p.mesh,n=m.pos.length/3,nt=m.idx.length/3;
  const pos=new Float64Array(m.pos.length),idx=new Uint32Array(m.idx.length),mat=new Uint32Array(nt);
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)pos[(n-1-i)*3+k]=m.pos[i*3+k];
  for(let t=0;t<nt;t++){const u=nt-1-t;for(let k=0;k<3;k++)idx[u*3+k]=n-1-m.idx[t*3+(k+1)%3];mat[u]=m.mat[t];}
  const q={pos,idx,mat}, B={...A,parts:[{...p,mesh:q,bbox:bbox(q)}]};
  const equivalent=onlyChange(modelDiff(A,B));
  assert.equal(equivalent.geometry.orderedPayloadChanged,true);assert.equal(equivalent.geometry.orientedTriangleSetChanged,false);assert.equal(equivalent.material.faceAppearanceChanged,false);
  assert.match(equivalent.notes.join(' '),/identical oriented triangles/);
  const bad={...q,idx:q.idx.slice()};[bad.idx[0],bad.idx[1]]=[bad.idx[1],bad.idx[0]];
  const flip=onlyChange(modelDiff(A,{...A,parts:[{...p,mesh:bad,bbox:bbox(bad)}]}));
  assert.equal(flip.geometry.orientedTriangleSetChanged,true);
  const v=new Float64Array([0,0,0, 1,0,0, 1,1,0, 0,1,0]), face1={pos:v,idx:new Uint32Array([0,1,2,0,2,3]),mat:new Uint32Array([0,0])},face2={...face1,idx:new Uint32Array([0,1,3,1,2,3])};
  const two=(mesh)=>({...A,parts:[{name:'plane',mesh,bbox:bbox(mesh)}]});
  const retess=onlyChange(modelDiff(two(face1),two(face2)));
  assert.equal(retess.geometry.positionsChanged,false);assert.equal(retess.geometry.indicesChanged,true);assert.equal(retess.geometry.orientedTriangleSetChanged,true);
});

test('same physical units and unique exact-payload rename hints are conservative',()=>{
  const equal=modelDiff(run('units("mm")\na = box(1000)'),run('units("m")\na = box(1)'));assert.equal(equal.summary.modified,0);assert.equal(equal.summary.unchanged,1);assert.match(equal.lines[0],/units mm → m/);
  const d=modelDiff(run('old_name = box(1)'),run('new_name = box(1)'));
  assert.deepEqual(d.possibleRenames.map(x=>[x.before,x.after]),[['old_name','new_name']]);
  const ambiguous=modelDiff(run('old_a = box(1)\nold_b = box(1)'),run('new_a = box(1)\nnew_b = box(1)'));
  assert.equal(ambiguous.possibleRenames.length,0);assert.equal(ambiguous.summary.added,2);assert.equal(ambiguous.summary.removed,2);
});

test('bounded fallback tells the truth without sorting an oversized triangle payload',()=>{
  const nt=DIFF_MAX_CANONICAL_PART+1, template=run('a = box(1)'),idx=new Uint32Array(nt*3),mat=new Uint32Array(nt);
  for(let i=0;i<nt;i++){idx[i*3+1]=1;idx[i*3+2]=2;}
  const mk=(dx)=>{const mesh={pos:new Float64Array([0,0,0,1,0,0,0,1,dx]),idx,mat};return {...template,parts:[{name:'large',mesh,bbox:bbox(mesh)}]};};
  const c=onlyChange(modelDiff(mk(0),mk(0.1)));
  assert.equal(c.geometry.positionsChanged,true);assert.equal(c.geometry.orientedTriangleSetChanged,null);assert.match(c.geometry.canonicalStatus,/budget/);
  assert.match(c.notes.join(' '),/canonical comparison bounded/);
});

test('union camera preserves movement and size; an identical frame has exactly zero visible differences',()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-diff-render-')),f=path.join(d,'sheet.png');
  try {
    const A=run('a = rbox(1,0.6,0.2,0.03) | mat("steel")'), B=run('a = rbox(1,0.6,0.2,0.03) | mat("steel") | move(0.25,0,0)');
    let p=renderModelComparison(A,A,f,{views:['front'],width:450,height:240,aa:1,mode:'albedo'});assert.equal(p.rows[0].changedPixels,0);assert.equal(p.rows[0].meanAbsChannelDelta,0);
    p=renderModelComparison(A,B,f,{views:['front'],width:450,height:240,aa:1,mode:'albedo'});
    assert.ok(p.rows[0].changedPixels>0);assert.deepEqual(p.rows[0].cameraBefore.target,p.rows[0].cameraAfter.target);assert.equal(p.rows[0].cameraBefore.verticalSpan,p.rows[0].cameraAfter.verticalSpan);assert.equal(p.orthographic,true);
    const b=fs.readFileSync(f);assert.equal(b.readUInt32BE(16),450);assert.equal(b.readUInt32BE(20),240);
    const gone=renderModelComparison(A,run('b = box(0.5)'),f,{views:['hero'],only:['a'],width:450,height:240,aa:1,mode:'albedo'});
    assert.deepEqual(gone.rows[0].partsBefore,['a']);assert.deepEqual(gone.rows[0].partsAfter,[]);assert.equal(gone.rows[0].cameraAfter,null);assert.equal(gone.rows[0].changedPixels,null);assert.equal(gone.rows[0].compared,false);
    assert.throws(()=>renderModelComparison(A,B,f,{mode:'depth'}),/depth/);
  }finally{fs.rmSync(d,{recursive:true,force:true});}
});

test('real CLI retains JSON lines while detailed JSON and comparison output expose exact change evidence',()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-diff-cli-'));fs.writeFileSync(path.join(d,'old.pipe'),panel());fs.writeFileSync(path.join(d,'new.pipe'),panel(0.7,'#214e70',0.57));
  const cli=(...a)=>spawnSync(process.execPath,[fileURLToPath(new URL('./n0.mjs',import.meta.url)),'model','diff',...a],{cwd:d,encoding:'utf8'}),ok=(...a)=>{const r=cli('old.pipe','new.pipe',...a);assert.equal(r.status,0,r.stdout+' '+r.stderr);return JSON.parse(r.stdout);};
  try{
    const legacy=ok('--json');assert.ok(Array.isArray(legacy));assert.ok(legacy[0].startsWith('~ door'));
    const details=ok('--details','--json');assert.deepEqual(details.lines,legacy);assert.equal(details.schema,'n0ise.model-diff.v1');assert.deepEqual(ok('--details','--json'),details);
    const visual=ok('--details','--json','--out','compare.png','--view','hero,top','--size','600x400','--mode','albedo','--aa','1');
    assert.equal(visual.visual.rows.length,2);assert.ok(visual.visual.rows.every(x=>x.changedPixels>0));assert.ok(fs.statSync(path.join(d,'compare.png')).size>500);
    assert.equal(cli('old.pipe','new.pipe','--out','bad.png','--mode','depth').status,1);assert.equal(fs.existsSync(path.join(d,'bad.png')),false);
  }finally{fs.rmSync(d,{recursive:true,force:true});}
});

test('large per-part structured report survives public CLI stdout capture',()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-diff-big-'));
  const scene=c=>Array.from({length:80},(_,n)=>`p${n} = box(0.1) | move(${n*0.2},0,0) | mat("panel","${c}")`).join('\n');
  try{
    fs.writeFileSync(path.join(d,'before.pipe'),scene('#336655'));fs.writeFileSync(path.join(d,'after.pipe'),scene('#775544'));
    const p=spawnSync(process.execPath,[fileURLToPath(new URL('./n0.mjs',import.meta.url)),'model','diff','before.pipe','after.pipe','--details','--json'],{cwd:d,encoding:'utf8',maxBuffer:1024*1024});
    assert.equal(p.status,0,p.stderr);assert.ok(Buffer.byteLength(p.stdout)>65_536);assert.equal(JSON.parse(p.stdout).summary.modified,80);
  }finally{fs.rmSync(d,{recursive:true,force:true});}
});
