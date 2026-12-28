import {finishes,bakeFinish} from './finishes.js';
import {scalarMapPreview,reliefInput} from './material-map-view.js';
/* Material tab for 3D: a live preview, quick materials, evolving variations, CC0 PBR textures and HDRIs from Poly Haven,
   and physical-material layers (clear coat, sheen, glass, iridescence, anisotropy). Everything is three.js MeshPhysicalMaterial.
   Poly Haven assets are CC0 (https://polyhaven.com/license). Nothing is bundled: they load from their CDN on demand. */
import {buildMaps,texturesFor,fillMaterial} from './nodemat.js';
import {createPainter} from './matpaint.js';
import {PEN} from './pen.js';
import {cleanMP} from './sigil.js';
import {LOOKS,findLook,bake,faceAxis,longAxis,uvAt} from './model/surfaces.js';
import {parseColor} from './model/eval.js';

const API='https://api.polyhaven.com';
const J=new Map();
const getJSON=async u=>{if(!J.has(u))J.set(u,fetch(u).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).catch(e=>{J.delete(u);throw e;}));return J.get(u);};
const thumb=(id,w=200,h=200)=>'https://cdn.polyhaven.com/asset_img/thumbs/'+id+'.png?width='+w+'&height='+h;
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('image'));i.src=u;});
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
const rnd=(a,b)=>a+Math.random()*(b-a);
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
const lsGet=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export const PB={cc:0,ccr:.15,sh:0,shc:'#ffffff',shr:.5,tr:0,th:1,ior:1.5,iri:0,iriI:1.3,an:0,spi:1,atc:'#ffffff',atd:0,em:0,emc:'#ffffff',col:null,met:null,rou:null,opa:1};
const norm=p=>({...PB,...(p||{})});
export const RECIPES=[
  ['Glass',{tr:1,rou:0,met:0,th:1.2,col:'#ffffff'}],['Frosted',{tr:1,rou:.42,met:0,th:1,col:'#ffffff'}],['Ice',{tr:1,rou:.22,ior:1.31,th:2,col:'#d6f1ff',met:0}],['Bubble',{tr:1,rou:0,iri:1,iriI:1.3,th:.4,ior:1.05,col:'#ffffff',met:0}],
  ['Car paint',{col:'#b3121b',met:.6,rou:.35,cc:1,ccr:.03}],['Candy',{col:'#ff3d7f',met:0,rou:.18,cc:1,ccr:.05}],['Pearl',{col:'#f2ece4',met:0,rou:.3,iri:1,iriI:1.6,cc:.6}],['Velvet',{col:'#5a1030',met:0,rou:.95,sh:1,shc:'#ff9ac0',shr:.35}],
  ['Gold',{col:'#ffc34d',met:1,rou:.22}],['Brushed steel',{col:'#c9ccd1',met:1,rou:.38,an:1}],['Copper',{col:'#d17a4f',met:1,rou:.28}],['Obsidian',{col:'#08080a',met:.1,rou:.05,cc:1,ccr:.02}],['Rubber',{col:'#232323',met:0,rou:.85}],['Neon tube',{col:'#111111',met:0,rou:.3,em:2.2,emc:'#9bf6ff'}],
  ['Smoked glass',{tr:1,rou:.04,met:0,th:1.6,col:'#6d7178'}],['Emerald',{tr:.92,rou:.03,met:0,th:2.4,ior:1.58,col:'#2fbf83',cc:1,ccr:.02}],['Amber',{tr:.9,rou:.1,met:0,th:2.2,ior:1.54,col:'#f09a2e'}],
  ['Chrome',{col:'#f4f5f7',met:1,rou:.03}],['Black chrome',{col:'#2b2c30',met:1,rou:.08}],['Silver',{col:'#e6e7ea',met:1,rou:.2}],['Rose gold',{col:'#e7a894',met:1,rou:.2}],['Titanium',{col:'#8d8a86',met:1,rou:.42}],['Anodised',{col:'#3b5fc4',met:1,rou:.34}],
  ['Ceramic',{col:'#f3f2ee',met:0,rou:.22,cc:1,ccr:.04}],['Piano black',{col:'#050506',met:0,rou:.12,cc:1,ccr:0}],['Oil film',{col:'#16171b',met:.85,rou:.12,iri:1,iriI:1.9,cc:1,ccr:.02}],['Hologram',{col:'#dfe3ea',met:1,rou:.16,iri:1,iriI:2.1}],
  ['Clay',{col:'#b9735a',met:0,rou:.95}],['Plaster',{col:'#e9e6df',met:0,rou:1}],['Soft plastic',{col:'#e8e9ec',met:0,rou:.5}],['Suede',{col:'#7a6552',met:0,rou:1,sh:.8,shc:'#e8cda8',shr:.5}],['Satin',{col:'#8e95a8',met:.2,rou:.45,sh:1,shc:'#ffffff',shr:.25}],
  ['Lamp',{col:'#fff4df',met:0,rou:.5,em:1.6,emc:'#ffe2b0'}],['Ember',{col:'#1a0a05',met:0,rou:.7,em:1.8,emc:'#ff5a1f'}]
];
/* picker order: what you see is one library, filtered by feel */
const FAMILIES=[['Glass',['Glass','Frosted','Smoked glass','Ice','Bubble','Emerald','Amber']],['Metal',['Chrome','Black chrome','Silver','Gold','Rose gold','Copper','Brushed steel','Titanium','Anodised']],
  ['Gloss',['Ceramic','Piano black','Car paint','Candy','Pearl','Obsidian','Oil film','Hologram']],['Soft',['Soft plastic','Clay','Plaster','Rubber','Velvet','Suede','Satin']],['Glow',['Neon tube','Lamp','Ember']]];
/* Looks with a surface (wood, brick, leather…) are drawn here on the device from src/model/surfaces.js, the same source the model scripts and the
   command line use. They travel as a texture whose id starts with n0: so saving, undo, tiling and My materials need nothing extra. */
const LOOKID=n=>'n0:'+n,lookName=n=>n[0].toUpperCase()+n.slice(1);
export const SURFACES=Object.entries(LOOKS).filter(([,l])=>l[4]&&l[4].pattern).map(([n,l])=>[n,l[0]]);
export const lookPbr=n=>{const l=findLook(n),x=l[4]||{};return {...PB,cc:x.coat||0,ccr:x.coat_rough??.05,sh:x.sheen||0,shc:l[1],tr:x.glass||0,ior:x.ior||1.5,iri:x.iridescence||0,col:x.pattern?null:l[1],met:x.pattern?null:l[2],rou:x.pattern?null:l[3]};};
export function lookMaps(THREE,n,size=512){
  const l=findLook(n);if(!l||!l[4]?.pattern)return null;const x=l[4],color=parseColor(l[1]);
  const b=bake({color,metallic:l[2],roughness:l[3],pattern:{kind:x.pattern,color2:x.color2?parseColor(x.color2):color.map(v=>v*.72),scale:x.scale||.5,bump:(x.bump||0)/1000}},size);
  const tex=(rgb,srgb)=>{const cv=document.createElement('canvas');cv.width=cv.height=size;const g=cv.getContext('2d'),id=g.createImageData(size,size);for(let i=0,j=0;i<rgb.length;i+=3,j+=4){id.data[j]=rgb[i];id.data[j+1]=rgb[i+1];id.data[j+2]=rgb[i+2];id.data[j+3]=255;}g.putImageData(id,0,0);
    const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;return t;};
  const orm=tex(b.orm);return {map:tex(b.color,true),roughnessMap:orm,metalnessMap:orm,...(b.normal?{normalMap:tex(b.normal)}:{})};
}
/* objects without a UV map get one by projecting from the side each point faces, sized so 1 is the object's longest side */
export function boxUVs(THREE,geo){
  const p=geo.attributes.position;if(!p)return false;if(!geo.attributes.normal)geo.computeVertexNormals();const n=geo.attributes.normal;geo.computeBoundingBox();const s=geo.boundingBox.getSize(new THREE.Vector3()),big=Math.max(s.x,s.y,s.z)||1,long=longAxis([s.x,s.y,s.z]),uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const q=uvAt([p.getX(i)/big,p.getY(i)/big,p.getZ(i)/big],faceAxis([n.getX(i),n.getY(i),n.getZ(i)]),long);uv[i*2]=q[0];uv[i*2+1]=q[1];}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));return true;
}
/* a small photo studio to light swatches: a wide softbox above, a strip on each side, a dark room */
export function photoStudio(THREE){
  const room=new THREE.Scene();room.background=new THREE.Color(0x15161a);const panel=(w,h,x,y,z,k)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(k,k,k),side:THREE.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);room.add(p);};
  panel(6,3.4,0,5,1.6,9);panel(1.2,6,-5,.5,2,6);panel(.8,5,5,0,.5,4);panel(8,1,0,-4,3,.7);panel(5,3,0,1,-6,1.2);return room;
}
export const recipeMP=d=>{const p={metalness:d.met==null?0:d.met,roughness:d.rou==null?.5:d.rou};
  if(d.cc)p.clearcoat=d.cc;if(d.ccr!=null&&d.cc)p.clearcoatRoughness=d.ccr;if(d.sh){p.sheen=d.sh;p.sheenRoughness=d.shr==null?.5:d.shr;if(d.shc)p.sheenColor=d.shc;}
  if(d.tr){p.transmission=d.tr;p.thickness=d.th||1;p.ior=d.ior||1.5;}if(d.iri){p.iridescence=d.iri;p.iridescenceIOR=d.iriI||1.4;}if(d.an)p.aniso=d.an;
  if(d.em>0){p.emissive=d.emc||'self';p.ei=d.em;}return cleanMP(p)||p;};
const SHAPES=['Ball','Cube','Knot','Torus','Plane'];
// Labels only: keep the serialized properties and the presets shared by Sigil unchanged.
const TRANSMISSIVE={
  Glass:['Clear glass','A sharp view through glass','clear'],
  Frosted:['Frosted glass','Diffused light and blurred detail','frosted'],
  Ice:['Blue ice','Cool tint and soft refraction','ice'],
  Bubble:['Iridescent bubble','Thin glass with a coloured edge','bubble']
};
const presetName=n=>TRANSMISSIVE[n]?.[0]||n;
const activeRecipe=o=>o?.pbr&&!o.ptex&&!o.nmat
  ? RECIPES.find(([,d])=>Object.keys(PB).every(k=>Object.is(o.pbr[k]??PB[k],d[k]??PB[k])))?.[0] : null;

/* put the physical values onto one material */
export function physProps(THREE,m,P){
  if(!m||!m.isMeshPhysicalMaterial)return;
  m.clearcoat=P.cc;m.clearcoatRoughness=P.ccr;m.sheen=P.sh;m.sheenColor.set(P.shc);m.sheenRoughness=P.shr;
  m.transmission=P.tr;m.thickness=P.th;m.ior=P.ior;m.iridescence=P.iri;m.iridescenceIOR=P.iriI;m.anisotropy=P.an;
  m.specularIntensity=P.spi;m.attenuationColor.set(P.atc);m.attenuationDistance=P.atd>0?P.atd:Infinity;
  if(P.em>0){m.emissive.set(P.emc);m.emissiveIntensity=P.em;}else if(m.userData.pbOrig){m.emissive.copy(m.userData.pbOrig.emissive);m.emissiveIntensity=m.userData.pbOrig.emissiveIntensity;}
  if(P.col!=null)m.color.set(P.col);if(P.met!=null)m.metalness=P.met;if(P.rou!=null)m.roughness=P.rou;
  if(P.opa<1){m.transparent=true;m.opacity=P.opa;}else if(m.opacity<1&&!m.userData.pbOrig?.transparent){m.opacity=1;m.transparent=!!(m.userData.pbOrig&&m.userData.pbOrig.transparent);}
  m.needsUpdate=true;
}


// Keep the Physical shader variant when copying the Standard surface properties.
// Three's Standard copy resets defines to STANDARD-only, which breaks IOR and transmission.
export function standardToPhysicalMaterial(THREE,source){
  if(!source.isMeshStandardMaterial||source.isMeshPhysicalMaterial)return source;
  const physical=new THREE.MeshPhysicalMaterial(),defines=physical.defines,userData=source.userData;
  try{source.userData={};THREE.MeshStandardMaterial.prototype.copy.call(physical,source);}
  finally{source.userData=userData;}
  physical.defines=defines;
  physical.userData={pbOrig:{color:physical.color.clone(),metalness:physical.metalness,roughness:physical.roughness,
    emissive:physical.emissive.clone(),emissiveIntensity:physical.emissiveIntensity,transparent:physical.transparent}};
  return physical;
}

