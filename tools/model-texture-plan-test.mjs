import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {evaluate,toGLB} from '../src/model/index.js';
import {resolveTexturePlan,TEXTURE_PLAN_SCHEMA} from '../src/model/texture-plan.js';
import {decodeGeneratedGLB,makeLODPack} from './model-lod-pack.mjs';
import {textureReview} from './model-texture-review.mjs';
import {modelMain} from './model-cli.mjs';

const checked=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const plan=(rows)=>({schema:TEXTURE_PLAN_SCHEMA,materials:rows.map(([name,size])=>({name,size}))});
const hash=x=>createHash('sha256').update(x).digest('hex');
const bytes=(g,i)=>{const v=g.j.bufferViews[i];return g.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
const fixture=`
green = material("green atlas","#315e49",look="fleet paint",weather="chips",wear=.7,wear_atlas=[1.1,.7],wear_zones=[[.15,.7,.2,.18]],grain="y",scale=.25,coat=.9)
metal = material("satin trim","#a5a6a8",look="brushed steel",anisotropy=.7,anisotropy_angle=25)
assembly panel()
  a=rbox(.8,.5,.04,.01,segs=5)|mat(green)|paint(front,metal)
  b=box(.12,.08,.03)|mat("rubber insert",look="moulded rubber")|move(.2,0,.05)
end
first=panel()|rot(0,20,0)
second=panel()|scale(-1,1,1)|move(1,0,0)
`;
function geometry(g){return {nodes:g.j.nodes,scenes:g.j.scenes,meshes:g.j.meshes,accessors:g.j.accessors,accessorHashes:g.j.accessors.map(a=>hash(bytes(g,a.bufferView)))}}
function imageHashes(g){return Object.fromEntries(g.j.images.map(x=>[x.name,hash(bytes(g,x.bufferView))]));}

test('unused or explicit same-size plan exports are byte-identical to ordinary full GLB, including LODs',()=>{
 const r=checked(fixture),o={textureSize:64,deflate:deflateSync,lods:[.5],collision:true},a=toGLB(r,o);
 assert.deepEqual(toGLB(r,{...o,texturePlan:null}),a);
 assert.deepEqual(toGLB(r,{...o,texturePlan:plan([['green atlas',64],['rubber insert',64]])}),a);
});
test('mixed sizes change only chosen image pixels; geometry, material semantics, texture references and sampler state remain identical',()=>{
 const r=checked(fixture),o={textureSize:128,deflate:deflateSync},a=decodeGeneratedGLB(toGLB(r,o)),b=decodeGeneratedGLB(toGLB(r,{...o,texturePlan:plan([['green atlas',64],['rubber insert',256]])}));
 assert.deepEqual(geometry(a),geometry(b));
 for(const key of ['materials','textures','samplers','extensionsUsed','images'])assert.deepEqual(a.j[key],b.j[key],key);
 const h0=imageHashes(a),h1=imageHashes(b);
 for(const im of a.j.images){const name=im.name;if(name.startsWith('green atlas ')||name.startsWith('rubber insert '))assert.notEqual(h0[name],h1[name]);else assert.equal(h0[name],h1[name],name);}
 const g=textureReview(toGLB(r,{...o,texturePlan:plan([['green atlas',64],['rubber insert',256]])}));
 assert.deepEqual([...new Set(g.images.filter(x=>x.name.startsWith('green atlas ')).map(x=>x.width))],[64]);
 assert.equal(g.images.filter(x=>x.name.startsWith('green atlas ')).length,4);
 assert.deepEqual([...new Set(g.images.filter(x=>x.name.startsWith('rubber insert ')).map(x=>x.width))],[256]);
 assert.deepEqual([...new Set(g.images.filter(x=>x.name.startsWith('satin trim ')).map(x=>x.width))],[128]);
 const atlas=g.textureResources.filter(x=>x.imageName.startsWith('green atlas '));
 assert.ok(atlas.every(x=>x.sampler.wrapS===33071&&x.sampler.wrapT===33071));
 assert.ok(atlas.some(x=>x.bindings.length===2&&x.bindings.some(b=>b.channels==='R clearcoat')));
 assert.ok(b.j.meshes.some(m=>m.primitives.some(p=>p.attributes.TANGENT!=null)));
});
test('used exact material names, malformed plans, duplicate entries and disabled/invalid base are rejected before baking',()=>{
 const r=checked('unused=material("not placed","#ccbbaa",pattern="grain")\nx=box(1,1,.04)|mat("oak")\ny=box(.2,.1,.04)|mat("steel")|move(2,0,0)');
 for(const p of [plan([]),plan([['oak',48]]),plan([['oak',2049]]),plan([['oak',128.5]]),plan([['Oak',128]]),plan([['not placed',128]]),plan([['steel',128]]),plan([['oak',64],['oak',128]]),{schema:'wrong',materials:[{name:'oak',size:64}]},{schema:TEXTURE_PLAN_SCHEMA,materials:[{name:'oak',size:64,extra:true}]}])assert.throws(()=>toGLB(r,{textureSize:64,texturePlan:p}));
 assert.throws(()=>toGLB(r,{textures:false,texturePlan:plan([['oak',64]])}),/disabled/);
 assert.throws(()=>toGLB(r,{textureSize:63,texturePlan:plan([['oak',64]])}),/base size/);
 const q=resolveTexturePlan(r,plan([['oak',64]]),{baseSize:512});
 assert.deepEqual(q.entries,[{name:'oak',size:64}]);
 const duplicated={...r,materials:[...r.materials,{...r.materials.find(x=>x.name==='oak')}]};
 assert.throws(()=>resolveTexturePlan(duplicated,plan([['oak',64]])),/Ambiguous/);
});
test('conservative total map-texel cap validates the whole selected plan including base sizes',()=>{
 const s=Array.from({length:7},(_,i)=>'p'+i+'=box(.2,.2,.02)|mat("m'+i+'","#456789",pattern="grain")|move('+i+',0,0)').join('\n'),r=checked(s);
 assert.throws(()=>resolveTexturePlan(r,plan([['m0',2048]]),{baseSize:2048}),/80-million/);
 const lower=resolveTexturePlan(r,plan(Array.from({length:7},(_,i)=>['m'+i,256])),{baseSize:2048});
 assert.equal(lower.mapTexels,7*3*256*256);
});
test('lod-pack uses the same plan for every isolated file and refuses overrides outside the export selection',()=>{
 const r=checked(fixture),p=plan([['rubber insert',256]]),o={lods:[.5],textures:64,texturePlan:p,collision:true},a=makeLODPack(r,fixture,o);
 assert.deepEqual(a.manifest.settings.texturePlan,p);
 for(const f of a.files){
   const review=textureReview(f.bytes);
   assert.ok(review.images.filter(x=>x.name.startsWith('rubber insert ')).every(x=>x.width===256));
   assert.ok(review.images.filter(x=>!x.name.startsWith('rubber insert ')).every(x=>x.width===64));
 }
 assert.throws(()=>makeLODPack(r,fixture,{...o,only:['first.a']}),/not used/);
});
test('real CLI uses explicit JSON plan for GLB only, validates before writing, preserves normal build output',async()=>{
 const s='x=box(1,1,.04)|mat("oak")',root=fs.mkdtempSync(path.join(os.tmpdir(),'n0-texture-plan-')),file=path.join(root,'plan.json'),out=path.join(root,'out.glb'),raw=path.join(root,'raw.glb'),bad=path.join(root,'bad.glb'),stl=path.join(root,'bad.stl');
 fs.writeFileSync(file,JSON.stringify(plan([['oak',256]])));const old=console.log,lines=[];
 try{
   console.log=x=>lines.push(String(x));
   assert.equal(await modelMain(['build',s,'--texture-plan',file,'--textures','64','--out',out,'--json']),0);
   const data=JSON.parse(lines.join('\n'));assert.equal(data.texturePlan.materials[0].size,256);
   assert.ok(textureReview(fs.readFileSync(out)).images.every(x=>x.width===256));
   lines.length=0;assert.equal(await modelMain(['build',s,'--textures','64','--out',raw,'--json']),0);
   assert.ok(textureReview(fs.readFileSync(raw)).images.every(x=>x.width===64));assert.equal(JSON.parse(lines.join('\n')).texturePlan,undefined);
   lines.length=0;assert.equal(await modelMain(['build',s,'--texture-plan',file,'--textures','0','--out',bad,'--json']),1);assert.ok(!fs.existsSync(bad));
   lines.length=0;assert.equal(await modelMain(['build',s,'--texture-plan',file,'--out',stl,'--json']),1);assert.ok(!fs.existsSync(stl));
   fs.writeFileSync(file,JSON.stringify(plan([['mistake',64]])));
   lines.length=0;assert.equal(await modelMain(['build',s,'--texture-plan',file,'--out',bad,'--json']),1);assert.ok(!fs.existsSync(bad));
 }finally{console.log=old;fs.rmSync(root,{recursive:true,force:true});}
});
