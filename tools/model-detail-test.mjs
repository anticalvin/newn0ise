import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluate, functionTable } from '../src/model/eval.js';
import { analyze, triCount, triNormal, bbox } from '../src/model/geom.js';
import { sculptStroke, drapeSheet } from '../src/model/sculptdetail.js';
import { buildBVH, closestDist } from '../src/model/bvh.js';
const build = (recipe, opts={}) => {
  const r = evaluate(recipe, { lint:false, ...opts });
  assert.equal(r.ok, true, JSON.stringify(r.errors)); return r.parts[0].mesh;
};
const panel = 'panel = box(.8,.7,.016) | mat("dark steel")';
const groove = ' | sculpt_stroke([[-.3,0,.008],[0,0,.008],[.3,0,.008]],.04,-.004,profile="crease",facing=[0,0,1])';
const sim = 'drape_sheet(1.5,1.4,.86,nx=32,nz=32,steps=180,margin=.008,spheres=[[0,.3,0,.3]])';
function xyz(m) { return Array.from({length:m.pos.length/3},(_,i)=>Array.from(m.pos.slice(i*3,i*3+3))); }
function good(m, closed) {
  assert.ok(m.pos.every(Number.isFinite));
  const a = analyze(m); assert.equal(a.nonManifoldEdges,0); assert.equal(a.components,1); assert.equal(a.watertight,closed);
  for(let t=0;t<triCount(m);t++) assert.ok(Math.hypot(...triNormal(m,t,false)) > 0,'collapsed face '+t);
  if(closed) assert.ok(a.volume>0);
}
test('adaptive sculpt makes signed geometry on a coarse closed thin plate, leaves the back and distant front untouched', () => {
  const base=build(panel), m=build(panel+groove);
  assert.equal(triCount(base),12); assert.ok(triCount(m)>100 && triCount(m)<12000,triCount(m));
  good(m,true);
  const vs=xyz(m), near=vs.filter(([x,y,z]) => Math.abs(x)<.25 && Math.abs(y)<.004 && z>0);
  assert.ok(near.length>20); assert.ok(Math.min(...near.map(p=>p[2])) <= .00401); // actual 4mm recess
  assert.ok(vs.some(([x,y,z]) => Math.abs(x)<.25 && Math.abs(y)>.02 && Math.abs(y)<.035 && z>.0084)); // rolled shoulders
  assert.ok(vs.filter(([x,y,z])=>z<0).every(p=>p[2]===-.008));
  const far=vs.filter(([x,y,z])=>z>=0 && Math.abs(y)>.06);
  assert.ok(far.length>10); assert.ok(far.every(p=>p[2]===.008 || Math.abs(p[0])===.4 || Math.abs(p[1])===.35));
  assert.deepEqual([...new Set(m.mat)],[1]); // materials survive subdivision
  for (let k=0;k<base.pos.length;k++) assert.equal(m.pos[k],base.pos[k]); // original corners untouched
});
test('deterministic repeated brush points, positive bead, point stamp, and zero-strength exact no-op', () => {
  const base=build(panel), pts=[[-.2,0,.008],[0,0,.008],[0,0,.008],[.2,0,.008]];
  const a=sculptStroke(base,pts,.06,.006,{facing:[0,0,1]}), b=sculptStroke(base,pts,.06,.006,{facing:[0,0,1]});
  assert.deepEqual(a,b); good(a,true); assert.ok(bbox(a).max[2] >= .01399);
  const stamp=sculptStroke(base,[[0,.1,.008]],.06,-.004,{facing:[0,0,1]});
  good(stamp,true); assert.ok(xyz(stamp).some(([x,y,z])=>Math.abs(x)<.015 && Math.abs(y-.1)<.015 && z>.003 && z<.005));
  assert.equal(sculptStroke(base,pts,.06,0),base);
});
test('local refinement saves work relative to global refine and rejects bad/deep/off-surface/budget inputs', () => {
  const a=build('box(1,.8,.06) | sculpt_stroke([[0,0,.03]], .035,.006,facing=[0,0,1])');
  const b=build('box(1,.8,.06) | refine(.00875,even=false)');
  assert.ok(triCount(a)*5 < triCount(b), triCount(a)+' vs '+triCount(b));
  for(const [suffix, match] of [
    ['[[20,0,0]],.04,.01','no surface'],
    ['[[0,0,.008]],.04,.03','half the radius'],
    ['[[0,0,.008]],.04,.01,spacing=.03','spacing'],
    ['[[0,0]],.04,.01','points']
  ]){
    const r=evaluate(panel+' | sculpt_stroke('+suffix+')',{lint:false});
    assert.equal(r.ok,false); assert.match(r.errors[0].message,new RegExp(match));
  }
  const wrongSide=evaluate('box(.8,.7,.2) | sculpt_stroke([[0,0,.1]],.04,.01,facing=[0,0,-1])',{lint:false});
  assert.equal(wrongSide.ok,false); assert.match(wrongSide.errors[0].message,/no surface/);
  const deep=evaluate('box(.8,.7,.004) | sculpt_stroke([[0,0,.002]], .04,-.008,facing=[0,0,1])',{lint:false});
  assert.equal(deep.ok,false); assert.match(deep.errors[0].message,/opposite surface/);
  const budget=evaluate(panel+groove,{maxTris:120,lint:false});
  assert.equal(budget.ok,false); assert.match(budget.errors[0].message,/triangle budget/);
});
test('cloth solver drop is real, reproducible, soft drape with floor and continuous sphere clearance', () => {
  const m=build(sim), m2=build(sim);
  assert.deepEqual(m,m2); good(m,false); assert.equal(triCount(m),2048);
  assert.ok(bbox(m).min[1]>=.007999); assert.ok(bbox(m).max[1]>.59 && bbox(m).max[1]<.86);
  assert.ok(closestDist(buildBVH(m),[0,.3,0])>.3);
  const thick=build(sim+' | solidify(.002) | mat("linen")');
  good(thick,true); assert.ok(closestDist(buildBVH(thick),[0,.3,0])>.3);
  assert.ok(bbox(thick).min[1]>.006);
});
test('pinned boundary stays at source, real free vertices sag; floor-only settle and units agree', () => {
  const pinned=build(sim.slice(0,-1)+',pin="west")');
  const p=xyz(pinned); for(let j=0;j<=32;j++){
    const row=p[j*33]; assert.ok(Math.abs(row[0]+.75)<1e-5 && Math.abs(row[1]-.86)<1e-5);
  }
  assert.ok(p.some((q,i)=>i%33>0 && q[1]<.3));
  const floor=build('drape_sheet(.8,.8,.5,nx=12,nz=12,steps=180,margin=.005)');
  assert.ok(xyz(floor).every(q=>Math.abs(q[1]-.005)<.00001));
  const meters=build('drape_sheet(.8,.8,.5,nx=12,nz=12,steps=60,margin=.005,pin="north")');
  const mm=build('units("mm")\ndrape_sheet(800,800,500,nx=12,nz=12,steps=60,margin=5,pin="north")');
  for(let i=0;i<meters.pos.length;i++) assert.ok(Math.abs(meters.pos[i]-mm.pos[i]/1000)<1e-5);
});
test('cloth refuses node-only sphere success, invalid support, excessive grid and invalid dimensions', () => {
  for(const [args,match] of [
    ['1.5,1.4,.86,nx=20,nz=20,steps=180,spheres=[[0,.3,0,.3]]','triangle passes through'],
    ['1,1,.5,spheres=[[0,.2,0,.4]]','crossing the floor'],
    ['1,1,1,spheres=[[0,.3,0,.3],[.4,.3,0,.3]]','may not overlap'],
    ['1,1,.5,nx=80,nz=80','4,225 nodes'],
    ['1,1,.5,pin="oops"','pin is'],
    ['0,1,.5','positive width']
  ]) {
    const r=evaluate('drape_sheet('+args+')',{lint:false});
    assert.equal(r.ok,false); assert.match(r.errors[0].message,new RegExp(match));
  }
});
test('smoothed high-detail cloth fixture still clears the sphere and floor and is closed', () => {
  const f=fs.readFileSync(new URL('./model-fixtures/surface-detail.pipe',import.meta.url),'utf8');
  const r=evaluate(f,{lint:false}); assert.equal(r.ok,true,JSON.stringify(r.errors));
  const m=r.parts.find(p=>p.name==='drape').mesh; good(m,true);
  assert.equal(triCount(m),37632);
  assert.ok(closestDist(buildBVH(m),[.72,.3,0])>.3059);
  assert.ok(bbox(m).min[1]>.00699);
});
test('shared evaluator table advertises both operations and headless CLI emits GLB, STL and a CPU PNG', () => {
  assert.ok(functionTable().some(f=>f.name==='sculpt_stroke' && f.pipe));
  assert.ok(functionTable().some(f=>f.name==='drape_sheet' && !f.pipe));
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-detail-test-'));
  const run=(...args)=>{
    const result=spawnSync(process.execPath,['--input-type=module','-e',"import {modelMain} from './tools/model-cli.mjs'; process.exitCode=await modelMain(process.argv.slice(1))",'--',...args],{encoding:'utf8',timeout:60000});
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout);return result.stdout;
  };
  try{
    const glb=path.join(tmp,'sample.glb'), stl=path.join(tmp,'sample.stl'), png=path.join(tmp,'sample.png');
    const recipe='tools/model-fixtures/surface-detail.pipe';
    run('build',recipe,'--out',glb,'--out',stl,'--textures','128');
    run('view',recipe,'--view','hero','--size','640x480','--out',png);
    assert.equal(fs.readFileSync(glb).subarray(0,4).toString(),'glTF');
    const bytes=fs.readFileSync(stl); const tris=bytes.readUInt32LE(80); assert.ok(tris>10000); assert.equal(bytes.length,84+tris*50);
    assert.deepEqual([...fs.readFileSync(png).subarray(0,8)],[137,80,78,71,13,10,26,10]);
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
