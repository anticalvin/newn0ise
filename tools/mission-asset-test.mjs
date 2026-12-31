import test from 'node:test';import assert from 'node:assert/strict';
import {checkpointRules,readCheckpointRules} from '../src/core/checkpoint-authoring.js';
import {checkRules,RuleWorld} from '../src/core/rules.js';
import {MISSION_ASSET_FORMAT,MISSION_ASSET_VERSION,validateMissionAsset,exportMissionAsset,resolveMissionAsset,missionAssetCommand} from '../src/core/mission-asset.js';

const zone=(id,name)=>({id,prefab:'logic.zone',parameters:{zone:name,size:[3,2,3]}}),
  old=[zone('old-start','First door'),zone('old-end','A–B courtyard')],
  dest=[zone('new-start','First door'),zone('new-end','A–B courtyard')],
  steps=[{zone:'old-start',text:'First'},{zone:'old-end',text:'Second'}];
const record={id:'old-course',prefab:'logic.mission',parameters:{title:'Courtyard',limit:90,autostart:true,rules:JSON.stringify(checkpointRules('old-course',steps,old))}};
const asset=exportMissionAsset(record,[record,...old]);

test('versioned file is independent of source IDs and narrows to the exact canonical compiler',()=>{
  assert.equal(asset.format,MISSION_ASSET_FORMAT);assert.equal(asset.version,MISSION_ASSET_VERSION);
  assert.deepEqual(asset.checkpoints,[{anchor:'First door',text:'First'},{anchor:'A–B courtyard',text:'Second'}]);
  assert.equal(JSON.stringify(asset).includes('old-'),false);assert.deepEqual(validateMissionAsset(JSON.stringify(asset)),asset);
  assert.throws(()=>exportMissionAsset({...record,parameters:{...record.parameters,rules:'[]'}},old),/at least one checkpoint/);
  assert.throws(()=>exportMissionAsset({...record,parameters:{...record.parameters,rules:'[{"when":{"event":"mission.started"},"then":[{"say":"custom"}]}]'}},old),/custom or legacy/);
  assert.throws(()=>exportMissionAsset(record,[old[0]]),/missing Trigger zone/);
});
test('malformed, oversized, future-version and executable fields are rejected',()=>{
  for(const bad of [{...asset,version:2},{...asset,autostart:'true'},{...asset,limit:-1},{...asset,limit:Infinity},{...asset,checkpoints:[]},{...asset,checkpoints:[...Array(25)].map(()=>asset.checkpoints[0])},{...asset,checkpoints:[{anchor:'x',text:'ok',script:'malicious'}]},JSON.stringify(asset).slice(3),' '.repeat(65537)]){
    assert.throws(()=>validateMissionAsset(bad));
  }
});
test('resolution pinpoints a missing anchor, ambiguity, reused target and wrong prefab; explicit renamed bindings work',()=>{
  const no=resolveMissionAsset(asset,[dest[0]]);assert.equal(no.ok,false);assert.match(no.issues[0].msg,/Checkpoint 2.*Missing zone/);
  const ambiguous=resolveMissionAsset(asset,[...dest,zone('third','First door')]);assert.equal(ambiguous.ok,false);assert.match(ambiguous.issues[0].msg,/Multiple zones/);
  const duplicate=resolveMissionAsset(asset,dest,['new-start','new-start']);assert.match(duplicate.issues[0].msg,/different zone/);
  const nonZone=resolveMissionAsset(asset,[...dest,record],['new-start','old-course']);assert.match(nonZone.issues[0].msg,/not an existing Trigger zone/);
  const valid=resolveMissionAsset(asset,[zone('a','renamed'),zone('b','other')],['a','b']);assert.equal(valid.ok,true);assert.deepEqual(valid.mapping.map(m=>m.zone),['a','b']);
});
test('command preflight is read-only, exact import reuses, target edits are explicit, and RuleWorld executes native rules',()=>{
  const recs=new Map(dest.map(x=>[x.id,structuredClone(x)])),history=[];
  const app={level:true,mode:'edit',entities:{recs,get:id=>recs.get(id)}};
  const core={entityCmd(c){history.push(c);if(c.cmd==='entity.create'){recs.set(c.id,{id:c.id,prefab:c.prefab,parameters:c.parameters});}else recs.get(c.id).parameters=c.parameters;return {ok:true,id:c.id};}};
  const call=(cmd,extra={})=>missionAssetCommand(app,core,{cmd,...extra});
  const before=structuredClone([...recs.values()]);
  assert.equal(call('mission.asset.check',{asset}).ok,true);
  assert.equal(call('mission.asset.import',{asset,bindings:['new-start','unavailable']}).ok,false);
  assert.equal(history.length,0);assert.deepEqual([...recs.values()],before);
  const imported=call('mission.asset.import',{asset});assert.equal(imported.ok,true);
  assert.equal(history.length,1);assert.equal(recs.size,3);assert.equal(call('mission.asset.import',{asset}).reused,true);assert.equal(history.length,1);
  const r=recs.get(imported.id),rules=JSON.parse(r.parameters.rules);
  assert.deepEqual(checkRules(rules),[]);assert.deepEqual(readCheckpointRules(r.id,r.parameters.rules),[{zone:'new-start',text:'First'},{zone:'new-end',text:'Second'}]);
  assert.deepEqual(call('mission.asset.export',{id:r.id}).asset,asset);
  const listeners=[],events={on:(_k,f)=>{listeners.push(f);return ()=>{}},emit:(type,d)=>listeners.forEach(f=>f({type,...d}))};
  const w=new RuleWorld({entities:{recs:new Map([[r.id,r]])},events,player:{id:'player'}},{entries:new Map()});const m=w.find(r.id);
  assert.equal(m.status,'active');events.emit('zone.enter',{actor:'player',zoneId:'new-end'});assert.equal(m.status,'active');
  events.emit('zone.enter',{actor:'player',zoneId:'new-start'});events.emit('zone.enter',{actor:'player',zoneId:'new-end'});assert.equal(m.status,'complete');
  assert.equal(history.length,1);
  recs.set('legacy',{...record,id:'legacy'});
  assert.equal(call('mission.asset.import',{asset,target:'legacy'}).ok,false);assert.equal(history.length,1);
  app.mode='explore';assert.equal(call('mission.asset.import',{asset}).ok,false);
});
