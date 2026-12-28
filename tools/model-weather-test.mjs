import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { evaluate, toGLB } from '../src/model/index.js';
import { bake, sampleWeathered, LOOKS, PATTERNS } from '../src/model/surfaces.js';
import { buildGroup, mapsFor } from '../src/model/three.js';

const base = 'x = box(0.7,0.5,0.06) | mat("fleet", "#315e49", look="fleet paint", scale=0.48, coat=0.9, coat_rough=0.06';
const source = o => base + (o ? ', ' + o : '') + ')';
function checked(s) {
  const r = evaluate(s);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  return r;
}
const chip = 'weather="chips", wear=0.4, wear_color="#a0a5a2", wear_seed=26';
const material = o => checked(source(o)).materials[1];

test('weather can be layered over every base or an ordinary color, with explicit zero a no-op', () => {
  const r = checked('x = box(1,1,1) | mat("plain", "#456789", weather="dust", wear=.31)');
  assert.equal(r.materials[1].pattern.kind, 'plain');
  assert.equal(r.materials[1].pattern.weather.kind, 'dust');
  assert.deepEqual(checked(source('weather="chips", wear=0')).materials, checked(source()).materials);
  assert.deepEqual(toGLB(checked(source('weather="chips", wear=0')), {textureSize: 64}), toGLB(checked(source()), {textureSize: 64}));
  for (const [name, kind] of [['fleet paint','flake'],['galvanised steel','zinc'],['moulded rubber','rubbergrain'],['embossed vinyl','vinylgrain']]) {
    assert.equal(LOOKS[name][4].pattern, kind);
    assert.ok(PATTERNS[kind]);
  }
});
test('wear validates controls, scales explicit depth in scene units and checks substrate options', () => {
  for (const o of ['weather="bad"', 'wear=.2', 'weather="chips", wear=-.1', 'weather="chips", wear=1.1', 'weather="dust", wear_depth=-1', 'weather="dust", wear_depth=.1', 'weather="chips", wear_seed=1.25', 'weather="chips", wear_seed=2147483648', 'weather="chips", wear_color="not a color"', 'weather="dust", wear_metallic=.8']) {
    const r = evaluate(source(o));
    assert.equal(r.ok, false, o);
  }
  const r = checked('units("mm")\nx=box(700,500,60) | mat("fleet","#315e49",weather="chips",wear_depth=.24,wear_metallic=0,scale=480)');
  assert.equal(r.materials[1].pattern.scale, .48);
  assert.equal(r.materials[1].pattern.weather.depth, .00024);
  assert.equal(r.materials[1].pattern.weather.metallic, 0);
});
test('weather has deterministic tile seams and monotonic coverage; controls physical channels', () => {
  const M = material(chip), light = material('weather="chips",wear=.15,wear_seed=26'), heavy = material('weather="chips",wear=.9,wear_seed=26'), all = material('weather="chips",wear=1,wear_seed=26,wear_metallic=.87'), eps = 1e-9;
  let coatMin=1, coatMax=0;
  for (let y=0; y<17; y++) for(let x=0; x<17; x++) {
    const u=(x+.33)/17, v=(y+.73)/17, a=sampleWeathered(M,u,v), b=sampleWeathered(M,u+2,v-1);
    for (let i=0;i<3;i++) assert.ok(Math.abs(a.color[i]-b.color[i])<eps);
    for(const k of ['roughness','metallic','height','coatMask','coatRoughness']) assert.ok(Math.abs(a[k]-b[k])<eps,k);
    assert.ok(sampleWeathered(light,u,v).coatMask+eps>=sampleWeathered(heavy,u,v).coatMask);
    const z=sampleWeathered(all,u,v);
    assert.equal(z.coatMask,0);
    assert.equal(z.metallic,.87);
    assert.equal(z.roughness,.63);
    coatMin=Math.min(coatMin,a.coatMask); coatMax=Math.max(coatMax,a.coatMask);
  }
  assert.ok(coatMin<.2&&coatMax>.98, [coatMin,coatMax]);
  for(const mode of ['chips','dust','scuffs','runoff']) {
    const a=material(`weather="${mode}",wear=.55,wear_seed=42,wear_depth=.002`), b=material(`weather="${mode}",wear=.55,wear_seed=99,wear_depth=.002`);
    const A=bake(a,64),B=bake(a,64),C=bake(b,64);
    assert.deepEqual(A,B);
    assert.notDeepEqual(A.color,C.color);
    assert.notDeepEqual(A.orm,C.orm);
    assert.notDeepEqual(A.coat,C.coat);
    assert.ok(A.normal.some((v,i)=>i%3!==2&&Math.abs(v-128)>1));
  }
});
function glbData(glb) {
  const d = new DataView(glb.buffer,glb.byteOffset,glb.byteLength), n=d.getUint32(12,true), json=JSON.parse(new TextDecoder().decode(glb.subarray(20,20+n))), bin=glb.subarray(28+n);
  return {json,bin};
}
function texPixels(g, i) {
  const {json,bin}=g, view=json.bufferViews[json.images[json.textures[i.index].source].bufferView], png=bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);
  const d=new DataView(png.buffer,png.byteOffset,png.byteLength);
  const N=d.getUint32(16), rows=d.getUint32(20), payload=[];
  for(let o=8;o<png.length;) {
    const len=d.getUint32(o), type=new TextDecoder().decode(png.subarray(o+4,o+8));
    if(type==='IDAT') payload.push(png.subarray(o+8,o+8+len)); o+=len+12;
  }
  assert.equal(N,rows); // square baked textures
  const raw=inflateSync(Buffer.concat(payload)), out=new Uint8Array(N*N*3);
  for (let y=0;y<N;y++) { assert.equal(raw[y*(N*3+1)],0); out.set(raw.subarray(y*(N*3+1)+1,(y+1)*(N*3+1)),y*N*3); }
  return out;
}
test('GLB stores exact base, rough/metal, normal and clearcoat maps with valid shared references', () => {
  const r=checked(source(chip)), M=r.materials[1], baked=bake(M,128), g=glbData(toGLB(r,{textureSize:128})), mat=g.json.materials[0], p=mat.pbrMetallicRoughness, c=mat.extensions.KHR_materials_clearcoat;
  assert.equal(g.json.images.length,4);
  assert.equal(p.metallicFactor,1); assert.equal(p.roughnessFactor,1);
  assert.equal(c.clearcoatFactor,M.coat); assert.equal(c.clearcoatRoughnessFactor,1);
  assert.deepEqual(c.clearcoatTexture,c.clearcoatRoughnessTexture);
  assert.deepEqual(texPixels(g,p.baseColorTexture),baked.color);
  assert.deepEqual(texPixels(g,p.metallicRoughnessTexture),baked.orm);
  assert.deepEqual(texPixels(g,mat.normalTexture),baked.normal);
  assert.deepEqual(texPixels(g,c.clearcoatTexture),baked.coat);
  assert.ok(g.json.meshes[0].primitives[0].attributes.TEXCOORD_0>=0);
  const t=glbData(toGLB(r,{textures:false})).json;
  assert.ok(!t.images);
  assert.ok(!t.materials[0].extensions.KHR_materials_clearcoat.clearcoatTexture);
  assert.equal(t.materials[0].extensions.KHR_materials_clearcoat.clearcoatRoughnessFactor,M.coatRoughness);
});
test('real three r187 bridge uses one packed linear coat map with correctly oriented pixels and cache isolation', () => {
  const r=checked(source(chip)), M=r.materials[1], b=bake(M,64), group=buildGroup(THREE,r,{textureSize:64,edges:false}), m=group.children[0].material, t=m.clearcoatMap;
  assert.ok(m.isMeshPhysicalMaterial);
  assert.equal(t,m.clearcoatRoughnessMap); assert.equal(m.clearcoatRoughness,1); assert.equal(m.clearcoat,M.coat);
  assert.equal(t.image.width,64); assert.equal(t.colorSpace,THREE.NoColorSpace);
  assert.equal(m.map.colorSpace,THREE.SRGBColorSpace);
  for (let y=0;y<64;y++) for(let x=0;x<64;x++) {
    const p=(y*64+x)*4, q=((63-y)*64+x)*3;
    assert.equal(t.image.data[p],b.coat[q]); assert.equal(t.image.data[p+1],b.coat[q+1]);
    assert.equal(m.roughnessMap.image.data[p+1],b.orm[q+1]); assert.equal(m.metalnessMap.image.data[p+2],b.orm[q+2]);
  }
  assert.notEqual(mapsFor(THREE,M,64).coat,mapsFor(THREE,{...M,coatRoughness:.2},64).coat);
  assert.equal(mapsFor(THREE,M,64).coat,t);
});
test('material changes preserve scene geometry and make complete editable fixture', () => {
  const a=checked(source()), b=checked(source(chip));
  assert.deepEqual(a.parts[0].mesh.pos,b.parts[0].mesh.pos);
  assert.deepEqual(a.parts[0].mesh.idx,b.parts[0].mesh.idx);
  const r=checked(readFileSync(new URL('./model-fixtures/weathered-surfaces.pipe',import.meta.url),'utf8'));
  assert.equal(r.parts.length,8);
  assert.ok(r.parts.every(p=>p.mesh.idx.length>0));
});
