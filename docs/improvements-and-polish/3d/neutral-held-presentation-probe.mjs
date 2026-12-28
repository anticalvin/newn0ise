// Read-only neutral held-object source probe. No game launch, WebGL, network or save writes.
// Usage: node neutral-held-presentation-probe.mjs /path/to/checkout
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = resolve(process.argv[2] || process.cwd());
const load = rel => import(pathToFileURL(resolve(root, rel)).href);
const THREE = await load('node_modules/three/build/three.module.js');
const { Device } = await load('src/core/device.js');
const { createSkinArms } = await load('src/core/fparms.js');
const { gripHand } = await load('src/core/phone/grip.js');
const round = n => Math.round(n * 1e8) / 1e8;
const sha = p => {
  const bytes = readFileSync(resolve(root,p));
  return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
};
const files = ['src/core/device.js','src/core/phone/grip.js','src/core/fparms.js','src/core/main.js','src/core/interact.js','src/core/actor.js','src/core/character.js','src/core/xmb/shell.js','src/poserig.js','src/figure-motion.js','projects/templates/open-world/umbrellas.js','projects/templates/open-world/life.js','projects/templates/open-world/haul.js'];
const blobs = Object.fromEntries(files.map(p => [p,sha(p)]));
function handset(width,height) {
  const camera = new THREE.PerspectiveCamera(50,width/height,.08,1000);
  camera.position.set(1.3,2.1,3.7); camera.rotation.set(.05,.2,.04); camera.updateMatrixWorld(true);
  const a = {player:{alive:true},camera,canvas:{clientWidth:width,clientHeight:height},reducedMotion:true};
  return {a,view:{camera:new THREE.PerspectiveCamera(50,1,.02,4)},root:new THREE.Group(),open:true,amt:0,t:0,full:null,dirty:false,realHand(){},playing:()=>true,place:Device.prototype.place,os:{update(){},live:false},draw(){},showBody(){}};
}
function sample(d,rates) {
  for(const dt of rates) Device.prototype.update.call(d,dt);
  const p = d.root.position.clone().project(d.view.camera);
  return {amt:round(d.amt),centerYpx:round((1-p.y)*d.a.canvas.clientHeight/2),fov:d.view.camera.fov,scale:round(d.root.scale.x)};
}
const existing = {};
for (const [w,h] of [[1320,900],[390,844]]) {
  const results = {};
  for (const rate of [30,60,120]) {
    results[rate] = sample(handset(w,h),Array(rate / 5).fill(1/rate));
  }
  existing[w+'x'+h] = {after0_2seconds:results,spreadPx:round(Math.max(...Object.values(results).map(x=>x.centerYpx))-Math.min(...Object.values(results).map(x=>x.centerYpx)))};
}
// Assert the observed current-source defect, NOT an intended future production behavior.
for(const row of Object.values(existing)) assert.ok(row.spreadPx>1,'Expected current frame-partition variance; reconcile source if fixed');
// Proposed analytic neutral easing is independent of frame partition. No production change.
const ease = (x,target,seconds) => target+(x-target)*Math.exp(-7*seconds);
const accumulate = (x,target,steps) => steps.reduce((a,dt)=>ease(a,target,dt),x);
const partition = [30,60,120].map(rate=>accumulate(0,1,Array(rate/5).fill(1/rate)));
partition.forEach(x=>assert.ok(Math.abs(x-partition[0])<1e-14));
const interrupted = [30,60,120].map(rate=>accumulate(accumulate(0,1,Array(rate/5).fill(1/rate)),0,Array(rate/5).fill(1/rate)));
interrupted.forEach(x=>assert.ok(Math.abs(x-interrupted[0])<1e-14));

