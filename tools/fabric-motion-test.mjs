import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createFabricMotion} from '../src/hx/fabric-motion.js';

test('fitted garment motion responds to fabric, stays bounded and releases cleanly',()=>{
  const anchor=new THREE.Bone();anchor.name='spine02';
  const root=new THREE.Group(),mesh=new THREE.Mesh();
  root.add(mesh,anchor);
  const q=new THREE.Vector3();
  mesh.material.fabricOffset={value:q};
  const H={bones:[anchor],slotMesh:k=>k==='top'?mesh:null,S:{mat:{top:{fabric:'cotton'}}}};
  const cloth=createFabricMotion(THREE,H);
  for(let i=0;i<100;i++)cloth.step(1/60);
  const cotton=-q.y;
  assert.ok(cotton>0);
  H.S.mat.top.fabric='denim';
  for(let i=0;i<100;i++)cloth.step(1/60);
  assert.ok(-q.y<cotton);
  anchor.position.x=.03;cloth.step(.01);
  assert.ok(q.x<0&&q.length()<=.004001);
  anchor.position.x=1;cloth.step(3);
  assert.equal(q.x,0);
  cloth.reset();assert.equal(q.length(),0);
});
