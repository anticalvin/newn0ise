// Decorative product surfaces only. Same shared texture as shop windows, no extra draw or geometry.
import * as THREE from 'three';
import { nativeLabelRect, SHELF_ATLAS_SIZE, SHELF_ATLAS_HEIGHT } from './package-art.js';
import { foregroundAtlas } from './shopdepth.js';

const ROUND=['kloofspring','potpartysauce','vibekoffietin','fizzytaxibottle','goldenturn','fizzytaxi','potparty','harbour9','chisashake','stoeporchard'];
const BOX=['morningfoldmilk','sweetcircuit','fruitydetour','grainvalley','krakkrakcorn','morningfoldspread','stagesixcandles','mealiemoon','sundayspoon','kloofleaf','dunkoclock','krakkrak','morningfold','droogdaar'];
const CLEAN_ROUND=['sudssisters','kloofspring','goldenturn'], CLEAN_BOX=['spincity','barofday','stagesixcandles','sweetcircuit'];
export function shelfSlotLabel(i,r,v,h1,round){
  const pool=round?(r===0?CLEAN_ROUND:ROUND):(r===0?CLEAN_BOX:BOX);
  return pool[Math.floor(h1(i,r,v+419)*pool.length)];
}
export function atlasUV(id,u,v){
  const b=nativeLabelRect(id); if(!b||!Number.isFinite(u)||!Number.isFinite(v))return null;
  const [x,y,w,h]=b,clamp=n=>Math.max(0,Math.min(1,n));
  return [(x+.5+(w-1)*clamp(u))/SHELF_ATLAS_SIZE,1-(y+.5+(h-1)*(1-clamp(v)))/SHELF_ATLAS_HEIGHT];
}
const ATTR='pantryUV';
// All positions/normals/colors are untouched. Each triangle has three unshared vertices.
// Existing body and raised paper strip get the same UV field, preventing a white strip from obscuring the art.
export function tagPackage(g,id,{kind,x,y,z,w,h,d,segments=9}){
  if(!nativeLabelRect(id))return g;
  const p=g.attributes.position,n=g.attributes.normal,U=new Int16Array(p.count*2).fill(-32767);
  for(let t=0;t<p.count;t+=3){
    const normalOk=j=>kind==='round'?Math.abs(n.getY(j))<.05:kind==='front'?n.getZ(j)>.99:kind==='side'?n.getX(j)<-.99:kind==='top'?n.getY(j)>.99:false;
    if(![t,t+1,t+2].every(normalOk))continue;
    const uv=[];
    for(let j=t;j<t+3;j++){
      const a=p.getX(j)-x,b=p.getY(j)-y,c=p.getZ(j)-z;
      const seam=Math.floor(segments/2)/segments, turn=(Math.atan2(a,c)/(Math.PI*2)-seam+2)%1;
      uv.push(kind==='round'?[turn<.00001||turn>1-.00001?0:turn,.5+b/h]:kind==='front'?[.5+a/w,.5+b/h]:kind==='side'?[.5+c/d,.5+b/h]:[.5+a/w,.5-c/d]);
    }
    // Cylinder UV seam lies behind the package. Duplicate seam-side triangle vertices already exist.
    if(kind==='round'&&Math.max(...uv.map(q=>q[0]))-Math.min(...uv.map(q=>q[0]))>.5) {
      for(const q of uv)if(q[0]<.5)q[0]+=1;
    }
    uv.forEach(([u,v],j)=>U.set(atlasUV(id,u,v).map(a=>Math.round(a*32767)),(t+j)*2));
  }
  g.setAttribute(ATTR,new THREE.BufferAttribute(U,2,true));return g;
}
export function ensurePackageUV(g){
  if(!g.hasAttribute(ATTR))g.setAttribute(ATTR,new THREE.BufferAttribute(new Int16Array(g.attributes.position.count*2).fill(-32767),2,true));
  return g;
}
export function packageMaterial(m){
  const before=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){
    before?.call(this,sh,r);
    Object.assign(sh.uniforms,foregroundAtlas());
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 pantryUV; varying vec2 vPantryUV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPantryUV=pantryUV;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPantryUV; uniform sampler2D uFrontLabels; uniform float uFrontLabelsReady;')
      .replace('#include <color_fragment>','#include <color_fragment>\nif(uFrontLabelsReady > .5 && vPantryUV.x >= 0.) diffuseColor.rgb=texture2D(uFrontLabels,vPantryUV).rgb;');
  };
  m.customProgramCacheKey=()=> 'native-pantry-atlas-v1';return m;
}
