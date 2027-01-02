import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {Car} from '../projects/templates/open-world/vehicle.js';import {board,poseDoor,coastAbandoned,exitPlace} from '../projects/templates/open-world/boarding.js';import {posePlayerInCar} from '../projects/templates/open-world/vehicle-occupants.js';import {fixture} from './mz-ko-fixture.mjs';import {Rides} from '../projects/templates/open-world/rides.js';import {tickPhysicalFall} from '../src/core/soma/fall.js';
const fakeDoc=()=>({baseURI:'http://localhost/',createElement:()=>({width:0,height:0,getContext:()=>new Proxy({measureText:()=>({width:40})},{get:(o,k)=>o[k]||(()=>{})})})});
globalThis.document??=fakeDoc(); const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
function make(speed=20,yaw=0){
 const x=fixture(),{a,p,w}=x;globalThis.document??=fakeDoc();const c=w.car=new Car();c.root.visible=true;Object.assign(c,{x:50,z:100,y:0,yaw,speed});w.origin={x:50,z:100};
 Object.assign(w,{driving:true,play:{},indoors:{stations:{}},skate:{active:false},tour:{mode:null},launch:{root:{visible:false}},life:{rides:{on:null},cars:()=>[]},sim:{actors:new Map(),time:0},resolve:(x,z)=>({x,z,moved:false}),groundAt:()=>0,walkGroundAt:()=>0,tilePending:()=>false,roadAt:()=>({d:0,edge:{cls:{w:8},r:{},c:'primary'}}),say(){}});w.walker={x:c.x,z:c.z,y:c.y,yaw,onGround:true};
 c.apply(w.origin.x,w.origin.z);posePlayerInCar(w,1/60);return {...x,c};
}
const interact=w=>GeoWorld.prototype.interact.call(w);
function exit(x,hz){const {w,c,p}=x;const before=c.speed;const out=interact(w);assert.equal(out.ok,true,JSON.stringify(out));assert.equal(c.speed,before);assert.equal(w.driving,true);assert.ok(w.boarding.moving);let maxStep=0,old=w.a.character.root.position.clone(),steps=0;for(;steps<Math.ceil(hz*.6)&&w.boarding;steps++){
 c.update(1/hz,0,0,false,w);c.apply(w.origin.x,w.origin.z);poseDoor(w,1/hz);const v=w.a.character.root.position.clone();maxStep=Math.max(maxStep,v.distanceTo(old));old.copy(v);
 }
 assert.equal(w.driving,false);assert.equal(w.boarding,null);assert.ok(steps>=hz*.25&&steps<=hz*.42);assert.ok(Math.abs(c.speed)>Math.abs(before)*.65);assert.ok(maxStep<Math.abs(before)/hz+.4,`step ${maxStep} at ${hz}`);assert.ok(p.pos.distanceTo(w.a.character.root.position)<1e-7);assert.equal(w.seatVisual,null);return {steps,maxStep};}
