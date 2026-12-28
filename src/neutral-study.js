// Standalone visual-only authoring foundation for phone/camera/parcel studies.
// Reuses poserig's named [quaternion, position] snapshots and stock Three
// keyframe interpolation. Never binds a live player, camera, input or save.
import * as THREE from 'three';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

export const NEUTRAL_STUDY_SCHEMA='n0ise.neutral-prop-study.v1';
export const NEUTRAL_KINDS=Object.freeze(['phone','camera','parcel']);
const ANCHORS={phone:['grip.right','grip.left','surface.screen'],camera:['grip.right','grip.left','surface.lens'],parcel:['grip.right','grip.left','parcel.base']};
const check=(x,message)=>{if(!x)throw new Error(message);};
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const keys=(x,allow,label)=>{check(object(x),label+' must be an object.');for(const k of Object.keys(x))check(allow.includes(k),label+' has unknown field '+k+'.');};
const id=(x,label)=>{check(typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x),label+' needs a stable lowercase id.');return x;};
const boneName=x=>typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,96}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const n=(x,min,max,label,int=false)=>{check(typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max&&(!int||Number.isInteger(x)),label+' must be '+(int?'an integer':'a number')+' from '+min+' to '+max+'.');return x===0?0:x;};
const vec=(x,len,limit,label)=>{check(Array.isArray(x)&&x.length===len,label+' needs '+len+' numbers.');return x.map(v=>n(v,-limit,limit,label));};
function quat(x,label){const q=vec(x,4,1.0001,label),length=Math.hypot(...q);check(Math.abs(length-1)<=0.001,label+' must be a unit quaternion (allowing pose snapshot rounding).');return q;}
function transform(x,label){keys(x,['position_m','quaternion'],label);return {position_m:vec(x.position_m,3,10,label+'.position_m'),quaternion:quat(x.quaternion,label+'.quaternion')};}
function pose(x,label){
  check(object(x),label+' needs named poserig snapshots.');const names=Object.keys(x).sort();check(names.length<=256,label+' exceeds 256 bones.');
  return Object.fromEntries(names.map(name=>{
    check(boneName(name),label+' has an invalid bone name: '+name+'.');const v=x[name];check(Array.isArray(v)&&v.length===7,label+'.'+name+' must be [qx,qy,qz,qw,px,py,pz].');
    return [name,[...quat(v.slice(0,4),label+'.'+name),...vec(v.slice(4),3,10000,label+'.'+name)]];
  }));
}
export function validateNeutralStudy(data){
  keys(data,['schema','rigId','prop','keys','contacts'],'Study');check(data.schema===NEUTRAL_STUDY_SCHEMA,'Unsupported neutral study schema.');
  const rigId=id(data.rigId,'rigId');keys(data.prop,['kind','id','anchors'],'prop');
  const kind=data.prop.kind;check(NEUTRAL_KINDS.includes(kind),'Only neutral phone, camera and parcel studies are supported.');const propId=id(data.prop.id,'prop.id');
  const anchors=data.prop.anchors;check(Array.isArray(anchors)&&anchors.length>=1&&anchors.length<=ANCHORS[kind].length,'Missing or excessive neutral prop anchors.');
  const anchorIds=new Set(),markers=anchors.map(a=>{
    keys(a,['id','position_m','quaternion'],'Anchor');check(ANCHORS[kind].includes(a.id)&&!anchorIds.has(a.id),'Unknown or duplicate anchor: '+a.id+'.');anchorIds.add(a.id);
    return {id:a.id,...transform({position_m:a.position_m,quaternion:a.quaternion},'Anchor '+a.id)};
  });
  check(anchorIds.has('grip.right')||anchorIds.has('grip.left'),'At least one grip contact marker is required.');
  check(Array.isArray(data.keys)&&data.keys.length>=2&&data.keys.length<=240,'Study needs 2–240 authored snapshots.');
  let prev=-1,authoredNames=null;
  const snapshots=data.keys.map((k,i)=>{
    keys(k,['time_ms','prop','pose'],'Key '+i);const time=n(k.time_ms,0,120000,'Key time_ms',true);
    check(i===0?time===0:time>prev,'Key times must begin at zero and be strictly increasing.');prev=time;
    const p=pose(k.pose,'Key '+time+' pose'),names=Object.keys(p);
    if(authoredNames===null)authoredNames=names;
    else check(JSON.stringify(names)===JSON.stringify(authoredNames),'Every key must contain the same complete authored bone set.');
    return {time_ms:time,prop:transform(k.prop,'Key '+time+' prop'),pose:p};
  });
  const contacts=data.contacts??[];check(Array.isArray(contacts)&&contacts.length<=2,'At most two authored hand-support contacts are allowed.');
  const seen=new Set(),usedGrips=new Set(),support=contacts.map(c=>{
    keys(c,['id','anchor','bone','offset_local','max_error_m'],'Contact');const cid=id(c.id,'Contact id');check(!seen.has(cid),'Duplicate contact id: '+cid+'.');seen.add(cid);
    check(anchorIds.has(c.anchor)&&/^grip\.(right|left)$/.test(c.anchor)&&!usedGrips.has(c.anchor),'Contact must name a distinct existing grip marker.');usedGrips.add(c.anchor);
    check(boneName(c.bone),'Invalid contact bone.');return {id:cid,anchor:c.anchor,bone:c.bone,offset_local:vec(c.offset_local,3,10000,'Contact offset_local'),max_error_m:n(c.max_error_m,0,0.1,'Contact max_error_m')};
  });
  return {schema:NEUTRAL_STUDY_SCHEMA,rigId,prop:{kind,id:propId,anchors:markers},keys:snapshots,contacts:support};
}
const tidy=x=>x===0?0:x;
const normalized=q=>new THREE.Quaternion().fromArray(q).normalize().toArray().map(tidy);
export function compileNeutralStudy(input){
  const data=validateNeutralStudy(input),durationMs=data.keys.at(-1).time_ms,times=data.keys.map(k=>k.time_ms/1000),names=Object.keys(data.keys[0].pose),tracks=[],bindings=[];
  const make=(name,readPosition,readQuaternion,bone)=>{
    // UUID-independent track aliases keep serialized clips deterministic and
    // avoid ambiguity when existing rig bone names include punctuation.
    const p=new THREE.VectorKeyframeTrack(name+'.position',times,data.keys.flatMap(readPosition));
    const q=new THREE.QuaternionKeyframeTrack(name+'.quaternion',times,data.keys.flatMap(k=>normalized(readQuaternion(k))));
    tracks.push(p,q);bindings.push({bone,alias:name,position:p.createInterpolant(),quaternion:q.createInterpolant()});
  };
  make('neutral_prop_preview',k=>k.prop.position_m,k=>k.prop.quaternion,null);
  names.forEach((name,i)=>make('neutral_bone_'+String(i).padStart(3,'0'),k=>k.pose[name].slice(4),k=>k.pose[name].slice(0,4),name));
  const clip=new THREE.AnimationClip('neutral-'+data.prop.id,durationMs/1000,tracks);
  const stock=THREE.AnimationClip.toJSON(clip);delete stock.uuid; // stock parser can assign its own transient UUID
  const bindingMap=bindings.map(b=>({bone:b.bone,alias:b.alias}));
  function sample(timeMs){
    check(Number.isFinite(timeMs),'Scrub time must be finite.');const ms=Math.max(0,Math.min(durationMs,timeMs)),t=ms/1000,result={time_ms:ms,prop:null,pose:{}};
    for(const b of bindings){
      const p=Array.from(b.position.evaluate(t),tidy),q=normalized(Array.from(b.quaternion.evaluate(t)));
      if(b.bone===null)result.prop={position_m:p,quaternion:q};else result.pose[b.bone]=[...q,...p];
    }
    return result;
  }
  return {data,durationMs,stockClip:stock,bindingMap,sample};
}
// A key edit returns a fresh validated document; playback never edits key data.
export function putNeutralKey(input,key){
  const data=validateNeutralStudy(input);check(object(key)&&Number.isInteger(key.time_ms)&&key.time_ms>=0&&key.time_ms<=data.keys.at(-1).time_ms,'Key time must be inside the existing clip.');
  data.keys=data.keys.filter(k=>k.time_ms!==key.time_ms).concat([key]).sort((a,b)=>a.time_ms-b.time_ms);
  return validateNeutralStudy(data);
}

