import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {StillRoom,ASIDE} from '../src/room/still.js';
const mat=c=>new THREE.MeshStandardMaterial({color:c}),box=(c,x)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat(c));m.position.x=x;return m},run=s=>{while(s.step());};
const world=()=>{const S=new THREE.Scene(),o=[box(1,0),box(1,2),box(1,4),box(2,6)];S.add(...o);return{S,o,s:new StillRoom(S,{simple:()=>true})}};
const drawn=S=>{let n=0;S.traverse(o=>{if(o.isMesh&&o.layers.mask===1)n++});return n};
test('still things of one look are drawn as one, in the same places; clicking still finds the originals',()=>{
 const {S,o,s}=world();s.survey();run(s);assert.equal(drawn(S),4,'one look is not enough to call it still');s.survey();run(s);assert.equal(drawn(S),2);
 const j=S.children.find(c=>c.userData.joined);j.geometry.computeBoundingBox();assert.deepEqual(j.geometry.boundingBox.min.toArray(),[-.5,-.5,-.5]);assert.deepEqual(j.geometry.boundingBox.max.toArray(),[4.5,.5,.5]);assert.equal(j.geometry.index.count,108);
 const ray=new THREE.Raycaster(new THREE.Vector3(2,0,5),new THREE.Vector3(0,0,-1));ray.layers.enable(ASIDE);assert.equal(ray.intersectObjects(S.children,true)[0].object,o[1]);
});
for(const [what,act] of Object.entries({moves:o=>{o.position.y=.01},hides:o=>{o.visible=false},'changes colour':o=>o.material.color.set(9),'gets another material':o=>{o.material=mat(7)},'is taken away':o=>o.removeFromParent()}))
 test('a set comes apart at once when one of it '+what,()=>{const {S,o,s}=world();s.survey();s.survey();run(s);act(o[1]);S.updateMatrixWorld();s.watch();assert.ok(o.every(x=>x.layers.mask===1));assert.equal(s.saved,0);assert.ok(!S.children.some(c=>c.userData.joined));
  s.survey();s.survey();run(s);assert.equal(o[1].layers.mask,1,'never joined again');assert.ok(o[0].layers.mask!==1);});
test('moving things, glowing things and see-through things are left alone',()=>{const S=new THREE.Scene(),a=box(1,0),b=box(1,1),g=box(1,2),h=box(1,3),t=box(1,4);g.material.emissive.set(5);h.material.emissive.set(5);t.material.transparent=true;S.add(a,b,g,h,t);const s=new StillRoom(S,{simple:()=>true});s.survey();a.position.y=3;s.survey();run(s);assert.equal(s.sets.length,0);});
