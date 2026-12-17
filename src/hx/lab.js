import {createStrands} from '../strands.js';
import {portraitBackground} from '../portrait-background.js';
/* HUMAN laboratory: the shared human runtime on the real character. One persistent person: groom (follicles + length field) with v2 strand dynamics
   and a dedicated anisotropic hair material, a living standing pose (contrapposto, breathing from the physiology model, postural sway), gaze with
   saccades and blinks from gaze.js, FACS face from face.js, muscle and joint correctives from deform.js, wind and gravity from env.js. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createHuman} from '../human.js';
import {applyCut,HAIRCUTS,BEARDS,grow,HAIR_TYPES,serializeGroom} from './groom.js';
import {createEnvironment} from './env.js';
import {createGaze,stepGaze} from './gaze.js';
import {createFaceDriver} from './face.js';
import {loadRigLogic} from './riglogic.js';import {createRigFaceBridge} from './riglogic-face.js';
import {createPhysiology,stepPhysiology} from './physiology.js';
import {createDeformer} from './deform.js';

const $=s=>document.querySelector(s),canvas=$('#c'),mobile=matchMedia('(max-width:700px)').matches||/Android|iPhone/.test(navigator.userAgent);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(mobile?1.6:2,Math.max(devicePixelRatio,mobile||innerWidth*innerHeight>1200000?1:1.5)));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.02;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();// Soft out-of-focus studio backdrop, generated once in sRGB.
scene.background=portraitBackground(THREE);
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.18;
const camera=new THREE.PerspectiveCamera(24,1,.02,50);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=.25;controls.maxDistance=6;

/* lighting: warm soft key (camera left, high), warm-orange bounce from below (the shirt), cool-neutral rim behind, dim fill. No grading or bloom. */
const key=new THREE.SpotLight('#ffe6cb',10.5,0,.5,.95,2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00022;key.shadow.normalBias=.0055;key.shadow.radius=3;
const rim=new THREE.DirectionalLight('#ffe0bd',1.1),fill=new THREE.DirectionalLight('#dfe6ef',.24),bounce=new THREE.PointLight('#ffb48a',.12,1.6,2);
scene.add(key,key.target,rim,rim.target,fill,fill.target,bounce);
const ground=new THREE.Mesh(new THREE.CircleGeometry(3,48).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.35}));ground.receiveShadow=true;scene.add(ground);

const state=readLab()||{base:'female',cut:'ponytail',type:'wavy',beard:'clean',wind:0,gravity:1,wet:0,view:'portrait'};
function readLab(){
  try{
    const data=JSON.parse(localStorage.getItem('n0.human.lab')||localStorage.getItem('n0.human')||'null');
    if(data?.cut && !data.hair)return data;
  }catch{}
}
const env=createEnvironment({seed:3,wind:{dir:[1,0,-.35],speed:0,gust:.6,turbulence:.35}});
import {createHairRuntime} from './hair-runtime.js';
import {createStance} from './living.js';
let H,face,gaze,deform,physio,hi,live,locks;
function setupHair(){locks.setupHair();}
function refreshGuides(){locks.refreshGuides();}
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),1800);};


