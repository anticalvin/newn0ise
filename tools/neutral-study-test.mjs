import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { compileNeutralStudy, validateNeutralStudy, createNeutralPreview, createNeutralTransport, putNeutralKey } from '../src/neutral-study.js';
import { neutralPhoneFixture,neutralFixture,fixtureSnapshot,fixtureScreenCrossings } from './neutral-study-fixture.mjs';
const near=(a,b,eps=2e-7)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);
const clone=x=>JSON.parse(JSON.stringify(x));

test('versioned pose snapshots produce deterministic stock Three clips and time-seek samples',()=>{
  const f=neutralPhoneFixture(),a=compileNeutralStudy(f.data),b=compileNeutralStudy(clone(a.data));
  assert.equal(a.durationMs,1800);assert.deepEqual(a.stockClip,b.stockClip);assert.deepEqual(a.bindingMap,b.bindingMap);
  assert.equal(THREE.AnimationClip.parse(a.stockClip).tracks.length,8);
  const times=[0,137,325,650,905,1367,1800];const forward=times.map(t=>a.sample(t)),back=times.toReversed().map(t=>a.sample(t)).toReversed();
  assert.deepEqual(forward,back);assert.deepEqual(forward,times.map(t=>b.sample(t)));
  assert.deepEqual(a.sample(-100),a.sample(0));assert.deepEqual(a.sample(9000),a.sample(1800));
  for(const s of forward){near(Math.hypot(...s.prop.quaternion),1,1e-12);for(const q of Object.values(s.pose))near(Math.hypot(...q.slice(0,4)),1,1e-12);}
  for(const [i,x] of f.data.keys[0].prop.position_m.entries())near(a.sample(0).prop.position_m[i],x);
  assert.throws(()=>a.sample(NaN),/finite/);
});

test('absolute presentation transport is independent of frame rate, supports pause/seek/rate/reverse/loop',()=>{
  const samples=[30,60,120].map(rate=>{const tr=createNeutralTransport(1800);tr.play(1000);for(let i=0;i<rate;i++)tr.read(1000+i*600/rate);return tr.read(1600);});assert.deepEqual(samples,[600,600,600]);
  const t=createNeutralTransport(1800);t.seek(300,100);t.play(100);assert.equal(t.read(250),450);assert.equal(t.pause(300),500);assert.equal(t.read(1000),500);
  t.setRate(.5,1000);t.play(1000);assert.equal(t.read(1200),600);t.setRate(-2,1200);assert.equal(t.read(1350),300);assert.equal(t.read(1600),0);
  t.pause(1600);t.setRate(1,1600);t.setLoop(true,1600);t.seek(1700,1600);t.play(1600);assert.equal(t.read(1800),100);
  t.pause(1800);assert.equal(t.seek(1800,1900),1800);assert.equal(t.read(2000),1800);
  assert.throws(()=>t.setRate(0,2000),/rate/);assert.throws(()=>t.read(Infinity),/timestamp/);
});

test('key edits are reversible document changes, not mutations of input or rig',()=>{
  const f=neutralPhoneFixture(),base=clone(f.data),c=compileNeutralStudy(base),time=333,sample=c.sample(time),key={time_ms:time,prop:sample.prop,pose:sample.pose};
  key.prop.position_m[0]+=.015;
  const edited=putNeutralKey(base,key);assert.deepEqual(base,clone(f.data));assert.equal(edited.keys.length,base.keys.length+1);
  near(compileNeutralStudy(edited).sample(time).prop.position_m[0],key.prop.position_m[0]);
  assert.throws(()=>putNeutralKey(base,{...key,time_ms:1801}),/inside/);
});

test('actual cloned skinned mesh and separate prop resources preserve source, contacts and rewind',()=>{
  const f=neutralPhoneFixture(),src=f.rig.getObjectByName('articulated-sleeve-and-palm'),p=createNeutralPreview(f.data,f),sk=p.rig.getObjectByName(src.name);
  const bones=src.skeleton.bones.map(b=>[b.position.toArray(),b.quaternion.toArray()]),inverses=src.skeleton.boneInverses.map(m=>m.toArray()),sourcePositions=Array.from(src.geometry.attributes.position.array),sourceGroups=clone(src.geometry.groups);
  assert.notEqual(sk.geometry,src.geometry);assert.notEqual(sk.material[0],src.material[0]);assert.notEqual(sk.skeleton,src.skeleton);assert.notEqual(sk.skeleton.bones[0],src.skeleton.bones[0]);assert.deepEqual(sk.geometry.groups,sourceGroups);
  const p0=p.seek(0),mesh0=fixtureSnapshot(p.root).parts[0].mesh.pos.slice(),p1=p.seek(650),mesh1=fixtureSnapshot(p.root).parts[0].mesh.pos.slice();
  assert.notDeepEqual(mesh0,mesh1);assert.notDeepEqual(p0.prop,p1.prop);p.seek(0);assert.deepEqual(fixtureSnapshot(p.root).parts[0].mesh.pos,mesh0);
  let max=0,frontCrossingVertices=0;for(let i=0;i<=120;i++){
    const c=p.seek(i*15).contacts[0];max=Math.max(max,c.error_m);assert.ok(c.withinTolerance);
    // Independent fixture front-plane vertex clearance check (not a general
    // triangle interpenetration/IK solver). Marker alignment alone missed it.
    frontCrossingVertices+=fixtureScreenCrossings(p).crossings;
  }assert.equal(frontCrossingVertices,0);
  assert.ok(max<.003&&max>.001);assert.deepEqual(src.skeleton.bones.map(b=>[b.position.toArray(),b.quaternion.toArray()]),bones);assert.deepEqual(src.skeleton.boneInverses.map(m=>m.toArray()),inverses);assert.deepEqual(Array.from(src.geometry.attributes.position.array),sourcePositions);assert.deepEqual(src.geometry.groups,sourceGroups);
  assert.deepEqual(new Set(fixtureSnapshot(p.root).parts[0].mesh.mat),new Set([0,1]));
  let sourceDisposals=0,cloneDisposals=0;src.geometry.addEventListener('dispose',()=>sourceDisposals++);sk.geometry.addEventListener('dispose',()=>cloneDisposals++);p.dispose();p.dispose();assert.equal(sourceDisposals,0);assert.equal(cloneDisposals,1);assert.throws(()=>p.seek(0),/disposed/);
});

