import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectBlenderBridgeGLB,isBlenderBridgeFile,BLENDER_BRIDGE_MAX_BYTES} from '../src/blender-bridge.js';

const make=(over={},bin=Buffer.alloc(36))=>{
  const j={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteLength:bin.length}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],...over};
  const raw=Buffer.from(JSON.stringify(j)),length=(raw.length+3)&~3,json=Buffer.alloc(length,32);raw.copy(json);
  const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(header.length+json.length+8+bin.length,8);header.writeUInt32LE(json.length,12);header.write('JSON',16);
  const b=Buffer.alloc(8);b.writeUInt32LE(bin.length);b.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,json,b,bin]);
};
test('strict bridge suffix and static data',()=>{
  assert(isBlenderBridgeFile('My scene.N0BLENDER.GLB'));
  assert(!isBlenderBridgeFile('standard.glb'));
  assert.deepEqual(inspectBlenderBridgeGLB(make()),{nodes:1,meshes:1,materials:0,vertices:3,triangles:1});
});
test('rejects truncated header, incorrect version, oversized files, unknown chunks',()=>{
  assert.throws(()=>inspectBlenderBridgeGLB(make().subarray(0,-1)),/header/);
  const v=make();v.writeUInt32LE(1,4);assert.throws(()=>inspectBlenderBridgeGLB(v),/header/);
  assert.throws(()=>inspectBlenderBridgeGLB(new Uint8Array(BLENDER_BRIDGE_MAX_BYTES+1)),/64 MiB/);
  const w=make();w.writeUInt32LE(0,16);assert.throws(()=>inspectBlenderBridgeGLB(w),/metadata/);
});
test('rejects external URL anywhere, unsafe metadata, unknown extensions and bad buffers',()=>{
  assert.throws(()=>inspectBlenderBridgeGLB(make({images:[{uri:'https://example.test/texture.png'}]})),/external references/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({extras:{x:{uri:'file:///tmp/other'}}})),/external references/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({extras:JSON.parse('{"__proto__":{"bad":true}}')})),/unsafe metadata/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({extensionsUsed:['EXT_mesh_gpu_instancing']})),/unsupported static bridge/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({nodes:[{mesh:0,extensions:{EXT_mesh_gpu_instancing:{attributes:{TRANSLATION:0}}}}]})),/unsupported static bridge/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({bufferViews:[{buffer:0,byteOffset:40,byteLength:1}]})),/out of bounds/);
});
test('rejects invalid static scene refs, cycles and geometry amplification',()=>{
  assert.throws(()=>inspectBlenderBridgeGLB(make({nodes:[{mesh:0,children:[0]}]})),/cyclic/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({nodes:[{mesh:1}]})),/mesh reference/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({accessors:[{bufferView:0,count:6000001}]})),/oversized accessor/);
  const columns=Array.from({length:2000},()=>({mesh:0}));
  assert.throws(()=>inspectBlenderBridgeGLB(make({nodes:columns,accessors:[{bufferView:0,count:3000,componentType:5126,type:'VEC3'}],bufferViews:[{buffer:0,byteLength:36000}]},Buffer.alloc(36000))),/instanced geometry/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({skins:[{}]})),/ordinary GLB/);
  assert.throws(()=>inspectBlenderBridgeGLB(make({accessors:[{bufferView:0,count:999,componentType:5126,type:'VEC3'}]})),/exceeds its binary buffer view/);
});
if(process.env.N0ISE_BLENDER_FIXTURE)test('accept actual Blender output with additive plug-in geometry and textures',()=>{
  const stats=inspectBlenderBridgeGLB(readFileSync(process.env.N0ISE_BLENDER_FIXTURE));
  assert.equal(stats.meshes,2);assert(stats.vertices>1000);assert(stats.triangles>500);assert.equal(stats.materials,1);
});