function fixture(){
  const root = new THREE.Group(), bones=[];
  const bone=(parent,name,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);bones.push(b);return b;};
  for (const side of ['L','R']) {
    const sign = side==='L'?1:-1;
    const up=bone(root,'upperarm01.'+side,.23*sign,1.38,0);
    const lo=bone(up,'lowerarm01.'+side,.26*sign,-.08,.02);
    const wr=bone(lo,'wrist.'+side,.24*sign,-.05,.02);
    for(let finger=1;finger<=5;finger++){
      const f1=bone(wr,'finger'+finger+'-1.'+side,.08*sign, .024*(3-finger), .006*(finger===1?2:0));
      const f2=bone(f1,'finger'+finger+'-2.'+side,.022*sign,0,.005);
      bone(f2,'finger'+finger+'-3.'+side,.018*sign,0,.005);
    }
  }
  root.updateMatrixWorld(true);
  const wi=bones.findIndex(x=>x.name==='wrist.R'), w=bones[wi].getWorldPosition(new THREE.Vector3());
  const coords = [[0,0,0],[.015,0,.003],[0,.015,0],[0,.022,0],[.018,.022,0],[.006,.038,.002]];
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords.flatMap(p=>p.map((a,i)=>a+w.toArray()[i])),3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],2));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(coords.flatMap(()=>[wi,0,0,0]),4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(coords.flatMap(()=>[1,0,0,0]),4));
  g.setIndex([0,1,2,3,4,5]); g.computeVertexNormals();g.addGroup(0,3,0);g.addGroup(3,3,1);
  const m1 = new THREE.MeshStandardMaterial({color:0xb78255});m1.name='neutral sleeve';
  const m2 = new THREE.MeshStandardMaterial({color:0x253747});m2.name='neutral glove';
  const mesh=new THREE.SkinnedMesh(g,[m1,m2]); mesh.name='neutralTwoMaterialSleeve';root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));return {root,mesh};
}
const materialSpans = m => ({triangles:m.geometry.index.count/3,materialNames:[].concat(m.material).map(x=>x.name),groups:m.geometry.groups.map(({start,count,materialIndex})=>({start,count,materialIndex})),eligibleDrawGroups:Array.isArray(m.material)?m.geometry.groups.filter(g=>m.material[g.materialIndex]?.visible).length:Number(m.material.visible)});
const f=fixture(), source=materialSpans(f.mesh);
const general=createSkinArms({},{});assert.ok(general.build({root:f.root}),general.error);
let generalMesh;general.root.traverse(o=>{if(o.isSkinnedMesh&&o.visible&&o.name===f.mesh.name)generalMesh=o;});
assert.ok(generalMesh);
const arms=materialSpans(generalMesh);
const phone=gripHand(f.root,'R');assert.ok(phone);
const handsetMesh = phone.children.find(x=>x.isMesh);assert.ok(handsetMesh);
const phoneGrip=materialSpans(handsetMesh);
assert.equal(source.eligibleDrawGroups,2);
assert.equal(arms.triangles,2);
assert.equal(arms.eligibleDrawGroups,0,'Expected current multi-material group loss; reconcile source if fixed');
assert.equal(phoneGrip.eligibleDrawGroups,2);
assert.deepEqual(materialSpans(f.mesh),source,'Source fixture must remain unchanged');
// Minimal proposed standalone preview, using stock Three serializable clips and anchors.
// No scene attachment to the game, no source body deformations, no IK claim or real camera recording.
const authorScene=new THREE.Group();authorScene.name='author';
const placement=new THREE.Group();placement.name='neutralPresentation';authorScene.add(placement);
const neutralPhone=new THREE.Group();neutralPhone.name='neutralPhone';placement.add(neutralPhone);
const grip=new THREE.Object3D();grip.name='grip.right';grip.position.set(.02,-.04,-.008);neutralPhone.add(grip);
const marker=new THREE.Object3D();marker.name='palm.contact';grip.add(marker);
const screen=new THREE.Object3D();screen.name='surface.screen';screen.position.z=.004;neutralPhone.add(screen);
const clip=new THREE.AnimationClip('phone-lift-v1',1,[
  new THREE.VectorKeyframeTrack('neutralPresentation.position',[0,.4,1],[.04,-.38,-.34, .02,-.08,-.33, 0,0,-.32]),
  new THREE.QuaternionKeyframeTrack('neutralPresentation.quaternion',[0,.4,1],[...new THREE.Quaternion().setFromEuler(new THREE.Euler(-.35,0,-.08)).toArray(), ...new THREE.Quaternion().setFromEuler(new THREE.Euler(-.10,0,-.02)).toArray(),...new THREE.Quaternion().toArray()]),
]);
clip.uuid='12345678-1234-4abc-8def-1234567890ab'; // fixed fixture ID; no random output
const serial=JSON.parse(JSON.stringify({anchors:['grip.right','surface.screen','palm.contact'],clip:THREE.AnimationClip.toJSON(clip),version:1}));
const originalMatrix=placement.matrixWorld.toArray();
const view=authorScene.clone(true), viewPlacement=view.getObjectByName('neutralPresentation'), mixer=new THREE.AnimationMixer(view);
const action=mixer.clipAction(THREE.AnimationClip.parse(serial.clip));action.play();
const times=[.1,.2,.5,.9,.5,.2,.1];
const atTime=times.map(t=>{
  mixer.setTime(t);view.updateMatrixWorld(true);
  const world=p=>view.getObjectByName(p).getWorldPosition(new THREE.Vector3());
  return {t,position:viewPlacement.position.toArray().map(round),quaternion:viewPlacement.quaternion.toArray().map(round),contactErrorM:round(world('grip.right').distanceTo(world('palm.contact')))};
});
assert.deepEqual(atTime[0],atTime[6]);assert.deepEqual(atTime[1],atTime[5]);assert.deepEqual(atTime[2],atTime[4]);
assert.ok(atTime.every(x=>x.contactErrorM===0));
authorScene.updateMatrixWorld(true);assert.deepEqual(placement.matrixWorld.toArray(),originalMatrix);
mixer.stopAllAction();mixer.uncacheRoot(view);
const neutralPreview={serializableClip:serial,absoluteScrubsIdentical:true,sourceUnchanged:true,namedContactMarkersCoincident:true,atTime};
console.log(JSON.stringify({scope:'Neutral source-only proof; synthetic geometry not GPU render; no runtime changes',blobs,phoneRise:{existing,proposed:{sameElapsed0_2:partition.map(round),sameElapsed0_4WithReversal:interrupted.map(round)}},neutralMesh:{source,generalExtraction:arms,phoneGripExtraction:phoneGrip},neutralPreview},null,2));
