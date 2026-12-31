// Portable authored checkpoint missions. This is deliberately a data-only
// interchange format; no scene IDs, scripts, runtime state, or alternate rules
// interpreter are imported. The normal checkpoint compiler remains authoritative.
import {checkpointRules, checkpointZones, readCheckpointRules} from './checkpoint-authoring.js';

export const MISSION_ASSET_FORMAT = 'n0ise.core.mission';
export const MISSION_ASSET_VERSION = 1;
export const MISSION_ASSET_BYTES = 65536;
const fail = (msg,path,code='mission.asset.invalid') => {throw Object.assign(Error(msg),{code,path});};
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x) && [Object.prototype,null].includes(Object.getPrototypeOf(x));
const fields = (value,allowed,path) => {if(!object(value))fail(path+' must be an object.',path);for(const k of Object.keys(value))if(!allowed.includes(k))fail('Unsupported field: '+path+'.'+k,path+'.'+k,'mission.asset.unsupported');};
const str = (value,max,path) => {if(typeof value!=='string'||!value.trim()||value.length>max||value.trim()!==value)fail(path+' must contain 1–'+max+' characters without surrounding whitespace.',path);return value;};

export function validateMissionAsset(raw) {
  let x=raw;
  if(typeof raw==='string'){
    if(new TextEncoder().encode(raw).length>MISSION_ASSET_BYTES)fail('Mission file exceeds 64 KiB.','file');
    try{x=JSON.parse(raw);}catch{fail('Mission file is not valid JSON.','file');}
  }
  fields(x,['format','version','type','title','limit','autostart','checkpoints'],'asset');
  if(x.format!==MISSION_ASSET_FORMAT||x.version!==MISSION_ASSET_VERSION||x.type!=='ordered-checkpoints')fail('Only n0ise ordered-checkpoint mission assets, version 1, are supported.','asset.version','mission.asset.unsupported');
  const title=str(x.title,120,'asset.title');
  if(typeof x.limit!=='number'||!Number.isFinite(x.limit)||x.limit<0||x.limit>3600)fail('Time limit must be 0–3600 seconds.','asset.limit');
  if(typeof x.autostart!=='boolean')fail('Start with Play must be true or false.','asset.autostart');
  if(!Array.isArray(x.checkpoints)||!x.checkpoints.length||x.checkpoints.length>24)fail('Choose 1–24 checkpoints.','asset.checkpoints');
  const checkpoints=x.checkpoints.map((p,i)=>{const path='asset.checkpoints['+i+']';fields(p,['anchor','text'],path);return {anchor:str(p.anchor,32,path+'.anchor'),text:str(p.text,120,path+'.text')};});
  return {format:MISSION_ASSET_FORMAT,version:MISSION_ASSET_VERSION,type:'ordered-checkpoints',title,limit:x.limit,autostart:x.autostart,checkpoints};
}

export function exportMissionAsset(mission,records){
  if(mission?.prefab!=='logic.mission')fail('Select an existing Mission entity.','id');
  const p=mission.parameters, steps=readCheckpointRules(mission.id,p.rules);
  if(!steps?.length)fail(steps===null?'This mission contains custom or legacy rules. Version 1 exports only exact ordered checkpoint courses. No rules were changed.':'Add at least one checkpoint before exporting.','id','mission.asset.unsupported');
  const byId=new Map(checkpointZones(records).map(z=>[z.id,z]));
  return validateMissionAsset({format:MISSION_ASSET_FORMAT,version:MISSION_ASSET_VERSION,type:'ordered-checkpoints',title:p.title,limit:p.limit,autostart:p.autostart,checkpoints:steps.map((s,i)=>{
    const z=byId.get(s.zone);if(!z)fail('Checkpoint '+(i+1)+' is bound to a missing Trigger zone ('+s.zone+').','checkpoints['+i+'].anchor','mission.asset.anchor');
    return {anchor:z.name,text:s.text};
  })});
}

