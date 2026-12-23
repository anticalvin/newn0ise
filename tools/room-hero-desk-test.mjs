import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from 'three';
import {keyLayout,makeMonitorTrim} from '../src/room/hero-desk.js';
test('keycap layout fits existing keyboard footprint with no overlapping cap bounds',()=>{
 const a=keyLayout();assert.equal(a.length,94);
 for(const name of ['Esc','F12','Q','Z','Space','Enter','↑','Num'])assert.ok(a.some(k=>k.label===name));
 for(let i=0;i<a.length;i++){
  const p=a[i];assert.ok(Math.abs(p.x)+p.w/2<=.21);assert.ok(Math.abs(p.z)+p.d/2<=.0765);
  for(let j=i+1;j<a.length;j++){const q=a[j];assert.ok(Math.abs(p.x-q.x)>=(p.w+q.w)/2||Math.abs(p.z-q.z)>=(p.d+q.d)/2);}
 }
});
test('rounded CRT hardware does not occlude the screen or alter desktop camera target',()=>{
 const mon=new THREE.Group(),a=new THREE.MeshStandardMaterial(),b=a.clone();makeMonitorTrim(mon,a,b);mon.updateMatrixWorld(true);
 const ring=mon.children.find(o=>o.geometry.type==='ExtrudeGeometry');assert.ok(ring);ring.geometry.computeBoundingBox();
 assert.ok(ring.position.z+ring.geometry.boundingBox.max.z<.229);
 const ray=new THREE.Raycaster(new THREE.Vector3(0,.27,1),new THREE.Vector3(0,0,-1));
 assert.equal(ray.intersectObject(ring).length,0);
 assert.ok(mon.children.filter(o=>o.isInstancedMesh).every(o=>o.count<=32));
 const box=new THREE.Box3().setFromObject(mon);assert.ok(box.max.x<=.235&&box.min.x>=-.235&&box.max.y<=.49&&box.min.y>=-.0001);assert.ok(box.max.z<.229&&box.min.z>-.225);
});
