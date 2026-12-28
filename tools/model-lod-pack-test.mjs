import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {evaluate,toGLB} from '../src/model/index.js';
import {decodeGeneratedGLB,compactNativeRoots,makeLODPack,writeLODPack} from './model-lod-pack.mjs';
import {COMMANDS,modelMain} from './model-cli.mjs';

const checked=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const hash=x=>createHash('sha256').update(x).digest('hex');
const data=(g,view)=>{const v=g.j.bufferViews[view];return g.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
function accessor(g,i){
 const a=g.j.accessors[i],{bufferView,...props}=a;return {props,bytes:hash(data(g,bufferView))};
}
function material(g,i){
 const m=structuredClone(g.j.materials[i]),walk=o=>{for(const [k,v] of Object.entries(o)){if(k.endsWith('Texture')&&v&&typeof v==='object'&&Object.hasOwn(v,'index')){
  const t=g.j.textures[v.index],img=g.j.images[t.source];o[k]={...v,index:{image:hash(data(g,img.bufferView)),sampler:g.j.samplers[t.sampler],mime:img.mimeType}};
 }else if(v&&typeof v==='object')walk(v);}};walk(m);return m;
}
function payload(g,node){
 const n=g.j.nodes[node],mesh=g.j.meshes[n.mesh];
 return {name:n.name,meshName:mesh.name,primitives:mesh.primitives.map(p=>({mode:p.mode,attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,accessor(g,v)])),indices:accessor(g,p.indices),material:material(g,p.material)}))};
}
const fixture=`
lacquer=material("green lacquer","#415b52",look="fleet paint",weather="chips",wear=.7,wear_atlas=[1.1,.7],wear_zones=[[.15,.7,.2,.18]],grain="y",scale=.25)
metal=material("satin","#a5a6a8",look="brushed steel",anisotropy=.7,anisotropy_angle=25)
assembly plate()
  a=rbox(.8,.5,.04,.01,segs=5)|mat(lacquer)|paint(front,metal)
  b=open_grid(.3,.18,6,5,.008,.009,border=.01)|mat("dark steel")|move(0,0,.03)
end
first=plate()|rot(0,30,0)|move(1,0,0)
second=plate()|scale(-1,1,1)|move(-1,0,0)
`;

test('base bytes are legacy exact; each independent LOD material, texture, normal, position, index and UV payload equals actual combined export',()=>{
 const r=checked(fixture),o={lods:[.5,.2],textures:64,collision:true},old=toGLB(r,{lods:o.lods,textureSize:o.textures,collision:true,deflate:deflateSync}),p=makeLODPack(r,fixture,o),g=decodeGeneratedGLB(old);
 assert.deepEqual(p.files[0].bytes,toGLB(r,{textureSize:64,deflate:deflateSync}),'base is exact standalone export');
 assert.deepEqual(toGLB(r,{lods:o.lods,textureSize:o.textures,collision:true,deflate:deflateSync}),old,'legacy combined export unchanged');
 assert.equal(p.manifest.source.sha256,hash(fixture));
 for(const level of [...p.manifest.levels.slice(1),p.manifest.collision]){
  const f=p.files.find(x=>x.file===level.file),s=decodeGeneratedGLB(f.bytes);assert.equal(level.sha256,hash(f.bytes));
  assert.equal(s.j.scenes[0].nodes.length,level.parts.length);
  for(const row of level.parts){
   const oldNode=g.j.scenes[0].nodes.find(i=>g.j.nodes[i].name===row.nodeName);
   assert.notEqual(oldNode,undefined);assert.deepEqual(payload(s,row.nodeIndex),payload(g,oldNode),row.nodeName);
   const n=s.j.nodes[row.nodeIndex],pr=s.j.meshes[n.mesh].primitives;
   assert.equal(row.triangles,pr.reduce((a,p)=>a+s.j.accessors[p.indices].count/3,0));
   assert.equal(row.materialPrimitives,pr.length);
   for(const m of row.materials){assert.equal(r.materials[m.sourceId].name,m.name);assert.equal(s.j.materials[m.gltfIndex].name,m.name);}
  }
 }
 assert.ok(p.manifest.levels[0].uniqueRenderedVertices<p.manifest.levels[0].renderVertexReferences,'instanced source shares mesh buffers');
});

test('every separate file has only reachable nodes/meshes/accessors/materials/textures and contiguous compact buffer views',()=>{
 const r=checked(fixture),p=makeLODPack(r,fixture,{lods:[.5],textures:64,collision:true});
 for(const file of p.files){
  const g=decodeGeneratedGLB(file.bytes),j=g.j,N=new Set(),M=new Set(),A=new Set(),Mat=new Set(),Tex=new Set(),Img=new Set(),Samp=new Set(),V=new Set();
  const visit=i=>{if(N.has(i))return;N.add(i);const n=j.nodes[i];if(n.mesh!=null)M.add(n.mesh);for(const c of n.children||[])visit(c);};
  for(const i of j.scenes[0].nodes)visit(i);
  for(const i of M)for(const p of j.meshes[i].primitives){for(const a of Object.values(p.attributes))A.add(a);A.add(p.indices);Mat.add(p.material);}
  for(const i of A)V.add(j.accessors[i].bufferView);
  function walk(o){for(const [k,v] of Object.entries(o)){if(k.endsWith('Texture')&&v&&typeof v==='object'&&Object.hasOwn(v,'index'))Tex.add(v.index);else if(v&&typeof v==='object')walk(v);}}
  for(const i of Mat)walk(j.materials[i]);
  for(const i of Tex){Img.add(j.textures[i].source);Samp.add(j.textures[i].sampler);}
  for(const i of Img)V.add(j.images[i].bufferView);
  for(const [set,array] of [[N,j.nodes],[M,j.meshes],[A,j.accessors],[Mat,j.materials],[Tex,j.textures],[Img,j.images],[Samp,j.samplers],[V,j.bufferViews]])assert.equal(set.size,array?.length??0,file.file);
  let offset=0;for(const v of j.bufferViews){assert.equal(v.byteOffset,offset);offset+=(v.byteLength+3)&~3;}
  assert.equal(offset,g.bin.length);
 }
});

