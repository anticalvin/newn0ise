// Uses the actual original shared-network migration + additive contacts migration.
// PGLITE=/some/folder node --test tools/neural-net-contacts-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { network } from './neural-net-network-test.mjs';

test('reciprocal contacts, in-world meetings, party privacy and persistence', { skip: process.env.PGLITE ? false : 'PGLITE is not set' }, async t => {
  const { db, beat } = await network();
  try {
    await db.exec(fs.readFileSync(new URL('../supabase/migrations/20261230213000_neural_net_contacts.sql', import.meta.url), 'utf8'));
    const social = async p => (await db.query('select public.neural_contacts($1::jsonb) r',[JSON.stringify(p)])).rows[0].r;
    const make = n => {
      const p = { key: n+'secret-secret-secret',tab:n,name:n,avatar:'casual',tint:'#c8342c',s:'street',x:0,y:0,z:27 };
      let since, mark;
      return { p, id:null, async go(o={}) { await db.exec('update neural_private.people set calls=12,talk=4'); const r = await beat({...p,since,mark,...o}); if(r.n!==undefined) since=r.n; if(r.mark) mark=r.mark; if(r.id)this.id=r.id; for(const k of ['s','x','y','z'])if(o[k]!==undefined)p[k]=o[k]; return r; },
        async contact(op='list',id, extra={}) { await db.exec('update neural_private.contact_limit set tokens=6'); return social({key:p.key,tab:p.tab,op,id,...extra}); } };
    };
    const A=make('Ines'), B=make('Moss'), C=make('Vera');
    await A.go(); await B.go(); await C.go();
    function state(r,id){return r.contacts?.find(c=>c.id===id)?.state;}
    await t.test('private data is not publicly readable and the same active secret+tab is required', async()=>{
      assert.equal((await social({key:A.p.key,tab:'different',op:'list'})).available,false);
      assert.equal((await social({key:C.p.key+'oops',tab:C.p.tab,op:'list'})).available,false);
      await assert.rejects(social({key:A.p.key,tab:A.p.tab,op:'garbage'}),/Bad call/);
      await db.exec('set role anon');
      for(const q of ['select * from neural_private.contacts','select * from neural_private.contact_limit',"select neural_private.contact_locks('1','2')","insert into neural_private.contacts(a,b,sender,state) values ('a','b','a','friend')"])await assert.rejects(db.query(q),/permission denied/);
      await assert.rejects(social({key:A.p.key,tab:A.p.tab,op:'list'}),/permission denied/);
      await db.exec('reset role');
      assert.equal((await social({key:A.p.key,tab:A.p.tab,op:'list'})).available,true);
    });
    await t.test('the shared line requires an actual same-place meeting to add a contact',async()=>{
      await B.go({s:'bar',x:0,z:0});
      assert.match((await A.contact('request',B.id)).note,/same place/);
      assert.equal((await A.contact()).contacts.length,0);
      await B.go({s:'street',x:1,z:27});
      assert.equal(state(await A.contact('request',B.id),B.id),'outgoing');
      assert.equal(state(await B.contact(),A.id),'incoming');
      assert.equal((await C.contact()).contacts.length,0);
      assert.equal(state(await A.contact('accept',B.id),B.id),'outgoing','sender cannot self-accept');
      assert.equal(state(await B.contact('request',A.id),A.id),'incoming','crossed request does not silently accept');
      assert.equal(state(await B.contact('accept',A.id),A.id),'friend');
      assert.equal(state(await A.contact(),B.id),'friend');
      assert.equal((await A.contact()).contacts[0].online,true);
    });
    await t.test('independent rejoin retains the mutual friendship; never publishes private location',async()=>{
      await B.go({s:'home:'+B.id,x:0,z:0});
      const c=(await A.contact()).contacts[0];
      assert.deepEqual(Object.keys(c).sort(),['avatar','id','name','online','state','tint']);
      assert.ok(!JSON.stringify(c).includes('home:'));
      assert.equal((await C.go({mark:null})).roster.find(p=>p.id===B.id).sector,undefined);
      const r=await A.go({s:'home:'+B.id,x:0,z:0}); assert.equal(r.locked,true,'friendship is not a door permission');
      await B.go({bye:1});
      assert.equal((await A.contact()).contacts[0].online,false);
      assert.equal((await B.contact()).available,false);
      B.p.tab='fresh-tab'; await B.go({s:'street',x:1,z:27});
      assert.equal(state(await B.contact(),A.id),'friend');
      assert.equal((await A.contact()).contacts[0].online,true);
    });
    await t.test('existing party consent, shared sector and speech still work',async()=>{
      await A.go({s:'street',x:0,z:27});
      await A.go({out:[{k:'ask',id:B.id}]});
      assert.ok((await B.go()).ev.some(e=>e.k==='ask'&&e.id===A.id));
      const b=await B.go({out:[{k:'yes',id:A.id}]}); assert.ok(b.party);
      const a=await A.go(); assert.equal(a.party,b.party);
      await A.go({s:'garden',x:0,z:0}); const moved=await B.go({mark:null}); assert.equal(moved.roster.find(p=>p.id===A.id).sector,'garden');
      await B.go({s:'garden',x:1,z:0});
      assert.ok((await A.go()).peers.some(p=>p[0]===B.id));
      await A.go({out:[{k:'say',text:'See you by the water'}]});
      assert.ok((await B.go()).ev.some(e=>e.k==='say'&&e.text==='See you by the water'));
      await B.go({out:[{k:'leave'}],s:'street',x:1,z:27});
      await A.go({out:[{k:'leave'}],s:'street',x:0,z:27});
    });
    await t.test('block severs both ends, unblocking does not resurrect; new friendship requires consent',async()=>{
      await A.go({out:[{k:'block',id:B.id}]});
      assert.equal(state(await A.contact(),B.id),undefined);
      assert.equal(state(await B.contact(),A.id),undefined);
      assert.equal(state(await B.contact('request',A.id),A.id),undefined);
      await A.go({out:[{k:'unblock',id:B.id}]});
      assert.equal(state(await A.contact(),B.id),undefined);
      assert.match((await B.contact('request',A.id)).note,/not available/);
      await db.exec("update neural_private.contacts set changed=clock_timestamp()-interval '2 hours'");
      assert.equal(state(await A.contact('request',B.id),B.id),'outgoing');
      assert.equal(state(await B.contact('accept',A.id),A.id),'friend');
      await B.contact('remove',A.id); assert.equal(state(await A.contact(),B.id),undefined);
    });
    await t.test('decline/cancel and expiry are independent of another visitor or duplicated replies',async()=>{
      assert.equal(state(await C.contact('request',A.id),A.id),'outgoing');
      assert.equal(state(await C.contact('decline',A.id),A.id),'outgoing');
      assert.equal(state(await A.contact('decline',C.id),C.id),undefined);
      assert.equal(state(await C.contact('accept',A.id),A.id),undefined);
      await db.exec("update neural_private.contacts set changed=clock_timestamp()-interval '2 hours'");
      await C.contact('request',A.id); assert.equal(state(await C.contact('cancel',A.id),A.id),undefined);
      assert.equal(state(await A.contact('accept',C.id),C.id),undefined);
      await db.exec("update neural_private.contacts set changed=clock_timestamp()-interval '2 hours'");
      await C.contact('request',A.id); await db.exec("update neural_private.contacts set changed=clock_timestamp()-interval '8 days'");
      assert.equal(state(await A.contact(),C.id),undefined);
      assert.equal(state(await A.contact('accept',C.id),C.id),undefined);
    });
    await t.test('call rate capped, nothing arbitrary can overwrite another relationship',async()=>{
      const p={key:A.p.key,tab:A.p.tab,op:'list'}; await db.exec('update neural_private.contact_limit set tokens=0,at=clock_timestamp()');
      assert.ok((await social(p)).wait>=3000);
      await assert.rejects(A.contact('request',A.id),/Bad contact/);
      await assert.rejects(A.contact('request',"<script>"),/Bad contact/);
    });
    await t.test('report and forget remove persistent relationship access',async()=>{
      await db.exec("update neural_private.contacts set changed=clock_timestamp()-interval '2 hours'");
      await A.contact('request',B.id); await B.contact('accept',A.id);
      assert.equal(state(await A.contact(),B.id),'friend');
      await B.go({out:[{k:'report',id:A.id,why:'fixture'}]});
      assert.equal(state(await A.contact(),B.id),undefined);
      await A.go({forget:1}); assert.equal((await db.query('select count(*)::int n from neural_private.contacts where a=$1 or b=$1',[A.id])).rows[0].n,0);
    });
  } finally { await db.close(); }
});