export function createMatStudio(c){
  const {THREE,RoomEnvironment,el,btn,sliderRow,chipRow,sec,toast,objById,S,bump,MAT,SURF,ngApply,ngClear,openGraph,setEnvHdr,pane,dom,camera,controls,LGT,renderScene,fxOpen,gotoTab,peek,openLook,openWorkshop,chooseSceneObject,sigilUse,undo,redo,commit}=c;
  const meshes=o=>{const out=[];if(!o||!o.holder)return out;o.holder.traverse(n=>{if(n.isMesh&&!n.isSplatMesh&&n.geometry&&n.material&&!(n.userData&&n.userData.noView))out.push(n);});return out;};
  const cur=()=>objById(S.sel); // A screen-effect target is not a material selection.
  const surfaceOk=o=>o&&o.kind!=='viz'&&o.kind!=='splat';

  const finish={name:'Verdigris',wear:.5,scale:6,seed:42};
  const PNT=createPainter({THREE,dom,camera,controls,meshesOf:meshes,inInspectionView:c.inInspectionView,prepare:o=>{if(!surfaceOk(o)){toast('This kind of object has no surface to paint.');return false;}upgrade(o);return true;},toast,S,bump,getObj:cur,onChange:()=>{}});
  /* ---- turn the object's standard materials into physical ones (same look, more features) ---- */
  function upgrade(o){
    let changed=false;
    const had={mat:clone(o.mat),surf:o.surf?{...o.surf}:null,ng:clone(o.nmat)};
    const todo=[];
    meshes(o).forEach(n=>{(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial)todo.push(n);});});
    if(!todo.length)return false;
    if(o.nmat)ngClear(o);
    new Set(todo).forEach(n=>{
      const list=Array.isArray(n.material)?n.material:[n.material];const next=list.map(m=>standardToPhysicalMaterial(THREE,m));
      const sh=n.material===(Array.isArray(n.material)?n.material:list[0]);
      const was=n.material,wasU=n.userData._mat;
      n.material=Array.isArray(was)?next:next[0];
      if(wasU!=null){n.userData._mat=Array.isArray(wasU)?next:(wasU===list[0]?next[0]:wasU);}
      list.forEach((m,i)=>{if(m!==next[i])m.dispose();});
      changed=true;
    });
    if(changed){
      o.matU=null;o.matMats=null;o.surfU=null;
      if(had.mat)MAT.set(o,had.mat);if(had.surf)SURF.set(o,had.surf);if(had.ng)ngApply(o,had.ng);
    }
    return changed;
  }
  const phys=o=>{const out=[];meshes(o).forEach(n=>{(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(m.isMeshPhysicalMaterial)out.push(m);});});return out;};

  function setPbr(o,patch){
    if(!surfaceOk(o))return;
    upgrade(o);o.pbr=norm({...o.pbr,...patch});
    phys(o).forEach(m=>physProps(THREE,m,o.pbr));bump();
  }
  function clearPbr(o){
    if(!o||!o.pbr)return;delete o.pbr;
    phys(o).forEach(m=>{const k=m.userData.pbOrig;physProps(THREE,m,norm());if(k){m.color.copy(k.color);m.metalness=k.metalness;m.roughness=k.roughness;}m.needsUpdate=true;});bump();
  }

  /* ---- Poly Haven texture sets ---- */
  const TEXC=new Map();
  async function texSet(id,res){
    const key=id+'@'+res;if(TEXC.has(key))return TEXC.get(key);
    const p=(async()=>{
      if(id.startsWith('n0:')){await new Promise(r=>setTimeout(r));const T=lookMaps(THREE,id.slice(3));if(!T)throw new Error('no look');return T;}
      const f=await getJSON(API+'/files/'+id),url=k=>{const r=f[k]&&f[k][res];return r&&(r.jpg||r.png)?(r.jpg||r.png).url:null;};
      const want=[['map',url('Diffuse'),true],['normalMap',url('nor_gl'),false],['roughnessMap',url('Rough'),false],['metalnessMap',url('Metal'),false]].filter(x=>x[1]);
      if(!want.length)throw new Error('no maps');
      const out={};
      await Promise.all(want.map(async([k,u,srgb])=>{const im=await loadImg(u);const t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;out[k]=t;}));
      return out;})();
    TEXC.set(key,p);p.catch(()=>TEXC.delete(key));return p;
  }
  const TK=['map','normalMap','roughnessMap','metalnessMap'];
  function dress(m,T,spec){
    if(!m.userData.ptOrig)m.userData.ptOrig={color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,maps:Object.fromEntries(['map','normalMap','roughnessMap','metalnessMap','bumpMap'].map(k=>[k,m[k]]))};
    TK.forEach(k=>{const b=T[k];if(!b){m[k]=null;return;}const t=b.clone();t.needsUpdate=true;t.repeat.set(spec.rep,spec.rep);t.colorSpace=b.colorSpace;m[k]=t;});
    m.bumpMap=null;m.color.set(spec.tint||'#ffffff');m.roughness=T.roughnessMap?clamp(spec.rk,0,2):m.roughness;m.metalness=T.metalnessMap?1:(m.metalness||0);
    if(m.normalScale)m.normalScale.set(spec.nk,spec.nk);m.needsUpdate=true;
  }
  let tkn=0;
  async function applyTex(o,spec){
    if(!surfaceOk(o))return false;
    const my=++tkn;spec={id:spec.id,name:spec.name||spec.id,author:spec.author||'',res:spec.res||'1k',rep:spec.rep||1,nk:spec.nk==null?1:spec.nk,rk:spec.rk==null?1:spec.rk,tint:spec.tint||'#ffffff'};
    let T;try{T=await texSet(spec.id,spec.res);}catch(e){toast(spec.id.startsWith('n0:')?'This version of n0ise does not have that material.':'Couldn’t load that material. Check the connection and try again.',4000);return false;}
    if(my!==tkn)return false;
    if(o.nmat)ngClear(o);upgrade(o);
    let n=0,skip=0;meshes(o).forEach(me=>{if(!me.geometry.attributes.uv&&!boxUVs(THREE,me.geometry)){skip++;return;}(Array.isArray(me.material)?me.material:[me.material]).forEach(m=>{if(m.isMeshPhysicalMaterial){dress(m,T,spec);n++;}});});
    o.ptex=spec;if(o.pbr)phys(o).forEach(m=>physProps(THREE,m,o.pbr));if(o.paint)PNT.activate(o);bump();
    if(!n)toast('This object has no UV map, so a texture can’t be wrapped on it. Try a built-in shape.',5000);
    return n>0;
  }
  /* A picture from Lab (or any canvas) feeding ONE input of the surface. Base colour is colour; roughness and height are data (one grey channel, no tint, linear),
     so colour effects never reach them. Paint layers stay above whichever input it is. */
  const labOwned=new WeakMap();
  const LSLOT={base:['map','col',true],rou:['roughnessMap','rou',false],hgt:['bumpMap','hgt',false]};
  const fitImg=(src,max=1024)=>{const w0=src.width||src.naturalWidth,h0=src.height||src.naturalHeight,k=Math.min(1,max/Math.max(w0,h0)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w0*k));cv.height=Math.max(1,Math.round(h0*k));cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height);return cv;};
  function applyLab(o,spec,src){
    if(!o||!surfaceOk(o)||!LSLOT[spec.slot])return false;
    const [key,ch,srgb]=LSLOT[spec.slot],cv=fitImg(src),rep=spec.rep||1;
    if(!srgb){const g=cv.getContext('2d'),id=g.getImageData(0,0,cv.width,cv.height),d=id.data;for(let i=0;i<d.length;i+=4){const l=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);d[i]=d[i+1]=d[i+2]=l;d[i+3]=255;}g.putImageData(id,0,0);} // data: one grey channel, no colour
    upgrade(o);
    const hasPaint=o.paint&&Object.keys(o.paint.sets||{}).length;
    if(hasPaint)PNT.setBase(o,ch,cv,rep);
    else{let n=0;meshes(o).forEach(me=>{if(!me.geometry.attributes.uv)return;(Array.isArray(me.material)?me.material:[me.material]).forEach(m=>{if(!m.isMeshPhysicalMaterial)return;
      m.userData.ltOrig=m.userData.ltOrig||{};if(!(key in m.userData.ltOrig))m.userData.ltOrig[key]=m[key];
      const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;
      const owned=labOwned.get(m)||{};if(owned[key]===m[key])owned[key]?.dispose();owned[key]=t;labOwned.set(m,owned);
      m[key]=t;if(spec.slot==='base')m.color.set('#ffffff');if(spec.slot==='rou')m.roughness=1;if(spec.slot==='hgt')m.bumpScale=2.5;m.needsUpdate=true;n++;});});
      if(!n){toast('This object has no UV map, so a picture can’t be wrapped on it. Try a built-in shape.',5000);return false;}}
    (o.ltex=o.ltex||{})[spec.slot]={name:spec.name||'Lab texture',rep,url:cv.toDataURL('image/png')};
    bump();return true;
  }
  function clearLab(o,slot){
    if(!o||!o.ltex||!o.ltex[slot])return;const [key,ch]=LSLOT[slot];
    if(o.paint&&Object.keys(o.paint.sets||{}).length)PNT.resetBase(o,ch);
    else phys(o).forEach(m=>{const k=m.userData.ltOrig;if(k&&key in k){if(m[key]&&m[key].dispose)m[key].dispose();m[key]=k[key]||null;delete k[key];const owned=labOwned.get(m);if(owned)delete owned[key];}if(slot==='base'&&m.userData.paintOrig)m.color.copy(m.userData.paintOrig.color);m.needsUpdate=true;});
    delete o.ltex[slot];if(!Object.keys(o.ltex).length)delete o.ltex;bump();
  }
  const imgFromUrl=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('image'));i.src=u;});
  /* the small maps the surface is made of, so you can see what feeds what */
  function mapStrip(host,o){
    const w=el('div','ms-maps');w.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:2px 0 10px;align-items:start';
    const all=o?meshes(o).flatMap(n=>Array.isArray(n.material)?n.material:[n.material]):[],m=all[0];
    if(!m){w.appendChild(el('div','note','No surface yet.'));host.appendChild(w);return;}
    const fmt=v=>Number.isFinite(v)?Number(v.toFixed(2)):1;
    const repeat=t=>t?.repeat?' · '+fmt(t.repeat.x)+' × '+fmt(t.repeat.y):'';
    const cell=(label,draw,src)=>{const d=el('div');d.style.cssText='text-align:center;font-size:10px;opacity:.9;min-width:0';const cv=document.createElement('canvas');cv.width=cv.height=112;cv.style.cssText='width:100%;max-width:112px;height:auto;aspect-ratio:1;border-radius:8px;border:1px solid rgba(255,255,255,.2);display:block;margin:auto';
      cv.setAttribute('aria-label',label+' map preview');try{const g=cv.getContext('2d');draw(g);}catch(e){d.appendChild(el('div','note','Preview unavailable'));}
      d.append(cv,el('div','',label),el('div','',src));d.lastChild.style.opacity='.6';w.appendChild(d);};
    const img=t=>t&&t.image&&(t.image.width||t.image.videoWidth)?t.image:null;
    const gv=v=>{const n=Math.round(Math.max(0,Math.min(1,v))*255);return 'rgb('+n+','+n+','+n+')';};
    const scalar=(g,t,ch,f)=>{const i=img(t);if(t&&!i)throw Error('map image unavailable');if(i){g.drawImage(i,0,0,112,112);const d=g.getImageData(0,0,112,112);scalarMapPreview(d.data,ch,f);g.putImageData(d,0,0);}else{g.fillStyle=gv(f);g.fillRect(0,0,112,112);}};
    cell('Base colour',g=>{const i=img(m.map);if(m.map&&!i)throw Error('map image unavailable');if(i){g.fillStyle='#fff';g.fillRect(0,0,112,112);g.drawImage(i,0,0,112,112);g.globalCompositeOperation='multiply';}g.fillStyle='#'+(m.color?.getHexString()||'ffffff');g.fillRect(0,0,112,112);},m.map?'map'+repeat(m.map):'value');
    cell('Roughness',g=>scalar(g,m.roughnessMap,1,m.roughness??.5),m.roughnessMap?'green · ×'+fmt(m.roughness)+repeat(m.roughnessMap):'value');
    cell('Metal',g=>scalar(g,m.metalnessMap,2,m.metalness??0),m.metalnessMap?'blue · ×'+fmt(m.metalness)+repeat(m.metalnessMap):'value');
    const rel=reliefInput(m);
    cell('Relief',g=>{const i=img(rel.texture);if(rel.texture&&!i)throw Error('map image unavailable');if(i){g.drawImage(i,0,0,112,112);if(!m.normalMap){const d=g.getImageData(0,0,112,112);scalarMapPreview(d.data,0);g.putImageData(d,0,0);}}else{g.fillStyle=m.normalMap?'#8080ff':gv(.5);g.fillRect(0,0,112,112);}},rel.label+repeat(rel.texture));
    host.appendChild(el('div','note','Single UV tile per input; repeat counts show the actual texture settings. '+(all.length>1?'First material shown.':'')));
    host.appendChild(w);
    if(rel.hiddenHeight){const warning=el('div','note','Normal map active: the height (bump) input is saved but does not affect shading while a normal map is present. These inputs do not change geometry.');warning.setAttribute('role','status');host.appendChild(warning);}
  }
  function retile(o){const s=o.ptex;if(!s)return;let n=0;phys(o).forEach(m=>{TK.forEach(k=>{if(m[k]){m[k].repeat.set(s.rep,s.rep);}});if(m.normalScale)m.normalScale.set(s.nk,s.nk);if(m.userData.ptOrig&&m.roughnessMap)m.roughness=clamp(s.rk,0,2);m.color.set(s.tint||'#ffffff');n++;});bump();}
  function clearTex(o){
    if(!o||!o.ptex)return;++tkn;
    phys(o).forEach(m=>{const k=m.userData.ptOrig;if(!k)return;TK.concat(['bumpMap']).forEach(a=>{if(m[a]&&m[a].dispose)m[a].dispose();m[a]=k.maps[a]||null;});m.color.copy(k.color);m.roughness=k.roughness;m.metalness=k.metalness;delete m.userData.ptOrig;m.needsUpdate=true;});
    delete o.ptex;bump();
  }

  /* ---- environments ---- */
  let hdrId=null,hdrBusy=0;
  async function useHdri(id,pv){
    const my=++hdrBusy;
    try{
      const f=await getJSON(API+'/files/'+id),r=f.hdri&&(f.hdri['1k']||f.hdri['2k']),u=r&&r.hdr&&r.hdr.url;if(!u)throw new Error('none');
      const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');
      const t=await new RGBELoader().loadAsync(u);if(my!==hdrBusy)return;
      t.mapping=THREE.EquirectangularReflectionMapping;hdrId=id;setEnvHdr(t);pv&&pv.setEnv(t);S.hdri=id;
    }catch(e){toast('Couldn’t load that environment. Check the connection and try again.',4000);}
  }
  function studioEnv(pv){hdrId=null;++hdrBusy;setEnvHdr(null);pv&&pv.setEnv(null);S.hdri=null;}

  /* ---- preview ---- */
  let onPreviewAvailability=()=>{};
  function makePreview(){
    const cv=document.createElement('canvas');cv.className='msprev';cv.style.cssText='width:100%;display:block;touch-action:none';
    let rn=null;try{rn=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){}
    if(!rn)return {el:cv,available:()=>false,state:{samples:0},setObj(){},setEnv(){},shape(){},dirty(){},live:()=>false,
      pt:()=>false,setPT:async()=>false,blur(){},cap:()=>0,snap(){}};
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();onPreviewAvailability();});cv.addEventListener('webglcontextrestored',()=>{dirty=true;try{api.sync();}catch(e){}onPreviewAvailability();});
    rn.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));rn.outputColorSpace=THREE.SRGBColorSpace;rn.toneMapping=THREE.ACESFilmicToneMapping;
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,50);cam.position.set(0,0,4.6);
    const dl=new THREE.DirectionalLight(0xffffff,1.1);dl.position.set(2,3,3);sc.add(dl);
    const pm=new THREE.PMREMGenerator(rn);let envT=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environment=envT;
    const G={Ball:new THREE.SphereGeometry(1.15,64,48),Cube:new THREE.BoxGeometry(1.7,1.7,1.7,1,1,1),Knot:new THREE.TorusKnotGeometry(.8,.3,200,32),Torus:new THREE.TorusGeometry(.9,.4,32,72),Plane:new THREE.PlaneGeometry(2.4,2.4)};
    const mat=new THREE.MeshPhysicalMaterial({color:0xcccccc,roughness:.4});
    const mesh=new THREE.Mesh(G.Ball,mat);sc.add(mesh);
    // A real contrast target behind the swatch, so clear and frosted glass can be judged
    // without adding any prop, light or environment to the editable scene.
    const chart=new THREE.Group(),strip=new THREE.PlaneGeometry(.26,2.9);
    const stripes=['#151d2b','#c7b9a5','#405777','#e8d4c6'].map(color=>new THREE.MeshBasicMaterial({color}));
    for(let i=0;i<15;i++){const bar=new THREE.Mesh(strip,stripes[i%stripes.length]);bar.position.x=(i-7)*.26;chart.add(bar);}
    chart.position.z=-1.8;chart.visible=false;sc.add(chart);
    let ry=.5,rx=.15,drag=false,lx=0,ly=0,auto=true,dirty=true,ng=null,ngKey='',tex=null;
    let PT=null,ptOn=false,pcam=null,ptLib=null,ptDirty=false,hdr=null,ptEnv=null,blur=0,cap=160,snapNow=false;const state={samples:0};
    const orbit=()=>{const d=4.6,cx=Math.cos(rx);pcam.position.set(Math.sin(ry)*cx*d,Math.sin(rx)*d,Math.cos(ry)*cx*d);pcam.lookAt(0,0,0);pcam.updateMatrixWorld();};
    const setDof=()=>{if(!pcam)return;pcam.focusDistance=4.6;pcam.fStop=16-blur*14.6;pcam.apertureBlades=0;};
    cv.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;ly=e.clientY;auto=false;try{cv.setPointerCapture(e.pointerId);}catch(_){}});
    cv.addEventListener('pointermove',e=>{if(!drag)return;ry+=(e.clientX-lx)*.012;rx=clamp(rx+(e.clientY-ly)*.012,-1.2,1.2);lx=e.clientX;ly=e.clientY;dirty=true;if(ptOn&&PT){orbit();PT.updateCamera();}});
    cv.addEventListener('pointerup',()=>{drag=false;});cv.addEventListener('pointercancel',()=>{drag=false;});
    cv.addEventListener('dblclick',()=>{auto=!auto;});
    let o=null,tmat=null;
    const api={el:cv,available:()=>!rn.getContext().isContextLost(),
      state,
      shape(k){mesh.geometry=G[k]||G.Ball;if(k==='Plane'){rx=-.35;}dirty=true;ptDirty=true;},
      setEnv(t){hdr=t||null;if(ptOn&&PT){ptEnv=hdr||ptEnv;sc.environment=hdr||ptEnv;ptDirty=true;}try{const nt=t?pm.fromEquirectangular(t).texture:pm.fromScene(new RoomEnvironment(),.04).texture;if(envT&&envT.dispose)envT.dispose();envT=nt;if(!(ptOn&&PT))sc.environment=nt;dirty=true;}catch(e){}},
      setObj(ob){o=ob;api.sync();},
      dirty(){dirty=true;},
      sync(){
        const P=norm(o&&o.pbr),m=mat;
        m.map=m.roughnessMap=m.metalnessMap=m.normalMap=m.emissiveMap=m.alphaMap=null;m.color.set('#d8d8d8');m.roughness=.4;m.metalness=0;m.transparent=false;m.opacity=1;m.emissive.set('#000');m.emissiveIntensity=1;if(m.normalScale)m.normalScale.set(1,1);
        if(o&&o.nmat){const k=JSON.stringify(o.nmat);if(k!==ngKey){ngKey=k;try{const maps=buildMaps(o.nmat,256);ng=texturesFor(THREE,maps,ng);ng._maps=maps;}catch(e){ng=null;}}if(ng&&ng._maps)fillMaterial(THREE,m,ng,ng._maps);}
        else if(o&&o.ptex){const s=o.ptex;if(!(tex&&tex.s===s))texSet(s.id,s.res).then(T=>{if(o&&o.ptex===s){tex={T,s};api.sync();}}).catch(()=>{});if(tex&&tex.s===s){TK.forEach(k=>{const b=tex.T[k];if(!b){return;}if(m[k]&&m[k]!==b&&m[k].dispose)m[k].dispose();const t=b.clone();t.needsUpdate=true;t.repeat.set(s.rep,s.rep);t.colorSpace=b.colorSpace;m[k]=t;});m.color.set(s.tint||'#fff');m.roughness=tex.T.roughnessMap?clamp(s.rk,0,2):.5;m.metalness=tex.T.metalnessMap?1:0;if(m.normalScale)m.normalScale.set(s.nk,s.nk);}}
        const keep={...P};m.userData.pbOrig=m.userData.pbOrig||{emissive:new THREE.Color(0),emissiveIntensity:1,transparent:false};
        physProps(THREE,m,keep);chart.visible=m.transmission>0&&!ptOn;m.needsUpdate=true;dirty=true;ptDirty=true;
      },
      async setPT(on){
        if(!on){ptOn=false;if(PT){try{PT.dispose();}catch(e){}PT=null;}sc.environment=envT;sc.background=null;chart.visible=mat.transmission>0;mesh.rotation.set(rx,ry,0);dirty=true;state.samples=0;return true;}
        try{
          ptLib=ptLib||await import('three-gpu-pathtracer');
          pcam=new ptLib.PhysicalCamera(32,(cv.clientWidth||300)/(cv.clientHeight||170),.1,50);setDof();
          PT=new ptLib.WebGLPathTracer(rn);PT.bounces=6;PT.filterGlossyFactor=.4;PT.tiles.set(2,2);
          if(!ptEnv){const g=new ptLib.GradientEquirectTexture();g.topColor.set('#e8edf5');g.bottomColor.set('#1a1b20');g.update();ptEnv=g;}
          sc.environment=hdr||ptEnv;sc.background=new THREE.Color('#101114');chart.visible=false;mesh.rotation.set(0,0,0);auto=false;orbit();ptOn=true;ptDirty=true;state.samples=0;return true;
        }catch(e){console.warn('path tracer',e);ptOn=false;PT=null;return false;}
      },
      pt:()=>ptOn,
      blur(v){blur=v;setDof();ptDirty=true;},
      cap(v){if(v!=null)cap=v;return cap;},
      snap(){snapNow=true;},
      live(){return cv.offsetParent!==null&&api.available();}};
    let last=0;
    const loop=t=>{requestAnimationFrame(loop);if(!api.live())return;if(t-last<33)return;last=t;
      if(ptOn&&PT){
        const w2=cv.clientWidth,h2=cv.clientHeight;if(w2&&h2&&(cv._w!==w2||cv._h!==h2)){cv._w=w2;cv._h=h2;rn.setSize(w2,h2,false);pcam.aspect=w2/h2;pcam.updateProjectionMatrix();ptDirty=true;}
        if(ptDirty){orbit();PT.setScene(sc,pcam);ptDirty=false;}
        if(PT.samples<cap)PT.renderSample();state.samples=Math.floor(PT.samples);
        if(snapNow){snapNow=false;cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='material-render.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);});}
        return;}
      if(auto&&!drag){ry+=.012;dirty=true;}
      const w=cv.clientWidth,h=cv.clientHeight;if(w&&h&&(cv._w!==w||cv._h!==h)){cv._w=w;cv._h=h;rn.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true;}
      if(!dirty)return;dirty=false;mesh.rotation.set(rx,ry,0);rn.render(sc,cam);};
    requestAnimationFrame(loop);
    return api;
  }

  /* ---- variation tiles: one small renderer, drawn into 2D canvases, then released ---- */
  function renderTiles(list,tiles){
    let rn;try{rn=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});}catch(e){return;}
    const px=112;rn.setPixelRatio(1);rn.setSize(px,px,false);rn.outputColorSpace=THREE.SRGBColorSpace;rn.toneMapping=THREE.ACESFilmicToneMapping;
    const pm=new THREE.PMREMGenerator(rn),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,20);cam.position.set(0,0,4.2);
    sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;const dl=new THREE.DirectionalLight(0xffffff,1.1);dl.position.set(2,3,3);sc.add(dl);
    const m=new THREE.MeshPhysicalMaterial(),me=new THREE.Mesh(new THREE.SphereGeometry(1.15,48,36),m);sc.add(me);me.rotation.set(.2,.6,0);
    list.forEach((P,i)=>{m.color.set(P.col||'#d8d8d8');m.roughness=P.rou==null?.4:P.rou;m.metalness=P.met==null?0:P.met;m.userData.pbOrig={emissive:new THREE.Color(0),emissiveIntensity:1,transparent:false};physProps(THREE,m,norm(P));if(P.col==null)m.color.set('#d8d8d8');if(P.rou==null)m.roughness=.4;if(P.met==null)m.metalness=0;
      rn.render(sc,cam);const t=tiles[i];if(t){const g=t.getContext('2d');g.clearRect(0,0,t.width,t.height);g.drawImage(rn.domElement,0,0,t.width,t.height);}});
    m.dispose();me.geometry.dispose();rn.dispose();try{rn.forceContextLoss();}catch(e){}
  }
  /* the library's swatches: every preset rendered once, in small batches, on one short-lived renderer */
  const swatches=new Map();let swatchJob=null;
  function drawSwatches(list,paint){
    const todo=list.filter(([n])=>!swatches.has(n));list.forEach(([n])=>swatches.has(n)&&paint(n,swatches.get(n)));
    if(!todo.length)return;if(swatchJob)swatchJob.stop=true;const job=swatchJob={stop:false};
    let rn;try{rn=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){return;}
    const px=168;rn.setPixelRatio(1);rn.setSize(px,px,false);rn.outputColorSpace=THREE.SRGBColorSpace;rn.toneMapping=THREE.ACESFilmicToneMapping;rn.toneMappingExposure=1.05;
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,20),pm=new THREE.PMREMGenerator(rn);cam.position.set(0,0,4.5);
    sc.environment=pm.fromScene(photoStudio(THREE),.02).texture;
    const back=new THREE.Group();for(let i=0;i<9;i++){const b=new THREE.Mesh(new THREE.PlaneGeometry(.22,5),new THREE.MeshBasicMaterial({color:i%2?0xe8e8ea:0x3a3b40}));b.position.set((i-4)*.44,0,-1.8);back.add(b);}back.rotation.z=.6;sc.add(back);
    const me=new THREE.Mesh(new THREE.SphereGeometry(1.06,64,48),new THREE.MeshPhysicalMaterial());sc.add(me);
    const step=()=>{
      if(job.stop||!todo.length||rn.getContext().isContextLost()){me.geometry.dispose();rn.dispose();try{rn.forceContextLoss();}catch(e){}if(swatchJob===job)swatchJob=null;return;}
      const t0=performance.now();
      while(todo.length&&performance.now()-t0<10){const [n,d]=todo.shift(),m=new THREE.MeshPhysicalMaterial();m.userData.pbOrig={emissive:new THREE.Color(0),emissiveIntensity:1,transparent:false};physProps(THREE,m,norm(d));
        const lk=d.look&&lookMaps(THREE,d.look,176);if(lk){for(const k in lk){lk[k].repeat.set(2,1);m[k]=lk[k];}m.color.set('#fff');m.roughness=m.metalness=1;}
        if(me.material.map)[me.material.map,me.material.normalMap,me.material.roughnessMap].forEach(t=>t&&t.dispose());me.material.dispose();me.material=m;back.visible=d.tr>0;rn.render(sc,cam);const cv=document.createElement('canvas');cv.width=cv.height=px;const g=cv.getContext('2d');
        if(d.tr>0){g.beginPath();g.arc(px/2,px/2,px*.442,0,7);g.clip();}g.drawImage(rn.domElement,0,0);swatches.set(n,cv);paint(n,cv);}
      setTimeout(step,0);};
    setTimeout(step,30);
  }
  const hueShift=(hex,dh,ds,dl)=>{const c=new THREE.Color(hex||'#d8d8d8');c.offsetHSL(dh,ds,dl);return '#'+c.getHexString();};
  function evolve(P,k){
    const q={...norm(P)};const j=(v,a=0,b=1,s=.3)=>clamp(v+rnd(-s,s)*k,a,b);
    q.col=hueShift(q.col,rnd(-.12,.12)*k*2,rnd(-.15,.15)*k,rnd(-.1,.1)*k);
    q.rou=j(q.rou==null?.4:q.rou);q.met=j(q.met==null?0:q.met);q.cc=j(q.cc);q.sh=j(q.sh);q.iri=j(q.iri,0,1,.2);q.tr=clamp(q.tr+(q.tr>.2?rnd(-.1,.1)*k:0),0,1);q.an=j(q.an,0,1,.2);
    return q;
  }
  function surprise(){
    const [,r]=RECIPES[Math.floor(Math.random()*RECIPES.length)];const q=norm(r);
    q.col=hueShift(q.col||'#d8d8d8',rnd(-.5,.5),rnd(-.1,.2),rnd(-.1,.1));if(Math.random()<.25)q.cc=Math.random();if(Math.random()<.2)q.iri=Math.random();q.rou=clamp((q.rou==null?.4:q.rou)+rnd(-.15,.15),0,1);
    return q;
  }


  /* ---- My materials: keep what you made, reuse it on any object or project, share it as a file ---- */
  const LIBK='n0.matlib',LIBMAX=60;
  const lib={
    load(){try{const a=JSON.parse(localStorage.getItem(LIBK)||'[]');return Array.isArray(a)?a.filter(r=>r&&r.id&&r.name):[];}catch(e){return [];}},
    save(a){try{localStorage.setItem(LIBK,JSON.stringify(a.slice(0,LIBMAX)));return true;}catch(e){toast('Couldn’t save: this browser’s storage is full. Delete a material or export your library first.',5200);return false;}}
  };
  const newId=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  /* what the object's material is made of: surface layers, a photographed texture, a node pattern. Paint is per object (it is saved with the project), so it is not part of this. */
  function capture(o,name){
    if(!o||!surfaceOk(o))return null;
    let pbr=o.pbr?clone(o.pbr):null;const ptex=o.ptex?clone(o.ptex):null,nmat=o.nmat?clone(o.nmat):null;
    if(!pbr&&!ptex&&!nmat){upgrade(o);const m=phys(o)[0];if(!m)return null;pbr={...PB,col:'#'+m.color.getHexString(),met:m.metalness,rou:m.roughness};}
    return {v:1,id:newId(),name:String(name||'Material').slice(0,40),t:Date.now(),pbr,ptex,nmat,thumb:''};
  }
  function thumbFor(r){
    if(r.ptex&&r.ptex.id.startsWith('n0:')){const T=lookMaps(THREE,r.ptex.id.slice(3),112);return T?T.map.image.toDataURL('image/jpeg',.82):'';}
    if(r.ptex&&r.ptex.id)return thumb(r.ptex.id,160,160);
    try{const cv=document.createElement('canvas');cv.width=cv.height=112;renderTiles([norm(r.pbr||{})],[cv]);return cv.toDataURL('image/jpeg',.82);}catch(e){return '';}
  }
  const refreshView=()=>{const x=cur();pv&&pv.setObj(x&&surfaceOk(x)?x:null);bump();};
  async function useMat(o,r){
    if(!o||!surfaceOk(o)){toast('Pick an object first, or add a shape.');return false;}
    try{
      clearTex(o);if(o.nmat)ngClear(o);clearPbr(o);
      if(r.ptex)await applyTex(o,clone(r.ptex));
      if(r.nmat)ngApply(o,clone(r.nmat));
      if(r.pbr)setPbr(o,clone(r.pbr));
      refreshView();commit&&commit();toast('“'+r.name+'” on '+o.name);return true;
    }catch(e){console.error(e);toast('That material could not be applied. Try another object.',4200);return false;}
  }
  const matFile=a=>JSON.stringify({n0ise:'materials',v:1,materials:a.map(r=>({...r,thumb:r.ptex?'':r.thumb}))});
  function readMats(text){
    let j;try{j=JSON.parse(text);}catch(e){throw new Error('That file is not a material library.');}
    const a=Array.isArray(j)?j:(j&&j.n0ise==='materials'&&Array.isArray(j.materials)?j.materials:null);if(!a)throw new Error('That file is not a material library.');
    return a.filter(r=>r&&typeof r==='object'&&(r.pbr||r.ptex||r.nmat)).slice(0,LIBMAX).map(r=>({v:1,id:newId(),name:String(r.name||'Imported').slice(0,40),t:Date.now(),pbr:r.pbr&&typeof r.pbr==='object'?norm(r.pbr):null,ptex:r.ptex&&typeof r.ptex.id==='string'?{id:String(r.ptex.id).slice(0,80),name:String(r.ptex.name||r.ptex.id).slice(0,60),author:String(r.ptex.author||'').slice(0,80),res:r.ptex.res==='2k'?'2k':'1k',rep:clamp(+r.ptex.rep||1,.1,32),nk:clamp(+r.ptex.nk||1,0,4),rk:clamp(r.ptex.rk==null?1:+r.ptex.rk,0,2),tint:/^#[0-9a-f]{6}$/i.test(r.ptex.tint)?r.ptex.tint:'#ffffff'}:null,nmat:r.nmat&&typeof r.nmat==='object'?r.nmat:null,thumb:typeof r.thumb==='string'&&r.thumb.startsWith('data:image/')&&r.thumb.length<40000?r.thumb:''}));
  }
  function saveCurrent(name,after){
    const o=cur();if(!o||!surfaceOk(o)){toast('Pick an object with a material first.');return false;}
    const r=capture(o,name||(o.ptex&&o.ptex.name)||'Material '+(lib.load().length+1));if(!r){toast('Nothing to save yet. Pick a quick material, a texture or set the Surface first.',4200);return false;}
    r.thumb=thumbFor(r);const a=lib.load();if(a.length>=LIBMAX){toast('Your library is full ('+LIBMAX+'). Delete one first.',4200);return false;}
    a.unshift(r);if(!lib.save(a))return false;toast('Saved “'+r.name+'” to My materials');after&&after();return true;
  }

  /* ---- the tab ---- */
  const CSS=`.ms-stk{display:contents}
.ms-top{padding:0 0 6px;margin:2px 0 6px;border-bottom:1px solid var(--line)}
.ms-status{font:600 12px/1.4 var(--lab);color:var(--mute);margin:6px 2px}
.ms-tgt .who>span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ms-tgt .ms-actions{display:flex;flex:none;gap:4px}
#pane_mat .ms-tgt button{min-height:44px}
.ms-deck{margin:6px 0 12px}
.ms-deck .ms-actions{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0}
.ms-deck .ms-actions button{min-height:44px}
.ms-warn{margin:6px 0;padding:10px;border:1px solid var(--line);border-radius:10px;color:var(--ink);font:500 12px/1.4 var(--lab)}
.ms-optics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0}
.ms-optics button{display:flex;min-width:0;min-height:58px;align-items:center;gap:8px;padding:6px 8px;text-align:left;background:var(--raise);color:var(--ink);border:1px solid var(--line);border-radius:12px;cursor:pointer}
.ms-optics button[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.ms-optics b,.ms-optics small{display:block;line-height:1.25}
.ms-optics b{font:700 12px/1.25 var(--disp,system-ui)}
.ms-optics small{font:500 11px/1.25 var(--lab);color:var(--mute);margin-top:2px}
.ms-optics i{flex:0 0 24px;width:24px;height:24px;border-radius:50%;border:1px solid #f3f3fc76;box-shadow:inset 1px 2px 5px #fff9,inset -2px -2px 4px #131925a0;background:var(--swatch)}
.ms-optics [data-swatch=clear]{--swatch:linear-gradient(132deg,#162133 25%,#efe3d3 27% 48%,#526b91 51% 67%,#e9e2e2 70%)}
.ms-optics [data-swatch=frosted]{--swatch:linear-gradient(132deg,#8490a5 8%,#f0e7de 47%,#adbcd5 68%,#7e8f9d)}
.ms-optics [data-swatch=ice]{--swatch:linear-gradient(132deg,#50a3d8 8%,#d7efff 47%,#7695c8 68%,#93d4f4)}
.ms-optics [data-swatch=bubble]{--swatch:radial-gradient(circle at 58% 62%,#242538 21%,#a3c4dc 47%,#b57ba2 64%,#6e86a4)}
#pane_mat .ms-quick .ms-more{margin:8px 0}
#pane_mat .ms-body .row output,#pane_mat .ms-body .row input[type=text]{display:grid;place-items:center;min-height:44px}
#pane_mat .ms-body :is(.row,summary){scroll-margin-top:64px}
@media(max-width:360px){.ms-optics button{gap:5px}.ms-optics i{flex-basis:20px;width:20px;height:20px}}
@media(max-width:899px){#pane_mat .ms-pt button{min-height:44px}}
.ms-tgt{display:flex;align-items:center;gap:6px;padding:6px 2px 0;min-height:44px}
.ms-tgt .who{flex:1;min-width:0;font:600 10.5px var(--lab,monospace);color:var(--mute);letter-spacing:0;line-height:1.3;overflow:hidden}
.ms-tgt .who b{display:block;color:var(--ink);font:800 13px var(--disp,system-ui);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ms-tgt button,.ms-deck .ms-actions button{flex:none;min-width:44px;min-height:44px;padding:0 10px;border-radius:12px;border:1px solid var(--line);background:var(--raise);color:inherit;font:700 11px var(--lab,monospace);letter-spacing:0}
.ms-tgt button:disabled{opacity:.4}
.ms-prev{margin-top:2px}
.ms-nav{display:flex;gap:6px;overflow-x:auto;padding:8px 2px 2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.ms-nav button[aria-pressed=true]{border-color:var(--accent)}
.ms-nav button[aria-selected=true]{background:var(--accent);border-color:var(--accent);color:#111}
#pane_mat .chip,#pane_mat .btn,#pane_mat .ms-shp button,#pane_mat .ms-pt button{min-height:44px}
#pane_mat .ms-shp button,#pane_mat .ms-pt button{min-height:36px}
#pane_mat .row{min-height:44px}#pane_mat .ms-body{padding-top:4px}
#pane_mat input[type=color]{min-height:44px;min-width:56px}.ms-nav::-webkit-scrollbar{display:none}
.ms-nav button{flex:none;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--raise);color:inherit;font:700 11px var(--lab,monospace);letter-spacing:0;}
.ms-nav button.hot{background:var(--accent);border-color:var(--accent);color:#111}
.ms-preview-tools{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:5px;padding:4px}.ms-pt{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px;align-items:center}.ms-pt span{font:600 10px var(--lab,monospace);color:#c9cbd2;background:rgba(10,10,12,.55);padding:4px 8px;border-radius:999px}
.ms-pt button{min-height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(10,10,12,.55);color:#e8e9ed;font:700 11px var(--lab,monospace);backdrop-filter:blur(8px)}.ms-pt button[aria-pressed=true]{background:#fff;color:#111}
.ms-prev{display:flex;flex-direction:column;margin:0;border-radius:16px;overflow:hidden;background:radial-gradient(circle at 50% 40%,#2b2d33,#0d0d10);border:1px solid var(--line)}
.ms-prev canvas.msprev{height:132px;border-radius:15px 15px 0 0}
.ms-prev .ms-shp{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}
.ms-prev .ms-shp button{flex:none;min-height:32px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(10,10,12,.55);color:#e8e9ed;font:600 11px var(--lab,monospace);backdrop-filter:blur(8px)}
.ms-prev .ms-shp button[aria-pressed=true]{background:#fff;color:#111}
.ms-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0}
.ms-tiles button{padding:0;border:1px solid var(--line);background:#0d0d10;border-radius:14px;overflow:hidden;aspect-ratio:1;min-height:44px}
.ms-tiles canvas{width:100%;height:100%;display:block}
.ms-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.ms-grid button{padding:0;border:1px solid var(--line);background:var(--raise);border-radius:14px;overflow:hidden;color:inherit;text-align:left;min-height:44px}
.ms-grid button[aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.ms-grid img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#15161a}
.ms-grid span{display:block;padding:4px 6px 6px;font:600 10px var(--lab,monospace);letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(pointer:coarse){#panes .ms-q{font-size:16px}}
.ms-q{width:100%;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--raise);color:inherit;font:inherit;box-sizing:border-box}
.ms-col{display:flex;align-items:center;justify-content:space-between;min-height:44px;gap:10px;font:600 11px var(--lab,monospace);color:var(--mute)}
.ms-col input{width:56px;height:36px;border:1px solid var(--line);background:none;border-radius:8px;padding:0}
.ms-cr{font-size:10.5px;color:var(--mute);margin-top:6px}`;
  let family='All',curSec=lsGet('n0.matsec')||'quick',renderBody=null,pv=null,shown=null,shape='Ball',pvLabel=null;
  /* Generated materials are a small durable collection, not transient DOM state. The last four
     batches stay available while switching tabs, picking an object or reopening the editor. */
  const EVOLVE_KEY='n0.mat-evolve.v1',EVOLVE_MAX=4;
  const readEvolve=()=>{
    try{
      const d=JSON.parse(lsGet(EVOLVE_KEY)||'{}');
      if(d.v!==1||!Array.isArray(d.history))return {history:[],index:0,picked:-1};
      const history=d.history.slice(0,EVOLVE_MAX).filter(g=>g&&Array.isArray(g.vars)&&g.vars.length===6)
        .map(g=>({t:Number.isFinite(g.t)?g.t:0,mode:String(g.mode||'Evolve').slice(0,32),vars:g.vars.map(norm)}));
      return {history,index:Math.min(Math.max(0,d.index|0),Math.max(0,history.length-1)),picked:Number.isInteger(d.picked)&&d.picked>=0&&d.picked<6?d.picked:-1};
    }catch(e){return {history:[],index:0,picked:-1};}
  };
  const evolution=readEvolve();
  const saveEvolve=()=>lsSet(EVOLVE_KEY,JSON.stringify({v:1,history:evolution.history,index:evolution.index,picked:evolution.picked}));

  /* path trace progress: samples so far, a "done" mark, and an honest hint when the device is too slow for it */
  let ptT0=0;
  setInterval(()=>{if(!(pv&&pvLabel&&pv.pt()&&!pane.hidden)){ptT0=0;return;}
    if(!ptT0)ptT0=performance.now();const n=pv.state.samples,cap=pv.cap?pv.cap():160;
    pvLabel.textContent=n>=cap?'Done · '+n+' samples':n<1&&performance.now()-ptT0>6000?'Too slow here. Turn Path trace off':n+' samples (cleaner as it grows)';},400);
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const colorRow=(parent,label,get,set)=>{const r=el('label','ms-col');r.append(label);const i=document.createElement('input');i.type='color';i.value=get();i.addEventListener('input',()=>set(i.value));r.appendChild(i);parent.appendChild(r);};
  let polyTex=null,polyHdr=null;
  const listOf=async t=>{const j=await getJSON(API+'/assets?t='+t);return Object.entries(j).map(([id,v])=>({id,name:v.name,cats:v.categories||[],tags:v.tags||[],au:Object.keys(v.authors||{}).join(', ')}));};
  function library(parent,kind,onPick,isOn){
    const box=el('div'),q=document.createElement('input');q.className='ms-q';q.type='search';q.placeholder=kind==='textures'?'Search materials: wood, brick, metal…':'Search environments: studio, sunset, forest…';q.setAttribute('aria-label','Search');
    const cats=el('div','chips'),grid=el('div','ms-grid'),more=btn('More','',()=>{shownN+=18;draw();}),msg=el('div','note','Loading the library…');
    let all=[],cat='',shownN=18;
    const draw=()=>{
      const t=q.value.trim().toLowerCase();let l=all.filter(x=>(!cat||x.cats.includes(cat))&&(!t||x.name.toLowerCase().includes(t)||x.tags.some(g=>g.includes(t))||x.cats.some(g=>g.includes(t))));
      grid.innerHTML='';l.slice(0,shownN).forEach(x=>{const b=el('button');b.setAttribute('aria-pressed',!!isOn(x.id));b.title=x.name+' · '+x.au;const im=document.createElement('img');im.loading='lazy';im.alt='';im.src=thumb(x.id);b.appendChild(im);b.appendChild(el('span','',x.name));b.addEventListener('click',()=>onPick(x,b));grid.appendChild(b);});
      more.hidden=l.length<=shownN;msg.hidden=l.length>0;msg.textContent=all.length?'Nothing matches that.':'Loading the library…';
    };
    q.addEventListener('input',()=>{shownN=18;draw();});
    box.append(q,cats,msg,grid,more);parent.appendChild(box);
    listOf(kind).then(a=>{all=a;const cnt={};a.forEach(x=>x.cats.forEach(c=>cnt[c]=(cnt[c]||0)+1));const top=Object.entries(cnt).sort((x,y)=>y[1]-x[1]).slice(0,9).map(e=>e[0]);
      [['','All'],...top.map(c=>[c,c[0].toUpperCase()+c.slice(1)])].forEach(([v,l])=>{const b=el('button','chip',l);b.setAttribute('aria-pressed',v===cat);b.addEventListener('click',()=>{cat=v;shownN=18;[...cats.children].forEach(x=>x.setAttribute('aria-pressed',x===b));draw();});cats.appendChild(b);});draw();})
      .catch(()=>{msg.hidden=false;msg.textContent='Couldn’t reach the library. It needs a connection; everything else still works.';});
    return box;
  }

  function build(){
    const scroll=pane.closest('#sheet')||pane.parentElement,sy=scroll&&shown===cur()?.id?scroll.scrollTop:0;
    pane.innerHTML='';
    const o=cur();shown=o?o.id:null;
    const stk=el('div','ms-stk'),pw=el('div','ms-prev');
    if(!pv)pv=makePreview();pw.appendChild(pv.el);
    pv.el.setAttribute('aria-label','Material sample; not an object in the scene');
    const unavailable=el('p','ms-warn','Material sample unavailable on this device. You can still edit the selected object.');
    unavailable.setAttribute('role','status');
    const sh=el('div','ms-shp');SHAPES.forEach(k=>{const b=el('button','',k);b.type='button';b.setAttribute('aria-pressed',k===shape);b.addEventListener('click',()=>{shape=k;pv.shape(k);[...sh.children].forEach(x=>x.setAttribute('aria-pressed',x===b));});sh.appendChild(b);});
    const ptw=el('div','ms-pt'),ptl=el('span','','');ptl.hidden=true;const ptb=el('button','','Path trace');ptb.type='button';ptb.setAttribute('aria-pressed',pv.pt());ptb.title='Real lighting: reflections, glass and soft shadows, refined over a few seconds';
    ptb.addEventListener('click',async()=>{if(pv.pt()){await pv.setPT(false);ptb.setAttribute('aria-pressed',false);ptl.hidden=true;return;}ptb.textContent='Loading…';const ok=await pv.setPT(true);ptb.textContent='Path trace';ptb.setAttribute('aria-pressed',ok);ptl.hidden=!ok;if(!ok)toast('Path tracing isn’t available here. It needs a recent GPU and a connection to load.',5000);});
    ptw.append(ptl,ptb);const sampleTools=el('div','ms-preview-tools');sampleTools.append(sh,ptw);pw.appendChild(sampleTools);pvLabel=ptl;
    const syncPreview=()=>{const ok=pv.available();unavailable.hidden=ok;pw.style.display=ok&&lsGet('n0.matprev')==='1'?'':'none';};
    pane.append(stk,unavailable,pw);pv.setObj(o&&surfaceOk(o)?o:null);pv.shape(shape);
    const live=()=>{const x=cur();pv.setObj(x&&surfaceOk(x)?x:null);syncTarget();bump();};
    const P=()=>norm((cur()||{}).pbr);
    const put=patch=>{const x=cur();if(!x||!surfaceOk(x)){toast('Pick an object first, or add a shape.');return false;}setPbr(x,patch);live();return true;};


    const SEC={};
    SEC.paint=host=>{const s=sec(host,'Paint','on the model');const B=PNT.B;
      s.appendChild(el('div','note','Paint straight on the object. One brush lays down colour, roughness, metal, height and glow together. One finger paints, two fingers move the view.'));
      const tog=(parent,label,get,set,cls)=>{const b=el('button',cls||'chip',label);b.type='button';b.setAttribute('aria-pressed',!!get());b.addEventListener('click',()=>{set(!get());b.setAttribute('aria-pressed',!!get());});parent.appendChild(b);return b;};
      const r0=el('div','chips');
      const onb=el('button','btn pri',B.on?'Painting: on':'Paint on model');onb.type='button';onb.setAttribute('aria-pressed',B.on);
      onb.addEventListener('click',()=>{const x=cur();if(!B.on&&(!x||!surfaceOk(x))){toast('Pick an object first, or add a shape.');return;}PNT.setOn(!B.on);onb.setAttribute('aria-pressed',B.on);onb.textContent=B.on?'Painting: on':'Paint on model';if(B.on){peek&&peek();toast('Painting. One finger paints, two fingers move the view.',3500);}});
      r0.appendChild(onb);
      r0.append(btn('Undo','',()=>{PNT.undo(cur());live();}),btn('Fill all','',()=>{PNT.fill(cur());live();}),btn('Reset paint','',()=>{PNT.reset(cur());live();}),btn('Export PNGs','',()=>PNT.exportPng(cur())));
      s.appendChild(r0);

      const panel=el('details','scene-group');
      panel.append(el('summary','','Weathered finishes'));
      const preview=el('canvas');preview.width=preview.height=144;
      preview.style.cssText='width:100%;height:96px;border-radius:12px;object-fit:cover';
      preview.setAttribute('aria-label','Finish preview');
      const draw=()=>preview.getContext('2d').putImageData(bakeFinish(144,finish).col,0,0);
      panel.ontoggle=()=>{if(panel.open)draw();};
      panel.append(preview);
      chipRow(panel,Object.keys(finishes).map(k=>[k,k]),k=>finish.name===k,k=>{finish.name=k;draw();});
      sliderRow(panel,'Wear',()=>finish.wear,v=>{finish.wear=Math.max(0,Math.min(1,v));draw();},0,1,.01);
      sliderRow(panel,'Grain scale',()=>finish.scale,v=>{finish.scale=Math.max(2,Math.min(24,Math.round(v)));draw();},2,24,1);
      const actions=el('div','chips');
      actions.append(btn('Shuffle','',()=>{finish.seed++;draw();}),btn('Add finish layer','pri',()=>{
        PNT.finishLayer(cur(),finish);live();build2();
      }));
      panel.append(actions,el('div','note','Bakes colour, metal, roughness and height into a new 1K layer. Use a mask to expose the surface underneath.'));
      s.append(panel);
      s.appendChild(el('div','sub','Layers'));
      {const ox=cur();
        if(ox&&surfaceOk(ox)){const M=PNT.meta(ox),act=PNT.activeL(ox);
          const lw=el('div');lw.style.cssText='display:flex;flex-direction:column;gap:4px;margin:4px 0';
          [...M.layers].reverse().forEach(l=>{const row=el('div');row.style.cssText='display:flex;gap:4px;align-items:center';
            const eye=el('button','chip',l.vis?'On':'Off');eye.type='button';eye.setAttribute('aria-pressed',l.vis);eye.setAttribute('aria-label','Show or hide '+l.name);eye.style.minWidth='52px';eye.addEventListener('click',()=>{l.vis=!l.vis;PNT.composeAll(ox);live();build2();});
            const nm=el('button','chip',l.name+(l.mask?'  ·  masked':''));nm.type='button';nm.setAttribute('aria-pressed',l.id===act.id);nm.style.cssText='flex:1;text-align:left;justify-content:flex-start';nm.addEventListener('click',()=>{M.active=l.id;if(!l.mask)B.target='layer';build2();});
            const layer=Object.values(ox.paint.sets).map(set=>set.layers[l.id]).find(x=>x?.cv.col);
            if(layer){
              const swatch=el('canvas');swatch.width=swatch.height=36;
              swatch.style.cssText='border-radius:7px;margin-right:8px';
              swatch.getContext('2d').drawImage(layer.cv.col,0,0,36,36);nm.prepend(swatch);
            }
            row.append(eye,nm);lw.appendChild(row);});
          s.appendChild(lw);
          const lr=el('div','chips');lr.append(btn('Add layer','pri',()=>{PNT.addLayer(ox);build2();}),
            btn('Copy layer','',()=>{PNT.copyLayer(ox);live();build2();}),btn('Rename','',()=>{const n=(prompt('Layer name',act.name)||'').trim().slice(0,24);if(n){act.name=n;build2();}}),
            btn('Up','',()=>{PNT.moveLayer(ox,act.id,1);live();build2();}),btn('Down','',()=>{PNT.moveLayer(ox,act.id,-1);live();build2();}),
            btn('Delete','',()=>{PNT.delLayer(ox,act.id);live();build2();}));s.appendChild(lr);
          sliderRow(s,'Layer opacity',()=>act.op,v=>{act.op=v;PNT.composeAll(ox);live();},0,1,.01);
          chipRow(s,PNT.BLENDS,v=>act.blend===v,v=>{act.blend=v;PNT.composeAll(ox);live();build2();});
          const mr=el('div','chips');
          if(!act.mask)mr.appendChild(btn('Add mask','',()=>{PNT.activate(ox);PNT.addMask(ox,act.id);build2();}));
          else{mr.appendChild(btn('Invert mask','',()=>{PNT.invertMask(ox);live();build2();}));mr.appendChild(btn('Remove mask','',()=>{PNT.delMask(ox,act.id);B.target='layer';live();build2();}));
            [['layer','Paint layer'],['hide','Mask: hide'],['reveal','Mask: reveal']].forEach(([v,l])=>{const b=el('button','chip',l);b.type='button';b.setAttribute('aria-pressed',B.target===v);b.addEventListener('click',()=>{B.target=v;if(v!=='layer'&&!B.on)onb.click();build2();});mr.appendChild(b);});}
          s.appendChild(mr);
          if(act.mask)s.appendChild(el('div','ms-cr','A mask hides parts of a layer without erasing it. Paint with Hide to cover, Reveal to bring it back.'));
        }}
      s.appendChild(el('div','sub','Brush presets'));
      const rp=el('div','chips');PNT.BRUSH_PRESETS.forEach(([n,d])=>rp.appendChild(btn(n,'',()=>{B.kind=d.kind;B.hard=d.hard;B.flow=d.flow;B.size=d.size;B.erase=false;Object.keys(B.use).forEach(k=>{B.use[k]=d.ch[k]!=null;});Object.assign(B.ch,d.ch);if(!B.on)onb.click();build2();})));s.appendChild(rp);
      s.appendChild(el('div','sub','Brush'));
      chipRow(s,PNT.KINDS,v=>B.kind===v,v=>{B.kind=v;B.erase=false;build2();});
      sliderRow(s,'Size',()=>B.size,v=>{B.size=v;},2,100,1);sliderRow(s,'Hardness',()=>B.hard,v=>{B.hard=v;},0,1,.01);sliderRow(s,'Flow',()=>B.flow,v=>{B.flow=v;},.05,1,.01);
      const rm=el('div','chips');tog(rm,'Mirror left and right',()=>B.mirror,v=>{B.mirror=v;});tog(rm,'Eraser',()=>B.erase,v=>{B.erase=v;});s.appendChild(rm);PEN.ui(s);
      s.appendChild(el('div','sub','The brush paints'));
      const rc=el('div','chips');[['col','Colour'],['rou','Roughness'],['met','Metal'],['hgt','Height'],['em','Glow']].forEach(([k,l])=>tog(rc,l,()=>B.use[k],v=>{B.use[k]=v;build2();}));s.appendChild(rc);
      if(B.use.col)colorRow(s,'Colour',()=>B.ch.col,v=>{B.ch.col=v;});
      if(B.use.rou)sliderRow(s,'Roughness',()=>B.ch.rou,v=>{B.ch.rou=v;},0,1,.01);
      if(B.use.met)sliderRow(s,'Metal',()=>B.ch.met,v=>{B.ch.met=v;},0,1,.01);
      if(B.use.hgt)sliderRow(s,'Height (low dents, high bumps)',()=>B.ch.hgt,v=>{B.ch.hgt=v;},0,1,.01);
      if(B.use.em)colorRow(s,'Glow colour',()=>B.ch.em,v=>{B.ch.em=v;});
      s.appendChild(el('div','ms-cr','Paint is saved with the project (Scene → Save project) and also exports as PNG maps.'));}
    SEC.mine=host=>{const s=sec(host,'My materials','saved on this device');
      s.appendChild(el('div','note','Make a material anywhere in this tab, name it here, and it stays in your library. Tap one to put it on the selected object. Export to share it or move it to another device.'));
      const o2=cur(),row=el('div','chips');
      const nm=document.createElement('input');nm.className='ms-q';nm.type='text';nm.maxLength=40;nm.placeholder='Name this material';nm.setAttribute('aria-label','Material name');nm.value=o2&&o2.ptex?o2.ptex.name:'';nm.style.flex='1 1 160px';nm.style.width='auto';
      const sv=btn('Save to library','pri',()=>{if(saveCurrent(nm.value.trim(),()=>build2()))nm.value='';});sv.disabled=!(o2&&surfaceOk(o2));
      nm.addEventListener('keydown',e=>{if(e.key==='Enter')sv.click();});row.append(nm,sv);s.appendChild(row);
      const row2=el('div','chips');row2.append(btn('New blank material','',()=>{const x=cur();if(!x||!surfaceOk(x)){toast('Pick an object first, or add a shape.');return;}clearTex(x);if(x.nmat)ngClear(x);clearPbr(x);put({...PB,col:'#d8d8d8',met:0,rou:.5});commit&&commit();curSec='surface';lsSet('n0.matsec','surface');build();toast('Blank material. Shape it in Surface, then come back and save it.',4200);}));s.appendChild(row2);
      const a=lib.load(),grid=el('div','ms-grid');
      if(!a.length)s.appendChild(el('div','note','Nothing saved yet. Try Quick, Textures or Surface, then save the result here.'));
      a.forEach(r=>{const cell=el('div');cell.style.cssText='border:1px solid var(--line);background:var(--raise);border-radius:14px;overflow:hidden;display:flex;flex-direction:column';
        const b=el('button');b.type='button';b.style.cssText='padding:0;border:0;background:none;color:inherit;text-align:left;min-height:44px';b.title='Put “'+r.name+'” on '+(o2?o2.name:'the selected object');
        if(r.thumb){const im=document.createElement('img');im.loading='lazy';im.alt='';im.src=r.thumb;im.style.cssText='width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#15161a';b.appendChild(im);}
        else{const ph=el('div');ph.style.cssText='aspect-ratio:1;display:grid;place-items:center;background:#15161a;font:600 10px var(--lab,monospace);color:var(--mute)';ph.textContent=r.nmat?'PATTERN':'MATERIAL';b.appendChild(ph);}
        const lb=el('span','',r.name);lb.style.cssText='display:block;padding:4px 6px 2px;font:600 10px var(--lab,monospace);letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';b.appendChild(lb);
        b.addEventListener('click',async()=>{b.style.opacity=.5;const ok=await useMat(cur(),r);b.style.opacity='';if(ok)build2();});
        const act=el('div');act.style.cssText='display:flex;gap:2px;padding:0 4px 4px';
        const mini=(t,label,f)=>{const x=el('button','chip',t);x.type='button';x.setAttribute('aria-label',label+' '+r.name);x.style.cssText='flex:1;min-height:44px;padding:0';x.addEventListener('click',f);return x;};
        act.append(mini('✎','Rename',()=>{const n=(prompt('Rename material',r.name)||'').trim().slice(0,40);if(!n)return;const l=lib.load(),k=l.find(z=>z.id===r.id);if(k){k.name=n;lib.save(l);build2();}}),
          mini('⧉','Duplicate',()=>{const l=lib.load(),k=l.find(z=>z.id===r.id);if(k&&l.length<LIBMAX){l.unshift({...clone(k),id:newId(),name:(k.name+' copy').slice(0,40),t:Date.now()});lib.save(l);build2();}}),
          mini('✕','Delete',()=>{if(!confirm('Delete “'+r.name+'” from your library?'))return;lib.save(lib.load().filter(z=>z.id!==r.id));build2();}));
        cell.append(b,act);grid.appendChild(cell);});
      s.appendChild(grid);
      const io=el('div','chips');io.append(btn('Export library','',()=>{const l=lib.load();if(!l.length){toast('Nothing to export yet.');return;}const bl=new Blob([matFile(l)],{type:'application/json'}),u=URL.createObjectURL(bl),an=document.createElement('a');an.href=u;an.download='n0ise-materials.n0mat.json';an.click();setTimeout(()=>URL.revokeObjectURL(u),4000);}),
        btn('Import library','',()=>{const f=document.createElement('input');f.type='file';f.accept='.json,.n0mat,application/json';f.onchange=async()=>{try{const t=await f.files[0].text(),add=readMats(t);if(!add.length)throw new Error('No materials found in that file.');add.forEach(r=>{if(!r.thumb)r.thumb=thumbFor(r);});const l=lib.load();lib.save(add.concat(l));toast('Added '+add.length+' material'+(add.length>1?'s':''));build2();}catch(e){toast(String(e.message||e),4200);}};f.click();}));s.appendChild(io);
      if(a.some(r=>r.ptex&&!r.ptex.id.startsWith('n0:')))s.appendChild(el('div','ms-cr','Texture materials keep a link to Poly Haven (CC0), so they need a connection the first time they load.'));
    };
    SEC.quick=host=>{
      const s=sec(host,'Materials');s.classList.add('ms-quick');
      const x=cur(),can=surfaceOk(x);
      if(!can){
        s.append(el('p','note',x?'This object has no material to change.':'Select an object, then tap a material to put it on.'));
        return;
      }
      const cats=el('div','ms-cats'),grid=el('div','ms-lib'),empty=el('p','note','Nothing matches that. Try a plain word: wood, shiny, cloth.'),buttons=[],recipe=Object.fromEntries(RECIPES);
      const listGet=k=>{try{const a=JSON.parse(lsGet(k)||'[]');return Array.isArray(a)?a.filter(n=>typeof n==='string'):[];}catch(e){return [];}},FAV='n0.matfav',REC='n0.matrecent';
      const group={Wood:'Wood',Metal:'Metal',Stone:'Stone',Building:'Building',Fabric:'Soft',Plastic:'Gloss',Nature:'Nature'},ALL=FAMILIES.flatMap(([f,l])=>l.map(n=>({id:n,label:presetName(n),fam:f,d:recipe[n]})))
        .concat(SURFACES.map(([n,g])=>({id:LOOKID(n),look:n,label:lookName(n),fam:group[g]||g,d:{...lookPbr(n),look:n},words:g+' '+LOOKS[n][4].pattern})));
      const now=()=>{const c=cur();return c&&c.ptex&&c.ptex.id.startsWith('n0:')?c.ptex.id:activeRecipe(c);};
      cats.setAttribute('role','group');cats.setAttribute('aria-label','Material families');grid.setAttribute('role','group');grid.setAttribute('aria-label','Materials');
      const q=document.createElement('input');q.type='search';q.className='ms-q';q.placeholder='Search '+ALL.length+' materials';q.setAttribute('aria-label','Search materials');
      const star=btn('Favourite','',()=>{const id=now();if(!id)return;const l=listGet(FAV),i=l.indexOf(id);if(i<0)l.unshift(id);else l.splice(i,1);lsSet(FAV,JSON.stringify(l.slice(0,60)));states();chipsRow();filter(family);});
      const states=()=>{const a=now();buttons.forEach(([b,n])=>b.setAttribute('aria-pressed',a===n));star.hidden=!a;const on=a&&listGet(FAV).includes(a);star.setAttribute('aria-pressed',!!on);star.textContent=on?'★ Favourite':'☆ Favourite';};
      const filter=f=>{family=f;[...cats.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f));const t=q.value.trim().toLowerCase(),order=f==='Favourites'?listGet(FAV):f==='Recent'?listGet(REC):null;let n=0;
        buttons.forEach(([b,id,fam,,words])=>{const on=t?words.includes(t):order?order.includes(id):f==='All'||fam===f;b.hidden=!on;b.style.order=order&&!t?order.indexOf(id):'';if(on)n++;});empty.hidden=n>0;};
      const chipsRow=()=>{const L=['All',...(listGet(FAV).length?['Favourites']:[]),...(listGet(REC).length?['Recent']:[]),...new Set(ALL.map(m=>m.fam))];if(!L.includes(family))family='All';
        cats.replaceChildren(...L.map(f=>{const b=el('button','',f);b.type='button';b.dataset.f=f;b.addEventListener('click',()=>{q.value='';filter(f);});return b;}));};
      q.addEventListener('input',()=>filter(family));
      const adjust=el('div','ms-adjust');
      const fillAdjust=()=>{adjust.replaceChildren();const c=cur(),m0=meshes(c).flatMap(n=>[n.material].flat())[0],T=c&&c.ptex;
        if(T){const u=()=>{retile(c);live();};colorRow(adjust,'Tint',()=>T.tint||'#ffffff',v=>{T.tint=v;u();});
          sliderRow(adjust,'Repeats',()=>T.rep,v=>{T.rep=v;u();},.25,12,.25);sliderRow(adjust,'Depth',()=>T.nk,v=>{T.nk=v;u();},0,3,.05);sliderRow(adjust,'Roughness',()=>T.rk,v=>{T.rk=v;u();},0,2,.01);}
        else{colorRow(adjust,'Colour',()=>P().col||'#'+(m0?.color?.getHexString?.()||'d8d8d8'),v=>{put({col:v});states();});
          sliderRow(adjust,'Gloss',()=>1-(P().rou==null?(m0?.roughness??.5):P().rou),v=>{put({rou:1-v});states();},0,1,.01);}
        const range=(label,get,k)=>sliderRow(adjust,label,get,v=>{put({[k]:v});states();},0,1,.01);
        if(!T){range('Metal',()=>P().met==null?(m0?.metalness??0):P().met,'met');range('Clear',()=>P().tr,'tr');}range('Coat',()=>P().cc,'cc');};
      /* one repeat has a real size, so bricks on a wall and bricks on a cup are both brick-sized; a tiny or huge object still gets a sensible count */
      const repeats=(o,n)=>{const b=new THREE.Box3().setFromObject(o.holder),v=b.getSize(new THREE.Vector3()),k=Math.max(v.x,v.y,v.z)/(LOOKS[n][4].scale||.5);return clamp(Math.round(k),1,8);};
      ALL.forEach(m=>{
        const d=m.d,b=el('button');b.type='button';b.dataset.recipe=m.id;
        const cv=document.createElement('canvas');cv.width=cv.height=168;cv.setAttribute('aria-hidden','true');cv.style.background='radial-gradient(circle at 38% 30%,#fff9,'+((m.look?LOOKS[m.look][1]:d.col)||'#999')+' 46%,#0009)';
        b.append(cv,el('span','',m.label));grid.appendChild(b);buttons.push([b,m.id,m.fam,cv,(m.label+' '+m.fam+' '+(m.words||'')+(d.met>.6?' metal shiny':'')+(d.rou!=null&&d.rou<.25?' shiny glossy':'')).toLowerCase()]);
        b.addEventListener('click',async()=>{
          const selected=cur();if(selected!==x||!surfaceOk(selected))return;
          if(!meshes(selected).some(n=>[n.material].flat().some(a=>a?.isMeshStandardMaterial))){
            toast('This object has no editable physical material.',4000);return;
          }
          if(selected.nmat)ngClear(selected);
          let ok;if(m.look){b.setAttribute('aria-busy','true');clearPbr(selected);ok=await applyTex(selected,{id:m.id,name:m.label,author:'n0ise',rep:selected.ptex?.id===m.id?selected.ptex.rep:repeats(selected,m.look)});b.removeAttribute('aria-busy');if(ok){setPbr(selected,lookPbr(m.look));live();}}
          else{if(selected.ptex)clearTex(selected);ok=put({...PB,...d});}
          if(ok){lsSet(REC,JSON.stringify([m.id,...listGet(REC).filter(n=>n!==m.id)].slice(0,12)));commit&&commit();states();fillAdjust();if(family!=='Recent')chipsRow(),filter(family);try{navigator.vibrate&&navigator.vibrate(8);}catch(e){}}
        });
      });
      const act=el('div','ms-two');
      act.append(star,btn('Fine-tune material','',()=>selectSection('surface')),
        btn('Use on Sigil brush','',()=>{const d=cur()?.pbr;if(!d){toast('Pick a material first.');return;}if(sigilUse)sigilUse({met:d.met,rou:d.rou,cc:d.cc,ccr:d.ccr,sh:d.sh,shc:d.shc,shr:d.shr,tr:d.tr,th:d.th,ior:d.ior,iri:d.iri,iriI:d.iriI,an:d.an,em:d.em,emc:d.emc,col:d.col});}));
      s.append(q,cats,grid,empty,el('div','sub','Adjust'),adjust,act);
      chipsRow();states();filter(family);fillAdjust();
      drawSwatches(ALL.map(m=>[m.id,m.d]),(n,src)=>{const hit=buttons.find(z=>z[1]===n);if(hit){hit[3].style.background='none';const g=hit[3].getContext('2d');g.clearRect(0,0,168,168);g.drawImage(src,0,0);}});
      if(openWorkshop)openWorkshop(s);
    };
    SEC.evolve=host=>{const s=sec(host,'Evolve');s.appendChild(el('div','note','Six variations, retained across tabs and visits. Tap to apply. Browse up to four generations and save any variation directly to your library.'));
      const tiles=el('div','ms-tiles'),cvs=[],buttons=[];
      const batch=()=>evolution.history[evolution.index]||null;
      for(let i=0;i<6;i++){
        const b=el('button');b.type='button';b.setAttribute('aria-label','Apply variation '+(i+1));
        const cv=document.createElement('canvas');cv.width=cv.height=112;b.appendChild(cv);cvs.push(cv);buttons.push(b);tiles.appendChild(b);
        b.addEventListener('click',()=>{const g=batch();if(g&&g.vars[i]&&put(g.vars[i])){evolution.picked=i;saveEvolve();toast('Variation '+(i+1)+' applied');build2();}});
      }
      const info=el('div','ms-cr','');
      const showBatch=()=>{
        const g=batch();buttons.forEach((b,i)=>{b.hidden=!g;b.setAttribute('aria-pressed',!!g&&evolution.picked===i);});
        if(g){renderTiles(g.vars,cvs);info.textContent='Generation '+(evolution.index+1)+' of '+evolution.history.length+' · '+g.mode+' · stored on this device';}
        else info.textContent='No generations yet. Select an object and tap Evolve to create six variants.';
      };
      const gen=mode=>{
        const vars=Array.from({length:6},(_,i)=>mode==='Surprise'?surprise():evolve(P(),mode==='Gentle'?.3:i<3?.5:1));
        evolution.history.unshift({t:Date.now(),mode,vars});evolution.history.length=Math.min(evolution.history.length,EVOLVE_MAX);evolution.index=0;evolution.picked=-1;saveEvolve();showBatch();
      };
      const r=el('div','chips');r.append(btn('Evolve','pri',()=>gen('Evolve')),btn('Gentle','',()=>gen('Gentle')),btn('Surprise me','',()=>gen('Surprise')));
      const hist=el('div','chips');
      hist.append(btn('Older','',()=>{if(evolution.index<evolution.history.length-1){evolution.index++;evolution.picked=-1;saveEvolve();showBatch();}}),
        btn('Newer','',()=>{if(evolution.index>0){evolution.index--;evolution.picked=-1;saveEvolve();showBatch();}}),
        btn('Save chosen','',()=>{
          const g=batch(),i=evolution.picked;if(!g||i<0||!g.vars[i]){toast('Tap a variation first.');return;}
          const name=(prompt('Name this material','Evolution '+(i+1))||'').trim().slice(0,40);if(!name)return;
          const all=lib.load();if(all.length>=LIBMAX){toast('My materials is full ('+LIBMAX+').');return;}
          const r={v:1,id:newId(),name,t:Date.now(),pbr:clone(g.vars[i]),ptex:null,nmat:null,thumb:''};r.thumb=thumbFor(r);
          if(lib.save([r,...all]))toast('Saved “'+name+'” to My materials');
        }));
      s.append(tiles,info,r,hist);showBatch();}
    SEC.tex=host=>{const s=sec(host,'Textures from Poly Haven','CC0');s.appendChild(el('div','note','Real photographed materials, free for any use. They load from Poly Haven when you tap one.'));
      const ctrl=el('div');
      library(s,'textures',async(x,b)=>{const o2=cur();if(!o2||!surfaceOk(o2)){toast('Pick an object first, or add a shape.');return;}b.style.opacity=.5;const ok=await applyTex(o2,{id:x.id,name:x.name,author:x.au});b.style.opacity='';if(ok){live();toast(x.name+' on '+o2.name);build2();}},id=>{const x=cur();return x&&x.ptex&&x.ptex.id===id;});
      s.appendChild(ctrl);
      const o2=cur();if(o2&&o2.ptex){const T=o2.ptex,u=()=>{retile(o2);live();};
        s.appendChild(el('div','sub','Texture: '+T.name));
        chipRow(s,[['1k','1K'],['2k','2K']],v=>T.res===v,v=>{applyTex(o2,{...T,res:v}).then(()=>{live();build2();});});
        sliderRow(s,'Tiling',()=>T.rep,v=>{T.rep=v;u();},.25,8,.05);sliderRow(s,'Relief',()=>T.nk,v=>{T.nk=v;u();},0,3,.05);sliderRow(s,'Roughness',()=>T.rk,v=>{T.rk=v;u();},0,2,.02);
        colorRow(s,'Tint',()=>T.tint||'#ffffff',v=>{T.tint=v;u();});
        s.appendChild(btn('Remove texture','',()=>{clearTex(o2);live();build2();}));
        if(T.author)s.appendChild(el('div','ms-cr','Poly Haven · CC0 · '+T.author));}}
    SEC.lab=host=>{const s=sec(host,'Picture from Lab','one input at a time');
      s.appendChild(el('div','note','Send a frame from Lab (Send to 3D texture), then choose where it goes. Base colour is colour. Roughness and relief are data: they use one grey channel and no tint, and colour effects never touch them. Relief changes shading (bump), not geometry or silhouette. Paint stays on top.'));
      const o2=cur();if(!o2||!surfaceOk(o2)){s.appendChild(el('div','note','Pick an object first.'));return;}
      let slot=lsGet('n0.labslot')||'base',rep=1;
      chipRow(s,[['base','Base colour'],['rou','Roughness (data)'],['hgt','Relief (data)']],v=>slot===v,v=>{slot=v;lsSet('n0.labslot',v);build2();});
      sliderRow(s,'Tiling',()=>rep,v=>{rep=v;},1,8,1);
      const r=el('div','chips');
      r.append(btn('Use latest from Lab','pri',async()=>{const target=cur(),chosen=slot,tiling=rep;if(!surfaceOk(target))return;try{const h=await import('./handoff.js'),rec=await h.peek('lab-texture');if(!rec||!rec.blob){toast('Nothing from Lab yet. In Lab, press Send to 3D texture.',4500);return;}
        const url=URL.createObjectURL(rec.blob);let im;try{im=await imgFromUrl(url);}finally{URL.revokeObjectURL(url);}if(cur()!==target){toast('Selection changed. Choose the target again.');return;}if(applyLab(target,{slot:chosen,rep:tiling,name:(rec.meta&&rec.meta.name)||'Lab texture'},im)){live();commit&&commit();toast('Lab picture on '+target.name+' as '+({base:'base colour',rou:'roughness',hgt:'relief'})[chosen]+'.',3200);build2();}}catch(e){toast('Couldn’t read the picture from Lab.',4000);}}),
        btn('Open Lab','',()=>{window.open('lab.html','n0ise-lab');}));
      s.appendChild(r);
      const have=o2.ltex?Object.keys(o2.ltex):[];
      const inputNames={base:'Base colour',rou:'Roughness',hgt:'Relief'};
      have.forEach(k=>{
        const current=o2.ltex[k],row=el('div','ms-lab-input');
        row.append(el('div','sub',inputNames[k]+': '+current.name));
        const controls=el('div','chips'),label=el('label','','Repeat');
        label.style.cssText='display:flex;align-items:center;gap:8px;flex:1;min-width:112px';
        const repeat=el('select');repeat.setAttribute('aria-label',inputNames[k]+' texture tiling');repeat.style.cssText='min-height:44px;flex:1';
        const reps=Array.from({length:8},(_,i)=>i+1);
        if(!reps.includes(current.rep))reps.push(current.rep);
        reps.sort((a,b)=>a-b).forEach(n=>repeat.add(new Option(n+' × '+n,String(n))));
        repeat.value=String(current.rep);
        repeat.addEventListener('change',async()=>{
          const next=Number(repeat.value);if(next===current.rep)return;
          repeat.disabled=true;
          try{
            const im=await imgFromUrl(current.url);
            if(cur()!==o2||o2.ltex?.[k]!==current){toast('Texture changed. Pick the input again.');return;}
            if(applyLab(o2,{slot:k,rep:next,name:current.name},im)){live();commit&&commit();build2();}
            else repeat.value=String(current.rep);
          }catch(e){repeat.value=String(current.rep);toast('Could not retile this picture. The original stays.');}
          finally{repeat.disabled=false;}
        });
        const remove=btn('Remove','',()=>{if(cur()!==o2)return;clearLab(o2,k);live();commit&&commit();build2();});
        remove.setAttribute('aria-label','Remove '+inputNames[k]+' texture');
        label.appendChild(repeat);controls.append(label,remove);row.append(controls);s.appendChild(row);
      });};
    SEC.surface=host=>{const s=sec(host,'Fine-tune material');const set=(k,v)=>{put({[k]:v});};
      if(!surfaceOk(cur())){
        s.appendChild(el('div','note','Select an object with a material surface to change these settings.'));return;
      }
      colorRow(s,'Base colour',()=>P().col||'#d8d8d8',v=>set('col',v));
      sliderRow(s,'Roughness',()=>P().rou==null?(meshes(cur()).flatMap(n=>[n.material].flat())[0]?.roughness??.5):P().rou,v=>set('rou',v),0,1,.01);
      sliderRow(s,'Metal',()=>P().met==null?(meshes(cur()).flatMap(n=>[n.material].flat())[0]?.metalness??0):P().met,v=>set('met',v),0,1,.01);
      const optic=el('details','scene-group');optic.open=!!P().tr;
      optic.append(el('summary','','Glass & transmission'),el('div','note','Transmission preserves the surface and lets light through it. Roughness blurs the view. Use Opacity below to fade the whole surface instead.'));
      sliderRow(optic,'Transmission',()=>P().tr,v=>set('tr',v),0,1,.01);
      sliderRow(optic,'Glass thickness',()=>P().th,v=>set('th',v),0,4,.05);
      sliderRow(optic,'Refraction (IOR)',()=>P().ior,v=>set('ior',v),1,2.4,.01);
      colorRow(optic,'Glass tint',()=>P().atc,v=>{put({atc:v,atd:P().atd||2});});s.appendChild(optic);
      const more=el('details','scene-group');more.appendChild(el('summary','','Coat, sheen, glow & more'));
      sliderRow(more,'Clear coat',()=>P().cc,v=>set('cc',v),0,1,.01);sliderRow(more,'Coat roughness',()=>P().ccr,v=>set('ccr',v),0,1,.01);
      sliderRow(more,'Sheen',()=>P().sh,v=>set('sh',v),0,1,.01);colorRow(more,'Sheen colour',()=>P().shc,v=>set('shc',v));
      sliderRow(more,'Iridescence',()=>P().iri,v=>set('iri',v),0,1,.01);sliderRow(more,'Film index',()=>P().iriI,v=>set('iriI',v),1,2.4,.01);
      sliderRow(more,'Anisotropy',()=>P().an,v=>set('an',v),0,1,.01);sliderRow(more,'Specular',()=>P().spi,v=>set('spi',v),0,1,.01);
      sliderRow(more,'Glow',()=>P().em,v=>set('em',v),0,4,.05);colorRow(more,'Glow colour',()=>P().emc,v=>set('emc',v));
      s.appendChild(more);
      sliderRow(s,'Opacity',()=>P().opa,v=>set('opa',v),0,1,.01);
      const r=el('div','chips');r.append(btn('Reset surface values','',()=>{const x=cur();if(!x)return;clearPbr(x);live();commit&&commit();build2();}),
        btn('Copy to all objects','',()=>{const x=cur();if(!x||!x.pbr)return;S.objs.forEach(y=>{if(y!==x&&surfaceOk(y))setPbr(y,clone(x.pbr));});bump();commit&&commit();toast('Copied to every object');}));s.appendChild(r);}
    SEC.pattern=host=>{const s=sec(host,'Pattern');s.appendChild(el('div','note','Build a procedural material from nodes, like Substance Designer. It sits under the layers above.'));
      const r=el('div','chips');r.append(btn('Open node graph','pri',()=>{openGraph();}),btn('Remove pattern','',()=>{const x=cur();if(x&&x.nmat){ngClear(x);live();build2();}}));s.appendChild(r);}
    SEC.env=host=>{const s=sec(host,'Environment','CC0');s.appendChild(el('div','note','The light and reflections your materials see. Pick a real place to judge glass and metal.'));
      const r=el('div','chips');r.append(btn('Studio','',()=>{studioEnv(pv);bump();}));s.appendChild(r);
      library(s,'hdris',async(x,b)=>{b.style.opacity=.5;await useHdri(x.id,pv);b.style.opacity='';},id=>hdrId===id);
      sliderRow(s,'Scene environment strength',()=>S.env,v=>{if(c.setEnvStrength)c.setEnvStrength(v);else S.env=v;bump();},0,2,.05);}

    SEC.light=host=>{const s=sec(host,'Light','scene presets');s.appendChild(el('div','note','Presets light the actual scene and replace only your last Material preset. Lights you added yourself stay. The small material preview has separate lighting; Path trace there is for comparing materials.'));
      const aim=()=>{const o=cur();return o?.holder?new THREE.Box3().setFromObject(o.holder).getCenter(new THREE.Vector3()):controls.target.clone();};
      const RIGS=[
        ['Studio',[['dir',{color:'#fff4e6',intensity:2.6,d:[3,4,3]}],['point',{color:'#8fb4ff',intensity:14,d:[-3,2,2]}],['spot',{color:'#ffffff',intensity:70,d:[0,3,-3]}]]],
        ['Softbox',[['area',{color:'#fff7ed',intensity:7,size:2,d:[-2,2.7,2.8]}],['point',{color:'#dce6ff',intensity:6,d:[2,.8,2]}]]],
        ['Neon club',[['point',{color:'#ff2bd6',intensity:40,d:[-3,1.5,2]}],['point',{color:'#18e7ff',intensity:40,d:[3,1.5,2]}],['point',{color:'#7a4dff',intensity:20,d:[0,3,-3]}]]],
        ['Golden hour',[['dir',{color:'#ffb868',intensity:3.4,d:[4,1.2,2]}],['point',{color:'#6f93ff',intensity:8,d:[-3,2,-2]}]]],
        ['Rim light',[['spot',{color:'#ffffff',intensity:120,d:[-2,2,-4],angle:40}],['spot',{color:'#9fc2ff',intensity:90,d:[2.5,2,-4],angle:40}],['point',{color:'#ffd9b0',intensity:4,d:[0,1,4]}]]],
        ['Underlight',[['point',{color:'#4dff9a',intensity:40,d:[0,-2,2]}],['point',{color:'#ff3a3a',intensity:6,d:[0,3,-2]}]]],
        ['Moonlight',[['dir',{color:'#9db8ff',intensity:1.6,d:[-3,5,2]}],['point',{color:'#ffd9a8',intensity:6,d:[2,.5,3]}]]]
      ];
      const rr=el('div','chips');RIGS.forEach(([n,list])=>rr.appendChild(btn(n,'',()=>{
        try{const t=aim().toArray(),roles=list.length===2?['key','fill']:['key','fill','rim'];
          LGT.materialRig(list.map(([type,p],i)=>({type,name:n+' '+roles[i],color:p.color,intensity:p.intensity,...(p.size!=null?{size:p.size}:{}),angle:p.angle||35,pos:t.map((v,j)=>v+p.d[j]),target:t})));
          commit?.();toast(n+' preset applied. Other lights kept.');
        }catch(e){toast('Could not set that preset. Existing lights were kept.');}
      })));
      rr.appendChild(btn('Remove preset lights','',()=>{LGT.removeMaterialRig();commit?.();}));s.appendChild(rr);
      s.appendChild(el('div','sub','Path trace (preview)'));
      sliderRow(s,'Blur (depth of field)',()=>0,v=>{pv.blur(v);},0,1,.01);
      sliderRow(s,'Quality (samples)',()=>160,v=>{pv.cap(Math.round(v));},20,600,10);
      const r2=el('div','chips');r2.append(btn('Render scene','pri',()=>{renderScene&&renderScene();}),btn('Save preview','',()=>pv.snap()),btn('Manage scene lights','',()=>{gotoTab&&gotoTab('light');}));s.appendChild(r2);
      s.appendChild(el('div','ms-cr','Path tracing by three-gpu-pathtracer (MIT). It loads the first time you switch it on.'));}

    SEC.fx=host=>{const s=sec(host,'Effects on 3D');s.appendChild(el('div','note','Surface FX move with an object or its parts. Screen FX process the picture after it renders.'));
      const r=el('div','chips');r.append(btn('Surface FX','pri',()=>gotoTab&&gotoTab('surf')),btn('Screen FX','',()=>gotoTab&&gotoTab('look')),btn('Edit n0ise effects','',()=>fxOpen&&fxOpen()),btn('Hardware looks','',()=>openLook&&openLook()));s.appendChild(r);}
    const NAMES=[['mine','My materials'],['quick','Presets'],['paint','Paint'],['tex','Textures'],['lab','Lab picture'],['surface','Fine-tune'],['evolve','Evolve'],['pattern','Pattern'],['light','Light'],['env','Environment'],['fx','Effects']];
    const nav=el('div','ms-nav');nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Material sections');
    const body=el('div','ms-body'),deck=el('div','ms-deck');
    if(!SEC[curSec])curSec='quick';
    renderBody=()=>{const y=scroll?.scrollTop||0;body.replaceChildren();
      nav.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.k===curSec));
      paintFlow();
      if(curSec==='quick'||curSec==='surface')body.after(deck);else body.before(deck);
      back.hidden=curSec==='quick';
      try{SEC[curSec](body);}catch(e){console.error(e);body.appendChild(el('div','note','This section hit a problem. Try another one, then come back.'));}
      if(surfaceOk(cur())&&['quick','mine','surface','tex','lab','paint','pattern','evolve'].includes(curSec)){
        try{const maps=el('details','scene-group');maps.appendChild(el('summary','','Material maps'));mapStrip(maps,cur());maps.addEventListener('toggle',()=>{if(!maps.open)return;while(maps.children.length>1)maps.lastChild.remove();mapStrip(maps,cur());});body.appendChild(maps);}catch(e){console.error(e);}}
      if(scroll)scroll.scrollTop=y;
    };
    function selectSection(k){
      curSec=k;lsSet('n0.matsec',k);
      if(scroll)scroll.scrollTop=0;renderBody();
      if(k==='quick'||k==='surface'){
        const heading=body.querySelector('.st');
        if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
      }else nav.querySelector(`[data-k="${k}"]`)?.scrollIntoView({inline:'center',block:'nearest'});
    }
    const STAGES=[['surface','Surface',['quick','mine','surface','tex','lab','evolve']],['paint','Paint',['paint']],['graph','Graph',['pattern']],['more','More',['light','env','fx']]];
    const stageOf=k=>(STAGES.find(x=>x[2].includes(k))||STAGES[0])[0];
    const flow=el('div','chips ms-flow');flow.setAttribute('role','group');flow.setAttribute('aria-label','Material flow');flow.style.margin='6px 0';
    const paintFlow=()=>{const st=stageOf(curSec);[...flow.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===st));[...nav.children].forEach(b=>{if(b.dataset.k!=='_pv')b.hidden=stageOf(b.dataset.k)!==st;});};
    STAGES.forEach(([k,l,secs])=>{const b=el('button','chip',l);b.type='button';b.dataset.k=k;b.addEventListener('click',()=>{if(stageOf(curSec)===k)return;selectSection(secs[0]);});flow.appendChild(b);});
    NAMES.forEach(([k,l])=>{const b=el('button','',l);b.type='button';b.dataset.k=k;b.setAttribute('role','tab');b.addEventListener('click',()=>{if(k!==curSec)selectSection(k);});nav.appendChild(b);});
    const pvb=el('button','','Sample');pvb.type='button';pvb.setAttribute('aria-label','Preview material sample');
    const syncSample=()=>{syncPreview();pvb.disabled=!pv.available();pvb.setAttribute('aria-pressed',pv.available()&&lsGet('n0.matprev')==='1');};
    pvb.addEventListener('click',()=>{const h=lsGet('n0.matprev')==='1';lsSet('n0.matprev',h?'0':'1');syncSample();if(!h)pv.dirty();});
    onPreviewAvailability=syncSample;syncSample();
    const top=el('div','ms-top'),tgt=el('div','ms-tgt'),who=el('div','who'),status=el('div','ms-status');
    const targetName=el('b'),targetSub=el('span'),back=btn('Presets','',()=>selectSection('quick'));
    back.setAttribute('aria-label','Back to material presets');
    const choose=btn('Choose an object','pri',()=>chooseSceneObject&&chooseSceneObject());
    who.append(targetName,targetSub);status.setAttribute('role','status');
    function syncTarget(){
      const t=cur();targetName.textContent=t?t.name:'No object selected';targetName.title=t?.name||'';
      targetSub.textContent='';
      const n=activeRecipe(t);
      status.textContent=t&&surfaceOk(t)?'Current: '+(n?presetName(n):t.ptex?t.ptex.name:t.nmat?'Procedural material':t.pbr?'Custom material':'Original material'):'';
      status.hidden=!status.textContent;
      choose.textContent=S.objs.length?'Choose an object':'Add a shape';
      choose.hidden=!!surfaceOk(t);
    }
    syncTarget();
    const mk=(t,title,f)=>{const b=el('button','',t);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.addEventListener('click',f);return b;};
    const doReset=()=>{const x=cur();if(!x||!surfaceOk(x)){toast('Pick an object first.');return;}
      try{clearPbr(x);clearTex(x);if(x.nmat&&ngClear)ngClear(x);if(x.paint)PNT.reset(x);}catch(e){console.error(e);}
      live();commit&&commit();build();toast('Material reset. Undo brings it back.',2600);};
    const acts=el('div','ms-actions'),save=mk('Save','Save this material to My materials',()=>{const x=cur();if(!x||!surfaceOk(x)){toast('Pick an object with a material first.');return;}const n=(prompt('Name this material',activeRecipe(x)?presetName(activeRecipe(x)):x.ptex?.name||'')||'').trim();if(!n)return;saveCurrent(n,()=>{if(curSec==='mine')build2();});}),reset=mk('Reset','Reset this object’s material',doReset);
    save.disabled=reset.disabled=!surfaceOk(o);
    acts.append(save,mk('↶','Undo',()=>undo&&undo()),mk('↷','Redo',()=>redo&&redo()),reset);tgt.append(who,back,pvb);
    top.append(tgt,status,choose);stk.appendChild(top);
    deck.append(el('div','sub','Material tools'),flow,nav,acts);pane.append(body,deck);renderBody();
    if(scroll&&sy)scroll.scrollTop=sy;
  }
  let t2=0;const build2=()=>{clearTimeout(t2);t2=setTimeout(()=>{renderBody&&renderBody();},20);};
  /* rebuild when another object is picked while the tab is open */
  setInterval(()=>{if(pane.hidden)return;const o=cur();const id=o?o.id:null;if(id!==shown){build();}},500);
  return {PNT,applyLab,clearLab,imgFromUrl,selectionChanged(){if(!pane.hidden&&(cur()?.id??null)!==shown)build();},matLib:{load:lib.load,capture,use:useMat,readMats},paintOff(){PNT.setOn(false);},paintFiles:(o,p)=>PNT.toFiles(o,p),paintLoad:(o,i,p,g)=>PNT.fromFiles(o,i,p,g),show(){build();},refresh(){if(!pane.hidden)build();},applyTex,clearTex,setPbr,clearPbr,upgrade,physProps:o=>{if(o&&o.pbr){upgrade(o);phys(o).forEach(m=>physProps(THREE,m,norm(o.pbr)));}}};
}