test('marker diagnostics report a manually mis-authored contact, do not silently solve it',()=>{
  const f=neutralPhoneFixture(),d=clone(f.data);d.keys[0].prop.position_m[0]+=.02;const p=createNeutralPreview(d,f);
  const s=p.seek(0);assert.ok(s.contacts[0].error_m>.019&&!s.contacts[0].withinTolerance);near(s.prop.position_m[0],d.keys[0].prop.position_m[0]);p.dispose();
});

test('schema rejects ambiguous, malformed or mismatched neutral authoring input before altering the source rig',()=>{
  const f=neutralPhoneFixture(),d=clone(f.data);
  for(const [mutate,pattern] of [
    [x=>x.schema='v2',/schema/],[x=>x.prop.kind='unsupported',/Only neutral/],[x=>x.prop.anchors.push(x.prop.anchors[0]),/duplicate/],
    [x=>x.keys[1].time_ms=0,/increasing/],[x=>delete x.keys[1].pose['wrist.R'],/same complete/],[x=>x.keys[0].prop.quaternion=[0,0,0,0],/unit quaternion/],
    [x=>x.contacts[0].anchor='surface.screen',/grip marker/],[x=>x.prop.anchors[0].id='not-neutral',/anchor/],
    [x=>x.keys[0].extra=true,/unknown field/]
  ]){const m=clone(d);mutate(m);assert.throws(()=>validateNeutralStudy(m),pattern);}
  assert.throws(()=>createNeutralPreview(d,{...f,propId:'incorrect'}),/identity/);
  const missing=clone(d);for(const k of missing.keys){k.pose['notABone']=k.pose['wrist.R'];delete k.pose['wrist.R'];}assert.throws(()=>createNeutralPreview(missing,f),/Missing or ambiguous/);
  const extra=new THREE.Bone();extra.name='wrist.R';f.rig.add(extra);assert.throws(()=>createNeutralPreview(d,f),/ambiguous/);
  const c=clone(d);c.prop.kind='camera';c.prop.anchors[1].id='surface.lens';assert.equal(validateNeutralStudy(c).prop.kind,'camera');
  const p=clone(d);p.prop.kind='parcel';p.prop.anchors[1].id='parcel.base';assert.equal(validateNeutralStudy(p).prop.kind,'parcel');
});

test('browser-shared neutral camera and parcel are real separate fixtures with bounded support readouts',()=>{
  for(const [kind,hx,hy,front] of [['camera',.040,.025,.0135],['parcel',.056,.040,.0345]]){
    const f=neutralFixture(kind),p=createNeutralPreview(f.data,f);assert.equal(f.data.prop.kind,kind);
    const mesh=p.rig.getObjectByName('articulated-sleeve-and-palm'),v=new THREE.Vector3();let peak=0,crossings=0;
    for(let i=0;i<=120;i++){const c=p.seek(i*15).contacts[0];peak=Math.max(peak,c.error_m);assert.ok(c.withinTolerance);
      const toProp=p.placement.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      for(let j=0;j<mesh.geometry.attributes.position.count;j++){mesh.getVertexPosition(j,v);v.applyMatrix4(toProp);if(Math.abs(v.x)<hx&&Math.abs(v.y)<hy&&v.z>front)crossings++;}
    }
    assert.ok(peak<.003);assert.equal(crossings,0);p.seek(650);
    const snapshot=fixtureSnapshot(p.root);assert.ok(snapshot.parts.some(x=>x.name.startsWith(kind+'-')));
    assert.ok(snapshot.parts.reduce((sum,x)=>sum+x.mesh.idx.length/3,0)>4000);p.dispose();
  }
  assert.deepEqual(neutralPhoneFixture().data,neutralFixture('phone').data);
});
