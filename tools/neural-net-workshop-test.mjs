import test from 'node:test';
import assert from 'node:assert/strict';
import {newNotebook,checkedRecord,encodeNotebook,decodeNotebook,inspectGLB,makeModel,recordAddress,WorkshopStore} from '../projects/templates/neural-net/workshop.js';
import {registerWorkshop,dropWorkshop,resolve} from '../projects/templates/neural-net/worlds.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {PROTOCOL} from '../projects/templates/neural-net/data.js';
import {localModel,disposeModel} from '../projects/templates/neural-net/workshop-model.js';
import {compile} from '../src/film/film.js';
export function glb(mutate=()=>{}) {
  const j={asset:{version:'2.0'},buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[2,2,0]}],meshes:[{primitives:[{attributes:{POSITION:0},material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[.2,.8,.4,1],roughnessFactor:.6,metallicFactor:.3}}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0};mutate(j);
  const json=Buffer.from(JSON.stringify(j)),n=Math.ceil(json.length/4)*4,b=Buffer.alloc(28+n+36);b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(n,12);b.writeUInt32LE(0x4e4f534a,16);b.fill(32,20,20+n);json.copy(b,20);b.writeUInt32LE(36,20+n);b.writeUInt32LE(0x004e4942,24+n);[0,0,0,2,0,0,0,2,0].forEach((v,i)=>b.writeFloatLE(v,28+n+i*4));return Uint8Array.from(b).buffer;
}
test('blank, edited and imported core scene compile, exact model bytes survive portable export',()=>{
 const d=newNotebook();d.scene.scene.things.push({shape:'torus',size:[3,.4,3],at:[0,0,-3],material:'limestone'});d.models.push(makeModel(glb(),'triangle',[0,0,-2]));const before=checkedRecord(d),copy=decodeNotebook(encodeNotebook(d));assert.notEqual(copy.id,before.id);assert.deepEqual(copy.scene,before.scene);assert.deepEqual(copy.models,before.models);assert.ok(compile(copy.scene.scene).counts.triangles>100);const c=decodeNotebook(JSON.stringify({format:'n0ise-world',instances:[{type:'cube',pos:[0,0,-3],dims:[2,2,2]}],scene:{name:'Garden'}}));assert.ok(compile(c.scene.scene).counts.triangles>0);
});
test('valid GLB metadata and malformed capability/budget/URL/index cases',()=>{
 assert.deepEqual(inspectGLB(glb()),{tris:1,nodes:1,textures:0,pixels:0});
 for(const mod of [j=>j.buffers[0].uri='https://outside.test/x',j=>j.nodes[0].children=[0],j=>j.accessors[0].count=1000000,j=>j.meshes[0].primitives[0].mode=1,j=>j.extensionsUsed=['KHR_draco_mesh_compression']])assert.throws(()=>inspectGLB(glb(mod)));
 const r=newNotebook();r.capabilities=['networkCode'];assert.throws(()=>checkedRecord(r));delete r.capabilities;r.scene.scene.things.push({shape:'box',repeat:1e9});assert.throws(()=>checkedRecord(r));assert.throws(()=>decodeNotebook('not JSON'));
});
test('local preview address cannot be dialled by normal room; private room has no persistence and cannot leave its explicit address',()=>{
 const d=checkedRecord(newNotebook()),id=recordAddress(d);registerWorkshop(id,d,{photo:{}});assert.ok(resolve(id).workshop);
 try {
 const n=createRoom(),p=[];const join=(r,m)=>r.join(x=>m.push(x),{k:'hello',v:PROTOCOL,name:'test',avatar:'human'});const q=join(n,p);n.message(q,{k:'dial',to:id});assert.ok(!p.some(x=>x.sector===id));const s=createRoom({privateStart:id}),m=[],i=join(s,m);assert.ok(m.some(x=>x.k==='welcome'&&x.sector===id));s.message(i,{k:'dial',to:'street'});assert.ok(!m.some(x=>x.k==='travel'&&x.sector==='street'));
 }finally{dropWorkshop(id);}
});

test('actual GLTFLoader preserves geometry, transforms, material and collision triangle coordinates',async()=>{
 const r=makeModel(glb(),'Green triangle',[0,1,-2]);const p=await localModel(r);let mesh;p.group.traverse(o=>{if(o.isMesh)mesh=o;});
 try{assert.deepEqual(Array.from(p.triangles),[-1,1,-2,1,1,-2,-1,3,-2]);assert.deepEqual(mesh.material.color.toArray(),[.2,.8,.4]);assert.equal(mesh.material.roughness,.6);assert.equal(mesh.material.metalness,.3);}finally{disposeModel(p.group);}
});
