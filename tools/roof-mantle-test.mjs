import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildGeometry, BuildingIndex } from '../projects/templates/open-world/buildings.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
import { Roofs, Skin, Climb } from '../projects/templates/open-world/climb.js';
import { Walker } from '../projects/templates/open-world/walker.js';
import {CameraGesture,cameraRoute,cameraInputRoute,cameraFirst,traversalView} from '../src/core/perspective.js';
const dt=1/60;
function houseFixture(b,data,H){
  const tile={...data,buildings:[b]},r=buildGeometry(tile,H,()=>true),bi=new BuildingIndex();
  bi.addTile('0_0',tile,0,0);
  const world={bi,tiles:new Map([['0_0',{ox:0,oz:0,bld:[{geometry:r.geometry}]}]]),heightAt:H,sim:{time:10},say(){},a:{},home:null};
  const R=world.roofs=new Roofs(world),rec=bi.byId.get(b.id);
  const p=rec.pts;let A=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;A+=p[i]*p[j+1]-p[j]*p[i+1];}
  function approach(i){
    const j=(i+2)%p.length,dx=p[j]-p[i],dz=p[j+1]-p[i+1],L=Math.hypot(dx,dz);
    const nx=Math.sign(A)*dz/L,nz=-Math.sign(A)*dx/L,x=(p[i]+p[j])*.5+nx*.72,z=(p[i+1]+p[j+1])*.5+nz*.72,y=H(x,z),W=new Walker();
    Object.assign(W,{x,y,z,pad:{x:0,y:1}});
    const w=Object.assign(world,{near:()=>[],clear:()=>true,groundAt:(x,z,y)=>Math.max(H(x,z),y>H(x,z)+1?R.at(x,z,y):-Infinity),roofSupport:(x,z,y)=>R.support(x,z,y),roofLanding:(x,y,z)=>R.landing(x,y,z),roofMantle:(...args)=>R.mantle(...args),grip:(...args)=>R.grip(...args),resolve:(x,z,r)=>{const q=bi.resolve(x,z,r,null,W.y);R.push(q,W.y,r);return q;},high:p=>p.y-H(p.x,p.z)});
    return {W,w,nx,nz,y,R,L};
  }
  return {R,rec,approach};
}
test('low original shed from native mapped-building geometry can mantle and stop on its actual roof',()=>{
 const b={id:891,k:'shed',h:1.55,rs:'flat',p:[100,100,145,100,145,140,100,140]},data={tx:0,tz:0,size:1000,areas:[]},f=houseFixture(b,data,()=>0);
 const {W,w,nx,nz,R}=f.approach(0);
 W.update(dt,-nx,-nz,false,true,w);assert.ok(W.m?.roof,'actual low roof mantle offered');const target={...W.m.to};
 for(let i=0;i<150;i++)W.update(dt,0,0,false,false,w);
 assert.ok(W.onGround&&Math.abs(W.y-target.y)<.005);assert.ok(Math.hypot(W.x-target.x,W.z-target.z)<.005,'released input must not push off');assert.equal(W.speed,0);
 assert.ok(R.landing(W.x,W.y,W.z));
 w.tiles.clear();assert.equal(R.support(W.x,W.z,W.y),-Infinity);assert.equal(R.landing(W.x,W.y,W.z),false);
});
test('actual cap support rejects needle-thin ledges and a roof with obstructed headroom',()=>{
 const box=(x,y,z,w,h,d)=>{const g=new THREE.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed();return Array.from(g.attributes.position.array);};
 let s=new Skin(Float32Array.from(box(0,.9,0,.15,1.8,3)));assert.equal(s.stand(0,0,2),null);
 s=new Skin(Float32Array.from([...box(0,.9,0,4,1.8,4),...box(0,2.4,0,4,.2,4)]));assert.equal(s.stand(0,0,2),null);
});
test('release or reverse input never gives automatic post-mantle forward shove',()=>{
 const W=new Walker(),m={dir:{x:0,z:1},keep:4,type:'high',mx:0,mz:0};assert.equal(W.stepOff(m)[0],0);m.mz=-1;assert.equal(W.stepOff(m)[0],0);m.mz=1;assert.ok(W.stepOff(m)[0]>0);
});
test('a mapped small Johannesburg house uses actual rendered roof support after a facade climb',async t=>{
 const path='data/world/za/johannesburg/t_-3_-6.json';if(!fs.existsSync(path))return t.skip('mapped data absent');
 const data=JSON.parse(fs.readFileSync(path)),hf=new HeightField(data),H=(x,z)=>hf.at(x,z),b=data.buildings.find(b=>b.id===1506751432);assert.ok(b);
 const ctx=new Proxy({}, {get:(_,p)=>p==='measureText'?()=>({width:40}):()=>{},set:()=>true});
 globalThis.document??={baseURI:'https://fixture.invalid/',createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 const {GeoWorld}=await import('../projects/templates/open-world/manager.js'),{fixture}=await import('./mz-ko-fixture.mjs');
 const f=houseFixture(b,data,H);let passed=false,samples=[];
 for(let i=0;i<b.p.length;i+=2){
  const {W,w,nx,nz,y,R,L}=f.approach(i);if(L<2)continue;
  const a={geo:w,viewGesture:new CameraGesture(),ui:{modalOpen:()=>false}};Object.assign(w,{a,active:true,ready:true,mode:'play',walker:W});const g=a.viewGesture;
  g.sync('key',true,cameraInputRoute(a),0);g.sync('key',false,cameraInputRoute(a),40);assert.ok(cameraFirst(a));
  W.update(dt,-nx,-nz,false,true,w);
  let peak=W.y-y,found=!!W.c,lookFrames=0;
  // Native animated head fixture follows actual mapped Walker's traversal
  // path; world-space eye cannot leave the small physical envelope.
  const {a:actorApp}=fixture(),ch=actorApp.character,root=ch.root,cam=new THREE.PerspectiveCamera(70,1,.4,100),base=new THREE.Vector3();w.origin={x:0,z:0};w.stats={};
  for(let k=0;k<500&&!(W.onGround&&W.y>y+2.6);k++){
   W.update(dt,-nx,-nz,false,false,w);peak=Math.max(peak,W.y-y);found ||= !!W.c;
   assert.ok(cameraFirst(a));
   if(W.c||W.m){assert.equal(cameraRoute(a),'geo:climb');root.position.set(W.x,W.y,W.z);root.rotation.y=W.yaw;ch.update(dt,{act:'climb',actT:W.m?.t||0,actHold:true,onGround:false,speed:0});base.set(W.x,W.y+1.61,W.z);assert.ok(traversalView(cam,ch,base,.71,.15,(o,p)=>GeoWorld.prototype.boom.call(w,o,p)));assert.ok(cam.position.distanceTo(base)<.31);assert.ok(cam.near<.06);lookFrames++;}
  }
  samples.push([i,peak,found,W.onGround,lookFrames]);
  if(W.onGround&&W.y>y+2.6){assert.ok(R.support(W.x,W.z,W.y)>y+2.6);assert.equal(cameraRoute(a),'geo:foot');assert.equal(g.choice,'first');assert.ok(lookFrames>5);passed=true;break;}
 }
 assert.ok(passed,JSON.stringify(samples));console.log('# real building '+b.id+' '+JSON.stringify(samples));
});
test('actual chase camera retains authored angle on jumps, retracts for collision, and eases only outward recovery',async()=>{
 const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return ()=>{};},set:()=>true});
 globalThis.document={baseURI:'https://fixture.invalid/',createElement(){return {width:0,height:0,getContext:()=>ctx2d};}};
 globalThis.fetch=()=>{throw Error('No network permitted');};
 const {GeoWorld}=await import('../projects/templates/open-world/manager.js'),{Eyes}=await import('../projects/templates/open-world/eyes.js');
 const w=Object.create(GeoWorld.prototype);Object.assign(w,{walker:{onGround:false,m:{},c:null},tour:{},up:.36,upW:.36,a:{cam:{yaw:.7}},traverseCamDistance:1.2});
 const eye=new THREE.Vector3(),pos=new THREE.Vector3(0,0,5),c={yaw:.4,pitch:.2};
 assert.equal(w.rise(eye,c,5,dt),.36);assert.deepEqual(c,{yaw:.4,pitch:.2});
 w.traversalArm(eye,pos,dt);assert.ok(Math.abs(pos.length()-1.25)<.0001);
 pos.set(0,0,.6);w.traversalArm(eye,pos,dt);assert.equal(pos.length(),.6);
 pos.set(3,0,4);w.traversalArm(eye,pos,dt);assert.ok(Math.abs(pos.length()-.65)<.0001);assert.ok(Math.abs(pos.x/pos.z-.75)<1e-9,'manual camera direction remains free');
 // The new shared street-skate camera retains its own jump behavior.
 w.skate={active:true};pos.set(0,0,5);w.traversalArm(eye,pos,dt);assert.equal(pos.length(),5);assert.equal(w.traverseCamDistance,null);w.skate.active=false;
 const eyes=Object.assign(new Eyes(w),{k:1});assert.equal(eyes.turn(1.1),1.1,'first-person torso still follows traversal normal');
 w.walker.m=null;w.walker.onGround=true;assert.ok(Math.abs(eyes.turn(1.1)-(.7+Math.PI))<1e-8);
});
test('pull-up clears a reached parapet before moving onto the supported lower roof',()=>{
 const box=(x,y,z,w,h,d)=>{const g=new THREE.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed();return Array.from(g.attributes.position.array);};
 const s=new Skin(Float32Array.from([...box(0,1.5,2,4,3,4),...box(0,3.2,.125,4,.4,.25)]));s.rec={};
 const C=new Climb(s,{x:0,y:2,z:0,nx:0,nz:-1},0,1.5,-.36),m=C.ledge(C.px,C.y,C.pz)?.top;
 assert.ok(m&&m.edge.y>m.to.y+.3,'the hand lip and standing floor must differ');
 const W=new Walker();Object.assign(W,{x:0,y:1.5,z:-.36});W.begin(m,0,1);
 for(let i=0;i<120&&W.m;i++){
   W.stepMantle(dt);
   if(W.z>=0&&W.z<=.25)assert.ok(W.y>=m.edge.y-.015,'feet must clear parapet before entering its footprint');
 }
 assert.ok(W.onGround&&Math.abs(W.y-3)<.005&&W.z>.25&&W.speed===0);
});
