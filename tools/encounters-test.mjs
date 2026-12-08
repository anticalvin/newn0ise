// Encounter kernel + First Light integration, no browser: authored data, shared commands, eligibility and its reasons, reservation, leave/return, save/reopen, seeded choice.
// Run: node --test tools/encounters-test.mjs
import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeDistrict,MISSION} from '../projects/templates/first-light/district.js';
import {Session,ground} from '../projects/templates/first-light/simulation.js';
import {newSet,DEFAULT_ENCOUNTERS} from '../projects/templates/first-light/encounters.js';
import {EncounterSet,checkEncounter} from '../src/core/encounters.js';
const mem=()=>{let v=null;return{get:()=>v?JSON.parse(v):null,put:d=>{v=JSON.stringify(d)},raw:()=>v}};
// other pedestrians are removed: they are irrelevant here and could stand in the way
const mk=(set=newSet())=>{const s=new Session(makeDistrict(),MISSION,null,{encounters:set});s.peds=s.peds.filter(p=>p.temp||p.id==='ped.shopkeeper');return s};
const at=(s,x,z)=>Object.assign(s.player,{x,z,y:ground(x,z),vx:0,vz:0,vy:0,grounded:true});
const run=(s,sec)=>{for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{})};
const courier=s=>s.peds.find(p=>p.id==='enc.delayed-delivery.courier');
const ex=(s,c)=>s.encounters.exec(c);

