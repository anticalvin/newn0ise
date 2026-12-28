import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { evaluate, toGLB, renderGeometry } from '../src/model/index.js';
import { bake, sampleWeathered, zoneMask } from '../src/model/surfaces.js';
import { photo, createPhotoRegionRenderer } from '../src/model/photo.js';
import { buildGroup } from '../src/model/three.js';

const opts = 'weather="chips", wear=1, wear_atlas=[1.1,.55], wear_zones=[[.12,.81,.2,.18,1]], wear_color="#969897", wear_depth=.001, wear_seed=5';
const material = extra => 'mat("panel","#315e49",metallic=.2,roughness=.29,coat=.9,coat_rough=.05,'+extra+')';
const source = extra => 'part=box(1,.5,.04) | '+material(extra);
const checked = (s) => { const r=evaluate(s); assert.ok(r.ok,JSON.stringify(r.errors)); return r; };
const mat = extra => checked(source(extra)).materials[1];

test('bounded localized authoring rejects partial, invalid and undersized atlas instead of silently stretching', () => {
  for (const o of [
    'weather="chips",wear_atlas=[1,.5]',
    'weather="chips",wear_zones=[[.4,.4,.1,.1]]',
    'weather="none",wear_atlas=[1,.5],wear_zones=[[.4,.4,.1,.1]]',
    'weather="chips",wear_atlas=[0,1],wear_zones=[[.3,.4,.1,.1]]',
    'weather="chips",wear_atlas=[1,1,1],wear_zones=[[.3,.4,.1,.1]]',
    'weather="chips",wear_atlas=[1,.5],wear_zones=[[1.1,.4,.1,.1]]',
    'weather="chips",wear_atlas=[1,.5],wear_zones=[[.3,.4,0,.1]]',
    'weather="chips",wear_atlas=[1,.5],wear_zones=[[.3,.4,.1,.1,1.1]]',
    'weather="chips",wear_atlas=[1,.5],wear_zones=[[.3,.4,.1,.1]],grain="wrong"',
    'weather="chips",wear_atlas=[.1,.1],wear_zones=[[.3,.4,.1,.1]]',
    'weather="chips",wear_atlas=[20,.5],wear_zones=[[.3,.4,.1,.1]],scale=.1',
    'weather="chips",wear_atlas=[1,.5],wear_zones=[[.3,.4,.1,.1]],wear_depth=.06',
  ]) assert.equal(evaluate(source(o)).ok,false,o);
  const r=checked('units("mm")\nx=box(1000,500,40) | mat("loc","#315e49",weather="chips",wear_atlas=[1100,550],wear_zones=[[.1,.8,.2,.2]],wear_depth=.2)');
  assert.deepEqual(r.materials[1].pattern.weather.atlas,[1.1,.55]);
  assert.deepEqual(r.materials[1].pattern.weather.zones,[[.1,.8,.2,.2,1]]);
  assert.equal(r.materials[1].pattern.weather.depth,.0002);
  // Atlas metadata really is ignored at explicit zero wear, so clean old output remains identical.
  const a=checked('part=box(1,.5,.04) | mat("panel","#315e49",metallic=.2,roughness=.29,coat=.9,coat_rough=.05)');
  const b=checked(source(opts.replace('wear=1,','wear=0,')));
  assert.deepEqual(toGLB(a,{textureSize:64}),toGLB(b,{textureSize:64}));
});
test('location mask is deterministic and never wraps, fades chip density rather than coating opacity', () => {
  const m=mat(opts), w=m.pattern.weather, k=sampleWeathered(m,.12,.81), clean=sampleWeathered(m,.75,.2);
  assert.equal(zoneMask(w,.12,.81),1); assert.equal(zoneMask(w,.75,.2),0);
  assert.equal(zoneMask(w,1.12,.81),0); assert.equal(zoneMask(w,-.10,.81),0);
  assert.equal(k.coatMask,0); assert.equal(k.metallic,1); assert.equal(k.roughness,.63);
  assert.equal(clean.coatMask,1); assert.equal(clean.metallic,.2); assert.equal(clean.roughness,.29);
  assert.deepEqual(clean.color,m.color);
  const a=bake(m,128), b=bake(m,128); assert.deepEqual(a,b);
  const i=(x,y)=>3*(y*128+x);
  // untargeted opposite edge is physically clean; no alias/repeat leakage.
  for(let y=0;y<128;y++)for(let x=100;x<128;x++) {
    const j=i(x,y);
    assert.deepEqual([...a.orm.slice(j,j+3)],[255,74,51]);
    assert.equal(a.coat[j],255);
    assert.deepEqual([...a.normal.slice(j,j+3)],[128,128,255]);
  }
  const overlap=mat(opts.replace('[[.12,.81,.2,.18,1]]','[[.12,.81,.2,.18,.6],[.12,.81,.2,.18,.7]]')).pattern.weather;
  assert.equal(zoneMask(overlap,.12,.81),.7);
});
test('a localized mask does not alter base grain physical repeat', () => {
  const m=mat(opts.replace('wear=1','wear=.8')+',pattern="brushed",scale=.2,grain="y"');
  const w=m.pattern.weather, clone={...m,pattern:{...m.pattern,weather:{...w,amount:0}}};
  // Coordinates 0.25 and 0.25 + one base tile / atlas width sample exactly
  // the same base pattern away from all wear zones.
  const u=.25,v=.25,period=m.pattern.scale/w.atlas[0],a=sampleWeathered(clone,u,v),b=sampleWeathered(clone,u+period,v);
  for(let k=0;k<3;k++) assert.ok(Math.abs(a.color[k]-b.color[k])<1e-10);
  assert.equal(a.roughness,b.roughness);
});
function parseGLB(b) {
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(12,true);
  return {j:JSON.parse(new TextDecoder().decode(b.subarray(20,20+n))),bin:b.subarray(28+n)};
}
function pixels(g,t) {
  const {j,bin}=g,v=j.bufferViews[j.images[j.textures[t.index].source].bufferView],png=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),d=new DataView(png.buffer,png.byteOffset,png.byteLength),N=d.getUint32(16),chunks=[];
  for(let o=8;o<png.length;){const n=d.getUint32(o),type=new TextDecoder().decode(png.subarray(o+4,o+8));if(type==='IDAT')chunks.push(png.subarray(o+8,o+8+n));o+=n+12;}
  const raw=inflateSync(Buffer.concat(chunks)), out=new Uint8Array(N*N*3);
  for(let y=0;y<N;y++) { assert.equal(raw[y*(N*3+1)],0);out.set(raw.subarray(y*(N*3+1)+1,(y+1)*(N*3+1)),y*N*3); }
  return out;
}
test('GLB clamps localized maps and leaves ordinary maps repeating; texture pixels match actual bake',()=>{
  const r=checked(source(opts)+'\nlegacy=box(.5,.3,.08)|mat("oak")|move(2,0,0)');
  const b=toGLB(r,{textureSize:64}),g=parseGLB(b),m=g.j.materials.find(m=>m.name==='panel'),legacy=g.j.materials.find(m=>m.name==='oak'),P=m.pbrMetallicRoughness,C=m.extensions.KHR_materials_clearcoat, B=bake(r.materials[1],64);
  assert.equal(g.j.samplers[g.j.textures[P.baseColorTexture.index].sampler].wrapS,33071);
  assert.equal(g.j.samplers[g.j.textures[P.baseColorTexture.index].sampler].wrapT,33071);
  for(const [t,arr] of [[P.baseColorTexture,B.color],[P.metallicRoughnessTexture,B.orm],[m.normalTexture,B.normal],[C.clearcoatTexture,B.coat]]) {
    assert.equal(g.j.textures[t.index].sampler,1);assert.deepEqual(pixels(g,t),arr);
  }
  assert.equal(g.j.textures[legacy.pbrMetallicRoughness.baseColorTexture.index].sampler,0);
  assert.equal(g.j.samplers[0].wrapS,10497);
  const legacyOnly=parseGLB(toGLB(checked('legacy=box(.5,.3,.08)|mat("oak")'),{textureSize:64})).j;
  assert.equal(legacyOnly.samplers.length,1);
});
test('translated parts keep local wear centered; actual Three model material uses clamped maps',()=>{
  const a=checked(source(opts)), b=checked(source(opts)+' | move(10,-3,2)'), g=r=>renderGeometry(r.parts[0].mesh,38,{materials:r.materials,unit:r.unit}), A=g(a),B=g(b);
  assert.deepEqual(A.uvs,B.uvs);
  assert.ok([...A.uvs].every(x=>x>=0&&x<=1));
  const g3=buildGroup(THREE,a,{textureSize:64,edges:false}), m=g3.children[0].material;
  assert.equal(m.map.wrapS,THREE.ClampToEdgeWrapping);
  assert.equal(m.roughnessMap.wrapT,THREE.ClampToEdgeWrapping);
  assert.equal(m.clearcoatMap.wrapS,THREE.ClampToEdgeWrapping);
  const old=buildGroup(THREE,checked('x=box(1,.4,.04)|mat("oak")'),{textureSize:64,edges:false});
  assert.equal(old.children[0].material.map.wrapS,THREE.RepeatWrapping);
});
test('CPU diagnostic localization follows rotated and mirrored assembly mesh instead of world projection',()=>{
  const a='assembly sample()\n  panel=box(1,.5,.04) | '+material(opts)+'\nend\npart=sample()';
  const A=checked(a), B=checked(a+' | rot(0,90,0)'), C=checked(a+' | scale(-1,1,1)');
  const camera={width:220,height:132,aa:1,orthographic:true,target:[0,0,0],span:.6,el:0,az:0,mode:'metallic',floor:false};
  const ra=photo(A,camera), rb=photo(B,{...camera,az:90}),rc=photo(C,camera);
  const R=ra.rgb, S=rb.rgb, T=rc.rgb;
  let max=0,mirrorMax=0;
  for(let y=0;y<ra.height;y++)for(let x=0;x<ra.width;x++){const i=(y*ra.width+x)*3,j=(y*ra.width+(ra.width-1-x))*3;for(let k=0;k<3;k++){max=Math.max(max,Math.abs(R[i+k]-S[i+k]));mirrorMax=Math.max(mirrorMax,Math.abs(R[i+k]-T[j+k]));}}
  assert.ok(max<=1,`rotated delta ${max}`); assert.ok(mirrorMax<=1,`mirrored delta ${mirrorMax}`);
  // local upper-left spot on the front is metal; far lower-right is clean dielectric in comparison.
  const pix=(u,v)=>{const x=Math.round(ra.width/2+(u-.5)*1.1*ra.height/.6),y=Math.round(ra.height/2-(v-.5)*.55*ra.height/.6);return R[(y*ra.width+x)*3]};
  assert.ok(pix(.12,.81)>240); assert.ok(pix(.75,.2)<60);
});

