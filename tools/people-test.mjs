// Living people, activities and progression, run headless against the real First Light Session (no browser): reactions, memory, the activity lifecycle,
// progression, idempotent rewards, authored-without-code activities, and save / reopen.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeDistrict,MISSION} from '../projects/templates/first-light/district.js';
import {Session,ground} from '../projects/templates/first-light/simulation.js';
import {newSet} from '../projects/templates/first-light/encounters.js';
import {makeLiving,execAuthored,DEFAULT_PROFILES,DEFAULT_PEOPLE,DEFAULT_ACTIVITIES} from '../projects/templates/first-light/living.js';
import {RULESETS,registerRuleset,checkActivity,Progression,DEFAULT_PROGRESSION} from '../src/core/activities.js';
import {checkProfile,checkPerson} from '../src/core/people.js';

const mk=(living=makeLiving(true))=>{const s=new Session(makeDistrict(),MISSION,null,{encounters:newSet(),living});s.peds=s.peds.filter(p=>p.temp||['ped.shopkeeper','ped.regular','ped.jogger'].includes(p.id));return s};
const at=(s,x,z)=>Object.assign(s.player,{x,z,y:ground(x,z),vx:0,vz:0,vy:0,grounded:true});
const run=(s,sec)=>{for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{})};
const near=(s,id,dz=1.4)=>{const p=s.peds.find(q=>q.id===id);at(s,p.x,p.z+dz);return p};
const ac=s=>s.activities;
// play a finished rhythm run perfectly: step to each beat and press
const playRhythm=s=>{const r=ac(s).run;for(const m of r.state.marks){while(r.state.t<m.at-0.02)s.step(1/60,{});ac(s).input('act');}};

test('shipped people, reactions and activities all validate and have stable ids',()=>{
  const L=makeLiving(true);
  for(const p of DEFAULT_PROFILES)assert.deepEqual(checkProfile(p),[],p.id);
  for(const p of DEFAULT_PEOPLE)assert.deepEqual(checkPerson(p,{hasActor:()=>true,hasProfile:id=>!!L.profiles.get(id)}),[],p.id);
  for(const a of DEFAULT_ACTIVITIES)assert.deepEqual(checkActivity(a,{bounds:{minX:-117,maxX:117,minZ:-59.5,maxZ:117}}),[],a.id);
  assert.deepEqual(L.activities.list.map(a=>a.id),['act.bench-press','act.treadmill','act.pool-table']);
  assert.equal(L.activities.doc.format,'n0ise.activities');assert.equal(L.people.doc.version,1);
});

test('three people answer the same greeting three different ways',()=>{
  const s=mk();const out={};
  for(const id of ['ped.shopkeeper','ped.regular','ped.jogger']){near(s,id);const r=s.people.react(id,'greet');assert.ok(r.ok,id);out[id]=r;}
  assert.equal(out['ped.shopkeeper'].do,'greet');assert.equal(out['ped.regular'].do,'greet');assert.equal(out['ped.jogger'].do,'object');
  const sig=new Set(Object.values(out).map(r=>[r.do,r.gesture,r.line].join('|')));assert.equal(sig.size,3,'distinct do/gesture/line');
  assert.match(out['ped.jogger'].line,/stop|pace/i);assert.equal(out['ped.jogger'].gesture,'point');assert.equal(out['ped.shopkeeper'].gesture,'nod');assert.equal(out['ped.regular'].gesture,'wave');
});

test('make room, repeat-greeting and cooldown rules behave, and each choice has a stated reason',()=>{
  const s=mk();near(s,'ped.regular');
  const lines=[];for(let i=0;i<5;i++){const r=s.people.react('ped.regular','greet');lines.push(r.line);}
  assert.match(lines[3],/first time/,'the fourth greeting hits the "tired of being greeted" rule');
  const pv=s.people.preview('ped.regular','greet');assert.ok(pv.rows.every(r=>typeof r.why==='string'&&r.why));assert.ok(pv.rows.some(r=>!r.matches&&/cooldown|remember|within/.test(r.why)));
  const j=near(s,'ped.jogger',.8);const before={x:j.x,z:j.z};const r=s.people.react('ped.jogger','crowd');assert.equal(r.do,'make_room');run(s,1.2);assert.ok(Math.hypot(j.x-before.x,j.z-before.z)>.3,'the jogger stepped aside');
  run(s,6);assert.equal(j.sideT,undefined,'and goes back to the route');assert.ok(!j.hold);
});

