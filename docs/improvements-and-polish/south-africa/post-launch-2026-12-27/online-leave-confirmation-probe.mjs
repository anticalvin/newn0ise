// Offline observation of actual private-world Leave controls and shipped RPCs.
// Two synthetic users, disposable in-memory Postgres; no service credentials,
// network, real accounts, actual device/game saves, browser or GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||'.'),pglite=process.argv[3]||process.env.PGLITE_MODULE||'@electric-sql/pglite';
const load=f=>import(pathToFileURL(path.join(root,f)).href);
const {PGlite}=await import(pglite.startsWith('.')||pglite.startsWith('/')?pathToFileURL(path.resolve(pglite)).href:pglite);
const {createLobbyApi}=await load('ui/mzanzi-online.js');
const {authorizeOnlineWorld}=await load('ui/mzanzi-world.js');
const {ONLINE_TICKET,ONLINE_ERROR}=await load('ui/mzanzi-online-session.js');
const {PROFILE}=await load('ui/mzanzi-state.js');
// Use the checked-out release metadata, never the staged worktree's build
// or an external live release. The gate callbacks below are local fixtures.
const build=JSON.parse(await fs.readFile(path.join(root,'version.json'),'utf8')).v;
const bundle=(await fs.readFile(path.join(root,'core.html'),'utf8')).match(/assets\/core\.js\?v=([0-9a-f]{8})(?=["'])/)?.[1];
assert.match(build,/^[0-9a-f]{10}$/);assert.match(bundle,/^[0-9a-f]{8}$/);
const db=new PGlite(),hostId='00000000-0000-4000-8000-000000000001',guestId='00000000-0000-4000-8000-000000000002',city='cape-town';
const migrationNames=['20261226184135_mzanzi_private_sessions.sql','20261226184616_mzanzi_lobby_minimize_character_data.sql','20261226185208_mzanzi_private_presence_preview.sql','20261227223115_mzanzi_private_missions.sql'];
const sourceNames=['version.json','core.html','ui/mzanzi-world.js','ui/mzanzi-mission.js','ui/mzanzi-presence.js','ui/mzanzi-online.js','ui/mzanzi-online-session.js','ui/mzanzi-state.js',...migrationNames.map(f=>'supabase/migrations/'+f)];
const blobs={};
for(const p of sourceNames){const b=await fs.readFile(path.join(root,p));blobs[p]=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
const signatures={mzanzi_host:['p_name','p_city','p_character'],mzanzi_join:['p_code','p_name','p_character'],mzanzi_lobby:['p_session'],mzanzi_heartbeat:['p_session'],mzanzi_leave:['p_session'],mzanzi_presence:['p_session','p_seq','p_x','p_z','p_yaw','p_build','p_visible'],mzanzi_mission:['p_session','p_build','p_action','p_run','p_revision','p_kind']};
let pipe=Promise.resolve(),calls=[]; const leaveFaults=new Map();
function client(uid){
  return {rpc(name,params){
    assert.ok(Object.hasOwn(signatures,name));
    const call={uid,name,params:{...params},response:null};calls.push(call);
    // Simulate only uncertainty at the ordinary Leave transport boundary. The
    // server and all other client/server calls remain unchanged.
    const fault=name==='mzanzi_leave'?leaveFaults.get(uid):null;
    if(fault==='request-not-delivered') {
      leaveFaults.delete(uid);
      call.transportFault=fault;
      return Promise.reject(Error('Synthetic disconnected network'));
    }
    if(fault==='response-not-delivered'){
      leaveFaults.delete(uid);
      call.transportFault=fault;
    }
    // A single local Postgres connection has session-level auth settings.
    // Serialize synthetic actor transactions so their JWTs cannot interleave.
    const run=async()=>{
      await db.exec('set role authenticated');
      await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:uid,role:'authenticated'})]);
      try{
        const keys=signatures[name],args=keys.map(k=>k==='p_character'?JSON.stringify(params[k]):params[k]??null);
        const res=await db.query('select public.'+name+'('+keys.map((_,i)=>'$'+(i+1)).join(',')+') as result',args);
        return call.response={data:res.rows[0].result,error:null};
      }catch(e){return call.response={data:null,error:{code:e.code,message:e.message}};}
      finally{await db.exec('reset role');}
    };
    const r=pipe.then(run);pipe=r.catch(()=>{});return fault==='response-not-delivered'?r.then(()=>{throw Error('Synthetic response lost');}):r;
  }};
}
const host=client(hostId),guest=client(guestId),ha=createLobbyApi(host),ga=createLobbyApi(guest);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function element(tag){
  const n=new EventTarget(),attrs=new Map();Object.assign(n,{tagName:tag.toUpperCase(),children:[],style:{},hidden:false,disabled:false,textContent:'',
    append(...nodes){for(const child of nodes){child.parent=this;this.children.push(child);}},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},
    setAttribute(k,v){attrs.set(k,String(v));},getAttribute:k=>attrs.get(k)??null,
    click(){if(this.disabled||this.hidden)return false;this.clickPromise=this.onclick?.();return true;}
  });return n;
}
function doc(){
  const d=new EventTarget();d.hidden=false;d.createElement=element;d.body=element('body');return d;
}
function lookup(node,predicate){if(predicate(node))return node;for(const c of node.children||[]){const a=lookup(c,predicate);if(a)return a;}return null;}
const panel=f=>lookup(f.env.document.body,n=>n.id==='mzanzi-mission');
const findButton=(f,label)=>lookup(panel(f),n=>n.tagName==='BUTTON'&&n.textContent===label);
const status=f=>lookup(panel(f),n=>n.getAttribute?.('role')==='status').textContent;
const title=f=>panel(f).children[0].textContent;
function envFor(uid,c,sid){
  const env=new EventTarget(),profile={mode:'online',city,kind:uid===hostId?'sienna':'male',name:uid===hostId?'Host fixture':'Guest fixture'};
  env.sessionStorage=storage();env.document=doc();env.location={replace:url=>{env.redirect=url;},reload:()=>{env.reloaded=true;}};
  env.sessionStorage.setItem(PROFILE,JSON.stringify(profile));env.sessionStorage.setItem(ONLINE_TICKET,JSON.stringify({id:sid,user:uid,city,build,bundle,seq:0}));
  env.sessionStorage.setItem('unrelated-story-fixture','preserve');
  return {env,client:c,auth:{getAccountSession:async()=>({user:{id:uid}}),onAccountChange:()=>()=>{}},build:async()=>build,loadedBundle:()=>bundle};
}
const world=()=>({active:true,ready:true,loading:false,regionKey:'capetown',mode:'play',walker:{x:-1197,y:3,z:4358,yaw:0},origin:{x:-1000,z:4000},tilePending:()=>false,groundAt:()=>3,driving:false});
let a,b,fh,fg,aw,bw;
function frame(){a.update();b.update();}
async function until(pred,label,max=12000){const end=performance.now()+max;while(performance.now()<end){frame();if(pred())return;await wait(30);}throw Error('Timed out: '+label+' / host '+status(fh)+' / guest '+status(fg));}
const missionCalls=(uid,action)=>calls.filter(x=>x.uid===uid&&x.name==='mzanzi_mission'&&x.params.p_action===action);
const latestState=uid=>[...calls].reverse().find(x=>x.uid===uid&&x.name==='mzanzi_mission'&&x.response?.data?.run)?.response.data;
const click=(f,word)=>{const x=findButton(f,word);assert.ok(x,'Missing '+word);assert.equal(x.click(),true);};
const observed={fixture:'Actual authorized private world/mission clients and Leave HUD, transport-boundary faults; disposable local Postgres and four shipped migrations.',baselineBuild:build,baselineBundleTag:bundle,blobs};
const selected={city,name:'Host fixture',character:{kind:'sienna'}};
const guestSelected={...selected,name:'Guest fixture',character:{kind:'male'}};
async function startRoom(){
  const lobby=await ha.host(selected),sid=lobby.id;
  assert.equal((await ga.join(lobby.invite_code,guestSelected)).id,sid);
  await enterPair(sid);
  await until(()=>{const x=findButton(fh,'Start mission');return x&&!x.hidden&&!x.disabled;},'host ready');
  click(fh,'Start mission');
  await until(()=>title(fh)==='MARKET RUN · 1 / 3'&&title(fg)==='MARKET RUN · 1 / 3','both started');
  await until(()=>{const x=findButton(fg,'Check in');return x&&!x.hidden&&!x.disabled;},'guest acknowledged waypoint');
  click(fg,'Check in');
  await until(()=>status(fh).includes('1/2 confirmed')&&status(fg).includes('1/2 confirmed'),'both see guest progress');
  const before=latestState(hostId);assert.equal(before.status,'active');assert.equal(before.roster.filter(x=>x.checked).length,1);
  return {lobby,sid,before};
}
async function enterPair(sid){
  a?.destroy();b?.destroy();
  fh=envFor(hostId,host,sid);fg=envFor(guestId,guest,sid);
  a=await authorizeOnlineWorld(fh);b=await authorizeOnlineWorld(fg);
  await wait(560);aw=world();bw=world();a.attach(aw);b.attach(bw);
}
async function leaveClick(f){
  const button=lookup(f.env.document.body,n=>n.tagName==='BUTTON'&&n.textContent==='Leave');
  assert.ok(button&&!button.disabled);
  assert.equal(button.click(),true);assert.ok(button.clickPromise instanceof Promise);await button.clickPromise;
  assert.equal(f.env.redirect,'mzanzi.html');
  assert.equal(f.env.sessionStorage.getItem(ONLINE_TICKET),null);
  assert.equal(f.env.sessionStorage.getItem('unrelated-story-fixture'),'preserve');
  assert.equal(lookup(f.env.document.body,n=>n.id==='mzanzi-online-status'),null);
  return f.env.sessionStorage.getItem(ONLINE_ERROR);
}
function rpcRun(c,sid){return c.rpc('mzanzi_mission',{p_session:sid,p_build:build,p_action:'state',p_run:null,p_revision:null,p_kind:null});}
try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
    insert into auth.users values ('${hostId}'),('${guestId}');`);
  for(const f of migrationNames)await db.exec(await fs.readFile(path.join(root,'supabase/migrations',f),'utf8'));
  const {lobby,sid,before}=await startRoom();
  // The guest chooses to leave as usual while their request fails to reach the
  // service. The host is unaffected by local navigation and continues polling.
  leaveFaults.set(guestId,'request-not-delivered');
  const guestText=await leaveClick(fg);
  assert.equal(guestText,'Left the private game.');
  const roster=(await ha.lobby(sid)).members;
  assert.equal(roster.length,2);assert.ok(roster.some(m=>m.user_id===guestId));
  const retained=await rpcRun(host,sid);assert.ifError(retained.error);assert.equal(retained.data.run,before.run);
  assert.equal(retained.data.status,'active');assert.equal(retained.data.stage,1);assert.equal(retained.data.roster.filter(m=>m.checked).length,1);
  const n=missionCalls(hostId,'state').filter(c=>c.response).length;
  await until(()=>missionCalls(hostId,'state').filter(c=>c.response).length>=n+2,'host still polls after lost leave');
  assert.equal(title(fh),'MARKET RUN · 1 / 3');assert.match(status(fh),/1\/2 confirmed/);
  observed.guestRequestLost={leaveClick:true,requestDelivered:false,localTicketRemoved:true,localHUDDestroyed:true,launcherMessage:guestText,backendMembers:2,originalRunStillActive:true,stage:1,confirmed:1,hostStillWaitingAfterTwoPolls:true};
  // Normal invite re-entry, no time or build change, proves the same seat was
  // retained. Repeat the identical HUD action with transport working.
  assert.equal((await ga.join(lobby.invite_code,guestSelected)).id,sid);
  fg=envFor(guestId,guest,sid);b=await authorizeOnlineWorld(fg);await wait(560);bw=world();b.attach(bw);
  await until(()=>title(fg)==='MARKET RUN · 1 / 3'&&status(fg).includes('1/2 confirmed'),'guest re-enters original run');
  const guestSuccess=await leaveClick(fg);assert.equal(guestSuccess,guestText);assert.equal((await ha.lobby(sid)).members.length,1);
  await until(()=>title(fh)==='MARKET RUN · ENDED','normal confirmed guest leave ends frozen roster run');
  observed.guestSuccessControl={sameBuild:true,reopenedSameRoom:true,retainedPriorCheckin:true,launcherMessage:guestSuccess,backendMembers:1,hostObservedCancelled:true};
  assert.equal(await leaveClick(fh),'Left the private game.');await assert.rejects(()=>ga.lobby(sid),/no longer access/);
  // New pair and identical active run; lose the HOST Leave request.
  const trial=await startRoom();assert.notEqual(trial.sid,sid);
  leaveFaults.set(hostId,'request-not-delivered');
  const hostText=await leaveClick(fh);assert.equal(hostText,'Left the private game.');
  assert.equal((await ga.lobby(trial.sid)).members.length,2);
  const hRetained=await rpcRun(guest,trial.sid);assert.ifError(hRetained.error);assert.equal(hRetained.data.run,trial.before.run);assert.equal(hRetained.data.status,'active');
  const k=missionCalls(guestId,'state').filter(c=>c.response).length;
  await until(()=>missionCalls(guestId,'state').filter(c=>c.response).length>=k+2,'guest still polls after lost host leave');
  assert.equal(title(fg),'MARKET RUN · 1 / 3');
  observed.hostRequestLost={leaveClick:true,requestDelivered:false,localTicketRemoved:true,localHUDDestroyed:true,launcherMessage:hostText,backendMembers:2,originalRunStillActive:true,guestStillWaitingAfterTwoPolls:true};
  // Ordinary host reuse sees the exact same still-open room. It doesn't create
  // a new one because the failed closure never reached it.
  const reopened=await ha.host(selected);assert.equal(reopened.id,trial.sid);assert.equal(reopened.invite_code,trial.lobby.invite_code);
  fh=envFor(hostId,host,trial.sid);a=await authorizeOnlineWorld(fh);await wait(560);aw=world();a.attach(aw);
  await until(()=>title(fh)==='MARKET RUN · 1 / 3','host re-enters original run');
  observed.hostRequestLost.ordinaryHostAgainReusesOriginalRoom=true;
  // A separate response-loss control: server does receive, commit and close
  // on this attempt but the reply never arrives. The client sees precisely
  // the same transport exception, so it cannot infer outcome from that alone.
  leaveFaults.set(hostId,'response-not-delivered');
  const hostAmbiguousText=await leaveClick(fh);assert.equal(hostAmbiguousText,hostText);
  await assert.rejects(()=>ga.lobby(trial.sid),/no longer access/);
  const denied=await rpcRun(guest,trial.sid);assert.equal(denied.error?.code,'42501');
  await until(()=>fg.env.redirect==='mzanzi.html','guest observes closed room');
  observed.hostResponseLostControl={requestDeliveredAndCommitted:true,responseDelivered:false,sameLauncherMessage:hostAmbiguousText,guestLobbyDenied:true,guestMissionDenied:true,guestReturnedToLauncher:true};
  observed.result='REPRODUCED: the same explicit Leave HUD success message is emitted after a pre-send network failure and after a committed server closure whose response is lost. In the first case the original active shared mission and seat remain live.';
  console.log(JSON.stringify(observed,null,2));
}finally{a?.destroy();b?.destroy();await pipe;await db.close();}
