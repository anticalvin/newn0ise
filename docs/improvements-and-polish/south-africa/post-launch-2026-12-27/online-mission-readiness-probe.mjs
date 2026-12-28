// Offline observation of private Market Run readiness HUD and shipped RPCs.
// Three synthetic users, disposable in-memory Postgres; no service credentials,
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
const db=new PGlite(),hostId='00000000-0000-4000-8000-000000000001',guestId='00000000-0000-4000-8000-000000000002',thirdId='00000000-0000-4000-8000-000000000003',city='cape-town';
const migrationNames=['20261226184135_mzanzi_private_sessions.sql','20261226184616_mzanzi_lobby_minimize_character_data.sql','20261226185208_mzanzi_private_presence_preview.sql','20261227223115_mzanzi_private_missions.sql'];
const sourceNames=['version.json','core.html','ui/mzanzi-world.js','ui/mzanzi-mission.js','ui/mzanzi-presence.js','ui/mzanzi-online.js','ui/mzanzi-online-session.js','ui/mzanzi-state.js',...migrationNames.map(f=>'supabase/migrations/'+f)];
const blobs={};
for(const p of sourceNames){const b=await fs.readFile(path.join(root,p));blobs[p]=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
const signatures={mzanzi_host:['p_name','p_city','p_character'],mzanzi_join:['p_code','p_name','p_character'],mzanzi_lobby:['p_session'],mzanzi_heartbeat:['p_session'],mzanzi_leave:['p_session'],mzanzi_presence:['p_session','p_seq','p_x','p_z','p_yaw','p_build','p_visible'],mzanzi_mission:['p_session','p_build','p_action','p_run','p_revision','p_kind']};
let pipe=Promise.resolve(),calls=[];
function client(uid){
  return {rpc(name,params){
    assert.ok(Object.hasOwn(signatures,name));
    const call={uid,name,params:{...params},response:null};calls.push(call);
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
    const r=pipe.then(run);pipe=r.catch(()=>{});return r;
  }};
}
const host=client(hostId),guest=client(guestId),third=client(thirdId),ha=createLobbyApi(host),ga=createLobbyApi(guest),ta=createLobbyApi(third);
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
  const env=new EventTarget(),profile={mode:'online',city,kind:uid===hostId?'sienna':'male',name:uid===hostId?'Host fixture':uid===guestId?'Guest fixture':'Third fixture'};
  env.sessionStorage=storage();env.document=doc();env.location={replace:url=>{env.redirect=url;},reload:()=>{env.reloaded=true;}};
  env.sessionStorage.setItem(PROFILE,JSON.stringify(profile));env.sessionStorage.setItem(ONLINE_TICKET,JSON.stringify({id:sid,user:uid,city,build,bundle,seq:0}));
  env.sessionStorage.setItem('unrelated-story-fixture','preserve');
  return {env,client:c,auth:{getAccountSession:async()=>({user:{id:uid}}),onAccountChange:()=>()=>{}},build:async()=>build,loadedBundle:()=>bundle};
}
const world=()=>({active:true,ready:true,loading:false,regionKey:'capetown',mode:'play',walker:{x:-1197,y:3,z:4358,yaw:0},origin:{x:-1000,z:4000},tilePending:()=>false,groundAt:()=>3,driving:false});
let a,b,c,fh,fg,ft,aw,bw,cw;
function frame(){a?.update();b?.update();c?.update();}
async function until(pred,label,max=16000){const end=performance.now()+max;while(performance.now()<end){frame();if(pred())return;await wait(30);}throw Error('Timed out '+label+' / '+(fh&&status(fh)));}
const startButton=()=>findButton(fh,'Start mission');
const active=f=>title(f)==='MARKET RUN · 1 / 3';
const startCalls=()=>calls.filter(x=>x.uid===hostId&&x.name==='mzanzi_mission'&&x.params.p_action==='start');
const onlineTitle=()=>lookup(fh.env.document.body,n=>n.getAttribute?.('role')==='status').textContent;
const selected={city,name:'Host fixture',character:{kind:'sienna'}};
const guestSelected={...selected,name:'Guest fixture',character:{kind:'male'}};
const thirdSelected={...selected,name:'Third fixture',character:{kind:'male'}};
const observed={fixture:'Actual authorized private world and mission HUD, 3 synthetic lobby members with only two in world initially. Disposable local Postgres, four shipped migrations. No live service or real accounts.',baselineBuild:build,baselineBundleTag:bundle,blobs};
try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
    insert into auth.users values ('${hostId}'),('${guestId}'),('${thirdId}');`);
  for(const f of migrationNames)await db.exec(await fs.readFile(path.join(root,'supabase/migrations',f),'utf8'));
  const lobby=await ha.host(selected),sid=lobby.id;
  assert.equal((await ga.join(lobby.invite_code,guestSelected)).id,sid);
  assert.equal((await ta.join(lobby.invite_code,thirdSelected)).id,sid);
  assert.equal((await ha.lobby(sid)).members.length,3);
  fh=envFor(hostId,host,sid);fg=envFor(guestId,guest,sid);a=await authorizeOnlineWorld(fh);b=await authorizeOnlineWorld(fg);
  await wait(560);aw=world();bw=world();a.attach(aw);b.attach(bw);
  await until(()=>{const x=startButton();return x&&!x.hidden&&!x.disabled;},'Host enabled while third member has not entered world');
  assert.equal(title(fh),'SHARED MISSIONS');const readyText=status(fh);assert.equal(readyText,'Gather 2–4 players outdoors to begin.');
  const baseOnlineText=onlineTitle();assert.match(baseOnlineText,/1 friend sharing this area/);
  assert.equal(startButton().click(),true);
  await until(()=>startCalls().some(x=>x.response?.error),'backend refusal');
  await until(()=>status(fh).includes('Wait until all 2–4 players are outdoors on foot and connected.'),'refusal HUD');
  const rejection=startCalls()[0].response.error;assert.equal(rejection.code,'P0001');assert.match(rejection.message,/requires 2-4 ready/);
  const refusalText=status(fh);assert.equal(startButton().disabled,false);
  const state=await host.rpc('mzanzi_mission',{p_session:sid,p_build:build,p_action:'state',p_run:null,p_revision:null,p_kind:null});assert.ifError(state.error);assert.equal(state.data.run,null);
  observed.thirdStillInLobby={lobbyMembers:3,visibleWorldParticipants:2,onlineText:baseOnlineText,initialMissionText:readyText,startButtonEnabled:true,startRequestRejected:rejection.code,serverMessage:rejection.message,missionHUD:refusalText,startButtonStillEnabled:true,runCreated:false,unreadyMemberNamed:false};
  ft=envFor(thirdId,third,sid);c=await authorizeOnlineWorld(ft);await wait(560);cw=world();c.attach(cw);
  await until(()=>onlineTitle().includes('2 friends sharing this area'),'Third ready');
  await until(()=>{const x=startButton();return x&&!x.disabled&&!x.hidden;},'All-ready start');
  assert.equal(startButton().click(),true);
  await until(()=>active(fh)&&active(fg)&&active(ft),'All three see same active run');
  const after=await host.rpc('mzanzi_mission',{p_session:sid,p_build:build,p_action:'state',p_run:null,p_revision:null,p_kind:null});assert.ifError(after.error);assert.equal(after.data.roster.length,3);assert.equal(after.data.status,'active');
  observed.thirdEntersControl={sameRoom:true,visibleWorldParticipants:3,secondStartSucceeded:true,allThreeSeeStage1:true,actualRoster:after.data.roster.length,confirmed:after.data.roster.filter(m=>m.checked).length};
  observed.result='REPRODUCED: with three live lobby seats and only host plus one friend in the supported world, the host is offered a Start action that the backend correctly refuses. The HUD cannot identify the unready seat and immediately enables the action again. All three entering the same world resolves it.';
  console.log(JSON.stringify(observed,null,2));
}finally{a?.destroy();b?.destroy();c?.destroy();await pipe;await db.close();}
