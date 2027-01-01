import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMAT,newBout,canPlay,usePoint,sample,bell,advance,totals,decision,newTraining,scoreTraining,grade } from '../projects/templates/open-world/gym-session.js';
import {fresh,clean,train,settle,card} from '../projects/templates/open-world/body.js';
const tick=(s,n)=>{let event='';for(let i=0;i<n;i++){const e=advance(s,.05);if(e){event=e;break;}}return event;};
test('three rounds with unplayable breaks; only active time counts and rounds close exactly once',()=>{
 const s=newBout(); assert.equal(canPlay(s),false); assert.equal(usePoint(s),false); assert.equal(tick(s,1000),'bell');bell(s);
 for(let r=1;r<=FORMAT.rounds;r++){
   assert.equal(s.round,r);sample(s,1,1-r*.2);sample(s,1,1-r*.2);assert.deepEqual(s.hits,[1,0]);
   assert.equal(tick(s,1200),r===FORMAT.rounds?'decision':'rest');
   assert.equal(s.rounds.length,r);assert.equal(usePoint(s),false);
   if(r<FORMAT.rounds){assert.equal(tick(s,1000),'bell');bell(s);}
 }
 assert.deepEqual(totals(s),[30,27]);assert.equal(decision(s,.7,.3),true);assert.equal(advance(s,100),'');assert.equal(s.rounds.length,3);
});
test('energy use is fictional per committed game action; no spam or permanent exhaustion',()=>{
 const s=newBout(20,10), high=newBout(100,100);assert.ok(high.stamina>s.stamina);
 assert.equal(usePoint(s),false);bell(s);let n=0;while(usePoint(s))n++;assert.ok(n>0&&n<10);assert.equal(s.message,'Recover energy');
 tick(s,80);assert.ok(s.stamina>=12);assert.equal(usePoint(s),true);
 assert.equal(advance(s,NaN),'');const left=s.left;advance(s,-100);assert.equal(s.left,left);
 assert.equal(advance(s,Infinity),'');assert.equal(s.left,left);
});
test('decision uses scorecards, then existing health/hit tie breakers',()=>{
 const s=newBout();bell(s);sample(s,.7,1);assert.equal(tick(s,1000),'rest');assert.deepEqual(totals(s),[9,10]);assert.equal(decision(s,1,.5),false);
 assert.equal(tick(s,1000),'bell');bell(s,[.7,1]);sample(s,.7,.5);assert.equal(tick(s,1000),'rest');assert.deepEqual(totals(s),[19,19]);assert.equal(decision(s,.8,.6),true);
});
test('training streak, grade and PB preserve old saves and set cost',()=>{
 const t=newTraining();for(const q of [1,.6,0,1,1,1])scoreTraining(t,q);assert.deepEqual(t,{streak:3,best:3,perfect:4,good:1,miss:1});
 assert.equal(grade(.92),'S');assert.equal(grade(.72),'B');
 const b=clean({muscle:41,rank:2});assert.equal(b.bestBag,0);assert.equal(b.rank,2);train(b,'bag',.9);assert.equal(b.bestBag,90);assert.equal(b.sets,1);train(b,'bag',.5);assert.equal(b.bestBag,90);assert.equal(b.sets,2);
 const old=b.rank;settle(b,card(b)[0],true);assert.equal(b.rank,old+1);assert.equal(b.bestBag,90);assert.equal(fresh().bestPads,0);
});