for(const [speed,yaw,hz] of [[24,0,30],[35,1.1,60],[39,-2,120],[-9,.7,60],[2.5,1,60]])test('real car/body moving exit '+speed+' m/s @ '+hz+' Hz',()=>{
 const x=make(speed,yaw),{w,c,p}=x,identity=c.mesh;const initial=[c.x,c.z];exit(x,hz);assert.equal(c.mesh,identity);assert.equal(w.abandonedCar,true);assert.ok(Math.hypot(w.walker.x-c.x,w.walker.z-c.z)>1.1);assert.equal(p.state,Math.abs(speed)>3.5?'down':'free');assert.equal(p.hp,120);assert.ok((w.walker.vx*Math.sin(yaw)+w.walker.vz*Math.cos(yaw))*speed>0);const drop=[c.x,c.z];let steps=0;while(w.abandonedCar&&steps++<hz*12)coastAbandoned(w,1/hz);assert.ok(!w.abandonedCar);assert.ok(Math.hypot(c.x-drop[0],c.z-drop[1])>.3);assert.equal(c.speed,0);assert.ok(Math.hypot(c.x-initial[0],c.z-initial[1])>1);
});
test('driver door preferred, opposite side safe fallback, two blocked and newly blocked door never release player',()=>{
 let {w,c}=make(12,0);assert.ok(exitPlace(w,0).x<c.x);w.resolve=(x,z)=>({x,z,moved:x<c.x});assert.equal(interact(w).ok,true);assert.equal(w.boarding.i,1);w.resolve=(x,z)=>({x,z,moved:true});poseDoor(w,1/60);assert.equal(w.boarding,null);assert.equal(w.driving,true);assert.equal(interact(w).ok,false);assert.equal(w.a.player.state,'free');assert.equal(c.speed,12);
});
test('pending tile, lower deck, adjacent moving car cannot yield a false clear door',()=>{
 const {w,c}=make(12,0);w.tilePending=()=>true;assert.equal(interact(w).ok,false);w.tilePending=()=>false;w.walkGroundAt=()=>-5;assert.equal(interact(w).ok,false);w.walkGroundAt=()=>0;w.sim.actors.set('car',{kind:'car',x:c.x-2,z:c.z,yaw:0,v:9});assert.equal(exitPlace(w,0),null);assert.ok(exitPlace(w,1));
});
test('stopped car keeps old door timing and immediate parked exit semantics',()=>{const {w,c}=make(0,0);w.bi={resolve:w.resolve};assert.equal(interact(w).ok,true);assert.equal(w.driving,false);assert.ok(w.boarding&&!w.boarding.moving);assert.equal(c.speed,0);});
test('paid passenger exits moving taxi from own side and restores exact personal car and cargo',()=>{
 const x=make(18,0),{w,c}=x;const prev={cls:c.clsId,cargoId:'owned-car',hue:c.hue,x:30,z:40,y:0,yaw:1,vis:true,col:c.bodyMat.color.getHex()};c.setClass('taxi');c.root.visible=true;const r=new Rides({w,save(){}});r.on={p:{n:'test'}};r.prev=prev;w.life.rides=r;w.save=()=>{};w.shell={card(){}};
 c.apply(w.origin.x,w.origin.z);posePlayerInCar(w,1/60);assert.equal(interact(w).ok,true);assert.equal(w.boarding.i,1);for(let i=0;i<30&&w.boarding;i++){c.update(1/60,0,0,false,w);c.apply(w.origin.x,w.origin.z);poseDoor(w,1/60);}assert.equal(w.driving,false);assert.equal(r.on,null);assert.equal(r.prev,null);assert.equal(c.clsId,prev.cls);assert.equal(c.cargoId,prev.cargoId);assert.deepEqual([c.x,c.z],[30,40]);assert.ok(w.walker.x>50);assert.equal(w.a.player.state,'down');assert.ok(!w.abandonedCar);
});
test('real Rapier/SOMA fall inherits speed and recovers with original collider; no KO',async()=>{
 const {default:R}=await import('@dimforge/rapier3d-compat');await R.init();const x=make(22,0),{w,a,p,c}=x,world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/120;world.createCollider(R.ColliderDesc.cuboid(80,.5,80).setTranslation(0,-.5,0));const col=world.createCollider(R.ColliderDesc.capsule(.45,.25).setTranslation(0,.7,0));p.col=col;Object.assign(a.phys,{R,world,ready:true,falls:new Set(),pre:[],refreshQueries(){},teleport(){}});
 exit(x,60);assert.ok(p.fall);assert.equal(col.isEnabled(),false);assert.equal(p.hp,120);assert.equal(p.state,'down');assert.ok(p.fall.rig.parts.pelvis.linvel().z>3);const start=p.pos.clone();let moved=0;for(let i=0;i<900&&p.fall;i++){for(const f of a.phys.pre)f(1/120);world.step();tickPhysicalFall(p,1/120);p.render(1,1/120);moved=Math.max(moved,p.pos.distanceTo(start));}assert.ok(moved>1&&moved<35);assert.equal(p.fall,null);assert.ok(col.isEnabled());assert.equal(p.state,'getup');assert.equal(a.phys.falls.size,0);world.free();
});
test('actual Mzansi stopped door animation stays first-person through two stock cars, hold never changes preference',async()=>{
 const {CameraGesture,cameraRoute,cameraInputRoute,cameraFirst,boardingView,cockpitView}=await import('../src/core/perspective.js');
 const {a,w,p,c}=make(0,0);w.mode='play';w.bi={resolve:w.resolve};a.viewGesture=new CameraGesture();a.cam={yaw:Math.PI,pitch:.15};
 const g=a.viewGesture,route=()=>cameraInputRoute(a),tap=(source,at)=>{g.sync(source,true,route(),at);g.sync(source,false,route(),at+50);};
 const cam=new THREE.PerspectiveCamera(70,1,.4,100);
 tap('key',0);assert.equal(g.choice,'first');assert.ok(cameraFirst(a));
 for(const id of ['sedan','taxi']){
   if(c.clsId!==id){c.setClass(id);c.apply(w.origin.x,w.origin.z);}
   assert.ok(cameraRoute(a)==='geo:car'&&cameraFirst(a));
   assert.ok(cockpitView(cam,c.mesh,c.mesh.userData.model,a.cam.yaw,a.cam.pitch));
   g.sync('pad',true,route(),100);g.tick(route(),450);assert.ok(g.back);
   g.cancel();g.sync('pad',false,route(),500);
   assert.ok(board(w,false));w.driving=false;
   let ticks=0;while(w.boarding&&ticks++<100){assert.equal(cameraRoute(a),'geo:board');assert.ok(cameraFirst(a));assert.ok(boardingView(cam,a.character,a.cam.yaw,a.cam.pitch));assert.ok(cam.position.distanceTo(a.character.root.position)<2);poseDoor(w,1/60);}
   assert.equal(w.boarding,null);assert.ok(cameraRoute(a)==='geo:foot'&&cameraFirst(a));
   assert.ok(board(w,true));w.driving=true;ticks=0;
   while(w.boarding&&ticks++<100){assert.equal(cameraRoute(a),'geo:board');assert.ok(cameraFirst(a));assert.ok(boardingView(cam,a.character,a.cam.yaw,a.cam.pitch));poseDoor(w,1/60);}
   assert.equal(w.boarding,null);assert.ok(cameraRoute(a)==='geo:car'&&cameraFirst(a));
 }
 tap('pad',2000);assert.equal(g.choice,'third');assert.equal(cameraFirst(a),false);
});
test('actual Core Seats transition keeps first-person through repeated entry and exit',async()=>{
 const {CameraGesture,cameraRoute,cameraInputRoute,cameraFirst,boardingView,cockpitView}=await import('../src/core/perspective.js');
 const {Seats}=await import('../src/core/vehicleseat.js');const {a,p}=fixture();a.geo.active=false;a.mode='explore';a.level={};a.terrain.preset='blank';a.viewGesture=new CameraGesture();a.events={emit(){}};a.session={owner:()=> 'play',enter(){},leave(){},is:()=>true};a.rig={};a.ui={say(){}};
 // Physical door clearance is independently covered by the real moving-exit
 // and existing local seat tests; this fixture isolates the actual seat
 // state machine and view ownership across its full timeline.
 const S=a.seats=new Seats(a),g=a.viewGesture,route=()=>cameraInputRoute(a);
 const cam=new THREE.PerspectiveCamera(70,1,.4,100);
 g.sync('pad',true,route(),0);g.sync('pad',false,route(),50);assert.ok(cameraFirst(a));
 for(const id of ['sedan','taxi']){
   const c=new Car();c.setClass(id);c.root.visible=true;c.apply(0,0);const model=c.mesh.userData.model,car={id,model,mesh:c.mesh,driver:null,input:{},speed:0,cp:new THREE.Vector3(),yaw:()=>0,anchor:k=>new THREE.Vector3(...model.anchors[k]).add(new THREE.Vector3(0,c.rideY,0))};
   a.lv={rt:{cars:[car]}};S.exitPoint=()=>({name:'exitD',x:2,y:0,z:0,yaw:0});
   assert.ok(S.enter(p,car).ok);
   for(let frames=0;S.busy()&&frames<100;frames++){assert.equal(cameraRoute(a),'blank:board');assert.ok(cameraFirst(a));assert.equal(route(),null);S.tick(1/60);p.root.position.copy(p.pos);assert.ok(boardingView(cam,p.character,Math.PI,.15));}
   assert.equal(a.driving,car);assert.ok(cameraRoute(a)==='blank:car'&&cameraFirst(a));assert.ok(cockpitView(cam,c.mesh,model,Math.PI,.15));
   assert.ok(S.exit(p).ok);
   for(let frames=0;S.busy()&&frames<100;frames++){assert.equal(cameraRoute(a),'blank:board');assert.ok(cameraFirst(a));S.tick(1/60);p.root.position.copy(p.pos);assert.ok(boardingView(cam,p.character,Math.PI,.15));}
   assert.ok(cameraRoute(a)==='blank:foot'&&cameraFirst(a));assert.equal(a.driving,null);
 }
 g.sync('key',true,route(),500);g.sync('key',false,route(),550);assert.equal(g.choice,'third');
});
