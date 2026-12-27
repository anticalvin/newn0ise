import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {beginPresence,onlineTicket,onlineWorldURL,validateMember,ONLINE_TICKET,inSharedArea} from '../ui/mzanzi-online-session.js';
import {authorizeOnlineWorld} from '../ui/mzanzi-world.js';
import {createOnlinePeers} from '../src/core/online-peers.js';
import {gameStorage,useEphemeralGameStorage} from '../src/core/game-storage.js';
import {PROFILE} from '../ui/mzanzi-state.js';
const id='12345678-1234-1234-1234-123456789abc';
const host='12345678-1234-1234-1234-123456789abd', guest='12345678-1234-1234-1234-123456789abe';
const build='0123456789', bundle='01234567', city='cape-town';
const profile={mode:'online',city,kind:'sienna',name:'Sienna'};
const members=[{user_id:host,display_name:'Host'},{user_id:guest,display_name:'<img> Friend'}];
const lobby={id,city,host_id:host,members};
const ticketFor=user=>({id,user,city,build,bundle,seq:0});
const makeStorage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};
const documentFixture=()=>{
  const d=new EventTarget();d.hidden=false;
  d.createElement=type=>{if(type==='canvas')return {width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})};return Object.assign(new EventTarget(),{style:{},append(){},remove(){},setAttribute(){}})};
  d.body={append(){}};return d;
};
function mockServer(){
 let pinned=null,closed=false;const rows=new Map(),calls=[];
 return {rows,calls,close(){closed=true},client:user=>({rpc:async(method,p)=>{
   calls.push([user,method,p]);
   if(closed)return {error:{code:'42501'}};
   if(method==='mzanzi_lobby')return {data:lobby};
   if(method==='mzanzi_heartbeat')return {data:null};
   if(method==='mzanzi_leave'){rows.delete(user);if(user===host)closed=true;return {data:null};}
   if(method!=='mzanzi_presence'||p.p_session!==id)return{error:{code:'42501'}};
   if(pinned===null&&user!==host)return {error:{code:'42501'}};
   pinned??=p.p_build;if(pinned!==p.p_build||p.p_seq<=(rows.get(user)?.seq??-1))return {error:{code:'22023'}};
   const now=Date.now();
   rows.set(user,{user_id:user,display_name:members.find(m=>m.user_id===user).display_name,x:p.p_x,z:p.p_z,yaw:p.p_yaw,seq:p.p_seq,visible:p.p_visible,updated_at:new Date(now).toISOString()});
   return {data:{server_time:new Date(now).toISOString(),peers:[...rows.values()].filter(r=>r.user_id!==user&&r.visible)}};
 }})};
}
function fixture(user,server){
 const env=new EventTarget();env.sessionStorage=makeStorage();env.document=documentFixture();
 env.location={replace:url=>{env.redirect=url},reload:()=>{env.reloaded=true}};
 env.sessionStorage.setItem(PROFILE,JSON.stringify(profile));env.sessionStorage.setItem(ONLINE_TICKET,JSON.stringify(ticketFor(user)));
 const auth={getAccountSession:async()=>({user:{id:user}}),onAccountChange:cb=>{env.notify=cb;return()=>{env.notify=null;}}};
 return {env,auth,client:server.client(user),build:async()=>build,loadedBundle:()=>bundle};
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const until=async fn=>{for(let i=0;i<40;i++){const r=fn();if(r)return r;await delay(100);}throw Error('Timed out waiting for presence');};
function world(x,z){return {active:true,ready:true,loading:false,regionKey:'capetown',mode:'play',walker:{x,y:3,z,yaw:0},origin:{x:-1000,z:4000},group:new THREE.Group(),tilePending:()=>false,groundAt:()=>3};}
test('private online tickets validate city membership, actual bundle, and never add invite or lat/lon to URL',()=>{
 assert.deepEqual(onlineTicket({...ticketFor(host),email:'private@example.invalid',invite_code:'private'}),ticketFor(host));
 assert.equal(onlineTicket({...ticketFor(host),bundle:'wrong'}),null);
 assert.equal(validateMember(lobby,id,guest),city);
 assert.throws(()=>validateMember(lobby,id,'12345678-1234-1234-1234-123456789abf'));
 assert.equal(onlineWorldURL(profile),'core.html?start=mzanzi-online&mzanzi=1&online=1');
 assert.equal(inSharedArea(city,-1204.35,4342.55),true);
 assert.equal(inSharedArea(city,-1204.35+1501,4342.55),false);
 assert.equal(inSharedArea(city,-2704.351651,4342.55),false);
});
test('host pins release before guest can enter; no position, invite, or private data at preflight',async()=>{
 const server=mockServer();
 await assert.rejects(beginPresence(server.client(guest),ticketFor(guest)),/Host must launch/);
 assert.ok(await beginPresence(server.client(host),ticketFor(host)));
 assert.ok(await beginPresence(server.client(guest),ticketFor(guest)));
 assert.equal(server.rows.get(host).visible,false);
 assert.equal(server.rows.get(guest).x,null);
 await assert.rejects(beginPresence(server.client(guest),{...ticketFor(guest),build:'abcdef0123'}),/versions differ/);
});
test('Core gate rejects changed account, release, and actual script without opening a game',async()=>{
 const server=mockServer(),f=fixture(host,server);
 await assert.rejects(authorizeOnlineWorld({...f,build:async()=> 'abcdef0123'}),/updated/);
 await assert.rejects(authorizeOnlineWorld({...f,loadedBundle:()=> 'abcdef01'}),/updated/);
 await assert.rejects(authorizeOnlineWorld({...f,auth:{getAccountSession:async()=>({user:{id:guest}})}}),/Sign in/);
 assert.equal(server.calls.length,0);
});
test('two authorized clients actually publish movement, see each other once, rebase markers, hide and clean up',async()=>{
 const server=mockServer(),f1=fixture(host,server),f2=fixture(guest,server);
 const a=await authorizeOnlineWorld(f1), b=await authorizeOnlineWorld(f2);
 const aw=world(-1204,4342),bw=world(-1200,4342);
 const original=globalThis.document;globalThis.document=documentFixture();
 let markers;
 try{
   a.attach(aw);b.attach(bw);
   markers=createOnlinePeers(aw,a);a.onDestroy=()=>markers.dispose();
   await until(()=>{markers.update(.05);b.update();return a.update().length&&b.update().length;});
   assert.equal(a.update()[0].user_id,guest);assert.equal(b.update()[0].user_id,host);
   markers.update(.05);const layer=aw.group.children.find(g=>g.name==='mzanzi-online-peers');
   assert.equal(layer.children.length,1);
   const first=layer.children[0].position.clone();
   assert.equal(first.x,-200);assert.equal(first.z,342);assert.equal(first.y,3);
   aw.origin={x:-2000,z:5000};markers.update(.05);
   assert.equal(layer.children[0].position.x-first.x,1000);
   assert.equal(layer.children[0].position.z-first.z,-1000);
   bw.walker.x+=10;
   await until(()=>{markers.update(.05);b.update();return a.update()[0]?.x===-1190;});
   assert.equal(a.update()[0].x,-1190);
   bw.home={};assert.equal(b.sample(),null);assert.deepEqual(b.update(),[]);
   await until(()=>{markers.update(.05);b.update();return a.update().length===0;});
   assert.equal(layer.children.length,0);
   f2.env.notify({user:{id:host}});assert.match(f2.env.redirect,/mzanzi/);
   await a.leave();assert.match(f1.env.redirect,/mzanzi/);assert.equal(aw.group.children.length,0);
 }finally{b.destroy();a.destroy();globalThis.document=original;}
});
test('private progress starts empty and leaves all pre-existing story keys unchanged',()=>{
 const backing=makeStorage(),old=globalThis.localStorage;
 globalThis.localStorage=backing;
 const keys=['n0ise.world.save.v1','n0ise.za.dispatch.v1','n0ise.za.life.v1','n0ise-za-spray1','n0ise.za.guns.v1','n0ise.peaks.v1','n0ise.summit.v1','n0ise.za.icons.v1','n0.save.default'];
 try{
  for(const key of keys)gameStorage.setItem(key,'original:'+key);
  useEphemeralGameStorage();
  for(const key of keys){assert.equal(gameStorage.getItem(key),null);gameStorage.setItem(key,'online');assert.equal(gameStorage.getItem(key),'online');assert.equal(backing.getItem(key),'original:'+key);gameStorage.removeItem(key);assert.equal(backing.getItem(key),'original:'+key);}
 }finally{globalThis.localStorage=old;}
});