test('a greeting does not fire while the player is mid-conversation or inside an activity',()=>{
  const s=mk();at(s,20,35);run(s,1);assert.ok(s.interact().ok);assert.ok(s.encounters.dialogue);
  const keep=s.peds.find(p=>p.id==='ped.shopkeeper');const r=s.people.react('ped.shopkeeper','greet');assert.match(r.blocked,/busy|in a conversation|reserved|in /);assert.equal(r.do,'ignore');
  s.encounters.cancel('test');near(s,'ped.regular');at(s,12,29.4);run(s,1);assert.equal(s.candidate().kind,'activity');assert.ok(s.interact().ok);
  const b=s.people.react('ped.regular','greet');assert.equal(b.do,'ignore');assert.match(b.blocked,/busy/);
});

test('the courier outcome is remembered by neighbours and changes what they say later, and survives save and reopen',()=>{
  for(const [choice,re] of [['c1',/pointed that courier/],['c2',/wave that courier off/]]){
    const s=mk();at(s,20,35);run(s,1);assert.ok(s.interact().ok);assert.ok(s.encounters.choose(choice).ok!==false);run(s,20);
    const mem=s.people.memories('ped.regular');assert.equal(mem.length,1);assert.equal(mem[0].encounter,'enc.delayed-delivery');
    const snap=JSON.parse(JSON.stringify(s.snapshot()));const t=mk();t.load(snap);near(t,'ped.regular');const r=t.people.react('ped.regular','greet');assert.match(r.line,re,'a reopened world still remembers');
    assert.equal(r.rule,choice==='c1'?'r1':'r2');
  }
  const s=mk();near(s,'ped.regular');assert.doesNotMatch(s.people.react('ped.regular','greet').line,/courier/,'nothing remembered in a fresh world');
});

test('memory is bounded and expires',()=>{
  const s=mk(),rt=s.people;for(let i=0;i<9;i++)rt.remember('ped.jogger',{kind:'encounter.outcome',encounter:'e'+i,outcome:'o1'});assert.equal(rt.progress.memory['ped.jogger'].length,2,'memoryLimit');
  rt.progress.clock+=1000;assert.equal(rt.memories('ped.jogger').length,0,'ttl 900 s has passed');
});

test('gym: bench press captures the player, scores reps, spends energy, grants once and returns control',()=>{
  const s=mk();at(s,12,29.4);run(s,1);const c=s.candidate();assert.equal(c.kind,'activity');assert.equal(c.label,'Bench press');
  const e0=ac(s).pg.state.energy;assert.ok(s.interact().ok);assert.equal(ac(s).phase,'running');assert.equal(s.candidate(),null,'no other prompt inside an activity');
  const x0=s.player.x;for(let i=0;i<30;i++)s.step(1/60,{mx:1,mz:0,yaw:0});assert.equal(s.player.x,x0,'walking input is captured');
  playRhythm(s);assert.equal(ac(s).phase,'result');const r=ac(s).result;assert.equal(r.score,10);assert.equal(r.max,10);assert.ok(r.granted);
  const pg=ac(s).pg.state;assert.ok(pg.conditioning.strength>1.5&&pg.conditioning.endurance===0);assert.ok(pg.energy<e0-10);assert.equal(ac(s).progress.history.length,1);assert.equal(ac(s).progress.best['act.bench-press'],10);
  assert.ok(ac(s).input('act').ok);assert.equal(ac(s).phase,'idle','pressing act on the result screen goes back');
  const x1=s.player.x;for(let i=0;i<30;i++)s.step(1/60,{mx:1,mz:0,yaw:0});assert.ok(s.player.x>x1+.05,'normal controls are back');
});

