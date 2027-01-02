import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {CHAPTER_DISPATCH,dispatchReceiptIds,dispatchState,planDispatch,delivered} from '../projects/templates/open-world/chapter-dispatch.js';
import {CHAPTER_HOME,chapterStaff,chapterOffer,chapterTalk,chapterDispatchActive,chapterDispatchBrief,chapterDispatchKnockdown,chapterDispatchMenu} from '../projects/templates/open-world/chapter-one.js';
import {Life} from '../projects/templates/open-world/life.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {RegionFrame} from '../projects/templates/open-world/georef.js';
import {PROFILE} from '../ui/mzanzi-state.js';
const lifeKey='n0ise.za.life.v1',playKey='n0ise.za.dispatch.v1',profile={mode:'story',city:'joburg',kind:'sienna',name:'Sienna'};
const data=JSON.parse(fs.readFileSync(new URL('../data/world/za/johannesburg/t_-3_-6.json',import.meta.url),'utf8')),manifest=JSON.parse(fs.readFileSync(new URL('../data/world/za/manifest.json',import.meta.url),'utf8')),region=manifest.regions.johannesburg;
class Store{constructor(){this.m=new Map()}getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
// The physical custody module has its separate real mesh/Goods tests. This
// fixture supplies its exact public proof contract to the actual chapter
// contact, payout transaction, route and action code; no fake physical claim.
function fixture(){
 globalThis.localStorage=new Store();globalThis.sessionStorage=new Store();globalThis.location={search:'?mzanzi=1'};sessionStorage.setItem(PROFILE,JSON.stringify(profile));
 const life=Object.create(Life.prototype),c={v:1,house:CHAPTER_HOME.id,phase:3,food:true,outfit:true,rode:true};life.data={me:{chapterOne:c},done:{},cases:{},cities:{},towns:{}};
 const w={a:{},regionKey:'johannesburg',life,walker:{...CHAPTER_HOME},origin:{x:0,z:0},tour:{},frame:new RegionFrame(region.zone,region.e0,region.n0),graph:new RoadGraph(),bi:new BuildingIndex(),tilePending:(x,z)=>x<-3000||x>=-2000||z<-6000||z>=-5000,tileAt:()=>({state:'ready'}),say(s){this.lastSay=s;},shell:{pause(){},talk(...a){this.args=a;w.play.panel='talk';},card(...args){this.lastCard=args}},play:{record:{credits:120,completed:0,best:{}},close(){this.panel=null;},refresh(){},saveEntry(){return {key:playKey,value:this.record}}}};
 life.w=w;life.setNav=function(p){this.nav=p;return Promise.resolve()};w.graph.addTile(CHAPTER_HOME.tile,data,-3000,-6000);w.bi.addTile(CHAPTER_HOME.tile,data,-3000,-6000);
 life.samples={
  start(spec){if(life.data.me.sampleJobs?.[spec.id]?.active)return {ok:false,msg:'already active'};const archive=life.data.me.sampleJobs||=(Object.create(null));archive[spec.id]={spec,id:spec.id,region:spec.region,label:spec.label,collected:[],deposited:[],total:spec.items.length,done:false,active:true};return {ok:life.save()};},
  status(id){return life.data.me.sampleJobs?.[id]||null;},
  cancel(id){const s=this.status(id);if(!s?.active)return {ok:false};delete life.data.me.sampleJobs[id];return {ok:life.save()};}
 };
 life.save();localStorage.setItem(playKey,JSON.stringify(w.play.record));
 const meet=()=>{const [o]=chapterStaff(w);assert.ok(o);o.ac={state:'free',pos:{x:o.x,z:o.z}};Object.assign(w.walker,{x:o.x,z:o.z});assert.ok(chapterOffer(w,o)||dispatchState(life.data.me.chapterOne).next===4);chapterTalk(w,o);return o};
 const accept=()=>{meet();life.act('chapter-one:dispatch-accept');const d=dispatchState(c);assert.ok(d.active);return life.samples.status(d.active.id);};
 const perform=s=>{s.collected=s.spec.items.map(p=>p.id);s.deposited=[...s.collected];s.done=true;s.active=false;life.save();};
 const claim=()=>{meet();life.act('chapter-one:dispatch-claim');};
 return {w,c,life,meet,accept,perform,claim};
}
test('all four increasing authored jobs snap every individual item to real ready mapped Jozi sites',()=>{
 const {w}=fixture();assert.ok(CHAPTER_DISPATCH.length===4);
 for(const q of CHAPTER_DISPATCH){const p=planDispatch(w,CHAPTER_HOME,q);assert.ok(p,q.title);const places=[...p.items,p.destination].map(p=>w.frame.toLocal(p.lat,p.lon));assert.ok(places.every(p=>!w.tilePending(p.x,p.z)&&!w.bi.inside(p.x,p.z)&&w.graph.clearOfRoads(p.x,p.z,.48)));assert.ok(places.every((p,i)=>places.every((b,j)=>i===j||Math.hypot(p.x-b.x,p.z-b.z)>1.5)));assert.ok(places.slice(0,-1).every(p=>Math.hypot(p.x-places.at(-1).x,p.z-places.at(-1).z)>35));assert.deepEqual(p.items.map(i=>i.def),q.defs);console.log(q.id,p.items.length,'mapped items',Math.round(Math.hypot(places[0].x-places.at(-1).x,places[0].z-places.at(-1).z))+' m');}
});
test('talk and exact physical proof are required, partial/duplicate/foreign proofs do not pay',()=>{
 const {w,c,life,meet,accept,perform,claim}=fixture();
 assert.equal(chapterDispatchBrief(w).status,'Available');life.act('chapter-one:dispatch-accept');assert.equal(c.dispatch,undefined);
 const o=meet();w.walker.x+=100;life.act('chapter-one:dispatch-accept');assert.equal(c.dispatch,undefined);Object.assign(w.walker,{x:o.x,z:o.z});
 const s=accept(),q=CHAPTER_DISPATCH[0];assert.ok(chapterDispatchActive(w));assert.equal(w.play.record.credits,120);assert.equal(chapterDispatchBrief(w).status,'In progress');assert.ok(w.life.nav.lat);
 // Only one active Story job, old generic missions don't trample it.
 assert.equal(life.start({id:'ordinary',steps:[]},null),false);
 s.collected=s.spec.items.map(p=>p.id);s.deposited=[s.spec.items[0].id];s.done=true;s.active=false;assert.equal(delivered(q,s),false);claim();assert.equal(w.play.record.credits,120);assert.equal(dispatchState(c).next,0);
 s.deposited=[s.spec.items[0].id,s.spec.items[0].id];assert.equal(delivered(q,s),false);claim();assert.equal(w.play.record.credits,120);
 s.deposited=[...s.collected];s.id='different';assert.equal(delivered(q,s),false);s.id=q.id;perform(s);assert.ok(delivered(q,s));claim();assert.equal(w.play.record.credits,120+q.pay);assert.equal(dispatchState(c).next,1);assert.equal(dispatchState(c).active,null);assert.deepEqual(w.play.record.chapterDispatchPaid,[q.id]);claim();assert.equal(w.play.record.credits,120+q.pay);
});
test('story contact, phase and mode gates; existing Free Roam/Online records untouched',()=>{
 const {w,c,life,meet}=fixture();c.phase=2;assert.equal(chapterDispatchBrief(w),null);c.phase=3;const o=meet(),before=localStorage.getItem(lifeKey);
 for(const mode of ['roam','online']){sessionStorage.setItem(PROFILE,JSON.stringify({...profile,mode}));assert.equal(chapterDispatchBrief(w),null);assert.deepEqual(chapterStaff(w),[]);life.act('chapter-one:dispatch-accept');assert.equal(c.dispatch,undefined);}
 sessionStorage.setItem(PROFILE,JSON.stringify(profile));w.a.online=true;life.act('chapter-one:dispatch-accept');assert.equal(c.dispatch,undefined);delete w.a.online;
 assert.equal(localStorage.getItem(lifeKey),before);assert.equal(w.play.record.credits,120);assert.ok(o);
});
test('drop or knockout clears only unfinished dispatch; reaccept same definition, delivered cargo remains claimable',()=>{
 const {w,c,life,meet,accept,perform,claim}=fixture(),s=accept();meet();life.act('chapter-one:dispatch-cancel');assert.equal(life.samples.status(s.id),null);assert.equal(dispatchState(c).active,null);assert.equal(dispatchState(c).next,0);
 const second=accept();assert.equal(second.id,s.id);chapterDispatchKnockdown(w);assert.equal(life.samples.status(second.id),null);assert.equal(dispatchState(c).active,null);const third=accept();perform(third);assert.equal(chapterDispatchKnockdown(w),false);assert.equal(chapterDispatchBrief(w).status,'Ready to claim');claim();assert.equal(dispatchState(c).next,1);
});
test('complete graph sequentially with saved checkpoints, no duplicate reward; only authored IDs in receipts',()=>{
 const {w,c,life,accept,perform,claim}=fixture();let cash=120;
 for(let i=0;i<4;i++){const q=CHAPTER_DISPATCH[i],s=accept();assert.equal(s.id,q.id);perform(s);claim();cash+=q.pay;assert.equal(w.play.record.credits,cash);assert.equal(dispatchState(c).next,i+1);assert.equal(w.play.record.completed,i+1);assert.equal(JSON.parse(localStorage.getItem(lifeKey)).me.chapterOne.dispatch.next,i+1);}
 assert.equal(chapterDispatchBrief(w).status,'Done');assert.equal(w.play.record.credits,1580);assert.deepEqual(dispatchReceiptIds([...w.play.record.chapterDispatchPaid,'fake',w.play.record.chapterDispatchPaid[0]]),CHAPTER_DISPATCH.map(q=>q.id));assert.match(chapterDispatchMenu(w,(a,b,c)=>a+' '+b+' '+c+'\n'),/All four jobs complete/);
});
test('failed cross-record write rolls back reward and receipt; exact deposited cargo can retry once',()=>{
 const {w,c,life,meet,accept,perform,claim}=fixture(),s=accept();perform(s);const oldLife=localStorage.getItem(lifeKey),oldPlay=localStorage.getItem(playKey);const put=localStorage.setItem.bind(localStorage);localStorage.setItem=(k,v)=>{if(k===lifeKey)throw Error('full');return put(k,v)};
 claim();assert.equal(w.play.record.credits,120);assert.equal(dispatchState(c).next,0);assert.equal(localStorage.getItem(lifeKey),oldLife);assert.equal(localStorage.getItem(playKey),oldPlay);assert.deepEqual(dispatchReceiptIds(w.play.record.chapterDispatchPaid),[]);
 localStorage.setItem=put;claim();assert.equal(w.play.record.credits,300);assert.equal(dispatchState(c).next,1);
});
test('already persisted receipt reconciles phase without a duplicate payment; missing receipt with exact archived proof repairs only once',()=>{
 const {w,c,life,meet,accept,perform,claim}=fixture(),s=accept();perform(s);w.play.record.chapterDispatchPaid=[s.id];w.play.record.credits=300;w.play.record.completed=1;localStorage.setItem(playKey,JSON.stringify(w.play.record));claim();assert.equal(w.play.record.credits,300);assert.equal(dispatchState(c).next,1);assert.equal(w.play.record.completed,1);
 // Simulate the other incomplete local record from a rare storage failure.
 w.play.record.chapterDispatchPaid=[];w.play.record.credits=120;w.play.record.completed=0;localStorage.setItem(playKey,JSON.stringify(w.play.record));meet();assert.equal(chapterDispatchBrief(w).status,'Receipt check');life.act('chapter-one:dispatch-repair');assert.equal(w.play.record.credits,300);assert.equal(dispatchState(c).next,1);meet();life.act('chapter-one:dispatch-repair');assert.equal(w.play.record.credits,300);
});

test('actual Life and StreetPlay reload preserve active physical job and paid receipt, then next job resumes',async()=>{
 const {StreetPlay}=await import('../projects/templates/open-world/streetplay.js'),{w,life,accept,perform,claim,meet}=fixture();
 const s=accept();perform(s);const paidBefore=w.play.record.credits;
 // Native record readers are real; the arsenal stub only avoids loading unrelated assets.
 const play=Object.assign(Object.create(StreetPlay.prototype),{w,el:{hidden:false},close(){this.panel=null;}});
 w.brawl={arsenal:{restore(){},has(){return true;},equip(){},snapshot(){return {ammo:{}};}}};w.play=play;play.enter();Life.prototype.load.call(life);
 assert.equal(w.play.record.credits,paidBefore);assert.equal(chapterDispatchBrief(w).status,'Ready to claim');claim();assert.equal(w.play.record.credits,300);play.enter();Life.prototype.load.call(life);
 assert.deepEqual(play.record.chapterDispatchPaid,[CHAPTER_DISPATCH[0].id]);assert.equal(chapterDispatchBrief(w).name,CHAPTER_DISPATCH[1].title);meet();life.act('chapter-one:dispatch-claim');assert.equal(play.record.credits,300);life.act('chapter-one:dispatch-accept');assert.equal(dispatchState(life.data.me.chapterOne).active.id,CHAPTER_DISPATCH[1].id);
});
test('mission HUD does not read browser storage in its frame-level brief',()=>{
 const {w}=fixture();const old=localStorage.getItem.bind(localStorage);let n=0;localStorage.getItem=k=>{n++;return old(k)};
 for(let i=0;i<600;i++)chapterDispatchBrief(w);assert.equal(n,0);
});
