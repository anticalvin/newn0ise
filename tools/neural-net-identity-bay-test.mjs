import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {identityStage} from '../projects/templates/neural-net/identity-stage.js';
import {AVATARS} from '../projects/templates/neural-net/data.js';
const catalog=JSON.parse(await readFile(new URL('../assets/neural/library.json',import.meta.url)));
const V=THREE.Vector3;
test('title bay has actual physical architecture and owns only its own mesh resources',()=>{
 const stage=identityStage(), names=new Set();let mesh=0,tri=0,disposed=0;
 stage.scene.traverse(o=>{if(!o.isMesh)return; mesh++; names.add(o.name);tri+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;assert.ok([...o.position,...o.rotation.toArray().slice(0,3)].every(Number.isFinite));assert.ok(o.material.emissiveIntensity<=.5 || o.material.emissive.getHex()===0);o.geometry.addEventListener('dispose',()=>disposed++);});
 assert.ok(mesh>100&&tri<60000);
 for(const name of ['architectural deck','inner aperture','structural acoustic fin','machined podium base','satin non-emissive standing surface','datum notch']) assert.ok(names.has(name),name);
 stage.dispose();stage.dispose();assert.equal(disposed,mesh);assert.equal(stage.disposed,true);assert.equal(stage.scene.children.length,0);
});
test('camera fits the entire library-size profile envelope across portrait, desktop and compact landscape',()=>{
 const stage=identityStage(), sizes=[[1280,800],[390,844],[844,390],[320,480]], checked=[];
 for(const [id,a] of Object.entries(AVATARS)){
  const d=catalog.bodies.find(b=>b.id===a.lib),h=a.tall||a.cam[0]*1.65||2;
  const shape=d?.size?d.size.map(v=>v*h/d.size[1]):[Math.max(.3,a.r*2),h,Math.max(.3,a.r*2)];
  const root=new THREE.Group(),geometry=new THREE.BoxGeometry(...shape),material=new THREE.MeshBasicMaterial(),body=new THREE.Mesh(geometry,material);
  body.position.y=shape[1]/2+(a.move==='free'?.32:0);root.add(body);root.rotation.y=Math.PI+.18;
  const model={root,height:h};stage.scene.add(root);stage.setModel(model,a);
  for(const [w,H] of sizes){
   const camera=new THREE.PerspectiveCamera(58,w/H,.08,420),frame=stage.frame(camera,model,w,H,1,true,w<H?.226:null);assert.ok(frame.scale>0&&frame.scale<=1);
   root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root);
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
    const p=new V(x,y,z).project(camera);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1,id+' '+w+'x'+H+' '+p.toArray());
   }
   checked.push(id+'@'+w);
  }
  root.removeFromParent();geometry.dispose();material.dispose();
 }
 assert.equal(checked.length,Object.keys(AVATARS).length*sizes.length);stage.dispose();
});
test('open wardrobe camera fits each library size envelope outside the measured panel region',()=>{
 const stage=identityStage(),sizes=[
  [1280,800,{left:.37,right:.975,top:.025,bottom:.96}],
  [390,844,{left:.035,right:.965,top:.025,bottom:.445}],
  [844,390,{left:.48,right:.975,top:.025,bottom:.96}],
  [320,480,{left:.035,right:.965,top:.025,bottom:.42}]
 ]; let count=0;
 for(const [id,a] of Object.entries(AVATARS)){
  const d=catalog.bodies.find(b=>b.id===a.lib),h=a.tall||a.cam[0]*1.65||2;
  const shape=d?.size?d.size.map(v=>v*h/d.size[1]):[Math.max(.3,a.r*2),h,Math.max(.3,a.r*2)];
  const root=new THREE.Group(),geometry=new THREE.BoxGeometry(...shape),material=new THREE.MeshBasicMaterial(),body=new THREE.Mesh(geometry,material);
  body.position.y=shape[1]/2+(a.move==='free'?.32:0);root.add(body);root.rotation.y=Math.PI+.18;
  const model={root,height:h};stage.scene.add(root);stage.setModel(model,a);
  for(const [w,H,rect] of sizes){
   const camera=new THREE.PerspectiveCamera(58,w/H,.08,420),frame=stage.frame(camera,model,w,H,1,true,rect);assert.ok(frame.scale>0&&frame.scale<=1);
   root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root);
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
    const p=new V(x,y,z).project(camera),X=p.x*.5+.5,Y=.5-p.y*.5;
    assert.ok(X>=rect.left-1e-5&&X<=rect.right+1e-5&&Y>=rect.top-1e-5&&Y<=rect.bottom+1e-5,id+' '+w+'x'+H+' '+[X,Y]);
   }
   count++;
  }
  root.removeFromParent();geometry.dispose();material.dispose();
 }
 assert.equal(count,Object.keys(AVATARS).length*sizes.length);stage.dispose();
});
