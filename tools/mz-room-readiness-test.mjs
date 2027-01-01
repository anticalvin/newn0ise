import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomAssets,roomAssetStatus,ROOM_ASSET_LIMIT} from '../projects/templates/open-world/room-readiness.js';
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
