import test from 'node:test'; import assert from 'node:assert/strict';
import {PlaySession,playCommand} from '../src/core/playsession.js';
import {Session} from '../src/core/engine/session.js';
import {FixedStepper,FIXED} from '../src/core/engine/clock.js';
import {Economy} from '../src/core/economy.js';
globalThis.location={search:''};
function make(){
 const pos={x:4,y:1,z:7}, vel={x:0,y:0,z:0}, player={pos,vel,yaw:.3,state:'free',speed:0,onGround:true,respawn(x,z,yaw,y){Object.assign(pos,{x,y,z});this.yaw=yaw;}};
 const a={level:true,terrain:{preset:'blank'},mode:'edit',lv:{rt:null,checkPlay:()=>({ok:true})},ui:{modalOpen:()=>false},env:{p:{time:11},set(v){Object.assign(this.p,v);}},economy:new Economy(),player,cam:{target:{toArray:()=>[0,0,0],fromArray(){}},yaw:0,pitch:0,dist:5},
  input:{keys:new Set(['w']),clearEdges(){this.edge=false;},edge:true,canvas:{},pointers:new Map(),stick:[1,1],mv:{x:1,y:1,run:true},pad:{prev:{},held:{}}},
  entities:{serialize:()=>[{id:'crate'}],recs:new Map(),size:1},core:{hist:[],ptr:0,emit(){}},combat:{actors:[player]},setMode(m){if(m==='explore'){this.play.begin();this.mode=m;this.session.mode(m);this.lv.rt={rules:{snapshot:()=>[{mission:'one',title:'Test',status:'running',objectives:[],seconds:2}]}};}else{this.mode=m;this.session.mode(m);this.lv.rt=null;this.play.end();}}};
 a.session=new Session(a);a.session.mode('edit');a.session.setState('edit');a.play=new PlaySession(a);return a;
}
test('real session pause controls hold a single tick queue and own input until resume or stop',()=>{
 const a=make(),P=a.play,cmd=x=>playCommand(a,{}, {cmd:'play.'+x});
 assert.ok(cmd('start').ok); assert.equal(a.session.owner(),'play'); assert.ok(cmd('pause').ok);assert.equal(a.session.owner(),'playtest');assert.equal(a.session.state,'pause');
 assert.equal(a.input.keys.size,0);assert.equal(a.input.edge,false);assert.deepEqual(a.input.stick,[0,0]);
 assert.ok(cmd('step').ok);assert.equal(cmd('step').ok,false);assert.equal(P.consumeStep(),true);assert.equal(P.consumeStep(),false);
 let t=0;const stepper=new FixedStepper(()=>t++);stepper.advance(.006);const r=stepper.advance(FIXED);P.record(r.steps,0);
 assert.equal(t,1);assert.equal(cmd('inspect').ticks,1);assert.equal(cmd('inspect').seconds,FIXED);assert.equal(cmd('inspect').missions[0].title,'Test');
 assert.ok(cmd('resume').ok);assert.equal(a.session.owner(),'play');assert.ok(cmd('pause').ok);assert.ok(cmd('stop').ok);assert.equal(a.session.owner(),'editor');assert.equal(a.session.state,'edit');assert.equal(P.paused,false);assert.equal(P.pendingStep,false);
});
test('author snapshot returns pose, environment, economy and entity baseline after stop',()=>{
 const a=make(),P=a.play;P.control('start');const pose=P.snap.author.pose;const before=a.economy.toJSON();a.player.pos.x=200;a.player.yaw=2;a.env.p.time=16;a.economy.wallet.credit(200,'test');
 assert.deepEqual(P.snap.author.pose,pose);assert.equal(P.snap.author.env.time,11);assert.deepEqual(P.snap.author.economy,before);P.control('pause');P.control('stop');
 assert.equal(a.player.pos.x,4);assert.equal(a.player.yaw,.3);assert.equal(a.env.p.time,11);assert.deepEqual(a.economy.toJSON(),before);
});
test('unsupported hosts fail closed; a replaced runtime releases pause and timing settings restore',()=>{
 const a=make(),P=a.play;a.geo={active:true};assert.equal(P.control('start').ok,false);a.geo.active=false;P.control('start');
 P.measure(true);assert.equal(a.session.systems.measure,true);P.measure(false);assert.equal(a.session.systems.measure,false);
 P.control('pause');a.lv.rt=null;assert.equal(P.activePause(),false);assert.equal(a.session.owner(),'play');assert.equal(P.pendingStep,false);
});
test('local first person can use read-only diagnostics and return to editor without claiming exact stepping',()=>{
 const a=make(),P=a.play;P.control('start');a.shooter={active:true};
 assert.equal(P.inspect().available,true);assert.equal(P.inspect().supported,false);
 assert.equal(P.control('pause').ok,false);assert.equal(P.control('step').ok,false);P.record(3,0);assert.equal(P.inspect().ticks,3);assert.ok(P.control('stop').ok);
});
