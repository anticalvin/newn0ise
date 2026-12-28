import fs from 'node:fs';import assert from 'node:assert/strict';import {test} from 'node:test';import * as THREE from 'three';
import {roofFurnishings,dressSuite} from '../projects/templates/open-world/suite-props.js';
import {ROOF,POOL,roofFloor,inPool,onRoof} from '../projects/templates/open-world/homeplan.js';
import {water} from '../projects/templates/open-world/suite-garden.js';
const root=new URL('../assets/world/penthouse/',import.meta.url);
test('authored roof resources fit exactly within collision reservations and sit on deck',()=>{
  for(const item of roofFurnishings){const data=fs.readFileSync(new URL(item.id+'.glb',root));assert.equal(data.toString('ascii',0,4),'glTF');const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));const box=new THREE.Box3();for(const m of gltf.meshes)for(const p of m.primitives){const a=gltf.accessors[p.attributes.POSITION];assert(a.min.every(Number.isFinite)&&a.max.every(Number.isFinite));box.expandByPoint(new THREE.Vector3(...a.min));box.expandByPoint(new THREE.Vector3(...a.max));}const size=box.getSize(new THREE.Vector3()).toArray();assert(Math.abs(box.min.y)<1e-5);assert(size.every((v,i)=>v>0&&v<=item.size[i]+.025));for(const [x,z,yaw] of item.sites){assert.equal(roofFloor(x,z),ROOF.deck);const wx=(Math.abs(Math.cos(yaw))*size[0]+Math.abs(Math.sin(yaw))*size[2])/2,wz=(Math.abs(Math.sin(yaw))*size[0]+Math.abs(Math.cos(yaw))*size[2])/2;assert(ROOF.solid.some(([a,b,w,d])=>a===x&&b===z&&w+.02>=wx&&d+.02>=wz),item.id+' outside reservation');assert(!inPool(x,z));assert(Math.hypot(...onRoof(x,z).map((v,i)=>v-[x,z][i]))>.15);}}
});
test('synchronous fallback props are visible while browser assets are unavailable; disposal detaches them',()=>{
  const g=new THREE.Group(),dispose=dressSuite(g);let n=0;g.traverse(o=>{if(o.name.startsWith('Roof fallback ')){n++;assert(o.children.some(x=>x.isMesh));}});assert.equal(n,12);dispose();assert.equal(g.children.length,0);
});
test('pool geometry and physical water region share extents, including shallow entry treads',()=>{
  const m=water({dark:0});m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;assert(Math.abs(b.min.x+POOL.half)<1e-6);assert(Math.abs(b.max.x-POOL.half)<1e-6);assert(Math.abs(b.max.z-(POOL.far-POOL.near)/2)<1e-6);assert(m.material.transparent);assert.equal(m.material.depthWrite,false);assert(inPool(0,POOL.near+.05));assert(!inPool(0,POOL.near-.05));assert(roofFloor(0,POOL.near+.05)<ROOF.water);assert(ROOF.water-roofFloor(0,13.5)>.6);m.geometry.dispose();m.material.dispose();
});
