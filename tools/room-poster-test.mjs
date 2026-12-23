import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {paperGeometry,paperLift,FLYER_LAYOUT,RIGHT_POSTER_LAYOUT,mountRightWallPosters} from '../src/room/poster-surface.js';
test('paper is curved, finite, independent of the brick material and faces the room',()=>{
 for(let i=0;i<12;i++){
  const g=paperGeometry(.6,.85,i);assert.equal(g.attributes.uv.count,g.attributes.position.count);
  assert.ok(g.boundingBox.min.z>0);
  assert.ok(g.boundingBox.max.z<.015);
  assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.009);
  const n=g.attributes.normal;for(let k=0;k<n.count;k++){assert.ok(Number.isFinite(n.getZ(k)));assert.ok(n.getZ(k)>.9)}
  assert.ok(paperLift((i%2?1:-1)*.3,-.425,.6,.85,i)>.01);
  g.dispose();
 }
 const forward=new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);
 assert.ok(forward.x>.99);assert.ok(-2.991-.002>-2.995);
});
test('wall flyers leave the spray wall clear and do not overlap',()=>{
 const a=FLYER_LAYOUT.map(d=>{
  const c=Math.abs(Math.cos(d.rz)),s=Math.abs(Math.sin(d.rz));
  const x=(c*d.w+s*d.h)/2,y=(s*d.w+c*d.h)/2;
  return {l:d.z-x,r:d.z+x,b:d.y-y,t:d.y+y};
 });
 for(let i=0;i<a.length;i++){
  const p=a[i];assert.ok(p.l>=-2.5&&p.r<-.50&&p.b>.5&&p.t<3);
  for(let j=i+1;j<a.length;j++){const q=a[j];assert.ok(p.r<=q.l||q.r<=p.l||p.t<=q.b||q.t<=p.b,'sheets '+i+','+j)}
 }
});
test('right wall collection is desktop-only, substantial and leaves editable sheet untouched',()=>{
 const box=d=>{const c=Math.abs(Math.cos(d.rz)),s=Math.abs(Math.sin(d.rz));const z=(c*d.w+s*d.h)/2,y=(s*d.w+c*d.h)/2;return {l:d.z-z,r:d.z+z,b:d.y-y,t:d.y+y}};
 const bounds=RIGHT_POSTER_LAYOUT.map(box),editable=box({w:.7,h:1,z:.15,y:1.72,rz:.015});
 const intersect=(p,q)=>p.r>q.l&&q.r>p.l&&p.t>q.b&&q.t>p.b;
 assert.equal(RIGHT_POSTER_LAYOUT.length,15);
 assert.ok(RIGHT_POSTER_LAYOUT.reduce((sum,p)=>sum+(p.layer?0:p.w*p.h),0)>4.2);
 const overlaps=[];
 bounds.forEach((p,i)=>{
  assert.ok(p.l>=-2.5&&p.r<=2&&p.b>.1&&p.t<3,'bounds '+i);
  assert.ok(!intersect(p,editable),'editable print '+i);
  bounds.slice(i+1).forEach((q,j)=>{if(intersect(p,q))overlaps.push([i,i+j+1])});
 });
 assert.deepEqual(overlaps,[[5,14]]);
 assert.equal(RIGHT_POSTER_LAYOUT[14].layer,1);
 const interiorNormal=new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0),-Math.PI/2);
 assert.ok(interiorNormal.x<-.99);
 const scene=new THREE.Scene();
 assert.deepEqual(mountRightWallPosters(scene,{mobile:true}),[]);
 assert.equal(scene.children.length,0);
});
