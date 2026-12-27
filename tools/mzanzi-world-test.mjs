import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {beginPresence,onlineTicket,onlineWorldURL,validateMember,ONLINE_TICKET,inSharedArea} from '../ui/mzanzi-online-session.js';
import {authorizeOnlineWorld} from '../ui/mzanzi-world.js';
import {createOnlinePeers} from '../src/core/online-peers.js';
import {createOnlineMissionMarker} from '../src/core/online-mission-marker.js';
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
const TARGETS=[[-1197,4358],[-1252,4360],[-1190,4414]], RUN='12345678-1234-1234-1234-123456789aaa';
function mockServer(players=members){
 let pinned=null,closed=false,mission=null,runs=0;const rows=new Map(),calls=[];
 const lobbyNow={...lobby,members:players};
 const snap=()=>mission?structuredClone(mission):{run:null};
 const objective=stage=>({label:['Rally the crew','Collect market supplies','Confirm delivery'][stage-1],x:TARGETS[stage-1][0],z:TARGETS[stage-1][1],radius:20});
 return {rows,calls,state:snap,cancel(){if(mission){mission.status='cancelled';mission.objective=null;mission.revision++;}},close(){closed=true},client:user=>({rpc:async(method,p)=>{
   calls.push([user,method,p]);
   if(closed)return {error:{code:'42501'}};
   if(method==='mzanzi_lobby')return {data:lobbyNow};
   if(method==='mzanzi_heartbeat')return {data:null};
   if(method==='mzanzi_leave'){rows.delete(user);if(user===host)closed=true;return {data:null};}
   if(method==='mzanzi_mission'){
     assert.deepEqual(Object.keys(p).sort(),['p_action','p_build','p_kind','p_revision','p_run','p_session']);
     if(p.p_session!==id||p.p_build!==pinned||!players.some(q=>q.user_id===user))return {error:{code:'42501'}};
     const bad=message=>({error:{code:'P0001',message}});
     if(p.p_action==='state')return{data:snap()};
     if(p.p_action==='start'){
       if(user!==host)return bad('mission host only');
       if(players.some(q=>!rows.get(q.user_id)?.visible)||players.length<2)return bad('mission requires 2-4 ready players');
       if(mission?.status==='active')return{data:snap()};
       if(p.p_run!==(mission?.run??null)||p.p_revision!==(mission?.revision??null))return bad('mission stale run or revision');
       mission={run:RUN.slice(0,-1)+(++runs),kind:'market-run',stage:1,stages:3,revision:1,status:'active',host_id:host,objective:objective(1),roster:players.map(q=>({...q,checked:false}))};return{data:snap()};
     }
     if(p.p_run!==mission?.run||p.p_revision!==mission?.revision)return bad('mission stale run or revision');
     if(mission.status!=='active')return bad('mission not active');
     if(p.p_action==='cancel'){if(user!==host)return bad('mission host only');mission.status='cancelled';mission.objective=null;mission.revision++;return{data:snap()};}
     const q=rows.get(user),o=mission.objective,m=mission.roster.find(q=>q.user_id===user);
     if(p.p_action!=='checkin'||!m||!q?.visible||Math.hypot(q.x-o.x,q.z-o.z)>o.radius)return bad('mission waypoint not reached');
     m.checked=true;
     if(mission.roster.every(q=>q.checked)){
       mission.revision++;
       if(mission.stage===3){mission.status='complete';mission.objective=null;}
       else{mission.stage++;mission.objective=objective(mission.stage);mission.roster.forEach(q=>q.checked=false);}
     }
     return{data:snap()};
   }
   if(method!=='mzanzi_presence'||p.p_session!==id)return{error:{code:'42501'}};
   if(pinned===null&&user!==host)return {error:{code:'42501'}};
   pinned??=p.p_build;if(pinned!==p.p_build||p.p_seq<=(rows.get(user)?.seq??-1))return {error:{code:'22023'}};
   const now=Date.now();
   rows.set(user,{user_id:user,display_name:players.find(m=>m.user_id===user).display_name,x:p.p_x,z:p.p_z,yaw:p.p_yaw,seq:p.p_seq,visible:p.p_visible,updated_at:new Date(now).toISOString()});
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

test('four authorized shared-world clients complete a real three-stage mission only after every distinct check-in',async()=>{
 const players=[...members,{user_id:'12345678-1234-1234-1234-123456789ab3',display_name:'Friend 3'},{user_id:'12345678-1234-1234-1234-123456789ab4',display_name:'Friend 4'}];
 const server=mockServer(players),clients=[],original=globalThis.document;globalThis.document=documentFixture();
 try{
   for(const p of players){
     const fixtureEnv=fixture(p.user_id,server),s=await authorizeOnlineWorld(fixtureEnv),w=world(...TARGETS[0]);
     s.attach(w);const peers=createOnlinePeers(w,s),marker=createOnlineMissionMarker(w,s);
     s.onDestroy=()=>{peers.dispose();marker.dispose()};clients.push({s,w,peers,marker});
   }
   const tick=()=>{for(const c of clients){c.peers.update(.05);c.marker.update(.05);}};
   await until(()=>{tick();return clients[0].s.missionShortcut(true);});
   await until(()=>{tick();return clients.every(c=>c.s.missionTarget()?.x===TARGETS[0][0]);});
   for(const [i,point] of TARGETS.entries()){
     for(const c of clients){c.w.walker.x=point[0];c.w.walker.z=point[1];}
     await until(()=>{tick();return clients.every(c=>c.s.missionTarget()?.x===point[0]);});
     const group=clients[0].w.group.children.find(g=>g.name==='mzanzi-mission-waypoint');
     tick();assert.equal(group.visible,true);assert.deepEqual(group.position.toArray(),[point[0]-clients[0].w.origin.x,3,point[1]-clients[0].w.origin.z]);
     clients[0].w.origin.x-=1000;tick();assert.equal(group.position.x,point[0]-clients[0].w.origin.x);
     // First three can confirm independently but cannot advance stage without member four.
     for(const c of clients.slice(0,3))await until(()=>{tick();c.s.missionShortcut(false);return server.state().roster.find(p=>p.user_id===c.s.user).checked;});
     await until(()=>{tick();return server.state().roster.filter(p=>p.checked).length===3;});
     assert.equal(server.state().stage,i+1);assert.equal(server.state().status,'active');
     await until(()=>{tick();clients[3].s.missionShortcut(false);return i===2?server.state().status==='complete':server.state().stage===i+2;});
   }
   await until(()=>{tick();return clients.every(c=>!c.s.missionTarget());});
   assert.equal(server.state().revision,4);assert.equal(server.state().roster.every(p=>p.checked),true);
   assert.equal(server.calls.filter(([,m,p])=>m==='mzanzi_mission'&&p.p_action==='checkin').length,12);
   // Replay uses the terminal run/revision token, not a client-generated payout.
   await until(()=>{tick();return clients[0].s.missionShortcut(true);});
   await until(()=>{tick();return server.state().status==='active';});
   server.cancel();await until(()=>{tick();return clients.every(c=>!c.s.missionTarget());});
   await clients[0].s.leave();assert.equal(clients[0].w.group.children.length,0);
 }finally{for(const c of clients)c.s.destroy();globalThis.document=original;}
});
