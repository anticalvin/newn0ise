// Visual-only labels for two exact existing packed litter matches: upright cooldrink can + chip pouch.
// Model-local coordinates stay separate from world position, so rotating a scene
// never shifts the artwork. No new faces, collision, assets, or gameplay state.
import * as THREE from 'three';
import { heldTexturePath } from './package-art.js';
import { foregroundAtlas } from './shopdepth.js';
export const CAN_MODEL_ID='01-cooldrink-can-upright';
export const PACKET_MODEL_ID='13-discarded-chip-packet';
export const propLabelKind=id=>id===CAN_MODEL_ID?1:id===PACKET_MODEL_ID?2:0;
export function isPacketTopTriangle(geo,a,b,c){return [a,b,c].every(i=>geo.n[i*3+1]>.7&&geo.p[i*3+1]>.017&&geo.p[i*3+1]<.026);}
export function packetLabelUV(x,z){const u=Math.max(0,Math.min(1,(x+.058)/.116)),v=Math.max(0,Math.min(1,(z+.084448)/.168896));return [(789.5+212*u)/1024,1-(262.5+243*(1-v))/2048];}
export const CAN_LABEL_BOTTOM=.009,CAN_LABEL_TOP=.097;
export function isCanSideTriangle(geo,a,b,c) {
  for(const i of [a,b,c]){
    const x=geo.p[i*3],y=geo.p[i*3+1],z=geo.p[i*3+2],ny=geo.n[i*3+1],r=Math.hypot(x,z);
    if(y<.008||y>.0985||r<.029||r>.0355||Math.abs(ny)>.55)return false;
  }
  return true;
}
export function canLabelUV(x,y,z) {
  return [Math.atan2(x,z)/(Math.PI*2)+.5,Math.max(0,Math.min(1,(y-CAN_LABEL_BOTTOM)/(CAN_LABEL_TOP-CAN_LABEL_BOTTOM)))];
}
let uniforms;
function imageUniforms() {
  if(uniforms)return uniforms;
  const blank=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);blank.colorSpace=THREE.SRGBColorSpace;blank.needsUpdate=true;
  uniforms={uCanWrap:{value:blank},uCanWrapReady:{value:0}};
  if(typeof Image==='function'&&typeof document!=='undefined'){
    const im=new Image();
    im.onload=()=>{if(im.naturalWidth!==1024||im.naturalHeight!==512)return;const map=new THREE.Texture(im);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.needsUpdate=true;uniforms.uCanWrap.value=map;uniforms.uCanWrapReady.value=1;blank.dispose();};
    im.src=new URL(heldTexturePath('fizzytaxi'),document.baseURI).href;
  }
  return uniforms;
}
// Exact fallback uses the existing vertex-colour material and its existing
// masonry/cutaway/shadow shader hooks, not an altered generic product.
export function stageCanLabelMaterial(base) {
  const m=base.clone(),baseBefore=base.onBeforeCompile,baseKey=base.customProgramCacheKey.bind(base),label=imageUniforms(),shelf=foregroundAtlas();
  m.onBeforeCompile=(sh,r)=>{
    baseBefore.call(base,sh,r);
    Object.assign(sh.uniforms,label,shelf);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 packLocal; varying vec4 vPackLocal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPackLocal=vec4(packLocal.xyz*.125,packLocal.w*2.);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vPackLocal; uniform sampler2D uCanWrap; uniform float uCanWrapReady; uniform sampler2D uFrontLabels; uniform float uFrontLabelsReady;').replace('#include <color_fragment>',`#include <color_fragment>
vec3 dx=dFdx(vPackLocal.xyz),dy=dFdy(vPackLocal.xyz);
if(vPackLocal.w<1.5&&uCanWrapReady>.5){
  float rr=max(dot(vPackLocal.xz,vPackLocal.xz),.000001);
  vec2 canUV=vec2(atan(vPackLocal.x,vPackLocal.z)/6.28318530718+.5,clamp((vPackLocal.y-.009)/.088,0.,1.));
  vec2 canDX=vec2((vPackLocal.z*dx.x-vPackLocal.x*dx.z)/(rr*6.28318530718),dx.y/.088);
  vec2 canDY=vec2((vPackLocal.z*dy.x-vPackLocal.x*dy.z)/(rr*6.28318530718),dy.y/.088);
  diffuseColor.rgb=textureGrad(uCanWrap,canUV,canDX,canDY).rgb;
}else if(vPackLocal.w>1.5&&uFrontLabelsReady>.5){
  vec2 q=clamp((vPackLocal.xz+vec2(.058,.084448))/vec2(.116,.168896),0.,1.);
  vec2 uv=vec2((789.5+212.*q.x)/1024.,1.-(262.5+243.*(1.-q.y))/2048.);
  vec2 scale=vec2(212./(.116*1024.),243./(.168896*2048.));
  diffuseColor.rgb=textureGrad(uFrontLabels,uv,dx.xz*scale,dy.xz*scale).rgb;
}`);
  };
  m.customProgramCacheKey=()=>baseKey()+'|pantry-litter-labels-v2';
  return m;
}
