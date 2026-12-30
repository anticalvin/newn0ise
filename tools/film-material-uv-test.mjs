import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {buildWorld} from '../src/film/three.js';import {filmGLB,parseGLB} from '../src/film/glb.js';import {pack} from '../src/film/materials.js';
import {staticSurfaceMesh} from '../src/film/static-surface.js';
const P=new Float32Array([0,0,0,1,0,0,0,1,0]),N=new Float32Array([0,0,1,0,0,1,0,0,1]),U=new Float32Array([.125,.25,.375,.25,.125,.5]);
const texture={rgba:new Uint8Array([255,16,230,255,255,220,4,255,255,16,230,255,255,220,4,255]),w:2,h:2,srgb:false};
export const fixture=()=>({name:'authored ORM only',mats:new Float32Array(pack({color:'#a88c58',rough:.82,metal:.77,orm:'orm',uvscale:2},n=>n==='orm'?0:-1)),textures:[texture],sky:{},meshes:[{pos:P,nrm:N,uv:U,mat:new Uint16Array([0])}],copies:[{mesh:0,m:new Float32Array([1,0,0,0,1,0,0,0,1,0,0,0])}],lights:new Float32Array(),at:()=>null,counts:{triangles:1},shots:[],size:[1,1]});
test('ORM-only source UV and authored scaling retained by actual Live/GLB material geometry',()=>{
 const f=fixture(),w=buildWorld({THREE,film:f});let mesh;w.group.traverse(o=>{if(o.isMesh)mesh=o;});assert.deepEqual([...mesh.geometry.attributes.uv.array],[.25,.5,.75,.5,.25,1]);assert.equal(mesh.material.roughnessMap,mesh.material.metalnessMap);assert.ok(Math.abs(mesh.material.roughness-.82)<1e-6);assert.ok(Math.abs(mesh.material.metalness-.77)<1e-6);assert.equal(mesh.material.roughnessMap.colorSpace,THREE.NoColorSpace);
 const glb=filmGLB(f,{encode:t=>new Uint8Array([1,2,3,4])});const g=parseGLB(glb.bytes);assert.deepEqual([...g.prims[0].uv],[.25,.5,.75,.5,.25,1]);assert.equal(g.mats[0].orm,0);w.dispose();
});
test('bounded static batch retains token UV and material variation, rejects missing attributes',()=>{
 const a={color:'#aabbaa',roughness:.9,metalness:0},b={color:'#eebbaa',roughness:.15,metalness:1},part=(material,uv=U)=>({pos:P,nrm:N,uv,material});
 const m=staticSurfaceMesh(THREE,[part(a),part(b),part(a)]);assert.equal(m.geometry.attributes.position.count,9);assert.deepEqual([...m.geometry.attributes.uv.array],[...U,...U,...U]);assert.equal(m.geometry.groups.length,2);assert.equal(m.geometry.groups[0].count,6);assert.equal(m.material[0].roughness,.9);assert.equal(m.material[1].metalness,1);assert.throws(()=>staticSurfaceMesh(THREE,[part(a),part(b)],{maxMaterials:1}),/budget/);assert.throws(()=>staticSurfaceMesh(THREE,[part(a),part(a)],{maxTriangles:1}),/budget/);assert.throws(()=>staticSurfaceMesh(THREE,[{pos:P,nrm:N,material:{map:new THREE.Texture()}}]),/UV/);m.geometry.dispose();m.material.forEach(x=>x.dispose());
});
