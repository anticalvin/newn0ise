import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {evaluate,toGLB} from '../src/model/index.js';
import {decodeGeneratedGLB} from './model-lod-pack.mjs';
import {textureReview,mipExtents,reviewTextureFile} from './model-texture-review.mjs';
import {COMMANDS,modelMain} from './model-cli.mjs';

const checked=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const glb=(s,n=64)=>toGLB(checked(s),{textureSize:n,deflate:deflateSync});
function mutateGLB(bytes,fn){
 const {j,bin}=decodeGeneratedGLB(bytes);fn(j);const b=new TextEncoder().encode(JSON.stringify(j)),n=(b.length+3)&~3,
  out=new Uint8Array(28+n+bin.length),d=new DataView(out.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,out.length,true);d.setUint32(12,n,true);d.setUint32(16,0x4e4f534a,true);out.set(b,20);out.fill(0x20,20+b.length,20+n);d.setUint32(20+n,bin.length,true);d.setUint32(24+n,0x004e4942,true);out.set(bin,28+n);return out;
}
const pair='a=box(1,.5,.04)|mat("brushed red","#a43930",look="brushed steel")\nb=box(1,.5,.04)|mat("brushed green","#356c49",look="brushed steel")|move(1.3,0,0)';

test('exact PNG payload duplicates and conservative same-semantic GPU reuse are distinct from encoded bytes',()=>{
 const b=glb(pair),a=textureReview(b),i=a.inventory;
 assert.equal(i.images,6);assert.equal(i.uniqueImagePayloads,4);
 assert.equal(i.activeMaterialBindings,6);assert.equal(i.activeAuthoredResourceGroups,6);assert.equal(i.activeCompatibleResourceGroups,4);
 assert.equal(a.duplicatePayloads.length,2);assert.equal(a.compatibleDuplicateResources.length,2);
 assert.equal(i.estimatedRGBA8BytesAsAuthored,6*mipExtents(64,64).rgba8Bytes);
 assert.equal(i.potentialCompatibleRGBA8Bytes,2*mipExtents(64,64).rgba8Bytes);
 const g=decodeGeneratedGLB(b),direct=g.j.images.map(x=>g.j.bufferViews[x.bufferView].byteLength);
 assert.equal(i.encodedImageBytes,direct.reduce((s,x)=>s+x,0));
 for(const im of a.images){const v=g.j.bufferViews[g.j.images[im.image].bufferView],d=g.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
  assert.equal(im.sha256,createHash('sha256').update(d).digest('hex'));assert.deepEqual([im.width,im.height,im.bitDepth,im.storedChannels],[64,64,8,3]);assert.equal(im.unfilteredSampleBytes,64*64*3);
 }
 assert.deepEqual(textureReview(b),a);
});
test('same encoded bytes with different sampler or transfer/semantic classes are not asserted as compatible GPU duplicates',()=>{
 const b=glb(pair),v=mutateGLB(b,j=>{
  const index=j.materials[1].normalTexture.index;j.samplers.push({...j.samplers[0],wrapS:33071,minFilter:9729});j.textures[index].sampler=1;
 });
 const a=textureReview(v);
 assert.equal(a.inventory.uniqueImagePayloads,4);assert.equal(a.duplicatePayloads.length,2);
 assert.equal(a.compatibleDuplicateResources.length,1);
 assert.ok(a.textureResources.some(r=>r.roleClass==='normal'&&!r.hasMipFilter&&r.estimatedRGBA8Bytes===64*64*4));
 const same=mutateGLB(b,j=>{j.materials[0].pbrMetallicRoughness.baseColorTexture.index=j.materials[0].normalTexture.index;});
 const t=textureReview(same),image=t.images.find(i=>i.transferClasses.includes('sRGB')&&i.transferClasses.includes('linear'));
 assert.ok(image);assert.equal(t.textureResources.filter(r=>r.image===image.image).length,2);
 assert.ok(t.inventory.unboundImageIndices.length>0);
});
test('actual clearcoat channels reuse one image resource, not two texture allocations',()=>{
 const s='x=box(1,.5,.04)|mat("weathered","#54766a",look="fleet paint",weather="scuffs",wear=.5,wear_seed=5,coat=.8)';
 const a=textureReview(glb(s));assert.equal(a.inventory.images,4);assert.equal(a.inventory.activeMaterialBindings,5);
 const coat=a.textureResources.find(r=>r.bindings.some(x=>x.channels==='R clearcoat'));
 assert.ok(coat);assert.ok(coat.bindings.some(x=>x.channels==='G clearcoat roughness'));assert.equal(coat.textureIndices.length,1);
 assert.equal(a.inventory.activeAuthoredResourceGroups,4);
 assert.deepEqual(mipExtents(7,5),{extents:[[7,5],[3,2],[1,1]],texels:42,rgba8Bytes:168});
});
test('actual world transformed UV density scales with units and per-instance transform; target plans are area-weighted',()=>{
 const s='assembly tile()\n a=box(1,.5,.04)|mat("matte","#66777a",pattern="plain",scale=.5)\nend\nnear=tile()\nlarge=tile()|scale(2,2,2)|move(3,0,0)';
 const a=textureReview(glb(s),{sizes:[128,256,512],targetDensity:256});
 const near=a.partMaterials.find(p=>p.part==='near.a'),large=a.partMaterials.find(p=>p.part==='large.a');
 assert.ok(Math.abs(near.uvDensity.p10-2)<1e-6);assert.ok(Math.abs(large.uvDensity.p10-1)<1e-6);
 assert.equal(near.resolutionPlan[0].texels_per_m.p10,256);assert.equal(large.resolutionPlan[0].texels_per_m.p10,128);
 const m=a.materials[0];assert.ok(Math.abs(m.resolutionPlan[0].texels_per_m.fractionMappedAreaAtOrAboveTarget-.2)<1e-6);assert.equal(m.smallestListedAtTargetP10,256);
 const mm=textureReview(glb('units("mm")\nx=box(1000,500,40)|mat("m","#7a9b9a",pattern="plain",scale=500)'));
 assert.ok(Math.abs(mm.materials[0].uvDensity.p10-2)<1e-6);
});
test('actual texture rebake resolution changes density/storage, not mesh counts; patternless textureless assets report zero',()=>{
 const s='a=box(.8,.45,.03)|mat("wood","#9c846b",look="oak",scale=.5)',a=textureReview(glb(s,64)),b=textureReview(glb(s,128));
 assert.equal(b.source.triangleReferences,a.source.triangleReferences);assert.deepEqual(a.materials[0].uvDensity,b.materials[0].uvDensity);
 assert.equal(b.materials[0].actualBindings[0].texels_per_m.p10,a.materials[0].actualBindings[0].texels_per_m.p10*2);
 assert.equal(b.inventory.estimatedRGBA8BytesAsAuthored,mipExtents(128,128).rgba8Bytes*3);
 const r=checked(s),none=textureReview(toGLB(r,{textures:false}));assert.equal(none.inventory.images,0);assert.equal(none.inventory.estimatedRGBA8BytesAsAuthored,0);assert.equal(none.source.triangleReferences,a.source.triangleReferences);
});
test('native bounded file CLI report is deterministic/read-only and refuses overwrite/unsupported inputs',async()=>{
 assert.ok(COMMANDS.includes('texture-review'));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'n0-texture-')),file=path.join(dir,'test.glb'),out=path.join(dir,'report.json'),bytes=glb(pair);
 fs.writeFileSync(file,bytes);const old=console.log,lines=[];
 try {
  for(const o of [{sizes:[63]},{sizes:[128,128]},{sizes:[128,256,512,1024,2048,64]},{targetDensity:-1}])assert.throws(()=>textureReview(bytes,o));
  assert.throws(()=>reviewTextureFile(path.join(dir,'missing.glb')));
  console.log=x=>lines.push(String(x));
  assert.equal(await modelMain(['texture-review',file,'--sizes','128,256','--target-density','256','--out',out,'--json']),0);
  const j=JSON.parse(lines.join('\n')),stored=JSON.parse(fs.readFileSync(out,'utf8'));assert.deepEqual(j,stored);
  assert.deepEqual(fs.readFileSync(file),Buffer.from(bytes));
  lines.length=0;assert.equal(await modelMain(['texture-review',file,'--out',out,'--json']),1);
  assert.deepEqual(JSON.parse(fs.readFileSync(out,'utf8')),stored);
 }finally{console.log=old;fs.rmSync(dir,{recursive:true,force:true});}
});
