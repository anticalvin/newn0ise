// Author-created, versioned locomotion settings for the native local Blank actor.
// Absence means the previous global Tune behavior, not a migrated guess.
import {DEFAULTS,TUNE} from './tune.js';
import {unarmedBlankRoute} from './locomotion.js';

export const MOVEMENT_FIELDS=Object.freeze({
  walk:['Walk · m/s',.7,3.5,.1],jog:['Jog · m/s',1.5,6,.1],run:['Sprint · m/s',2.5,10,.1],
  accel:['Acceleration',8,70,1],decel:['Braking',8,70,1],airAccel:['Air control',0,24,.5],
  jump:['Jump speed',4,10,.1],gUp:['Gravity · hold',12,38,1],gCut:['Gravity · release',20,66,1],gDown:['Gravity · fall',18,60,1],
  coyote:['Coyote window · s',.04,.25,.01],jbuf:['Jump buffer · s',.04,.25,.01],
  distance:['Camera distance · m',2.5,8,.1],camFollow:['Follow lag · s',.02,.3,.01],camFollowY:['Vertical lag · s',.04,.5,.01],
  camRot:['Orbit smoothing',10,50,1],camZoom:['Zoom smoothing',3,22,.5],fov:['View FOV · °',45,85,1],shake:['Camera motion',0,1,.05]
});
const defaults=Object.fromEntries(Object.keys(MOVEMENT_FIELDS).map(k=>[k,k==='distance'?5.2:DEFAULTS[k]]));
const profile=(over={})=>Object.freeze({version:1,...defaults,...over});
export const MOVEMENT_PRESETS=Object.freeze({
  balanced:profile(),
  responsive:profile({walk:1.8,jog:4,run:6.6,accel:42,decel:48,airAccel:14,jump:7.4,camFollow:.06,camFollowY:.10,camRot:37,camZoom:14,distance:4.8,shake:.45}),
  deliberate:profile({walk:1.5,jog:2.9,run:5.2,accel:20,decel:24,airAccel:8,jump:6.6,camFollow:.13,camFollowY:.24,camRot:23,distance:5.5,shake:.65}),
  parkour:profile({jog:4.6,run:8.4,accel:46,decel:52,airAccel:19,jump:8.6,coyote:.16,jbuf:.18})
});
export function checkMovement(value) {
  if(value==null)return null;
  if(typeof value!=='object'||Array.isArray(value)||value.version!==1)throw Error('Unsupported movement profile (expected version 1).');
  for(const k of Object.keys(value))if(k!=='version'&&!Object.hasOwn(MOVEMENT_FIELDS,k))throw Error('Unknown movement property '+k+'.');
  const out={version:1};
  for(const [key,[name,min,max]] of Object.entries(MOVEMENT_FIELDS)){
    const n=value[key];if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error(name+' must be between '+min+' and '+max+'.');out[key]=n;
  }
  if(!(out.walk<=out.jog&&out.jog<=out.run))throw Error('Walk must not exceed jog, and jog must not exceed sprint.');
  if(out.gCut<out.gUp)throw Error('Released jump gravity must be at least held jump gravity.');
  return out;
}
export function authoredMovement(actor){return unarmedBlankRoute(actor)?actor.app.lv?.movement||null:null;}
export function playerMovement(actor){return authoredMovement(actor)||TUNE;}
export function canAuthorMovement(a){return !!(a.level&&a.mode==='edit'&&a.terrain?.preset==='blank'&&!a.worldGen&&!a.geo?.active&&!a.play?.playing);}
export function movementCommand(a,core,c){
  if(c.cmd==='movement.get')return {ok:true,profile:a.lv.movement?structuredClone(a.lv.movement):null,presets:structuredClone(MOVEMENT_PRESETS),fields:structuredClone(MOVEMENT_FIELDS),editable:canAuthorMovement(a),active:!!authoredMovement(a.player)};
  if(!canAuthorMovement(a))return {ok:false,code:'movement.edit',msg:'Stop Play in a native Blank level to author the player controller.'};
  let next;
  try{
    if(Object.hasOwn(c,'preset')&&Object.hasOwn(c,'profile'))throw Error('Choose either a preset or a profile.');
    if(Object.hasOwn(c,'preset')){if(c.preset==='legacy')next=null;else if(Object.hasOwn(MOVEMENT_PRESETS,c.preset))next=checkMovement(MOVEMENT_PRESETS[c.preset]);else throw Error('Unknown movement preset.');}
    else if(Object.hasOwn(c,'profile'))next=checkMovement(c.profile);else throw Error('Movement profile or preset is required.');
  }catch(e){return {ok:false,code:'movement.invalid',msg:e.message};}
  const before=structuredClone(a.lv.movement||null),put=p=>{a.lv.movement=p?structuredClone(p):null;};
  if(JSON.stringify(before)!==JSON.stringify(next)){put(next);core.push({label:'movement.set',undo:()=>put(before),redo:()=>put(next)});}
  return {ok:true,msg:next?'Player movement saved in this scene.':'Restored scene to legacy Tune defaults.',profile:structuredClone(next)};
}