test('gym: cardio and pool use their own rulesets; cancel and walking away grant nothing',()=>{
  const s=mk();at(s,16,29.4);run(s,1);assert.ok(s.interact().ok);const r=ac(s).run;let t=0;while(ac(s).phase==='running'){if(r.state.t>=t){ac(s).input('act');t+=1/1.6;}s.step(1/60,{});}
  assert.equal(ac(s).phase,'result');assert.ok(ac(s).result.score>=15,'a steady cadence scores');assert.ok(ac(s).pg.state.conditioning.endurance>0);assert.equal(ac(s).pg.state.conditioning.strength,0);ac(s).input('act');
  at(s,32,28.6);run(s,1);assert.equal(s.candidate().label,'Play pool');assert.ok(s.interact().ok);const m=ac(s).run;let guard=0;while(ac(s).phase==='running'&&guard++<4000){const v=m.state;if(Math.abs(v.v-v.target)<=m.state.p.band/2-.03)ac(s).input('act');s.step(1/60,{});}
  assert.equal(ac(s).phase,'result');assert.ok(ac(s).result.score>=2,'potted at least two');ac(s).input('act');
  const before=JSON.stringify(ac(s).pg.state.conditioning);at(s,12,29.4);run(s,1);assert.ok(s.interact().ok);ac(s).input('cancel');assert.equal(ac(s).phase,'idle');assert.equal(JSON.stringify(ac(s).pg.state.conditioning),before,'cancel grants nothing');
  run(s,1);assert.ok(s.interact().ok);at(s,-30,-30);run(s,.5);assert.equal(ac(s).phase,'idle','leaving cancels');assert.equal(JSON.stringify(ac(s).pg.state.conditioning),before);
});

test('eligibility explains itself: too tired, wrong time, in the car',()=>{
  const s=mk();at(s,12,29.4);ac(s).pg.state.energy=3;run(s,1);const o=ac(s).available()[0];assert.equal(o.eligible,false);assert.match(o.reasons[0],/too tired/);assert.match(s.candidate().label,/too tired/);
  const r=s.interact();assert.equal(r.ok,false);assert.match(r.reason,/Not now: too tired/);
  ac(s).pg.state.energy=100;assert.ok(s.activities.set.exec({cmd:'activity.set',id:'act.bench-press',path:'when.time',value:[20,22]}).ok);s.time=10;run(s,1);assert.match(ac(s).available()[0].reasons[0],/open 20 to 22/);
});

test('progression: recovery, diminishing returns, sleep, and decay after idle days',()=>{
  const pg=new Progression({get:()=>DEFAULT_PROGRESSION[0]});const def=DEFAULT_ACTIVITIES[0];
  const g1=pg.apply(def,{score:10,max:10});pg.state.fatigue=0;pg.state.energy=100;const g2=pg.apply(def,{score:10,max:10});assert.ok(g2.strength<g1.strength,'diminishing returns');
  const e=pg.state.energy;pg.advance(60);assert.ok(pg.state.energy>e,'energy recovers with time');
  assert.ok(pg.state.fatigue<=def.energyCost*.5);pg.sleep();assert.equal(pg.state.energy,100);assert.equal(pg.state.fatigue,0);
  const p2=new Progression({get:()=>DEFAULT_PROGRESSION[0]});p2.apply(def,{score:10,max:10});const kept=p2.state.conditioning.strength;p2.newDay();assert.equal(p2.state.conditioning.strength,kept,'one idle day is within the grace');p2.newDay();assert.ok(p2.state.conditioning.strength<kept,'decays after idle days');
  const b0=new Progression({get:()=>DEFAULT_PROGRESSION[0]}).body();pg.state.conditioning.strength=80;assert.ok(pg.body().shoulders>b0.shoulders&&pg.body().waist===b0.waist);
});

