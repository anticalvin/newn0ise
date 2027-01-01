import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {cut,mayCut,cutAll,WHOLE} from '../src/core/pieces.js';
const plane=(n=160)=>{const g=new THREE.PlaneGeometry(1000,1000,n,n).rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial());m.castShadow=true;return m};
const key=(P,I,t)=>{const v=[0,1,2].map(k=>{const i=I[t*3+k]*3;return [P[i],P[i+1],P[i+2]].join()}),s=v.indexOf([...v].sort()[0]);return [v[s],v[(s+1)%3],v[(s+2)%3]].join('|')};
test('every triangle is drawn exactly once, the same way round, and each lies inside the box of its piece',()=>{
 const m=plane(),g=m.geometry,P=g.attributes.position.array,want=new Set();for(let t=0;t<g.index.count/3;t++)want.add(key(P,g.index.array,t));
 const n=cut(m);assert.ok(n>4&&n<20,String(n));assert.equal(m.layers.mask,1<<WHOLE);let seen=0;
 for(const p of m.children){const {start,count}=p.geometry.drawRange,I=p.geometry.index.array,b=p.geometry.boundingBox;for(let i=start;i<start+count;i+=3){assert.ok(want.delete(key(P,I,i/3)));seen++;for(let k=0;k<3;k++)assert.ok(b.containsPoint(new THREE.Vector3().fromArray(P,I[i+k]*3)))}}
 assert.equal(want.size,0);assert.equal(seen,g.index.count/3);
});
test('a small view takes a small part of it',()=>{const m=plane(320);cut(m);const cam=new THREE.OrthographicCamera(-76,76,76,-76,1,400);cam.position.set(200,200,200);cam.lookAt(200,0,200);cam.updateMatrixWorld();m.updateMatrixWorld(true);const f=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let t=0;for(const p of m.children)if(f.intersectsObject(p))t+=p.geometry.drawRange.count/3;assert.ok(t<m.geometry.index.count/3*.35,String(t));});
test('pieces follow their mesh, and go with its geometry',()=>{const m=plane(),s=new THREE.Scene();s.add(m);cut(m);const p=m.children[0],q=new THREE.MeshBasicMaterial();m.material=q;m.castShadow=false;assert.equal(p.material,q);assert.equal(p.castShadow,false);let freed=0;for(const c of m.children)c.geometry.addEventListener('dispose',()=>freed++);const n=m.children.length;m.geometry.dispose();assert.equal(freed,n);assert.equal(m.children.length,0);assert.equal(m.layers.mask,1);});
test('small, moving and see-through things are left whole',()=>{const a=plane(10),b=plane();b.material.transparent=true;const i=new THREE.InstancedMesh(plane().geometry,b.material,2),r=new THREE.Group();r.add(a,b,i);assert.ok(![a,b,i].some(m=>mayCut(m)));const g=cutAll(r);while(!g.next().done);assert.ok([a,b].every(m=>!m.children.length));});
