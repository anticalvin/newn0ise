import test from 'node:test';import assert from 'node:assert/strict';
import {HotCalls,gap,FIRST_OPTIONAL_CALL} from '../projects/templates/open-world/hotcalls.js';
function fixture(){
 const record={completed:0},phone={calls:0,offers:[],resolved:[],incoming(name,o){this.calls++;this.offers.push(o);return !this.busy;},resolveOffer(q,kind){this.resolved.push([q,kind]);}};
 const w={ready:true,inTown:true,walker:{x:0,z:0},a:{phone},play:{record,panel:null},life:{start(q){this.quest={q};this.started=q;return true;}}};w.life.w=w;
 const h=new HotCalls(w.life);
 return {w,h,phone,record};
}
test('ordinary and streak optional waits are doubled without changing random distribution',()=>{
 for(const r of [0,.25,.5,.75,1]){assert.equal(gap(0,r),2*(80+r*90));assert.equal(gap(1,r),2*(14+r*14));assert.equal(gap(6,r),gap(1,r));}
 assert.equal(FIRST_OPTIONAL_CALL,2*55);
});
test('real scheduler waits through 110 seconds of eligible play; no pending ring while unavailable, same 18-second response and 25-second decline cooldown',t=>{
 t.mock.method(Math,'random',()=>.5);const {w,h,phone}=fixture();
 w.home=true;h.update(120);assert.equal(h.next,110);assert.equal(phone.calls,0);
 w.home=false;for(let i=0;i<109;i++)h.update(1);assert.equal(phone.calls,0);h.update(1);assert.equal(phone.calls,1);assert.equal(h.left,18);
 h.update(17.5);assert.equal(phone.resolved.length,0);h.update(.5);
 assert.equal(phone.resolved.length,1);assert.equal(phone.resolved[0][1],'Missed');assert.equal(h.next,275);h.update(274);assert.equal(phone.calls,1);h.update(1);assert.equal(phone.calls,2);
 phone.offers.at(-1).decline(true);assert.equal(phone.resolved[1][1],'Declined');assert.equal(h.next,275);
});
test('accepting a call does not delay accepted objectives; successful streak reschedules only the next optional ring; a busy phone keeps its existing retry',t=>{
 t.mock.method(Math,'random',()=>.5);const {w,h,phone,record}=fixture();h.next=0;h.update(.1);const q=h.on;phone.offers[0].answer();assert.equal(w.life.started,q);assert.equal(h.stats.took,1);assert.equal(h.q,q);h.update(200);assert.equal(phone.calls,1);
 w.life.quest=null;record.completed++;h.update(.1);assert.equal(h.k,1);assert.ok(Math.abs(h.next-41.9)<1e-8);
 h.update(41.8);assert.equal(phone.calls,1);phone.busy=true;h.update(.11);assert.equal(phone.calls,2);assert.equal(h.on,null);assert.equal(h.next,8);
 phone.busy=false;h.update(7.9);assert.equal(phone.calls,2);h.update(.11);assert.equal(phone.calls,3);assert.equal(h.left,18);
});