// Absolute presentation clock. No per-frame accumulation, no simulation clock.
// Time values are monotonic caller timestamps in milliseconds, e.g. performance.now().
export function createNeutralTransport(durationMs){
  n(durationMs,1,120000,'Duration',true);let playing=false,loop=false,rate=1,at=0,stamp=0;
  const now=t=>n(t,0,Number.MAX_SAFE_INTEGER,'Clock timestamp');
  const clamp=t=>Math.max(0,Math.min(durationMs,t));
  const read=t=>{t=now(t);if(!playing)return at;const raw=at+Math.max(0,t-stamp)*rate;return loop?((raw%durationMs)+durationMs)%durationMs:clamp(raw);};
  return {
    read,
    play(t){t=now(t);if(!playing){stamp=t;playing=true;}return read(t);},
    pause(t){at=read(t);stamp=now(t);playing=false;return at;},
    seek(ms,t){check(Number.isFinite(ms),'Scrub time must be finite.');t=now(t);at=clamp(ms);stamp=t;return at;},
    setRate(v,t){n(Math.abs(v),0.125,4,'Absolute playback rate');check(Number.isFinite(v),'Playback rate must be finite.');at=read(t);stamp=now(t);rate=v;return at;},
    setLoop(v,t){check(typeof v==='boolean','Loop must be boolean.');at=read(t);stamp=now(t);loop=v;return at;},
    get playing(){return playing;}
  };
}

