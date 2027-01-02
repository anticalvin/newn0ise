// Native CloudPass with actual volume noise, steady atmosphere and rotated
// camera. A camera roll maps each world ray to the exact opposite screen
// pixel. Counter-rotating the result isolates spurious screen-phase shimmer.
import assert from 'node:assert/strict';import {launch}from './cdp.mjs';
const page=`<!doctype html><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module>
import * as THREE from 'three';import {CloudPass,cloudSampling} from '/src/core/cloudpass.js';
const W=320,H=200,r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(W,H);document.body.append(r.domElement);
const read=new THREE.WebGLRenderTarget(W,H,{depthBuffer:true,depthTexture:new THREE.DepthTexture(W,H)}),out=new THREE.WebGLRenderTarget(W,H),p=new CloudPass();p.setSize(W,H);
const cam=new THREE.PerspectiveCamera(65,W/H,.1,120000),sky={sun:new THREE.Vector3(-.6,.62,-.51).normalize(),cover:.75,base:1500,top:3100,drift:[311,77],origin:[1400,4200],lit:[1.6,1.5,1.36],shade:[.4,.5,.66],storm:0,flash:0,hole:null,cloth:null,clock:0};
cam.position.set(0,2,0);cam.lookAt(-.8,2.36,-.46);cam.updateMatrixWorld(true);const base=cam.quaternion.clone();
p.camera=cam;p.sky=sky;
const flat=new THREE.Scene(),bc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);flat.background=new THREE.Color(0x87a5c7);
r.setRenderTarget(read);r.render(flat,bc);
function raw(){const t=p.rt,w=t.width,h=t.height,d=new Uint16Array(w*h*4);r.readRenderTargetPixels(t,0,0,w,h,d);const a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=1-THREE.DataUtils.fromHalfFloat(d[i*4+3]);return{w,h,a:Array.from(a)};}
function sample(stable,roll=0,scale=2,rebase=false,yaw=0){p.stablePhase=stable;p.scale=scale;p.filter=.9;p.setSize(W,H);cam.quaternion.copy(base);cam.rotateY(yaw);cam.rotateZ(roll);cam.position.set(rebase?-1000:0,2,rebase?2000:0);sky.origin=[rebase?2400:1400,rebase?2200:4200];cam.updateMatrixWorld(true);p.render(r,out,read);return raw();}
window.run=()=>{
 // Render same world rays in reverse raster order. Actual opacity edge
 // error is measured on pixels whose reference really lies on a cloud edge.
 const result={};
 const diff=(a,b,flip=true)=>{let all=0,edge=0,n=0,max=0,texture=0;for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){let i=y*a.w+x,j=flip?(a.h-1-y)*a.w+a.w-1-x:i;const u=a.a[i],v=b.a[j],d=Math.abs(u-v);all+=d;if(u>.04&&u<.9){edge+=d;n++;max=Math.max(max,d);}if(x>0)texture+=Math.abs(u-a.a[i-1]);}return{mae:all/a.a.length,edge:edge/Math.max(1,n),count:n,max,texture:texture/a.a.length};};
 for(const name of ['old','new']){const stable=name==='new',a=sample(stable),flip=sample(stable,Math.PI),repeat=sample(stable),rebased=sample(stable,0,2,true);
  const rot=diff(a,flip),fixed=diff(a,repeat,false),rebase=diff(a,rebased,false);
  const a3=sample(stable,0,3),flip3=sample(stable,Math.PI,3);
  // Native yaw overlap: project the world direction from the reference
  // center of each texel into the rotated camera, bilinear sample its mask.
  const rotated=sample(stable,0,2,false,.014),q=cam.quaternion.clone().invert(),tan=Math.tan(65*Math.PI/360),aspect=W/H;
  let error=0,n=0;for(let y=3;y<a.h-3;y++)for(let x=3;x<a.w-3;x++){
   const u=a.a[y*a.w+x];if(u<.04||u>.9)continue;
   const dir=new THREE.Vector3((2*(x+.5)/a.w-1)*tan*aspect,(2*(y+.5)/a.h-1)*tan,-1).normalize().applyQuaternion(base).applyQuaternion(q);
   const px=(dir.x/-dir.z/tan/aspect+1)*.5*a.w-.5,pz=(dir.y/-dir.z/tan+1)*.5*a.h-.5,ix=Math.floor(px),iz=Math.floor(pz);
   if(ix<0||iz<0||ix+1>=a.w||iz+1>=a.h)continue;const fx=px-ix,fz=pz-iz,at=(X,Z)=>rotated.a[Z*a.w+X],v=(at(ix,iz)*(1-fx)+at(ix+1,iz)*fx)*(1-fz)+(at(ix,iz+1)*(1-fx)+at(ix+1,iz+1)*fx)*fz;error+=Math.abs(u-v);n++;
  }
  result[name]={rot,static:fixed,rebase,lean:diff(a3,flip3),yaw:error/n,yawCount:n,opacity:a.a.reduce((s,v)=>s+v,0)/a.a.length};
 }
 p.renderToScreen=true;sample(true);return result;
};
</script>`;
const b=await launch({width:340,height:220,request(q,r){if(q.url==='/cloud-edge-proof.html'){r.writeHead(200,{'content-type':'text/html'});r.end(page);return true;}return false;}});
try{assert(await b.open('/cloud-edge-proof.html','typeof run==="function"'));const r=await b.eval('run()',120000);console.log(JSON.stringify(r,null,2));assert.ok(r.old.rot.count>50&&r.new.rot.count>50);assert.ok(r.old.rot.edge>.002&&r.new.rot.edge<r.old.rot.edge*.25);assert.ok(r.new.lean.edge<r.old.lean.edge*.25);assert.ok(r.new.static.mae<.0001&&r.new.rebase.mae<.002);assert.ok(r.new.yaw<r.old.yaw*.85,JSON.stringify(r));assert.ok(r.new.opacity>.015&&Math.abs(r.new.opacity-r.old.opacity)<.08);assert.ok(r.new.rot.texture>r.old.rot.texture*.65);assert.deepEqual(b.errors,[]);await b.shot('/tmp/n0-cloud-edge-motion.png');}finally{b.close();}
