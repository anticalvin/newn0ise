import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {randomBytes,createHash,randomUUID} from 'node:crypto';import {network} from './neural-net-network-test.mjs';
const code=()=>randomBytes(32).toString('base64url'), hash=x=>createHash('sha256').update(x).digest('hex');
test('account identity, closed invitation gate, private party membership and block', {skip:!process.env.PGLITE},async()=>{
 const {db,beat}=await network();
 try{
 await db.exec("create schema auth;create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;");
 for(const f of ['20261230213000_neural_net_contacts.sql','20261230214000_neural_net_closed_alpha.sql','20261230215000_neural_net_activities.sql','20261230220000_neural_net_party_messages.sql','20261230221000_neural_net_account_identity.sql','20261230222000_neural_net_nearby_contacts.sql']) await db.exec(fs.readFileSync(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 const ua=randomUUID(),ub=randomUUID(),uother=randomUUID();await db.query('insert into auth.users values($1),($2),($3)',[ua,ub,uother]);
 const issue=async()=>{const c=code();await db.query('select neural_private.alpha_issue($1,24)',[hash(c)]);return c};
 const ca=await issue(),cb=await issue(),cg=await issue(),cd=await issue();
 const a={account:true,tab:'a',name:'Aster',s:'street'}, b={account:true,tab:'b',name:'Birch',s:'street'},g={key:code(),tab:'g',name:'Guest',s:'street'},d={key:code(),tab:'d',name:'Else',s:'street'};
 const as=async(uid)=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid||'']);await db.exec('set role '+(uid?'authenticated':'anon'));};
 const rpc=async(fn,p)=>(await db.query('select public.'+fn+'($1::jsonb) r',[JSON.stringify(p)])).rows[0].r;
 const party=p=>rpc('neural_party_messages',p), social=p=>rpc('neural_contacts',p), activity=p=>rpc('neural_activity',p);
 await as(null);assert.deepEqual(await beat({...a,invite:ca}),{admission:'invite'});assert.deepEqual(await beat({...g,invite:cg}),{admission:'accepted'});const gr=await beat(g);assert.ok(gr.id);
 await as(ua);assert.deepEqual(await beat(a),{admission:'invite'});assert.deepEqual(await beat({...a,invite:ca}),{admission:'accepted'});let ar=await beat(a);assert.ok(ar.id&&ar.id!==gr.id);
 await as(ub);assert.deepEqual(await beat({...b,invite:cb}),{admission:'accepted'});const br=await beat(b);assert.ok(br.id&&br.id!==ar.id);
 await as(uother);assert.deepEqual(await beat({...a,account_id:ua,key:g.key}),{admission:'invite'});assert.deepEqual(await social(a),{available:false});assert.deepEqual(await activity({...a,op:'list'}),{available:false});
 for(const q of ['select * from neural_private.account_principals',"select public.neural_device_beat('{}')","select public.neural_device_party_messages('{}')","select public.neural_device_activity('{}')","select neural_private.account_payload('{}',true)"])await assert.rejects(db.query(q),/permission denied/);
 await as(ua);assert.equal((await beat({...a,key:g.key})).id,ar.id,'account identity ignores supplied device key');assert.deepEqual(await activity({...a,op:'list'}),{available:true,activity:null,note:null});await beat({...a,x:7,z:-32});const far=await social({...a,op:'request',id:br.id});assert.match(far.note,/within 12 m/);await beat({...a,x:0,z:0});await social({...a,op:'request',id:br.id});
 await as(ub);assert.equal((await social({...b,op:'accept',id:ar.id})).contacts[0].state,'friend');
 // cross-device reconnect after clean bye, no account token/uid in returned data
 await beat({...b,home:{things:[{thing:'test'}]},open:true});await beat({...b,bye:1});b.tab='second-browser';const rejoined=await beat({...b,ownHome:true,home:{things:[]},open:false});assert.equal(rejoined.id,br.id);assert.deepEqual(rejoined.ownHome.things,[{thing:'test'}]);assert.equal(rejoined.ownHome.open,true);assert.equal((await social({...b,op:'list'})).contacts[0].id,ar.id);
 await as(ua);await beat({...a,out:[{k:'ask',id:br.id}]});
 await as(ub);let rr=await beat({...b,out:[{k:'yes',id:ar.id}]});const pid=rr.party;assert.ok(pid);
 await as(ua);assert.equal((await beat(a)).party,pid);let pa=await party(a);assert.equal(pa.party,pid);
 const draft={...a,party:pid,cursor:pa.cursor,nonce:'ab'.repeat(16),message:'PRIVATE-PARTY-TEST'};
 pa=await party(draft);assert.equal(pa.messages[0].text,draft.message);
 await as(null);assert.deepEqual((await party({...g,party:pid,cursor:0})).messages,[]);await beat({...d,invite:cd});await beat(d);assert.deepEqual((await party({...d,party:pid,cursor:0})).messages,[]);
 await as(ub);rr=await party({...b,party:pid,cursor:0});assert.equal(rr.messages[0].text,draft.message);
 assert.ok(!(await beat({...b,mark:null,n:0,since:0})).ev.some(e=>e.text===draft.message));
 await as(ua);await beat({...a,out:[{k:'ask',id:gr.id}]});await as(null);await beat({...g,out:[{k:'yes',id:ar.id}]});
 assert.deepEqual((await party({...g,party:pid,cursor:0})).messages,[],'new party member cannot read before they joined');
 await as(ua);await beat({...a,out:[{k:'block',id:br.id}]});await as(ub);assert.deepEqual((await party({...b,party:pid,cursor:0})).messages,[]);
 await beat({...b,out:[{k:'leave'}]});assert.deepEqual((await party({...b,party:pid,cursor:0})).messages,[]);
 await as(null);assert.deepEqual(await party({...a,party:pid,cursor:0}),{available:false});
 await db.exec('reset role');const count=(await db.query('select count(*)::int n from neural_private.account_principals')).rows[0].n;assert.equal(count,2);
 }finally{await db.close()}
});