test('regional high-resolution diagnostics share the same localized surface samples as a full frame',()=>{
  const r=checked(source(opts)), options={width:232,height:144,aa:1,orthographic:true,target:[0,0,0],span:.6,el:0,az:0,mode:'roughness',floor:false};
  const full=photo(r,options).rgb, reg=createPhotoRegionRenderer(r,options), cut=115;
  const a=reg({x:0,y:0,width:cut,height:options.height}).rgb,b=reg({x:cut,y:0,width:options.width-cut,height:options.height}).rgb, stitched=new Uint8Array(full.length);
  for(let y=0;y<options.height;y++){ stitched.set(a.subarray(y*cut*3,(y+1)*cut*3),y*options.width*3);const n=options.width-cut;stitched.set(b.subarray(y*n*3,(y+1)*n*3),(y*options.width+cut)*3); }
  assert.deepEqual(stitched,full);
});

test('inspection reports actual per-axis atlas texture density and preserves the base repeat',async()=>{
  const {inspectionReport}=await import('../src/model/inspection.js'),r=checked(source(opts)), p=inspectionReport(r,{textureSize:512}).parts[0].materials[0].pattern;
  assert.deepEqual(p.weather.atlas_m,[1.1,.55]);assert.equal(p.weather.wrapping,'clamp');
  assert.equal(p.repeat_m,.5);
  assert.ok(Math.abs(p.estimated_texels_per_m-512/1.1)<.001);
  assert.ok(Math.abs(p.estimated_texels_per_m_uv[1]-512/.55)<.001);
});