/* ---------------- boot ---------------- */
async function boot(){
  H=await createHuman({THREE,onTex:()=>{}});hi=H.bones.findIndex(b=>b.name==='head');
  const S=H.S;H.setBase(state.base);S.ident=state.base==='male'?'Strong':'Defined';S.identK=.58;S.asym=.22;S.race={african:.23,asian:.30,caucasian:.47};S.tone=.56;S.age=.46;S.iris=1.11;S.seed=4;
  S.hair={style:'none',color:'#2a1a10'};S.brows={style:'eyebrow007',color:state.base==='male'?'#1c140e':'#2a1a10'};S.skin=state.base==='male'?'#a9785c':'#b98b70';S.eye='#4a2c18';
  S.top={style:'polo',color:'#97351d'};S.bottom={style:'trousers',color:'#2b2a26'};S.suit={style:'none',color:'#ffffff'};S.shoes={style:H.lib&&H.lib.shoes?'shoes05':'none',color:'#1a1a1a'};S.pose='A-pose';
  S.suit.style=state.base==='female'?'female_casualsuit02':'male_casualsuit02';
  await H.apply();await H.outfit();H.setTier(mobile?'High':'Cinematic');scene.add(H.root);H.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  physio=createPhysiology(3);
  live=createStance(H,physio);
  locks=createHairRuntime({H,scene,mobile,state,env,save});
  createStrands({THREE,H,bump:()=>{}}).refresh();
  gaze=createGaze(5);face=createFaceDriver({H});face.setAU('AU25',.18);face.setAU('AU12',.06);
  /* dev only: ?dna=<same-origin path to a DNA JSON> drives smile, blink, brows and jaw from a RigLogic rig (docs/RIGLOGIC.md). Missing or invalid file: the morph rig is untouched. */
  {const u=new URLSearchParams(location.search).get('dna');if(u&&!/^[a-z][a-z0-9+.-]*:|^\/\//i.test(u))loadRigLogic(u,{onError:e=>console.warn('RigLogic DNA not used:',e.message)}).then(r=>{if(r)face.rigBridge=createRigFaceBridge(r);});}
  try{deform=createDeformer({THREE,H});H.root.traverse(o=>{if(o.isSkinnedMesh&&o!==H.body&&o.material&&!o.material.isShaderMaterial)deform.patch(o.material);});}catch(e){console.warn('deformer',e);}
  H.root.updateMatrixWorld(true);setupHair();ui();setView(state.view,true);$('#load').classList.add('off');document.body.classList.add('ready');$('#panel').removeAttribute('inert');loop();
}
/* ---------------- camera views ---------------- */
function headPos(o=new THREE.Vector3()){H.bones[hi].getWorldPosition(o);return o.add(new THREE.Vector3(0,.07,.02));}
function setView(v,snap){state.view=v;const h=headPos();let tgt,pos;
  if(v==='portrait'){tgt=h.clone().add(new THREE.Vector3(0,-.043,0));pos=tgt.clone().add(new THREE.Vector3(-.17,.012,.82));}
  else if(v==='profile'){tgt=h.clone();pos=tgt.clone().add(new THREE.Vector3(.62,0,.05));}
  else{tgt=new THREE.Vector3(0,h.y*.53,0);pos=new THREE.Vector3(-.7,h.y*.62,4.6);}
  if(snap){camera.position.copy(pos);controls.target.copy(tgt);}camAnim={from:camera.position.clone(),to:pos,tf:controls.target.clone(),tt:tgt,k:snap?1:0};$$('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===v));save();}
let camAnim=null;const $$=s=>document.querySelectorAll(s);
function lights(){const h=headPos();key.position.set(h.x-1.48,h.y+.72,h.z+.53);key.target.position.copy(h);key.target.updateMatrixWorld();
  key.shadow.camera.near=.3;key.shadow.camera.far=6;rim.position.set(h.x+1.6,h.y+.5,h.z-1.4);rim.target.position.copy(h);fill.position.set(h.x+1,h.y-.2,h.z+1.5);fill.target.position.copy(h);bounce.position.set(h.x,h.y-.42,h.z+.35);
  locks.light(key,rim,h);}

/* ---------------- frame loop ---------------- */
let last=performance.now(),fps=60,frameMs=0;const eL=new THREE.Vector3(),eR=new THREE.Vector3(),hf=new THREE.Vector3();
function loop(){requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;const f0=now;
  env.step(dt);env.wind.speed=state.wind;stepPhysiology(physio,dt,{speed:0,temperature:env.temperature});
  H.bones.find(b=>b.name==='eye.L').getWorldPosition(eL);H.bones.find(b=>b.name==='eye.R').getWorldPosition(eR);
  H.bones[hi].getWorldDirection(hf);
  const gz=stepGaze(gaze,dt,{target:[camera.position.x,camera.position.y,camera.position.z],eyeL:[eL.x,eL.y,eL.z],eyeR:[eR.x,eR.y,eR.z],headFwd:[0,0,1],luminance:180,exertion:physio.exertion});
  const p0=performance.now();live.stance(dt,gz);const p1=performance.now();face.update(dt,gz,physio);const p2=performance.now();H.root.updateMatrixWorld(true);const p3=performance.now();
  if(H.measure.version!==locks.data.lastShape)setupHair();
  if(deform)deform.update(dt);const p4=performance.now();locks.stepHair(dt);lights();const p5=performance.now();
  if(camAnim){camAnim.k=Math.min(1,camAnim.k+dt*2.2);const e=1-Math.pow(1-camAnim.k,3);camera.position.lerpVectors(camAnim.from,camAnim.to,e);controls.target.lerpVectors(camAnim.tf,camAnim.tt,e);if(camAnim.k>=1)camAnim=null;}
  controls.update();renderer.render(scene,camera);const p6=performance.now();const P=window.__prof||(window.__prof={});for(const [k,v] of [['stance',p1-p0],['face',p2-p1],['mw',p3-p2],['deform',p4-p3],['hair',p5-p4],['render',p6-p5]])P[k]=(P[k]||v)*.9+v*.1;frameMs=frameMs*.9+(performance.now()-f0)*.1;fps=fps*.95+(1/Math.max(dt,1e-3))*.05;
  const t=live.time,{hairMs,sim,B}=locks.data;
  if((t*4|0)!==(stats.k|0)){stats.k=t*4;$('#stats').textContent=`${fps.toFixed(0)} fps · frame ${frameMs.toFixed(1)} ms · hair ${hairMs.toFixed(1)} ms · ${sim.n} guides · ${B.n} strands · breath ${physio.breathRate.toFixed(0)}/min`;}}
const stats={k:0};
function size(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?34:24;camera.updateProjectionMatrix();}
addEventListener('resize',size);size();

/* ---------------- UI: every control drives the runtime ---------------- */
function save(){const {groom}=locks.data;try{state.groom=groom?serializeGroom(groom):null;localStorage.setItem('n0.human.lab',JSON.stringify(state));}catch(e){}}
function chips(el,items,cur,on){el.innerHTML='';for(const [k,l] of items){const b=document.createElement('button');b.textContent=l;b.dataset.k=k;b.className=k===cur?'on':'';b.onclick=()=>{el.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));on(k);};el.appendChild(b);}}
function ui(){
  const {groom,F,hid,Fb,beard,hair}=locks.data;
  chips($('#cuts'),Object.entries(HAIRCUTS).map(([k,v])=>[k,v.label]),state.cut,k=>{state.cut=k;applyCut(groom,F,hid,HAIRCUTS[k]);refreshGuides();toast(HAIRCUTS[k].label+' · same hairline, same hair');});
  chips($('#types'),Object.keys(HAIR_TYPES).map(k=>[k,k[0].toUpperCase()+k.slice(1)]),state.type,k=>{state.type=k;hid.type=k;refreshGuides();});
  chips($('#base'),[['female','Female'],['male','Male']],state.base,async k=>{state.base=k;state.groom=null;state.cut=k==='male'?'crew':'bun';/* not save(): it re-serialises the live groom, so the new body reloaded the old (long) length field while the chip said Crew cut */try{localStorage.setItem('n0.human.lab',JSON.stringify(state));}catch(e){}location.reload();});
  $('#beardRow').style.display=state.base==='male'?'':'none';
  chips($('#beards'),Object.entries(BEARDS).map(([k,v])=>[k,v.label]),state.beard,k=>{state.beard=k;if(beard){applyCut(beard,Fb,hid,BEARDS[k]);hair.painted=false;save();}});
  $('#grow').onclick=()=>{grow(groom,F,hid,30);if(beard)grow(beard,Fb,hid,30);refreshGuides();toast('+30 days of growth');};
  const sl=(id,k,f=v=>v)=>{const e=$(id);e.value=state[k];e.oninput=()=>{state[k]=f(+e.value);save();};};
  sl('#wind','wind');sl('#grav','gravity');sl('#wet','wet');
  $$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
  $('#flex').onclick=()=>{if(!deform)return;const on=!$('#flex').classList.contains('on');$('#flex').classList.toggle('on',on);deform.setActivation('biceps',on?1:0);deform.setActivation('pectoral',on?.6:0);};
  $('#editCharacter').onclick=()=>{
    const look=structuredClone(H.S);
    look.expr={};look.pose='At ease';
    look.hair.style=({crew:'short03',buzz:'short03',quiff:'short02',undercut:'short02',bob:'bob01',long:'long01',layered:'long01',shoulder:'bob02',shaved:'none'})[state.cut]||'ponytail01';
    if(state.cut!=='shaved')look.liveHair={...state,groom:serializeGroom(locks.data.groom),clump:.35,length:1,recession:state.base==='male'?.12:0,wisps:.65};
    try{sessionStorage.setItem('n0.editCharacter',JSON.stringify(look));location.href='character.html#edit';}
    catch{toast('Device storage is full.');}
  };
  $('#panelT').onclick=()=>$('#panel').classList.toggle('min');
}
$('#panel').setAttribute('inert','');
boot().catch(e=>{console.error(e);const l=$('#load');l.classList.add('err');l.textContent='Could not load the character: '+e.message+'. Check your connection and try again.';const r=document.createElement('button');r.className='rt';r.type='button';r.textContent='Retry';r.onclick=()=>location.reload();l.append(r);r.focus();});
window.__hx={camera,controls,get H(){return H;},get sim(){return locks.data.sim;},get groom(){return locks.data.groom;},state,env};
