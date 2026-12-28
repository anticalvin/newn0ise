import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync,inflateSync} from 'node:zlib';
import * as THREE from 'three';
import {evaluate,toGLB} from '../src/model/index.js';
import {bake,coatMicroNormal} from '../src/model/surfaces.js';
import {buildGroup,mapsFor} from '../src/model/three.js';
import {photo,createPhotoRegionRenderer} from '../src/model/photo.js';
import {inspectionReport} from '../src/model/inspection.js';
import {TEXTURE_PLAN_SCHEMA,resolveTexturePlan} from '../src/model/texture-plan.js';
import {decodeGeneratedGLB,makeLODPack} from './model-lod-pack.mjs';
import {textureReview} from './model-texture-review.mjs';
const checked=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const source=(o='')=>'part=rbox(.22,.15,.012,.004,segs=5)|mat("lacquer","#96815c",pattern="wood",color2="#6b4b31",scale=.24,bump=.00001,roughness=.42,coat=1,coat_rough=.035'+(o?','+o:'')+')';
const micro='coat_micro=[48,40],coat_micro_depth=.00018,coat_micro_seed=7';
const plan=size=>({schema:TEXTURE_PLAN_SCHEMA,materials:[{name:'lacquer',size}]});
const deflate=deflateSync;
const delta=(a,b)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length;
function pixels(g,ref){
  const im=g.j.images[g.j.textures[ref.index].source],v=g.j.bufferViews[im.bufferView],png=g.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),d=new DataView(png.buffer,png.byteOffset,png.byteLength);
  const width=d.getUint32(16),height=d.getUint32(20),chunks=[];
  for(let i=8;i<png.length;){const n=d.getUint32(i),kind=new TextDecoder().decode(png.subarray(i+4,i+8));if(kind==='IDAT')chunks.push(png.subarray(i+8,i+8+n));i+=n+12;}
  const raw=inflateSync(Buffer.concat(chunks)),rgb=new Uint8Array(width*height*3);
  for(let y=0;y<height;y++){assert.equal(raw[y*(width*3+1)],0);rgb.set(raw.subarray(y*(width*3+1)+1,(y+1)*(width*3+1)),y*width*3);}
  return rgb;
}
test('zero micro depth leaves patterned and textureless clearcoat bytes unchanged',()=>{
  const a=checked(source()),b=checked(source('coat_micro=[48,40],coat_micro_depth=0,coat_micro_seed=7'));
  assert.deepEqual(a.materials,b.materials);
  assert.deepEqual(toGLB(a,{textureSize:64,deflate}),toGLB(b,{textureSize:64,deflate}));
  const f=o=>'part=box(.22,.15,.012)|mat("lacquer","#96815c",coat=1'+(o?','+o:'')+')';
  assert.deepEqual(toGLB(checked(f()),{deflate}),toGLB(checked(f('coat_micro=[48,40],coat_micro_depth=0')),{deflate}));
});
test('strict bounded relief, grid, units, clearcoat and texture density validation',()=>{
  for(const v of ['coat_micro=[1,1],coat_micro_depth=.00001','coat_micro=[0,20],coat_micro_depth=.00001','coat_micro=[129,20],coat_micro_depth=.00001','coat_micro=[2.5,20],coat_micro_depth=.00001','coat_micro=[5],coat_micro_depth=.00001','coat_micro=[20,20]','coat_micro_depth=.00001','coat_micro_seed=7','coat_micro=[48,40],coat_micro_depth=-.00001','coat_micro=[48,40],coat_micro_depth=.002','coat_micro=[48,40],coat_micro_depth=.00018,coat_micro_seed=.5','coat_micro=[48,40],coat_micro_depth=.00018,coat_micro_seed=2147483648','coat_micro=[48,40],coat_micro_depth=.00018,grain="q"'])assert.equal(evaluate(source(v)).ok,false,v);
  assert.equal(evaluate('part=box(1,1,.1)|mat("m","#fff",coat_micro=[16,16],coat_micro_depth=.00001)').ok,false);
  const m=checked('units("mm")\n'+source(micro).replaceAll('.22','220').replaceAll('.15','150').replace('.012','12').replace('.004','4').replace('scale=.24','scale=240').replace('=.00018','=0.18')).materials[1];
  assert.ok(Math.abs(m.pattern.coatMicro.depth-.00018)<1e-12);
  const r=checked(source(micro));assert.throws(()=>bake(r.materials[1],128),/192 texture pixels/);
  assert.throws(()=>toGLB(r,{textureSize:128,deflate}),/192 texture pixels/);
  assert.ok(!decodeGeneratedGLB(toGLB(r,{textures:false,deflate})).j.images);
});
test('deterministic periodic gradient, independent layer, slope and tiny footprint limits',()=>{
  const r=checked(source(micro)),p=r.materials[1].pattern;
  for(const u of [-.99,-.25,0,.0147,.55,.9999])for(const v of [-.4,0,.363,1]) {
    const a=coatMicroNormal(p,u,v),b=coatMicroNormal(p,u+1,v-1);
    assert.ok(Math.abs(Math.hypot(...a)-1)<1e-12);assert.ok(Math.hypot(...a.map((x,i)=>x-b[i]))<1e-10);
    assert.ok(a[2]>.95);assert.deepEqual(coatMicroNormal(p,u,v,[1,1]).map(x=>x===0?0:x),[0,0,1]);
  }
  const a=bake(checked(source()).materials[1],256),b=bake(r.materials[1],256),c=bake(checked(source(micro.replace('=7','=8'))).materials[1],256);
  for(const k of ['color','orm','normal']){assert.deepEqual(a[k],b[k]);assert.deepEqual(a[k],c[k]);}
  assert.ok(delta(b.coatNormal,c.coatNormal)>1);assert.deepEqual(bake(r.materials[1],256).coatNormal,b.coatNormal);
});
test('actual GLB and native Three encode the same independent linear micro map',()=>{
  const r=checked(source(micro)),m=r.materials[1],b=bake(m,256),g=decodeGeneratedGLB(toGLB(r,{textureSize:256,deflate})),mat=g.j.materials[0],c=mat.extensions.KHR_materials_clearcoat;
  assert.ok(c.clearcoatNormalTexture);assert.ok(mat.normalTexture);assert.notEqual(c.clearcoatNormalTexture.index,mat.normalTexture.index);
  assert.deepEqual(pixels(g,c.clearcoatNormalTexture),b.coatNormal);assert.deepEqual(pixels(g,mat.normalTexture),b.normal);
  const mesh=buildGroup(THREE,r,{textureSize:256,edges:false}).children[0],tex=mesh.material.clearcoatNormalMap;assert.ok(tex);
  assert.equal(tex.colorSpace,THREE.NoColorSpace);assert.equal(tex.wrapS,THREE.RepeatWrapping);assert.equal(tex.wrapT,THREE.RepeatWrapping);
  const dense=new Uint8Array(256*256*3);for(let y=0;y<256;y++)for(let x=0;x<256;x++)for(let k=0;k<3;k++)dense[3*(y*256+x)+k]=tex.image.data[4*((255-y)*256+x)+k];
  assert.deepEqual(dense,b.coatNormal);assert.notEqual(mesh.material.normalMap,tex);
  const plain=checked('part=box(.22,.15,.012)|mat("m","#c56546",coat=.8,coat_micro=[24,24],coat_micro_depth=.00005)');
  const j=decodeGeneratedGLB(toGLB(plain,{textureSize:128,deflate})).j;
  assert.ok(j.materials[0].extensions.KHR_materials_clearcoat.clearcoatNormalTexture);assert.equal(j.materials[0].normalTexture,undefined);
});
test('weather atlas / anisotropy composition keeps base and coat wear map bytes',()=>{
  const w='weather="scuffs",wear=.5,wear_seed=17,wear_atlas=[.3,.2],wear_zones=[[.2,.5,.15,.15]],grain="y",anisotropy=.7,anisotropy_angle=35';
  const a=checked(source(w)),r=checked(source(w+','+micro)),b=bake(r.materials[1],256),plain=bake(a.materials[1],256);
  for(const k of ['color','orm','normal','coat'])assert.deepEqual(b[k],plain[k]);
  const g=decodeGeneratedGLB(toGLB(r,{textureSize:256,deflate})),m=g.j.materials[0],c=m.extensions.KHR_materials_clearcoat;
  assert.ok(m.extensions.KHR_materials_anisotropy);
  assert.deepEqual(c.clearcoatTexture,c.clearcoatRoughnessTexture);
  assert.equal(g.j.textures[c.clearcoatNormalTexture.index].sampler,1);
  assert.deepEqual(pixels(g,c.clearcoatNormalTexture),b.coatNormal);
  const t=mapsFor(THREE,r.materials[1],256);assert.equal(t.coatNormal.wrapS,THREE.ClampToEdgeWrapping);
  const i=inspectionReport(r,{textureSize:256}).parts[0].materials[0].coat_micro;
  assert.deepEqual(i.cells,[48,40]);assert.deepEqual(i.pitch_m,[.3/48,.2/40]);assert.equal(i.minimum_bake_size,192);
});
test('CPU lit photo alters only the coat, keeps base diagnostic channels exact, deterministic tiled rendering',()=>{
  const a=checked(source()),b=checked(source(micro)),o={width:256,height:192,aa:1,orthographic:true,target:[0,0,.006],span:.12,az:26,el:13,floor:false};
  const aa=photo(a,o).rgb,bb=photo(b,o).rgb;assert.ok(delta(aa,bb)>.01);
  for(const mode of ['albedo','roughness','metallic','normal','uv','depth']) assert.deepEqual(photo(a,{...o,mode}).rgb,photo(b,{...o,mode}).rgb,mode);
  const fn=createPhotoRegionRenderer(b,o),tile1=fn({x:0,y:0,width:128,height:192}).rgb,tile2=fn({x:128,y:0,width:128,height:192}).rgb,join=new Uint8Array(bb.length);
  for(let y=0;y<192;y++){join.set(tile1.subarray(y*384,(y+1)*384),y*768);join.set(tile2.subarray(y*384,(y+1)*384),y*768+384);}
  assert.deepEqual(join,bb);
});
test('plan and independent LOD exports account for new map; preserve material channel binding',()=>{
  const r=checked(source(micro));
  const a=resolveTexturePlan(r,plan(256),{baseSize:512});assert.equal(a.mapTexels,4*256*256);
  assert.throws(()=>resolveTexturePlan(r,plan(128),{baseSize:512}),/192 texture pixels/);
  const p=makeLODPack(r,source(micro),{lods:[.5],textures:512,texturePlan:plan(256)});
  assert.equal(p.manifest.settings.estimatedPlanMapTexels,4*256*256);
  for(const {file:name,bytes} of p.files){if(!name.endsWith('.glb'))continue;const g=decodeGeneratedGLB(bytes),c=g.j.materials[0].extensions.KHR_materials_clearcoat;assert.ok(c.clearcoatNormalTexture);assert.deepEqual(pixels(g,c.clearcoatNormalTexture),bake(r.materials[1],256).coatNormal);}
  const review=textureReview(toGLB(r,{textureSize:512,deflate,texturePlan:plan(256)}));const cap=review.textureResources.find(x=>x.bindings.some(b=>b.channels==='RGB clearcoat tangent normal'));assert.ok(cap);assert.equal(cap.sampler.wrapS,10497);
  const many=checked(Array.from({length:4},(_,i)=>'p'+i+'=box(.22,.14,.01)|move('+i+',0,0)|mat("coat '+i+'","#b59a75",pattern="grain",scale=.24,coat=.9,weather="chips",wear=.4,'+micro+')').join('\n'));
  const big={schema:TEXTURE_PLAN_SCHEMA,materials:many.materials.slice(1).map(m=>({name:m.name,size:2048}))};
  assert.throws(()=>resolveTexturePlan(many,big),/80-million/);
  assert.throws(()=>makeLODPack(many,'fixture',{lods:[.5],textures:2048}),/texture work cap/);
});

test('shared recipe comparison detects the independent clearcoat finish without a geometry change',async()=>{
 const {modelDiff}=await import('../src/model/model-diff-core.js');
 const a=checked(source()),b=checked(source(micro));const r=modelDiff(a,b);
 assert.equal(r.summary.modified,1);const c=r.changes.find(p=>p.name==='part');
 assert.equal(c.geometry.orderedPayloadChanged,false);assert.equal(c.geometry.orientedTriangleSetChanged,false);
 assert.equal(c.material.appearanceDefinitionsChanged,true);assert.equal(c.material.faceAppearanceChanged,true);
});
