import {writeBlankHandoff} from './core/creator-body.js';
import {PRINTS} from './prints.js';
import {separate,RETIRED} from './separates.js';
import {bakeCloth} from './clothbake.js';
import {BLOCKS} from './clothshade.js';
import {EXTRAS} from './extras.js';
import {ART} from './art.js';
import {STYLED} from './styled.js';
import {CHAINS,LENGTHS,PENDANTS} from './chain.js';
import {createCinema,createSets} from './cinema.js';
import {draftStore,editable} from './character-draft.js';
import {MZANZI_PRESETS} from '../ui/mzanzi-presets.js';
import {createPreview} from './hx/creator-preview.js';
import {createLiveCloth,CLOTH_DEFAULT} from './hx/cloth-live.js';
import {createMotion} from './hx/motion-live.js';
import {createGpuHair,HAIRFX} from './hx/hair-gpu.js';
import {createLivingHair} from './hx/hair-live.js';
import {createPoseProps} from './hx/pose-props.js';
import {createHeld} from './hx/held.js';import {heldPanel} from './heldpanel.js';
import {GROUPS as POSE_GROUPS,POSE_META} from './hx/poses.js';
import {HAIRCUTS,HAIR_TYPES} from './hx/groom.js';
import {motionPreview} from './figure-motion.js';
import {portraitBackground} from './portrait-background.js';
import {IDENTITY_NAMES} from './identity.js';
import {STARTERS,BUILDS,HAIR_NATURAL,EYES_NATURAL,SKIN_TONES,nearestTone,toneOf,medianPatch,toHex} from './starters.js';
import {HAIRLINES} from './hx/hairline.js';
/* Character creator 2.0. A real rigged human (MakeHuman core assets, CC0) with body and face morphs, expressions, hair, outfits, poses and GLB export.
   Mobile-first: full-screen viewport and a compact bottom sheet. Everything is serialisable (one JSON state), undoable and deterministic when randomised.
   "Open in 3D" hands the rigged GLB to the 3D page. See docs/CHARACTER_AUDIT.md. */
import {createGear,LABELS as GEAR_LABELS,PRESETS as GEAR_PRESETS} from './sdfgear.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createHuman,DEFAULT,STYLE,STATURE,POSES,EXPRESSIONS,ageYears,ageFromYears,TOP_DEFAULTS,BOTTOM_DEFAULTS,OUTER_DEFAULTS} from './human.js';
import {createGamepad} from './gamepad.js';
import {initPen} from './pen.js';
import {createExperimental} from './experimental.js';
import {createFaceSculpt} from './facesculpt.js';
import {createWear,EASE} from './wear.js';
import {createStrands} from './strands.js';
import {COLOURWAYS,SLOTS,SLOT_LABEL,slotOf,buildCatalog,applyPiece,recolour,randomOutfit} from './wardrobe-kit.js';
import {nearestReal} from './hx/wardrobe-migrate.js';
import {STYLES as GROOMS,BEARDS} from './hairgen.js';
import {inkPanel} from './inkpanel.js';
import {EYE_LOOKS} from './portrait.js';
import {PARTS,FACE_PARTS,BODY_PARTS,applyPart,clearPart,missing} from './parts.js';
import {createBodySculpt} from './bodysculpt.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';

const $=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const canvas=$('#fc');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.debug.checkShaderErrors=/[?&]debug\b/.test(location.search);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.05,60);camera.position.set(1.7,1.35,3.2);
const controls=new OrbitControls(camera,canvas);controls.target.set(0,.9,0);controls.enableDamping=true;controls.minDistance=.16;controls.maxDistance=7;controls.maxPolarAngle=Math.PI*.56;
const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55;
const key=new THREE.DirectionalLight(0xfff2e6,2.6);key.position.set(2.5,4,3.5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:2.4,bottom:-.5});key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=3.5;scene.add(key);
const rim=new THREE.DirectionalLight(0xe6edff,1.6);rim.position.set(-3,2.5,-3);scene.add(rim);
const fill=new THREE.DirectionalLight(0xffffff,.5);fill.position.set(-3,1,3);scene.add(fill);
const floor=new THREE.Mesh(new THREE.CircleGeometry(1.4,64),new THREE.MeshStandardMaterial({roughness:.95,metalness:0}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
/* the floor melts into the backdrop, and the backdrop carries a soft pool of light behind the figure (with fine grain, so it never bands) */
{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,20,128,128,127);r.addColorStop(0,'#fff');r.addColorStop(.45,'#bbb');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,256,256);floor.material.alphaMap=new THREE.CanvasTexture(c);floor.material.transparent=true;floor.renderOrder=-1;}
const pools=new Map();function pool(a,b){const k=a+'/'+b;if(pools.has(k))return pools.get(k);const A=new THREE.Color(a),B=new THREE.Color(b),lit=B.clone().lerp(new THREE.Color(0xffffff),A.getHSL({}).l>.6?.35:.09),c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=g.createRadialGradient(256,215,10,256,240,390);r.addColorStop(0,'#'+lit.getHexString());r.addColorStop(.45,'#'+B.getHexString());r.addColorStop(1,'#'+A.getHexString());g.fillStyle=r;g.fillRect(0,0,512,512);
  const d=g.getImageData(0,0,512,512);for(let i=0;i<d.data.length;i+=4){const n=(Math.random()-.5)*3.2;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n;}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;pools.set(k,t);return t;}
let night=matchMedia('(prefers-color-scheme: dark)').matches,bgName=night?'Dark':'Light';
const BGS={Portrait:[0x161617,0x232325],Dark:[0x0b0b0c,0x1c1c1f],Light:[0xeceae6,0xd9d6cf],Grey:[0x6b6b6b,0x585858]};
/* Studio cyc: a neutral grey sweep (soft vignette, no black void) with a shadow-catching floor, so the figure is grounded by its own soft shadow instead of a visible disc. */
const cycTex=(()=>{const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#3c3c3e');gr.addColorStop(.28,'#76767a');gr.addColorStop(.62,'#8e8e91');gr.addColorStop(1,'#4a4a4c');g.fillStyle=gr;g.fillRect(0,0,16,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const floorStd=floor.material,floorShadow=new THREE.ShadowMaterial({opacity:.42,color:0x050506});
let duskBackdrop;
function theme(){const b=BGS[bgName]||BGS.Dark,cyc=bgName==='Cyc';const place=bgName==='Scene'&&setLight.place;scene.background=place?place.background:cyc?cycTex:bgName==='Portrait'&&lightName==='Dusk'?(duskBackdrop??=portraitBackground(THREE)):pool(b[0],b[1]);floor.material=cyc||place?floorShadow:floorStd;floor.scale.setScalar(cyc||place?5:1.7);if(!cyc&&!place)floor.material.color.set(b[1]);document.documentElement.dataset.t=bgName==='Light'?'l':'d';}theme();
/* lighting: direct studio lights with a room environment (default), a softbox look driven almost only by the environment, and a procedural outdoor sky. Nothing is downloaded. */
const sky=(()=>{const s=new THREE.Scene(),m=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y;vec3 top=vec3(.28,.5,.9),hor=vec3(1.,.93,.82),gr=vec3(.18,.17,.15);vec3 c=h>0.?mix(hor,top,pow(h,.5)):mix(hor,gr,pow(-h,.4));float sun=pow(max(dot(p,normalize(vec3(.5,.55,.65))),0.),180.)*14.;gl_FragColor=vec4(c*1.6+vec3(1.,.9,.7)*sun,1.);}'});s.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,16),m));return s;})();
const envRoom=scene.environment,envSky=pm.fromScene(sky,.02).texture;
/* Portrait: a large soft key (area light for soft highlights and wide catchlights), a small shadow-casting key for form, a cool back kicker and a low fill. Grazing: one hard low side light with almost no fill, which is what shows pores, brow and nose relief.
   Both follow the head, so they work on any height. Positions are offsets from the eye midpoint in metres. */
RectAreaLightUniformsLib.init();
const soft=new THREE.RectAreaLight(0xfff1e4,0,1.1,1.1);scene.add(soft);scene.add(key.target);
const strip=new THREE.RectAreaLight(0xcfe0ff,0,.3,1.5);scene.add(strip); /* tall cool strip: Cinematic only, gives eyes a second, rectangular catchlight */
/* Quality tiers. Low: the previous plain look. High: pores, scattering, parallax eyes, one soft area light. Cinematic: 1024 px skin tile, studio HDRI, strip light, 2048 shadows.
   Desktop defaults to Cinematic, phones and tablets to High. Heavy features are not enabled on touch devices unless the user picks them. */
const touchy=matchMedia('(pointer:coarse)').matches||innerWidth<860;
let TIER=localStorage.getItem('n0.figtier');if(!['Low','High','Cinematic'].includes(TIER))TIER=touchy?'High':'Cinematic';
/* CC0 studio HDRI from Poly Haven (studio_small_09, 1k), fetched on demand in the Cinematic tier. Offline or blocked: the built-in room environment stays and the tier still works. */
let envHdr=null,hdrState='idle';
async function loadStudioHdri(){if(envHdr||hdrState==='loading'||hdrState==='failed')return;hdrState='loading';
  try{const f=await (await fetch('https://api.polyhaven.com/files/studio_small_09')).json(),u=f.hdri&&f.hdri['1k']&&f.hdri['1k'].hdr&&f.hdri['1k'].hdr.url;if(!u)throw new Error('no 1k hdr');
    const t=await new HDRLoader().loadAsync(u);t.mapping=THREE.EquirectangularReflectionMapping;envHdr=pm.fromEquirectangular(t).texture;t.dispose();hdrState='ready';setLight(lightName);}
  catch(e){hdrState='failed';console.warn('studio HDRI unavailable, keeping the room environment:',e&&e.message||e);}}
const LIGHTS={Studio:{env:envRoom,ei:.55,key:2.6,rim:1.6,fill:.5},Softbox:{env:envRoom,ei:1.15,key:.9,rim:.5,fill:.4},Outdoor:{env:envSky,ei:1.0,key:2.2,rim:.4,fill:.2},
  Portrait:{env:envRoom,hdr:1,ei:.5,key:1.7,rim:2.4,fill:.35,soft:11,kp:[1.15,.55,1.7],sp:[-.95,.35,1.6],strip:[1.5,.2,-.6,3],rp:[-1.3,.5,-1.7],fp:[1.4,-.1,1.6],tm:THREE.NeutralToneMapping,ex:1.04,bg:[0x161617,0x232325],head:true},
  Dusk:{env:envRoom,ei:.19,key:1.7,rim:1.4,fill:.18,soft:3.8,kp:[-1.5,.75,.5],sp:[-1.3,.52,1.2],strip:[1.2,.4,-.9,3],rp:[1.1,.6,-1.4],fp:[1,-.25,1.6],tm:THREE.NeutralToneMapping,ex:1.02,bg:[0x33251f,0x50382b],head:true},
  Showroom:{env:envRoom,hdr:1,ei:.66,key:2.0,rim:1.8,fill:.5,soft:10,kp:[1.2,1.7,1.9],sp:[-1.0,.35,1.7],strip:[1.5,.2,-.6,3],rp:[-1.4,.5,-1.8],fp:[1.5,-.15,1.6],tm:THREE.NeutralToneMapping,ex:1.04,cyc:1,head:true},
  Grazing:{env:envRoom,hdr:1,ei:.14,key:3.2,rim:.0,fill:.05,soft:0,kp:[2.2,.15,.55],rp:[-1.3,.5,-1.7],fp:[-1.4,0,1.6],tm:THREE.NeutralToneMapping,ex:1.3,bg:[0x101011,0x1b1b1d],head:true}};
/* Lit sets: a place, its light and its film stock together (cinema.js draws the place and lights the skin with it) */
Object.assign(LIGHTS,{
  'Golden hour':{set:'Golden',sun:[.27,.13,-.95],env:envRoom,ei:1.15,key:4.6,rim:9,fill:.35,soft:1.2,kp:[1.75,.62,.45],sp:[-1.1,.05,1.5],rp:[1.1,.75,-1.7],fp:[-1.6,.1,1.2],strip:[-1.3,.5,-1.2,2],kc:0xffbe7c,rc:0xffc98a,fc:0x9fc0e6,sc:0xffe6cf,tc:0xbcd4f2,tm:THREE.ACESFilmicToneMapping,ex:.80,head:true,ap:.010,film:{bloom:.09,halo:[1,.80,.55],vig:.32,grain:.020,sat:.90,con:.18,lift:[0,.003,.007],gain:[1.05,1.01,.95]}},
  Club:{set:'Club',sun:[.35,.3,-.9],env:envRoom,ei:1.5,key:3.0,rim:7,fill:.7,soft:3.0,kp:[1.7,.75,.7],sp:[-1.2,.35,1.4],rp:[-1.35,.7,-1.4],fp:[-1.4,-.2,1.3],strip:[1.5,.3,-1.0,9],kc:0xffb3b0,rc:0xff4f86,fc:0xa58bff,sc:0xe6d2ff,tc:0xff5a86,tm:THREE.ACESFilmicToneMapping,ex:.92,head:true,ap:.011,film:{bloom:.13,halo:[1,.55,.7],vig:.38,grain:.030,sat:.94,con:.18,lift:[.012,.0,.016],gain:[1.03,.97,1.03]}},
  Poolside:{set:'Pool',sun:[.45,.8,.4],env:envRoom,ei:.72,key:7.0,rim:1.6,fill:.3,soft:0,kp:[1.0,1.75,.95],rp:[-1.3,.9,-1.5],fp:[-1.2,-.9,1.1],strip:[-1.4,-.5,.6,1.5],kc:0xfff0d8,rc:0xdcefff,fc:0x9fd6ff,sc:0xffffff,tc:0x8fd0ff,tm:THREE.ACESFilmicToneMapping,ex:.74,head:true,ap:.007,film:{bloom:.05,halo:[1,.97,.92],vig:.20,grain:.016,sat:1.04,con:.15,lift:[0,.003,.008],gain:[1.02,1.0,.98]}},
  Downtown:{set:'Downtown',sun:[-.5,.4,-.75],env:envRoom,ei:1.5,key:3.0,rim:6,fill:.5,soft:2.2,kp:[-1.6,.9,.75],sp:[1.2,.1,1.4],rp:[1.3,.65,-1.5],fp:[1.4,-.2,1.2],strip:[-1.4,.3,-1.1,8],kc:0xaecbff,rc:0x6fa0ff,fc:0xffb27a,sc:0xffc79a,tc:0x7fb0ff,tm:THREE.ACESFilmicToneMapping,ex:.95,head:true,ap:.011,film:{bloom:.11,halo:[.85,.9,1],vig:.36,grain:.030,sat:.98,con:.18,lift:[0,.004,.014],gain:[.97,1.0,1.05]}}});
const CINE=createCinema({THREE,renderer,scene,camera}),getSet=createSets(THREE,renderer,pm);{let on=null;try{on=localStorage.getItem('n0.figcam');}catch(e){}CINE.on=on!=='0';}
const FILM={bloom:.035,vig:.10,grain:.010,ao:.75};
let lightName='Golden hour';try{const l=localStorage.getItem('n0.figlight');if(LIGHTS[l])lightName=l;if(l==='Dusk'&&!localStorage.getItem('n0.figsets')){lightName='Golden hour';}localStorage.setItem('n0.figsets','1');}catch(e){} /* Dusk was the old default, stored for everybody whether they chose it or not */
const tmDefault=THREE.ACESFilmicToneMapping;
function rigHead(){const L=LIGHTS[lightName];if(!L||!L.head||!H)return;const a=H.root.getObjectByName('Eye.L'),b=H.root.getObjectByName('Eye.R');if(!a||!b)return;const p=a.getWorldPosition(new THREE.Vector3()).add(b.getWorldPosition(new THREE.Vector3())).multiplyScalar(.5);
  if(rigHead.k!==lightName||Math.abs(rigHead.y-p.y)>.015){rigHead.k=lightName;rigHead.y=p.y;
  key.position.set(p.x+L.kp[0],p.y+L.kp[1],p.z+L.kp[2]);key.target.position.set(p.x,p.y-.25,p.z);key.target.updateMatrixWorld();Object.assign(key.shadow.camera,{left:-1.1,right:1.1,top:1.05,bottom:-1.7,near:.3,far:7});key.shadow.camera.updateProjectionMatrix();{const n=TIER==='Cinematic'||(TIER==='High'&&!touchy)?2048:1024;key.shadow.mapSize.set(n,n);};if(key.shadow.map&&key.shadow.map.width!==key.shadow.mapSize.x){key.shadow.map.dispose();key.shadow.map=null;}
  if(L.sp)soft.position.set(p.x+L.sp[0],p.y+L.sp[1],p.z+L.sp[2]);soft.lookAt(p.x,p.y-.05,p.z);
  if(L.strip){strip.position.set(p.x+L.strip[0],p.y+L.strip[1],p.z+L.strip[2]);strip.lookAt(p.x,p.y-.05,p.z);}
  rim.position.set(p.x+L.rp[0],p.y+L.rp[1],p.z+L.rp[2]);fill.position.set(p.x+L.fp[0],p.y+L.fp[1],p.z+L.fp[2]);bump();}}
function setLight(n){const L=LIGHTS[n];if(!L)return;lightName=n;try{localStorage.setItem('n0.figlight',n);}catch(e){}const place=L.set?getSet(L.set,L.sun,touchy?512:1024):null;setLight.place=place;CINE.look=L.film?{ao:.8,...L.film}:FILM;scene.environment=place?place.env:(L.hdr&&TIER==='Cinematic'&&envHdr)||L.env;scene.environmentIntensity=L.ei*((L.hdr&&TIER==='Cinematic'&&envHdr)?1.5:1);key.intensity=L.key;rim.intensity=L.rim;fill.intensity=L.fill;soft.intensity=L.soft||0;strip.intensity=TIER==='Cinematic'||(L.set&&TIER!=='Low')?(L.strip?L.strip[3]:0):0;
  key.color.set(L.kc??(n==='Dusk'?0xffdfbf:0xfff2e6));fill.color.set(L.fc??0xffffff);soft.color.set(L.sc??0xfff1e4);strip.color.set(L.tc??0xcfe0ff);
  rim.color.set(L.rc??(n==='Dusk'?0xffe0bc:0xe6edff));
  renderer.toneMapping=L.tm||tmDefault;renderer.toneMappingExposure=L.ex||1;
  if(L.set){bgName='Scene';}else if(bgName==='Scene')bgName='Portrait';
  if(L.cyc){bgName='Cyc';}else if(bgName==='Cyc')bgName=night?'Dark':'Light';
  if(L.bg){BGS.Portrait=L.bg;if(bgName==='Dark'||bgName==='Portrait')bgName='Portrait';}else if(bgName==='Portrait')bgName='Dark';
  if(!L.head){key.position.set(2.5,4,3.5);key.target.position.set(0,0,0);key.target.updateMatrixWorld();Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:2.4,bottom:-.5});key.shadow.camera.updateProjectionMatrix();rim.position.set(-3,2.5,-3);fill.position.set(-3,1,3);}
  meterK='';meterSkin();rigHead.k=null;rigHead();theme();bump();}
function applyTier(t){TIER=t;try{localStorage.setItem('n0.figtier',t);}catch(e){}if(H)H.setTier(t);if(LC)LC.setTier(t);if(GH)GH.setTier(t);if(typeof ST!=='undefined'&&ST)ST.setTier(t);renderer.setPixelRatio(Math.min(t==='Low'?1.5:2,devicePixelRatio));if(typeof PACE!=='undefined'){PACE.step=0;PACE.wait=3;PACE.ms=16;if(GH)GH.setLod(1);}if(t==='Cinematic')loadStudioHdri();setLight(lightName);if(typeof size==='function')size();bump();}
/* pupils follow the light: brighter scenes close them a little, dim ones open them */
var meterK;let pupilK=1;function pupilTick(){meterSkin();if(!H||!H.setPupilScale)return;const L=LIGHTS[lightName]||{},lvl=(L.key||0)*.45+(L.soft||0)*.04+scene.environmentIntensity*.9+exposureBoost();const tgt=Math.max(.72,Math.min(1.2,1.3-lvl*.16));if(Math.abs(tgt-pupilK)>.002){pupilK+=(tgt-pupilK)*.06;H.setPupilScale(pupilK);bump();}}
/* The lamps are set by the skin in front of them, as a photographer would: a pale face under a key meant for a brown one burns out to white. The wall behind keeps its light. Only a change of skin or light moves them, so your own light sliders hold. */
function meterSkin(){const L=LIGHTS[lightName],c=H&&H.S&&H.S.skin;if(!L||!c)return;const k=lightName+c;if(k===meterK)return;meterK=k;const q=new THREE.Color(c),Y=.2126*q.r+.7152*q.g+.0722*q.b,m=Math.max(.62,Math.min(1,1-(Y-.32)*1.05));key.intensity=L.key*m;soft.intensity=(L.soft||0)*m;fill.intensity=L.fill*m;scene.environmentIntensity=L.ei*((L.hdr&&TIER==='Cinematic'&&envHdr)?1.5:1)*(.4+.6*m);bump();}
function exposureBoost(){return Math.max(0,renderer.toneMappingExposure-1)*.8;}
let painted=false,dirty=2;const bump=()=>{dirty=3;};controls.addEventListener('change',bump);

function toast(m,ms=2400){if(window.n0ui)return window.n0ui.toast(m,{ms});const t=$('#ft');t.textContent=m;t.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>t.hidden=true,ms);}
let H=null,EXP=null,expLast=0;
const KEY='n0.human';
let FS=null,WR=null,ST=null,BS=null,GR=null,LC=null,GH=null,MO=null; /* Face Sculpt borrows a neutral stance; what is saved and undone must be the user's own pose and expression */
const cur=()=>FS&&FS.on?FS.persisted():H.S;
const drafts=draftStore(localStorage,sessionStorage);let ownedDraft=null,draftReady=false,draftWarning=false;
function storageWarning(){if(!draftWarning){draftWarning=true;toast('Character storage is unavailable or full. Export editable JSON before refreshing.',6500);}}
function writeLook(){if(!draftReady||!H||replacingLook||exporting)return false;const o=cur(),result=drafts.commit(o,ownedDraft);
  if(result.ok){ownedDraft=null;draftWarning=false;return true}
  if(!result.stale){const p=drafts.stage(o);ownedDraft=p?.id||null;}
  storageWarning();return false;
}
const save=()=>{if(writeLook())publishCore();};
addEventListener('pagehide',()=>{if(draftReady&&!replacingLook&&!exporting)writeLook();});
/* the character you are editing is the one Core and FIRST LIGHT use, unless you turn that off. It is only published when it passes the rig check, so a broken look never reaches the game. */
const AUTO='n0.core.autouse';let pubT=0;
const autoOn=()=>localStorage.getItem(AUTO)!=='0';
function publishCore(){if(!autoOn()||!H)return;clearTimeout(pubT);pubT=setTimeout(()=>{try{if(replacingLook)return;const v=H.validate();if(!v.ok)return;localStorage.setItem('n0.core.character',JSON.stringify(H.exportCharacter()));}catch(e){}},900);}
/* ---- undo / redo of the whole editable state ---- */
const U={u:[],r:[],pend:false,hold:false};
function touch(){if(U.pend)return;U.pend=true;U.u.push(JSON.stringify(cur()));if(U.u.length>60)U.u.shift();U.r.length=0;if(!U.hold)setTimeout(()=>U.pend=false,700);}
/* a gesture (drag, key press, typed value) is exactly one undo step, however long it lasts */
const edit={begin(){U.hold=true;U.pend=false;touch();},end(){U.hold=false;U.pend=false;}};
async function restore(js){const wasOn=FS&&FS.on,sv=wasOn?FS.state.saved:null,o=JSON.parse(js),intended=structuredClone(o);if(wasOn){sv.pose=o.pose;sv.expr=o.expr||{};o.pose='A-pose';o.expr={};}await replaceLook(o,intended);}
async function undo(){if(!U.u.length){toast('Nothing to undo.');return;}U.r.push(JSON.stringify(cur()));await restore(U.u.pop());}
async function redo(){if(!U.r.length){toast('Nothing to redo.');return;}U.u.push(JSON.stringify(cur()));await restore(U.r.pop());}

