// Fixed native WebGL scene with the actual Environment + SunShadow. The
// baseline clock is the former exact two-second Mzansi schedule. Render
// identical camera/geometry at 60 Hz simulation time, sample the GPU masks.
import assert from 'node:assert/strict';import{launch}from './cdp.mjs';
const page=`<!doctype html><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type=module>
import * as THREE from 'three';import {Environment} from '/src/core/env.js';import {makeShared} from '/src/core/glsl.js';import {tickDayClock,MZ_DAY_RATE} from '/projects/templates/open-world/day-clock.js';
const W=512,H=512,r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;document.body.append(r.domElement);
const scene=new THREE.Scene(),E=new Environment(r,scene,makeShared());E.sky.material.uniforms.uCape.value=1;E.setRegionalSky('capetown',true);E.sky.visible=false;E.fogHeld=true;scene.fog=null;
const c=new THREE.OrthographicCamera(-12,12,12,-12,.1,100);c.position.set(0,30,.01);c.lookAt(0,0,0);c.updateMatrixWorld(true);
const plane=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshStandardMaterial({color:0x777777,roughness:.95}));plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
const wall=new THREE.Mesh(new THREE.BoxGeometry(.7,3,2),new THREE.MeshStandardMaterial({color:0x898478,roughness:.86}));wall.position.set(-7,1.5,0);wall.castShadow=true;wall.receiveShadow=true;scene.add(wall);
const far=new THREE.Mesh(new THREE.BoxGeometry(.6,3.5,1.4),wall.material);far.position.set(-3,1.75,-7);far.castShadow=true;scene.add(far);
const sc=E.sun.shadow.camera;sc.left=sc.bottom=-76;sc.right=sc.top=76;sc.updateProjectionMatrix();E.shadow.level(0,false);
const focus=new THREE.Vector3(0,0,0),pix=new Uint8Array(W*H*4),RT=new THREE.WebGLRenderTarget(W,H);
const draw=()=>{E.envDirty=false;E.update(1/60,c,focus);r.setRenderTarget(RT);r.render(scene,c);r.readRenderTargetPixels(RT,0,0,W,H,pix);r.setRenderTarget(null);r.render(scene,c);
 const rgb=new Uint8Array(W*H);for(let j=0;j<rgb.length;j++)rgb[j]=pix[j*4];return rgb;};
const samples=[0,10,20,30,40,50,60,70,80,90,100,110,119,120,121,122,130,140,150,160,170,180];
window.run=mode=>{E.set({time:17,cloud:.08});E.shadow.last=null;E.shadow.n=0;const world={a:{env:E},t:{env:0},dayRate:MZ_DAY_RATE,nightfall(){}};
 const fresh=draw(),sort=Array.from(fresh).sort((a,b)=>a-b),lo=sort[Math.floor(sort.length*.02)],hi=sort[Math.floor(sort.length*.70)],threshold=(lo+hi)/2;
 const mask=v=>v.map(x=>x<threshold?1:0),p=[mask(fresh)],rows=[],directions=[E.lightDir.clone()];let elapsed=0,maxAngle=0,changes=0,last=E.lightDir.clone();
 for(let i=1;i<=180;i++){
  if(mode==='after')tickDayClock(world,1/60);else if((elapsed+=1/60)>2){elapsed=0;E.set({time:(E.p.time+2*24/2880)%24});}
  const delta=E.lightDir.distanceTo(last);if(delta>0)changes++;maxAngle=Math.max(maxAngle,delta);last.copy(E.lightDir);
  if(samples.includes(i)){p.push(mask(draw()));directions.push(E.lightDir.clone());}
 }
 for(let i=1;i<p.length;i++){let changed=0;for(let j=0;j<p[i].length;j++)changed+=p[i][j]!==p[i-1][j];rows.push(changed);}
 let total=0;for(let j=0;j<p[0].length;j++)total+=p[0][j]!==p.at(-1)[j];
 return {mode,lo,hi,threshold,maxAngle,changes,rows,maxPixels:Math.max(...rows),total,time:E.p.time,near:E.shadow.near.shadow.mapSize.toArray(),wide:E.sun.shadow.mapSize.toArray(),quality:[sc.left,sc.right,E.sun.shadow.bias,E.shadow.near.shadow.normalBias],visible:p[0].reduce((s,x)=>s+x,0)};};
</script>`;
const b=await launch({width:530,height:530,request(q,r){if(q.url==='/shadow-proof.html'){r.writeHead(200,{'content-type':'text/html'});r.end(page);return true;}return false;}});
try{assert(await b.open('/shadow-proof.html','typeof run==="function"'));const old=await b.eval('run("before")',120000);const next=await b.eval('run("after")',120000);
console.log(JSON.stringify({old,next},null,2));assert.ok(old.hi-old.lo>=20&&old.visible>300&&old.visible<512*512*.8);
assert.equal(old.changes,1);assert.equal(next.changes,180);assert.ok(next.maxAngle<old.maxAngle/80);
assert.deepEqual(next.near,old.near);assert.deepEqual(next.wide,old.wide);assert.deepEqual(next.quality,old.quality);
assert.ok(old.maxPixels>50&&next.total>30&&next.maxPixels<old.maxPixels*.65,JSON.stringify({old,next}));assert.deepEqual(b.errors,[]);
await b.shot('/tmp/n0-mz-shadow-continuity.png');
}finally{b.close();}