test('shipped encounters validate, ids are stable, and the format is versioned',()=>{
  for(const e of DEFAULT_ENCOUNTERS)assert.deepEqual(checkEncounter(e,{}),[],e.id);
  const set=newSet();assert.equal(set.doc.format,'n0ise.encounters');assert.equal(set.doc.version,1);
  assert.throws(()=>EncounterSet.migrate({format:'n0ise.encounters',version:9,encounters:[]}),/newer n0ise/);
  assert.throws(()=>EncounterSet.migrate({format:'x'}),/Not an encounter set/);
});
test('the courier appears in the street; nothing spawns far away',()=>{
  const s=mk();at(s,-36,15);run(s,1);assert.equal(courier(s),undefined,'courier is 60 m away: not spawned');
  at(s,20,38);run(s,1);const c=courier(s);assert.ok(c,'courier spawned near the store');assert.equal(s.peds.filter(p=>p.id===c.id).length,1);
  assert.ok(s.encounters.available().some(o=>o.id==='enc.delayed-delivery'),'offered');
});
test('delayed delivery: redirect, the courier walks to the market and leaves, the shopkeeper remembers',()=>{
  const s=mk();at(s,20,35);run(s,1);const cand=s.candidate();assert.equal(cand.kind,'encounter');assert.equal(cand.label,'Talk to the courier');
  assert.ok(s.interact().ok);assert.ok(s.encounters.dialogue&&/Tide Market/.test(s.encounters.dialogue.text));assert.equal(s.encounters.dialogue.choices.length,2);
  assert.equal(s.interact().ok,false,'F is not a free action while someone is waiting for an answer');
  const r=s.encounters.choose('c1');assert.equal(r.outcome,'o1');assert.equal(s.encounters.progress.facts.delivery,'redirected');assert.equal(s.encounters.dialogue,null);
  const c=courier(s);assert.ok(c&&c.goal,'courier is walking to the door');run(s,25);assert.equal(courier(s),undefined,'courier left');
  run(s,30);assert.equal(courier(s),undefined,'one-shot: never returns');assert.equal(s.encounters.available().filter(o=>o.id==='enc.delayed-delivery').length,0);
  at(s,26,26.5);run(s,1);assert.ok(s.interact().ok);assert.match(s.encounters.dialogue.text,/straight to my door/);
  s.encounters.choose('c2');assert.match(s.encounters.dialogue.text,/all sorted/);
});
test('walk-away outcome changes the shopkeeper\'s line; unset gives the neutral line',()=>{
  const s=mk();at(s,20,35);run(s,1);s.interact();s.encounters.choose('c2');assert.equal(s.encounters.progress.facts.delivery,'ignored');
  at(s,26,26.5);run(s,1);s.interact();assert.match(s.encounters.dialogue.text,/still lost/);
  const t=mk();at(t,26,26.5);run(t,1);t.interact();assert.match(t.encounters.dialogue.text,/late delivery/);
});
test('leave and return neither resets nor duplicates: cancelled once, offered again, still one courier',()=>{
  const s=mk();at(s,20,35);run(s,1);s.interact();assert.ok(s.encounters.dialogue);at(s,20,70);run(s,1);
  assert.equal(s.encounters.dialogue,null,'conversation closed when the player left');assert.equal(s.encounters.pr('enc.delayed-delivery').count,0,'not consumed');assert.equal(s.encounters.pr('enc.delayed-delivery').status,'idle');
  assert.equal(s.encounters.reserved.size,0,'actors released');
  for(let i=0;i<3;i++){at(s,20,36);run(s,1);at(s,20,150);run(s,1);}at(s,20,36);run(s,1);
  assert.equal(s.peds.filter(p=>p.encounter==='enc.delayed-delivery').length,1,'exactly one courier after repeated leave/return');
  assert.ok(s.encounters.available().some(o=>o.id==='enc.delayed-delivery'));
});
test('timeout: no answer ends it with the authored outcome',()=>{const s=mk();at(s,20,35);run(s,1);s.interact();run(s,61);assert.equal(s.encounters.progress.facts.delivery,'ignored');assert.equal(s.encounters.dialogue,null);});
test('eligibility explains itself: night, rain, distance, cooldown, one-shot',()=>{
  const s=mk();s.time=22;at(s,20,35);run(s,1);let x=ex(s,{cmd:'encounter.explain',id:'enc.delayed-delivery'}).encounters;assert.equal(x.status,'blocked');assert.match(x.reasons[0],/time 22\.0h is outside 7 to 19/);assert.equal(courier(s),undefined,'no courier at night');
  s.time=12;run(s,1);x=ex(s,{cmd:'encounter.explain',id:'enc.delayed-delivery'}).encounters;assert.equal(x.eligible,true);assert.match(x.reasons[0],/all conditions hold/);
  at(s,0,35);run(s,1);x=ex(s,{cmd:'encounter.explain',id:'enc.delayed-delivery'}).encounters;assert.match(x.reasons[0],/too far/);
  s.encounterSet.exec({cmd:'encounter.set',id:'enc.delayed-delivery',path:'when.weather',value:'rain'});at(s,20,35);run(s,1);assert.match(ex(s,{cmd:'encounter.explain',id:'enc.delayed-delivery'}).encounters.reasons[0],/needs rain/);
  s.rain=.9;run(s,1);assert.equal(ex(s,{cmd:'encounter.explain',id:'enc.delayed-delivery'}).encounters.eligible,true);
  at(s,26,26.5);s.rain=0;run(s,1);s.encounters.start('enc.market-counter');s.encounters.choose('c1');const k=ex(s,{cmd:'encounter.explain',id:'enc.market-counter'}).encounters;assert.match(k.reasons[0],/cooling down/);
  const l=ex(s,{cmd:'encounter.explain'}).log;assert.ok(l.some(e=>e.verdict==='outcome'));assert.ok(l.some(e=>e.verdict==='started'));
});
test('an actor is reserved while a conversation is open: a second encounter that needs her is blocked',()=>{
  const set=newSet();set.exec({cmd:'encounter.create',encounter:{id:'enc.second',name:'Second',place:{kind:'shop',x:26,z:24.5},start:{mode:'player',radius:4.5},actors:[{role:'keeper',ref:'ped.shopkeeper'}],beats:[{id:'b1',role:'keeper',text:'Hi',choices:[{id:'c1',label:'Bye',outcome:'o1'}]}]}});
  const s=mk(set);at(s,26,26.5);run(s,1);s.interact();assert.equal(s.encounters.active.id,'enc.market-counter');
  const e=s.encounters.explain('enc.second');assert.equal(e.eligible,false);assert.match(e.reasons[0],/another encounter is running|busy/);assert.equal(s.encounters.start('enc.second').ok,false);
});
test('save and reopen: a finished one-shot stays finished, facts persist, no duplicate courier appears',()=>{
  const s=mk();at(s,20,35);run(s,1);s.interact();s.encounters.choose('c1');run(s,2);const snap=JSON.parse(JSON.stringify(s.snapshot()));
  assert.equal(snap.encounters.facts.delivery,'redirected');assert.equal(snap.encounters.enc['enc.delayed-delivery'].count,1);
  const t=mk();t.load(snap);at(t,20,35);run(t,2);assert.equal(courier(t),undefined);assert.equal(t.encounters.available().filter(o=>o.id==='enc.delayed-delivery').length,0);assert.equal(t.encounters.progress.facts.delivery,'redirected');
  at(t,26,26.5);run(t,1);t.interact();assert.match(t.encounters.dialogue.text,/straight to my door/);
  // a save made mid-conversation reopens with the encounter idle (offered again), not half-finished
  const u=mk();at(u,20,35);run(u,1);u.interact();const mid=JSON.parse(JSON.stringify(u.snapshot()));assert.equal(mid.encounters.enc['enc.delayed-delivery'].status,'idle');
  const v=mk();v.load(mid);at(v,20,35);run(v,1);assert.equal(v.encounters.dialogue,null);assert.equal(v.peds.filter(p=>p.encounter==='enc.delayed-delivery').length,1);assert.ok(v.encounters.available().length>0);
  const old={...snap};delete old.encounters;const w=mk();w.load(old);assert.deepEqual(w.encounters.progress.facts,{});
  assert.throws(()=>mk().load({...snap,encounters:{v:7}}),/Invalid encounters/);
});
test('repeat: an authored repeatable runs again after its cooldown; max stops it',()=>{
  const s=mk();at(s,26,26.5);run(s,1);s.interact();s.encounters.choose('c1');run(s,5);assert.equal(s.encounters.available().length,0,'cooling down');run(s,20);assert.equal(s.encounters.available().length,1);
  s.encounterSet.exec({cmd:'encounter.set',id:'enc.market-counter',path:'repeat.max',value:1});run(s,1);assert.match(s.encounters.explain('enc.market-counter').reasons[0],/limit of 1/);
});
test('authoring: move, trigger, condition, alternate outcome; invalid edits change nothing; undo and redo; stable ids; saved',()=>{
  const st=mem(),set=newSet(st);let n=0;set.on(()=>n++);const before=JSON.stringify(set.doc);
  assert.equal(set.exec({cmd:'encounter.move',id:'enc.delayed-delivery',x:-30,z:33}).ok,true);const e=set.get('enc.delayed-delivery');assert.equal(e.place.x,-30);assert.equal(e.actors[0].spawn.x,-30,'spawn moves with the encounter');assert.equal(e.outcomes[1].moves[0].x,4-52,'exit points move too');assert.equal(e.rev,2);
  assert.equal(set.exec({cmd:'encounter.set',id:'enc.delayed-delivery',path:'start.radius',value:12}).ok,true);assert.equal(set.exec({cmd:'encounter.set',id:'enc.delayed-delivery',path:'when.time',value:[9,17]}).ok,true);
  const bad=set.exec({cmd:'encounter.set',id:'enc.delayed-delivery',path:'start.radius',value:-3});assert.equal(bad.ok,false);assert.match(bad.msg,/trigger area in metres/);assert.equal(set.get('enc.delayed-delivery').start.radius,12);
  assert.equal(set.exec({cmd:'encounter.move',id:'enc.delayed-delivery',x:500,z:0}).ok,false,'outside the block');assert.equal(set.exec({cmd:'encounter.set',id:'enc.delayed-delivery',path:'id',value:'x'}).code,'encounter.locked');
  const add=set.exec({cmd:'encounter.outcome.add',id:'enc.delayed-delivery',label:'Gave a lift',set:{delivery:'lift'},choice:{label:'I can drive you there.'},line:{role:'courier',text:'You are a lifesaver.'}});assert.equal(add.ok,true);assert.equal(set.get('enc.delayed-delivery').outcomes.length,3);assert.equal(set.get('enc.delayed-delivery').beats[0].choices.length,3);
  assert.equal(set.exec({cmd:'encounter.outcome.remove',id:'enc.delayed-delivery',outcome:'o1'}).ok,true);assert.ok(!set.get('enc.delayed-delivery').beats[0].choices.some(c=>c.outcome==='o1'),'its button went with it');
  assert.equal(set.exec({cmd:'encounter.remove',id:'enc.market-counter'}).ok,true);const again=set.exec({cmd:'encounter.create',encounter:{id:'enc.market-counter',name:'Reuse'}});assert.equal(again.id,'enc.market-counter-2','a removed id is never reused');
  assert.ok(JSON.parse(st.raw()).encounters.some(x=>x.id==='enc.delayed-delivery'&&x.start.radius===12),'persisted');
  const reopened=newSet(st);assert.equal(reopened.get('enc.delayed-delivery').start.radius,12);assert.equal(reopened.get('enc.delayed-delivery').outcomes.length,2);
  let steps=0;while(set.undoStack.length&&steps++<50)set.exec({cmd:'encounter.undo'});assert.equal(JSON.stringify(set.doc),before,'undo returns to the shipped data exactly');assert.equal(set.exec({cmd:'encounter.undo'}).ok,false);
  set.exec({cmd:'encounter.redo'});assert.equal(set.get('enc.delayed-delivery').place.x,-30);assert.ok(n>5);
  assert.equal(set.exec({cmd:'encounter.reset'}).ok,true);assert.equal(JSON.stringify(set.doc.encounters),JSON.stringify(DEFAULT_ENCOUNTERS));
});
test('a designer-added alternate outcome plays with no runtime change, and moved encounters behave',()=>{
  const set=newSet();set.exec({cmd:'encounter.outcome.add',id:'enc.delayed-delivery',label:'Gave a lift',set:{delivery:'lift'},choice:{label:'I can drive you there.'},moves:[{role:'courier',x:25,z:29.6,despawn:true}],line:{role:'courier',text:'Lifesaver.'}});
  set.exec({cmd:'encounter.set',id:'enc.market-counter',path:'beats.0.variants',value:[...set.get('enc.market-counter').beats[0].variants,{if:{fact:'delivery',is:'lift'},text:'The driver who gave my courier a lift! Welcome.'}]});
  set.exec({cmd:'encounter.move',id:'enc.delayed-delivery',x:-45,z:33,kind:'street'});
  const s=mk(set);at(s,-45,36);run(s,1);assert.ok(courier(s),'moved: now spawns at the new spot');assert.equal(Math.round(courier(s).x),-45);s.interact();assert.equal(s.encounters.dialogue.choices.length,3);s.encounters.choose(s.encounters.dialogue.choices[2].id);
  assert.equal(s.encounters.progress.facts.delivery,'lift');at(s,26,26.5);run(s,1);s.interact();assert.match(s.encounters.dialogue.text,/gave my courier a lift|courier a lift/);
});
test('ambient start is chosen by seed (repeatable), and capped at one at a time',()=>{
  const pick=seed=>{const set=newSet();for(const id of ['a','b','c'])set.exec({cmd:'encounter.create',encounter:{id:'enc.amb-'+id,name:id,place:{kind:'street',x:0,z:36},start:{mode:'ambient',radius:30},actors:[{role:'npc',spawn:{x:0,z:37}}]}});
    const s=mk(set);s.encounters.setSeed(seed);at(s,0,38);run(s,1);return{first:s.encounters.active&&s.encounters.active.id,s};};
  const a=pick(7),b=pick(7);assert.ok(a.first);assert.equal(a.first,b.first,'same seed, same pick');const seen=new Set([3,4,5,6,7,8,9,10,11,12,13,14].map(n=>pick(n).first));assert.ok(seen.size>1,'different seeds pick differently: '+[...seen]);
  const x=ex(a.s,{cmd:'encounter.explain'});assert.equal(x.active,a.first);assert.equal(x.encounters.filter(e=>e.status==='active').length,1);assert.ok(x.log.some(l=>l.verdict==='selected'&&/by seed 7/.test(l.why)));
  assert.ok(x.encounters.filter(e=>/amb/.test(e.id)&&e.id!==a.first).every(e=>/another encounter is running/.test(e.reasons[0])));
});
test('the editor and an agent share one command path: same validation, same undo',()=>{
  const set=newSet(),r=set.exec({cmd:'encounter.create',encounter:{name:'Bus stop chat',place:{kind:'street',x:10,z:36}}});assert.equal(r.ok,true);assert.equal(r.id,'enc.bus-stop-chat');
  assert.equal(set.exec({cmd:'encounter.validate',id:r.id}).ok,true);assert.equal(set.exec({cmd:'encounter.get',id:r.id}).encounter.rev,1);assert.equal(set.exec({cmd:'encounter.list'}).encounters.length,3);
  const bad=set.exec({cmd:'encounter.create',encounter:{id:'enc.broken',name:'B',actors:[{role:'x',ref:'ped.nobody'}],beats:[{id:'b1',role:'x',text:'t',choices:[{id:'c1',label:'l',outcome:'nope'}]}]}});assert.equal(bad.ok,false);assert.match(bad.msg,/no person "ped.nobody"/);assert.equal(set.list.length,3);
  assert.equal(set.exec({cmd:'encounter.undo'}).ok,true);assert.equal(set.list.length,2);
});
