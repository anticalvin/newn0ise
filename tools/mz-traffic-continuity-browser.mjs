// Chromium/Three WebGL fixture: actual MZANZI Sim, cabin, crashed fleet and particles.
// CHROME=/path/to/chromium node tools/mz-traffic-continuity-browser.mjs
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/","fflate":"/node_modules/fflate/esm/browser.js"}}</script></head><body><script type="module">
import * as T from 'three';
import {Sim} from '/projects/templates/open-world/sim.js';
import {RoadGraph} from '/projects/templates/open-world/roads.js';
import {Crashes} from '/projects/templates/open-world/crash.js';
import {Particles} from '/src/core/vdamage.js';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);document.body.prepend(r.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x6c8798);scene.add(new T.HemisphereLight(0xffffff,0x8a8075,2));const sun=new T.DirectionalLight(0xffe8d0,3);sun.position.set(-4,8,7);scene.add(sun);
const plane=new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshStandardMaterial({color:0x606367}));plane.rotation.x=-Math.PI/2;scene.add(plane);
const sim=new Sim(new RoadGraph());scene.add(sim.group);sim.fx=sim.fz=0;
const cam=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,500);cam.position.set(1.5,2.6,0);cam.lookAt(1,1,42);cam.updateMatrixWorld();
const actor={id:'native-taxi',kind:'car',vc:'taxi',tier:'near',x:2,z:29,px:2,pz:29,v:0,yaw:0,hue:.3,seed:12,t:.5,acc:0};sim.actors.set(actor.id,actor);
const w={sim,group:scene,origin:{x:0,z:0},walker:{x:0,z:0},car:{x:0,z:0},driving:true,actorFloor:()=>0,groundAt:()=>0,a:{scene,camera:cam,cam:{yaw:0},renderer:r}};
const crash=new Crashes(w);
const render=()=>{sim.render(0,0,()=>0,cam);r.render(scene,cam);};
const v=new T.Vector3(),M=new T.Matrix4();
window.Q={
 stage(z){actor.z=actor.pz=z;render();const live=sim.occupancy.live.get(actor.id),near=sim.fleet.taxi,far=sim.fleet['far:taxi'];const box=(live?new T.Box3().setFromObject(live.root):null);const bounds=live?box.getSize(v).toArray():[...(actor.distantCar?far:near).geometry.boundingBox.getSize(v).toArray()];return{live:live?.profile??null,id:live?.root.userData.trafficActor??actor.id,near:near.count,far:far.count,bounds,scale:live?live.root.scale.toArray():(actor.distantCar?far:near).count?((actor.distantCar?far:near).getMatrixAt(0,M),v.setFromMatrixScale(M).toArray()):null};},
 crash(){try{actor.z=actor.pz=29;render();const detail=sim.occupancy.live.get(actor.id)?.root;Object.assign(w.car,{x:2,z:23.8,y:0,yaw:0,speed:80,lat:0,spin:0,air:false});w.smash={burst(){}};const hit=crash.before(.05),b=actor.loose;b.mesh.getMatrixAt(0,M);const immediate=v.setFromMatrixPosition(M).toArray();render();return{hit,hp:b.hp,dented:b.detailSkin.some(s=>s.m.geometry.userData.own),immediate,near:sim.fleet.taxi.count,far:sim.fleet['far:taxi'].count,cabin:sim.occupancy.live.has(actor.id),owner:b.mesh.userData.trafficActor,visible:b.detail?.root.visible||b.mesh.visible,sameDetailedRoot:b.detail?.root===detail,backingHidden:!b.mesh.visible,detailParent:b.detail?.root.parent===crash.group};}catch(e){return{error:e.stack};}},
 smoke(){const s=new T.Scene();s.background=new T.Color(0xffffff);const c=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,50);const pixel=()=>{r.render(s,c);const gl=r.getContext(),p=new Uint8Array(4);gl.readPixels(Math.floor(gl.drawingBufferWidth/2),Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return p[0];};
 const base=pixel(),sample=(depth,readable)=>{const p=new Particles({scene:s,renderer:r},32,{readableSmoke:readable});for(let i=0;i<12;i++)p.emit(1,0,0,-depth,0,0,0,3,.6,.16,.16,.16,.4);p.update(.001);const k=pixel();p.dispose();return k;};
 return{base,oldNear:sample(.8,false),newNear:sample(.8,true),newFar:sample(8,true)};}
};
</script></body></html>`;
const b=await launch({width:850,height:550,args:['--disable-dev-shm-usage'],request(q,r){if(q.url!=='/traffic-fixture')return false;r.writeHead(200,{'content-type':'text/html'});r.end(html);return true;}});
try{
 assert.ok(await b.open('/traffic-fixture','!!window.Q'),String(b.errors));
 const detailed=await b.eval('Q.stage(29)');assert.equal(detailed.live,'minibus');assert.deepEqual(detailed.scale,[1,1,1]);assert.equal(detailed.near+detailed.far,0);assert.equal(detailed.id,'native-taxi');
 const stable=await b.eval('Q.stage(34)');assert.equal(stable.live,'minibus');const pass=await b.eval('Q.stage(38)');assert.equal(pass.live,'minibus');const medium=await b.eval('Q.stage(68)');assert.equal(medium.live,null);assert.equal(medium.near,1);assert.ok(medium.scale.every(x=>Math.abs(x-1)<1e-5));for(let i=0;i<3;i++)assert.ok(Math.abs(detailed.bounds[i]-medium.bounds[i])<.07);
 const far=await b.eval('Q.stage(140)');assert.equal(far.far,1);assert.equal(far.near,0);
 for(let i=0;i<3;i++)assert.ok(Math.abs(far.bounds[i]-medium.bounds[i])<1e-5);if(process.env.TRAFFIC_FAR_SHOT)await b.shot(process.env.TRAFFIC_FAR_SHOT);
 const collision=await b.eval('Q.crash()');console.log('native crash',collision,b.errors);assert.equal(collision.owner,'native-taxi');assert.equal(collision.cabin,false);assert.equal(collision.near+collision.far,0);assert.ok(collision.visible&&collision.sameDetailedRoot&&collision.backingHidden&&collision.detailParent&&collision.hit>5&&collision.hp<100&&collision.dented);assert.ok(Math.abs(collision.immediate[0]-2)<1e-4&&Math.abs(collision.immediate[2]-29)<1e-4);
 if(process.env.TRAFFIC_WRECK_SHOT)await b.shot(process.env.TRAFFIC_WRECK_SHOT);
 const smoke=await b.eval('Q.smoke()');assert.ok(smoke.oldNear<smoke.base-40,JSON.stringify(smoke));assert.ok(smoke.newNear>=smoke.base-2,JSON.stringify(smoke));assert.ok(smoke.newFar<smoke.base-20,JSON.stringify(smoke));
 assert.deepEqual(b.errors,[]);console.log(JSON.stringify({detailed,stable,pass,medium,far,collision,smoke,errors:b.errors},null,2));
}finally{b.close();}