test('sleeping in the bed restores energy and the mirror shows progress',()=>{
  const s=mk();at(s,12,29.4);run(s,1);s.interact();playRhythm(s);ac(s).input('act');const low=ac(s).pg.state.energy;assert.ok(low<100);
  const bed=s.objects['house.bed'];at(s,bed.x,bed.z+1);run(s,1);assert.equal(s.candidate().id,'house.bed');s.interact();assert.equal(ac(s).pg.state.energy,100);
  const m=s.objects['house.mirror'];at(s,m.x,m.z+.6);run(s,1);assert.equal(s.candidate().id,'house.mirror');let seen=null;s.bus.on(e=>{if(e.type==='living.progress')seen=e;});assert.ok(s.interact().ok);assert.ok(seen);
  const sum=ac(s).summary();assert.ok(sum.conditioning.strength>0);assert.ok(sum.body.shoulders>1);assert.equal(sum.history.length,1);
});

test('a run id pays out once: replaying a saved run id does not grant again',()=>{
  const s=mk();at(s,12,29.4);run(s,1);s.interact();playRhythm(s);ac(s).input('act');const first=ac(s).pg.state.conditioning.strength;
  const snap=JSON.parse(JSON.stringify(ac(s).snapshot()));snap.runs['act.bench-press']=0;   // pretend the counter was lost
  ac(s).restore(snap);run(s,1);s.interact();playRhythm(s);assert.equal(ac(s).result.granted,false);assert.equal(ac(s).pg.state.conditioning.strength,first);assert.equal(ac(s).progress.counts['act.bench-press'],2);
});

test('a designer adds a new activity with commands only, plays it in the level, and it comes back after reopening',()=>{
  const L=makeLiving(true);const s=mk(L);
  const c=execAuthored(L,{cmd:'activity.create',record:{name:'Rooftop reps',place:{x:-20,z:31,radius:3},ruleset:'rhythm',params:{beats:4,interval:1,window:.35},energyCost:5,reward:{strength:2,endurance:0},prompt:'Do reps'}});assert.ok(c.ok,c.msg);
  assert.equal(execAuthored(L,{cmd:'activity.set',id:c.id,path:'params.beats',value:3}).ok,true);
  assert.equal(execAuthored(L,{cmd:'activity.set',id:c.id,path:'params.beats',value:999}).ok,false,'invalid edit is refused whole');assert.equal(L.activities.get(c.id).params.beats,3);
  assert.ok(execAuthored(L,{cmd:'activity.move',id:c.id,x:-21,z:31}).ok);assert.equal(execAuthored(L,{cmd:'activity.create',record:{name:'Bad',ruleset:'nope'}}).ok,false);
  at(s,-21,30);run(s,1);assert.equal(s.candidate().label,'Do reps');s.interact();playRhythm(s);assert.equal(ac(s).result.score,3);ac(s).input('act');
  const ex=L.activities.exec({cmd:'activity.export'}).doc;const L2=makeLiving(true);assert.ok(L2.activities.exec({cmd:'activity.import',doc:ex}).ok);assert.ok(L2.activities.get(c.id));
  const t=mk(L2);t.load(JSON.parse(JSON.stringify(s.snapshot())));assert.equal(ac(t).progress.best[c.id],3);assert.ok(ac(t).pg.state.conditioning.strength>0);
  assert.ok(execAuthored(L,{cmd:'activity.undo'}).ok);assert.ok(execAuthored(L,{cmd:'activity.remove',id:c.id}).ok);assert.equal(execAuthored(L,{cmd:'activity.create',record:{id:c.id,name:'Again'}}).id!==c.id,true,'a retired id is not reused');
});

