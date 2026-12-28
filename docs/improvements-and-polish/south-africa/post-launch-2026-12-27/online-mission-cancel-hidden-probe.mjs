// Offline observation of actual launcher/world/mission transport and shipped RPCs.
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
const {createMzanziMission}=await load('ui/mzanzi-mission.js');
const {ONLINE_TICKET}=await load('ui/mzanzi-online-session.js');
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
const host=client(hostId),guest=client(guestId),ha=createLobbyApi(host),ga=createLobbyApi(guest);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function element(tag){
  const n=new EventTarget(),attrs=new Map();Object.assign(n,{tagName:tag.toUpperCase(),children:[],style:{},hidden:false,disabled:false,textContent:'',
    append(...nodes){for(const child of nodes){child.parent=this;this.children.push(child);}},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},
    setAttribute(k,v){attrs.set(k,String(v));},getAttribute:k=>attrs.get(k)??null,
    click(){if(this.disabled||this.hidden)return false;this.onclick?.();return true;}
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
const observed={fixture:'Two actual authorized world/mission clients with DOM-shaped controls; disposable local Postgres and four shipped migrations.',baselineBuild:build,baselineBundleTag:bundle,blobs};
try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    grant usage on schema auth to anon,authenticated;grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
    insert into auth.users values ('${hostId}'),('${guestId}');`);
  for(const f of migrationNames)await db.exec(await fs.readFile(path.join(root,'supabase/migrations',f),'utf8'));
  const select={city,name:'Host fixture',character:{kind:'sienna'}},lobby=await ha.host(select),sid=lobby.id;
  assert.equal((await ga.join(lobby.invite_code,{...select,name:'Guest fixture',character:{kind:'male'}})).id,sid);
  fh=envFor(hostId,host,sid);fg=envFor(guestId,guest,sid);a=await authorizeOnlineWorld(fh);b=await authorizeOnlineWorld(fg);
  // Actual invisible launch preflight uses a 500ms server rate limit for the
  // next visible position; wait once, then run the ordinary world pollers.
  await wait(560);aw=world();bw=world();a.attach(aw);b.attach(bw);
  await until(()=>{const x=findButton(fh,'Start mission');return x&&!x.hidden&&!x.disabled;},'host ready');
  click(fh,'Start mission');
  await until(()=>title(fh)==='MARKET RUN · 1 / 3'&&title(fg)==='MARKET RUN · 1 / 3','both started');
  await until(()=>{const x=findButton(fg,'Check in');return x&&!x.hidden&&!x.disabled;},'guest acknowledged waypoint');
  click(fg,'Check in');
  await until(()=>status(fh).includes('1/2 confirmed')&&status(fg).includes('1/2 confirmed'),'both see guest progress');
  const before=latestState(hostId);assert.equal(before.status,'active');assert.equal(before.roster.filter(x=>x.checked).length,1);assert.equal(before.roster.find(x=>x.user_id===guestId).checked,true);
  observed.initial={bothStarted:true,crew:2,stage:1,confirmed:1};
  const lastCalls=calls.length;aw.driving=true;
  assert.equal(a.sample(),null);
  await until(()=>calls.slice(lastCalls).some(x=>x.uid===hostId&&x.name==='mzanzi_presence'&&x.params.p_visible===false&&x.response&&!x.response.error),'host published hidden state');
  assert.equal(a.update().length,0);
  const e=findButton(fh,'End run');assert.ok(e&&!e.hidden&&!e.disabled,'Before fix, End run stays enabled while hidden');
  assert.equal(findButton(fg,'End run').hidden,true);
  const nCancel=missionCalls(hostId,'cancel').length,nState=missionCalls(hostId,'state').length;
  click(fh,'End run');assert.equal(findButton(fh,'Confirm end run').hidden,false);
  click(fh,'Confirm end run');
  assert.ok(findButton(fh,'End run'),'Button reset after second click');
  await until(()=>missionCalls(hostId,'state').filter(x=>x.response&&!x.response.error).length>=nState+2,'two completed state polls after confirmation');
  assert.equal(missionCalls(hostId,'cancel').length,nCancel);
  assert.equal(title(fh),'MARKET RUN · 1 / 3');assert.equal(title(fg),'MARKET RUN · 1 / 3');
  assert.ok(status(fh).includes('1/2 confirmed')&&status(fg).includes('1/2 confirmed'));
  observed.hiddenHost={worldDriving:true,sampleNull:true,serverHiddenPresence:true,endButtonVisible:true,endButtonEnabled:true,confirmLabelAppeared:true,buttonReset:true,newCancelRequests:0,additionalSuccessfulStatePolls:2,bothStillActive:true,confirmed:1,guestEndHidden:true};
  const current=latestState(hostId),params={p_session:sid,p_build:build,p_action:'cancel',p_run:current.run,p_revision:current.revision,p_kind:null};
  const denied=await guest.rpc('mzanzi_mission',params);assert.equal(denied.error?.code,'P0001');assert.match(denied.error.message,/mission host only/);
  const actual=await host.rpc('mzanzi_mission',params);assert.ifError(actual.error);assert.equal(actual.data.status,'cancelled');
  await until(()=>title(fh)==='MARKET RUN · ENDED'&&title(fg)==='MARKET RUN · ENDED','both observe authorized cancellation');
  observed.backendControl={guestDeniedHostOnly:true,hostCancelAcceptedDespiteHiddenPosition:true,bothObserveEnded:true,sameRoomMembership:(await ha.lobby(sid)).members.length};
  // Existing normal recovery: host returns outdoors, same private room, then
  // can start another run and use the very same End run HUD successfully.
  aw.driving=false;
  await until(()=>{const x=findButton(fh,'Play again');return x&&!x.disabled&&!x.hidden;},'host returned outdoors');
  click(fh,'Play again');
  await until(()=>title(fh)==='MARKET RUN · 1 / 3'&&title(fg)==='MARKET RUN · 1 / 3','replay started');
  const next=latestState(hostId);assert.notEqual(next.run,before.run);assert.equal(next.roster.filter(x=>x.checked).length,0);
  const n=missionCalls(hostId,'cancel').length;
  click(fh,'End run');click(fh,'Confirm end run');
  await until(()=>title(fh)==='MARKET RUN · ENDED'&&title(fg)==='MARKET RUN · ENDED','ordinary visible HUD cancellation');
  assert.equal(missionCalls(hostId,'cancel').length,n+1);
  assert.equal(fh.env.redirect,undefined);assert.equal(fg.env.redirect,undefined);assert.equal(fh.env.sessionStorage.getItem('unrelated-story-fixture'),'preserve');assert.equal(fg.env.sessionStorage.getItem('unrelated-story-fixture'),'preserve');
  observed.outdoorControl={replayedInSameRoom:true,newRun:true,cleanProgress:true,hudCancelSent:true,bothObserveEnded:true,neitherReturnedToLauncher:true,sentinelStorageUnchanged:true};
  // Independently isolate the second gate: confirmation queued while on foot,
  // movement mode changes before the throttled dispatch. Use the captured real
  // mission shape, deterministic monotonic clock and actual mission controller.
  let tick=0,key=0,position={x:-1197,z:4358,yaw:0},jobs=new Map(),actions=[];
  const schedule=(f,ms)=>{jobs.set(++key,{at:tick+ms,f});return key;};
  const advance=async ms=>{const end=tick+ms;for(;;){const j=[...jobs].filter(([,x])=>x.at<=end).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!j)break;jobs.delete(j[0]);tick=j[1].at;j[1].f();await Promise.resolve();await Promise.resolve();}tick=end;await Promise.resolve();await Promise.resolve();};
  const m=createMzanziMission({client:{rpc:async(_,p)=>{actions.push(p.p_action);return {data:before};}},sessionId:sid,userId:hostId,hostId,city,build,sample:()=>position,acknowledged:()=>position,canInteract:()=>true,now:()=>tick,schedule,cancel:k=>jobs.delete(k)});
  try{m.start();await advance(0);assert.equal(m.act('cancel'),true);assert.equal(m.view().busy,true);
    position=null;await advance(1000);assert.deepEqual(actions,['state','state']);assert.equal(m.view().active,true);assert.match(m.view().message,/moved away/);
    observed.queuedMovement={acceptedBeforeTransition:true,queuedBusy:true,hiddenBeforeDispatch:true,actions,stillActive:true,notice:m.view().message};
  }finally{m.stop();}
  observed.result='REPRODUCED: hidden host sees an enabled, apparently confirmed End run action, but no cancellation RPC is sent. The actual server accepts the same authorized host cancellation while hidden.';
  console.log(JSON.stringify(observed,null,2));
}finally{a?.destroy();b?.destroy();await pipe;await db.close();}
