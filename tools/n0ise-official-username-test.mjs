import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {randomUUID} from 'node:crypto';import {network} from './neural-net-network-test.mjs';
test('official credit handles reserved to an operator-bound account only',{skip:!process.env.PGLITE},async()=>{
 const {db}=await network();
 try{
 await db.exec("create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated,anon;");
 for(const f of ['20261226184135_mzanzi_private_sessions.sql','20261226184616_mzanzi_lobby_minimize_character_data.sql','20261230213000_neural_net_contacts.sql','20261230214000_neural_net_closed_alpha.sql','20261230215000_neural_net_activities.sql','20261230220000_neural_net_party_messages.sql','20261230221000_neural_net_account_identity.sql','20261230224000_n0ise_shared_usernames.sql','20261230224100_n0ise_official_username_reservations.sql'])await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 const owner=randomUUID(),other=randomUUID();await db.query('insert into auth.users values($1),($2)',[owner,other]);
 const as=async u=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[u||'']);await db.exec('set role '+(u?'authenticated':'anon'));};
 const claim=async(n,u)=> (await db.query('select public.n0ise_profile_set($1,$2) r',[n,u])).rows[0].r;
 await as(other);assert.deepEqual(await claim('AntiCalvin',other),{error:'reserved'});assert.deepEqual(await claim('CALVIN',other),{error:'reserved'});
 assert.deepEqual(await claim('Ordinary_1',other),{username:'Ordinary_1'});
 await assert.rejects(db.query('select neural_private.account_payload($1)',[JSON.stringify({account:true})]),/permission denied/);
 await assert.rejects(db.query('select n0ise_private.bind_reserved_username($1,$2)',['anticalvin',other]),/permission denied/);
 await assert.rejects(db.query('select * from n0ise_private.reserved_usernames'),/permission denied/);
 await db.exec('reset role');await db.query('select n0ise_private.bind_reserved_username($1,$2)',['anticalvin',owner]);await db.query('select n0ise_private.bind_reserved_username($1,$2)',['calvin',owner]);
 await as(other);assert.deepEqual(await claim('anticalvin',other),{error:'reserved'});
 await as(owner);assert.deepEqual(await claim('AntiCalvin',owner),{username:'AntiCalvin'});assert.deepEqual(await claim('Calvin',owner),{username:'Calvin'});
 await db.exec('reset role');await assert.rejects(db.query('select n0ise_private.bind_reserved_username($1,$2)',['calvin',other]),/already bound/);
 await db.query('delete from auth.users where id=$1',[owner]);assert.equal((await db.query("select account from n0ise_private.reserved_usernames where canonical='calvin'")).rows[0].account,null);
 await as(other);assert.deepEqual(await claim('calvin',other),{error:'reserved'});assert.deepEqual(await claim('Other_2',other),{username:'Other_2'});
 console.log('official aliases unavailable until binding, owner-only claim, rebind rejected, deletion preserves reservation, ordinary username unchanged');
 }finally{await db.close();}
});
