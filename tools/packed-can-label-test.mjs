import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from 'three';
import {Kit,weld,Stage} from '../projects/templates/open-world/stage.js';
import {CAN_MODEL_ID,PACKET_MODEL_ID,isCanSideTriangle,isPacketTopTriangle,canLabelUV,packetLabelUV,stageCanLabelMaterial} from '../projects/templates/open-world/can-brand-material.js';
const j=JSON.parse(fs.readFileSync(new URL('../data/world/za/kit.json',import.meta.url)));
const bin=fs.readFileSync(new URL('../data/world/za/kit.bin',import.meta.url));
const oldFetch=globalThis.fetch;globalThis.fetch=async p=>({json:async()=>j,arrayBuffer:async()=>bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength)});
const K=new Kit('local:');await K.load();globalThis.fetch=oldFetch;
const can=K.get(CAN_MODEL_ID).full;
const q=[CAN_MODEL_ID,4,2,8,1.3,0xffffff], other=['17-worn-shopping-carrier',5,1,10,.4,0xffffff],list=[other,q];
const raw=weld(K,list,false,0,0),changed=weld(K,list,false,0,0,true);
const sortedTriangles=g=>{const a=g.index.array,out=[];for(let i=0;i<a.length;i+=3)out.push([a[i],a[i+1],a[i+2]].join(','));return out.sort();};
test('actual packed upright can body only, geometry/bounds/positions and all triangle identities preserved',()=>{
 assert.equal(can.p.length/3,2205);assert.equal(can.i.length/3,968);
 assert.equal(changed.labeled,true);assert.deepEqual(raw.from,changed.from);for(const k of ['position','normal','color'])assert.deepEqual(changed.g.attributes[k].array,raw.g.attributes[k].array);
 assert.deepEqual(sortedTriangles(changed.g),sortedTriangles(raw.g));assert.equal(changed.g.boundingSphere.radius,raw.g.boundingSphere.radius);assert.equal(changed.g.groups.length,2);
 const g=changed.g.groups[1],i=changed.g.index.array;let actual=0;
 for(let p=g.start;p<g.start+g.count;p+=3){const v=[i[p],i[p+1],i[p+2]].map(n=>n-changed.from[1]);assert(v.every(n=>n>=0&&n<2205));assert(isCanSideTriangle(can,...v));actual++;}
 assert.equal(actual,67);assert.equal(g.count,201);assert.equal(changed.g.groups.reduce((a,b)=>a+b.count,0),changed.g.index.count);
 const local=changed.g.attributes.packLocal.array;for(let i=0;i<2205;i++){for(let k=0;k<3;k++)assert(Math.abs(local[(changed.from[1]+i)*4+k]/32767*.125-can.p[i*3+k])<.000002);assert.equal(local[(changed.from[1]+i)*4+3],16384);}assert(local.subarray(0,changed.from[1]*4).every(x=>x===0));
});
test('unrelated geometry, default callers, and far LOD remain byte-identical and do not allocate packLocal',()=>{
 for(const args of [[[other],false],[[q],true]]){const [l,f]=args,a=weld(K,l,f,0,0),b=weld(K,l,f,0,0,true);assert(!b.labeled);assert(!b.g.attributes.packLocal);assert.deepEqual(b.g.index.array,a.g.index.array);assert.deepEqual(b.g.attributes.position.array,a.g.attributes.position.array);}
 assert(!raw.labeled);assert(!raw.g.attributes.packLocal);
});
test('actual Stage.hide blank range still hides both old body and label groups',()=>{
 const m=new THREE.Mesh(changed.g);Stage.prototype.blank(m,changed.from,1);
 assert(changed.g.attributes.position.array.subarray(changed.from[1]*3).every(x=>x===0));
 assert.deepEqual(changed.g.attributes.position.array.subarray(0,changed.from[1]*3),raw.g.attributes.position.array.subarray(0,changed.from[1]*3));
});
test('side UV wraps seam, actual shader retains stage hooks and one shared label resource',()=>{
 const a=canLabelUV(.00001,.009,-.033),b=canLabelUV(-.00001,.097,-.033);assert(a[0]>.99&&b[0]<.01);assert.equal(a[1],0);assert.equal(b[1],1);
 let loads=0,imgs=[];globalThis.document={baseURI:'https://example.invalid/'};globalThis.Image=class{constructor(){imgs.push(this);loads++;}};
 try{
 const stage=new Stage({},'local:'),m=stageCanLabelMaterial(stage.mat),n=stageCanLabelMaterial(stage.mat),compile=m=>{let s={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);return s;},s=compile(m),t=compile(n);
 assert.equal(loads,2);assert.equal(s.uniforms.uCanWrapReady,t.uniforms.uCanWrapReady);assert.equal(s.uniforms.uCanWrapReady.value,0);assert.match(s.fragmentShader,/uHole/);assert.match(s.fragmentShader,/vMark/);assert.match(s.fragmentShader,/textureGrad\(uCanWrap/);assert.match(s.vertexShader,/vPackLocal=vec4\(packLocal\.xyz\*\.125,packLocal\.w\*2\.\)/);
 const im=imgs.find(x=>String(x.src).includes('fizzytaxi')),atlas=imgs.find(x=>String(x.src).includes('packaging-shelf'));im.naturalWidth=1024;im.naturalHeight=512;im.onload();atlas.naturalWidth=1024;atlas.naturalHeight=2048;atlas.onload();assert.equal(s.uniforms.uFrontLabelsReady.value,1);assert.equal(s.uniforms.uCanWrapReady.value,1);assert.equal(s.uniforms.uCanWrap.value.image,im);assert.match(im.src,/packaging-labels\/fizzytaxi\.png$/);assert.notEqual(m.customProgramCacheKey(),stage.mat.customProgramCacheKey());
 }finally{delete globalThis.document;delete globalThis.Image;}
});

test('exact packed chip packet retains all geometry, applies only visible top faces',()=>{const p=[PACKET_MODEL_ID,2,0,3,.8,0xffffff],G=K.get(PACKET_MODEL_ID).full,a=weld(K,[p],false,0,0),b=weld(K,[p],false,0,0,true);assert.equal(G.p.length/3,2860);assert.equal(G.i.length/3,1627);for(const k of ['position','normal','color'])assert.deepEqual(b.g.attributes[k].array,a.g.attributes[k].array);assert.deepEqual(sortedTriangles(b.g),sortedTriangles(a.g));const label=b.g.groups[1],idx=b.g.index.array;let count=0;for(let i=label.start;i<label.start+label.count;i+=3){assert(isPacketTopTriangle(G,idx[i],idx[i+1],idx[i+2]));count++;}assert.equal(count,668);assert.equal(b.g.attributes.packLocal.array[3],32767);assert.equal(b.g.attributes.packLocal.normalized,true);const lo=packetLabelUV(-.058,-.084448),hi=packetLabelUV(.058,.084448);assert.deepEqual(lo,[789.5/1024,1-262.5/2048]);assert.deepEqual(hi,[1001.5/1024,1-505.5/2048]);/* camera +Z reads artwork top at far -Z, not mirrored */});
