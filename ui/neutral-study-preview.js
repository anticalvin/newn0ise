// Optional local browser authoring bench. Never imports the game, account,
// editor persistence or live Device. Only the independent original fixtures.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createNeutralPreview,validateNeutralStudy,putNeutralKey,NEUTRAL_KINDS} from '../src/neutral-study.js';
import {neutralFixture} from '../src/neutral-study-fixtures.js';

const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],V=(...a)=>new THREE.Vector3(...a);
const fields=['px','py','pz','rx','ry','rz','bx','by','bz'],editFields=fields.map($);
const scene=new THREE.Scene();scene.background=new THREE.Color('#29343a');
scene.add(new THREE.HemisphereLight(0xf6f4e9,0x53626c,.6));
for(const [color,intensity,xyz] of [[0xfff1d9,.9,[-2,3,3]],[0xd2e8ff,.6,[3,1,-2]]]){const l=new THREE.DirectionalLight(color,intensity);l.position.fromArray(xyz);scene.add(l);}
const camera=new THREE.OrthographicCamera(-.35,.35,.35,-.35,.01,10),defaultTarget=V(-.065,.13,.11),target=defaultTarget.clone();
let renderer=null,controls=null,resize=null,dirty=true,rendered=0,settingCamera=false,span=.58,angle='hero',focused=false,disposed=false,studioTarget=null,renderLost=false;
const directions={hero:[32,16],front:[0,0],right:[90,0],back:[180,0],top:[0,89.5]};
const markerGroup=new THREE.Group(),markerGeo=new THREE.SphereGeometry(.0025,16,12),markers=Array.from({length:2},()=>{
  const gripMat=new THREE.MeshBasicMaterial({color:'#68deca',depthTest:false}),supportMat=new THREE.MeshBasicMaterial({color:'#f2be73',depthTest:false}),lineMat=new THREE.LineBasicMaterial({color:'#e3c28a',depthTest:false}),lineGeo=new THREE.BufferGeometry();
  lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6),3));
  const a=new THREE.Mesh(markerGeo,gripMat),b=new THREE.Mesh(markerGeo,supportMat),line=new THREE.Line(lineGeo,lineMat),group=new THREE.Group();
  for(const o of [a,b,line])o.renderOrder=10;group.add(a,b,line);markerGroup.add(group);
  return {group,a,b,lineGeo,gripMat,supportMat,lineMat};
});scene.add(markerGroup);
const fixtures=new Map(),records=new Map(),contactRows=new Map();
let activeKind='phone',preview=null,latest=null,current=0,playing=false,showMarkers=true,peaks=new Map(),importEpoch=0;
const selection=()=>records.get(activeKind);
function tell(text,error=false){$('notice').textContent=text;$('notice').dataset.error=String(error);}
function sourceStamp(root){
  // Read-only exact byte digest of the fixture's visible source geometry and
  // transform/material/group state; no object references escape this bench.
  let h=2166136261;const add=a=>{for(const v of a)h=Math.imul(h^v,16777619)>>>0;};const string=s=>add(new TextEncoder().encode(s));
  root.traverse(o=>{string(JSON.stringify([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]));
    if(o.isMesh){const g=o.geometry;string(JSON.stringify(g.groups));for(const a of Object.values(g.attributes))add(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));if(g.index)add(new Uint8Array(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));for(const m of Array.isArray(o.material)?o.material:[o.material])string(JSON.stringify([m.name,m.color?.toArray(),m.roughness,m.metalness,m.visible]));}});
  return h.toString(16).padStart(8,'0');
}
function getFixture(kind){
  if(!fixtures.has(kind)){const f=neutralFixture(kind);f.rigStamp=sourceStamp(f.rig);f.propStamp=sourceStamp(f.prop);fixtures.set(kind,f);}
  return fixtures.get(kind);
}
function getRecord(kind){if(!records.has(kind))records.set(kind,{data:validateNeutralStudy(getFixture(kind).data),undo:[],redo:[],time:0});return records.get(kind);}
function reshape(){
  const rect=$('viewport').getBoundingClientRect();if(!rect.width||!rect.height)return;
  const aspect=rect.width/rect.height,vertical=span*Math.max(1,1/aspect);
  camera.left=-vertical*aspect/2;camera.right=vertical*aspect/2;camera.top=vertical/2;camera.bottom=-vertical/2;camera.updateProjectionMatrix();
  if(renderer){renderer.setSize(Math.round(rect.width),Math.round(rect.height),false);dirty=true;}
}
function setView(name){
  settingCamera=true;
  const [az,el]=directions[name].map(x=>x*Math.PI/180),d=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  camera.position.copy(target).addScaledVector(d,1.5);camera.lookAt(target);camera.zoom=1;
  if(controls){controls.target.copy(target);controls.update();}angle=name;
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));
  $('view-name').textContent=name.toUpperCase()+' / '+(focused?'GRIP MACRO':'ORTHOGRAPHIC');reshape();settingCamera=false;dirty=true;
}
function reframe(center,field,isFocus){
  target.copy(center);span=field;focused=isFocus;setView(directions[angle]?angle:'hero');
}
try{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);studioTarget=pmrem.fromScene(room,.04);scene.environment=studioTarget.texture;scene.environmentIntensity=.65;room.dispose();pmrem.dispose();
  renderer.domElement.setAttribute('aria-label','Interactive neutral prop motion preview');$('viewport').prepend(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minZoom=.5;controls.maxZoom=8;
  controls.addEventListener('change',()=>{dirty=true;if(!settingCamera){angle='custom';all('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));$('view-name').textContent='CUSTOM / ORTHOGRAPHIC';}});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();renderLost=true;pause();$('render-error').hidden=false;$('render-error').textContent='Renderer context lost. Reload this optional preview to restore 3D.';$('render-state').textContent='3D unavailable';});
  $('render-state').textContent='WebGL preview';
}catch(e){controls?.dispose();studioTarget?.dispose();renderer?.dispose();renderer?.domElement?.remove();$('render-state').textContent='3D unavailable';$('render-error').hidden=false;$('render-error').textContent='WebGL 2 is unavailable. The local clip and numeric editor still work.';renderer=null;controls=null;}
resize=new ResizeObserver(reshape);resize.observe($('viewport'));setView('hero');

function measureCandidate(p){
  const result=new Map();for(let i=0;i<=120;i++)for(const c of p.seek(p.durationMs*i/120).contacts){const old=result.get(c.id);if(!old||c.error_m>old.error_m)result.set(c.id,c);}
  return result;
}
function buildRows(sample){
  contactRows.clear();$('contact-readouts').replaceChildren();
  if(!sample.contacts.length){const n=document.createElement('p');n.className='fine';n.textContent='No support contact is authored in this clip.';$('contact-readouts').append(n);return;}
  for(const c of sample.contacts){
    const row=document.createElement('div'),line=document.createElement('div'),name=document.createElement('span'),reading=document.createElement('strong'),limit=document.createElement('p');
    row.className='contact';line.className='contact-line';name.textContent=c.anchor;limit.className='fine';line.append(name,reading);row.append(line,limit);$('contact-readouts').append(row);contactRows.set(c.id,{row,reading,limit});
  }
}
function updateMarkers(sample){
  markerGroup.visible=showMarkers&&sample.contacts.length>0;
  for(const [i,m] of markers.entries()){
    const c=sample.contacts[i];m.group.visible=!!c;if(!c)continue;
    m.a.position.fromArray(c.anchor_m);m.b.position.fromArray(c.support_m);const p=m.lineGeo.attributes.position;p.setXYZ(0,...c.anchor_m);p.setXYZ(1,...c.support_m);p.needsUpdate=true;m.lineGeo.computeBoundingSphere();
    m.supportMat.color.set(c.withinTolerance?'#f2be73':'#ef8e78');m.lineMat.color.copy(m.supportMat.color);
  }
}
function updateReadouts(sample){
  for(const c of sample.contacts){const r=contactRows.get(c.id);if(!r)continue;const p=peaks.get(c.id);r.reading.textContent=(c.error_m*1000).toFixed(2)+' mm';r.row.classList.toggle('bad',!c.withinTolerance);r.limit.textContent='Peak '+(p.error_m*1000).toFixed(2)+' mm / limit '+(c.max_error_m*1000).toFixed(1)+' mm'+(p.withinTolerance?'':' · review clip');}
  updateMarkers(sample);$('grip-focus').disabled=!sample.contacts.length;dirty=true;
}
function keyTicks(){
  const d=selection().data;$('key-ticks').replaceChildren();
  for(const k of d.keys){const e=document.createElement('i');e.className='key-tick';e.dataset.time=String(k.time_ms);e.style.left=(k.time_ms/preview.durationMs*100)+'%';$('key-ticks').append(e);}
  $('key-label').textContent=d.keys.length+' KEYS';$('duration').textContent=(preview.durationMs/1000).toFixed(3);$('time').max=String(preview.durationMs);
}
function setTimeUI(){
  $('time').value=String(current);$('time-label').textContent=(current/1000).toFixed(3);$('edit-time').textContent=current+' MS';
  for(const t of $('key-ticks').children)t.classList.toggle('current',Number(t.dataset.time)===current);
}
const DEG=180/Math.PI;
function angles(q){const e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().fromArray(q),'XYZ');return [e.x*DEG,e.y*DEG,e.z*DEG];}
function setFields(ids,values){ids.forEach((id,i)=>{const q=$(id),val=String(Math.round(values[i]*100)/100);q.value=val;q.dataset.original=val;});}
function fillFields(){
  setFields(fields.slice(0,3),latest.prop.position_m.map(x=>x*1000));setFields(fields.slice(3,6),angles(latest.prop.quaternion));
  fillBoneFields();
}
function fillBoneFields(){const v=latest.pose[$('bone').value];if(v)setFields(fields.slice(6,9),angles(v.slice(0,4)));else for(const id of fields.slice(6))$(id).value='';}
function fillBones(){
  const names=Object.keys(latest.pose),wanted=$('bone').value||'wrist.R';$('bone').replaceChildren();
  for(const name of names){const e=document.createElement('option');e.value=name;e.textContent=name;$('bone').append(e);}if(names.includes(wanted))$('bone').value=wanted;
}
function buttons(){
  const r=selection(),d=r.data,keys=d.keys;for(const e of editFields)e.disabled=playing||(['bx','by','bz'].includes(e.id)&&!Object.keys(latest.pose).length);
  $('bone').disabled=playing||!Object.keys(latest.pose).length;$('write-key').disabled=playing;
  $('delete-key').disabled=playing||current===0||current===preview.durationMs||!keys.some(k=>k.time_ms===current);
  $('undo').disabled=playing||!r.undo.length;$('redo').disabled=playing||!r.redo.length;$('reset').disabled=playing;
  $('previous-key').disabled=!keys.some(k=>k.time_ms<current);$('next-key').disabled=!keys.some(k=>k.time_ms>current);
  $('play').textContent=playing?'Pause':'Play';$('play').setAttribute('aria-pressed',String(playing));
}
function showSample(t,edit=true){
  if(!preview)return;const ms=Math.max(0,Math.min(preview.durationMs,Math.round(t)));current=ms;selection().time=ms;latest=preview.seek(t);
  setTimeUI();updateReadouts(latest);if(edit)fillFields();buttons();
}
function pause(){
  if(!preview)return;if(playing){const t=preview.transport.pause(performance.now());playing=false;showSample(Math.round(t));}else buttons();
}
function seek(t){
  pause();t=Math.max(0,Math.min(preview.durationMs,Math.round(t)));preview.transport.seek(t,performance.now());showSample(t);
}
function activate(kind,data,time){
  const f=getFixture(kind),clean=validateNeutralStudy(data),next=createNeutralPreview(clean,f);
  let peak;try{peak=measureCandidate(next);}catch(e){next.dispose();throw e;}
  // Candidate succeeded completely. Only now replace the current isolated clone.
  if(preview){pause();scene.remove(preview.root);preview.dispose();}
  activeKind=kind;preview=next;peaks=peak;playing=false;scene.add(preview.root);
  const r=getRecord(kind);r.data=clean;current=Math.max(0,Math.min(preview.durationMs,Math.round(time||0)));
  preview.transport.seek(current,performance.now());preview.transport.setRate(Number($('rate').value),performance.now());preview.transport.setLoop($('loop').checked,performance.now());
  latest=preview.seek(current);
  all('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
  buildRows(latest);fillBones();keyTicks();showSample(current);return clean;
}
function choose(kind){
  importEpoch++;if(kind===activeKind&&preview)return;pause();const r=getRecord(kind);activate(kind,r.data,r.time);reframe(defaultTarget,.58,false);tell('Switched to '+kind+' study. Edits stay in this tab.');
}
function push(history,value){history.push(value);if(history.length>32)history.shift();}
function commit(data,kind=activeKind,time=current){
  const r=getRecord(kind),old=r.data;activate(kind,data,time);push(r.undo,old);r.redo.length=0;buttons();
}
function undoRedo(from,to){
  const r=selection();if(!r[from].length)return;try{const d=r[from].at(-1),old=r.data;activate(activeKind,d,current);r[from].pop();push(r[to],old);buttons();tell(from==='undo'?'Undid key edit.':'Redid key edit.');}catch(e){tell(e.message,true);}
}
function checkedValue(id){const e=$(id);if(!e.value.trim()||!Number.isFinite(Number(e.value)))throw new Error('Enter a finite number for '+id+'.');return Number(e.value);}
const edited=id=>$(id).value!==$(id).dataset.original;
function editRotation(q,ids){
  if(!ids.some(edited))return [...q];const a=angles(q).map((x,i)=>edited(ids[i])?checkedValue(ids[i]):x);
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.map(v=>v/DEG),'XYZ')).normalize().toArray();
}
function writeKey(){
  try{
    pause();const exact=preview.seek(current),prop={position_m:exact.prop.position_m.map((v,i)=>edited(fields[i])?checkedValue(fields[i])/1000:v),quaternion:editRotation(exact.prop.quaternion,fields.slice(3,6))},pose=exact.pose,name=$('bone').value;
    if(name&&pose[name])pose[name]=[...editRotation(pose[name].slice(0,4),fields.slice(6)),...pose[name].slice(4)];
    commit(putNeutralKey(selection().data,{time_ms:current,prop,pose}));tell('Key written at '+current+' ms. Inspect support markers and undo if needed.');
  }catch(e){tell(e.message,true);}
}
all('[data-kind]').forEach(b=>b.onclick=()=>{try{choose(b.dataset.kind);}catch(e){tell(e.message,true);}});
all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('frame-all').onclick=()=>reframe(defaultTarget,.58,false);
$('grip-focus').onclick=()=>{const c=latest.contacts[0];if(c)reframe(V(...c.anchor_m).add(V(...c.support_m)).multiplyScalar(.5),.20,true);};
$('markers').onclick=()=>{showMarkers=!showMarkers;$('markers').setAttribute('aria-pressed',String(showMarkers));$('markers').textContent=showMarkers?'On':'Off';updateMarkers(latest);dirty=true;};
$('play').onclick=()=>{if(playing){pause();return;}if(current===preview.durationMs)seek(0);preview.transport.play(performance.now());playing=true;buttons();};
$('time').oninput=()=>seek(Number($('time').value));
$('previous-key').onclick=()=>{const p=selection().data.keys.map(k=>k.time_ms).filter(t=>t<current).at(-1);if(p!==undefined)seek(p);};
$('next-key').onclick=()=>{const p=selection().data.keys.find(k=>k.time_ms>current);if(p)seek(p.time_ms);};
$('rate').onchange=()=>preview.transport.setRate(Number($('rate').value),performance.now());
$('loop').onchange=()=>preview.transport.setLoop($('loop').checked,performance.now());
$('bone').onchange=()=>fillBoneFields();
$('write-key').onclick=writeKey;
$('delete-key').onclick=()=>{try{pause();const d=selection().data;if(current<=0||current>=preview.durationMs||!d.keys.some(k=>k.time_ms===current))return;commit({...d,keys:d.keys.filter(k=>k.time_ms!==current)});tell('Removed key at '+current+' ms. Undo is available.');}catch(e){tell(e.message,true);}};
$('undo').onclick=()=>undoRedo('undo','redo');$('redo').onclick=()=>undoRedo('redo','undo');
$('reset').onclick=()=>{try{commit(getFixture(activeKind).data,activeKind,0);tell('Reset this fixture. Undo is available.');}catch(e){tell(e.message,true);}};
$('export').onclick=()=>{const data=JSON.stringify(selection().data,null,2)+'\n',url=URL.createObjectURL(new Blob([data],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=activeKind+'-study.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);tell('Exported editable '+activeKind+' study JSON.');};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];$('file').value='';if(!file)return;const token=++importEpoch;
  try{if(file.size>1024*1024)throw Error('Study JSON exceeds 1 MiB.');const raw=JSON.parse(await file.text());if(token!==importEpoch||disposed)return;const data=validateNeutralStudy(raw),kind=data.prop.kind;commit(data,kind,0);reframe(defaultTarget,.58,false);tell('Imported editable '+kind+' study. Previous local clip is in Undo.');}
  catch(e){if(token===importEpoch&&!disposed)tell('Import rejected: '+e.message,true);}
};
function draw(now){
  if(disposed)return;requestAnimationFrame(draw);
  if(playing&&preview){const t=preview.transport.read(now);if(!$('loop').checked&&t>=preview.durationMs){pause();seek(preview.durationMs);}else showSample(t,false);}
  if(dirty&&renderer&&!renderLost){dirty=false;renderer.render(scene,camera);rendered++;}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else dirty=true;});
window.addEventListener('pagehide',e=>{pause();if(e.persisted)return;disposed=true;preview?.dispose();controls?.dispose();renderer?.dispose();resize?.disconnect();markerGeo.dispose();studioTarget?.dispose();for(const m of markers){m.lineGeo.dispose();m.lineMat.dispose();m.gripMat.dispose();m.supportMat.dispose();}const g=new Set(),m=new Set();for(const f of fixtures.values())for(const root of [f.rig,f.prop])root.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)for(const x of [].concat(o.material))m.add(x);if(o.isSkinnedMesh)o.skeleton.dispose();});for(const x of g)x.dispose();for(const x of m)x.dispose();});
activate('phone',getRecord('phone').data,0);requestAnimationFrame(draw);
// Read-only diagnostic; no mutable scene/rig objects or persistence handles.
window.__neutralStudy=Object.freeze({status:()=>({kind:activeKind,time_ms:current,playing,keyCount:selection().data.keys.length,prop:structuredClone(latest.prop),pose:structuredClone(latest.pose),contacts:structuredClone(latest.contacts),peak:[...peaks.values()].map(c=>({id:c.id,error_m:c.error_m,withinTolerance:c.withinTolerance})),sourceUnchanged:[...fixtures.values()].every(f=>sourceStamp(f.rig)===f.rigStamp&&sourceStamp(f.prop)===f.propStamp),renderedFrames:rendered,triangles:renderer?.info.render.triangles??0,renderer:!!renderer&&!renderLost,view:angle})});