/* ---- camera moves ---- */
let cam=null;
function frame(kind){
  const b=new THREE.Box3().setFromObject(H.body),h=b.max.y,hd=H.bones.find(x=>x.name==='head'),hp=new THREE.Vector3();hd.getWorldPosition(hp);
  const eL=H.root.getObjectByName('Eye.L'),eR=H.root.getObjectByName('Eye.R'),ep=new THREE.Vector3();if(eL&&eR){const a=new THREE.Vector3(),c2=new THREE.Vector3();eL.getWorldPosition(a);eR.getWorldPosition(c2);ep.copy(a).add(c2).multiplyScalar(.5);}else ep.copy(hp).y+=.04;
  const cx=ep.x;
  const to=['face','left','right','angle','straight','rear'].includes(kind)?{t:new THREE.Vector3(cx,ep.y-.01,ep.z),d:.95}:kind==='head'?{t:new THREE.Vector3(cx,ep.y-.03,ep.z),d:1.9}:{t:new THREE.Vector3(0,h*.52,0),d:Math.max(3,h*2.3)};
  const fit=innerWidth<860?Math.min(1.9,Math.max(1,innerHeight/Math.max(220,$('#panel').getBoundingClientRect().top))):1;
  let dir=camera.position.clone().sub(controls.target).normalize();
  const sides={left:[-1,0,0],right:[1,0,0],angle:[-.65,.03,.85],straight:[0,0,1],rear:[0,.05,-1]};
  if(sides[kind])dir=new THREE.Vector3(...sides[kind]);
  else if(kind==='profile')dir=new THREE.Vector3(1,.06,0);else if(kind==='back')dir=new THREE.Vector3(0,.08,-1);else if(kind==='front')dir=new THREE.Vector3(0,.06,1);
  cam={t:to.t,d:to.d*fit,dir:dir.normalize()};
}
/* frameTo: look at a point from a direction at a distance (phone sheets shrink the visible area, so the same fit factor as frame()); goCam: exact, used to restore a saved view */
function frameTo(t,d,dir){const fit=innerWidth<860?Math.min(1.9,Math.max(1,innerHeight/Math.max(220,$('#panel').getBoundingClientRect().top))):1;cam={t:t.clone(),d:d*fit,dir:dir.clone().normalize()};}
function goCam(t,d,dir){cam={t:t.clone(),d,dir:dir.clone().normalize()};}
/* jump straight to a camera (no spring): used by the regression bench so slow software-GL frames cannot leave a view half-way */
function snapCam(t,d,dir){cam=null;controls.target.copy(t);camera.position.copy(t).addScaledVector(dir.clone().normalize(),d);controls.update&&controls.update();bump();}
function stepCam(){if(!cam)return;controls.target.lerp(cam.t,.14);const d=camera.position.distanceTo(controls.target),nd=d+(cam.d-d)*.14;camera.position.copy(controls.target).addScaledVector(cam.dir,nd);if(Math.abs(nd-cam.d)<.004&&controls.target.distanceTo(cam.t)<.004)cam=null;bump();}

/* ---- panel ---- */
const PANEL=$('#fp'),TN=['Body','Face','Hair','Outfit','Pose','Looks','View'];let tab=+localStorage.getItem('n0.figtab')||0;
const PAL=['#f2efe8','#111111','#c2410c','#2563eb','#16a34a','#d946ef','#eab308','#64748b','#7f1d1d','#0f766e','#8b5a2b','#f4c2c2'];
const HAIRC=['#16100c','#3b2417','#7a4a25','#b9832f','#e0c27a','#c8c8c8','#c2410c','#2563eb','#d946ef','#16a34a'];
const SKIN=['#f7d9c4','#eec3a0','#d8a47c','#b9794f','#8a5233','#5b3520','#3a2216'];
const EYE=['#4a3020','#2563eb','#16a34a','#64748b','#111111','#b9832f'];
const D=(g,n,bi)=>{const d=H.man.detail.find(x=>x.group===g&&x.name===n&&(bi==null||x.bi===bi));return d&&d.id;};
/* every slider has a numeric box beside it and resets on double-click of its label; o.to/o.from convert between the stored value and what the box shows */
function slider(p,label,get,set,mn,mx,fmt,o={}){const r=el('label','row');const sp=el('span','',label);sp.title='Double-click to reset';r.append(sp);const i=el('input');i.type='range';i.min=mn;i.max=mx;i.step=o.step||.01;i.value=get();i.setAttribute('aria-label',label);
  const to=o.to||(v=>Math.round(v*100)),from=o.from||(x=>x/100),n=el('input','num');n.type='number';n.min=to(mn);n.max=to(mx);n.step=o.nstep||1;n.value=to(+i.value);n.setAttribute('aria-label',label+' value');
  const push=v=>{touch();v=Math.max(mn,Math.min(mx,v));i.value=v;n.value=to(v);set(v);if(!o.preview)writeLook();(o.preview?Promise.resolve():H.apply()).then(()=>{save();bump();if(o.after)o.after(i,n);});};
  i.addEventListener('input',()=>push(+i.value));n.addEventListener('change',()=>{if(n.value==='')return;push(from(+n.value));});
  sp.addEventListener('dblclick',()=>push(o.def!=null?o.def:(mn<0?0:(mn+mx)/2)));r.append(i,n);p.appendChild(r);return i;}
const PSEL={};
/* Part looks: distinct shapes per part (nose: button, roman, wide, hooked...), see parts.js */
function partsPanel(p,names,title){head(p,title);const sel=PSEL[title]&&names.includes(PSEL[title])?PSEL[title]:names[0],P=PARTS[sel],cur=()=>(H.S.parts&&H.S.parts[sel])||null;
  chips(p,'Part',names,()=>sel,n=>{PSEL[title]=n;show(tab,true);});
  chips(p,'Look',Object.keys(P.looks),()=>cur()?cur().v:'',n=>{touch();applyPart(H,sel,n,cur()?cur().k:1);H.apply().then(()=>{save();bump();BS&&BS.scheduleMeasure();show(tab,true);});});
  slider(p,'Strength',()=>cur()?cur().k:1,v=>{if(cur())applyPart(H,sel,cur().v,v);},.3,1.6,null,{def:1});
  const rb=el('button','chip','Reset '+sel.toLowerCase());rb.type='button';rb.addEventListener('click',()=>{touch();clearPart(H,sel);H.apply().then(()=>{save();bump();show(tab,true);});});p.appendChild(rb);
  p.appendChild(el('p','note',cur()?`${sel}: ${cur().v}, ${Math.round(cur().k*100)} percent. Each look is a different shape, not a scaled copy. Fine-tune with the sliders below.`:`Pick a look for the ${sel.toLowerCase()}. Each one is a different shape, not a scaled copy.`));}
function dslider(p,label,id,mx=1){if(!id)return;const d=H.man.detail.find(x=>x.id===id);slider(p,label,()=>H.S.detail[id]||0,v=>{H.S.detail[id]=v;},d.bi?-mx:0,mx,null,{def:0});}
function sw(p,label,cols,get,set){const r=el('div','row sw');r.append(el('span','',label));const w=el('div','swatches');cols.forEach((c,i)=>{const b=el('button','');b.type='button';b.style.background=c;b.setAttribute('aria-label',label+' '+(i+1));b.setAttribute('aria-pressed',String(get()===c));b.addEventListener('click',()=>{touch();set(c);w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));save();bump();});w.appendChild(b);});
  const ci=el('input','cpick');ci.type='color';ci.value=/^#[0-9a-f]{6}$/i.test(get())?get():'#888888';ci.title='Custom colour';ci.setAttribute('aria-label',label+' custom colour');ci.addEventListener('change',()=>{touch();set(ci.value);w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed','false'));save();bump();});w.appendChild(ci);
  r.appendChild(w);p.appendChild(r);}
function chips(p,label,list,get,set){const r=el('div','row sw');r.append(el('span','',label));const w=el('div','chips');list.forEach(n=>{const b=el('button','chip',n);b.type='button';b.setAttribute('aria-pressed',String(get()===n));b.addEventListener('click',()=>{touch();set(n);w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));save();bump();});w.appendChild(b);});r.appendChild(w);p.appendChild(r);}
const head=(p,t)=>p.appendChild(el('h3','',t));
function tiles(p,label,items,get,set){const r=el('div','row sw');r.append(el('span','',label));const w=el('div','tiles'+(items.length>6?' wrap':''));
  items.forEach(it=>{const b=el('button','tile'),on=get(it.id);b.type='button';b.title=it.label;b.setAttribute('aria-label',it.label);b.setAttribute('aria-pressed',String(on===true||on===it.id));
    if(it.thumb){b.dataset.asset=it.id;const im=el('img');im.src=it.thumb;im.alt='';im.loading='lazy';b.appendChild(im);}
    else if(it.svg){const i=el('b','ic');i.innerHTML=it.svg;b.appendChild(i);}
    else if(it.bg){const i=el('b','sw');i.style.background=it.bg;b.appendChild(i);}
    else if(it.live){const i=el('img');i.alt='';i.className='live';b.appendChild(i);liveThumb(i,it.live);}
    else b.appendChild(el('b','',it.glyph||it.label.slice(0,2)));b.appendChild(el('small','',it.label));
    b.addEventListener('click',()=>{touch();set(it.id);w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});w.appendChild(b);});r.appendChild(w);p.appendChild(r);}