function requiredBones(root,names){
  const map=new Map(),ambiguous=new Set();root.traverse(o=>{if(o.isBone){if(map.has(o.name))ambiguous.add(o.name);else map.set(o.name,o);}});
  for(const name of names)check(map.has(name)&&!ambiguous.has(name),'Missing or ambiguous named bone in preview: '+name+'.');
  return map;
}
// Preview owns its cloned geometry/material resources. Texture/image data are
// shared read-only, never changed/disposed by this module. Source root is untouched.
function cloneOwned(root,owned){
  const c=cloneRig(root);const geoms=new Map(),mats=new Map();
  const copy=(map,old,set)=>{if(!map.has(old)){const item=old.clone();map.set(old,item);set.add(item);}return map.get(old);};
  c.traverse(o=>{
    if(o.isSkinnedMesh)owned.skeletons.add(o.skeleton);
    if(o.geometry?.clone)o.geometry=copy(geoms,o.geometry,owned.geometries);
    if(o.material){const material=m=>m?.clone?copy(mats,m,owned.materials):m;o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);}
  });
  return c;
}
function disposeOwned(owned){for(const s of owned.skeletons)s.dispose();for(const g of owned.geometries)g.dispose();for(const m of owned.materials)m.dispose();}
export function createNeutralPreview(input,{rig,prop,rigId,propId}={}){
  const c=compileNeutralStudy(input),data=c.data;check(rig?.isObject3D&&prop?.isObject3D,'Study preview requires a source rig and neutral prop Object3D.');check(rigId===data.rigId&&propId===data.prop.id,'Rig or prop identity does not match this study.');
  const names=[...new Set([...Object.keys(data.keys[0].pose),...data.contacts.map(x=>x.bone)])];requiredBones(rig,names);
  const owned={geometries:new Set(),materials:new Set(),skeletons:new Set()};let disposed=false;
  try{
    const scene=new THREE.Group(),rigClone=cloneOwned(rig,owned),propClone=cloneOwned(prop,owned),placement=new THREE.Group();placement.name='neutral_prop_preview';scene.add(rigClone,placement);placement.add(propClone);
    // Placement and named anchors share the metre-space prop frame; visual
    // prop's local geometry/transform remains the asset author's own.
    const bones=requiredBones(rigClone,names),markers=new Map();
    for(const a of data.prop.anchors){const m=new THREE.Object3D();m.name='neutral-anchor-'+a.id;m.position.fromArray(a.position_m);m.quaternion.fromArray(normalized(a.quaternion));placement.add(m);markers.set(a.id,m);}
    function seek(timeMs){
      check(!disposed,'Preview has been disposed.');const s=c.sample(timeMs);
      placement.position.fromArray(s.prop.position_m);placement.quaternion.fromArray(s.prop.quaternion);
      for(const [name,v] of Object.entries(s.pose)){const b=bones.get(name);b.quaternion.fromArray(v.slice(0,4));b.position.fromArray(v.slice(4));b.updateMatrix();}
      scene.updateMatrixWorld(true);
      const contacts=data.contacts.map(x=>{
        const a=markers.get(x.anchor).getWorldPosition(new THREE.Vector3()),b=bones.get(x.bone).localToWorld(new THREE.Vector3().fromArray(x.offset_local)),error=a.distanceTo(b);
        return {id:x.id,anchor:x.anchor,bone:x.bone,anchor_m:a.toArray(),support_m:b.toArray(),error_m:error,max_error_m:x.max_error_m,withinTolerance:error<=x.max_error_m};
      });
      return {...s,contacts};
    }
    seek(0);
    return {root:scene,rig:rigClone,prop:propClone,placement,durationMs:c.durationMs,stockClip:c.stockClip,bindingMap:c.bindingMap,seek,transport:createNeutralTransport(c.durationMs),dispose(){if(disposed)return;disposed=true;scene.remove(rigClone,placement);disposeOwned(owned);}};
  }catch(e){disposeOwned(owned);throw e;}
}
