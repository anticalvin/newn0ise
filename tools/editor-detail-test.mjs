import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {frameDistance,orbitLimits,detailClip,detailPose} from '../src/detail-camera.js';
import {readCameraPose,changeCameraViews} from '../src/camera-views.js';
import {brushWorldRadius,sculptMetric,brushWeight,sculptWeldStep,clampBrushPx} from '../src/sculpt-precision.js';
import {createSculpt} from '../src/sculpt.js';

const close=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
const camera=(p=[0,0,3],t=[0,0,0],aspect=1,zoom=1)=>{
  const c=new THREE.PerspectiveCamera(42,aspect,.0001,200);
  c.position.fromArray(p);c.zoom=zoom;c.lookAt(...t);c.updateProjectionMatrix();c.updateMatrixWorld();
  return c;
};
test('frame a 10-mm trim part rather than stopping at the old 0.3 m orbit minimum',()=>{
  for(const aspect of [.46,1,1.8])for(const zoom of [.8,1,2]){
    const r=.005,visible=.68,d=frameDistance(r,{aspect,zoom,visible});
    assert.ok(d<.10);
    const limits=orbitLimits(d);assert.ok(limits.minDistance<d&&limits.minDistance<.01);
    const cam=camera([0,0,d],[0,0,0],aspect,zoom);
    for(const a of [[r,0,0],[-r,0,0],[0,r,0],[0,-r,0]]){
      const p=new THREE.Vector3(...a).project(cam);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=visible);
    }
  }
});
test('scene-sized framing remains in bounds and extends orbit maximum for large assets',()=>{
  const d=frameDistance(72,{aspect:1.4});assert.ok(d>60);
  const lim=orbitLimits(d);assert.ok(lim.maxDistance>d&&lim.minDistance===.3);
  const clip=detailClip(d,200);assert.ok(clip.near>=.0001&&clip.far>d);
});
test('surface focus uses the pick ray, not the original object pivot, and serialises into named views',()=>{
  const old={p:[3,2,4],t:[0,0,0],fov:42,zoom:1,near:.05,far:300};
  const point=[1.1,.4,1.2],span=5;
  const pose=detailPose(old,point,span,.8),cam=camera(pose.p,pose.t,.8);
  assert.deepEqual(pose.t,point);assert.ok(pose.distance<Math.hypot(...old.p.map((x,i)=>x-point[i]))*.82);
  const p=new THREE.Vector3(...point).project(cam);close(p.x,0);close(p.y,0);
  assert.ok(pose.minDistance<pose.distance&&pose.near<pose.minDistance&&pose.far>=300);
  const saved=changeCameraViews([],{type:'save',label:'Lamp lens'},pose);assert.ok(saved.ok);
  assert.deepEqual(saved.items[0].pose,readCameraPose(pose));assert.deepEqual(old.t,[0,0,0]);
  const tiny=detailPose(old,[0,0,0],.01);assert.ok(tiny.distance<.01&&tiny.near>=.0001);
  assert.equal(detailPose(old,[Infinity,0,0],span),null);
});
test('2 px brush radius is actual projection radius and halves at 2x zoom',()=>{
  assert.equal(clampBrushPx(-4),2);assert.equal(clampBrushPx(900),240);
  const c=camera(),point=new THREE.Vector3(.7,0,0),h=1000,px=2;
  const r=brushWorldRadius(THREE,c,point,h,px),p=point.clone().project(c);
  const q=point.clone().add(new THREE.Vector3(0,r,0)).project(c);close(Math.abs(q.y-p.y)*h/2,px);
  c.zoom=2;c.updateProjectionMatrix();close(brushWorldRadius(THREE,c,point,h,px),r/2);
  assert.equal(brushWorldRadius(THREE,c,new THREE.Vector3(0,0,4),h,px),0);
});
test('nonuniform scaled and rotated meshes use world-round radius and exact inverse displacement',()=>{
  const m=new THREE.Matrix4().compose(new THREE.Vector3(8,-2,1),new THREE.Quaternion().setFromEuler(new THREE.Euler(.7,.5,.3)),new THREE.Vector3(.5,3,8));
  const metric=sculptMetric(THREE,m);
  for(const v of [new THREE.Vector3(.2,0,0),new THREE.Vector3(0,1/30,0),new THREE.Vector3(0,0,.0125)])close(metric.distance2(v.x,v.y,v.z),.01);
  const world=new THREE.Vector3(.002,.001,-.004),local=metric.localVector(world.clone());
  assert.ok(metric.worldVector(local).distanceTo(world)<1e-10);
  const normal=metric.worldNormal(new THREE.Vector3(0,0,1));close(normal.length(),1);
  assert.equal(sculptMetric(THREE,new THREE.Matrix4().makeScale(1,0,1)),null);
});
test('front-only guard blocks opposite normals; optional through-brush keeps its existing falloff',()=>{
  const d=.00002,r2=.0001;
  assert.equal(brushWeight(d,r2,-1,true),0);assert.equal(brushWeight(d,r2,0,true),0);
  assert.ok(brushWeight(d,r2,1,true)>0);
  close(brushWeight(d,r2,-1,false),brushWeight(d,r2,1,false));
  assert.equal(brushWeight(r2*2,r2,1,false),0);
  assert.ok(sculptWeldStep(.01)<1e-6);
});
test('real pointer-driven Draw on two 1-mm-separated panel layers protects the back and Undo restores exactly',()=>{
  // Dense enough to avoid automatic subdivide; two distinct planes have opposite normals.
  const front=new THREE.PlaneGeometry(.2,.2,64,64);front.translate(0,0,.0005);
  const back=new THREE.PlaneGeometry(.2,.2,64,64);back.rotateY(Math.PI);back.translate(0,0,-.0005);
  const n=front.attributes.position.count,g=new THREE.BufferGeometry();
  for(const k of ['position','normal','uv']){
    const a=front.attributes[k],b=back.attributes[k],data=new Float32Array(a.array.length+b.array.length);data.set(a.array);data.set(b.array,a.array.length);
    g.setAttribute(k,new THREE.BufferAttribute(data,a.itemSize));
  }
  g.setIndex([...front.index.array,...Array.from(back.index.array,x=>x+n)]);
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));mesh.scale.set(.7,1.8,2);
  const root=new THREE.Group();root.add(mesh);root.updateMatrixWorld(true);
  const c=camera([0,0,.4]),events=new Map(),callbacks=[];
  const fakeCanvas={clientHeight:800,getBoundingClientRect:()=>({left:0,top:0,width:800,height:800}),addEventListener:(k,fn)=>events.set(k,fn),setPointerCapture(){}};
  const old={addEventListener:globalThis.addEventListener,requestAnimationFrame:globalThis.requestAnimationFrame};
  globalThis.addEventListener=()=>{};globalThis.requestAnimationFrame=fn=>{callbacks.push(fn);return callbacks.length;};
  try{
    const sculpt=createSculpt({THREE,camera:c,canvas:fakeCanvas,S:{sel:1},objById:()=>({holder:root}),bump(){},toast(){}});
    sculpt.B.on=true;sculpt.B.size=44;sculpt.B.str=.5;
    const p={button:0,pointerType:'mouse',pointerId:1,isPrimary:true,clientX:400,clientY:400,stopImmediatePropagation(){},preventDefault(){}};
    const initial=g.attributes.position.array.slice();
    events.get('pointerdown')(p);assert.ok(callbacks.length);
    callbacks.shift()(performance.now()+16);
    events.get('pointerup')(p);
    const a=g.attributes.position.array;let moved=0;for(let i=0;i<3*n;i++)if(a[i]!==initial[i])moved++;
    assert.ok(moved>0,`expected front detail change, got ${moved}`);
    assert.deepEqual(a.slice(3*n),initial.slice(3*n),'back panel unchanged');
    sculpt.undo();assert.deepEqual(a,initial,'exact position restore');
  }finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
