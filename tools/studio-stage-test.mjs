import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {deflateSync} from 'node:zlib';
import {spawnFixtureCli} from './cli-test-fixture.mjs';
import {coreAssets,stage} from './model-stage.mjs';
import {toGLB} from '../src/model/export.js';
import {traceModel} from './model-trace.mjs';
import {surface,readPack} from './studio-material.mjs';
import {encodePNG} from '../src/model/png.js';
import {readPNG} from './film/env.mjs';

function temp(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-stage-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return name=>path.join(dir,name);
}
function cli(...args){
  const p=spawnFixtureCli('n0.mjs',args,{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr+p.stdout);
  return JSON.parse(p.stdout);
}
const fixture=()=>Buffer.from(encodePNG(Uint8Array.from([255,255,255,20,10,15,10,20,55,44,200,80]),2,2,deflateSync));
const gltf=data=>JSON.parse(Buffer.from(data).subarray(20,20+Buffer.from(data).readUInt32LE(12)).toString());
test('Studio maps preserve packed data, tile and override relief independently',()=>{
  const b=fixture(),m=surface(b,{size:64,tile:true,roughMap:b,metalMap:b,relief:0});
  assert.deepEqual([...m.normal.slice(0,3)],[128,128,255]);
  assert.equal(m.orm[1],m.orm[2]);
  for(let row=0;row<64;row++){
    const i=row*64*3;
    assert.deepEqual(m.color.slice(i,i+3),m.color.slice(i+189,i+192));
  }
  assert.throws(()=>surface(b,{size:10240}));
  assert.throws(()=>surface(b,{roughness:-1}));
});
test('fixture Studio CLI → pack → instanced GLB and rendered transparent PNG',t=>{
  const f=temp(t);
  fs.writeFileSync(f('source.png'),fixture());
  assert.equal(cli('studio','texture',f('source.png'),'--size','64','--out',f('pack'),'--metal','0.8').size,64);
  assert.equal(readPack(f('pack')).orm[2],204);
  const script='panel = box(1,1,1) | mat("paint","#ffff00")';
  fs.writeFileSync(f('set.json'),JSON.stringify({assets:[{name:'wall',model:script,materials:{paint:'pack'},instances:[{at:[2,0,0]},{at:[-2,0,0]}]}]}));
  const report=cli('model','stage',f('set.json'),'--out',f('scene.glb'),'--json');
  assert.equal(report.instances,2);
  assert.equal(report.placedTriangles,24);
  const g=gltf(fs.readFileSync(f('scene.glb')));
  assert.equal(g.meshes.length,1);
  assert.equal(g.images.length,3);
  assert.equal(g.scenes[0].nodes.length,2);
  assert.equal(g.materials[0].occlusionTexture.index,g.materials[0].pbrMetallicRoughness.metallicRoughnessTexture.index);
  cli('model','trace',script,'--surface',f('pack'),'--out',f('proof.png'),'--size','96','--samples','3','--transparent','--json');
  const im=readPNG(fs.readFileSync(f('proof.png')));
  assert.equal(im.rgba[3],0);
  assert.equal(im.rgba[4*(48*96+48)+3],255);
});
test('Core packed kit transfers vertex colours, native LOD and lighting into a stage',async t=>{
  const f=temp(t), [bench]=coreAssets('01-forest-slat-bench');
  assert.ok(bench.triangles>0);
  const doc={assets:[{name:'park',model:bench.model,lod:'far'}],lights:[{at:[0,1,1],power:4}]};
  fs.writeFileSync(f('bench.json'),JSON.stringify(doc));
  const {result,triangles}=await stage(f('bench.json'));
  assert.equal(triangles,bench.farTriangles);
  const g=gltf(toGLB(result));
  assert.equal(typeof g.meshes[0].primitives[0].attributes.COLOR_0,'number');
  const snap=()=>traceModel(result,{width:96,samples:2,light:'Dusk'}).png;
  const lit=snap();result.lights=[];assert.notDeepEqual(lit,snap());
});
test('reject invalid transforms and missing material selectors',async t=>{
  const f=temp(t);
  for(const opt of [{at:[0]},{scale:-1},{materials:{absent:'pack'}}]){
    fs.writeFileSync(f('bad.json'),JSON.stringify({assets:[{name:'one',model:'box(1,2,3)',...opt}]}));
    await assert.rejects(stage(f('bad.json')),/three numbers|positive|Unknown material/);
  }
});
