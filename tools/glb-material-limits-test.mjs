import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {glbMaterialLimits,glbMaterialWarningText} from '../src/glb-material-limits.js';
function setup(){
 const metalnessMap=new THREE.Texture(),roughnessMap=new THREE.Texture();
 const m=new THREE.MeshPhysicalMaterial({metalnessMap,roughnessMap});
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(),m),holder=new THREE.Group();holder.add(mesh);
 return {m,mesh,metalnessMap,roughnessMap,o:{name:'Brass vessel',holder,vis:true,kind:'prim'}};
}
test('no warning for matched transforms; mismatched actual maps are named',()=>{
 const {o,m,metalnessMap,roughnessMap}=setup();
 assert.deepEqual(glbMaterialLimits([o]),[]);
 metalnessMap.repeat.set(2,2);roughnessMap.repeat.set(4,4);roughnessMap.offset.x=.25;
 const issues=glbMaterialLimits([o]);assert.deepEqual(issues,[{object:'Brass vessel',material:'',differences:['tiling','offset'],metalRepeat:'2 × 2',roughRepeat:'4 × 4'}]);
 assert.match(glbMaterialWarningText(issues),/Brass vessel: tiling, offset \(metal 2 × 2; roughness 4 × 4\)/);
 assert.match(glbMaterialWarningText(issues),/Cancel.*native ZIP/);
 assert.deepEqual(metalnessMap.repeat.toArray(),[2,2]);assert.deepEqual(roughnessMap.repeat.toArray(),[4,4]);
});
test('view override checks the original material; hidden objects excluded',()=>{
 const {o,m,mesh,metalnessMap,roughnessMap}=setup();
 roughnessMap.channel=1;mesh.userData._mat=m;mesh.material=new THREE.MeshNormalMaterial();
 assert.deepEqual(glbMaterialLimits([o])[0].differences,['UV channel']);
 mesh.visible=false;assert.deepEqual(glbMaterialLimits([o]),[]);
 mesh.visible=true;o.vis=false;assert.deepEqual(glbMaterialLimits([o]),[]);
});
test('a shared map or independent maps with equal transforms need no preflight',()=>{
 const {o,m,metalnessMap,roughnessMap}=setup();
 for(const t of [metalnessMap,roughnessMap]){t.repeat.set(4,4);t.offset.set(.1,.2);t.rotation=.3;}
 assert.deepEqual(glbMaterialLimits([o]),[]);m.roughnessMap=metalnessMap;assert.equal(glbMaterialWarningText(glbMaterialLimits([o])),'');
});
test('hidden parent and unused material-array slots do not export',()=>{
 const {o,m,mesh,roughnessMap}=setup();roughnessMap.repeat.set(4,4);
 o.holder.visible=false;assert.deepEqual(glbMaterialLimits([o]),[]);
 o.holder.visible=true;
 const spare=new THREE.MeshPhysicalMaterial();
 // GLTFExporter handles only indices used by geometry groups.
 mesh.material=[spare,m];mesh.geometry.clearGroups();mesh.geometry.addGroup(0,mesh.geometry.index.count,0);
 assert.deepEqual(glbMaterialLimits([o]),[],'unused material slot must not warn');
 mesh.geometry.clearGroups();assert.deepEqual(glbMaterialLimits([o]),[],'array without groups is not exported');
 mesh.geometry.addGroup(0,mesh.geometry.index.count,1);assert.equal(glbMaterialLimits([o]).length,1);
});
