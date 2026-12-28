import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {cutMapForNativeStudy} from './neutral-native-grip-study.mjs';
function fixture(){
  const g=new THREE.BufferGeometry(),p=[],uv=[],si=[],sw=[];
  for(let i=0;i<8;i++){p.push(i,0,0);uv.push(i/8,i/8);si.push(0,1,0,0);sw.push(i===7?.5:1,i===7?.5:0,0,0);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  g.setIndex([0,1,2,0,2,3,4,5,6,0,4,7]);g.addGroup(0,6,1);g.addGroup(6,6,0);
  const mesh={geometry:g,skeleton:{bones:[{name:'wrist.R'},{name:'wrist.L'}]}};
  const cut=new THREE.BufferGeometry();cut.setAttribute('position',new THREE.Float32BufferAttribute(p.slice(0,21),3));cut.setAttribute('uv',new THREE.Float32BufferAttribute(uv.slice(0,14),2));cut.setIndex([0,1,2,0,2,3,4,5,6]);
  return {mesh,cut};
}
test('remap retains exact ordered source groups and drops incomplete arm face',()=>{
  const {mesh,cut}=fixture(),map=cutMapForNativeStudy(mesh,cut);
  assert.deepEqual(map.sourceIndices,[0,1,2,3,4,5,6]);
  assert.deepEqual(map.indices,[0,1,2,0,2,3,4,5,6]);
  assert.deepEqual(map.ranges,[{start:0,count:6,materialIndex:1},{start:6,count:3,materialIndex:0}]);
  assert.equal(map.ranges.reduce((n,r)=>n+r.count,0),cut.index.count);
});
test('implicit single material gets explicit complete index range',()=>{
  const {mesh,cut}=fixture();mesh.geometry.clearGroups();
  assert.deepEqual(cutMapForNativeStudy(mesh,cut).ranges,[{start:0,count:9,materialIndex:0}]);
});
test('reject same-count mismatched cut index ordering',()=>{
  const {mesh,cut}=fixture();cut.setIndex([0,2,1,0,2,3,4,5,6]);
  assert.throws(()=>cutMapForNativeStudy(mesh,cut),/source cut index order changed/);
});
test('reject same-count wrong UV source remap',()=>{
  const {mesh,cut}=fixture();cut.attributes.uv.setXY(0,.32,.22);
  assert.throws(()=>cutMapForNativeStudy(mesh,cut),/source UV correspondence changed/);
});
test('reject cut with wrong vertex count',()=>{
  const {mesh,cut}=fixture();cut.setAttribute('position',new THREE.Float32BufferAttribute([1,2,3],3));
  assert.throws(()=>cutMapForNativeStudy(mesh,cut),/source cut counts changed/);
});
