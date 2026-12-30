import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomBytes,createHash} from 'node:crypto';
import {network} from './neural-net-network-test.mjs';
import {SURVEY,Activities,validActivity} from '../projects/templates/neural-net/activities.js';
test('admitted independent visitors complete the same persistent activity',{skip:!process.env.PGLITE},async()=>{
 const {db,beat}=await network();
 try{
  for(const f of ['20261230213000_neural_net_contacts.sql','20261230214000_neural_net_closed_alpha.sql','20261230215000_neural_net_activities.sql'])await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
  const code=()=>randomBytes(32).toString('base64url'), hash=x=>createHash('sha256').update(x).digest('hex');
  const A={key:code(),tab:'a',name:'Alpha',s:'street',x:-1.2,z:27},B={key:code(),tab:'b',name:'Beta',s:'street',x:-1.2,z:27},C={key:code(),tab:'c',name:'Third',s:'street',x:-1.2,z:27},U={key:code(),tab:'u',name:'Unknown',s:'street'};
  const rpc=async(p,op='list',extra={})=>(await db.query('select public.neural_activity($1::jsonb) r',[JSON.stringify({key:p.key,tab:p.tab,op,...extra})])).rows[0].r;
  const refresh=async p=>{await db.exec('reset role');await db.query("update neural_private.activity_limits set tokens=8,at=clock_timestamp() where who=$1",[p.id]);await db.exec('set role anon');};
  const ask=async(p,op='list',extra={})=>{await refresh(p);return rpc(p,op,extra);};
  const move=async(p,x,z,sector='street')=>{
   // Disposable fixture only: set the persisted presence flag and position,
   // so the actual RPC proximity check can be exercised without teleporting a live client.
   await db.exec('reset role');await db.query('update neural_private.people set x=$1,z=$2,sector=$3,seen=clock_timestamp() where id=$4',[x,z,sector,p.id]);await db.exec('set role anon');
  };
  for(const p of [A,B,C]) { const c=code();await db.query('select neural_private.alpha_issue($1)',[hash(c)]);assert.deepEqual(await beat({key:p.key,invite:c}),{admission:'accepted'});p.id=(await beat(p)).id; }
  await db.exec('set role anon');
  assert.deepEqual(await rpc(U),{available:false});
  assert.deepEqual(await rpc({...A,tab:'wrong'}),{available:false});
  for (const sql of ['select * from neural_private.activity_runs','select * from neural_private.activity_points',"select neural_private.activity_call('{}')"])await assert.rejects(db.query(sql),/permission denied/);
  const first=await ask(A,'invite',{peer:B.id}); assert.equal(first.activity.phase,'invited');const run=first.activity.id;
  assert.equal((await ask(C)).activity,null);
  assert.equal((await ask(C,'invite',{peer:B.id})).activity,null);
  assert.equal((await ask(C,'accept',{run})).activity,null);
  assert.equal((await ask(A,'accept',{run})).activity.phase,'invited');
  assert.equal((await ask(B)).activity.mine,false);
  assert.equal((await ask(B,'accept',{run})).activity.phase,'lobby');
  assert.equal((await ask(A,'start',{run})).activity.phase,'lobby');
  assert.equal((await ask(A,'ready',{run})).activity.ready,true);
  assert.equal((await ask(B,'ready',{run})).activity.ready,true);
  assert.equal((await ask(B,'start',{run})).activity.phase,'lobby');
  assert.equal((await ask(A,'start',{run})).activity.phase,'running');
  assert.equal((await ask(A,'check',{run,step:2})).activity.steps,0);
  await move(A,0,0); assert.equal((await ask(A,'check',{run,step:1})).activity.steps,0);
  await move(A,SURVEY[0].x,SURVEY[0].z,'bar'); assert.equal((await ask(A,'check',{run,step:1})).activity.steps,0);
  for(let i=0;i<3;i++){const point=SURVEY[i];await move(A,point.x,point.z);const r=await ask(A,'check',{run,step:i+1});assert.equal(r.activity.steps,i+1);assert.equal((await ask(A,'check',{run,step:i+1})).activity.steps,i+1);}
  assert.equal((await ask(B)).activity.peerSteps,3);
  assert.equal((await ask(A)).activity.phase,'running');
  // An independent request after reconnect resumes the same session. No locally
  // cached activity is needed; the stable device identity retrieves its run.
  assert.equal((await ask({...B})).activity.id,run);
  for(let i=0;i<3;i++){const point=SURVEY[i];await move(B,point.x,point.z);assert.equal((await ask(B,'check',{run,step:i+1})).activity.steps,i+1);}
  assert.equal((await ask(A)).activity.phase,'complete');assert.equal((await ask(B)).activity.phase,'complete');
  assert.equal((await ask(C)).activity,null);
  await db.exec('reset role');
  assert.deepEqual((await db.query('select x,z from neural_private.activity_points order by step')).rows,SURVEY.map(p=>({x:p.x,z:p.z})));
  assert.equal((await db.query('select sum(coins)::int n from neural_private.people')).rows[0].n,0);
  await db.exec('set role anon');
  await move(A,-1.2,27);await move(B,-1.2,27);const again=(await ask(A,'invite',{peer:B.id})).activity;
  assert.equal(again.phase,'invited');
  await db.exec('reset role');await db.query('insert into neural_private.blocks(by,about) values($1,$2)',[B.id,A.id]);await db.exec('set role anon');
  assert.equal((await ask(A)).activity,null);assert.equal((await ask(B)).activity,null);
 }finally{await db.close();}
});
test('client truthfully rejects invalid activity and reconciles a lost response',async()=>{
 const key='longdevicekey000',id='123456abcdef',r={id:'1',kind:'sulphur-survey-v1',phase:'running',mine:true,peer:id,peerName:'Beta',ready:true,peerReady:true,steps:0,peerSteps:0};
 assert.equal(validActivity({...r,steps:4}),undefined);
 const line={live:true,net:{url:'https://example.invalid/rest/v1/rpc/neural_beat',key:'public'},me:{key,tab:'a'},q:[]};
 let fail=false,called=0;
 const c=new Activities(line,{fetch:async()=>{called++;if(fail)throw Error('lost');return{ok:true,json:async()=>({available:true,activity:r})};}});
 assert.equal(await c.call('list'),true);assert.equal(c.record.phase,'running');
 fail=true;assert.equal(await c.call('check'),false);assert.equal(c.record,null);assert.equal(c.state,'offline');assert.equal(called,2);
 fail=false;assert.equal(await c.call('list'),true);assert.equal(c.record.steps,0);c.close();
});
