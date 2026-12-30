import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {randomUUID,randomBytes,createHash} from 'node:crypto';import {network} from './neural-net-network-test.mjs';
test('friend mail: reciprocal consent, offline delivery, independent auth, limits, block and forget',{skip:!process.env.PGLITE},async()=>{
 const {db,beat}=await network();
 try{
 await db.exec("create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select '{}'::jsonb$$;grant usage on schema auth to authenticated,anon;");
 for(const f of ['20261226184135_mzanzi_private_sessions.sql','20261226184616_mzanzi_lobby_minimize_character_data.sql','20261230213000_neural_net_contacts.sql','20261230214000_neural_net_closed_alpha.sql','20261230215000_neural_net_activities.sql','20261230220000_neural_net_party_messages.sql','20261230221000_neural_net_account_identity.sql','20261230222000_neural_net_nearby_contacts.sql','20261230224000_n0ise_shared_usernames.sql','20261230224100_n0ise_official_username_reservations.sql','20261230225000_neural_net_friend_messages.sql'])await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 const U=randomUUID(),V=randomUUID();await db.query('insert into auth.users values($1),($2)',[U,V]);const code=()=>randomBytes(32).toString('base64url'),issue=async()=>{const c=code();await db.query('select neural_private.alpha_issue($1,24)',[createHash('sha256').update(c).digest('hex')]);return c;};
 const ca=await issue(),cb=await issue(),cg=await issue();
 const a={account:true,tab:'a',name:'Aster',s:'street',x:0,z:27},b={account:true,tab:'b',name:'Birch',s:'street',x:0,z:27},g={key:code(),tab:'g',name:'Guest',s:'street',x:0,z:27};
 const as=async uid=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid||'']);await db.exec('set role '+(uid?'authenticated':'anon'));};
 const mail=async p=>(await db.query('select public.neural_friend_messages($1::jsonb) r',[JSON.stringify(p)])).rows[0].r;
 const contact=async p=>(await db.query('select public.neural_contacts($1::jsonb) r',[JSON.stringify(p)])).rows[0].r;
 const reset=async(uid)=>{await db.exec('reset role;update neural_private.friend_message_limits set tokens=8;update neural_private.contact_limit set tokens=6;update neural_private.people set calls=12,talk=4;');await as(uid);};
 const nonce=()=>randomUUID().replaceAll('-','');
 await as(U);await beat({...a,invite:ca});const ar=await beat(a);await as(V);await beat({...b,invite:cb});const br=await beat(b);await as(null);await beat({...g,invite:cg});const gr=await beat(g);
 await as(U);assert.deepEqual(await mail({...a,id:br.id,op:'list'}),{available:false});await contact({...a,op:'request',id:br.id});assert.deepEqual(await mail({...a,id:br.id,op:'send',text:'not consented',nonce:nonce()}),{available:false});await as(V);assert.deepEqual(await mail({...b,id:ar.id}),{available:false});assert.equal((await contact({...b,op:'accept',id:ar.id})).contacts[0].state,'friend');
 for(const q of ['select * from neural_private.friend_messages','select * from neural_private.friend_message_limits',"select neural_private.friend_message_call('{}')"])await assert.rejects(db.query(q),/permission denied/);
 await beat({...b,bye:1});
 await reset(U);let before=await mail({...a,id:br.id});assert.equal(before.available,true);assert.deepEqual(before.messages,[]);
 const n=nonce();const sent=await mail({...a,id:br.id,op:'send',text:'Meet at the garden later',nonce:n});assert.equal(sent.note,'Message saved.');assert.equal(sent.messages[0].mine,true);
 const replay=await mail({...a,id:br.id,op:'send',text:'Duplicate!',nonce:n});assert.equal(replay.messages.length,1);assert.equal(replay.messages[0].text,'Meet at the garden later');
 await as(null);assert.deepEqual(await mail({...a,id:br.id}),{available:false});assert.deepEqual(await mail({...g,id:ar.id}),{available:false});
 await reset(V);b.tab='return-browser';await beat(b);const received=await mail({...b,id:ar.id});assert.equal(received.messages[0].mine,false);assert.equal(received.messages[0].text,sent.messages[0].text);
 assert.deepEqual(Object.keys(received.messages[0]).sort(),['id','mine','sent','text']);assert.equal((await mail({...b,id:ar.id,op:'delete',message:received.messages[0].id})).messages.length,1);assert.deepEqual(await mail({...b,tab:'wrong',id:ar.id}),{available:false});
 // Party and sector changes do not convert direct private messages to public speech.
 await beat({...b,s:'garden',out:[{k:'leave'}],since:0});assert.ok((await mail({...b,id:ar.id})).messages.length);assert.ok(!(await beat({...b,since:0})).ev.some(x=>x.text===sent.messages[0].text));
 await reset(U);assert.equal((await mail({...a,id:br.id,op:'delete',message:sent.messages[0].id})).messages.length,0);
 await mail({...a,id:br.id,op:'send',text:'one',nonce:nonce()});
 await db.exec('reset role');await db.exec("update neural_private.friend_messages set sent=clock_timestamp()-interval '8 days'");await as(U);assert.deepEqual((await mail({...a,id:br.id})).messages,[]);
 await reset(U);for(let i=0;i<4;i++)assert.equal((await mail({...a,id:br.id,op:'send',text:'Bounded '+i,nonce:nonce()})).note,'Message saved.');assert.match((await mail({...a,id:br.id,op:'send',text:'too fast',nonce:nonce()})).note,/Slow down/);
 await db.exec('reset role');await db.query("insert into neural_private.friend_messages(a,b,sender,nonce,body,sent) select a,b,$1,md5(i::text),'bounded history',clock_timestamp()-interval '1 minute' from neural_private.contacts cross join generate_series(1,55)i where a=least($1,$2) and b=greatest($1,$2)",[ar.id,br.id]);await as(U);assert.equal((await mail({...a,id:br.id})).messages.length,50);
 await reset(V);await beat({...b,out:[{k:'block',id:ar.id}]});await as(U);assert.deepEqual(await mail({...a,id:br.id}),{available:false});await db.exec('reset role');assert.equal((await db.query('select count(*)::int n from neural_private.friend_messages')).rows[0].n,0);
 // Separate guest and account can become real friends after a fresh meeting.
 await reset(U);await beat({...a,s:'street'});await contact({...a,op:'request',id:gr.id});await reset(null);assert.equal((await contact({...g,op:'accept',id:ar.id})).contacts.find(x=>x.id===ar.id).state,'friend');await mail({...g,id:ar.id,op:'send',text:'Guest hello',nonce:nonce()});await reset(U);assert.equal((await mail({...a,id:gr.id})).messages[0].text,'Guest hello');await contact({...a,op:'remove',id:gr.id});assert.deepEqual(await mail({...a,id:gr.id}),{available:false});
 await db.exec('reset role');assert.equal((await db.query('select count(*)::int n from neural_private.friend_messages')).rows[0].n,0);
 // A fresh accepted friendship after cooldown starts with no previous history;
 // forgetting the device identity deletes the newly saved conversation too.
 await db.query("update neural_private.contacts set changed=clock_timestamp()-interval '2 hours' where a=least($1,$2) and b=greatest($1,$2)",[ar.id,gr.id]);
 await reset(U);await beat({...a,s:'street'});await contact({...a,op:'request',id:gr.id});
 await reset(null);await beat(g);await contact({...g,op:'accept',id:ar.id});
 assert.deepEqual((await mail({...g,id:ar.id})).messages,[]);await mail({...g,id:ar.id,op:'send',text:'Forgotten conversation',nonce:nonce()});await beat({...g,forget:1});await reset(U);assert.deepEqual(await mail({...a,id:gr.id}),{available:false});
 await db.exec('reset role');assert.equal((await db.query('select count(*)::int n from neural_private.friend_messages')).rows[0].n,0);
 console.log('offline message, untrusted auth/peer denial, own-only delete, replay, history/expiry/rate, party separation, block and friend removal verified');
 }finally{await db.close();}
});
