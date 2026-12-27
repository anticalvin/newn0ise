// Geometry-only fixture: actual human binary, actual production card generator; the not-drawn
// procedural texture canvas is stubbed so Node needs no browser/GPU (geometry is never mocked).
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {skinZones} from '../src/portrait.js';
import {createHairGen,STYLES} from '../src/hairgen.js';
import {hairGeometryRootAt,HAIRLINES} from '../src/hx/hairline.js';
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
  return H;
}
function withoutCanvas(){
  const real=globalThis.document;const methods=new Proxy({getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(obj,key)=>obj[key]||(()=>{})});
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>methods})};return()=>{globalThis.document=real;};
}
const styles=['g:loosepony','g:longlayer','g:cornrows','g:mohawk','g:buzz','g:slick'];
function geomStats(mesh,mid){
  const p=mesh.geometry.attributes.position.array,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let loose=0;
  for(let i=0;i<p.length;i+=3){for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[i+k]-mid[k]);max[k]=Math.max(max[k],p[i+k]-mid[k]);}if(p[i+1]<mid[1]-.06&&Math.abs(p[i]-mid[0])>.12)loose++;}
  return [p.length/3,mesh.geometry.index.count,...min.map(x=>Math.round(x*1000)),...max.map(x=>Math.round(x*1000)),loose];
}
const EXPECTED={
  'g:loosepony':[50440,140490,-81,-285,-265,80,128,19,0],
  'g:longlayer':[28020,76980,-211,-466,-261,228,131,96,9084],
  'g:cornrows':[804,2280,-83,-86,-178,82,123,17,0],
  'g:mohawk':[10586,24798,-60,-56,-225,61,180,24,0],
  'g:buzz':[14464,32544,-82,-57,-170,82,129,26,0],
  'g:slick':[14816,33600,-95,-56,-198,95,134,17,0]
};
// Baseline captured from original main 0a55d1c before the coverage change (seed 42).
const ROOT_EXPECTED='0634757b483635970c38f489c923e1ba6968c48e07bbded63c1e54e76bee2fc6';
const rootHash=(H,fn)=>{
  const a=H.body.geometry.attributes.faceCoord,z=H.body.geometry.attributes.skinZone,hash=createHash('sha256');
  for(const s of STYLES)for(const ln of Object.values(HAIRLINES))for(const mode of ['physical','card']){
    const values=[];
    for(let i=0;i<a.count;i++){
      if(a.getY(i)<-2.4||a.getY(i)>3.2)continue;
      const ear=mode==='card'?undefined:z.getW(i);
      values.push(Math.round(fn(a.getX(i),a.getY(i),a.getZ(i),mode==='card'?s:{...s,ln},ear)*100000));
    }
    hash.update(JSON.stringify(values));
  }
  return hash.digest('hex');
};
test('authored GPU and card root eligibility is unchanged for all styles, all eight hairlines and both types of ear field',()=>{
  const actual=rootHash(realHuman(),hairGeometryRootAt);assert.equal(actual,ROOT_EXPECTED);
});
test('original procedural card silhouette on six authored styles, including Sienna ponytail, long hair, braids and mohawk',async()=>{
  const restore=withoutCanvas();
  try{
    const H=realHuman(),groom=createHairGen({THREE,H}),eye=['eye.L','eye.R'].map(n=>H.skeleton.bones.find(b=>b.name===n).position),mid=eye[0].clone().add(eye[1]).multiplyScalar(.5).toArray();
    for(const style of styles){
      H.S.hair={...MZANZI_PRESETS.Sienna.hair,style};await groom.update(true);const g=groom.meshes().hair;
      assert.ok(g,style+' geometry');assert.deepEqual(geomStats(g,mid),EXPECTED[style],style);
    }
    groom.dispose();
  }finally{restore();}
});
