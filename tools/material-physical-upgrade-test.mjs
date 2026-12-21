// Node check using the same pinned Three dependency as the browser import map.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PB, RECIPES, physProps, standardToPhysicalMaterial} from '../src/matstudio.js';

test('Standard-to-Physical keeps the compiled shader variant and source surface properties', ()=>{
  const map=new THREE.Texture();
  const standard=new THREE.MeshStandardMaterial({color:0x633d7d,roughness:.68,metalness:.21,map});
  const metadata={label:'original material'};
  metadata.self=metadata;
  standard.userData=metadata;
  const physical=standardToPhysicalMaterial(THREE,standard);
  assert.equal(standard.userData,metadata,'source metadata survives promotion, including non-JSON attachments');
  assert.equal(physical.isMeshPhysicalMaterial,true);
  assert.deepEqual(physical.defines,new THREE.MeshPhysicalMaterial().defines,
    'the PHYSICAL define must not be silently lost by MeshStandardMaterial.copy');
  assert.ok(Object.hasOwn(physical.defines,'PHYSICAL'));
  assert.deepEqual([physical.color.getHex(),physical.roughness,physical.metalness,physical.map],
    [standard.color.getHex(),standard.roughness,standard.metalness,standard.map]);
  assert.equal(standardToPhysicalMaterial(THREE,physical),physical,'already physical materials remain unchanged');
  const frosted=RECIPES.find(([name])=>name==='Frosted')[1];
  physProps(THREE,physical,{...PB,...frosted});
  assert.deepEqual([physical.transmission,physical.roughness,physical.ior,physical.opacity,physical.transparent],
    [1,.42,1.5,1,false],'transmission does not become alpha blending or opacity');
  assert.ok(Object.hasOwn(physical.defines,'PHYSICAL'));
});
