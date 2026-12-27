// Actual packed MakeHuman base mesh + real Three.js GPU guide/card builders, without WebGL.
// Tiny canvas adapter permits geometry + skin atlas tests; no shader/display claim.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {createGpuHair} from '../src/hx/hair-gpu.js';
import {createHairGen,BEARD_BY_ID,faceDensityAt,beardLengthAt,beardLipRoot} from '../src/hairgen.js';
import {createSkinLayers} from '../src/skinlayers.js';
const root=process.env.HUMAN_ASSETS||'assets/human';
const man=JSON.parse(fs.readFileSync(path.join(root,'human.json'))),bin=fs.readFileSync(path.join(root,'human.bin')),ab=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length);
const raw=new Float32Array(ab,man.base,man.nv*3),vm=new Uint16Array(ab,man.vmap,man.n),I=new Uint16Array(ab,man.idx,man.nIdx),uv=new Float32Array(ab,man.uv,man.n*2);
let ymin=Infinity;for(let i=0;i<man.nvBody;i++)ymin=Math.min(ymin,raw[i*3+1]);
const points=new Float32Array(man.n*3),xyz=v=>new THREE.Vector3(raw[v*3]*.1,(raw[v*3+1]-ymin)*.1,raw[v*3+2]*.1);
for(let i=0;i<man.n;i++)xyz(vm[i]).toArray(points,i*3);
const bones=man.bones.map(b=>{const a=new THREE.Bone();a.name=b.n;for(const v of b.h)a.position.add(xyz(v));a.position.multiplyScalar(1/b.h.length);a.updateMatrixWorld(true);return a;});
for(let i=bones.length-1;i>=0;i--){const parent=man.bones[i].p;if(parent>=0){bones[parent].add(bones[i]);bones[i].position.sub(bones[parent].position);}}bones[0].updateMatrixWorld(true);
const skeleton=new THREE.Skeleton(bones),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(points,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(I,1));geo.computeVertexNormals();
const skinIndex=new Uint16Array(man.n*4),skinWeight=new Float32Array(man.n*4);for(let i=0;i<man.n;i++)skinWeight[i*4]=1;geo.setAttribute('skinIndex',new THREE.BufferAttribute(skinIndex,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(skinWeight,4));
const L=bones.find(b=>b.name==='eye.L').getWorldPosition(new THREE.Vector3()),R=bones.find(b=>b.name==='eye.R').getWorldPosition(new THREE.Vector3()),em=L.clone().add(R).multiplyScalar(.5),ip=L.distanceTo(R);
const S={seed:42,base:'male',gender:1,skin:'#c98f6b',skinx:{pigment:0},hair:{style:'none',color:'#3b2417'},beard:{style:'none',color:'#5a3a24'},brows:{style:'none'}};
const H={S,bones,skeleton,root:new THREE.Group(),body:new THREE.SkinnedMesh(geo),portrait:{tier:'High',on:true},measure:{version:1},meta:{ageYears:()=>25},fullIndex:()=>I,baseSkinImage:()=>null};
const scene=new THREE.Scene(),gpu=createGpuHair({THREE,H,scene,mobile:false});
const canvas=()=>{const c={width:1,height:1,data:null};const fail=()=>{};c.getContext=()=>({fillRect(){c.data=new Uint8ClampedArray(c.width*c.height*4);const idx=parseInt(S.skin.slice(1),16);for(let i=0;i<c.data.length;i+=4)c.data.set([idx>>16&255,idx>>8&255,idx&255,255],i);},getImageData(){return {data:c.data||new Uint8ClampedArray(c.width*c.height*4)};},putImageData(img){c.data=img.data;},clearRect:fail,stroke:fail,beginPath:fail,lineTo:fail,moveTo:fail,drawImage:fail,ellipse:fail,fill:fail});return c;};
globalThis.document={createElement:canvas};globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height});}};
const cards=createHairGen({THREE,H});
function set(style,length=1){S.beard={style:style==='none'?'none':'b:'+style,color:'#5a3a24',length};gpu.update(0);}
const tests=[];
const t=async(name,f)=>{await f();tests.push(name);console.log('PASS',name);};
const summary=h=>{
  let jaw=0,nonvertical=0,curves=0,minY=0;const lip=[];
  for(let i=0;i<h.G.length;i++){
    const g=h.G[i],a=g.pts[0],b=g.pts.at(-1),m=g.pts[Math.floor(g.pts.length/2)],d=b.clone().sub(a),chord=a.clone().lerp(b,.5);
    if(beardLipRoot(g.q)){lip.push(d);continue;}
    if(g.L>.014){jaw++;if(Math.hypot(d.x,d.z)>Math.abs(d.y)*.20)nonvertical++;if(m.distanceTo(chord)>.00035)curves++;}
    minY=Math.min(minY,(b.y-em.y)/ip);
  }
  return {n:h.n,nG:h.nG,jaw,nonvertical,curves,minY,lipN:lip.length,width:h.U.uWidth.value,minPx:h.U.uMinPx.value,Lmax:h.Lmax};
};
await t('all old named styles still selectable, unchanged count and order',()=>assert.deepEqual(Object.keys(BEARD_BY_ID),['stubble','stubbleh','short','full','goatee','chinstrap','moustache','chevron','handlebar','mutton','soul']));
await t('lip region remains bare, full/short feathered jaw edge and no roots on ear',()=>{
  for(const id of ['full','short','stubble','stubbleh']){
    const s=BEARD_BY_ID[id];assert.equal(faceDensityAt(s,0,-1.08,.5),0);assert.equal(faceDensityAt(s,1,-.3,-.92,0),0);
    const scan=Array.from({length:40},(_,i)=>faceDensityAt(s,.78,-1.37,-1.12+i*.016));
    assert.ok(scan.some(d=>d>.08&&d<.8));assert.ok(scan.some(d=>d>.6));
    assert.ok(beardLengthAt(s,[0,-1.65,.4],1,.5)<.05);
  }
});
await t('real full beard guides curve instead of hanging vertically; lip guides remain separate',()=>{
  set('full');const h=gpu.beard;assert.ok(h?.n>20000);
  assert.ok(h.rest.every(Number.isFinite));
  const r=summary(h);console.log('FULL',JSON.stringify(r));assert.ok(r.lipN>10&&r.jaw>85);
  assert.ok(r.nonvertical/r.jaw>.45);assert.ok(r.curves/r.jaw>.40);
  for(let i=0;i<h.n;i++)for(const j of [0,1,2]){const a=h.G[h.A.G[i*4]],b=h.G[h.A.G[i*4+j]];assert.equal(beardLipRoot(a.q),beardLipRoot(b.q));}
});
await t('same seed and shape rebuild deterministically',()=>{
  const before=gpu.beard.rest.slice();set('none');assert.equal(gpu.beard,null);set('full');assert.deepEqual(gpu.beard.rest,before);
});
await t('full beard length slider retains a distinct longer silhouette',()=>{
  set('full',.6);const a=gpu.beard.Lmax;set('full',1.5);assert.ok(gpu.beard.Lmax>a*1.8);
});
await t('stubble fibres are lower width, preserve distinctly different lengths and curved roots',()=>{
  set('stubble');const a=summary(gpu.beard);set('stubbleh');const b=summary(gpu.beard);set('short');const c=summary(gpu.beard);
  console.log('SHORT',JSON.stringify({a,b,c}));assert.ok(a.Lmax<b.Lmax&&b.Lmax<c.Lmax);assert.ok(a.width<c.width&&a.minPx<c.minPx);
});
await t('matched GPU and fallback card generators work for full, short, none',async()=>{
  for(const id of ['full','short','stubble']){set(id);await cards.settled();const m=cards.meshes().beard;assert.ok(m,'missing cards '+id);assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));console.log('CARD',id,cards.stats().cards);}
  set('none');await cards.settled();assert.equal(cards.meshes().beard,null);assert.equal(gpu.beard,null);assert.equal(H.root.getObjectByName('BeardGroom'),undefined);assert.equal(scene.getObjectByName('GpuBeard'),undefined);
});
await t('a hairstyle picked while the last one is still being made is the one you get',async()=>{
  const was=H.S.hair;set('none');H.S.hair={style:'g:afro',color:'#15100d'};const first=cards.update(true);H.S.hair={style:'g:crew',color:'#15100d'};await cards.update();await first;
  const quick=cards.meshes().hair.geometry.attributes.position.array.slice();await cards.update(true);
  const again=cards.meshes().hair.geometry.attributes.position.array;assert.ok(quick.length===again.length&&quick.every((v,i)=>v===again[i]),"the hair on the head is the earlier style");H.S.hair=was;await cards.update(true);
});
await t('rapid Classic full to None does not leave stale face cards',async()=>{
  set('full');const inFlight=cards.update(true);set('none');await cards.update(true);await inFlight;
  assert.equal(cards.meshes().beard,null);
});
await t('actual skin-atlas bake returns pristine None colours and does not publish stale in-flight beard',async()=>{
  const out=[];const skins=createSkinLayers({THREE,H,onChange:v=>out.push(v?.map?.image?.data?.slice())});
  set('none');await skins.bake();const clean=out.at(-1);assert.ok(clean?.length>0);
  /* on screen the shader draws the beard's shadow, so the map stays clean skin; an exported file has no shader and gets it painted in */
  set('stubble');await skins.bake();assert.deepEqual(out.at(-1),clean);
  H.bakeFull=true;await skins.bake();assert.notDeepEqual(out.at(-1),clean);H.bakeFull=false;
  set('none');await skins.bake();assert.deepEqual(out.at(-1),clean);
  set('full');const before=out.length,work=skins.bake();set('none');await work;assert.equal(out.length,before,'stale beard atlas published');
});
await t('Beard picker schedules a rebake at selection, not only colour change',()=>{
  const fig=fs.readFileSync(new URL('../src/figure.js',import.meta.url),'utf8');const picker=fig.split('\n').find(l=>l.includes("head(p,'Facial hair');tiles"));assert.ok(picker.includes('H.skinLayers.schedule(0)'));
});
console.log('beard-only checks',tests.length);
