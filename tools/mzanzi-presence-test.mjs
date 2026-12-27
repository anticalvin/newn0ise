import test from 'node:test';
import assert from 'node:assert/strict';
import {createMzanziPresence,presencePayload,projectPeer} from '../ui/mzanzi-presence.js';
const SID='12345678-1234-1234-1234-123456789abc',ME='f24c0bca-1234-1234-1234-123456789abc',PEER='e24c0bca-1234-1234-1234-123456789abc';
const stamp=1700000000000;
function timer() {
 let t=0,id=0;const jobs=new Map();
 return {now:()=>t,schedule:(fn,ms)=>{jobs.set(++id,{at:t+ms,fn});return id;},cancel:h=>jobs.delete(h),
 async advance(ms){const end=t+ms;while(true){const due=[...jobs.entries()].filter(([,j])=>j.at<=end).sort(([,a],[,b])=>a.at-b.at)[0];if(!due)break;jobs.delete(due[0]);t=due[1].at;due[1].fn();await Promise.resolve();await Promise.resolve();}t=end;await Promise.resolve();await Promise.resolve();},
 jobs};
}
const sample={x:1100.24,z:-202.26,yaw:Math.PI*3};
const peer=(seq=10,age=0)=>({user_id:PEER,display_name:'<b>Mpho</b>',x:500.5,z:-200.5,yaw:0,updated_at:stamp-age,seq,email:'must not leak'});
const res=arr=>({data:{server_time:stamp,peers:arr}});
function create(t,client,options={}) {return createMzanziPresence({client,sessionId:SID,userId:ME,build:'build-1',sample:()=>sample,wallTime:()=>stamp+t.now(),now:t.now,schedule:t.schedule,cancel:t.cancel,...options});}
test('quantized bounded position and strict session sequence',()=>{
 assert.deepEqual(presencePayload(SID,0,'abc-1',sample),{p_session:SID,p_seq:0,p_x:1100,p_z:-202.5,p_yaw:3.14,p_build:'abc-1',p_visible:true});
 assert.throws(()=>presencePayload(SID,0,'abc-1',{...sample,x:Infinity}));
 assert.throws(()=>presencePayload(SID,0,'abc-1',{...sample,z:1e10}));
 assert.throws(()=>presencePayload(SID,NaN,'abc-1',sample));
 assert.throws(()=>presencePayload('imposter',1,'abc-1',sample));
});
test('GPU-relative marker recomputed after viewer origin rebase',()=>{
 let a=projectPeer(peer(),{x:0,z:0}),b=projectPeer(peer(),{x:1000,z:-1000});
 assert.equal(a.localX,b.localX+1000);
 assert.equal(a.localZ,b.localZ-1000);
});
test('1Hz, own actor removed, stale malformed peer filtered and no arbitrary fields',async()=>{
 const t=timer(),calls=[];
 const c=create(t,{rpc:async (method,p)=>{calls.push([method,p]);return res([peer(12),{...peer(),user_id:ME},{...peer(),user_id:'not-id'},{...peer(11),updated_at:stamp-7000}]);}});
 c.start();await t.advance(0);assert.equal(calls.length,1);
 const [p]=c.getPeers({x:1000,z:0});
 assert.equal(p.localX,-499.5);assert.equal(p.display_name,'<b>Mpho</b>');assert.ok(!('email'in p));assert.equal(p.seq,12);
 await t.advance(999);assert.equal(calls.length,1);await t.advance(1);assert.equal(calls.length,2);
 assert.equal(calls[0][0],'mzanzi_presence');assert.ok(calls[1][1].p_seq>calls[0][1].p_seq);
 c.stop();assert.deepEqual(c.getPeers({x:0,z:0}),[]);await t.advance(3000);assert.equal(calls.length,2);
});
test('pause hides once at rate limit, resume reconnects, stop cancels', async()=>{
 const t=timer(),calls=[];
 const c=create(t,{rpc:async (_,p)=>{calls.push(p);return res([peer()]);}});
 c.start();await t.advance(0);assert.equal(calls.length,1);c.pause();assert.equal(c.state,'paused');assert.deepEqual(c.getPeers({x:0,z:0}),[]);
 await t.advance(999);assert.equal(calls.length,1);await t.advance(1);assert.equal(calls.length,2);assert.equal(calls[1].p_visible,false);
 await t.advance(2000);assert.equal(calls.length,2);c.start();await t.advance(0);assert.equal(calls.length,3);
 assert.equal(calls[2].p_visible,true);c.stop();await t.advance(3000);assert.equal(calls.length,3);
});
test('in-flight request never overlaps, stale disappears while hung; stop ignores late result', async()=>{
 const t=timer(),calls=[];let resolve;
 const c=create(t,{rpc:async (_,p)=>{calls.push(p);if(calls.length===1)return res([peer()]);return new Promise(r=>resolve=r);}});
 c.start();await t.advance(0);assert.equal(c.getPeers({x:0,z:0}).length,1);await t.advance(1000);assert.equal(calls.length,2);
 await t.advance(5000);assert.equal(calls.length,2);assert.deepEqual(c.getPeers({x:0,z:0}),[]);
 c.stop();resolve(res([peer(100)]));await t.advance(2000);assert.equal(calls.length,2);assert.deepEqual(c.getPeers({x:0,z:0}),[]);
});
test('stale/future peers, malformed response and inactive sampling are safe', async()=>{
 const t=timer(),calls=[],errors=[];
 let active=true,step=0;
 const c=create(t,{rpc:async (_,p)=>{calls.push(p);step++;return step===1?res([peer(1,4900),{...peer(),user_id:'ae24c0bc-1234-1234-1234-123456789abc',updated_at:stamp+700}]):{data:{server_time:'not-date',peers:[]}};}},{sample:()=>active?sample:null,onError:m=>errors.push(m)});
 c.start();await t.advance(0);assert.equal(c.getPeers({x:0,z:0}).length,1);await t.advance(100);assert.equal(c.getPeers({x:0,z:0}).length,0);
 await t.advance(900);assert.equal(errors.length,1);active=false;await t.advance(1000);assert.equal(calls.at(-1).p_visible,false);assert.equal(c.getPeers({x:0,z:0}).length,0);c.stop();
});
test('definitive server permission denial halts polling',async()=>{
 const t=timer(),calls=[],errors=[];
 const c=create(t,{rpc:async(_,p)=>{calls.push(p);return {error:{code:'42501'}};}},{onError:m=>errors.push(m)});
 c.start();await t.advance(0);assert.equal(c.state,'stopped');assert.equal(errors.length,1);await t.advance(10000);assert.equal(calls.length,1);
});

test('mission local acknowledgement is quantized, expires on send time and hides immediately',async()=>{
 const t=timer();let s=sample;const m=create(t,{rpc:async()=>res([])},{sample:()=>s});
 m.start();await t.advance(0);assert.deepEqual(m.getAcknowledged(),{x:1100,z:-202.5});
 s=null;await t.advance(1000);assert.equal(m.getAcknowledged(),null);
 s=sample;await t.advance(1000);assert.ok(m.getAcknowledged());
 m.pause();assert.equal(m.getAcknowledged(),null);m.stop();
 const t2=timer();let resolve;const slow=create(t2,{rpc:()=>new Promise(r=>resolve=r)});
 slow.start();await t2.advance(5000);resolve(res([]));await t2.advance(0);assert.equal(slow.getAcknowledged(),null);slow.stop();
});