// Names are only an automatic suggestion when unique. Explicit bindings show
// the real target entity IDs, permit renamed zones, and must be distinct.
export function resolveMissionAsset(input,records,bindings){
  const asset=validateMissionAsset(input),zones=checkpointZones(records);
  if(bindings!==undefined && (!Array.isArray(bindings)||bindings.length!==asset.checkpoints.length||bindings.some(x=>typeof x!=='string')))fail('Provide one target zone ID (or an empty string) per checkpoint.','bindings');
  const used=new Set(),issues=[],mapping=[];
  for(let i=0;i<asset.checkpoints.length;i++){
    const {anchor,text}=asset.checkpoints[i],matches=zones.filter(z=>z.name===anchor);
    const value=bindings===undefined?(matches.length===1?matches[0].id:''):bindings[i];
    let diagnostic='';
    if(!value)diagnostic=matches.length>1?'Multiple zones named "'+anchor+'". Choose the intended target.':matches.length===0?'Missing zone "'+anchor+'". Place a Trigger zone or choose an existing one.':'Choose a target zone.';
    else if(!zones.some(z=>z.id===value))diagnostic='Target "'+value+'" is not an existing Trigger zone.';
    else if(used.has(value))diagnostic='Target "'+value+'" is already assigned. Each checkpoint needs a different zone.';
    if(value)used.add(value);
    if(diagnostic)issues.push({path:'bindings['+i+']',msg:'Checkpoint '+(i+1)+': '+diagnostic});
    mapping.push({anchor,text,zone:value,diagnostic});
  }
  return {ok:!issues.length,asset,zones,mapping,issues,msg:issues.length?issues[0].msg:'All '+mapping.length+' checkpoints are ready.'};
}

const compiled = (asset,id,steps,zones) => ({title:asset.title,limit:asset.limit,autostart:asset.autostart,rules:JSON.stringify(checkpointRules(id,steps,zones))});
const same = (a,b) => a.title===b.title && a.limit===b.limit && a.autostart===b.autostart &&
  JSON.stringify(readCheckpointRules(a.id,a.rules))===JSON.stringify(b.steps);

// Bridge to Core.exec, normal entity commands and their existing undo stack.
// Import never writes a mission when a binding is invalid. A second import
// of the exact same bound course returns the existing entity instead.
export const MISSION_ASSET_COMMANDS = {
  'mission.asset.export':'{id} → export a canonical ordered-checkpoint Mission as versioned, named-anchor asset JSON; unsupported custom rules rejected.',
  'mission.asset.check':'{asset, bindings?:[zoneId,...]} → validate an asset and resolve target Trigger zones without changing the scene.',
  'mission.asset.import':'{asset, bindings?:[zoneId,...], target?:missionId} → install a validated mission; same bound course is reused. Explicit target may only replace empty or canonical checkpoint rules. One undo entry.'
};
export function missionAssetCommand(app,core,c){
  try{
    if(!app.level||app.geo?.active||app.mode!=='edit'||app.play?.playing)fail('Open a Blank or editable level and stop Play first.','mode','mission.asset.mode');
    const E=app.entities;
    if(c.cmd==='mission.asset.export')return {ok:true,asset:exportMissionAsset(E.get(String(c.id)),E.recs.values())};
    const plan=resolveMissionAsset(c.asset,E.recs.values(),c.bindings);
    if(c.cmd==='mission.asset.check'||!plan.ok)return {...plan,...(!plan.ok?{code:'mission.asset.anchor'}:{})};
    const steps=plan.mapping.map(m=>({zone:m.zone,text:m.text})),props=plan.asset;
    const identical=r=>r.prefab==='logic.mission'&&same({...r.parameters,id:r.id},{...props,steps});
    if(c.target!==undefined){
      const r=E.get(String(c.target));if(r.prefab!=='logic.mission'||readCheckpointRules(r.id,r.parameters.rules)===null)fail('Target must be an empty or canonical checkpoint Mission; custom or legacy rules were not replaced.','target','mission.asset.unsupported');
      if(identical(r))return {ok:true,id:r.id,reused:true,msg:'Mission already matches the file.'};
      const result=core.entityCmd({cmd:'entity.set',id:r.id,parameters:compiled(props,r.id,steps,plan.zones)});
      return result.ok?{...result,id:r.id,msg:'Updated checkpoint mission.'}:result;
    }
    const existing=[...E.recs.values()].find(identical);
    if(existing)return {ok:true,id:existing.id,reused:true,msg:'Identical bound mission already exists.'};
    let id='mission_course',n=1;while(E.recs.has(id))id='mission_course_'+(++n);
    const result=core.entityCmd({cmd:'entity.create',prefab:'logic.mission',id,tags:['checkpoint-course'],parameters:compiled(props,id,steps,plan.zones)});
    return result.ok?{...result,msg:'Mission imported. Play from spawn to test.'}:result;
  }catch(e){return {ok:false,code:e.code||'mission.asset.invalid',path:e.path||'asset',msg:e.message};}
}
