import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {createLighting} from '../src/lighting.js';

function fixture(){
  const scene=new THREE.Scene(),overlay=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const key=new THREE.DirectionalLight('#fff',1.5),hemi=new THREE.HemisphereLight('#fff','#383840',.35),rim=new THREE.DirectionalLight('#aab8ff',.5);
  key.position.set(3,5,4);rim.position.set(-4,2,-3);scene.add(key,hemi,rim);
  const S={env:.5,objs:[]},controls={target:new THREE.Vector3(0,.9,0)},tc=new THREE.EventDispatcher();
  let serial=0;const api={light(a){if(a.op==='add'){if(a.type==='bad')throw Error('invalid test light');return {id:'L'+(++serial)};}return {id:a.id};}};
  const lighting=createLighting({THREE,scene,overlay,camera,key,hemi,rim,deps:()=>({api,S,controls,bump(){}}),tc});
  return {scene,lighting,S,key,hemi,rim};
}

test('Studio lighting serializes independently of environment and returns after daylight',async()=>{
  const {scene,lighting,S,key,hemi,rim}=fixture();
  const custom=lighting.studioData();
  custom.key.intensity=2.7;custom.key.pos=[-4,4,2];custom.fill.intensity=.42;custom.rim.intensity=.8;
  lighting.setStudio(custom);
  lighting.setEnvironment(.76);
  assert.equal(hemi.intensity,.42);
  assert.equal(scene.environmentIntensity,.76);
  lighting.setOn(true);lighting.setHour(0);lighting.setEnvironment(.61);
  assert.equal(S.env,.61);assert.notEqual(scene.environmentIntensity,.61);
  assert.deepEqual(lighting.state().studio,custom);
  lighting.setOn(false);
  assert.deepEqual(lighting.studioData(),custom);
  assert.deepEqual(key.position.toArray(),[-4,4,2]);assert.equal(rim.intensity,.8);assert.equal(scene.environmentIntensity,.61);

  const saved=JSON.parse(JSON.stringify(lighting.state())),next=fixture();
  await next.lighting.restoreState(saved);
  assert.deepEqual(next.lighting.studioData(),custom);
  await next.lighting.restoreState({L:{on:false},rig:[]});
  assert.equal(next.lighting.studioData().key.intensity,1.5,'unextended projects still use the original built-in lights');
});
test('a different Material preset never deletes a custom light with the same name',async()=>{
  const {lighting}=fixture();
  const existing=await lighting.addLight('area',{name:'Softbox key',size:2.5});
  const customId=existing.id;
  lighting.materialRig([{type:'area',name:'Softbox key',size:2},{type:'point',name:'Softbox fill'}]);
  assert.equal(lighting.rig.find(x=>x.id===customId),existing);
  assert.equal(lighting.rig.length,3);
  const softbox=lighting.rigData();
  assert.throws(()=>lighting.materialRig([{type:'dir',name:'partial'},{type:'bad'}]),/invalid test light/);
  assert.deepEqual(lighting.rigData(),softbox,'failed creation preserves the previous preset and authored lights');
  lighting.materialRig([{type:'point',name:'Neon key'}]);
  assert.equal(lighting.rig.find(x=>x.id===customId),existing);
  assert.deepEqual(lighting.rigData().map(x=>[x.name,x.set]),[['Softbox key',undefined],['Neon key','material-preset']]);
  const saved=JSON.parse(JSON.stringify(lighting.state())),next=fixture();
  await next.lighting.restoreState(saved);
  next.lighting.removeMaterialRig();
  assert.deepEqual(next.lighting.rigData().map(x=>x.name),['Softbox key']);
});