test('filtered assembly retains local transforms, mesh instances and source material IDs',()=>{
 const r=checked(fixture),p=makeLODPack(r,fixture,{lods:[.5],only:['first'],hide:['first.b'],textures:64}),base=decodeGeneratedGLB(p.files[0].bytes);
 assert.deepEqual(p.manifest.selection.resolvedParts,['first.a']);
 assert.equal(base.j.nodes[0].name,'first');assert.ok(base.j.nodes[0].matrix);
 assert.equal(base.j.nodes[1].name,'a');assert.equal(base.j.nodes[1].mesh,0);
 assert.deepEqual(p.manifest.levels[0].parts[0].nodePath,['first','a']);
 assert.equal(p.manifest.levels[1].parts[0].nodeName,'first_a_LOD1');
 assert.equal(p.manifest.levels[0].parts[0].materials.length,2);
 for(const m of p.manifest.levels[0].materials)assert.equal(r.materials[m.sourceId].name,m.name);
 assert.equal(p.manifest.collision,null);assert.equal(p.files.length,2);
});

test('explicit collision candidate never appears in a render file and missing hull is disclosed',()=>{
 const s='fn plane(u,v)=[u,0,v]\nflat=surface(plane,8,8)|mat("steel")\nblock=box(1,1,1)|mat("oak")|move(2,0,0)',r=checked(s),p=makeLODPack(r,s,{lods:[.5],textures:0,collision:true});
 assert.deepEqual(p.manifest.collision.missingSourceParts,['flat']);assert.deepEqual(p.manifest.collision.parts.map(x=>x.sourcePart),['block']);
 for(const f of p.files.filter(x=>x.file!=='collision.glb'))assert.ok(!decodeGeneratedGLB(f.bytes).j.nodes.some(n=>n.name.startsWith('UCX_')));
 const only=makeLODPack(r,s,{lods:[.5],textures:0,collision:true,only:['flat']});assert.equal(only.manifest.collision.file,null);assert.deepEqual(only.manifest.collision.missingSourceParts,['flat']);assert.equal(only.files.length,2);
});

test('pack deterministic, bounded, and refuses ambiguous sanitized native names',()=>{
 const s='x=box(1,1,1)|mat("steel")',r=checked(s);
 const a=makeLODPack(r,s,{lods:[.5],textures:0}),b=makeLODPack(r,s,{lods:[.5],textures:0});
 assert.deepEqual(a.manifest,b.manifest);assert.deepEqual(a.files,b.files);
 for(const o of [{lods:[1]},{lods:[.2,.5]},{lods:[.5,.5]},{lods:[.8,.7,.6,.5,.4]},{textures:17},{textures:4096},{only:['unavailable']}])assert.throws(()=>makeLODPack(r,s,o));
 const t='assembly shape()\n a=box(.2,.3,.04)\nend\nobj=shape()\nobj_a=box(.2,.3,.04)|move(.5,0,0)';
 assert.throws(()=>makeLODPack(checked(t),t,{textures:0}),/Ambiguous LOD export name/);
 const g=decodeGeneratedGLB(toGLB(r));assert.throws(()=>compactNativeRoots(g,[]));assert.throws(()=>compactNativeRoots(g,[99]));
});
test('new CLI produces hashes, independent files and rejects overwrite/unsupported options',async()=>{
 assert.ok(COMMANDS.includes('lod-pack'));
 const s='x=box(1,1,1)|mat("steel")',r=checked(s),root=fs.mkdtempSync(path.join(os.tmpdir(),'n0-lod-pack-')),out=path.join(root,'pack');
 const old=console.log,lines=[];
 try {
  console.log=x=>lines.push(String(x));
  assert.equal(await modelMain(['lod-pack',s,'--out',out,'--lods','.5','--textures','0','--collision','--json']),0);
  const m=JSON.parse(lines.join('\n')),stored=JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8'));
  assert.deepEqual(m,stored);assert.deepEqual(fs.readdirSync(out).sort(),['collision.glb','lod0.glb','lod1.glb','manifest.json']);
  for(const f of [...m.levels,m.collision]){const b=fs.readFileSync(path.join(out,f.file));assert.equal(f.sha256,hash(b));assert.equal(f.bytes,b.length);}
  const initial=fs.readFileSync(path.join(out,'manifest.json'));assert.throws(()=>writeLODPack(r,s,{textures:0},out),/already exists/);
  assert.deepEqual(fs.readFileSync(path.join(out,'manifest.json')),initial);
  lines.length=0;assert.equal(await modelMain(['lod-pack',s,'--out',path.join(root,'no'),'--force','--json']),1);
  assert.ok(!fs.existsSync(path.join(root,'no')));
 }finally{console.log=old;fs.rmSync(root,{recursive:true,force:true});}
});
