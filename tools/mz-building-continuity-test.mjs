import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {buildGeometry} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Blocks, BYTES, detailedBuildingsVisible, skylineMaterial} from '../projects/templates/open-world/skyline.js';

const fixtures = ['capetown/t_1_5','capetown/t_4_6','capetown/t_2_6','johannesburg/t_-3_-6','durban/t_0_0'];
function orientations(g) {
  const {position:P,normal:N,aFacade:F}=g.attributes, I=g.index.array;
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), v=new THREE.Vector3();
  let tested=0, inward=0;
  for(let i=0;i<I.length;i+=3) {
    const [j,k,l]=I.subarray(i,i+3);
    if(![j,k,l].every(q=>F.getZ(q)>0))continue; // ordinary wall surfaces, not fittings
    a.fromBufferAttribute(P,j); b.fromBufferAttribute(P,k).sub(a);
    c.fromBufferAttribute(P,l).sub(a); v.fromBufferAttribute(N,j);
    const facing=b.cross(c).dot(v);
    if(Math.abs(facing)<1e-6)continue;
    tested++; if(facing<0)inward++;
  }
  return {tested,inward};
}
test('clockwise and counter-clockwise footprint walls both have outward triangle fronts',()=>{
  const entry={id:42,k:'house',h:8,p:[100,100,240,100,240,210,100,210]};
  const tile=b=>({tx:0,tz:0,size:1000,region:'capetown',buildings:[b],areas:[]});
  const reversed={...entry,p:[100,210,240,210,240,100,100,100]};
  for(const b of [entry,reversed]) {
    const {geometry:g}=buildGeometry(tile(b),()=>0,null,{mid:true});
    assert.deepEqual(orientations(g),{tested:8,inward:0});
    g.dispose();
  }
});
test('mapped wall winding agrees with authored outward normals across five actual SA tiles',()=>{
  let tested=0;
  for(const fixture of fixtures) {
    const t=JSON.parse(fs.readFileSync(new URL('../data/world/za/'+fixture+'.json',import.meta.url),'utf8'));
    t.region=fixture.split('/')[0];
    const h=new HeightField(t),{geometry:g}=buildGeometry(t,(x,z)=>h.at(x,z),null,{mid:true});
    const a=orientations(g); console.log(fixture,a);
    assert.equal(a.inward,0,fixture); assert.ok(a.tested>1000,fixture);
    tested+=a.tested; g.dispose();
  }
  assert.ok(tested>50000);
});
test('packed and detailed tile owners swap only at opaque readiness; no duplicate building representation',()=>{
  const buf=new ArrayBuffer(2*BYTES),I=new Int16Array(buf),U=new Uint8Array(buf);
  [[12,20,104,220],[1200,1600,1800,400]].forEach((q,i)=>{I.set(q,i*8);U.set([20,30,90,1,180,150,130,3],i*16+8);});
  const B=new Blocks(buf),t={state:'building',lod:'mid',key:'0_0',mBld:{userData:{u:{uFade:{value:1}}}}};
  const w={origin:{x:0,z:0},tiles:new Map([[t.key,t]])};
  const state=(visible,shown)=>{B.update(w);assert.equal(detailedBuildingsVisible(t,B),visible);assert.equal(B.shown,shown);};
  state(false,2);
  t.state='ready';state(true,1);
  t.lod='far';state(false,2);
  t.lod='near';state(true,1);
  w.tiles.delete(t.key);B.update(w);assert.equal(B.shown,2);
  assert.equal(detailedBuildingsVisible({state:'building',lod:'near',key:'5_5'},B),true);
  assert.equal(detailedBuildingsVisible({state:'building',lod:'near',key:'0_0'},null),true);
  // The entire 16m foundation belongs to the proxy culling box.
  assert.ok(B.sectors[0].mesh.geometry.boundingBox.min.y<=10.4-16);
  B.dispose();
});
test('skyline filtering uses a full-opacity threshold and derivative-filtered world-scale surface variation',()=>{
  const buf=new ArrayBuffer(BYTES);new Int16Array(buf).set([5,5,10,40]);new Uint8Array(buf).set([20,20,0,1,140,140,140,1],8);
  const B=new Blocks(buf),t={state:'ready',lod:'mid',key:'0_0',mBld:{userData:{u:{uFade:{value:.95}}}}};
  const w={origin:{x:0,z:0},tiles:new Map([[t.key,t]])};
  B.update(w);assert.equal(B.shown,1);
  t.mBld.userData.u.uFade.value=1;B.update(w);assert.equal(B.shown,0);
  const m=skylineMaterial(),sh={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(sh);
  assert.match(sh.fragmentShader,/cn2\(masonry\)/);assert.match(sh.fragmentShader,/fwidth\(masonry.x\)/);assert.match(sh.fragmentShader,/cn2\(q\+vSeed\*91\.\)/);
  assert.ok(!m.transparent&&m.depthWrite);m.dispose();B.dispose();
});

test('packed foundations reach the real fine and coarse distant terrain underneath every regional skyline footprint',async()=>{
  const {Horizon}=await import('../projects/templates/open-world/horizon.js');
  let total=0, corrected=0;
  for(const city of ['capetown','johannesburg','durban']) {
    const p=new URL('../data/world/za/'+city+'/',import.meta.url);
    const json=name=>JSON.parse(fs.readFileSync(new URL(name,p),'utf8'));
    const bytes=fs.readFileSync(new URL('blocks.bin',p)),buf=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
    const H=new Horizon(json('horizon.json'),city==='capetown'?json('peaks.json'):null,buf),B=H.blocks;
    const A=new Int16Array(buf),U=new Uint8Array(buf);
    let extendsN=0, max=0, noGround=0, bad=0;
    for(let i=0;i<B.count;i++) {
      const q=i*8,r=i*16,a=U[r+10]/255*Math.PI,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),w=U[r+8]/4,d=U[r+9]/4;
      const ground=H.floorUnder(A[q],A[q+1],w*c+d*s,w*s+d*c);
      if(!Number.isFinite(ground)){noGround++;continue;}
      const depth=B.depths[i];
      if(A[q+2]/10-depth>ground+1e-5)bad++;
      if(depth>16)extendsN++;
      max=Math.max(max,depth);
    }
    console.log(city,{count:B.count,extendsN,max,noGround,bad});
    assert.equal(bad,0,city);assert.equal(noGround,0,city);assert.ok(extendsN>0,city);
    total+=B.count;corrected+=extendsN;H.dispose();
  }
  assert.ok(total>100000&&corrected>0);
});
