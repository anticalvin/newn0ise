import test from 'node:test';
import assert from 'node:assert/strict';
import {missionState,createMzanziMission} from '../ui/mzanzi-mission.js';
const sessionId='00000000-0000-4000-8000-000000000001',hostId='00000000-0000-4000-8000-000000000002',guest='00000000-0000-4000-8000-000000000003',late='00000000-0000-4000-8000-000000000004',run='00000000-0000-4000-8000-000000000005';
const objective={label:'Rally the crew',x:-1197,z:4358,radius:20};
const state=(q={})=>({run,host_id:hostId,kind:'market-run',stage:1,stages:3,revision:1,status:'active',objective,roster:[{user_id:hostId,display_name:'Host',checked:false},{user_id:guest,display_name:'<b>Friend</b>',checked:false}],...q});
function timer(){
 let t=0,n=0;const jobs=new Map();
 return {now:()=>t,schedule:(fn,ms)=>{jobs.set(++n,{at:t+ms,fn});return n;},cancel:h=>jobs.delete(h),
 async advance(ms){const end=t+ms;while(true){const j=[...jobs].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!j)break;jobs.delete(j[0]);t=j[1].at;j[1].fn();await Promise.resolve();await Promise.resolve();}t=end;await Promise.resolve();await Promise.resolve();}};
}
function fixture({userId=hostId,initial={run:null},rpc}={}){
 const time=timer(),calls=[],f={current:{...objective},ack:{...objective},teammates:1,ready:true,response:initial,fatal:[]};
 f.m=createMzanziMission({sessionId,userId,hostId,city:'cape-town',build:'1234567890',
  client:{rpc:async(method,p)=>{assert.equal(method,'mzanzi_mission');calls.push(p);return rpc?rpc(p):{data:f.response};}},
  sample:()=>f.current,acknowledged:()=>f.ack,canInteract:()=>f.ready,readyPeers:()=>f.teammates,
  now:time.now,schedule:time.schedule,cancel:time.cancel,onFatal:m=>f.fatal.push(m)});
 return {...f, get current(){return f.current},set current(p){f.current=p},get ack(){return f.ack},set ack(p){f.ack=p},get response(){return f.response},set response(v){f.response=v},get ready(){return f.ready},set ready(v){f.ready=v},get teammates(){return f.teammates},set teammates(n){f.teammates=n},t:time,calls};
}
test('validate mission response, reject wrong host, bounds, duplicated roster and private extra fields',()=>{
 const s=missionState({...state(),private:'never'},'cape-town',hostId);
 assert.equal(s.private,undefined);assert.equal(s.roster[1].display_name,'<b>Friend</b>');
 assert.throws(()=>missionState(state({objective:{...objective,x:99999}}),'cape-town',hostId));
 assert.throws(()=>missionState(state({roster:[state().roster[0],state().roster[0]]}),'cape-town',hostId));
 assert.throws(()=>missionState(state({host_id:guest}),'cape-town',hostId));
 assert.throws(()=>missionState(state({status:'complete',objective:null}),'cape-town',hostId));
 assert.deepEqual(missionState({run:null},'cape-town',hostId),{run:null});
});
test('initial/repeat start tokens; no command on no other visible players or wrong member',async()=>{
 const f=fixture();f.teammates=0;f.m.start();await f.t.advance(0);assert.equal(f.m.primary(),false);
 f.teammates=1;assert.equal(f.m.primary(),true);assert.equal(f.m.primary(),false);
 f.response=state();await f.t.advance(1000);
 assert.deepEqual(f.calls[1],{p_session:sessionId,p_build:'1234567890',p_action:'start',p_run:null,p_revision:null,p_kind:'market-run'});
 f.response=state({status:'complete',stage:3,revision:4,objective:null});await f.t.advance(1000);
 assert.equal(f.m.primary(),true);await f.t.advance(1000);assert.equal(f.calls.at(-1).p_revision,4);assert.equal(f.calls.at(-1).p_run,run);f.m.stop();
 const g=fixture({userId:guest});g.m.start();await g.t.advance(0);assert.equal(g.m.primary(),false);g.m.stop();
});
test('check-in requires fresh acknowledged proximity and a distinct roster member; queued action cancelled when moving',async()=>{
 const f=fixture({userId:guest,initial:state()});f.ack=null;f.m.start();await f.t.advance(0);assert.equal(f.m.view().near,true);assert.equal(f.m.primary(),false);
 f.ack={...objective};assert.equal(f.m.primary(),true);f.current={x:objective.x+21,z:objective.z};await f.t.advance(1000);
 assert.equal(f.calls.at(-1).p_action,'state');
 f.current={...objective};f.ready=false;assert.equal(f.m.primary(),false);
 f.ready=true;assert.equal(f.m.primary(),true);await f.t.advance(1000);assert.equal(f.calls.at(-1).p_action,'checkin');assert.equal(f.calls.at(-1).p_run,run);assert.equal(f.calls.at(-1).p_revision,1);assert.equal(f.calls.at(-1).p_kind,null);f.m.stop();
 const l=fixture({userId:late,initial:state()});l.m.start();await l.t.advance(0);assert.equal(l.m.view().mine,undefined);assert.ok(l.m.target());assert.equal(l.m.primary(),false);assert.equal(l.m.act('cancel'),false);l.m.stop();
});
test('no overlapping requests, stale marker hides and late reply after pause cannot re-enable it',async()=>{
 let resolve;let count=0;const f=fixture({initial:state(),rpc:()=>++count===1?{data:state()}:new Promise(r=>resolve=r)});
 f.m.start();await f.t.advance(0);assert.ok(f.m.target());await f.t.advance(5000);assert.equal(count,2);assert.equal(f.m.target(),null);
 f.m.pause();resolve({data:state()});await f.t.advance(0);assert.equal(f.m.target(),null);
 f.m.start();await f.t.advance(1000);assert.equal(count,3);f.m.stop();resolve({data:state()});await f.t.advance(0);assert.equal(f.m.target(),null);
});
test('revoked access is terminal, roster-only error is not fatal, no raw internal error echoed',async()=>{
 const f=fixture({rpc:()=>({error:{code:'42501',message:'session revoked internal details'}})});f.m.start();await f.t.advance(0);assert.deepEqual(f.fatal,['Mission access ended. Rejoin the private game.']);assert.equal(f.m.target(),null);await f.t.advance(5000);assert.equal(f.calls.length,1);
 const g=fixture({rpc:()=>({error:{code:'42501',message:'mission roster only'}})});g.m.start();await g.t.advance(0);assert.equal(g.fatal.length,0);assert.match(g.m.view().message,/next one/);g.m.stop();
});
