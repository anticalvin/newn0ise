// An opt-in real reflected-camera flat surface. This is intentionally not the
// screen-space road MirrorPass. One live plane per renderer, fixed target budget,
// explicit quality fallback and lifecycle; designed to be reused by all hosts.
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {field} from './schema.js';
const slots=new WeakMap(), rendering=new WeakSet();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
export function planarTarget(width,depth,device='desktop'){
 const max=device==='mobile'?256:512,ratio=clamp(width/depth,.5,2);
 return {width:Math.max(128,Math.floor(max*Math.min(1,ratio))),height:Math.max(128,Math.floor(max*Math.min(1,1/ratio)))};
}
export function planarSurface(renderer,{width=4,depth=3,tint='#a5a5a5',enabled=true,device='desktop'}={}){
 width=clamp(width,.2,40);depth=clamp(depth,.2,40);
 const root=new THREE.Group(),geo=new THREE.PlaneGeometry(width,depth),fallbackMat=new THREE.MeshStandardMaterial({color:tint,metalness:.12,roughness:.36}),fallback=new THREE.Mesh(geo,fallbackMat);fallback.rotation.x=-Math.PI/2;fallback.position.y=.014;root.add(fallback);
 let active=null,dead=false,renderCount=0;const target=planarTarget(width,depth,device);
 function closeMirror(){if(active){root.remove(active);active.dispose();active=null;if(slots.get(renderer)===root)slots.delete(renderer);}fallback.visible=true;}
 function setEnabled(on){
  if(dead)return false;
  if(!on||device==='mobile'||!renderer?.isWebGLRenderer){closeMirror();return false;}
  if(active)return true;
  if(slots.has(renderer))return false;
  let mirror;
  try{
   mirror=new Reflector(geo,{color:new THREE.Color(tint),textureWidth:target.width,textureHeight:target.height,clipBias:.003,multisample:0});
   mirror.rotation.x=-Math.PI/2;mirror.position.y=.014;mirror.name='Core planar reflected camera';const draw=mirror.onBeforeRender;
   mirror.onBeforeRender=function(r,s,c){if(rendering.has(r))return;rendering.add(r);const rt=r.getRenderTarget(),xr=r.xr.enabled,sh=r.shadowMap.autoUpdate,vis=mirror.visible,viewport=r.getViewport(new THREE.Vector4()),scissor=r.getScissor(new THREE.Vector4()),scissorTest=r.getScissorTest();
    try{draw.call(this,r,s,c);renderCount++;}
    finally{r.xr.enabled=xr;r.shadowMap.autoUpdate=sh;r.setRenderTarget(rt);r.setViewport(viewport);r.setScissor(scissor);r.setScissorTest(scissorTest);mirror.visible=vis;rendering.delete(r);}
   };
   root.add(mirror);slots.set(renderer,root);active=mirror;fallback.visible=false;return true;
  }catch(e){mirror?.dispose();fallback.visible=true;return false;}
 }
 setEnabled(enabled);
 return {root,target,setEnabled,get active(){return !!active},get mirror(){return active},get renderCount(){return renderCount},dispose(){if(dead)return;closeMirror();dead=true;fallbackMat.dispose();geo.dispose();root.removeFromParent();}};
}
// Authorable via the existing Core entity registry (saved as plain data). The
// surface is visual, intentionally has no collision: place over an actual floor.
export function registerPlanarSurface(E){
 E.register('surface.planar',{label:'Planar reflection surface',category:'Build',components:['model'],
  schema:[field('width','number',{min:.2,max:40,default:4}),field('depth','number',{min:.2,max:40,default:3}),field('tint','color',{default:'#a5a5a5'})],
  build(r,ctx){const app=ctx.app,device=globalThis.window?.n0Device?.mobile?'mobile':'desktop',s=planarSurface(app.renderer,{...r.parameters,device});return {object:s.root,colliders:()=>[],dispose:()=>s.dispose(),info:()=>({mode:s.active?'planar-reflected-camera':'matte-fallback',target:s.target})};}});
}
