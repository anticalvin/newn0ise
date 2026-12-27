// Real mesh coverage, authored negative space, and actual Three material shader assembly.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import * as THREE from 'three';
import {skinZones,patchSkinShader} from '../src/portrait.js';
import {hairlineAt,HAIRLINES,HAIRLINE_GLSL} from '../src/hx/hairline.js';
import {specFor,STYLES} from '../src/hairgen.js';
import {specFor as strandStyle} from '../src/hx/hair-gpu.js';

function realHead() {
  const assets=new URL('../assets/human/',import.meta.url),m=JSON.parse(fs.readFileSync(new URL('human.json',assets))),buf=fs.readFileSync(new URL('human.bin',assets));
  const ab=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),reference=new Float32Array(ab,m.base,m.nv*3),vmap=new Uint16Array(ab,m.vmap,m.n);
  const geo=new THREE.BufferGeometry(),pos=new Float32Array(m.n*3);
  for(let i=0;i<m.n;i++)for(let k=0;k<3;k++)pos[i*3+k]=.1*reference[vmap[i]*3+k];
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const eye=side=>{const ids=m.bones.find(b=>b.n==='eye.'+side).h,v=new THREE.Vector3();
    for(const i of ids)v.add(new THREE.Vector3().fromArray(reference,i*3));
    return v.multiplyScalar(.1/ids.length);};
  skinZones(THREE,geo,eye('L'),eye('R'),vmap);
  return geo;
}
test('shared crew cut on the actual mapped body: covered crown, both temples and nape; no ear or forehead paint',()=>{
  const geo=realHead(), f=geo.getAttribute('faceCoord'),z=geo.getAttribute('skinZone'),crew=specFor('short03');
  const groups={crown:[],left:[],right:[],nape:[],ear:[],forehead:[]};
  for(let i=0;i<f.count;i++){
    const x=f.getX(i),y=f.getY(i),d=f.getZ(i),ear=z.getW(i),a=hairlineAt(x,y,d,crew,ear);
    if(Math.abs(x)<.75&&y>1.65&&d<-.1)groups.crown.push(a);
    if(Math.abs(x)>.95&&y>.12&&y<.8&&d<-.74&&d>-1.05&&ear>.09)groups[x<0?'left':'right'].push(a);
    if(d<-1.7&&y>-.9&&y<-.45&&Math.abs(x)<.75)groups.nape.push(a);
    if(Math.abs(x)>.8&&ear===0&&y>-1.6&&y<1.1)groups.ear.push(a);
    if(Math.abs(x)<.65&&y>.1&&y<.8&&d>-.2)groups.forehead.push(a);
  }
  for(const k of ['crown','left','right','nape']){assert.ok(groups[k].length>=5,k);assert.ok(Math.min(...groups[k])>.9,k);}
  assert.ok(groups.ear.length>600);assert.ok(groups.forehead.length>100);
  assert.equal(Math.max(...groups.ear),0);assert.equal(Math.max(...groups.forehead),0);
});
test('both temple transitions hug, but never paint, the actual ear; all hairlines preserve its outline',()=>{
  for(const ln of Object.values(HAIRLINES))for(const side of [-1,1])assert.equal(hairlineAt(side*1.2,.55,-1.05,{ln},0),0);
  for(const side of [-1,1]){
    const a=[0,.03,.06,.09,.12,.20].map(e=>hairlineAt(side*1.2,.55,-1.05,specFor('short03'),e));
    a.forEach((v,i)=>i&&assert.ok(v>a[i-1],String(a)));assert.ok(a[2]>.34&&a[3]>.65&&a[4]>.87);
  }
});
test('all groom and legacy library styles resolve to the same authored spec in both renderers',()=>{
  assert.equal(specFor('none'),null);assert.equal(specFor('g:missing'),null);
  for(const {id} of STYLES)assert.equal(strandStyle('g:'+id),specFor('g:'+id));
  for(const id of ['short03','elvs_braided_rows','elvs_short_side_do','ponytail01'])assert.equal(strandStyle(id),specFor(id));
  assert.equal(specFor('elvs_braided_rows').special,'cornrows');
  assert.equal(hairlineAt(.8,1.8,-1,specFor('g:mohawk'),1),0);
  assert.equal(hairlineAt(.05,1.8,-1,specFor('g:mohawk'),1),1);
  assert.equal(hairlineAt(.8,1.8,-1,specFor('g:buzz'),1),1);
});
test('real skin shader injects a textured root layer independent of portrait detail instead of grey/skin gaps',()=>{
  const m=new THREE.MeshPhysicalMaterial(),sh={...THREE.ShaderLib.physical,uniforms:{}};patchSkinShader(THREE,m,{});m.onBeforeCompile(sh);
  assert.ok(sh.fragmentShader.includes(HAIRLINE_GLSL));
  // Ear distance is not hair coverage: a bare forehead is normally *far* from the ear.
  assert.ok(!sh.fragmentShader.includes('vZone.w*uScalp'));assert.ok(sh.fragmentShader.includes('smoothstep(.2,.9,rootCover)'));
  assert.match(sh.fragmentShader,/if\(uScalp>\.01&&vZone\.w>\.001\)/);
  assert.match(sh.fragmentShader,/full\*mix\(\.93\+\.055\*st,\.88\+\.105\*dots,rf\)/);
  assert.match(sh.fragmentShader,/diffuseColor\.rgb=mix\(diffuseColor\.rgb,uScalpCol,/);
  assert.match(sh.fragmentShader,/if\(uPart\.y<-\.5\)/);assert.match(sh.fragmentShader,/if\(uPart\.y>\.5\)/);
});
