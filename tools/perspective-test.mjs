import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CameraGesture,cameraRoute,cameraInputRoute,cameraDefaultFirst,cameraFirst,faceEye,cockpitView,rearBoom} from '../src/core/perspective.js';

test('tap toggles, hold never toggles and release restores',()=>{
 const g=new CameraGesture();
 assert.equal(g.select(),'third');
 g.sync('pad',true,'geo:foot',10);assert.equal(g.back,false);
 assert.equal(g.sync('pad',false,'geo:foot',100),true);assert.equal(g.select(),'first');
 g.sync('pad',true,'geo:foot',200);g.tick('geo:foot',510);assert.equal(g.back,true);
 assert.equal(g.sync('pad',false,'geo:foot',600),false);assert.equal(g.back,false);assert.equal(g.select(),'first');
 g.sync('key',true,'geo:car',800);g.sync('key',false,'geo:car',1200);assert.equal(g.select(),'first');
});
test('change of ownership, blur, reconnect and overlapping devices cannot toggle',()=>{
 const g=new CameraGesture();g.sync('pad',true,'blank:foot',0);
 g.tick(null,200);g.sync('pad',true,'blank:foot',220);g.sync('pad',false,'blank:foot',230);
 assert.equal(g.select(),'third');assert.equal(g.back,false);
 g.sync('pad',true,'blank:foot',250);g.sync('pad',true,'blank:car',300);g.sync('pad',false,'blank:car',350);
 assert.equal(g.select(),'third');
 g.sync('key',true,'blank:car',400);g.sync('pad',true,'blank:car',410);g.sync('pad',false,'blank:car',450);g.cancel();
 g.sync('key',false,'blank:car',480);assert.equal(g.select(),'third');assert.equal(g.back,false);
});
test('default indoor first-person remains until explicit choice, shared by foot and car',()=>{
 const a={ui:{modalOpen:()=>false},viewGesture:new CameraGesture()},w=a.geo={active:true,ready:true,mode:'play',walker:{},home:{visit:true},aim:{armed:false},a};
 assert.equal(cameraRoute(a),'geo:foot');assert.equal(cameraInputRoute(a),'geo:foot');assert.ok(cameraDefaultFirst(a));assert.ok(cameraFirst(a));
 a.viewGesture.sync('key',true,'geo:foot',0,true);a.viewGesture.sync('key',false,'geo:foot',150,true);assert.equal(cameraFirst(a),false);
 w.driving=true;assert.equal(cameraRoute(a),'geo:car');assert.equal(cameraFirst(a),false);
 w.shell={paused:true};assert.equal(cameraInputRoute(a),null);assert.equal(cameraRoute(a),'geo:car');
 w.shell={};w.boarding=true;assert.equal(cameraRoute(a),null);
});
test('Blank car route remains available while seated actor is frozen',()=>{const a={mode:'explore',level:true,terrain:{preset:'blank'},player:{frozen:true},driving:{},ui:{modalOpen:()=>false},session:{owner:()=> 'play'}};assert.equal(cameraRoute(a),'blank:car');assert.equal(cameraInputRoute(a),'blank:car');a.driving=null;assert.equal(cameraRoute(a),null);});
test('actual Three camera eye and rear boom preserve forward input state',()=>{
 const c=new THREE.PerspectiveCamera(60,1,.4,1000),t=new THREE.Vector3(0,1.5,0),yaw=.33,pitch=.15;
 c.position.set(0,1.6,0);faceEye(c,yaw,pitch,false);const f=c.getWorldDirection(new THREE.Vector3()).clone();
 faceEye(c,yaw,pitch,true);const b=c.getWorldDirection(new THREE.Vector3());assert.ok(Math.abs(f.x+b.x)<1e-9&&Math.abs(f.z+b.z)<1e-9&&Math.abs(f.y-b.y)<1e-9);
 c.position.set(0,3,7);rearBoom(c,t,(o,p)=>p.lerp(o,.5));assert.deepEqual(c.position.toArray(),[0,2.25,-3.5]);assert.deepEqual(t.toArray(),[0,1.5,0]);
});
test('cockpit eye follows actual seat local coordinates, scaled mesh and orientation',()=>{
 const root=new THREE.Group(),mesh=new THREE.Group(),seat=new THREE.Group(),passenger=new THREE.Group(),cam=new THREE.PerspectiveCamera(58,1,.4,1000);
 root.position.set(20,1,30);root.rotation.y=Math.PI/2;mesh.position.y=.8;mesh.scale.set(1.1,1,.9);root.add(mesh);mesh.add(seat,passenger);seat.position.set(-.4,-.19,-.17);passenger.position.set(.4,-.19,-.17);const model={seats:[seat,passenger],dims:{H:1.5}};
 assert.ok(cockpitView(cam,mesh,model,Math.PI*1.5,.15));assert.ok(Math.abs(cam.near-.045)<1e-7);
 const d=cam.getWorldDirection(new THREE.Vector3());assert.ok(d.x>.99&&Math.abs(d.z)<.01);
 const p=mesh.worldToLocal(cam.position.clone());assert.ok(p.y<=.61&&p.y>seat.position.y);assert.ok(Math.abs(p.x-seat.position.x)<1e-6);
 assert.ok(cockpitView(cam,mesh,model,Math.PI*1.5,.15,true,true));const b=cam.getWorldDirection(new THREE.Vector3());assert.ok(b.x<-.99);
 const q=mesh.worldToLocal(cam.position.clone());assert.ok(Math.abs(q.x-passenger.position.x)<1e-6);
});

test('skate mount/dismount changes gesture owner without replacing foot presentation or moving yaw',()=>{
 const a={ui:{modalOpen:()=>false},viewGesture:new CameraGesture(),cam:{yaw:.63}},w=a.geo={active:true,ready:true,mode:'play',walker:{},a,skate:{active:false}};
 const g=a.viewGesture,route=()=>cameraInputRoute(a),sync=(down,t)=>g.sync('pad',down,route(),t);
 assert.equal(route(),'geo:foot');sync(true,0);w.skate.active=true;g.tick(route(),40);assert.equal(route(),'geo:skate');assert.equal(cameraRoute(a),'geo:foot');
 sync(false,60);assert.equal(g.choice,null,'mount cancels in-progress R3');
 sync(true,200);assert.equal(sync(false,240),true);assert.ok(cameraFirst(a));
 sync(true,300);g.tick(route(),650);assert.equal(g.back,true);const yaw=a.cam.yaw;
 w.skate.active=false;g.tick(route(),680);sync(false,700);assert.equal(g.back,false);assert.ok(cameraFirst(a));assert.equal(a.cam.yaw,yaw);
 sync(true,800);assert.equal(sync(false,840),true);assert.equal(cameraFirst(a),false);
});