/* ---- visual references: simple line icons for things that have no library thumbnail, and live renders of the actual character for poses and expressions ---- */
const IC=(d,extra='')=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d.map(x=>'<path d="'+x+'"/>').join('')}${extra}</svg>`;
const ICONS={
  tank:IC(['M16 8 L14 16 L14 40 L34 40 L34 16 L32 8 Q28 15 24 15 Q20 15 16 8Z']),
  tee:IC(['M16 8 L8 12 L4 21 L10 24 L13 21 L13 40 L35 40 L35 21 L38 24 L44 21 L40 12 L32 8 Q24 14 16 8Z']),
  crop:IC(['M16 8 L8 12 L4 21 L10 24 L13 21 L13 30 L35 30 L35 21 L38 24 L44 21 L40 12 L32 8 Q24 14 16 8Z']),
  '3/4':IC(['M16 8 L8 12 L5 30 L10 31 L13 23 L13 40 L35 40 L35 23 L38 31 L43 30 L40 12 L32 8 Q24 14 16 8Z']),
  long:IC(['M16 8 L8 12 L5 39 L10 40 L13 23 L13 40 L35 40 L35 23 L38 40 L43 39 L40 12 L32 8 Q24 14 16 8Z']),
  shorts:IC(['M14 8 H34 L36 26 H27 L24 16 L21 26 H12Z']),
  bermuda:IC(['M14 8 H34 L36 32 H27 L24 17 L21 32 H12Z']),
  capri:IC(['M14 8 H34 L36 37 H27 L24 17 L21 37 H12Z']),
  trousers:IC(['M14 6 H34 L36 43 H27 L24 18 L21 43 H12Z']),
  jacket:IC(['M16 8 L8 12 L5 39 L10 40 L13 23 L13 40 L22 40 L22 14 L24 12 L26 14 L26 40 L35 40 L35 23 L38 40 L43 39 L40 12 L32 8 L24 16Z']),
  sunglasses:IC(['M6 20 H21 V27 Q21 33 13.5 33 Q6 33 6 27Z','M27 20 H42 V27 Q42 33 34.5 33 Q27 33 27 27Z','M21 22 Q24 20 27 22']),
  round:IC(['M21 27 A7.5 7.5 0 1 1 6 27 A7.5 7.5 0 1 1 21 27Z','M42 27 A7.5 7.5 0 1 1 27 27 A7.5 7.5 0 1 1 42 27Z','M21 25 Q24 22 27 25']),
  visor:IC(['M5 19 H43 L40 31 Q24 36 8 31Z']),
  none:IC(['M10 10 L38 38','M24 6 A18 18 0 1 0 24.1 6Z']),
  hair_ponytail:IC(['M24 8 C14 8 12 18 13 26 C14 20 18 15 24 15 C30 15 34 20 35 26 C36 18 34 8 24 8Z','M35 18 C42 20 42 32 38 42 C36 34 36 28 34 22'],'<circle cx="24" cy="28" r="7"/>'),
  hair_long:IC(['M24 7 C13 7 11 20 12 42 L17 42 L17 22 C20 17 28 17 31 22 L31 42 L36 42 C37 20 35 7 24 7Z'],'<circle cx="24" cy="28" r="5"/>'),
  hair_bob:IC(['M24 7 C14 7 11 18 12 33 L19 33 L19 23 C22 19 26 19 29 23 L29 33 L36 33 C37 18 34 7 24 7Z'],'<circle cx="24" cy="28" r="5"/>'),
  hair_curly:IC(['M13 24 C9 20 11 14 16 14 C16 8 24 7 27 11 C32 8 38 12 35 17 C40 19 38 26 33 26 C34 30 30 32 28 30'],'<circle cx="24" cy="29" r="6"/>'),
  hair_bun:IC(['M24 12 C15 12 13 19 14 26 C16 20 19 18 24 18 C29 18 32 20 34 26 C35 19 33 12 24 12Z','M24 4 A5 5 0 1 1 23.9 4Z'],'<circle cx="24" cy="30" r="6"/>'),
  hair_braid:IC(['M24 8 C15 8 13 18 14 26 C16 20 19 16 24 16 C29 16 32 20 34 26 C35 18 33 8 24 8Z','M34 24 C37 28 31 30 35 34 C39 38 33 40 36 44'],'<circle cx="24" cy="29" r="6"/>'),
  hair_mohawk:IC(['M18 18 C18 8 24 6 24 6 C24 6 30 8 30 18','M19 20 C15 22 14 28 16 31 M29 20 C33 22 34 28 32 31'],'<circle cx="24" cy="26" r="7"/>'),
  hair_pixie:IC(['M24 10 C15 10 13 19 14 25 C17 20 21 18 27 19 C31 20 33 22 34 25 C35 18 33 10 24 10Z'],'<circle cx="24" cy="29" r="6"/>'),
  strand_off:IC(['M10 10 L38 38','M24 6 A18 18 0 1 0 24.1 6Z'])
};
Object.assign(ICONS,{tube:ICONS.tank,croptank:ICONS.crop,polo:ICONS.tee,sweater:ICONS.long,hotpants:ICONS.shorts,bike:ICONS.shorts,ankle:ICONS.trousers,highwaist:ICONS.trousers,vest:ICONS.tank,cropjacket:ICONS.jacket,bomber:ICONS.jacket,hoodie:ICONS.jacket});
/* a rendered thumbnail of the live character: pose, or expression close-up. Rendered into a small target on demand, never while the user is dragging. */
const THUMB={cache:new Map(),queue:[],busy:false,rt:null};
function thumbKey(spec){return JSON.stringify([spec,H.S.base,H.S.skinTex,H.S.skin,Math.round(H.measure.stature*100)]);}
function liveThumb(img,spec){const key=thumbKey(spec),hit=THUMB.cache.get(key);if(hit){img.src=hit;return;}THUMB.queue.push({img,spec,key});pumpThumbs();}
function pumpThumbs(){if(THUMB.busy||!THUMB.queue.length)return;THUMB.busy=true;requestAnimationFrame(()=>{const t0=performance.now();
  while(THUMB.queue.length&&performance.now()-t0<24){const j=THUMB.queue.shift();if(!j.img.isConnected)continue;try{const url=thumbNow(j.spec);THUMB.cache.set(j.key,url);j.img.src=url;}catch(e){console.warn('thumbnail',e);}}
  THUMB.busy=false;pumpThumbs();});}
const thumbNow=spec=>MO.quiet(()=>{const go=()=>LC?LC.fitted(()=>renderThumb(spec)):renderThumb(spec);try{return GH?GH.cardsNow(go):go();}finally{MO.snapBack();}});
function renderThumb(spec){
  const W=spec.w||(spec.kind==='face'?112:120),Hh=spec.h||(spec.kind==='face'?112:160),rt=THUMB.rt&&THUMB.rt.width===W&&THUMB.rt.height===Hh?THUMB.rt:(THUMB.rt=new THREE.WebGLRenderTarget(W,Hh,{samples:4}));
  const keepPose=H.S.pose,keepExpr=H.S.expr,keepBg=scene.background,keepFloor=floor.visible,keepR=renderer.getRenderTarget(),keepA=renderer.getClearAlpha();
  const cam=new THREE.PerspectiveCamera(spec.kind==='face'?22:28,W/Hh,.05,40);
  try{
    if(spec.pose){H.pose(spec.pose);}else H.pose('A-pose');
    if(spec.expr){H.S.expr={...EXPRESSIONS[spec.expr]};}else H.S.expr={};H.expr();H.root.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(H.body),c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    if(spec.kind==='face'){const a=new THREE.Vector3(),b=new THREE.Vector3();H.root.getObjectByName('Eye.L').getWorldPosition(a);H.root.getObjectByName('Eye.R').getWorldPosition(b);a.add(b).multiplyScalar(.5);a.y-=.03;cam.position.set(a.x,a.y,a.z+.78);cam.lookAt(a);}
    else{const d=Math.max(size.y*1.05,size.x*.9)/(2*Math.tan(cam.fov*Math.PI/360)),ang=spec.view==='front'?0:spec.view==='back'?Math.PI:spec.view==='side'?Math.PI/2:.62;cam.position.set(c.x+Math.sin(ang)*d,c.y,c.z+Math.cos(ang)*d);cam.lookAt(c);}
    scene.background=null;floor.visible=false;renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(scene,cam);
    const buf=new Uint8Array(W*Hh*4);renderer.readRenderTargetPixels(rt,0,0,W,Hh,buf);
    const cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const g=cv.getContext('2d'),im=g.createImageData(W,Hh);
    for(let y=0;y<Hh;y++)im.data.set(buf.subarray((Hh-1-y)*W*4,(Hh-y)*W*4),y*W*4);const d=im.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;for(let k=0;k<3;k++)d[i+k]=Math.min(255,255*Math.pow(d[i+k]/255,1/2.2)*1.1);}g.putImageData(im,0,0);return cv.toDataURL('image/png');
  }finally{renderer.setRenderTarget(keepR);renderer.setClearAlpha(keepA);scene.background=keepBg;floor.visible=keepFloor;H.S.expr=keepExpr;H.expr();H.pose(keepPose);H.root.updateMatrixWorld(true);bump();}
}
const th=id=>'assets/human/a/'+id+'_t.webp';
const nice=id=>separate(id)?.name||id.replace(/^(elvs|joepal|toigo|namuhekam|spamrakuen|aethelraed_unraed)_/,'').replace(/^culturalibre_/,'').replace(/_/g,' ').replace(/(\D)0?(\d+)$/,'$1 $2');
const libItems=(kind,filter)=>H.lib[kind].filter(x=>!filter||filter(x.id)).map(x=>({id:x.id,label:nice(x.id),thumb:th(x.id)}));

const none={id:'none',label:'None',svg:ICONS.none};
/* ---- outfit presets, shuffle and share codes. Every piece is plain JSON in the look, so a whole outfit is a small code. ---- */
const OUTFIT_KEYS=['suit','top','bottom','outer','gloves','shoes','head','glasses','mat','extras','chains','decal'];
const OUTFIT_PRESETS={
  Street:{top:{style:'tee',color:'#f2efe8'},bottom:{style:'trousers',color:'#111111'},outer:{style:'bomber',color:'#0f766e'},shoes:{style:'shoes05',color:'#f2efe8'}},
  Smart:{top:{style:'polo',color:'#f2efe8'},bottom:{style:'trousers',color:'#111111'},outer:{style:'jacket',color:'#334155'},shoes:{style:'shoes01',color:'#111111'}},
  Summer:{top:{style:'tank',color:'#eab308'},bottom:{style:'shorts',color:'#2563eb'},shoes:{style:'shoes03',color:'#f2efe8'},glasses:{style:'sunglasses',color:'#111111'}},
  Winter:{top:{style:'sweater',color:'#7f1d1d'},bottom:{style:'trousers',color:'#334155'},outer:{style:'hoodie',color:'#111111'},shoes:{style:'shoes02',color:'#111111'}},
  Gym:{top:{style:'croptank',color:'#111111'},bottom:{style:'bike',color:'#2563eb'},shoes:{style:'shoes05',color:'#f4c2c2'}},
  Festival:{top:{style:'tube',color:'#d946ef'},bottom:{style:'hotpants',color:'#111111'},outer:{style:'cropjacket',color:'#eab308'},shoes:{style:'shoes04',color:'#f2efe8'},glasses:{style:'round',color:'#111111'}},
  Evening:{top:{style:'cut_jacket_dinner',color:'#ffffff'},bottom:{style:'cut_trousers_dinner',color:'#ffffff'},shoes:{style:'shoes01',color:'#111111'}},
  Layered:{top:{style:'long',color:'#f2efe8'},bottom:{style:'highwaist',color:'#8b5a2b'},outer:{style:'vest',color:'#64748b'},shoes:{style:'shoes06',color:'#8b5a2b'}}
};
/* clothes that belong together: smart trousers with smart jackets, and nothing cut for the other body unless it fits both. r: 0..1 random */
function dress(base,r=Math.random){const pick=a=>a[Math.floor(r()*a.length)],w=id=>({style:id,color:'#ffffff'}),other=base==='female'?/(^|_)male|_m_|muscle|cut_(jacket_(navy|pin|char|din|bow|black|open)|trousers_(navy|pin|char|din|tweed|black|mid))/:/female|ladies|blouse|skirt|girly|disco|\(f\)|_f_|bodice|camisole|halter|crop|tube|keyhole|spaghetti|lara|peasant|off-shoulder|retro_top|v_neck_top|high_neck|sleeveless|harem|elephant|cut_(jacket_(plum|office)|jeans_slim|trousers_(plum))/;
  if(r()<.15){const none={style:'none',color:'#ffffff'},whole=H.lib.clothes.map(x=>x.id).filter(id=>SUITS(id)&&!other.test(id)&&!/cyborg|swim/.test(id));if(whole.length)return {suit:w(pick(whole)),top:none,bottom:none};}
  const on=slot=>H.lib.clothes.filter(x=>x.slot===slot&&!RETIRED.has(x.id)&&!other.test(x.id)&&!/emt|swim/.test(x.id)).map(x=>x.id),tops=on('top'),lows=on('bottom'),top=pick(tops),suit=/^cut_jacket_(?!field)/.test(top)&&H.lib.clothes.find(x=>x.slot==='bottom'&&x.from===separate(top).from);
  return {top:w(top),bottom:w(suit&&r()<.7?suit.id:pick(lows))};}
async function applyOutfit(o){touch();const S=H.S;for(const k of OUTFIT_KEYS){if(k==='mat')continue;if(k==='extras'||k==='chains'||k==='decal'){if(k in o)S[k]=structuredClone(o[k]);else if(o.fresh)S[k]=k==='decal'?null:[];continue;}S[k]=structuredClone(o[k]||(k==='suit'||k==='head'||k==='glasses'||k==='shoes'||k==='outer'||k==='gloves'?{style:'none',color:DEFAULT[k]?DEFAULT[k].color:'#ffffff'}:DEFAULT[k]));}
  for(const k of ['top','bottom','outer']){const n=S[k]&&nearestReal(k,S[k].style,S.base);if(n)S[k]={...S[k],style:n};}if(S.decal&&S.decal.art&&!PLAIN_FRONT.test((S[S.decal.slot]||{}).style||''))S.decal=null; /* presets and old codes name basic cuts: wear the nearest real garment */
  if(o.mat||o.fresh){S.mat=structuredClone(o.mat||{});for(const m of Object.values(S.mat))if(m&&m.pat)delete m.pat;}
  await H.outfit();save();bump();show(3,true);}
function shuffleOutfit(){const r=Math.random,pick=a=>a[Math.floor(r()*a.length)],shoes=H.lib.clothes.map(x=>x.id).filter(x=>/^shoes/.test(x)),o={};
  {const real=sl=>H.lib.clothes.filter(x=>x.slot===sl).map(x=>x.id);Object.assign(o,dress(H.S.base,r));if(r()<.4&&!/^cut_jacket/.test(o.top.style))o.outer={style:pick(real('outer')),color:'#ffffff'};}
  o.shoes={style:pick(shoes),color:pick(PAL)};
  /* things to wear with it: each kind now and then, never two of a kind */
  {const X=o.extras=[],add=(p,...ids)=>{if(r()<p){const id=pick(ids),d=EXTRAS[id];X.push({id,...(d.c&&r()<.6&&d.kind!=='eyes'?{color:pick(PAL)}:{}),...(d.metal?{metal:pick(['gold','gold','silver','rose','black'])}:{}),...(d.sided?{side:d.kind==='watch'?'L':'R'}:{})});}},smart=/^cut_jacket/.test((o.top||{}).style||'');
    if(!smart)add(.34,'cap','snapback','bucket','bandana','sweatband','beanie');add(.4,'aviator','round','square','shield','oval','clear','tint','cateye','wrap');if(!X.some(e=>EXTRAS[e.id].kind==='eyes'))add(.2,'hung');if(!smart)add(.14,'fingerless','wraps','driving');if(!smart)add(.16,'sleeve','elbowpad');add(.3,'crew','tube');add(.5,'watch','goldwatch','strapwatch','sportwatch');add(.45,'cuban','tennis','bangles','beads','wristband');add(.4,'bands','signet','stone');if(!smart)add(.26,'sling','crossbody','backpack');if(r()<.14&&!X.some(e=>EXTRAS[e.id].kind==='hat'))X.push({id:'headphones'});
    o.chains=r()<.45?[{style:pick(Object.keys(CHAINS)),length:pick(['short','mid','long']),metal:pick(['gold','silver','rose']),pendant:pick(Object.keys(PENDANTS)),over:false}]:[];
    const plain=PLAIN_FRONT.test((o.top||{}).style||''),m=o.mat={};o.decal=null;if(plain){const q=r();if(q<.3)o.decal={slot:'top',art:pick(Object.keys(ART)),x:.5,y:.5,scale:1.15,rot:0,opacity:1};else if(q<.6)m.top={print:pick(Object.keys(PRINTS).filter(k=>k!=='none'))};else if(q<.8)m.top={block:{mode:pick(['sleeves','raglan','band','lower','side']),color:pick(PAL)}};if(q<.8&&o.top.color==='#ffffff')o.top={...o.top,color:pick(PAL)};}
    if(!smart&&o.bottom&&!/jean|skirt|short/.test(o.bottom.style)&&r()<.2)m.bottom={block:{mode:'side',color:pick(PAL)}};}
  return applyOutfit(o);}
const b64=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),unb64=t=>JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g,'+').replace(/_/g,'/')))));
const outfitCode=()=>{const o={fresh:1};for(const k of OUTFIT_KEYS)o[k]=structuredClone(H.S[k]);if(o.decal&&o.decal.img)delete o.decal;return 'n0fit1.'+b64(o);};
async function applyCode(t){t=String(t||'').trim();const m=/n0fit1\.([A-Za-z0-9_-]+)/.exec(t);if(!m)throw new Error('That is not an outfit code. Copy one from Share outfit.');const o=unb64(m[1]);if(typeof o!=='object'||!o)throw new Error('The outfit code is damaged.');await applyOutfit(o);}
function outfitTools(p){
  for(const g of [...new Set(Object.values(STYLED).map(x=>x.group))])tiles(p,g,Object.keys(STYLED).filter(k=>STYLED[k].group===g).map(k=>({id:k,label:STYLED[k].label,thumb:'assets/human/o/'+k+'.webp'})),()=>'',k=>applyOutfit({...STYLED[k].look,fresh:1}).then(()=>toast(STYLED[k].label+'. Change any piece you like.',1800)));
  tiles(p,'Basics',Object.keys(OUTFIT_PRESETS).map(n=>({id:n,label:n,svg:ICONS[(OUTFIT_PRESETS[n].top||OUTFIT_PRESETS[n].outer||{}).style]||ICONS.tee})),()=>'',n=>applyOutfit(OUTFIT_PRESETS[n]));
  const r=el('div','row');const sh=el('button','chip','Shuffle outfit');sh.type='button';sh.addEventListener('click',()=>shuffleOutfit());
  const cp=el('button','chip','Share outfit');cp.type='button';cp.addEventListener('click',async()=>{const c=outfitCode();try{await navigator.clipboard.writeText(c);toast('Outfit code copied. Paste it below on any look.',2800);}catch(e){window.prompt('Copy this outfit code',c);}});
  r.append(sh,cp);p.appendChild(r);
  const r2=el('div','row');const inp=el('input','num');inp.type='text';inp.placeholder='Paste outfit code';inp.setAttribute('aria-label','Outfit code');inp.style.flex='1';const ap=el('button','chip','Apply');ap.type='button';
  ap.addEventListener('click',async()=>{try{await applyCode(inp.value);toast('Outfit applied.',1800);}catch(e){toast(e.message||String(e),4200);}});r2.append(inp,ap);p.appendChild(r2);}
/* tops with one unbroken panel across the chest */
const PLAIN_FRONT=/^cut_tee|t-?shirt|_tee$|tank|sweater|crop_top/;
/* accessories: one of a kind at a time (two bracelets and rings may be worn, one on each side) */
const METAL_NAMES={gold:'Gold',silver:'Silver',rose:'Rose gold',black:'Black steel',titanium:'Titanium',bronze:'Bronze'},EXTRA_COL=['#15171a','#f2efe8','#1d2a44','#7d2f2a','#a3202e','#d9a72e','#2f5c44','#5a3a22','#c8b48a','#3d5270','#b86f8a','#c8641c'],LENS_COL=['#101113','#3a2b18','#b5561c','#1f4e6e','#4a1f2b','#2f5c44','#8a8f96','#c08a2a'];
let editing=null;
function extrasPanel(p,groups){const L=()=>H.S.extras||(H.S.extras=[]),put=()=>{H.applyMaterials();save();bump();show(tab,true);},kind=e=>EXTRAS[e.id].kind;
  for(const g of groups)tiles(p,g,Object.keys(EXTRAS).filter(k=>EXTRAS[k].group===g).map(k=>({id:k,label:EXTRAS[k].label,thumb:'assets/human/x/'+k+'.webp'})),id=>L().some(e=>e.id===id),id=>{touch();const d=EXTRAS[id],i=L().findIndex(e=>e.id===id);if(i>=0){L().splice(i,1);put();return;}
      H.S.extras=L().filter(e=>EXTRAS[e.id]&&(kind(e)!==d.kind||d.kind==='bracelet'&&L().filter(q=>kind(q)==='bracelet').length<2));const e={id};if(d.metal)e.metal=d.metal;if(d.sided)e.side=d.kind==='watch'?'L':d.kind==='bracelet'&&L().some(q=>kind(q)==='bracelet'&&(q.side||'R')==='R')?'L':'R';if(e.side==='L'&&d.kind==='bracelet'&&L().some(q=>kind(q)==='watch'))e.stack=1;L().push(e);editing=id;
      let re=false;if(d.kind==='hat'&&H.S.head&&H.S.head.style!=='none'){H.S.head.style='none';re=true;}if(d.kind==='eyes'&&H.S.glasses&&H.S.glasses.style!=='none'){H.S.glasses.style='none';re=true;}if(re)refit().then(()=>show(tab,true));else put();});
  const worn=L().filter(e=>EXTRAS[e.id]&&groups.includes(EXTRAS[e.id].group));if(!worn.length)return;const names=worn.map(e=>EXTRAS[e.id].label);let e=worn.find(q=>q.id===editing)||worn[worn.length-1];
  chips(p,'Adjust',names,()=>EXTRAS[e.id].label,n=>{editing=worn[names.indexOf(n)].id;show(tab,true);});const d=EXTRAS[e.id];
  if(d.c)sw(p,d.kind==='eyes'||d.kind==='hung'?'Lens':d.kind==='watch'&&!/strap|sport/.test(e.id)?'Dial':'Colour',d.kind==='eyes'||d.kind==='hung'?LENS_COL:EXTRA_COL,()=>e.color||d.c,c=>{e.color=c;H.applyMaterials();});
  if(d.metal)chips(p,'Metal',Object.values(METAL_NAMES),()=>METAL_NAMES[e.metal||d.metal],v=>{touch();e.metal=Object.keys(METAL_NAMES).find(k=>METAL_NAMES[k]===v);H.applyMaterials();});
  if(d.kind==='hat')chips(p,'Pattern',Object.values(PRINTS).map(x=>x.label),()=>(PRINTS[e.print||d.print]||PRINTS.none).label,v=>{touch();const k=Object.keys(PRINTS).find(q=>PRINTS[q].label===v);e.print=k;H.applyMaterials();});
  if(d.sided)chips(p,'Worn on',['Left','Right'],()=>(e.side||(d.kind==='watch'?'L':'R'))==='L'?'Left':'Right',v=>{touch();e.side=v==='Left'?'L':'R';H.applyMaterials();});
  if(d.sided||d.kind==='eyes')slider(p,'Size',()=>e.size||1,v=>{e.size=v;H.applyMaterials();bump();},.8,1.35,null,{def:1,to:v=>Math.round(v*100),from:x=>x/100});}
/* studs, rings and hoops: the sites are real places on this face (jewel.js) */
const PIERCE={lobe:['Ear lobe',1],helix:['Upper ear',1],tragus:['Tragus',1],nostril:['Nostril',1],septum:['Septum',0],brow:['Brow',1],lip:['Lip',1],labret:['Below lip',0]};
function piercingPanel(p){const L=()=>H.S.piercings||(H.S.piercings=[]),put=()=>{H.applyMaterials();save();bump();show(tab,true);},SI=['Both','Left','Right'];
  chips(p,'Add',Object.values(PIERCE).map(x=>x[0]),()=>'',n=>{const id=Object.keys(PIERCE).find(k=>PIERCE[k][0]===n);if(L().length>=16)return;const base={id,style:['lobe','septum'].includes(id)?'hoop':'stud',metal:'gold',size:1};if(PIERCE[id][1])for(const side of ['L','R']){if(['nostril','brow','lip'].includes(id)&&side==='R')continue;L().push({...base,side});}else L().push(base);put();});
  const G=[...new Set(L().map(q=>q.id))].filter(k=>PIERCE[k]);for(const id of G){const Q=L().filter(q=>q.id===id),a=Q[0],each=(k,v)=>{touch();Q.forEach(q=>q[k]=v);put();},nm=PIERCE[id][0];
    chips(p,nm,['Stud','Hoop','Barbell','Drop','Remove'],()=>a.style[0].toUpperCase()+a.style.slice(1),v=>{if(v==='Remove'){touch();H.S.piercings=L().filter(q=>q.id!==id);put();}else each('style',v.toLowerCase());});
    chips(p,nm+' metal',Object.values(METAL_NAMES),()=>METAL_NAMES[a.metal]||'Gold',v=>each('metal',Object.keys(METAL_NAMES).find(k=>METAL_NAMES[k]===v)));
    if(PIERCE[id][1])chips(p,nm+' side',SI,()=>Q.length>1?'Both':a.side==='R'?'Right':'Left',v=>{touch();H.S.piercings=[...L().filter(q=>q.id!==id),...(v==='Both'?['L','R']:[v[0]]).map(side=>({...a,side}))];put();});
    slider(p,nm+' size',()=>a.size||1,v=>{Q.forEach(q=>q.size=v);H.applyMaterials();bump();},.6,id==='lobe'?4:2,null,{def:1,to:v=>Math.round(v*100),from:x=>x/100});}
  chips(p,'Grill',['None','Gold','Silver','Rose gold'],()=>({gold:'Gold',silver:'Silver',rose:'Rose gold'}[(H.S.teeth||{}).grill]||'None'),v=>{touch();H.S.teeth={...(H.S.teeth||{}),grill:{Gold:'gold',Silver:'silver','Rose gold':'rose'}[v]||'none'};H.applyMaterials();save();bump();});}
const refit=()=>{writeLook();return H.outfit().then(()=>{save();bump();});};
let preview,exporting=false,HD=null,heldKey='';
const LOCKS={Body:['base','gender','age','height','stature','statureUser','weight','muscle','prop'],Face:['race','ident','identK','asym','seed','detail','skin','skinTex','eye','eyeX','iris','skinFit','tone','skinx','parts'],Hair:['hair','brows','beard','liveHair','hairLive'],Outfit:[...OUTFIT_KEYS,'wear'],Pose:['pose','expr','customPose','held']};
const locked=new Set();
function action(p,label,fn){
  const b=el('button','chip',label);b.type='button';b.onclick=fn;p.appendChild(b);return b;
}
function compare(p){
  const r=el('div','chips compare');
  for(const [label,id] of [['Front','straight'],['¾','angle'],['Left','left'],['Right','right'],['Back','rear'],['Full','body']])action(r,label,()=>frame(id));
  p.appendChild(r);
}
/* pictures of every cut and beard, drawn by this very renderer (tools/figure-thumbs.mjs) */
const HT=id=>'assets/human/s/'+id+'.webp';
const groomTiles=(p,label,list)=>tiles(p,label,list.map(g=>({id:'g:'+g.id,label:g.name,thumb:HT('h_'+g.id)})),()=>H.S.hair.style,id=>{delete H.S.liveHair;delete H.S.hair.render;delete H.S.hair.swept;H.S.hair.style=id;for(const x of PANEL.querySelectorAll('.tile[data-asset^="g:"]'))x.setAttribute('aria-pressed',String(x.dataset.asset===id));refit();});
const hairColour=(p,label='Hair colour')=>sw(p,label,HAIR_NATURAL,()=>H.S.hair.color,c=>{H.S.hair.color=c;H.S.brows.color=c;if(H.S.beard)H.S.beard.color=c;refit();});
const setTone=(k,hex)=>{Object.assign(H.S,toneOf(k));if(hex)H.S.skin=hex;return H.apply().then(()=>{H.applySkin();save();bump();});};
let look=null; /* the reference photo stays on this device: it is an object URL, never uploaded or saved */
function dropPhoto(){if(!look)return;URL.revokeObjectURL(look.url);look.box.remove();look=null;}
function addPhoto(f){
  dropPhoto();const url=URL.createObjectURL(f),box=el('div'),img=el('img'),bar=el('div','pickbar'),hint=el('small','','Pick a colour, then tap it in the photo');let what='';
  box.id='likeness';img.src=url;img.alt='Your reference photo';
  const x=el('button','close','×');x.type='button';x.setAttribute('aria-label','Remove reference photo');x.onclick=dropPhoto;
  for(const n of ['Skin','Hair','Eyes']){const b=el('button','chip',n);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{what=what===n?'':n;for(const q of bar.children)q.setAttribute('aria-pressed',String(q===b&&!!what));box.classList.toggle('picking',!!what);hint.textContent=what?'Tap the '+what.toLowerCase()+' in the photo':'Pick a colour, then tap it in the photo';};bar.append(b);}
  img.onclick=e=>{if(!what)return;const r=img.getBoundingClientRect(),k=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight),px=(e.clientX-r.left-(r.width-img.naturalWidth*k)/2)/k,py=(e.clientY-r.top-(r.height-img.naturalHeight*k)/2)/k,R=Math.max(2,Math.round((what==='Eyes'?2:5)/k));
    if(px<0||py<0||px>img.naturalWidth||py>img.naturalHeight)return;const c=el('canvas');c.width=c.height=R*2+1;const g=c.getContext('2d');g.drawImage(img,-Math.round(px)+R,-Math.round(py)+R);const rgb=medianPatch(g.getImageData(0,0,c.width,c.height).data),hex=toHex(rgb);touch();
    if(what==='Skin')setTone(nearestTone(rgb)).then(()=>show(tab,true));else if(what==='Hair'){H.S.hair.color=hex;H.S.brows.color=hex;if(H.S.beard)H.S.beard.color=hex;refit().then(()=>show(tab,true));}else{H.S.eye=hex;H.setEye(hex);save();bump();show(tab,true);}
    hint.textContent=what+' matched';};
  box.append(img,x,bar,hint);document.body.append(box);look={url,box};
}
const wearLook=(name,o)=>{const keep={};for(const g of locked)for(const k of LOCKS[g])keep[k]=structuredClone(H.S[k]);return setState({...structuredClone(DEFAULT),...structuredClone(o),...keep}).then(()=>{if(lightName==='Dusk')setLight('Portrait');frame('angle');toast(name+'. Change anything you like.',1800);});};
function personalise(p){
  const box=el('details','personal'),summary=el('summary','','Make yourself');
  box.open=localStorage.getItem('n0.makeyou')!=='0';box.addEventListener('toggle',()=>{try{localStorage.setItem('n0.makeyou',box.open?'1':'0');}catch{}});box.append(summary);
  tiles(box,'Start from someone',Object.keys(STARTERS).map(n=>({id:'p:'+n,label:n,thumb:HT('p_'+n.toLowerCase())})),()=>'',id=>wearLook(id.slice(2),STARTERS[id.slice(2)]));
  const r=el('div','chips');
  const input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.hidden=true;input.onchange=()=>{const f=input.files[0];if(f)addPhoto(f);input.value='';};
  action(r,'Match a photo',()=>input.click());r.append(input);action(r,'Surprise me',()=>$('#frand').click());box.append(r);
  box.append(el('p','note','Add a photo to copy skin, hair and eye colour from it. It stays on this device.'));
  chips(box,'Body',['Female','Male'],()=>H.S.base==='female'?'Female':'Male',n=>{H.setBase(n.toLowerCase());H.apply().then(()=>{save();bump();show(0,true);});});
  chips(box,'Build',Object.keys(BUILDS),()=>Object.keys(BUILDS).find(k=>Math.abs(BUILDS[k].weight-H.S.weight)<.02&&Math.abs(BUILDS[k].muscle-H.S.muscle)<.02)||'',n=>{Object.assign(H.S,BUILDS[n]);H.apply().then(()=>H.outfit()).then(()=>{save();bump();show(0,true);});});
  sw(box,'Skin',SKIN_TONES.map(x=>x[0]),()=>H.S.skinFit?H.S.skin:'',c=>{setTone(SKIN_TONES.findIndex(x=>x[0]===c));});
  chips(box,'Face shape',IDENTITY_NAMES(H.S.base),()=>H.S.ident||'',n=>{H.S.ident=n;H.S.identK=H.S.identK>.2?H.S.identK:.6;H.apply().then(()=>{save();bump();});});
  sw(box,'Eyes',EYES_NATURAL,()=>H.S.eye,c=>{H.S.eye=c;H.setEye(c);});
  hairColour(box);
  const go=el('div','chips');for(const [t,i] of [['Shape the face',1],['Choose hair',2],['Choose clothes',3]])action(go,t,()=>show(i));box.append(go);
  compare(box);
  const more=el('details','personal');more.append(el('summary','','Keep when starting over or randomizing'));const row=el('div','chips');
  for(const name in LOCKS){const b=action(row,name,()=>{if(locked.has(name))locked.delete(name);else locked.add(name);b.setAttribute('aria-pressed',String(locked.has(name)));});b.setAttribute('aria-pressed',String(locked.has(name)));}
  more.append(row);box.append(more);p.append(box);
}
const favourites=new Set((()=>{try{return JSON.parse(localStorage.getItem('n0.favouriteAssets')||'[]');}catch{return [];}})());
function catalog(p){
  const q=el('input','search');q.type='search';q.placeholder=tab===2?'Find a hairstyle':'Find clothing or accessories';q.setAttribute('aria-label',q.placeholder);
  let only=false;
  q.oninput=()=>{for(const b of p.querySelectorAll('.tile'))b.hidden=!b.title.toLowerCase().includes(q.value.trim().toLowerCase())||(only&&!favourites.has(b.dataset.asset));};
  p.append(q);
  const bar=el('div','chips');p.append(bar);
  const fav=action(bar,'Favourites',()=>{only=!only;fav.setAttribute('aria-pressed',String(only));q.oninput();});
  action(bar,'Save selected',()=>{
    for(const tile of p.querySelectorAll('.tile[data-asset][aria-pressed=true]'))favourites.add(tile.dataset.asset);
    try{localStorage.setItem('n0.favouriteAssets',JSON.stringify([...favourites]));toast('Saved fitted items');}catch{toast('Storage full');}
  });
  action(bar,'Unsave selected',()=>{
    for(const tile of p.querySelectorAll('.tile[data-asset][aria-pressed=true]'))favourites.delete(tile.dataset.asset);
    try{localStorage.setItem('n0.favouriteAssets',JSON.stringify([...favourites]));q.oninput();}catch{toast('Storage full');}
  });
}
const SUITS=id=>/suit|culturalibre/.test(id);
const inSlot=slot=>libItems('clothes',id=>H.lib.clothes.some(x=>x.id===id&&x.slot===slot&&!RETIRED.has(id)));
function fitted(p,slot,label){
  tiles(p,label,[none,...inSlot(slot)],()=>H.S[slot].style,id=>{
    H.S.suit.style='none';H.S[slot]={style:id,color:'#ffffff'};
    if(H.S.wear)H.S.wear.on=false;
    WR.refresh();refit().then(()=>show(tab,true));
  });
}

/* ---- Wardrobe kit: hundreds of modular pieces (cut or fitted mesh x silhouette x material x pattern), any colourway, any combination ---- */
let WK=null;const wkState={slot:'top',q:'',cw:null,limit:48};
const wkCatalog=()=>WK||(WK=buildCatalog({library:H.lib}));
function wardrobeKit(p){
  const cat=wkCatalog();head(p,'Wardrobe · '+cat.length+' real garments');
  p.appendChild(el('p','note','Every piece is its own slot, so any top works with any bottom, outerwear, shoes and headwear. Every piece is a real authored garment with its own texture and fit. Pick a piece, then a tint if you want one.'));
  chips(p,'Part',SLOTS.map(s=>SLOT_LABEL[s]),()=>SLOT_LABEL[wkState.slot],n=>{wkState.slot=SLOTS.find(s=>SLOT_LABEL[s]===n);wkState.limit=48;show(tab,true);});
  const qr=el('div','row sw');const q=el('input','');q.type='search';q.placeholder='Search '+SLOT_LABEL[wkState.slot].toLowerCase()+' (denim, hoodie, plaid)';q.value=wkState.q;q.setAttribute('aria-label','Search pieces');q.style.cssText='flex:1;min-height:44px;border-radius:12px;padding:0 12px;background:rgba(255,255,255,.08);color:inherit;border:1px solid rgba(255,255,255,.18)';
  qr.append(q);p.appendChild(qr);
  const part=wkState.slot,slot=slotOf(part),terms=wkState.q.toLowerCase().split(/\s+/).filter(Boolean),all=cat.filter(x=>x.part===part&&terms.every(t=>x.name.toLowerCase().includes(t)||x.tags.some(g=>g.includes(t))));
  const cwNow=()=>wkState.cw?COLOURWAYS.find(c=>c.id===wkState.cw):null;
  const apply=async fn=>{touch();fn();if(H.S.wear)H.S.wear.on=false;if(WR)WR.refresh();await refit();H.applyMaterials();show(tab,true);};
  const act=(label,fn)=>{const b=el('button','chip',label);b.type='button';b.addEventListener('click',fn);return b;};
  const ar=el('div','row sw');ar.append(act('Shuffle outfit',()=>apply(()=>{randomOutfit(H.S,cat);Object.assign(H.S,{suit:{style:'none',color:'#ffffff'}},dress(H.S.base));if(H.S.suit.style!=='none'||/^cut_jacket/.test(H.S.top.style))H.S.outer={...H.S.outer,style:'none'};})),act('Clear '+SLOT_LABEL[part].toLowerCase(),()=>apply(()=>{H.S[slot]={style:'none',color:H.S[slot].color};})));p.appendChild(ar);
  const w=el('div','tiles wrap');
  all.slice(0,wkState.limit).forEach(it=>{const b=el('button','tile');b.type='button';b.title=it.name;b.setAttribute('aria-label',it.name);
    const on=H.S[slot]&&H.S[slot].style===it.style;b.setAttribute('aria-pressed',String(!!on));
    b.dataset.asset=it.style;const i=el('img');i.src=th(it.style);i.alt='';i.loading='lazy';b.appendChild(i);b.appendChild(el('small','',it.name));
    b.addEventListener('click',()=>apply(()=>applyPiece(H.S,it,cwNow())));w.appendChild(b);});
  p.appendChild(w);
  p.appendChild(el('p','note',all.length?('Showing '+Math.min(all.length,wkState.limit)+' of '+all.length):'Nothing matches. Try another word.'));
  if(all.length>wkState.limit){const m=act('Show more',()=>{wkState.limit+=48;show(tab,true);});p.appendChild(m);}
  sw(p,'Tint',COLOURWAYS.map(c=>c.main),()=>cwNow()&&cwNow().main,c=>{const cw=COLOURWAYS.find(x=>x.main===c)||{main:c,accent:'#222222'};wkState.cw=cw.id||null;if(H.S[slot]&&H.S[slot].style!=='none')recolour(H.S,slot,cw);H.applyMaterials();});
  let t;q.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{wkState.q=q.value;wkState.limit=48;show(tab,true);},350);});
}

/* Hair model vs strands: the fitted hair model (cards) is the style; the strand pass is grown from it so the style is kept. Compare renders both from the current camera side by side. */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const later=(fn,ms=140)=>{let t=0;return (...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms);};};
const regrow=(p,label,get,set,lo,hi,def)=>{const go=later(v=>{set(v);save();bump();});slider(p,label,get,go,lo,hi,null,{preview:true,def});}; /* these regrow every strand, so wait for the finger to rest */
function hairlinePanel(p){
  const c=H.S.hair,f=()=>c.fx||(c.fx={});head(p,'Hairline');
  chips(p,'Shape',Object.keys(HAIRLINES),()=>f().line||'Natural',n=>{f().line=n;frame('face');});
  regrow(p,'Hairline height',()=>f().lineH??0,v=>f().lineH=v,-1,1,0);regrow(p,'Sideburns',()=>f().sideburn??0,v=>f().sideburn=v,0,1,0);
}
function browPanel(p){
  const f=()=>H.S.brows.fx||(H.S.brows.fx={}),on=TIER!=='Low'&&H.S.hair.render!=='cards';head(p,'Brows and lashes');
  tiles(p,'Eyebrows',[none,...libItems('eyebrows')],()=>H.S.brows.style,n=>{H.S.brows.style=n;refit();});
  sw(p,'Brow colour',HAIR_NATURAL,()=>H.S.brows.color,c=>{H.S.brows.color=c;refit();});
  if(on)for(const [t,k,lo,hi] of [['Brow fullness','density',.4,1.8],['Brow thickness','thickness',.6,1.6],['Brow length','length',.6,1.5]])regrow(p,t,()=>f()[k]??1,v=>f()[k]=v,lo,hi,1);
  chips(p,'Lashes',['On','Off'],()=>H.S.lashes?'On':'Off',n=>{H.S.lashes=n==='On';refit();});
  if(H.S.lashes)regrow(p,'Lash length',()=>H.S.lashLen??(H.S.base==='male'?.4:.5),v=>{H.S.lashLen=v;refit();},.25,1.4,H.S.base==='male'?.4:.5);
}
let hairWarm=false;
function hairPanel(p){
  if(!hairWarm){hairWarm=true;setTimeout(()=>H.prefetch('hair').then(()=>H.prefetch('eyebrows')),600);} /* fitted models are only fetched ahead once someone is choosing hair */
  const c=H.S.hair,f=()=>c.fx||(c.fx={}),fx=(label,k,lo,hi)=>slider(p,label,()=>f()[k]??HAIRFX[k]??0,v=>{f()[k]=v;},lo,hi,null,{preview:true,def:HAIRFX[k]??0});
  const grow=(...a)=>regrow(p,...a);
  head(p,'Hair physics');
  if(TIER==='Low'||c.render==='cards')p.appendChild(el('p','note',TIER==='Low'?'Low quality uses hair cards. Switch to High in View for simulated strands.':'Classic cards are on. Choose Strands to simulate every lock.'));
  chips(p,'Render',['Strands','Classic cards'],()=>c.render==='cards'?'Classic cards':'Strands',n=>{if(n==='Strands')delete c.render;else c.render='cards';show(2,true);});
  if(c.render!=='cards'&&TIER!=='Low'){
    fx('Gravity','gravity',0,2);fx('Stiffness','stiffness',0,1);fx('Wind','wind',0,3);fx('Wetness','wet',0,1);
    const r=el('div','row sw');for(const [t,fn] of [['Gust of wind',gust],['Hair flip',()=>{MO.play('Hair flip');setTimeout(()=>MO.active==='Hair flip'&&MO.play(null),3500);}],['Reset hair',()=>{touch();delete c.fx;save();show(2,true);bump();}]]){const b=el('button','chip',t);b.type='button';b.onclick=fn;r.appendChild(b);}p.appendChild(r);
    head(p,'Cut and texture');
    grow('Length',()=>c.length||1,v=>c.length=v,.4,1.8,1);grow('Fullness',()=>f().density??1,v=>f().density=v,.4,1.6,1);grow('Volume',()=>f().volume??1,v=>f().volume=v,.3,2.2,1);grow('Parting',()=>f().part??0,v=>f().part=v,-1,1,0);
    fx('Curl','curl',0,2.5);fx('Frizz','frizz',0,1.5);fx('Clumping','clump',0,1);fx('Strand thickness','thickness',.5,2);fx('Shine','shine',0,2);
    head(p,'Colour detail');
    const pick=(label,k,def)=>{const r=el('div','row');r.append(el('span','',label));const i=el('input','cpick');i.type='color';i.value=c[k]||def;i.setAttribute('aria-label',label);i.addEventListener('input',()=>{touch();c[k]=i.value;if(k==='hl'&&!c.hlAmt)c.hlAmt=.4;save();bump();});const x=el('button','chip','Clear');x.type='button';x.setAttribute('aria-label','Clear '+label.toLowerCase());x.onclick=()=>{touch();delete c[k];if(k==='hl')c.hlAmt=0;save();bump();show(2,true);};r.append(i,x);p.appendChild(r);};
    pick('Roots','root',c.color||'#2b1d16');pick('Tips','tip','#c08a4a');pick('Highlights','hl','#d9b27a');
    slider(p,'Highlight amount',()=>c.hlAmt||0,v=>{c.hlAmt=v;},0,1,null,{preview:true,def:0});slider(p,'Grey',()=>c.grey||0,v=>{c.grey=v;},0,1,null,{preview:true,def:0});
  }
  const adv=el('details','personal');adv.append(el('summary','','Older strand builder'));p.append(adv);p=adv;
  head(p,'Hair builder (procedural strands)');p.appendChild(el('p','note','Grow a new hairstyle from strands. This is for creating styles, not for animating the one you picked. It replaces the fitted style while it is on.'));const g=H.S.liveHair;
  const styles=Object.entries(HAIRCUTS).filter(([id])=>id!=='shaved');
  chips(p,'Cut',['Off',...styles.map(([,x])=>x.label)],()=>HAIRCUTS[g?.cut]?.label||'Off',name=>{
    EXP.stopHair();
    if(name==='Off')delete H.S.liveHair;
    else{
      const cut=styles.find(([,x])=>x.label===name)[0];
      H.S.liveHair={type:'wavy',length:1,wisps:.65,wet:0,clump:.35,wind:0,recession:0,...g,cut,groom:null};
      H.S.head.style='none';
      H.S.hair.style=({crew:'short03',buzz:'short03',quiff:'short02',undercut:'short02',bob:'bob01',long:'long01',layered:'long01',shoulder:'bob02'})[cut]||'ponytail01';
    }
    refit().then(()=>show(2,true));
  });
  if(!g)return;
  chips(p,'Texture',Object.keys(HAIR_TYPES),()=>g.type,n=>{g.type=n;save();bump();});
  for(const [label,k,lo,hi] of [['Length','length',.55,1.35],['Hairline','recession',0,.6],['Loose strands','wisps',0,1.35],['Clumping','clump',0,1],['Wind','wind',0,3],['Wetness','wet',0,1]])
    slider(p,label,()=>g[k],v=>{g[k]=v;if(k==='length'||k==='recession')g.groom=null;},lo,hi,null,{preview:true,def:k==='length'?1:k==='clump'?.35:0});
  p.append(el('p','note','Live in High and Cinematic. Low quality and GLB use the fitted fallback style. Hats pause the simulation.'));
}
/* ---- pose refine and mirror: anatomical joint values (src/hx/joints.js) over the current pose. Editing copies the pose into H.S.customPose, so the library stays untouched. ---- */
const REFINE=[['Spine','spine'],['Neck','neck'],['Head','head'],['Shoulder','shoulder'],['Elbow','elbow'],['Forearm','forearm'],['Wrist','wrist'],['Hip','hip'],['Knee','knee'],['Ankle','ankle']];
function poseData(){const A=H.poseData();return A?structuredClone({j:A.j,root:A.root,hand:A.hand}):null;}
function mirrorPose(){const A=poseData();if(!A)return false;const j={};for(const [k,v] of Object.entries(A.j)){const m=k.replace(/\.L$/,'.#').replace(/\.R$/,'.L').replace(/\.#$/,'.R');j[m]={...v};
  if(!/\./.test(k)){const f=j[m];for(const d of ['lat','rot'])if(f[d]!=null)f[d]=-f[d];}}
  const r=A.root||[0,0,0];H.S.customPose={j,root:[r[0],-r[1],-r[2]],hand:A.hand};H.pose('Custom');return true;}
let refineKey='spine',refineSide='L';
function refinePanel(p){
  const det=el('details','personal');det.append(el('summary','','Refine the pose'));
  const body=el('div','');det.appendChild(body);
  det.addEventListener('toggle',()=>{if(det.open)draw();});
  function draw(){body.textContent='';
    body.appendChild(el('p','note','Move a joint by hand. Limits follow a typical adult range. Your edit is saved with the look; Reset to Normal clears it.'));
    chips(body,'Joint',REFINE.map(x=>x[0]),()=>REFINE.find(x=>x[1]===refineKey)[0],n=>{refineKey=REFINE.find(x=>x[0]===n)[1];draw();});
    const sided=!['spine','neck','head'].includes(refineKey);
    if(sided)chips(body,'Side',['Left','Right','Both'],()=>refineSide==='L'?'Left':refineSide==='R'?'Right':'Both',n=>{refineSide=n[0]==='L'?'L':n[0]==='R'?'R':'B';draw();});
    import('./hx/joints.js').then(({JOINTS,clampDofs})=>{
      const def=JOINTS[refineKey];if(!def)return;
      const keys=sided?(refineSide==='B'?[refineKey+'.L',refineKey+'.R']:[refineKey+'.'+refineSide]):[refineKey];
      for(const [dof,d] of Object.entries(def.dofs)){
        slider(body,dof,()=>{const A=poseData();return (A&&A.j[keys[0]]&&A.j[keys[0]][dof])||0;},v=>{
          const A=poseData();if(!A)return;H.S.customPose=A;for(const k of keys){H.S.customPose.j[k]={...(H.S.customPose.j[k]||{}),[dof]:v};}
          H.S.living=false;H.pose('Custom');save();bump();},d.lim[0],d.lim[1],null,{step:1,def:0,to:v=>Math.round(v),from:x=>x});}
    });
  }
  p.appendChild(det);
}
const TABS=[
  p=>{personalise(p);head(p,'Base body');
    chips(p,'Body',['Male','Female'],()=>H.S.gender===1||H.S.gender===0?(H.S.base==='female'?'Female':'Male'):'',n=>{H.setBase(n.toLowerCase());H.apply().then(()=>{save();bump();show(0,true);});});
    if(H.S.gender!==1&&H.S.gender!==0)p.appendChild(el('p','note','This look was saved with a blended body ('+Math.round(H.S.gender*100)+'% male). Pick Male or Female to switch to a base body.'));
    head(p,'Height and age');
    const note=el('p','note');const ftin=cm=>{const t=cm/2.54,f=Math.floor(t/12);return f+'′'+Math.round(t-f*12)+'″';};
    const upd=()=>{const m=H.measure,cm=m.stature*100;note.textContent='Measured standing height '+cm.toFixed(1)+' cm ('+ftin(cm)+'). Reachable for this body: '+Math.round(Math.max(140,m.reach[0]*100))+' to '+Math.round(Math.min(215,m.reach[1]*100))+' cm.'+(m.clamped?' Your height was limited to what this body can do.':'');};
    slider(p,'Height (cm)',()=>H.S.stature||Math.round(H.measure.stature*100),v=>H.setStature(v),140,215,null,{step:1,to:v=>Math.round(v),from:x=>x,nstep:1,def:STATURE[H.S.base],after:(i,n)=>{upd();const m=Math.round(H.measure.stature*100);i.value=m;n.value=m;}});
    p.appendChild(note);upd();
    chips(p,'Presets',['Average','Tall'],()=>'',n=>{H.setStature(n==='Tall'?STATURE.presets[H.S.base]:STATURE[H.S.base]);H.apply().then(()=>{save();bump();show(0,true);});});
    slider(p,'Age (years)',()=>Math.max(ageFromYears(18),H.S.age),v=>H.S.age=v,ageFromYears(18),1,null,{step:.002,to:v=>Math.round(ageYears(v)),from:ageFromYears,def:.5});
    head(p,'Physique');slider(p,'Muscle',()=>H.S.muscle,v=>H.S.muscle=v,0,1);slider(p,'Weight',()=>H.S.weight,v=>H.S.weight=v,0,1);slider(p,'Proportions',()=>H.S.prop,v=>H.S.prop=v,0,1);
    partsPanel(p,BODY_PARTS,'Body looks');BS.panel(p);
    head(p,'Ancestry blend');for(const k of['african','asian','caucasian'])slider(p,k[0].toUpperCase()+k.slice(1),()=>H.S.race[k],v=>H.S.race[k]=v,0,1,null,{def:1/3});
    head(p,'Skin');tiles(p,'Texture',[{id:'auto',label:'Auto',glyph:'✦'},{id:'none',label:'Flat',glyph:'▭'},...H.lib.skins.map(x=>({id:x.id,label:nice(x.id),thumb:th('skin_'+x.id)}))],()=>H.S.skinTex,id=>{H.S.skinTex=id;H.applySkin();save();bump();});
    slider(p,'Tone',()=>H.S.tone,v=>{H.S.tone=v;H.applySkin();},.55,1.35,null,{def:1});sw(p,'Flat colour',SKIN,()=>H.S.skin,c=>{H.S.skin=c;H.S.skinTex='none';H.applySkin();show(0,true);});},
  p=>{if(FS.on){FS.panel(p);return;}
    const sb=el('button','chip','Sculpt face');sb.type='button';sb.title='Tap the jaw, nose, eyes or brow on the model and drag';sb.addEventListener('click',()=>{stopAnim();FS.enter();show(1,true);});p.appendChild(sb);p.appendChild(el('p','note','Sculpt face: tap a region on the model, drag to shape it, compare before and after.'));
    partsPanel(p,FACE_PARTS,'Face looks');
    head(p,'Expression');tiles(p,'Expression',Object.keys(EXPRESSIONS).map(k=>({id:k,label:k,live:{kind:'face',expr:k}})),()=>Object.keys(EXPRESSIONS).find(k=>JSON.stringify(EXPRESSIONS[k])===JSON.stringify(H.S.expr))||'',n=>{H.S.expr={...EXPRESSIONS[n]};H.expr();save();bump();});
    head(p,'Head and brow');dslider(p,'Head width',D('head','head-scale-horiz'));dslider(p,'Head height',D('head','head-scale-vert'));dslider(p,'Head depth',D('head','head-scale-depth'));dslider(p,'Forehead',D('forehead','forehead-scale-vert'));dslider(p,'Brow ridge',D('forehead','forehead-nubian'));dslider(p,'Brow angle',D('eyebrows','eyebrows-angle'));
    browPanel(p);head(p,'Eyes');dslider(p,'Eye size',D('eyes','eye-scale'));dslider(p,'Eye height',D('eyes','eye-height1'));dslider(p,'Eye spacing',D('eyes','eye-push1'));dslider(p,'Eye corners',D('eyes','eye-corner1'));dslider(p,'Eye bags',D('eyes','eye-bag-height'));
    head(p,'Nose');dslider(p,'Nose width',D('nose','nose-scale-horiz'));dslider(p,'Nose length',D('nose','nose-scale-vert'));dslider(p,'Nose depth',D('nose','nose-scale-depth'));dslider(p,'Bridge hump',D('nose','nose-hump'));dslider(p,'Tip',D('nose','nose-point'));dslider(p,'Nostrils',D('nose','nose-nostrils-width'));
    head(p,'Mouth and jaw');dslider(p,'Mouth width',D('mouth','mouth-scale-horiz'));dslider(p,'Lip fullness',D('mouth','mouth-lowerlip-volume'));dslider(p,'Upper lip',D('mouth','mouth-upperlip-volume'));dslider(p,'Chin',D('chin','chin-prominent'));dslider(p,'Jaw width',D('chin','chin-width'));dslider(p,'Chin height',D('chin','chin-height'));dslider(p,'Cheeks',D('cheek','cheek-volume'));dslider(p,'Cheekbones',D('cheek','cheek-bones'));dslider(p,'Ear size',D('ears','ear-scale'));
    head(p,'Eye colour');{const X=()=>H.S.eyeX||(H.S.eyeX={}),redraw=()=>{H.setEye(H.S.eye);save();bump();};
      chips(p,'Look',Object.keys(EYE_LOOKS),()=>X().look||'',n=>{touch();const L=EYE_LOOKS[n];H.S.eye=L.col;H.S.eyeX={...X(),look:n,rim:L.col2,pat:L.pat};redraw();show(1,true);});
      sw(p,'Custom colour',EYE,()=>H.S.eye,c=>{touch();H.S.eye=c;H.S.eyeX={...X(),look:'',rim:null};redraw();});
      chips(p,'Iris pattern',['Two-tone','Solid','Central','Sector'],()=>({two:'Two-tone',solid:'Solid',central:'Central',sector:'Sector'}[X().pat||'two']),n=>{touch();H.S.eyeX={...X(),pat:{'Two-tone':'two',Solid:'solid',Central:'central',Sector:'sector'}[n]};redraw();});
      chips(p,'Right eye',['Same','Different'],()=>X().eye2?'Different':'Same',n=>{touch();H.S.eyeX={...X(),eye2:n==='Different'?(X().eye2||'#3d6fa8'):null};redraw();show(1,true);});
      if(X().eye2)sw(p,'Right eye colour',EYE,()=>X().eye2,c=>{touch();H.S.eyeX={...X(),eye2:c};redraw();});
      const es=(label,k,def,mn=0,mx=1)=>slider(p,label,()=>X()[k]??def,v=>{X()[k]=v;},mn,mx,null,{def,after:()=>{H.setEye(H.S.eye);}});
      es('Limbal ring','limbal',.7);es('Iris detail','crypts',.5);es('Bloodshot','red',.15);}
    slider(p,'Iris size',()=>H.S.iris??1,v=>{H.S.iris=v;H.setEye(H.S.eye);},.6,1.4,null,{def:1,after:()=>{}});slider(p,'Pupil size',()=>H.S.pupil??.36,v=>{H.S.pupil=v;H.setEye(H.S.eye);},.15,.6,null,{def:.36});
    head(p,'All morphs');const q=el('input','search');q.type='search';q.placeholder='Search morphs, e.g. nose, jaw, ear';q.setAttribute('aria-label','Search morphs');p.appendChild(q);
    const groups=[...new Set(H.man.detail.filter(d=>!d.hidden).map(d=>d.group))];let region='';const box=el('div','list');
    const rs=el('div','chips');const mk=(g,lab)=>{const b=el('button','chip',lab);b.type='button';b.setAttribute('aria-pressed',String(region===g));b.addEventListener('click',()=>{region=g;rs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw();});rs.appendChild(b);};
    mk('','All');groups.forEach(g=>mk(g,g));p.appendChild(rs);p.appendChild(box);
    const rr=el('button','chip','Reset region');rr.type='button';rr.addEventListener('click',()=>{touch();for(const d of H.man.detail)if(!region||d.group===region)delete H.S.detail[d.id];H.apply().then(()=>{save();bump();draw();});});p.appendChild(rr);
    function draw(){box.innerHTML='';const t=q.value.trim().toLowerCase();let n=0;for(const d of H.man.detail){if(d.hidden)continue;if(region&&d.group!==region)continue;if(t&&!(d.name+' '+d.group).toLowerCase().includes(t))continue;if(++n>40)break;slider(box,nice(d.name),()=>H.S.detail[d.id]||0,v=>{H.S.detail[d.id]=v;},d.bi?-1:0,1,null,{def:0});}if(!n)box.appendChild(el('p','note','No morphs match. Try a shorter word.'));}
    q.addEventListener('input',draw);draw();},
  p=>{compare(p);head(p,'Hairstyle');catalog(p);
    const none1=el('div','chips');action(none1,'No hair',()=>{touch();delete H.S.liveHair;H.S.hair.style='none';refit().then(()=>show(2,true));});p.append(none1);
    for(const cat of [...new Set(GROOMS.map(g=>g.cat))])groomTiles(p,cat,GROOMS.filter(g=>g.cat===cat));
    hairColour(p,'Natural colours');sw(p,'Bright colours',HAIRC.slice(6),()=>H.S.hair.color,c=>{H.S.hair.color=c;H.S.brows.color=c;refit();});
    if(TIER!=='Low'&&H.S.hair.render!=='cards')hairlinePanel(p);
    head(p,'Facial hair');tiles(p,'Beard',[none,...BEARDS.map(b=>({id:'b:'+b.id,label:b.name,thumb:HT('b_'+b.id)}))],()=>(H.S.beard||{}).style||'none',id=>{H.S.beard={...(H.S.beard||{}),style:id,color:(H.S.beard&&H.S.beard.color)||H.S.hair.color};H.skinLayers.schedule(0);H.groom().update(true).then(()=>{save();bump();});});
    sw(p,'Beard colour',HAIRC,()=>(H.S.beard||{}).color,c=>{touch();H.S.beard={...(H.S.beard||{style:'none'}),color:c};H.groom().update(true);H.skinLayers.schedule(100);save();});
    browPanel(p);hairPanel(p);
    {const old=el('details','personal'),choose=n=>{delete H.S.liveHair;H.S.hair.style=n;refit().then(()=>show(2,true));};old.append(el('summary','','Library hairstyles'));
      tiles(old,'Studio',libItems('hair',id=>!id.startsWith('elvs_')),()=>H.S.hair.style,choose);tiles(old,'Elvaerwyn',libItems('hair',id=>id.startsWith('elvs_')),()=>H.S.hair.style,choose);
      old.append(el('p','note','Elvaerwyn hair collection · CC BY · Credit the artist when sharing.'));p.append(old);}
    head(p,'Piercings and grill');piercingPanel(p);
    head(p,'Neck chains');{const L=()=>H.S.chains||(H.S.chains=[]),put=()=>{H.applyMaterials();save();bump();show(tab,true);},lab=(o,v)=>Object.keys(o).find(k=>o[k]===v);
      L().forEach((c,i)=>{const n=L().length>1?' '+(i+1):'';chips(p,'Chain'+n,[...Object.values(CHAINS),'Remove'],()=>CHAINS[c.style],v=>{touch();if(v==='Remove')L().splice(i,1);else c.style=lab(CHAINS,v);put();});
        chips(p,'Length'+n,Object.values(LENGTHS),()=>LENGTHS[c.length]||LENGTHS.mid,v=>{touch();c.length=lab(LENGTHS,v);put();});
        chips(p,'Metal'+n,['Gold','Silver','Rose gold','Black steel'],()=>({gold:'Gold',silver:'Silver',rose:'Rose gold',black:'Black steel'}[c.metal]||'Gold'),v=>{touch();c.metal={Gold:'gold',Silver:'silver','Rose gold':'rose','Black steel':'black'}[v];put();});
        chips(p,'Pendant'+n,Object.values(PENDANTS),()=>PENDANTS[c.pendant]||'None',v=>{touch();c.pendant=lab(PENDANTS,v);put();});
        chips(p,'Worn'+n,['Under the top','Over the top'],()=>c.over?'Over the top':'Under the top',v=>{touch();c.over=v==='Over the top';put();});
        slider(p,'Thickness'+n,()=>c.size||1,v=>{c.size=v;H.applyMaterials();bump();},.6,1.8,null,{def:1,to:v=>Math.round(v*100),from:x=>x/100});});
      if(L().length<3){const a=el('button','chip','Add a chain');a.type='button';a.addEventListener('click',()=>{touch();L().push({style:'cuban',length:['mid','short','long'][L().length],metal:'gold',pendant:'none',over:false});put();});p.append(a);}}
    head(p,'Wet look');slider(p,'Soaked',()=>H.S.wet||0,v=>{H.S.wet=v;H.S.skinx={...H.S.skinx,sweat:v*.9};const c=H.S.hair;c.fx={...(c.fx||{}),wet:v,clump:Math.max(HAIRFX.clump??0,v*.85)};H.applyMaterials();H.applySkin();},0,1,null,{def:0});
    head(p,'Skin and makeup');
    sw(p,'Skin tone',SKIN,()=>H.S.skinFit?H.S.skin:'',c=>{touch();H.S.skin=c;H.S.skinFit=1;H.applySkin();H.skinLayers.schedule(100);save();bump();});
    slider(p,'Freckles',()=>(H.S.skinx||{}).freckles||0,v=>{H.S.skinx={...H.S.skinx,freckles:v};H.skinLayers.schedule(300);},0,1,null,{def:0});
    {const X=(k,l,d,ms=0)=>slider(p,l,()=>{const v=(H.S.skinx||{})[k];return v==null||v==='auto'?d():v;},v=>{H.S.skinx={...H.S.skinx,[k]:v};if(k==='wrinkles')H.skinLayers.schedule(500);H.applySkin();},0,1,null,{def:0});
      X('wrinkles','Lines and folds',()=>H.skinLife()[0]);X('sun','Sun damage',()=>0);X('sweat','Sweat',()=>0);}
    slider(p,'Body hair',()=>(H.S.skinx||{}).bodyHair??(H.S.gender>.5?.38:0),v=>{H.S.skinx={...H.S.skinx,bodyHair:v};H.fuzz();},0,1,null,{def:0});slider(p,'Veins',()=>(H.S.skinx||{}).veins??.3,v=>{H.S.skinx={...H.S.skinx,veins:v};H.inkPaint();},0,1,null,{def:.3});
    chips(p,'Lips',['Natural','Rose','Red','Plum'],()=>({'':'Natural','#c9707a':'Rose','#a3202e':'Red','#6b2a4a':'Plum'}[((H.S.skinx||{}).makeup||{}).lip||'']||'Natural'),n=>{touch();const c={Natural:'',Rose:'#c9707a',Red:'#a3202e',Plum:'#6b2a4a'}[n];H.S.skinx={...H.S.skinx,makeup:{...((H.S.skinx||{}).makeup||{}),lip:c||undefined,lipAmt:c?.7:0}};H.skinLayers.schedule(100);save();});
    chips(p,'Eyes',['None','Liner','Winged liner'],()=>{const m=(H.S.skinx||{}).makeup||{};return m.liner?(m.wing?'Winged liner':'Liner'):'None';},n=>{touch();H.S.skinx={...H.S.skinx,makeup:{...((H.S.skinx||{}).makeup||{}),liner:n!=='None'?1:0,wing:n==='Winged liner'?1:0}};H.skinLayers.schedule(100);save();});
    inkPanel(p,{H,el,head,chips,slider,touch,save,bump,toast,redraw:()=>show(tab,true)});
    if(H.S.liveHair)return;head(p,'Experimental strands');p.appendChild(el('p','note','Real moving strands that swing with the head and the pose. Pick a style, then a quality. They sit on top of the fitted hair above; set that to None to see them alone.'));
    const st=EXP.state,styles=Object.entries(EXP.STYLES).map(([id,v])=>({id,label:v.label,svg:ICONS['hair_'+(id==='low ponytail'?'ponytail':id)]||ICONS.hair_pixie}));
    tiles(p,'Style',[{id:'off',label:'Off',svg:ICONS.strand_off},...styles],()=>st.hair?st.hair.style:'off',id=>{if(id==='off'){EXP.stopHair();}else if(!EXP.startHair(st.hair?st.hair.lod:'medium',id))toast('Could not find a scalp to grow hair from on this look.',3600);save();bump();});
    chips(p,'Quality',['low','medium','high'],()=>st.hair?st.hair.lod:'medium',n=>{if(st.hair)EXP.startHair(n,st.hair.style);});
    head(p,'Hair care');p.appendChild(el('p','note','Colour above also tints the strands.'));},
  p=>{wardrobeKit(p);head(p,'Fitted wardrobe');catalog(p);fitted(p,'top','Shirts');fitted(p,'bottom','Pants');p.appendChild(el('p','note','Mix and match: top, bottom, outerwear, shoes, headwear and glasses are separate pieces. A one-piece outfit or a dress replaces the top and bottom. Start from a preset or shuffle, then change any piece.'));outfitTools(p);
    tiles(p,'One-piece outfit',[none,...libItems('clothes',SUITS)],()=>H.S.suit.style,n=>{H.S.suit.style=n;refit().then(()=>show(3,true));});sw(p,'Tint',['#ffffff',...PAL],()=>H.S.suit.color,c=>{H.S.suit.color=c;refit();});
    head(p,'Shoes');tiles(p,'Shoes',[none,...libItems('clothes',id=>/^shoes/.test(id)),...inSlot('shoes')],()=>H.S.shoes.style,n=>{H.S.shoes.style=n;refit();});sw(p,'Tint',['#ffffff',...PAL],()=>H.S.shoes.color,c=>{H.S.shoes.color=c;refit();});
    head(p,'Headwear and glasses');tiles(p,'Headwear',[none,...libItems('clothes',id=>/fedora/.test(id)),...inSlot('head')],()=>H.S.head.style,n=>{H.S.head.style=n;refit();});sw(p,'Colour',['#1a1a1a','#ffffff',...PAL],()=>H.S.head.color,c=>{H.S.head.color=c;refit();});
    tiles(p,'Glasses',[none,{id:'sunglasses',label:'Shades',svg:ICONS.sunglasses},{id:'round',label:'Round',svg:ICONS.round},{id:'visor',label:'Visor',svg:ICONS.visor},...inSlot('glasses')],()=>H.S.glasses.style,n=>{H.S.glasses={style:n,color:STYLE.glasses.includes(n)?'#111111':'#ffffff'};refit().then(()=>show(3,true));});
    if(!STYLE.glasses.includes(H.S.glasses.style)){
      for(const [label,k,d,lo,hi] of [['Frame width','width',1,.8,1.2],['Bridge height (mm)','height',0,-.012,.012],['Depth (mm)','depth',0,-.015,.025]]){
        slider(p,label,()=>H.S.glasses[k]??d,v=>H.S.glasses[k]=v,lo,hi,null,d?{def:d}:{def:0,step:.001,to:v=>Math.round(v*1000),from:v=>v/1000});
      }
    }
    if(H.S.wear){
      head(p,'Saved cloth tee · Beta');
      chips(p,'Wear',['Off','On'],()=>H.S.wear.on?'On':'Off',n=>{H.S.wear.on=n==='On';WR.refresh();save();});
    }
    const advanced=el('details','personal');advanced.append(el('summary','','Experimental armour · 3D Garments Beta'));
    const link=el('a','chip','Open 3D');link.href='3d.html';advanced.append(link);p.append(advanced);
    {const p=advanced;
    head(p,'Armour (SDF)');p.appendChild(el('p','note','Modelled with signed distance fields, fitted to this body and skinned onto the same rig, so it poses with the character. It is rebuilt when you change the body.'));
    chips(p,'Armour',GEAR_PRESETS.map(k=>GEAR_LABELS[k]),()=>GEAR_LABELS[GR.state().preset],n=>{const k=GEAR_PRESETS.find(q=>GEAR_LABELS[q]===n);GR.set({preset:k});show(3,true);});
    if(GR.state().preset!=='none'){slider(p,'Blend',()=>GR.state().blend*1000,v=>{GR.set({blend:v/1000});},0,60,v=>(v/1000).toFixed(3)+' m');slider(p,'Plate thickness',()=>GR.state().thick*1000,v=>{GR.set({thick:v/1000});},4,30,v=>(v/1000).toFixed(3)+' m');p.appendChild(el('p','note',GR.info.state==='on'?GR.info.vertices.toLocaleString()+' vertices · baked in '+GR.info.ms+' ms':GR.info.state));}
    }
    head(p,'Cloth physics');{const c=()=>H.S.cloth||(H.S.cloth={}),v=(label,k,lo,hi)=>slider(p,label,()=>c()[k]??CLOTH_DEFAULT[k],x=>{c()[k]=x;},lo,hi,null,{preview:true,def:CLOTH_DEFAULT[k]});
      chips(p,'Simulate clothes',['On','Off'],()=>(c().on??true)?'On':'Off',n=>{c().on=n==='On';show(3,true);});
      if(c().on??true){v('Weight','weight',0,2.5);v('Stiffness','stiffness',0,1);v('Wind','wind',0,3);
        const slow=(label,k,lo,hi)=>{const go=later(x=>{c()[k]=x;save();bump();});slider(p,label,()=>c()[k]??1,go,lo,hi,null,{preview:true,def:1});};slow('Looseness','ease',0,2.5);slow('Freedom','flow',.3,2);
        const r=el('div','row sw'),b=el('button','chip','Gust of wind');b.type='button';b.onclick=gust;const x=el('button','chip','Reset cloth');x.type='button';x.onclick=()=>{touch();delete H.S.cloth;save();show(3,true);bump();};r.append(b,x);p.appendChild(r);}}
    head(p,'Hats, eyewear and headphones');extrasPanel(p,['Headwear','Eyewear']);head(p,'Watches, bracelets, rings and bags');extrasPanel(p,['Wrists','Hands','Sleeves and socks','Bags']);
    head(p,'Fabric');const SL={Top:'top',Bottom:'bottom',Outerwear:'outer',Outfit:'suit',Shoes:'shoes'};let fs='top';
    chips(p,'Garment',Object.keys(SL),()=>Object.keys(SL).find(k=>SL[k]===fs),n=>{fs=SL[n];show(3,true);});
    const cfg=()=>(H.S.mat[fs]=H.S.mat[fs]||{});const mat=()=>{H.applyMaterials();save();bump();};
    chips(p,'Fabric',Object.keys(H.FABRICS),()=>cfg().fabric||'',n=>{touch();cfg().fabric=n;delete cfg().rough;mat();});
    slider(p,'Roughness',()=>cfg().rough!=null?cfg().rough:((H.FABRICS[cfg().fabric]||{}).rough??.85),v=>{touch();cfg().rough=v;mat();},0,1,null,{def:.85});
    slider(p,'Weave scale',()=>cfg().uv||1,v=>{cfg().uv=v;mat();},.25,4,null,{def:1,to:v=>Math.round(v*100)});
    head(p,'Print');chips(p,'Print',Object.values(PRINTS).map(x=>x.label),()=>(PRINTS[cfg().print]||PRINTS.none).label,n=>{touch();const k=Object.keys(PRINTS).find(q=>PRINTS[q].label===n);if(k==='none')delete cfg().print;else{cfg().print=k;if(H.S.decal&&H.S.decal.art&&H.S.decal.slot===fs)H.S.decal=null;}mat();show(3,true);});
    if(cfg().print){slider(p,'Print size',()=>cfg().printSize||1,v=>{cfg().printSize=v;mat();},.4,2.5,null,{def:1,to:v=>Math.round(v*100),from:x=>x/100});}
    {const top=fs!=='bottom',on=Object.entries(BLOCKS).filter(([k,b])=>k==='none'||!b.on||b.on===(top?'top':'bottom'));if(fs!=='shoes'){chips(p,'Colour blocking',on.map(([,b])=>b.label),()=>(BLOCKS[(cfg().block||{}).mode]||BLOCKS.none).label,n=>{touch();const k=on.find(([,b])=>b.label===n)[0];if(k==='none')delete cfg().block;else cfg().block={color:'#f2efe8',...(cfg().block||{}),mode:k};mat();show(3,true);});if(cfg().block)sw(p,'Second colour',EXTRA_COL,()=>cfg().block.color,c=>{cfg().block.color=c;mat();});}}
    head(p,'Logo or graphic');chips(p,'Graphic',['None',...Object.values(ART).map(a=>a.label)],()=>(ART[(H.S.decal||{}).art]||{label:'None'}).label,n=>{touch();const k=Object.keys(ART).find(q=>ART[q].label===n),on=H.S.suit&&H.S.suit.style!=='none'?'suit':'top';if(k&&!PLAIN_FRONT.test((H.S[on]||{}).style||'')){toast('This front is split by buttons or seams. Pick a tee, tank or sweater first.',3600);show(3,true);return;}if(k&&H.S.mat[on])delete H.S.mat[on].print;H.setDecal(k?{slot:H.S.suit&&H.S.suit.style!=='none'?'suit':'top',art:k,x:.5,y:.5,scale:1.15,rot:0,opacity:1}:null);save();bump();show(3,true);});p.appendChild(el('p','note','Add a PNG, JPEG or WebP from this device. It is placed on the chest of the Top or Outfit and saved with the look.'));
    let ds=H.S.decal&&H.S.decal.slot||'top';chips(p,'Put on',['Top','Outfit'],()=>ds==='suit'?'Outfit':'Top',n=>{ds=n==='Outfit'?'suit':'top';if(H.S.decal){H.S.decal.slot=ds;mat();}});
    const f=el('input');f.type='file';f.accept='image/png,image/jpeg,image/webp';f.setAttribute('aria-label','Choose a logo image');
    f.addEventListener('change',async()=>{const file=f.files&&f.files[0];if(!file)return;try{touch();const img=await H.loadDecalFile(file);H.setDecal({slot:ds,img});save();bump();show(3,true);toast('Logo added to the '+(ds==='suit'?'outfit':'top')+'.');}catch(e){toast(e.message||String(e),4200);}f.value='';});
    p.appendChild(f);
    if(H.S.decal){const d=H.S.decal,up=()=>{H.setDecal(d);save();bump();};
      slider(p,'Across',()=>d.x,v=>{d.x=v;up();},0,1,null,{def:.5});slider(p,'Up',()=>d.y,v=>{d.y=v;up();},0,1,null,{def:.5});slider(p,'Size',()=>d.scale,v=>{d.scale=v;up();},.1,2.2,null,{def:.5});slider(p,'Rotate',()=>d.rot,v=>{d.rot=v;up();},-180,180,null,{def:0,to:v=>Math.round(v),from:x=>x,step:1});slider(p,'Opacity',()=>d.opacity,v=>{d.opacity=v;up();},.1,1,null,{def:1});
      const rm=el('button','chip','Remove logo');rm.type='button';rm.addEventListener('click',()=>{touch();H.setDecal(null);save();bump();show(3,true);});p.appendChild(rm);}
  },
  p=>{head(p,'Pose');chips(p,'Preview',['Still','Living'],()=>H.S.living?'Living':'Still',n=>{stopAnim();H.S.living=n==='Living';if(!H.S.living)preview.release();save();bump();});
    p.append(el('p','note','Normal is the default: upright, relaxed, arms hanging with a little clearance. Living adds breathing, a weight shift, gaze and blinking on top of the pose. Still restores your saved pose.'));
    {const r=el('div','row sw');
      const rn=el('button','chip','Reset to Normal');rn.type='button';rn.style.minHeight='44px';rn.onclick=()=>{touch();H.S.living=true;preview.release();stopAnim();delete H.S.customPose;H.pose('Normal');save();bump();show(4,true);};
      const mi=el('button','chip','Mirror');mi.type='button';mi.style.minHeight='44px';mi.onclick=()=>{touch();if(!mirrorPose()){toast('This pose is hand-keyed and cannot be mirrored. Pick one of the natural poses.',3200);return;}save();bump();show(4,true);};
      r.append(rn,mi);p.appendChild(r);}
    p.appendChild(el('p','note','Each picture is the pose on this body, drawn by the same renderer. They refresh when the body changes. Seated and leaning poses bring their own chair or wall.'));
    head(p,'Move');chips(p,'Performance',['Still',...MO.names],()=>MO.active||'Still',n=>{n==='Still'?stopAnim():startAnim(n);});
    slider(p,'Speed',()=>MO.speed,v=>{MO.speed=v;},.25,2,null,{preview:true,def:1});
    for(const [g,list] of Object.entries(POSE_GROUPS)){const l=list.filter(n=>POSES[n]);if(l.length)tiles(p,g,l.map(n=>({id:n,label:n,live:{kind:'body',pose:n}})),()=>H.S.pose,n=>{H.S.living=true;stopAnim();delete H.S.customPose;H.pose(n);save();bump();show(4,true);});}
    heldPanel(p,{H,head,tiles,chips,sw,touch,put:re=>{save();bump();if(re)show(4,true);}});
    refinePanel(p);},
  p=>{head(p,'Saved looks');
    const back=drafts.choices().find(x=>x.label==='Last completed backup');if(back){const b=el('button','chip','Restore last completed backup');b.type='button';b.onclick=()=>setState(back.look);p.appendChild(b);}
    const FAV='n0.looks',list=()=>{try{return JSON.parse(localStorage.getItem(FAV)||'[]');}catch(e){return [];}};
    const b=el('button','chip','Save this look as a favourite');b.type='button';b.addEventListener('click',()=>{const l=list();l.unshift({name:'Look '+new Date().toLocaleString(),look:structuredClone(H.S)});localStorage.setItem(FAV,JSON.stringify(l.slice(0,24)));show(5,true);toast('Saved.');});p.appendChild(b);
    const lk=el('button','chip','Copy share link');lk.type='button';lk.addEventListener('click',async()=>{const o=structuredClone(H.S);delete o.decal;const u=location.href.split('#')[0]+'#look='+b64(o);try{await navigator.clipboard.writeText(u);toast('Link copied. Opening it loads this look.',2800);}catch(e){window.prompt('Copy this link',u);}});p.appendChild(lk);
    list().forEach((f,k)=>{const r=el('div','row');r.append(el('span','',f.name));const ld=el('button','chip','Load');ld.type='button';ld.addEventListener('click',()=>setState(f.look));const rm=el('button','chip','Delete');rm.type='button';rm.addEventListener('click',()=>{const l=list();l.splice(k,1);localStorage.setItem(FAV,JSON.stringify(l));show(5,true);});r.append(ld,rm);p.appendChild(r);});
    head(p,'Seed');const r2=el('div','row');const sd=el('input','num');sd.type='number';sd.value=H.S.seed||1;sd.setAttribute('aria-label','Seed');const go=el('button','chip','Random from seed');go.type='button';go.addEventListener('click',()=>setState(randomState(Math.floor(+sd.value)||1)));r2.append(sd,go);p.appendChild(r2);
    head(p,'Core and FIRST LIGHT');p.appendChild(el('p','note','The character you are editing is the one FIRST LIGHT and Core use. If it fails the rig check, or you switch this off, they use the reference character.'));
    chips(p,'Use this character',['On','Off'],()=>autoOn()?'On':'Off',n=>{localStorage.setItem(AUTO,n==='On'?'1':'0');if(n==='On')publishCore();else localStorage.removeItem('n0.core.character');toast(n==='On'?'FIRST LIGHT will use this character.':'FIRST LIGHT will use the reference character.',2800);});
    const pl=el('button','chip','Play as this character');pl.type='button';pl.addEventListener('click',()=>{const v=H.validate();if(!v.ok){toast('This character failed the rig check: '+v.errs[0],5000);return;}try{localStorage.setItem(AUTO,'1');localStorage.setItem('n0.core.character',JSON.stringify(H.exportCharacter()));}catch(e){toast('Could not save it for Core: '+(e.message||e),4200);return;}location.href='core.html?start=first-light';});p.appendChild(pl);
    const sc=el('button','chip','Send to Core');sc.type='button';sc.addEventListener('click',()=>{const v=H.validate();if(!v.ok){toast('This character failed the rig check: '+v.errs[0],5000);return;}try{localStorage.setItem('n0.core.character',JSON.stringify(H.exportCharacter()));toast('Sent. FIRST LIGHT will use it next time it starts.',3600);}catch(e){toast('Could not save it for Core: '+(e.message||e),4200);}});p.appendChild(sc);
    const cl=el('button','chip','Use reference in Core');cl.type='button';cl.addEventListener('click',()=>{localStorage.removeItem('n0.core.character');toast('Core will use the reference character.');});p.appendChild(cl);
    head(p,'Files');
    const ex=el('button','chip','Export .n0character');ex.type='button';ex.addEventListener('click',()=>{const o=H.exportCharacter();const u=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'})),a=el('a');a.href=u;a.download='character.n0character.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('Saved the character file.');});p.appendChild(ex);
    const im=el('input');im.type='file';im.accept='.json,application/json';im.setAttribute('aria-label','Import a character file');im.addEventListener('change',async()=>{const f=im.files&&im.files[0];if(!f)return;try{touch();await H.importCharacter(JSON.parse(await f.text()));show(tab,true);save();bump();toast('Loaded '+f.name);}catch(e){toast('Could not load that file: '+(e.message||e),4200);}im.value='';});p.appendChild(im);
    const g1=el('button','chip','Export .glb (rest pose)');g1.type='button';g1.addEventListener('click',()=>dl(true));p.appendChild(g1);const g2=el('button','chip','Export .glb (current pose)');g2.type='button';g2.addEventListener('click',()=>dl(false));p.appendChild(g2);},
  p=>{head(p,'Camera');chips(p,'View',['Full','Front','Face','Profile','Back'],()=>'',n=>frame(n==='Full'?'body':n.toLowerCase()));
    const rb=el('button','chip','A-pose (technical)');rb.type='button';rb.addEventListener('click',()=>{stopAnim();delete H.S.customPose;H.pose('A-pose');bump();});p.appendChild(rb);
    head(p,'Light');chips(p,'Preset',Object.keys(LIGHTS),()=>lightName,n=>{setLight(n);show(6,true);});chips(p,'Camera',['Film','Plain'],()=>CINE.on?'Film':'Plain',n=>{CINE.on=n==='Film';try{localStorage.setItem('n0.figcam',CINE.on?'1':'0');}catch(e){}if(!CINE.on)CINE.free();bump();});
    chips(p,'Quality',['Low','High','Cinematic'],()=>TIER,n=>{applyTier(n);show(6,true);});
    p.appendChild(el('p','note',GH&&GH.stats.strands?GH.stats.strands.toLocaleString()+' simulated hair strands. '+(LC.stats.particles||0).toLocaleString()+' cloth points.':'Low uses hair cards and lighter cloth.'));p.appendChild(el('p','note',TIER==='Cinematic'?(hdrState==='ready'?'Cinematic: 1024 px skin detail, studio HDRI (Poly Haven, CC0), strip light, 2048 shadows.':hdrState==='failed'?'Cinematic, but the studio HDRI could not be fetched, so the built-in room lighting is used.':'Cinematic: loading the studio HDRI…'):TIER==='High'?'High: pores, scattering and parallax eyes. Phones default to this.':'Low: the plain look, lightest on the battery.'));p.appendChild(el('p','note','Skin pores and a soft subsurface glow, and wet eyes. Off shows the previous look for comparison. Grazing light shows the skin detail best.'));
    slider(p,'Exposure',()=>renderer.toneMappingExposure,v=>{renderer.toneMappingExposure=v;bump();},.3,2.5,null,{def:1,to:v=>Math.round(v*100),from:x=>x/100});
    chips(p,'Background',[...(LIGHTS[lightName]?.set?['Scene']:[]),'Cyc','Portrait','Dark','Light','Grey'],()=>bgName,n=>{bgName=n;theme();bump();});
    head(p,'Experimental');p.appendChild(el('p','note','Strand hair and cloth are experiments. They run on the CPU, reset when you change the pose or the body, and your normal hair and clothes stay as the fallback.'));
    const st=EXP.state;let lod=st.hair?st.hair.lod:'medium';
    chips(p,'Strand ponytail',['Off','On'],()=>st.hair?'On':'Off',n=>{if(n==='On'){if(!EXP.startHair(lod))toast('Could not find a scalp to grow hair from on this look.',3600);}else EXP.stopHair();show(6,true);});
    chips(p,'Hair quality',['low','medium','high'],()=>lod,n=>{lod=n;if(st.hair)EXP.startHair(lod);});
    chips(p,'Hem cloth',['Off','On'],()=>st.cloth?'On':'Off',n=>{if(n==='On'){if(!EXP.startCloth())toast('Pick a top first: the hem cloth hangs from it.',3600);}else EXP.stopCloth();show(6,true);});
    const ms=el('p','note','');const upd=()=>{ms.textContent=(st.hair||st.cloth)?'Hair '+st.stats.hairMs.toFixed(1)+' ms, cloth '+st.stats.clothMs.toFixed(1)+' ms per frame, '+st.stats.strands+' strands, '+st.stats.simPoints+' cloth points.':'Off.';};upd();p.appendChild(ms);if(st.hair||st.cloth){clearInterval(show._ms);show._ms=setInterval(()=>{if(!ms.isConnected){clearInterval(show._ms);return;}upd();},500);}
    head(p,'Render');chips(p,'Mode',['Preview'],()=>'Preview',()=>{});p.appendChild(el('p','note','Preview is the real-time renderer. The progressive path tracer is a research item and is not enabled in this build.'));
  }
];
function wearLine(){const i=WR.info,w=H.S.wear;if(!w||!w.on)return 'Off.';if(i.state==='draping')return 'Draping'+(i.phase==='pose'?' in this pose':'')+'… frame '+(i.frames||0);if(i.state==='done'&&i.metrics)return 'Settled in '+(i.restFrames||i.frames)+' frames'+(i.phase==='pose'?' plus '+i.frames+' in this pose':'')+'. No self-collision: an extreme pose can push cloth through cloth.';return 'Fitting…';}
function show(i,keep){if(FS&&FS.on&&((i+TN.length)%TN.length)!==1)FS.exit();tab=(i+TN.length)%TN.length;try{localStorage.setItem('n0.figtab',tab);}catch(e){}
  $('#ftabs').querySelectorAll('.tab').forEach((b,j)=>b.setAttribute('aria-selected',String(j===tab)));const y=keep?PANEL.scrollTop:0;PANEL.innerHTML='';if(tab===1)compare(PANEL);TABS[tab](PANEL);PANEL.scrollTop=y;
  if(H&&!keep)frame(tab===1?'face':tab===2?'head':'body');}
TN.forEach((n,i)=>{const b=el('button','tab',n);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',()=>show(i));$('#ftabs').appendChild(b);});

/* ---- presets and seeded randomise ---- */
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function randomState(seed){
  const r=mulberry(seed),pick=a=>a[Math.floor(r()*a.length)],S=structuredClone(DEFAULT);
  S.seed=seed;S.base=r()<.5?'male':'female';S.gender=S.base==='male'?1:0;S.stature=Math.round((S.base==='male'?162+r()*26:150+r()*24)*10)/10;S.statureUser=true;S.age=.32+r()*.42;S.muscle=.22+r()*.56;S.weight=.32+r()*.36;S.height=.3+r()*.4;S.prop=.4+r()*.3;
  S.ident=pick(IDENTITY_NAMES(S.base));S.identK=.42+r()*.35;S.asym=.12+r()*.21;
  /* people, not palettes: one dominant ancestry with a little of the others, skin and eyes that belong with it, natural hair and brows */
  const dom=Math.floor(r()*3),rr=[.1+r()*.15,.1+r()*.15,.1+r()*.15];rr[dom]=1.2+r()*.8;const s=rr[0]+rr[1]+rr[2];S.race={african:rr[0]/s,asian:rr[1]/s,caucasian:rr[2]/s};
  // Keep paired features coherent and avoid stacking unrelated scale targets.
  for(const id of ['cheek-volume-decr-incr','eyebrows-angle-down-up','eye-scale-decr-incr']){
    if(H.man.detail.some(d=>d.id===id&&d.bi))S.detail[id]=(r()-.5)*.16;
  }
  const RNG=[[4,6],[1,4],[0,3]][dom];{const rc=S.race;Object.assign(S,toneOf(RNG[0]+Math.floor(r()*(RNG[1]-RNG[0]+1))),{race:rc});}S.eye=dom===2&&r()<.45?pick(['#506576','#64748b','#596043','#4a3020']):pick(['#4a3020','#3a2314','#4a3020','#2a1a10','#6b4423']);
  const NAT=dom===0?['#0d0a08','#16100c','#16100c','#2a1a10']:dom===1?['#0d0a08','#16100c','#16100c','#2a1a10','#3b2417']:['#16100c','#3b2417','#3b2417','#7a4a25','#7a4a25','#b9832f','#e0c27a','#c2410c','#c8c8c8'],hc=pick(NAT);
  const bcol=/^#(c8c8c8|e0c27a|2563eb|d946ef|16a34a)$/.test(hc)?(hc==='#e0c27a'?'#9a7a3a':hc==='#c8c8c8'?'#9a9a9a':hc):hc;{const curly=dom===0,W=/^(bob|lob|beach|bangs|highpony|loosepony|curlypony|lowpony|spacebuns|pigtails|longlayer|long|pixie|wolf|shag|silvershag)$/,K=/^(afro|twistout|cornrows|twobraids|boxbraids|locs|shortlocs|bantu|hightop|curlypony|curlylong|curlytop|lowfade|midfade|highfade|buzz)$/,men=/^(buzz|crew|lowfade|midfade|highfade|skinfade|hightop|texcrop|french|caesar|ivy|slick|pomp|quiff|combover|curtains|texfringe|curlytop|fauxhawk|mohawk|undercutbun|manbun|mullet)$/;const ok=GROOMS.map(g=>g.id).filter(id=>(curly?K.test(id):!/^(cornrows|bantu|boxbraids|afro|twistout|hightop|locs|shortlocs|twobraids)$/.test(id))&&(S.base==='female'?!men.test(id):!W.test(id)));S.hair={style:'g:'+pick(ok),color:hc};if(S.base==='male'&&r()<.5)S.beard={style:'b:'+pick(BEARDS).id,color:hc};};S.brows={style:pick(H.lib.eyebrows.map(x=>x.id)),color:bcol};S.suit={style:'none',color:'#ffffff'};Object.assign(S,dress(S.base,r));S.shoes={style:r()<.5?'sneaker':pick(H.lib.clothes.map(x=>x.id).filter(x=>/^shoes/.test(x))),color:'#ffffff'};S.head={style:pick(['none','none','none','none','none','none','beanie','headband']),color:pick(['#1a1a1a','#ffffff',...PAL])};S.glasses={style:pick(['none','none','none','none','sunglasses','round']),color:'#111111'};S.pose='Normal';
  return S;
}
/* These are appearance choices, not Pose-tab actions. */
const PRESETS={
  ...MZANZI_PRESETS,
  Athlete:{base:'male',gender:1,statureUser:false,stature:171,age:.42,muscle:.9,weight:.45,height:.65,prop:.8,hair:{style:'short02',color:'#ffffff'},top:{style:'tank',color:'#2563eb'},bottom:{style:'shorts',color:'#111111'},pose:'Normal'},
  Elder:{base:'male',gender:1,statureUser:false,stature:171,age:.92,muscle:.2,weight:.6,height:.35,prop:.4,hair:{style:'short04',color:'#c8c8c8'},top:{style:'cut_jacket_charcoal',color:'#ffffff'},bottom:{style:'cut_trousers_charcoal',color:'#ffffff'},pose:'Normal'},
  Teen:{base:'male',gender:1,statureUser:false,stature:null,age:.27,muscle:.35,weight:.4,height:.4,prop:.55,hair:{style:'ponytail01',color:'#ffffff'},top:{style:'tee',color:'#d946ef'},bottom:{style:'shorts',color:'#334155'},pose:'Normal'},
  Runner:{base:'female',gender:0,statureUser:false,stature:159,age:.45,muscle:.6,weight:.3,height:.7,prop:.85,hair:{style:'braid01',color:'#ffffff'},top:{style:'tank',color:'#c2410c'},bottom:{style:'shorts',color:'#111111'},pose:'Normal'}
};
/* A whole look may repaint its body and inverse binds asynchronously. The preview must not write the previous person's local bone quaternions into the refitted rig. Serialize look replacements (including saved looks and Undo), and do not inherit the old performance. */
let replacingLook=0,lookQueue=Promise.resolve(),lookRevision=0;
function replaceLook(S,intended=S){
  const state=structuredClone(S),revision=++lookRevision;
  const pending=drafts.stage(intended);ownedDraft=pending?.id||null;if(!pending?.durable)storageWarning();
  replacingLook++;setLookBusy(true);
  const run=async()=>{
    preview?.release();stopAnim();
    H.load(state);
    await H.apply();await H.outfit();
    H.pose(H.S.pose);H.expr();MO?.snap();
    WR&&WR.refresh();show(tab,true);
    if(revision===lookRevision){const result=drafts.commit(cur(),pending?.id||null);if(result.ok){ownedDraft=null;draftWarning=false;publishCore();}else storageWarning();}
    bump();
  };
  const task=lookQueue.then(run);
  lookQueue=task.catch(()=>{}); // a failed load must not poison later selections
  return task.finally(()=>{replacingLook--;if(!replacingLook)setLookBusy(false);bump();});
}
function setState(S){touch();return replaceLook(S);}
$('#frand').addEventListener('click',()=>{
  const next=randomState(Math.floor(Math.random()*1e9));
  for(const group of locked)for(const k of LOCKS[group])next[k]=structuredClone(H.S[k]);
  setState(next);
});
$('#fpre').addEventListener('click',()=>{const k=Object.keys(PRESETS),i=(+($('#fpre').dataset.i||0))%k.length;$('#fpre').dataset.i=i+1;toast('Preset: '+k[i],1200);
  setState({...structuredClone(DEFAULT),...structuredClone(PRESETS[k[i]])}).then(()=>{
    if(k[i]==='Sienna'&&H.S.ident==='Defined'){setLight('Dusk');frame('face');}
    else if(k[i]==='Jules')frame('body');
  });});
$('#freset').addEventListener('click',()=>setState(structuredClone(DEFAULT)));
$('#fundo').addEventListener('click',undo);$('#fredo').addEventListener('click',redo);
$('#ftheme').addEventListener('click',()=>{bgName=bgName==='Light'?'Dark':'Light';theme();bump();});
$('#fface').addEventListener('click',()=>frame(cam&&cam.d<1.3?'body':'face'));
addEventListener('keydown',e=>{if(motion||replacingLook)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}});

/* ---- export ---- */
/* export: the rig is rebuilt from the rest pose by default (neutral, with baked morphology); a posed portrait is an explicit choice */
async function glb(neutral=true){await lookQueue;await H.groom().settled();save();exporting=true;preview.release();preview.clear();hairLiveOff();if(H.portrait.on){H.bakeFull=true;try{await H.skinLayers.bake();}finally{H.bakeFull=false;}}/* a file has no shader of ours: lips, freckles and beard shadow go into its picture */const keep=H.S.pose,was=MO&&MO.active;stopAnim();MO.snap();const sv=H.eyeShells.map(m=>m.visible);H.eyeShells.forEach(m=>m.visible=false);{const f=H.root.getObjectByName('BodyHair');if(f)f.visible=false;} /* the additive cornea shell is a viewport effect and would export as an opaque black blend */if(neutral){H.pose('A-pose');MO.snap();}const ex=new GLTFExporter();H.root.updateMatrixWorld(true);
  let undoCloth=()=>{};try{undoCloth=bakeCloth(THREE,['top','bottom','outer','suit'].map(k=>{const c=(H.S.mat||{})[k]||{};return {mesh:H.slotMesh(k),print:c.print,size:c.printSize,knit:c.fabric==='cable',color:(H.S[k]||{}).color};}));const run=()=>new Promise((ok,no)=>ex.parse(H.root,ok,no,{binary:true,onlyVisible:true,maxTextureSize:2048}));const all=()=>GH.asCards(()=>ST?ST.asCards(run):run());return await (LC?LC.exporting(all):all());}finally{undoCloth();exporting=false;H.eyeShells.forEach((m,i)=>m.visible=sv[i]);H.fuzz();if(neutral){H.pose(keep);}H.skinLayers.schedule(0);if(was)startAnim(was);MO.snap();}}
async function dl(neutral){try{const b=await glb(neutral),u=URL.createObjectURL(new Blob([b],{type:'model/gltf-binary'})),a=el('a');a.href=u;a.download='character.glb';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('Saved character.glb ('+(b.byteLength/1048576).toFixed(1)+' MB, '+(neutral?'rest pose':'current pose')+').',3600);}catch(e){toast('Could not export: '+(e.message||e),4200);}}
/* animation preview: a short walk cycle driven through the same rest-world-axis convention FIRST LIGHT uses */
let motion=null;
const motionBar=$('#motionBar');
function endMotion(){
  if(!motion)return;
  motion.dispose();motion=null;
  document.body.classList.remove('testing-motion');
  motionBar.hidden=true;size();
  frame('front');bump();
}
$('#motionOpen').onclick=async e=>{
  if(!H||motion)return;
  if(FS?.on || BS?.on){toast('Finish sculpting before testing motion.');return;}
  stopAnim();
  const btn=e.currentTarget;btn.disabled=true;
  try {
    motion=await motionPreview(H,scene);
    document.body.classList.add('testing-motion');
    motionBar.hidden=false;size();
    $('#motionRate').value='1';
    $('#motionMode').value='Walk';
    $('#motionSurface').setAttribute('aria-pressed','false');
    $('#motionRig').setAttribute('aria-pressed','false');
    const height=(H.S.stature||171)/100;
    cam={t:new THREE.Vector3(0,height*.51,0),d:height*Math.max(2.55,1.12/camera.aspect),dir:new THREE.Vector3(.35,.06,1).normalize()};
    bump();
  }catch(err){toast(err.message,5000);}
  finally{btn.disabled=false;}
};
$('#motionMode').onchange=e=>motion?.select(e.target.value);
$('#motionSurface').onclick=e=>{
  const ch=motion.ch;
  e.currentTarget.setAttribute('aria-pressed',String(ch.setInspection(!ch.restoreSurface)));bump();
};
$('#motionRig').onclick=e=>{
  motion.helper.visible=!motion.helper.visible;
  e.currentTarget.setAttribute('aria-pressed',String(motion.helper.visible));bump();
};
$('#motionDone').onclick=endMotion;
$('#motionBlank').onclick=$('#motionLaunch').onclick=e=>{
  const v=H.validate();
  if(!v.ok){toast(v.errs[0]);return;}
  try{
    localStorage.setItem('n0.core.character',JSON.stringify(H.exportCharacter()));
    localStorage.setItem(AUTO,'1');
    location.href=e.currentTarget.id==='motionBlank'?'core.html?start=blank':'core.html?start=soma';
  }catch(err){toast(err.message);}
};
addEventListener('keydown',e=>{if(motion&&e.key==='Escape')endMotion();});

/* performances in place (src/hx/motion-live.js): the edited character itself moves, with its hair and clothes */
function startAnim(n='Walk'){MO&&MO.play(n);bump();}
function stopAnim(){MO&&MO.play(null);bump();}
/* Living hair: secondary motion over the fitted authored hairstyle (src/hx/hair-live.js). State lives in H.S.hairLive = {on,intensity,stiffness,wind}. */
let LH=null,LHcfg=null,LHkey='',LHlast=0,LHinfo=null;
fetch('assets/human/hair-live.json').then(r=>r.ok?r.json():null).then(j=>{LHcfg=j;LHkey='';}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(LH)LH.reset();LHlast=0;});
function hairLiveOff(){if(LH&&LH.active)LH.detach();LHkey='';}
function hairLiveTick(now){
  const c=H&&H.S.hairLive;
  if((GH&&GH.active)||!H||!c||!c.on||exporting||motion||TIER==='Low'||H.S.liveHair||(H.S.head&&H.S.head.style!=='none')){if(LH&&LH.active){hairLiveOff();bump();}return;}
  const cards=H.root.getObjectByName(H.S.hair.style);
  if(!cards||!cards.isSkinnedMesh){if(LH&&LH.active)hairLiveOff();return;}
  if(!LH)LH=createLivingHair({H});
  const key=cards.uuid+'/'+cards.geometry.attributes.position.version+'/'+H.S.hair.style+'/'+(LHcfg?1:0);
  if(key!==LHkey||(LH.active&&LH.needsRebuild(cards))){
    const conf=(LHcfg&&LHcfg.styles&&LHcfg.styles[H.S.hair.style])||{};
    LHinfo=LH.build(cards,{...(LHcfg&&LHcfg.defaults),...conf});LHinfo.style=H.S.hair.style;LHkey=LH.active?cards.uuid+'/'+cards.geometry.attributes.position.version+'/'+H.S.hair.style+'/'+(LHcfg?1:0):key;LHlast=0;
    if(window.__onHairLive)window.__onHairLive(LHinfo);
  }
  if(!LH.active)return;
  const strand=H.root.getObjectByName('StrandHair'),list=[];
  if(cards.visible)list.push(cards);if(strand&&strand.isSkinnedMesh&&strand.visible&&strand.parent)list.push(strand);
  LH.targets(list);
  const dt=LHlast?(now-LHlast)/1000:0;LHlast=now;
  LH.update({dt,intensity:c.intensity??1,stiffness:c.stiffness??.5,wind:c.wind??0,quality:TIER});bump();
}
window.__hairLive={create:()=>createLivingHair({H}),tick:()=>LH,info:()=>(LH&&LH.info)||LHinfo,verdict:()=>LH&&LH.verdict,reset:()=>{if(LH)LH.reset();}};
/* live cloth: every garment, every frame, after the pose is final (src/hx/cloth-live.js) */
let clothLast=0;
function clothTick(now){if(!LC||!H||exporting)return;if(motion){LC.clear();GH.dispose();clothLast=0;return;}const dt=clothLast?Math.min(.1,Math.max(0,(now-clothLast)/1000)):1/60;clothLast=now;const m=LC.update(dt);if(GH.update(dt,{key})||m)bump();if(ST)ST.skipHair(GH.active);}
function expTick(now){if(!EXP)return;const dt=Math.min(.05,(now-expLast)/1000||0);expLast=now;EXP.tick(dt);}
$('#fdl').addEventListener('click',async()=>{try{const b=await glb(),u=URL.createObjectURL(new Blob([b],{type:'model/gltf-binary'})),a=el('a');a.href=u;a.download='character.glb';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('Saved character.glb ('+(b.byteLength/1048576).toFixed(1)+' MB)');}catch(e){toast('Couldn’t export: '+(e.message||e),4000);}});
$('#fjson').addEventListener('click',async()=>{await lookQueue;save();const u=URL.createObjectURL(new Blob([JSON.stringify(cur(),null,1)],{type:'application/json'})),a=el('a');a.href=u;a.download='character.n0human.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('Saved the editable character.');});
$('#f3d').addEventListener('click',async()=>{
  try{const b=await glb();await new Promise((ok,no)=>{const r=indexedDB.open('n0fig',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{const t=r.result.transaction('f','readwrite');t.objectStore('f').put(b,'glb');t.objectStore('f').put(H.exportCharacter(),'editable');t.oncomplete=ok;t.onerror=()=>no(t.error);};r.onerror=()=>no(r.error);});
    location.href='3d.html#figure';}catch(e){toast('Couldn’t send it to 3D: '+(e.message||e),4000);}});

/* ---- sheet: drag the handle to open, half open or tuck away ---- */
{const p=$('#panel'),h=$('#fhandle');let lvl=1;const apply=()=>{p.dataset.lvl=lvl;};
  let y0=null;h.addEventListener('pointerdown',e=>{y0=e.clientY;try{h.setPointerCapture(e.pointerId);}catch(_){}});
  h.addEventListener('pointerup',e=>{if(y0==null)return;const d=e.clientY-y0;y0=null;if(Math.abs(d)<8)lvl=lvl===0?1:lvl===1?2:0;else lvl=d<0?Math.min(2,lvl+1):Math.max(0,lvl-1);apply();setTimeout(size,260);});
  apply();}

function size(){const w=innerWidth,h=innerHeight,desk=w>=860;canvas.style.width=w+'px';canvas.style.height=h+'px';renderer.setSize(w,h,false);camera.aspect=w/h;camera.clearViewOffset();
  if(document.body.classList.contains('testing-motion'))camera.setViewOffset(w,h,0,(h-$('#motionBar').getBoundingClientRect().top)/2,w,h);else if(desk)camera.setViewOffset(w,h,w*.13,0,w,h);else{const p=$('#panel').getBoundingClientRect();camera.setViewOffset(w,h,0,Math.max(0,(h-p.top)*.5),w,h);}camera.updateProjectionMatrix();bump();}
addEventListener('resize',size);
new ResizeObserver(()=>size()).observe($('#panel'));

/* ---- start ---- */
const loading=$('#fload');
const fstate=v=>{document.body.dataset.fstate=v;for(const n of document.querySelectorAll('#fp,#facts,#ftabs,#fundo,#fredo,#fface'))n.toggleAttribute('inert',v!=='ready');};fstate('loading');
function setLookBusy(on){if(!draftReady)return;fstate(on?'loading':'ready');canvas.style.pointerEvents=on?'none':'';}
try{
  /* the look to open with is known before the body is built, so it is built once: a share link, then a character sent here to edit, then the saved one, then Sienna */
  let s0=null,transfer=null,chosenNative=null;
  const saved=drafts.startup();if(saved){s0=saved.look;ownedDraft=saved.pending?.id||null;}
  // A pending draft made against a different primary must not silently override it.
  const options=drafts.choices();if(saved?.conflict){const p=drafts.current();if(p)options.unshift({label:'Interrupted edit (different checkpoint)',look:p.look});}
  try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw?.cut&&!raw.hair&&!localStorage.getItem('n0.human.lab'))localStorage.setItem('n0.human.lab',JSON.stringify(raw));}catch(e){}
  try{if(location.hash==='#edit'){const from=JSON.parse(sessionStorage.getItem('n0.editCharacter')||'null');if(editable(from)){s0=from;transfer='edit';tab=2;}}}catch(e){}
  try{const m=/^#look=([A-Za-z0-9_-]+)/.exec(location.hash);if(m){const o=unb64(m[1]);if(editable(o)){s0=o;transfer='look';}}}catch(e){console.warn('share link',e);}
  if(!transfer&&(!s0||saved?.conflict)&&options.length){
    loading.textContent='Choose which character to open. Existing saved looks are kept.';
    loading.style.maxHeight='80vh';loading.style.overflowY='auto';loading.setAttribute('role','dialog');loading.setAttribute('aria-label','Recover character');
    const choice=await new Promise(resolve=>{const btn=[],items=[...(s0?[{label:'Current saved builder look',look:s0}]:[]),...options,{label:'Start a new character',look:null}];let nav=0,done=false,prev=[];
      const choose=i=>{if(done)return;done=true;resolve(items[i])};
      for(let i=0;i<items.length;i++){const b=el('button','b glass',items[i].label);b.type='button';b.onclick=()=>choose(i);loading.append(b);btn.push(b);}
      btn[0].focus();const cycle=()=>{if(done)return;const gp=Array.from(navigator.getGamepads?.()||[]).find(Boolean),keys=[12,13,0].map(i=>!!gp?.buttons?.[i]?.pressed);
        if(keys[0]&&!prev[0])nav=(nav+btn.length-1)%btn.length;if(keys[1]&&!prev[1])nav=(nav+1)%btn.length;
        if(keys[0]&&!prev[0]||keys[1]&&!prev[1])btn[nav].focus();if(keys[2]&&!prev[2])choose(nav);prev=keys;requestAnimationFrame(cycle);};requestAnimationFrame(cycle);
    });loading.removeAttribute('aria-label');loading.setAttribute('role','status');loading.style.maxHeight='';loading.style.overflowY='';
    s0=choice.look;chosenNative=choice.native||null;transfer='recovery';loading.textContent='Loading character…';
  }
  if(!s0)s0={...structuredClone(DEFAULT),...structuredClone(PRESETS.Sienna)};
  if(transfer&&!chosenNative){const p=drafts.stage(s0);ownedDraft=p?.id||null;if(!p?.durable)storageWarning();}
  H=await createHuman({THREE,onTex:bump,initial:s0});H.expr();
  window.__held=HD=createHeld({H,root:H.root});WR=createWear({THREE,H,bump,toast,onState:()=>{const n=document.getElementById('wearinfo');if(n)n.textContent=wearLine();}});BS=createBodySculpt({H,THREE,slider,head,chips,el,touch,save,bump,toast,rerender:()=>show(0,true)});window.__body=BS;ST=createStrands({THREE,H,bump});ST.setTier(TIER);GR=createGear({THREE,H,toast,bump,save});window.__gear=GR;H.hooks.gearExport=GR.exportState;H.hooks.gearImport=GR.importState;if(GR.preset!=='none')setTimeout(()=>GR.refresh(),0);H.hooks.outfit=()=>{WR.onOutfit();ST.onOutfit();};H.hooks.body=()=>{H.pose(H.S.pose);MO?.snap();WR.onBody();ST.onBody();GR.onBody();};H.hooks.pose=()=>WR.onPose();window.__wear=WR;window.__strands=ST;
  FS=createFaceSculpt({THREE,H,camera,controls,canvas,el,toast,bump,save,edit,frameTo,goCam,EXPRESSIONS,refresh:()=>show(1,true)});window.__fs=FS;window.__cam={snapCam,goCam,frameTo};window.__three={THREE,camera,renderer,scene,controls,key,rim,fill,floor};scene.add(H.root);preview=createPreview(H,scene,camera,key,rim,touchy);LC=createLiveCloth({THREE,H});MO=createMotion({THREE,H});window.__motion=MO;LC.setTier(TIER);window.__cloth=LC;GH=createGpuHair({THREE,H,scene,mobile:touchy});GH.setTier(TIER);window.__hair=GH;{const PP=createPoseProps({H,scene}),prev=H.hooks&&H.hooks.pose;window.__props=PP;if(H.hooks)H.hooks.pose=n=>{prev&&prev(n);MO.onPose();PP.sync(n);};PP.sync(H.S.pose);}if(H.S.wear&&H.S.wear.on)WR.refresh();bgName='Dark';H.setTier(TIER);if(TIER==='Cinematic')loadStudioHdri();setLight(lightName);EXP=createExperimental({THREE,H,scene,bump,camera});window.__exp=EXP;show(tab);size();frame('body');
  /* build hair and cloth, then let the graphics driver compile every shader side by side before the first frame, instead of one after the other inside it */
  clothTick(performance.now());size();try{await Promise.race([renderer.compileAsync(scene,camera),new Promise(r=>setTimeout(r,9000))]);}catch(e){}painted=true;
  if(chosenNative){const issues=H.validateCharacter(chosenNative);if(issues.length)throw new Error(issues[0]);await H.importCharacter(chosenNative);const p=drafts.stage(cur());ownedDraft=p?.id||null;if(!p?.durable)storageWarning();show(tab,true);}
  if(ownedDraft){const result=drafts.commit(cur(),ownedDraft);if(result.ok){ownedDraft=null;if(transfer==='edit')sessionStorage.removeItem('n0.editCharacter');if(transfer==='edit'||transfer==='look')history.replaceState(null,'',location.pathname+location.search);}else storageWarning();}
  draftReady=true;loading.hidden=true;fstate('ready');
  if(new URLSearchParams(location.search).get('from')==='core-blank'){
    const b=document.createElement('button');b.type='button';b.className='b go';b.textContent='Use in Core';b.id='use-core-blank';
    b.onclick=async()=>{b.disabled=true;try{await lookQueue;save();const v=H.validate();if(!v.ok)throw Error(v.errs[0]);writeBlankHandoff(sessionStorage,H.exportCharacter());location.href='core.html?start=creator-blank';}catch(e){b.disabled=false;toast('Could not prepare your character: '+e.message,5000);}};
    document.querySelector('#factOutput').prepend(b);
  }
  if(new URLSearchParams(location.search).get('from')==='mzanzi'){
    const b=document.createElement('button');b.type='button';b.className='b go';b.textContent='Use in Mzanzi';
    b.onclick=async()=>{await lookQueue;save();const v=H.validate();if(!v.ok){toast('Character did not pass the rig check: '+v.errs[0],5000);return;}try{const look=JSON.stringify(H.exportCharacter());sessionStorage.setItem('n0.mzanzi.custom.v1',look);try{localStorage.setItem('n0.mzanzi.custom.v1',look)}catch{}location.href='mzanzi.html';}catch(e){toast('Could not save this game look: '+e.message,5000);}};
    document.querySelector('#factOutput').prepend(b);
  }
  window.__hum=H;window.__randState=randomState;window.__setState=setState;window.__eyeLooks=EYE_LOOKS;window.__parts={PARTS,applyPart,clearPart,missing};window.__tools={POSES,renderThumb};window.__r={renderer,scene,camera,controls};
  /* 3d.html "+ Character" with nothing made yet lands here with #send: build the person and hand it straight back, posable */
  if(location.hash==='#send'){history.replaceState(null,'',location.pathname+location.search);loading.hidden=false;loading.textContent='Sending your character to 3D…';setTimeout(()=>$('#f3d').click(),1200);}
}catch(e){console.error(e);fstate('failed');loading.textContent='Couldn’t load the character data: '+(e.message||e)+'. Check your connection and try again.';const r=document.createElement('button');r.type='button';r.className='b glass';r.id='fretry';r.textContent='Retry';r.onclick=()=>location.reload();loading.append(r);r.focus();}
initPen({canvas,toast});
window.__gp=createGamepad({THREE,camera,controls,S:{},toast,sheet:null,bump,canvas,cycle:d=>{if(!H||replacingLook)return;const k=Object.keys(POSES),i=(k.indexOf(H.S.pose)+d+k.length)%k.length;H.pose(k[i]);toast(k[i],900);bump();if(tab===4)show(4,true);},vert:()=>false});
let loopLast=0;
/* keep it smooth: when frames run long the picture gives way before the motion does. Steps: sharpness, then strand count. Never on the first seconds, when shaders are still compiling. */
/* what is in the hand follows every pose and breath; the grip is only worked out again when the thing, the stance or the body changes */
function holdTick(){if(!HD)return;const e=H.S.held||null,k=e?JSON.stringify(e)+H.body.geometry.attributes.position.version:'';if(k!==heldKey){const had=heldKey;heldKey=k;HD.set(e).then(()=>{if(!e&&had)H.pose(H.S.pose);bump();}).catch(x=>console.warn('hold',x));}if(HD.active)HD.apply();}
const PACE={t:0,ms:16,step:0,wait:3};
function pace(dt){if(!H||document.hidden||dt>.09)return;PACE.wait-=dt;PACE.ms+=(dt*1000-PACE.ms)*.04;if(PACE.wait>0||PACE.ms<23||PACE.step>3)return;PACE.step++;PACE.wait=2;PACE.ms=17;
  const base=Math.min(TIER==='Low'?1.5:2,devicePixelRatio);renderer.setPixelRatio(Math.max(1,base*[1,.8,.7,.6,.55][PACE.step]));if(GH)GH.setLod([1,.85,.6,.45,.35][PACE.step]);size();}
const _ea=new THREE.Vector3(),_eb=new THREE.Vector3();
/* the lens focuses on the nearer eye; once you look at something else on the body, it focuses there */
function draw(now){if(!CINE.on||TIER==='Low'){renderer.render(scene,camera);return;}
  let f=camera.position.distanceTo(controls.target);const a=H&&H.root.getObjectByName('Eye.L'),b=H&&H.root.getObjectByName('Eye.R');if(a&&b){a.getWorldPosition(_ea);b.getWorldPosition(_eb);const m=_ea.clone().add(_eb).multiplyScalar(.5);if(m.distanceTo(controls.target)<.3){const v=camera.getWorldDirection(new THREE.Vector3());f=Math.min(_ea.sub(camera.position).dot(v),_eb.sub(camera.position).dot(v))-.012;}}
  const sculpt=(FS&&FS.on)||(BS&&BS.on),L=LIGHTS[lightName]||{};CINE.render({samples:touchy?2:4,focus:f,aperture:sculpt?0:L.ap??(L.head?.006:0),time:now*.001});}
window.__cine=CINE;window.__pace=PACE;window.__setLight=setLight;let gustT=0;const gust=()=>{gustT=1.6;};
(function loop(now=performance.now()){requestAnimationFrame(loop);const dt=loopLast?Math.min(.1,Math.max(0,(now-loopLast)/1000)):1/60;loopLast=now;pace(dt);if(gustT>0){gustT=Math.max(0,gustT-dt);const g=2.6*Math.sin(Math.PI*Math.min(1,gustT/1.6));LC.gust=g;GH.gust=g;}
  if(motion){if(preview){preview.release();preview.clear();}motion.update(now,+$('#motionRate').value);bump();}
  else if(preview&&!exporting&&!replacingLook){const sculpt=(FS&&FS.on)||(BS&&BS.on),still=sculpt||H.S.pose==='A-pose'||H.S.pose==='T-pose'||H.S.pose==='Bind'||H.S.living===false;
    if(MO.active||MO.busy)bump();MO.begin(dt);const live=MO.quiet(()=>preview.tick(now,!still,TIER,!!MO.active));if(live)bump();MO.end(dt);holdTick();}
  expTick(now);clothTick(now);hairLiveTick(now);rigHead();pupilTick();stepCam();if(FS)FS.tick();controls.update();if(dirty>0&&painted){draw(now);dirty--;}})();
