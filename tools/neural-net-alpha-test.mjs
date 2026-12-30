import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomBytes,createHash} from 'node:crypto';
import {network} from './neural-net-network-test.mjs';

test('closed alpha refuses strangers, one-use enrollment, owner-only revoke, contacts gated', {skip:!process.env.PGLITE},async()=>{
 const {db,beat}=await network();
 try{
  for(const f of ['20261230213000_neural_net_contacts.sql','20261230214000_neural_net_closed_alpha.sql'])await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
  const hash=x=>createHash('sha256').update(x).digest('hex'), code=()=>randomBytes(32).toString('base64url');
  const a={key:code(),tab:'a',name:'Alpha',s:'street'}, b={key:code(),tab:'b',name:'Beta',s:'street'}, c={key:code(),tab:'c',name:'Unknown',s:'street'};
  const first=code(),second=code(),expired=code();
  const issue=async(src,hours=24)=>db.query('select neural_private.alpha_issue($1,$2)',[hash(src),hours]);
  await issue(first);await issue(second);await issue(expired);
  await db.query("update neural_private.alpha_codes set expires=clock_timestamp()-interval '1 hour' where hash=decode($1,'hex')",[hash(expired)]);
  await db.exec('set role anon');
  const social=async(p)=>(await db.query('select public.neural_contacts($1::jsonb) r',[JSON.stringify(p)])).rows[0].r;
  for(const sql of ['select * from neural_private.alpha_codes','select * from neural_private.alpha_devices',"select neural_private.beat('{}')","select neural_private.contacts_call('{}')","select neural_private.alpha_issue('x',24)","select neural_private.alpha_revoke('abc')"])await assert.rejects(db.query(sql),/permission denied/);
  assert.deepEqual(await beat({peek:1}),{admission:'invite'});
  assert.deepEqual(await beat(a),{admission:'invite'});
  assert.deepEqual(await beat({...c,invite:expired}),{admission:'invite'});
  assert.deepEqual(await beat({...c,invite:code()}),{admission:'invite'});
  assert.deepEqual(await social(c),{available:false});
  assert.deepEqual(await beat({key:a.key,invite:first}),{admission:'accepted'});
  assert.deepEqual(await beat({key:c.key,invite:first}),{admission:'invite'});
  assert.deepEqual(await beat({key:b.key,invite:second}),{admission:'accepted'});
  const ar=await beat(a),br=await beat(b);assert.ok(ar.id&&br.id&&ar.id!==br.id);
  assert.equal((await beat(a)).roster.find(p=>p.id===br.id).name,'Beta');
  assert.equal((await social({...a,op:'request',id:br.id})).contacts[0].state,'outgoing');
  assert.equal((await social({...b,op:'accept',id:ar.id})).contacts[0].state,'friend');
  assert.deepEqual(await beat({...c,mark:null}),{admission:'invite'});
  await db.exec('reset role');
  assert.equal((await db.query('select count(*)::int n from neural_private.people')).rows[0].n,2);
  assert.equal((await db.query('select count(*)::int n from neural_private.alpha_codes where used is not null')).rows[0].n,2);
  assert.equal((await db.query('select neural_private.alpha_revoke($1) r',[br.id])).rows[0].r,true);
  await db.exec('set role authenticated');
  assert.deepEqual(await beat(b),{admission:'invite'});
  assert.deepEqual(await social(b),{available:false});
  const list=await social({...a,op:'list'});assert.equal(list.contacts[0].online,false);
  assert.ok(!(await beat({...a,mark:null})).roster.some(p=>p.id===br.id));
  assert.equal((await beat({...a,forget:1})).gone,true);
  assert.deepEqual(await beat(a),{admission:'invite'});
  await db.exec('reset role');
  const newCode=code();await issue(newCode);
  assert.deepEqual(await beat({key:b.key,invite:newCode}),{admission:'invite'});
 }finally{await db.close();}
});