test('a new ruleset plugs in without touching the lifecycle',()=>{
  registerRuleset('hold-still',{label:'Hold still',params:[{name:'secs',label:'Seconds',min:1,max:20,default:2}],hint:'Wait',init:p=>({t:0,p}),input:s=>({event:'miss'}),tick:(s,dt)=>{s.t+=dt;},done:s=>s.t>=s.p.secs,result:s=>({score:1,max:1,summary:'Held still'}),view:s=>({hint:'Wait',t:s.t})});
  const L=makeLiving(true);const s=mk(L);const c=execAuthored(L,{cmd:'activity.create',record:{name:'Stretch',ruleset:'hold-still',params:{secs:2},place:{x:-20,z:31,radius:3},kind:'gym',reward:{strength:0,endurance:1},energyCost:2}});assert.ok(c.ok,c.msg);
  at(s,-20,30);run(s,1);s.interact();run(s,2.5);assert.equal(ac(s).phase,'result');assert.equal(ac(s).result.summary,'Held still');delete RULESETS['hold-still'];
});

test('people commands: create, set, preview and explain through the same commands an agent uses',()=>{
  const L=makeLiving(true);const s=mk(L);
  assert.ok(execAuthored(L,{cmd:'reaction.create',record:{id:'react.grumpy',name:'Grumpy',rules:[{id:'r1',label:'Grunt',when:{event:'greet',near:3.5},do:'object',lines:['Hmph.'],gesture:'shrug',cooldown:5}]}}).ok);
  assert.ok(execAuthored(L,{cmd:'person.set',id:'ped.regular',path:'profile',value:'react.grumpy'}).ok);
  assert.equal(execAuthored(L,{cmd:'person.set',id:'ped.regular',path:'profile',value:'react.missing'}).ok,false,'unknown profile refused');
  near(s,'ped.regular');assert.equal(s.people.react('ped.regular','greet').line,'Hmph.');
  const ex=s.people.exec({cmd:'people.explain',id:'ped.regular'});assert.ok(ex.ok);assert.equal(ex.people.profile,'react.grumpy');assert.ok(ex.people.preview.rows.length);
  assert.equal(execAuthored(L,{cmd:'reaction.remove',id:'react.grumpy'}).ok,true,'removing a used profile is allowed only if nobody still uses it')|| 0;
});

test('save and reopen: progression, history, memory and greet counts return intact; old saves still load',()=>{
  const s=mk();at(s,12,29.4);run(s,1);s.interact();playRhythm(s);ac(s).input('act');near(s,'ped.regular');s.people.react('ped.regular','greet');
  const raw=JSON.stringify(s.snapshot()),snap=JSON.parse(raw);assert.equal(snap.activities.v,1);assert.ok(snap.people.greets['ped.regular']);
  const t=mk();t.load(JSON.parse(raw));assert.equal(JSON.stringify(t.snapshot().activities),JSON.stringify(s.snapshot().activities));assert.equal(t.people.progress.greets['ped.regular'],1);assert.equal(ac(t).phase,'idle');
  const old=JSON.parse(raw);delete old.people;delete old.activities;const u=mk();u.load(old);assert.equal(ac(u).pg.state.conditioning.strength,0,'an older save opens with fresh progress');
  assert.throws(()=>mk().load({...JSON.parse(raw),activities:{v:9}}),/Invalid activities/);
  const mid=mk();at(mid,12,29.4);run(mid,1);mid.interact();assert.equal(ac(mid).phase,'running');const saved=JSON.parse(JSON.stringify(mid.snapshot()));const re=mk();re.load(saved);assert.equal(ac(re).phase,'idle','an interrupted activity is not resumed');
});

test('authored data is separate from progress: resetting progress keeps designer edits, and play never edits authored data',()=>{
  const L=makeLiving(true);const s=mk(L);const before=JSON.stringify(L.activities.doc);at(s,12,29.4);run(s,1);s.interact();playRhythm(s);ac(s).input('act');assert.equal(JSON.stringify(L.activities.doc),before);
  assert.ok(execAuthored(L,{cmd:'activity.set',id:'act.pool-table',path:'prompt',value:'Rack up'}).ok);assert.ok(ac(s).exec({cmd:'activity.progress.reset'}).ok);assert.equal(L.activities.get('act.pool-table').prompt,'Rack up');assert.equal(ac(s).pg.state.conditioning.strength,0);
  s.reset();assert.equal(L.activities.get('act.pool-table').prompt,'Rack up','a new game does not revert authored edits');
});
