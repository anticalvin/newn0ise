import assert from 'node:assert/strict';
import test from 'node:test';import fs from 'node:fs';import * as THREE from 'three';
import {skinZones} from '../src/portrait.js';
import {createGpuHair,curlStripLayout,useDenseCurlEnds,curlDrawCount} from '../src/hx/hair-gpu.js';
import {MZANZI_PRESETS} from '../ui/mzanzi-presets.js';
function realHuman() {
  const assets=new URL('../assets/human/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL('human.json',assets))),buf=fs.readFileSync(new URL('human.bin',assets));
  const ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),ref=new Float32Array(ab,m.base,m.nv*3),vmap=new Uint16Array(ab,m.vmap,m.n),geo=new THREE.BufferGeometry(),pos=new Float32Array(m.n*3);
  for(let i=0;i<m.n;i++)for(let k=0;k<3;k++)pos[i*3+k]=.1*ref[vmap[i]*3+k];
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setIndex(new THREE.BufferAttribute(new Uint16Array(ab,m.idx,m.nIdx),1));geo.computeVertexNormals();
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(new Uint8Array(ab,m.skinI,m.n*4)),4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(Float32Array.from(new Uint8Array(ab,m.skinW,m.n*4),v=>v/255),4));
  const bones=m.bones.map(b=>{const bone=new THREE.Bone();bone.name=b.n;for(const i of b.h)bone.position.add(new THREE.Vector3().fromArray(ref,i*3));bone.position.multiplyScalar(.1/b.h.length);return bone;});
  const inv=bones.map(b=>new THREE.Matrix4().makeTranslation(-b.position.x,-b.position.y,-b.position.z)),skeleton=new THREE.Skeleton(bones,inv),eye=side=>bones.find(b=>b.name==='eye.'+side).position;
  skinZones(THREE,geo,eye('L'),eye('R'),vmap);
  const H={root:new THREE.Group(),body:new THREE.SkinnedMesh(geo,new THREE.MeshStandardMaterial()),skeleton,S:{base:'female',seed:42,hair:{...MZANZI_PRESETS.Sienna.hair},beard:{style:'none'}},measure:{version:1},portrait:{tier:'Low'}};
  H.bones=bones;H.S.head={style:'none'};H.S.hair.fx={clump:1}; for(const b of bones)b.updateMatrixWorld(true); return H;
}


test('dense path uses the exact original root and upper-half triangles, plus only lower-half midpoints',()=>{
 for(const base of [3,13,46,53,56]){
  const a=curlStripLayout(base,false),b=curlStripLayout(base,true);
  assert.deepEqual(b.indices.slice(0,a.indices.length),a.indices);
  assert.deepEqual(b.position.slice(0,a.position.length),a.position);
  assert.equal(a.dense,null);assert.equal(b.coarse.count,6*base);
  assert.equal(b.dense.segments,base+Math.ceil(base/2));
  assert.deepEqual(b.indices.slice(b.dense.start,b.dense.start+6*Math.floor(base/2)),a.indices.slice(0,6*Math.floor(base/2)));
  for(let v=a.position.length/3;v<b.position.length/3;v+=2)assert.ok(b.position[v*3]>=Math.floor(base/2)/base);
 }
});
test('default or ineligible style keeps the original strips; native desktop budgets bound the dense draw count',()=>{
 assert.equal(useDenseCurlEnds(56,.337,.034,.0085,1,.63,true),false);
 assert.equal(useDenseCurlEnds(56,.337,.034,.0085,1,1,true),true);
 assert.equal(useDenseCurlEnds(56,.337,.022,.021,2.5,.1,true),true);
 assert.equal(useDenseCurlEnds(56,.337,.022,.021,2.5,1,false),false);
 assert.equal(useDenseCurlEnds(46,.077,.016,.0055,1,1,false),false); // caller also gates on arc
 for(const [n,budget,seg] of [[15179,850000,84],[20535,1150000,84],[10667,320000,45]])for(const f of [.16,.45,.8,1,1.5]){
  const count=curlDrawCount(n,f,budget,seg,false);assert.ok(count<=n);assert.ok(count*seg<=budget);
 }
 assert.equal(curlDrawCount(15179,.5,850000,84,false),7590); // no reduction at this existing LOD
 assert.equal(curlDrawCount(15179,1,850000,84,false),10119);
});
test('real generated guide/follower buffers never change on texture slider; only long free curl strip draw range adapts',()=>{
 const H=realHuman(),scene=new THREE.Scene(),GH=createGpuHair({THREE,H,scene});
 H.S.hair={...H.S.hair,style:'g:curlylong',fx:{clump:.3,curl:1}};GH.update(1/60);let h=GH.hair;
 assert.ok(h.strip.dense&&h.activeStrip===h.strip.coarse);const refs=[h.rest,h.arc,h.A.G,h.A.O,h.A.F,h.A.R,h.A.T,h.tex,h.m.geometry.index,h.m.geometry.attributes.position];
 H.S.hair.fx.clump=1;GH.update(1/60);
 assert.equal(GH.hair,h);assert.deepEqual(h.m.geometry.drawRange,{start:h.strip.dense.start,count:h.strip.dense.count});
 assert.ok(h.activeStrip.segments/h.seg<=1.51);
 const after=[h.rest,h.arc,h.A.G,h.A.O,h.A.F,h.A.R,h.A.T,h.tex,h.m.geometry.index,h.m.geometry.attributes.position];
 for(let i=0;i<refs.length;i++)assert.equal(after[i],refs[i],'buffer identity '+i);
 const renderer={getDrawingBufferSize:v=>v.set(1440,1440),getRenderTarget:()=>null},cam=new THREE.PerspectiveCamera(40,1,.01,100);
 const bodyTest=h.U.uHC.value;
 cam.position.copy(bodyTest).add(new THREE.Vector3(0,0,.35));h.m.onBeforeRender(renderer,null,cam);assert.ok(h.m.geometry.instanceCount*h.activeStrip.segments<=h.budget);
 h.m.onBeforeShadow();assert.ok(h.m.geometry.instanceCount*h.activeStrip.segments<=h.budget*.3);
 H.S.hair.fx.clump=.3;GH.update(1/60);assert.equal(GH.hair,h);assert.equal(h.activeStrip,h.strip.coarse);
 H.S.hair.fx.curl=2.5;GH.update(1/60);assert.equal(GH.hair,h);assert.equal(h.activeStrip,h.strip.dense);
 for(const style of ['g:curlytop','g:curlypony','g:beach','g:longlayer','g:slick']){
  H.S.hair={...H.S.hair,style,fx:{clump:1,curl:2.5}};
  GH.update(1/60);h=GH.hair;assert.ok(h,style);assert.equal(h.strip.dense,null,style);assert.equal(h.activeStrip,h.strip.coarse,style);
 }
 GH.dispose();
 const M=createGpuHair({THREE,H,scene:new THREE.Scene(),mobile:true});H.S.hair={...H.S.hair,style:'g:curlylong',fx:{clump:1,curl:2.5}};M.update(1/60);assert.equal(M.hair.strip.dense,null);M.dispose();
});
