import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {spaza,h1,Stalls,SPAZA} from '../projects/templates/open-world/stalls.js';
import {shapes} from '../projects/templates/open-world/streetlife.js';
import {nativeLabelRect} from '../projects/templates/open-world/package-art.js';
import {foregroundAtlas} from '../projects/templates/open-world/shopdepth.js';
import {packageMaterial,shelfSlotLabel,atlasUV} from '../projects/templates/open-world/native-package-surfaces.js';
import {inShadow} from '../projects/templates/open-world/ground.js';
const known=['ffcb999e62d12cc959c563497507ee170735fd024f5960411ad2cb3a7a87e4c3','f8ef40b2c0cf9b4b2bf96347ca981ca704e32c12f68c97107be6a034f3d45f71','8e97556501542eeb5d9f962263ba9bd6758c4e4826a2d08b37d52b5f02f1d736','6c642647c9f60af0474228ed1d652875fb1892115b3f43298315de38f389ae9b','4018fa19fe6cf57183de153adbf980a2ce562ab057f7d6e405e29c38de31814b','5e1a4ec8558351a56ea5013f908140c47c8cb07721f29cb30e627ff04135dbe9'];
const hash=g=>{const h=createHash('sha256');for(const k of ['position','normal','color'])h.update(Buffer.from(g.attributes[k].array.buffer));return h.digest('hex');};
const cell=(u,v)=>u<0?-1:Math.floor(u*4)+4*Math.floor((1-v)*8);
function triangles(g){
  const a=g.attributes.pantryUV,p=g.attributes.position,n=g.attributes.normal;
  assert.equal(a.count,p.count);assert.ok(a.normalized);assert.equal(a.array.byteLength,p.count*4);
  const out=[];
  for(let i=0;i<a.count;i+=3){
    const c=[i,i+1,i+2].map(j=>cell(a.getX(j),a.getY(j)));
    assert.equal(c[0],c[1]);assert.equal(c[0],c[2]);
    if(c[0]>=0){assert.ok(c[0]<28);out.push({i,cell:c[0],x:p.getX(i),y:p.getY(i),z:p.getZ(i),ny:n.getY(i),nz:n.getZ(i),nx:n.getX(i)});}
  }
  return out;
}
test('all six genuine spaza geometries have exact pre-change vertex/normal/color hashes',()=>{
  for(let i=0;i<6;i++)assert.equal(hash(spaza(i)),known[i]);
  assert.equal(SPAZA.length,9);
});
test('native shelf labels cover all 28 atlas cells across actual six variant geometry',()=>{
  const all=new Set;
  for(let i=0;i<6;i++)for(const t of triangles(spaza(i)))all.add(t.cell);
  assert.deepEqual([...all].sort((a,b)=>a-b),Array.from({length:28},(_,i)=>i));
});
test('counter bread labels occupy exactly six top triangles on decorative display; no till, jars, floor, walls or caps',()=>{
  for(let v=0;v<6;v++){const T=triangles(spaza(v)), bread=T.filter(t=>t.cell===14&&t.x>.2&&t.x<.52&&t.z<-.2&&t.z>-.9&&t.y>1&&t.y<1.1);
    assert.equal(bread.length,6);assert.ok(bread.every(t=>t.ny>.99));
    assert.ok(T.every(t=>t.z<-1.14||t.x>1.9||bread.includes(t)));
  }
});
test('legacy slot determinism & exact cell applicability; gap threshold unchanged',()=>{
  for(let v=0;v<6;v++)for(let r=0;r<5;r++)for(let i=0;i<26;i++){const q=h1(i,r,v);if(q>.93)continue;
    const round=Math.floor(i/4+r)%3===0,id=shelfSlotLabel(i,r,v,h1,round);
    assert.ok(nativeLabelRect(id));assert.equal(id,shelfSlotLabel(i,r,v,h1,round));
    const [u,v0]=atlasUV(id,0,0),[u1,v1]=atlasUV(id,1,1);assert.ok(u1>u&&v1>v0);
    assert.equal(cell(u,v0),cell(u1,v1));
  }
});
test('real InstancedMesh source table geometry preserved; only two cold-drink body sides labeled, cups/necks/table and furniture unlabelled',()=>{
  const G=shapes();
  const hashes={chair:'6c990e1c1d371dd41b313e277b723130cbc67dab25d233b34858cabce4647bd1',crate:'1570d2919f77dd259c8e973dd4f417082b998b0a9115993c2c4792e2fa21f746',table:'36d9a2d556180e752c6c58f5dd6010640208846180438284be0677c92ac4cfca',shade:'51f627145092e694198e0692b2d43e2f05b5c9e438f9bf0768e319433740bfa0'};
  for(const k of Object.keys(G)){assert.equal(hash(G[k]),hashes[k]);assert.equal(G[k].hasAttribute('pantryUV'),k==='table');}
  const T=triangles(G.table);assert.equal(T.length,28);assert.ok(T.every(t=>t.cell===25&&Math.abs(t.ny)<.05&&t.y<.661&&t.y>.509));
});
test('actual standard material shader extends shared texture and mountain shading, retains fallback and distinct cache key',()=>{
  const m=inShadow(packageMaterial(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}))), base=inShadow(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}));
  const sh={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  m.onBeforeCompile(sh);
  assert.match(sh.vertexShader,/vPantryUV=pantryUV/);
  assert.match(sh.fragmentShader,/if\(uFrontLabelsReady > .5 && vPantryUV.x >= 0\.\) diffuseColor.rgb=texture2D/);
  assert.equal(sh.uniforms.uFrontLabels,foregroundAtlas().uFrontLabels);
  assert.equal(sh.uniforms.uFrontLabelsReady,foregroundAtlas().uFrontLabelsReady);
  assert.match(sh.fragmentShader,/uNight/);
  assert.notEqual(m.customProgramCacheKey(),base.customProgramCacheKey());
});
test('actual Stalls.meshFor shares one labeled mesh/material for spazas without changing other shop rendering',()=>{
  const prior=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
  try{
    const S=new Stalls({}),make=(kind,name,variant=2)=>S.meshFor({kind,name,variant,yaw:0}), a=make('spaza','test'),b=make('spaza','test2'),j=make('jeweller','test3');
    const body=g=>g.children.find(m=>m.geometry?.attributes?.color&&m.geometry.attributes.position.count>100);
    assert.equal(body(a).geometry,body(b).geometry);assert.equal(body(a).material,body(b).material);
    assert.equal(body(a).material,S.pantryMat);assert.equal(body(j).material,S.mat);
    assert.notEqual(S.mat,S.pantryMat);assert.equal(body(j).geometry.hasAttribute('pantryUV'),false);
  }finally{globalThis.document=prior;}
});
test('actual atlas UV lettering orientation: front boxes, inward side shelves, top bread and visible bottle front',()=>{
  let counts={front:0,side:0,top:0,bottle:0};
  const verify=(g,choose,uCoord,vCoord)=>{
    const p=g.attributes.position,a=g.attributes.pantryUV,n=g.attributes.normal;
    for(let i=0;i<a.count;i+=3) {
      if(a.getX(i)<0||![i,i+1,i+2].every(j=>choose(p,n,j)))continue;
      for(let j=i;j<i+3;j++)for(let k=j+1;k<i+3;k++){
        const du=uCoord(p,k)-uCoord(p,j),dv=vCoord(p,k)-vCoord(p,j);
        if(Math.abs(du)>.001){assert.ok((a.getX(k)-a.getX(j))*du>0);counts[choose.key]++;}
        if(Math.abs(dv)>.001){assert.ok((a.getY(k)-a.getY(j))*dv>0);counts[choose.key]++;}
      }
    }
  };
  const front=Object.assign((p,n,j)=>p.getZ(j)<-1.14&&n.getZ(j)>.999,{key:'front'});
  const side=Object.assign((p,n,j)=>p.getX(j)>1.9&&n.getX(j)<-.999,{key:'side'});
  const top=Object.assign((p,n,j)=>p.getY(j)>1&&p.getY(j)<1.1&&n.getY(j)>.999,{key:'top'});
  verify(spaza(2),front,(p,j)=>p.getX(j),(p,j)=>p.getY(j));
  verify(spaza(2),side,(p,j)=>p.getZ(j),(p,j)=>p.getY(j));
  verify(spaza(2),top,(p,j)=>p.getX(j),(p,j)=>-p.getZ(j));
  // Front half of each actual seven-sided cold-drink bottle reads left->right from +Z.
  const bottle=Object.assign((p,n,j)=>n.getZ(j)>.1&&Math.abs(n.getY(j))<.01,{key:'bottle'});
  verify(shapes().table,bottle,(p,j)=>p.getX(j),(p,j)=>p.getY(j));
  assert.ok(Object.values(counts).every(n=>n>0),JSON.stringify(counts));
});
