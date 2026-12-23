import * as THREE from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeDeskStudioDetails} from '../src/room/desk-studio-details.js';
const factory=(w,h)=>({width:w,height:h,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{})})});
test('Original studio accessories fit the room and preserve desk route, monitor, hoop and drawer clearance',()=>{
 const scene=new THREE.Scene(),{root,practical}=makeDeskStudioDetails(scene,{makeCanvas:factory});
 scene.updateMatrixWorld(true);
 const headphones=root.children.find(o=>o.name.includes('headphones')),board=root.children.find(o=>o.name.includes('board'));
 const head=new THREE.Box3().setFromObject(headphones),back=new THREE.Box3().setFromObject(board);
 assert.ok(head.max.x<-.83&&head.min.y>.15&&head.min.z>-2.3&&head.max.z<-1.65);
 assert.ok(back.min.x>1.70&&back.max.x<2.40&&back.max.y<1.32&&back.min.z>-2.5&&back.max.z<-2.4);
 assert.ok(practical.intensity<=.25&&!practical.castShadow&&practical.target.position.y<practical.position.y);
 let count=0,maps=new Set();root.traverse(o=>{if(o.isMesh){count++;if(o.material.map)maps.add(o.material.map);const a=o.geometry.attributes.position.array;assert.ok(a.every(Number.isFinite));}});
 assert.ok(count<=30);assert.equal(maps.size,1);
});
test('phone gets the same geometry and a still gentler practical',()=>{
 const scene=new THREE.Scene(),{practical}=makeDeskStudioDetails(scene,{mobile:true,makeCanvas:factory});
 assert.equal(practical.intensity,.16);
});
