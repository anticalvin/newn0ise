// Disposable, in-memory Postgres fixture. No network, Supabase credentials or product writes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||'.');
const pglite=process.argv[3]||process.env.PGLITE_MODULE||'@electric-sql/pglite';
const {PGlite}=await import(pglite.startsWith('.')||pglite.startsWith('/')?pathToFileURL(path.resolve(pglite)).href:pglite);
const {createLobbyApi}=await import(pathToFileURL(path.join(root,'ui/mzanzi-online.js')));
const {beginPresence}=await import(pathToFileURL(path.join(root,'ui/mzanzi-online-session.js')));
const db=new PGlite();
const facts={fixture:'private synthetic accounts; disposable Postgres, actual launcher transport and RPC migration source'};
const OLD='73ed13905f',NEW='9fb1e20c7b';
const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002';
const buildSelection={city:'cape-town',name:'Host fixture',character:{kind:'sienna'}};
const guestSelection={...buildSelection,name:'Guest fixture',character:{kind:'male'}};
const signatures={mzanzi_host:['p_name','p_city','p_character'],mzanzi_join:['p_code','p_name','p_character'],mzanzi_lobby:['p_session'],mzanzi_heartbeat:['p_session'],mzanzi_leave:['p_session'],mzanzi_presence:['p_session','p_seq','p_x','p_z','p_yaw','p_build','p_visible'],mzanzi_mission:['p_session','p_build','p_action','p_run','p_revision','p_kind']};
function client(uid){return {async rpc(name,params){
  assert.ok(Object.hasOwn(signatures,name));
  await db.exec('set role authenticated');
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:uid,role:'authenticated'})]);
  try{
    const keys=signatures[name],args=keys.map(k=>k==='p_character'?JSON.stringify(params[k]):params[k]??null);
    const res=await db.query('select public.'+name+'('+keys.map((_,i)=>'$'+(i+1)).join(',')+') as result',args);
    return {data:res.rows[0].result,error:null};
  }catch(e){return {data:null,error:{code:e.code,message:e.message}}}
  finally{await db.exec('reset role');}
}}}
const host=client(a),guest=client(b),ha=createLobbyApi(host),ga=createLobbyApi(guest);
const rp=(c,sid,build,action,run=null,revision=null,kind=null)=>c.rpc('mzanzi_mission',{p_session:sid,p_build:build,p_action:action,p_run:run,p_revision:revision,p_kind:kind});
const pres=(c,sid,build,seq)=>c.rpc('mzanzi_presence',{p_session:sid,p_build:build,p_seq:seq,p_x:-1197,p_z:4358,p_yaw:0,p_visible:true});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
    insert into auth.users values ('${a}'),('${b}');`);
  for(const f of ['20261226184135_mzanzi_private_sessions.sql','20261226184616_mzanzi_lobby_minimize_character_data.sql','20261226185208_mzanzi_private_presence_preview.sql','20261227223115_mzanzi_private_missions.sql']){
    await db.exec(await fs.readFile(path.join(root,'supabase/migrations',f),'utf8'));
  }
  let lobby=await ha.host(buildSelection),sid=lobby.id,code=lobby.invite_code;
  assert.equal((await ga.join(code,guestSelection)).id,sid);
  let seqH=await beginPresence(host,{id:sid,build:OLD},()=>Date.now());
  let seqG=await beginPresence(guest,{id:sid,build:OLD},()=>Date.now());
  await wait(550);
  assert.ifError((await pres(host,sid,OLD,seqH+1)).error);
  assert.ifError((await pres(guest,sid,OLD,seqG+1)).error);
  const start=await rp(host,sid,OLD,'start',null,null,'market-run');
  assert.ifError(start.error);
  assert.equal(start.data.status,'active');
  assert.equal(start.data.roster.length,2);
  const checked=await rp(host,sid,OLD,'checkin',start.data.run,start.data.revision);
  assert.ifError(checked.error);
  assert.equal(checked.data.roster.filter(p=>p.checked).length,1);
  facts.beforeRelease={status:checked.data.status,stage:checked.data.stage,crew:checked.data.roster.length,confirmed:1};

  // Same accounts reconnect through actual launcher API after the next release.
  const rehost=await ha.host(buildSelection);
  const rejoin=await ga.join(code,guestSelection);
  assert.equal(rehost.id,sid);assert.equal(rehost.invite_code,code);
  assert.equal(rejoin.id,sid);
  facts.rejoinedExisting={sameRoom:true,sameInvite:true,roster:(await ha.lobby(sid)).members.length};
  facts.newReleaseFailures={};
  for(const [role,c] of [['host',host],['guest',guest]]){
    try {await beginPresence(c,{id:sid,build:NEW});assert.fail('updated client entered old room');}
    catch(e){assert.match(e.message,/Game versions differ/);facts.newReleaseFailures[role]=e.message;}
    const mission=await rp(c,sid,NEW,'state');assert.equal(mission.error?.code,'22023');
  }
  // The normal lobby refresh succeeds, so the error can be masked by the next heartbeat.
  await ha.heartbeat(sid);await ga.heartbeat(sid);
  assert.equal((await ha.lobby(sid)).id,sid);
  const existing=await rp(host,sid,OLD,'state');assert.ifError(existing.error);
  assert.equal(existing.data.run,start.data.run);assert.equal(existing.data.status,'active');
  assert.equal(existing.data.stage,1);assert.equal(existing.data.roster.filter(p=>p.checked).length,1);
  facts.heartbeatAfterMismatch={ok:true,roomStillOldBuild:true,oldRunUnchanged:true};
  assert.equal((await ha.host(buildSelection)).id,sid);

  // Safe existing recovery: only host explicitly leaves old room, all use fresh invite.
  await ha.leave(sid);
  await assert.rejects(()=>ga.lobby(sid),/no longer access/);
  const fresh=await ha.host(buildSelection);
  assert.notEqual(fresh.id,sid);assert.notEqual(fresh.invite_code,code);
  await assert.rejects(()=>ga.join(code,guestSelection));
  assert.equal((await ga.join(fresh.invite_code,guestSelection)).id,fresh.id);
  await beginPresence(host,{id:fresh.id,build:NEW});
  await beginPresence(guest,{id:fresh.id,build:NEW});
  const newmission=await rp(host,fresh.id,NEW,'state');
  assert.ifError(newmission.error);assert.equal(newmission.data.run,null);
  facts.existingRecovery={hostExplicitLeave:true,newRoom:true,newInvite:true,oldInviteRejected:true,bothNewBuildConfirmed:true,newMissionStateEmpty:true,oldMissionProgressNotCopied:true};
  facts.result='REPRODUCED: refreshing and rejoining preserves the old pin; the current actual recovery is explicit host leave and fresh lobby/invite.';
  console.log(JSON.stringify(facts,null,2));
}finally{await db.close();}
