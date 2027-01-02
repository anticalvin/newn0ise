import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomAssets,roomAssetStatus,ROOM_ASSET_LIMIT,ROOM_PAINT_LIMIT,roomDrawStatus,settleRoomKits,cancelRoomDraw} from '../projects/templates/open-world/room-readiness.js';
globalThis.document={baseURI:'http://localhost/'};
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
const {Homes}=await import('../projects/templates/open-world/homes.js');
test('room asset requests settle independently and timeout seals late attachment',()=>{
  const a=new RoomAssets(3,0),room={assets:a};
  assert.equal(roomAssetStatus(room,20).ready,false);
  a.finish(true);a.finish(false);
  assert.deepEqual(roomAssetStatus(room,ROOM_ASSET_LIMIT-1),{ready:false,pending:1,total:3,loaded:1,failed:1,timedOut:false});
  assert.deepEqual(roomAssetStatus(room,ROOM_ASSET_LIMIT),{ready:true,pending:1,total:3,loaded:1,failed:1,timedOut:true});
  a.finish(true);assert.equal(a.loaded,1);assert.equal(a.sealed,true);
  assert.equal(roomAssetStatus({}).ready,true);
});
function gate(room){
  const messages=[],w=Object.assign(Object.create(GeoWorld.prototype),{a:{session:{has:()=>true},bchars:{on:false},input:{releaseWalk(){}}},home:room,startupPending:{apartment:null,storyHome:false,started:0},wakeAtHome(){},curtain(on,text){messages.push({on,text});},say(text){messages.push({say:text});}});
  return {w,messages};
}
test('actual startup loop keeps curtain and input gate until room composition settles',async()=>{
  const a=new RoomAssets(2),{w,messages}=gate({assets:a});
  let done=false;const p=w.waitStartup().then(()=>done=true);
  await new Promise(r=>setTimeout(r,460));
  assert.equal(done,false);assert.ok(w.startupPending);assert(messages.some(m=>m.text?.includes('Furnishing your room')));
  a.finish(true);a.finish(true);await p;assert.equal(w.startupPending,null);assert.equal(messages.at(-1).on,false);
});
test('actual startup loop allows a timed-out room to reveal once without hanging',async()=>{
  const a=new RoomAssets(1,performance.now()-ROOM_ASSET_LIMIT),{w,messages}=gate({assets:a});
  await w.waitStartup();assert.equal(w.startupPending,null);assert.equal(a.sealed,true);assert(messages.some(m=>m.say?.includes('furnishings')));
});
test('actual lift handoff publishes only prepared room, once; departure invalidates old request',()=>{
  const a=new RoomAssets(1),L={returnTo:{x:1,z:2},h:{floor:3}},next={assets:a,name:'suite',group:{},enter:[0,0],face:0};
  let callback,added=0,welcomed=0;const w={home:L,shell:{fade(fn){callback=fn;}},group:{add(){added++;}},hud:{querySelector:()=>({})},say(){}};
  const h=Object.assign(Object.create(Homes.prototype),{w,L,ride:{next},stand(){},welcome:{upstairs(){welcomed++;}}});
  a.finish(true);h.up();callback();assert.equal(w.home,next);assert.equal(h.ride,null);assert.equal(added,1);assert.equal(welcomed,1);
  w.home=L;h.ride={next};h.up();h.ride=null;callback();assert.equal(added,1);
});

import * as THREE from 'three';
test('draw readiness observes only an actual opaque room main-camera draw, preserves previous handler and expires safely',()=>{
 const group=new THREE.Group(),mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()),other=new THREE.PerspectiveCamera(),camera=new THREE.PerspectiveCamera(),renderer={isWebGLRenderer:true};group.add(mesh);let draws=0;const prior=mesh.onAfterRender=()=>draws++,w={a:{renderer,camera}},room={group};
 assert(!roomDrawStatus(room,w,0).ready);mesh.onAfterRender(renderer,group,other);assert(!roomDrawStatus(room,w,1).ready);mesh.onAfterRender(renderer,group,camera);assert(roomDrawStatus(room,w,2).ready);assert.equal(draws,2);assert.equal(mesh.onAfterRender,prior);
 const second={group:new THREE.Group()};second.group.add(mesh.clone());assert(!roomDrawStatus(second,w,0).ready);assert(roomDrawStatus(second,w,ROOM_PAINT_LIMIT).timedOut);cancelRoomDraw(second);
});
test('room kit wait permits rejection and closes bounded stalled request',async()=>{await settleRoomKits([Promise.resolve(1),Promise.reject(Error('offline'))],1000);const t=performance.now();await settleRoomKits([new Promise(()=>{})],25);assert(performance.now()-t>=20);});

const {Indoors}=await import('../projects/templates/open-world/indoors.js');
test('owned home entry never composes before the furniture request settles or reenters after cancellation',async()=>{
 let unlock,called=0;const kit={ok:true,load:()=>Promise.resolve()},furn={ok:false},w={ready:true,active:true,a:{input:{releaseWalk(){}}},curtain(on){this.black=on;},endStartup(){this.startupPending=null;this.black=false;},waitStartup(){assert(this.home);assert(this.black);this.endStartup();}};
 const i=Object.assign(Object.create(Indoors.prototype),{w,kit,furn,deeds:{owns:()=>true},furnish:()=>new Promise(r=>{unlock=()=>{furn.ok=true;r();};}),go(I,o){called++;assert(!o.furnFallback);w.home={I};}});
 const p=i.enter({kind:'house'});assert(w.black&&w.startupPending&&!w.home);assert.equal(called,0);unlock();await p;assert.equal(called,1);assert(!w.black);
 w.home=null;furn.ok=false;const q=i.enter({kind:'house'});w.endStartup();unlock();await q;assert.equal(called,1);assert(!w.home);
});
