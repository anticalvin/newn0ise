import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeRoomFallback} from '../src/room/prop-fallbacks.js';
for(const [id,h] of [['potted_plant_01',.8],['metal_trash_can',.45],['wicker_basket_01',.3]])test(id+' calibrated, grounded and bounded',()=>{
 const g=makeRoomFallback(id,h);g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g);
 assert.ok(Math.abs(b.min.y)<1e-6);assert.ok(Math.abs(b.max.y-h)<1e-6);
 let meshes=0,instances=0;g.traverse(o=>{if(o.isMesh){meshes++;assert.ok(o.castShadow&&o.receiveShadow);if(o.isInstancedMesh)instances+=o.count}});
 assert.ok(meshes>=4&&meshes<=6);assert.ok(instances>20&&instances<=60);
});
test('unknown prop retains omission behavior',()=>assert.equal(makeRoomFallback('unknown',1),null));
