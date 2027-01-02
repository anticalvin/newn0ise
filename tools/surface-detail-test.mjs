import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {applySurfaceDetail,DETAIL_PROFILES,THIN_LEAF_GLSL} from '../src/core/surface-detail.js';
import {levelSurface} from '../src/core/levelsurface.js';
import {carPaint} from '../src/core/carmodel.js';
import {finishCar} from '../projects/templates/open-world/carfinish.js';
import {foliageMaterial} from '../projects/templates/open-world/foliage.js';
import {material,pack} from '../src/film/materials.js';
import {buildWorld} from '../src/film/three.js';
const shader=()=>({vertexShader:THREE.ShaderLib.physical.vertexShader,fragmentShader:THREE.ShaderLib.physical.fragmentShader,uniforms:{}});
const run=m=>{const s=shader();m.onBeforeCompile(s,{});return s;};
test('profile bounds and optical height: no unbounded material or quality setting',()=>{
  for(const p of Object.values(DETAIL_PROFILES)){assert.ok(p.scale>0&&p.scale<=200);assert.ok(p.relief>0&&p.relief<.01);assert.ok(p.grain>=0&&p.grain<.4&&p.rough<.5);assert.ok(Object.isFrozen(p));}
  const m=new THREE.MeshStandardMaterial();assert.throws(()=>applySurfaceDetail(m,'no such profile'));assert.equal(applySurfaceDetail(m,'asphalt',{enabled:false}),m);assert.equal(m.userData.n0SurfaceDetail,undefined);
});
test('composition retains the preexisting hook/program key; idempotent after application',()=>{
  const m=new THREE.MeshStandardMaterial({color:'#754f30',roughness:.81});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n// prior');};m.customProgramCacheKey=()=> 'prior-key';const old=m.color.clone(),r=m.roughness;
  applySurfaceDetail(m,'asphalt');const hook=m.onBeforeCompile;applySurfaceDetail(m,'asphalt');assert.equal(m.onBeforeCompile,hook);assert.equal(m.customProgramCacheKey(),'prior-key|n0-surface-v1:asphalt');const s=run(m);assert.ok(s.fragmentShader.includes('// prior'));assert.ok(s.fragmentShader.includes('roughnessFactor+n0Grain'));assert.ok(s.fragmentShader.includes('normal=n0DPerturb'));assert.ok(s.vertexShader.includes('instanceMatrix*n0Dp'));assert.equal(m.map,null);assert.equal(m.normalMap,null);assert.equal(m.roughness,r);assert.ok(m.color.equals(old));
});
test('clones reattach the hook when asked; no mutation of transparent, basic, or nonphysical lacquer',()=>{
  const m=applySurfaceDetail(new THREE.MeshStandardMaterial(),'brushed'),clone=m.clone();applySurfaceDetail(clone,'brushed');assert.ok(run(clone).fragmentShader.includes('n0DPerturb'));
  for(const x of [new THREE.MeshStandardMaterial({transparent:true}),new THREE.MeshBasicMaterial(),new THREE.MeshStandardMaterial()]){applySurfaceDetail(x,'lacquer');assert.equal(x.userData.n0SurfaceDetail,undefined);}
});
test('Blank retains grid, dry and wet pavement modes; low quality built on old path',()=>{
 const grid=new THREE.MeshStandardMaterial(),floor=new THREE.Mesh(new THREE.PlaneGeometry(5,5),grid),app={entities:{recs:new Map(),rev:0}};levelSurface(app,floor,x=>x);assert.equal(floor.material,grid);app.setLevelSurface('asphalt');assert.equal(floor.material.userData.n0SurfaceDetail,'asphalt');assert.ok(run(floor.material).fragmentShader.includes('float grit'));
 app.setLevelSurface('wet');const sh=run(floor.material);assert.ok(sh.fragmentShader.includes('nearest=entry'));assert.ok(sh.fragmentShader.includes('n0DPerturb'));app.setLevelSurface('grid');assert.equal(floor.material,grid);
 const old=globalThis.document;try{globalThis.document={documentElement:{dataset:{quality:'low'}}};app.setLevelSurface('asphalt');assert.equal(floor.material.userData.n0SurfaceDetail,undefined);assert.ok(!run(floor.material).fragmentShader.includes('n0DPerturb'));}finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
test('shared painted car retains physical coat, ordinary Fresnel and MZ shader',()=>{
 const m=carPaint('#33557c');assert.ok(m.isMeshPhysicalMaterial);assert.equal(m.clearcoat,1);assert.equal(m.clearcoatRoughness,.1);finishCar(m,'paint');const s=run(m);assert.ok(s.fragmentShader.includes('n0DPerturb'));assert.ok(s.fragmentShader.includes('carStreet'));assert.ok(s.fragmentShader.includes('#include <clearcoat_normal_fragment_maps>'));assert.ok(!s.vertexShader.includes('n0Dp=modelMatrix*n0Dp'));assert.match(m.customProgramCacheKey(),/n0-surface-v1:lacquer.*car-\d+-paint/);
});
test('MZ foliage uses bounded coloured backscatter while preserving atlas and wind',()=>{
 const m=foliageMaterial(),sh=run(m);assert.ok(sh.fragmentShader.includes(THIN_LEAF_GLSL));assert.ok(sh.fragmentShader.includes('n0LeafScatter(normal,sL,sV'));assert.ok(sh.vertexShader.includes('aSway'));assert.equal(m.alphaTest,.42);assert.equal(m.side,THREE.DoubleSide);assert.equal(m.map.image.width,1024);
});
function fixture(kind,opts={}){const mats=new Float32Array(pack(material(kind)));if(opts.authored)mats[18]=0;const f={name:'material fixture',mats,sky:{wet:0},textures:[{rgba:new Uint8Array([255,255,255,255]),w:1,h:1,srgb:true}],meshes:[{pos:new Float32Array([0,0,0,1,0,0,0,1,0]),nrm:new Float32Array([0,0,1,0,0,1,0,0,1]),uv:new Float32Array([0,0,1,0,0,1]),mat:new Uint16Array([0])}],copies:[{mesh:0,m:new Float32Array([1,0,0,0,1,0,0,0,1,0,0,0])}],at:()=>null,lights:[],counts:{triangles:1}};return f;}
test('Film opt-in restricted to brushed, never override an authored map, rest unchanged',()=>{
 for(const [kind,enabled,authored,want] of [['steel',true,false,'brushed'],['steel',false,false,undefined],['steel',true,true,undefined],['chrome',true,false,undefined],['oldasphalt',true,false,undefined]]){const world=buildWorld({THREE,film:fixture(kind,{authored}),surfaceDetail:enabled});assert.equal(world.materials[0].userData.n0SurfaceDetail,want);assert.equal(world.triangles,1);world.dispose();}
});
