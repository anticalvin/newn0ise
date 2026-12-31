import test from 'node:test';
import assert from 'node:assert/strict';
import {RuleWorld,validateMissionCheckpoint} from '../src/core/rules.js';
import {readSaveFile,saveFile} from '../src/core/projectstore.js';

const rules = [
  {when:{event:'mission.started',mission:'course'}, then:[{objective:'a',text:'Collect token'},{objective:'b',text:'Wait'},{timer:'finish',seconds:5},{add:'starts'},{lock:'door',msg:'Wait'}]},
  {id:'token',once:true,when:{event:'token'},then:[{add:'tokens'},{set:'got'},{done:'a'}]},
  {when:{event:'zone.enter',zone:'start',actor:'player'},then:[{add:'visits'}]},
  {when:{event:'timer',timer:'finish'},then:[{done:'b'},{unlock:'door'},{complete:'Done'}]},
];
const records = [
  {id:'course',prefab:'logic.mission',parameters:{title:'Course',limit:20,autostart:true,rules:JSON.stringify(rules)}},
  {id:'z',prefab:'logic.zone',parameters:{zone:'start',size:[5,5,5]}},
  {id:'door',prefab:'test.door'},
];
function create(checkpoint) {
  const seen=[], handlers=new Set(), events={on:(_,fn)=>{handlers.add(fn);return()=>handlers.delete(fn);},emit:(type,data)=>{const e={type,...data};seen.push(e);for(const fn of handlers)fn(e);}};
  const vec={x:0,y:0,z:0,clone(){return this;}};
  const obj={updateMatrixWorld(){},worldToLocal:v=>v,getWorldPosition:()=>({x:100,y:0,z:100,clone(){return this;}}),position:vec};
  const app={events,entities:{recs:new Map(records.map(r=>[r.id,r])),rt:new Map([['z',{object:obj}]])},player:{id:'player',pos:vec},restoreMissionCheckpoint:checkpoint};
  const entries=new Map([['door',{obj,locked:null}]]), world=new RuleWorld(app,{entries}); world.hud=()=>{};
  return {world,events,seen,entries};
}

test('durable authored mission resumes exact clock, once rules, objectives, zone occupancy and interaction lock without startup replay',()=>{
  let a=create(); a.events.emit('token',{}); a.world.tick(2.125);
  const saved=JSON.parse(JSON.stringify(a.world.checkpoint()));
  const legacy=a.world.snapshot();
  assert.equal(legacy[0].seconds,2.1); assert.equal(saved.clock,2.125);
  assert.equal(saved.missions[0].elapsed,2.125);
  assert.deepEqual(saved.missions[0].fired,['token']);
  assert.deepEqual(saved.missions[0].timers,[{id:'finish',at:5}]);
  assert.equal(saved.missions[0].counts.visits,1);
  assert.equal(saved.locks[0].message,'Wait');
  a=create(saved);
  assert.deepEqual(a.seen,[]);
  assert.equal(a.entries.get('door').locked,'Wait');
  a.world.tick(100); a.events.emit('token',{});
  assert.equal(a.world.t,2.125);
  a.world.resumeCheckpoint(); a.events.emit('token',{}); a.world.tick(2.8);
  let m=a.world.find('course'); assert.equal(m.status,'active'); assert.equal(m.counts.tokens,1); assert.equal(m.counts.starts,1); assert.equal(m.counts.visits,1);
  a.world.tick(.075); assert.equal(m.status,'complete'); assert.equal(m.obj.get('a').done,true); assert.equal(m.obj.get('b').done,true);
  assert.equal(a.entries.get('door').locked,null); assert.equal(a.seen.filter(e=>e.type==='mission.complete').length,1); a.world.tick(60); assert.equal(a.seen.filter(e=>e.type==='mission.complete').length,1);
  // Completed slots are still complete and terminal; loading does not repeat their completion event.
  const b=create(a.world.checkpoint()); b.world.resumeCheckpoint(); b.world.tick(1); assert.equal(b.world.find('course').status,'complete'); assert.equal(b.seen.length,0);
  assert.equal(saved.missions[0].status,'active'); assert.equal(saved.missions[0].objectives[1].done,false);
});

test('preflight rejects invalid version, corrupt timer, invented fired key, missing mission, changed definitions and unsafe nested data',()=>{
  const state=create().world.checkpoint();
  for (const mutate of [
    s=>s.version=9, s=>s.clock=-1, s=>s.missions[0].timers[0].at=null,
    s=>s.missions[0].fired.push('invented'), s=>s.missions.pop(),
    s=>s.missions[0].definition='wrong',s=>s.missions[0].flags=JSON.parse('{"__proto__":{"x":1}}'),
    s=>s.inside.push({zone:'fake',kind:'player',id:'player'}),s=>s.locks[0].id='fake',
  ]) { const s=structuredClone(state);mutate(s);assert.throws(()=>validateMissionCheckpoint(s,records),/Mission checkpoint/); }
  assert.deepEqual(validateMissionCheckpoint(state,records),state);
  const old={project:'p',slot:1,scene:{entities:records},missions:[{status:'active'}],mode:'explore'};
  const a=readSaveFile(saveFile(old)); assert.equal(a.missionState,undefined);assert.deepEqual(a.missions,old.missions);
  const versioned={...old,missionState:state}; assert.deepEqual(readSaveFile(saveFile(versioned)).missionState,state);
  assert.throws(()=>readSaveFile(saveFile({...versioned,mode:'edit'})),/Play save/);
  assert.throws(()=>readSaveFile(saveFile({...versioned,missionState:{...state,version:2}})),/checkpoint/);
});
