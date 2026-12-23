// n0ise home: the room. A late-night (or daytime) bedroom whose CRT monitor opens the real n0ise apps.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {roomRenderBudget,roomScale,roomLightingProfile} from './lighting-profile.js';
import {createExtras,SECRETS} from './extras.js';
import {createAudio,STATIONS} from './audio.js';
import {createTV} from './tv.js';
import {createGhost} from './ghost.js';
import {READS} from './reads.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildWorld,drawPoster,WIN} from './world.js';
import {createSky,localHour} from './sky.js';
import {createSpray} from './spray.js';
import {createSkate} from './skate.js';
import {createSkateCamera} from './skate-camera.js';
import {createSkateStick,analogAxis} from './skate-input.js';
import {createRoomGesture} from './pointer-gesture.js';
import {createScreen} from './crt.js';
import {createBasketball} from './basketball.js';
import {createDesktopPreview} from './desktop-preview.js';
import {loadRust,makeAmbient,makeAnim,view,webgpuUsable,wantsGpu,rr} from './rust.js';
let entryPref=null;try{entryPref=localStorage.getItem('n0ise-entry')}catch(e){}
if(self!==top){location.replace('hub.html')}
else if(entryPref==='apps'&&!/[?&](room|skip)/.test(location.search)){location.replace('desktop.html')}
else{
const $=id=>document.getElementById(id);
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
let quality='low';try{quality=localStorage.getItem('n0ise-quality')==='high'?'high':'low'}catch(e){}
const budget=()=>roomRenderBudget({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,mobile,quality});
const qs=new URLSearchParams(location.search);
const canvas=$('gl');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'})}catch(e){$('load').textContent='WebGL is not available here, so the room cannot render. Open the hub instead.';$('load').innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>';throw e}
renderer.setPixelRatio(budget().max);renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05050a);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.02,1500);
// Fast mode uses one forward render and a diffuse fill. Allocate HDR,
 // reflections and post processing only on the first request for High.
let composer,pmrem,bloom,grade,fxaa,gtao;
const fillLight=new THREE.HemisphereLight(0xdedce1,0xa89c8e,.65);
const bounceNeutral=new THREE.Color(0xa89c8e),bounceWarm=new THREE.Color(0xc5aa81);
scene.add(fillLight);
function prepareHigh(){
 if(composer)return;
 pmrem=new THREE.PMREMGenerator(renderer);
 const provisional=new RoomEnvironment();
 try{scene.environment=(envRT=pmrem.fromScene(provisional,.08)).texture;envKind='provisional';}finally{provisional.dispose();}
 // Composer already accounts for DPR. Supplying physical dimensions as
 // CSS dimensions previously multiplied the initial target by DPR twice.
 composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
 const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
 gtao=new GTAOPass(scene,camera,size.x,size.y);gtao.updateGtaoMaterial({radius:.20,distanceExponent:1.4,thickness:.8,scale:1,samples:mobile?8:12});gtao.blendIntensity=.50;composer.addPass(gtao);
 bloom=new UnrealBloomPass(size,.045,.45,1.15);composer.addPass(bloom);composer.addPass(new OutputPass());
 // Subtle optical falloff; no chromatic split and no animated noise masking texture.
 grade=new ShaderPass({uniforms:{tDiffuse:{value:null},vig:{value:.10}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float vig;varying vec2 vUv;
 void main(){vec2 d=vUv-.5;vec4 c=texture2D(tDiffuse,vUv);c.rgb*=1.-vig*smoothstep(.10,.50,dot(d,d));gl_FragColor=c;}`});composer.addPass(grade);
 // Offscreen HDR buffers don't inherit the context's default-framebuffer MSAA.
 fxaa=new ShaderPass(FXAAShader);fxaa.uniforms.resolution.value.set(1/size.x,1/size.y);composer.addPass(fxaa);
}
const W=buildWorld(scene,{mobile});
const sky=createSky(scene,{center:new THREE.Vector3(WIN.x,WIN.y,WIN.z),mobile});
scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.isShaderMaterial)o.castShadow=false});
const sun=sky.sunL;sun.shadow.mapSize.set(quality==='high'?2048:1024,quality==='high'?2048:1024);sun.shadow.radius=3;W.spot.shadow.radius=5;
/* ---------- audio ---------- */
let actx=null,master=null,muted=false,humG=null,rollG=null,rollF=null,grindG=null,sprayG=null;
const sfx={click(){tone(2400,.03,'sine',.08)},pop(){tone(180,.07,'square',.12)},land(){tone(90,.12,'triangle',.18)},bail(){tone(70,.25,'sawtooth',.14)},bump(){tone(120,.05,'square',.08)},
 rattle(){if(!actx||muted)return;for(let i=0;i<5;i++)setTimeout(()=>tone(3200+Math.random()*900,.025,'square',.03),i*70)},
 pick(){tone(520,.05,'triangle',.06)},drop(){tone(160,.09,'triangle',.1)},drawer(){noiseHit(300,.35,.12)},switch(){tone(1800,.015,'square',.12);setTimeout(()=>tone(900,.02,'square',.08),25)},
 secret(){[0,1,2].forEach(i=>setTimeout(()=>tone([660,880,1320][i],.18,'sine',.07),i*110))},sip(){noiseHit(900,.25,.06)},
 roll(v,grinding){if(!rollG)return;rollG.gain.value=v*.06*(grinding?0:1);rollF.frequency.value=300+v*1400},grind(on){if(grindG)grindG.gain.setTargetAtTime(on?.1:0,actx.currentTime,.03)},spray(on){if(sprayG)sprayG.gain.setTargetAtTime(on?.1:0,actx.currentTime,.02)}};
function tone(f,d,type,v){if(!actx||muted)return;const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.02)}
function initAudio(){if(actx)return;try{actx=new (window.AudioContext||window.webkitAudioContext)();master=actx.createGain();master.gain.value=muted?0:.6;master.connect(actx.destination);
 const len=actx.sampleRate*2,buf=actx.createBuffer(1,len,actx.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3}
 const nz=(f,type='lowpass',q=1)=>{const s=actx.createBufferSource();s.buffer=buf;s.loop=true;const fl=actx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=actx.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(master);s.start();return [g,fl]};
 [rollG,rollF]=nz(600,'bandpass',.8);[grindG]=nz(3500,'highpass');[sprayG]=nz(5000,'highpass');
 const o=actx.createOscillator();o.frequency.value=60;humG=actx.createGain();humG.gain.value=0;o.connect(humG).connect(master);o.start();room.init(actx,master)}catch(e){actx=null}}
function degauss(){if(!actx)return;const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(35,t+.7);g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.8);o.connect(g).connect(master);o.start(t);o.stop(t+.85);humG.gain.setTargetAtTime(.018,t+.4,.3)}
function beep(f){tone(f,.6,'square',.05)}
function noiseHit(f,d,v){if(!actx||muted)return;const t=actx.currentTime,len=Math.ceil(actx.sampleRate*d),b=actx.createBuffer(1,len,actx.sampleRate),c=b.getChannelData(0);for(let i=0;i<len;i++)c[i]=(Math.random()*2-1)*(1-i/len);
 const s=actx.createBufferSource();s.buffer=b;const fl=actx.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;const g=actx.createGain();g.gain.value=v;s.connect(fl).connect(g).connect(master);s.start(t)}
const room=createAudio();
/* ---------- posters (swap + save) ---------- */
const posters=W.posters;
function setPoster(i,src,save){const p=posters[i];if(!p)return;const img=new Image();
 img.onload=()=>{const g=p.canvas.getContext('2d'),w=p.canvas.width,h=p.canvas.height,s=Math.max(w/img.width,h/img.height);g.drawImage(img,(w-img.width*s)/2,(h-img.height*s)/2,img.width*s,img.height*s);p.tex.needsUpdate=true;
  if(save)try{localStorage.setItem('n0ise-room-poster-'+i,p.canvas.toDataURL('image/jpeg',.85))}catch(e){}};img.src=src}
function resetPosters(){posters.forEach(p=>{drawPoster(p.i,p.canvas.getContext('2d'),p.canvas.width,p.canvas.height);p.tex.needsUpdate=true;try{localStorage.removeItem('n0ise-room-poster-'+p.i)}catch(e){}})}
posters.forEach((p,i)=>{let s=null;try{s=localStorage.getItem('n0ise-room-poster-'+i)}catch(e){}if(s)setPoster(i,s)});
/* ---------- skate park ---------- */
const score=$('score');let scoreT=0;
let ghost=null;
const skate=createSkate(scene,{table:W.table,mobile,sfx,
 onTrick:(t,big)=>{score.innerHTML=`${t}${big?`<b>${big}</b>`:''}<small>score ${skate.score.toLocaleString()}</small>`;score.style.opacity=1;scoreT=big?2.6:1.6;if(big&&ghost)ghost.react(big?'colour':'warning');if(!big&&ghost)ghost.react('undo')},
 onCombo:c=>{$('combo').innerHTML=c.text?`${c.text}<b>${c.base.toLocaleString()} × ${c.mult}</b>`:'';const m=$('bal');m.style.opacity=c.bal==null?0:1;if(c.bal!=null)m.firstElementChild.style.left=(50+Math.max(-1,Math.min(1,c.bal))*46)+'%'},
 onLetter:(ch,n,t)=>{toast(`${ch} · ${n}/${t} letters`);$('letters').textContent=skate.letters().join(' ')},
 onSecret:k=>ex.secret(k)});
W.table.traverse(o=>{o.userData.action='park'});W.interactive.push(W.table);skate.park.traverse(o=>{o.userData.action='park'});W.interactive.push(skate.park);
skate.light.position.set(2.15-.56,.652+.16,.1+.38);
/* ---------- spray ---------- */
const spray=createSpray({paintCv:W.paintCv,paintTex:W.paintTex,paint:W.paint,camera,dom:canvas,panel:$('sprayPanel'),sfx,scene});
/* ---------- monitor screen (DOM glass over the 3D bezel) ---------- */
const SC=W.screenWorld,tmpV=new THREE.Vector3();
function zoomPose(){const vf=50*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*camera.aspect);
 const d=Math.max(.235/Math.tan(hf/2),.215/Math.tan(vf/2))/.9;return {pos:SC.clone().add(new THREE.Vector3(0,0,d)),look:SC.clone()}}
function screenRect(){camera.position.copy(camPos);camera.lookAt(camLook);camera.updateMatrixWorld(true);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const sx of[-1,1])for(const sy of[-1,1]){tmpV.set(SC.x+sx*W.SW/2,SC.y+sy*W.SH/2,SC.z).project(camera);const px=(tmpV.x+1)/2*innerWidth,py=(1-tmpV.y)/2*innerHeight;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py)}
 return {x:x0,y:y0,w:x1-x0,h:y1-y0}}
const desktopPreview=createDesktopPreview({canvas:W.scrC,onDraw:()=>{W.scrTex.needsUpdate=true}});
const screenUI=createScreen({$,getRect:screenRect,onExit:()=>leaveSite(),onWallpaper:desktopPreview.setWallpaper,sfx});
setTimeout(()=>(window.requestIdleCallback||(f=>setTimeout(f,300)))(()=>screenUI.preload(),{timeout:3000}),2500);
$('crt').classList.toggle('mob',mobile);
/* ---------- camera / state ---------- */
const camPos=new THREE.Vector3(.5,1.75,1.85),camLook=new THREE.Vector3(0,1,-2.3);
const asp=()=>camera.aspect,fitK=()=>asp()<1.3?1+(1.3-asp())*1.1:1;
const seat={y:-.1,p:-.2,drag:null};
const VIEWS={
 room(){const k=fitK();return {pos:new THREE.Vector3(asp()>=1.3?-.95:-.23,1.53,.91+(k-1)*.88),look:new THREE.Vector3(asp()>=1.3?-.1:-.22,1.12,-2.3),fov:56+(k-1)*12}},
 posters(){return {pos:new THREE.Vector3(-.25,1.58,-.25),look:new THREE.Vector3(3,1.52,-.25),fov:58}},
 wall(){const k=fitK(),d=Math.min(3.6,2.3*k+.2);return {pos:new THREE.Vector3(-3+d,1.5,-.25),look:new THREE.Vector3(-3,1.5,-.25),fov:50}},
 park(){if(asp()<.9)return {pos:new THREE.Vector3(.35,1.15,.1),look:new THREE.Vector3(2.15,.66,.1),fov:70};return {pos:new THREE.Vector3(2.15-1.2,1.35,Math.min(1.75,.1+1.15*fitK())),look:new THREE.Vector3(2.15,.66,.1),fov:50}},
 site(){const z=zoomPose();return {...z,fov:50}},
 window(){return {pos:new THREE.Vector3(WIN.x+.12,1.72,-2.08),look:new THREE.Vector3(WIN.x-.4,.62,-9),fov:asp()<1?74:64}},
 seat(){const p=new THREE.Vector3(.14,1.22,-1.02),cp=Math.cos(seat.p);return {pos:p,look:p.clone().add(new THREE.Vector3(Math.sin(seat.y)*cp,Math.sin(seat.p),-Math.cos(seat.y)*cp)),fov:asp()<1?72:60}},
 tv(){const v=tv.viewPose();if(asp()<1){v.pos.z+=.45;v.fov=62}return v}};
let state='intro',tw=null,nx=0,ny=0,fovT=50;const ceilingButton=$('bCeiling');
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function tween(to,dur,done){tw={fp:camPos.clone(),fl:camLook.clone(),ff:camera.fov,to,t:0,dur,done}}
const onTw=f=>{if(tw){const d=tw.done;tw.done=()=>{d&&d();f()}}else f()};
function setState(s){state=s;document.body.dataset.s=s;if(ceilingButton)ceilingButton.hidden=s!=='room'&&s!=='seat';['btnWall','btnPark','btnRoom2'].forEach(()=>{});$('dock').querySelectorAll('button[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===s))}
function goView(name,dur=1.3){if(state==='site'||state==='booting'||state==='zoom'||state==='leaving'||state==='skate'||state==='inspect'||state==='hoop')return;closePanels();spray.active=false;
 if(name==='window'){nx=ny=0;setBlinds(true)}tween(VIEWS[name](),dur);setState(name);hint();
 if(name==='wall'){ghost.nudge('paint');spray.active=true;$('sprayPanel').classList.add('on')}if(name==='tv')$('tvPanel').classList.add('on')}
const FREE={room:1,window:1,tv:1,seat:1,posters:1};
const basketball=createBasketball(scene,{onScore:()=>{sfx.secret();hoopStatus()},onShot:()=>{sfx.pick();hoopStatus()},onBounce:(kind,impact)=>{if(impact>1.2)sfx.bump()}});
W.interactive.push(basketball.root,basketball.ball);
let hoopReturn='room';
function hoopStatus(){const label=basketball.score+(basketball.score===1?' basket':' baskets')+' / '+basketball.attempts+(basketball.attempts===1?' shot':' shots');if($('hoopScore').textContent!==label)$('hoopScore').textContent=label;$('hoopShoot').disabled=!!tw||basketball.active;}
function enterHoop(){if(!FREE[state]&&state!=='park'&&state!=='wall')return;hoopReturn=state;closePanels();spray.active=false;tip.style.display='none';setState('hoop');$('hoopHUD').hidden=false;canvas.style.cursor='crosshair';tween(basketball.viewPose(),.85);hoopStatus();hint();}
function exitHoop(){if(state!=='hoop')return;const prior=hoopReturn==='wall'?'room':hoopReturn;setState(prior);$('hoopHUD').hidden=true;canvas.style.cursor='';tween(VIEWS[prior](),.75);hint();$('bHoop').focus({preventScroll:true});}
const hoopPower=()=>Number($('hoopPower').value)/100;
$('hoopPower').oninput=()=>{$('hoopPowerValue').textContent=$('hoopPower').value+'%'};
$('hoopShoot').onclick=()=>{if(state==='hoop'&&!tw)basketball.shoot({power:hoopPower()})};
$('hoopReset').onclick=()=>{basketball.reset();hoopStatus()};
$('hoopExit').onclick=exitHoop;
const HINTS={room:'click the <b>monitor</b> · pick things up · open things · find what\'s hidden',posters:'A collection of original n0ise print studies · click a replaceable poster to swap its art',wall:'drag on the bricks to <b>spray</b> · hold still and it runs',park:'press <b>Skate</b> or click the park to drop in',seat:'drag to look around · click the <b>monitor</b> to use it · click anything to pick it up',window:'move down to see the street · click the <b>glass</b> to go back',tv:'paste a link · the TV plays it',inspect:'click to put it down · drag to turn · scroll to zoom',skate:'',hoop:''};
const hint=()=>{$('hint').innerHTML=HINTS[state]||''};
/* monitor flow */
let power=true,powerT=3;
W.ledMat.color.set(0x4dff7a).multiplyScalar(2);
let fromSeat=false;
function enterMonitor(){if(state!=='room'&&state!=='seat')return;fromSeat=state==='seat';
 /* one click does everything: feedback now (click, degauss, LED, hint), then the camera glides in while the desktop (already preloaded) powers on under it */
 sfx.click();screenUI.preload();
 if(!power){power=true;powerT=0;degauss();W.ledMat.color.set(0x4dff7a).multiplyScalar(2)}
 setState('zoom');$('hint').innerHTML='powering on…';tween(VIEWS.site(),.45,showSite)}
function showSite(){setState('site');W.screen.visible=false;screenUI.show();tw=null}
function leaveSite(){if(state!=='site')return;setState('leaving');sfx.click();screenUI.hide(()=>{W.screen.visible=true;const v=fromSeat?'seat':'room';tween(VIEWS[v](),.5,()=>{setState(v);hint()})})}
/* skate mode */
const SKI={steer:0,push:0,jump:false,flip:false,grab:false,manual:false,pump:false,dir:'none',spin:0,balance:0};const keys=new Set();let flipEdge=false,gpPrev=[],skateReturn='park';
function enterSkate(mode='park'){skate.prepare();if(state==='skate')return;if(mode==='park'&&state!=='park'){if(FREE[state]||state==='wall'){goView('park',1);onTw(()=>enterSkate())}return}if(mode==='free'&&!FREE[state]&&state!=='park'&&state!=='wall')return;skateReturn=state;tw=null;resetSkateInput();document.activeElement&&document.activeElement.blur&&document.activeElement.blur();skate.reset(mode);skateMode=mode;ghost.follow(skate.sk);ghost.nudge('skate');$('letters').textContent=mode==='free'?skate.letters().join(' '):'';closePanels();spray.active=false;setState('skate');camera.near=.008;camera.updateProjectionMatrix();$('touch').classList.toggle('on',mobile||matchMedia('(pointer:coarse)').matches);$('run').style.display=$('skx').style.display='block';$('hint').innerHTML=mobile?'':'<b>W</b> push · <b>A/D</b> steer · hold <b>Space</b>, release to ollie · <b>J</b>+arrow flip · hold <b>K</b>+arrow grab · hold <b>Shift</b> manual · <b>Q/E</b> spin · hold/release <b>C</b> pump · land on rails to grind · <b>R</b> reset · controller works too';
 skateCam.reset();score.innerHTML=(mode==='free'?'free skate · find N 0 I S E':'drop in')+'<small>'+(mobile?'Swipe Ollie to flip':'S + turn to slide · controller: A/X push, B brake, right stick ↓ then ↑')+'</small>';score.style.opacity=1;scoreT=3;fovT=60}
function exitSkate(){if(state!=='skate')return;const restoreFocus=['skx','retryLine'].includes(document.activeElement?.id);resetSkateInput();ghost.follow(null);$('touch').classList.remove('on');$('run').style.display=$('skx').style.display='none';camera.near=.02;camera.updateProjectionMatrix();const back=VIEWS[skateReturn]?skateReturn:'park';setState(back);tween(VIEWS[back](),1,()=>{});if(restoreFocus)$('dock').querySelector(`button[data-v="${back}"]`)?.focus({preventScroll:true});$('combo').innerHTML='';$('bal').style.opacity=0;$('letters').textContent='';hint();sfx.roll&&sfx.roll(0,0);sfx.grind(false);score.style.opacity=0}
const skateCam=createSkateCamera(),sp=new THREE.Vector3();
let skateMode='park';
function skateCamUpdate(dt){
 skate.cameraTarget(sp);const view=skateCam.update(dt,{target:[sp.x,sp.y,sp.z],heading:skate.camHeading(),speed:skate.speed,
  inAir:skate.inAir,crouch:skate.P.crouch,bailing:skate.P.bail>0,aspect:camera.aspect,
  surface:(x,z,y)=>skate.surface(x,z,y),blocked:skate.cameraBlocked?.bind(skate)});
 camPos.fromArray(view.position);camLook.fromArray(view.look);fovT=view.fov;
}
const rightStick=createSkateStick();
function resetSkateInput(){
 keys.clear();rightStick.reset();flipEdge=false;
 const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;
 gpPrev=gp?gp.buttons.map(x=>x.pressed):[];
 for(const key of Object.keys(touch))touch[key]=false;
 touch.x=touch.y=0;const kn=$('stick')?.firstElementChild;if(kn)kn.style.transform='';
 if(state==='skate')skate.P.jumpHeld=false;
}
addEventListener('blur',resetSkateInput);
addEventListener('gamepaddisconnected',()=>{skate.rumble=null;rightStick.reset();if(state==='skate')skate.P.jumpHeld=false;gpPrev=[]});
function readInput(dt){
 const k=c=>keys.has(c);const L=k('KeyA')||k('ArrowLeft'),R=k('KeyD')||k('ArrowRight'),Up=k('KeyW')||k('ArrowUp'),Dn=k('KeyS')||k('ArrowDown');
 let steer=(R?1:0)-(L?1:0),push=(Up?1:0)-(Dn?1:0),jump=k('Space'),grab=k('KeyK'),pump=k('KeyC'),manual=k('ShiftLeft')||k('ShiftRight')||k('KeyL'),spin=(k('KeyE')?1:0)-(k('KeyQ')?1:0),flip=flipEdge;flipEdge=false;
 let dir=Up?'up':Dn?'down':L?'left':R?'right':'none';
 if(touch.on){steer=touch.x;push=touch.y<-.3?1:touch.y>.35?-1:0;dir=touch.y<-.5?'up':touch.y>.5?'down':touch.x<-.5?'left':touch.x>.5?'right':'none'}
 jump=jump||touch.jump;grab=grab||touch.grab;manual=manual||touch.manual;pump=pump||touch.pump;if(touch.flip){flip=true;touch.flip=false}if(touch.push)push=1;
 const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;
 if(gp){const b=i=>!!gp.buttons[i]?.pressed,v=i=>gp.buttons[i]?.value||0,ax=gp.axes[0]||0,ay=gp.axes[1]||0;
  if(Math.abs(ax)>.14)steer=analogAxis(ax);if(b(14))steer=-1;if(b(15))steer=1;
  const sd=Math.hypot(ax,ay)>.5?(Math.abs(ay)>Math.abs(ax)?(ay<0?'up':'down'):(ax<0?'left':'right')):b(12)?'up':b(13)?'down':b(14)?'left':b(15)?'right':'none';if(sd!=='none')dir=sd;
  if(b(0)||b(2)||b(12))push=1;if(b(1)||b(13)||ay>.65)push=-1;
  const grounded=!skate.inAir||skate.grinding;
  const g=rightStick.update(gp.axes[2],gp.axes[3],dt,grounded&&!skate.P.bail);
  if(g.cancel&&!jump)skate.P.jumpHeld=false;
  jump=jump||g.jump;manual=manual||g.manual||b(3);if(g.manual)dir=gp.axes[3]<0?'up':'down';
  if(g.flip){flip=true;dir=g.dir}
  const trigger=Math.max(v(6),v(7))>.22;
  if(skate.inAir){grab=grab||trigger;const rx=gp.axes[2]||0,ry=gp.axes[3]||0;if(Math.hypot(rx,ry)>.5)dir=Math.abs(rx)>Math.abs(ry)?(rx<0?'left':'right'):(ry<0?'up':'down')}
  else pump=pump||trigger;
  pump=pump||b(10);spin+=(b(5)?1:0)-(b(4)?1:0);
  if(b(8)&&!gpPrev[8])restartLine();if(b(9)&&!gpPrev[9]){exitSkate();return}gpPrev=gp.buttons.map(x=>x.pressed);
  skate.rumble=(s,d)=>{try{gp.vibrationActuator&&gp.vibrationActuator.playEffect('dual-rumble',{duration:d*1000,strongMagnitude:s,weakMagnitude:s*.6})}catch(e){}}}
 if(touch.flick){dir=touch.flick;flip=true;touch.flick=null}
 Object.assign(SKI,{steer,push,jump,flip,grab,manual,pump,dir,spin,balance:steer})}
addEventListener('keydown',e=>{
 if(e.code==='Escape'){if(state==='site')leaveSite();else if(state==='skate')exitSkate();else if(state==='hoop')exitHoop();else if(state==='inspect')putDown();else if(panelOpen())closePanels();else if(state==='wall'||state==='posters'||state==='park'||state==='window'||state==='tv'||state==='seat')goView('room');return}
 if(e.target.matches&&e.target.matches('input,textarea,[contenteditable]'))return;
 if((state==='room'||state==='seat')&&e.code==='Enter'&&!e.target.closest?.('button,a,[role=button],summary,select'))enterMonitor();
 if(state==='seat'){const d={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08],KeyA:[.12,0],KeyD:[-.12,0],KeyW:[0,.08],KeyS:[0,-.08]}[e.code];if(d){seat.y=Math.max(-2.5,Math.min(2.5,seat.y+d[0]));seat.p=Math.max(-1,Math.min(.75,seat.p+d[1]));e.preventDefault()}}
 if(state==='skate'){if(e.repeat){if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();return}keys.add(e.code);
  if(e.code==='KeyJ'||e.code==='KeyF')flipEdge=true;if(e.code==='KeyR')restartLine()
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()}});
addEventListener('gamepadconnected',()=>toast('Controller connected. A/X push · B brake · right stick down then flick up · LT/RT pump or grab · Back reset'));
addEventListener('keyup',e=>keys.delete(e.code));
/* touch controls */
const touch={on:false,x:0,y:0,manual:false,jump:false,grab:false,flip:false,push:false,pump:false};
{const st=$('stick'),kn=st.firstElementChild;const set=e=>{const r=st.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}touch.x=Math.abs(dx)<.12?0:dx;touch.y=dy;kn.style.transform=`translate(${dx*40}px,${dy*40}px)`};
 st.addEventListener('pointerdown',e=>{touch.on=true;st.setPointerCapture(e.pointerId);set(e)});st.addEventListener('pointermove',e=>{if(touch.on)set(e)});
 const up=()=>{touch.on=false;touch.x=touch.y=0;kn.style.transform=''};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);st.addEventListener('lostpointercapture',up);
 const hold=(id,key)=>{const b=$(id);b.addEventListener('pointerdown',e=>{touch[key]=true;b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>touch[key]=false))};
 let start;
 $('aOllie').addEventListener('pointerdown',e=>start=[e.clientX,e.clientY]);
 $('aOllie').addEventListener('pointerup',e=>{
   if(!start)return;
   const x=e.clientX-start[0],y=e.clientY-start[1];start=null;
   if(Math.hypot(x,y)>25)touch.flick=Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
 });
 $('aOllie').addEventListener('pointercancel',()=>{start=null;touch.flick=null;if(state==='skate'&&!keys.has('Space'))skate.P.jumpHeld=false});hold('aOllie','jump');hold('aShove','grab');hold('aMan','manual');hold('aPush','push');if($('aPump'))hold('aPump','pump');$('aFlip').addEventListener('pointerdown',()=>touch.flip=true)}
/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),tip=$('tip'),file=$('file');let hover=null,posterIdx=0,lampOn=true;
const roomGesture=createRoomGesture();
/* hit testing: the Rust engine does the broad phase (ray against every interactive object's box, nearest first); Three.js only runs the
   exact triangle test on the few that were hit. Without the engine it tests everything, as before. */
let pickAmb=null,pickF=0,boxF=new Float32Array(6*256);const _bx=new THREE.Box3();
function candidates(){
 const L=W.interactive,n=L.length;if(!pickAmb||!n)return L;
 if(boxF.length<n*6)boxF=new Float32Array(n*12);
 for(let i=0;i<n;i++){_bx.setFromObject(L[i]);const o=i*6;
  if(_bx.isEmpty()){boxF[o]=boxF[o+1]=boxF[o+2]=1e9;boxF[o+3]=boxF[o+4]=boxF[o+5]=1e9+1}
  else{boxF[o]=_bx.min.x-.002;boxF[o+1]=_bx.min.y-.002;boxF[o+2]=_bx.min.z-.002;boxF[o+3]=_bx.max.x+.002;boxF[o+4]=_bx.max.y+.002;boxF[o+5]=_bx.max.z+.002}}
 const r=ray.ray,k=pickAmb.pick(r.origin.x,r.origin.y,r.origin.z,r.direction.x,r.direction.y,r.direction.z,boxF.subarray(0,n*6));
 const ix=view(pickAmb.hits_ptr(),k,Uint32Array),out=[];for(let i=0;i<k;i++)out.push(L[ix[i]]);return out}
function pick(e){ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ptr,camera);const h=ray.intersectObjects(candidates(),true)[0];return h?h.object.userData:null}
const LABEL={chair:()=>state==='seat'?'stand up':'sit at the desk',monitor:()=>power?'enter n0ise':'power on',lamp:()=>lampOn?'lamp off':'lamp on',poster:()=>'swap poster art',wall:()=>'spray the wall',park:()=>'skate park',
 item:u=>'pick up · '+(ex.info(u.item)||{}).name,drawer:()=>'open drawer',keyboard:()=>'lift keyboard',switch:()=>ex.ceilOn?'ceiling light off':'ceiling light on',uv:()=>'blacklight',blinds:()=>blindsUp?'lower blinds':'raise blinds',
 window:()=>state==='window'?'back to the room':'look outside',ghost:()=>'N0BODY',ball:()=>'throw',fairy:()=>'fairy lights',clamp:()=>'park lamp',basketball:()=>'shoot hoops',tv:()=>'TV',radio:()=>'boombox',lava:()=>'lava lamp'};
const canHover=()=>state==='room'||state==='park'||state==='wall'||state==='posters'||state==='window'||state==='tv';
canvas.addEventListener('pointermove',e=>{const g=roomGesture.move(e);if(state==='seat'){nx=ny=0;if(seat.drag&&g){const k=3.2/innerWidth*(camera.fov/60);seat.y=Math.max(-2.5,Math.min(2.5,seat.y-(e.clientX-seat.drag[0])*k));seat.p=Math.max(-1,Math.min(.75,seat.p+(e.clientY-seat.drag[1])*k));seat.drag=[e.clientX,e.clientY];if(g.moved){tip.style.display='none';return}}}else if(FREE[state]){nx=e.clientX/innerWidth*2-1;ny=e.clientY/innerHeight*2-1}
 if(state==='inspect'&&dragging&&g&&ex.held){ex.rotateBy(e.clientX-dragging[0],e.clientY-dragging[1]);dragging=[e.clientX,e.clientY];return}
 if(!canHover()){tip.style.display='none';return}
 if(e.pointerType==='touch'||spray.active){tip.style.display='none';canvas.style.cursor=spray.active?'crosshair':'';return}
 hover=pick(e);const ok=hover&&hover.action&&(FREE[state]||hover.action==='park'||hover.action==='wall');
 if(ok&&LABEL[hover.action]){tip.style.display='block';tip.style.left=e.clientX+'px';tip.style.top=e.clientY+'px';tip.textContent=LABEL[hover.action](hover);canvas.style.cursor='pointer'}else{tip.style.display='none';canvas.style.cursor=''}});
let dragging=null;
canvas.addEventListener('pointerdown',e=>{if(!roomGesture.begin(e,state))return;if(state==='seat'){seat.drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}if(state==='inspect'){dragging=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('wheel',e=>{if(state==='inspect'){ex.zoom(e.deltaY*.0006);e.preventDefault()}},{passive:false});
canvas.addEventListener('pointerup',e=>{const g=roomGesture.end(e,state);if(!g)return;dragging=null;seat.drag=null;if(!g.tap||spray.active)return;
 // A held item owns this click. Never raycast through it to open another prop or view.
 if(state==='inspect'){if(ex.held)putDown();return}if(state==='hoop'){if(!tw&&!basketball.active){ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ptr,camera);basketball.shootRay(ray.ray,hoopPower());}return}const u=pick(e);if(!u)return;
 if(state==='window'){if(u.action==='window'||u.action==='blinds')goView('room');return}
 if(!FREE[state]){if(u.action==='park')state==='park'?enterSkate():goView('park');return}
 const a=u.action;
 if(a==='monitor')(state==='room'||state==='seat')?enterMonitor():goView('room');
 else if(a==='chair'){if(state==='seat')goView('room');else{seat.y=-.1;seat.p=-.2;goView('seat',1.1)}}
 else if(a==='lamp'){lampOn=!lampOn;sfx.switch();W.spot.intensity=lampOn?3.8:0;W.warm.intensity=lampOn?.6:0;W.bulbMat.color.set(lampOn?0xffe2a8:0x333028);if(lampOn)W.bulbMat.color.multiplyScalar(3);ex.checkUV();updateLighting();envDirty=true}
 else if(a==='poster'){posterIdx=u.idx;file.value='';file.click()}else if(a==='park')goView('park');else if(a==='wall')goView('wall');
 else if(a==='item')inspect(u.item);
 else if(a==='drawer')toast(ex.toggleDrawer()?'Something\'s in here.':'');
 else if(a==='keyboard')ex.toggleKeyboard();
 else if(a==='switch')toggleCeiling();
 else if(a==='uv'){ex.toggleUV();envDirty=true}
 else if(a==='blinds')setBlinds(!blindsUp);
 else if(a==='window')goView('window');
 else if(a==='tv')goView('tv');
 else if(a==='radio')toggle('radioPanel');
 else if(a==='lava')ex.lavaClick();
 else if(a==='ghost')ghost.poke();
 else if(a==='ball')ex.throwBall();
 else if(a==='basketball')enterHoop();
 else if(a==='fairy'){ex.toggleFairy();envDirty=true}
 else if(a==='clamp'){ex.toggleClamp();envDirty=true}});
for(const event of ['pointercancel','lostpointercapture','pointerleave'])canvas.addEventListener(event,e=>{if(roomGesture.cancel(e)){dragging=null;seat.drag=null}});
window.addEventListener('blur',()=>{roomGesture.cancel();dragging=null;seat.drag=null});
file.addEventListener('change',()=>{const f=file.files[0];if(!f)return;const r=new FileReader();r.onload=()=>setPoster(posterIdx,r.result,true);r.readAsDataURL(f)});
/* ---------- extras: pick up, inspect, secrets ---------- */
function toggleCeiling(){
 const on=ex.toggleCeil();
 ceilingButton?.setAttribute('aria-pressed',String(on));
 if(hover?.action==='switch'&&tip.style.display==='block')tip.textContent=LABEL.switch();
 updateLighting();envDirty=true;toast('Ceiling light '+(on?'on':'off'));
}
if(ceilingButton)ceilingButton.onclick=toggleCeiling;
const toastEl=$('toast');let toastT=0;function toast(m){if(!m)return;toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2600)}
const ex=createExtras({scene,camera,dom:canvas,W,sfx,toast,onUse(kind,v){
  if(kind==='spray'){spray.sel(v);toast('Colour loaded. Go paint.');putDown(()=>goView('wall'))}
  else if(kind==='skate'){putDown(()=>enterSkate())}
  else if(kind==='tape'){putDown();playStation({id:'tape',name:'noise floor mix',sub:'the tape from the drawer',gen:'tape'})}
  else if(kind==='record'){putDown();playStation({id:'rec'+v.v,name:v.name,sub:'vinyl',gen:'lofi',v:v.v});if(v.v===5)ex.secret('bside');ghost&&ghost.say(v.v===5?'…you played it.':'Good one.')}
  else if(kind==='radio'){putDown(()=>toggle('radioPanel'))}
  else if(kind==='read'){putDown();openRead(v)}
  else if(kind==='snap'){putDown(()=>setTimeout(()=>{snapNext=true;sfx.click();const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;background:#fff;z-index:40;pointer-events:none;transition:opacity .6s';document.body.appendChild(f);requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.opacity=0;setTimeout(()=>f.remove(),700)}));toast('Snapped. It\'s in the frame on the desk.')},450))}}});
ex.skate=skate;let snapNext=false;
ghost=createGhost({scene,camera,interactive:W.interactive,toast,onCaught:()=>ex.secret('ghost')});
/* reader */
let readDoc=null,readPage=0;
function openRead(id){readDoc=READS[id];readPage=0;renderRead();$('reader').classList.add('on');ghost.react('select')}
function renderRead(){const d=readDoc;$('rdTitle').textContent=d.title;$('rdBody').innerHTML=d.pages[readPage];$('rdNum').textContent=`${readPage+1} / ${d.pages.length}`;$('rdPrev').disabled=readPage===0;$('rdNext').textContent=readPage===d.pages.length-1?'Close':'Next';
 if(readPage===d.pages.length-1&&d.secret)ex.secret(d.secret)}
$('rdPrev').onclick=()=>{if(readPage>0){readPage--;renderRead();sfx.click()}};$('rdNext').onclick=()=>{if(readPage<readDoc.pages.length-1){readPage++;renderRead();sfx.click()}else $('reader').classList.remove('on')};$('rdX').onclick=()=>$('reader').classList.remove('on');
const updSecrets=()=>{$('secrets').textContent=`secrets ${ex.found()}/${ex.total}`};updSecrets();
const _secret=ex.secret;ex.secret=k=>{_secret(k);updSecrets()};
let afterDrop=null,prevState='room';
function inspect(obj){const info=ex.pickUp(obj);if(!info)return;ghost&&ghost.nudge('pick');updSecrets();prevState=state;setState('inspect');tip.style.display='none';closePanels();
 $('insName').textContent=info.name;$('insDesc').textContent=info.desc||'';const ub=$('insUse');ub.hidden=!info.use;if(info.use)ub.textContent=info.use.label;$('inspect').classList.add('on');$('inspect')._info=info;hint()}
function putDown(cb){if(state!=='inspect'){cb&&cb();return}if(!ex.held)return;afterDrop=cb||null;ex.putDown();$('inspect').classList.remove('on')}
ex.onDrop=()=>{setState(prevState);hint();const c=afterDrop;afterDrop=null;c&&c()};
$('insUse').onclick=()=>{const i=$('inspect')._info;i&&i.use&&i.use.fn()};$('insDrop').onclick=()=>putDown();
// boombox hit box (the Poly Haven model or its stand-in sits here)
{const hb=new THREE.Mesh(new THREE.BoxGeometry(.44,.24,.18),new THREE.MeshBasicMaterial({visible:false}));hb.position.set(2.8,1.42,-.9);hb.rotation.y=-.6;hb.userData.action='radio';scene.add(hb);W.interactive.push(hb)}
W.blobs[0].parent.traverse(o=>o.userData.action='lava');W.interactive.push(W.blobs[0].parent);
/* blinds */
let blindsUp=true,blindsK=1;function setBlinds(up){if(blindsUp!==up)envDirty=true;blindsUp=up;sfx.drawer()}
/* TV */
const tv=createTV(scene,{interactive:W.interactive});
$('tvUrl').value=tv.last||'';
$('tvPanel').addEventListener('submit',e=>{e.preventDefault();const ok=tv.play($('tvUrl').value);$('tvErr').textContent=ok?'':'That link doesn\'t look like a video. Paste a YouTube, Vimeo or Twitch link, or a direct .mp4.';if(ok){sfx.click();if(state!=='tv')goView('tv')}});
$('tvOff').onclick=()=>{tv.off();sfx.click()};$('tvBack').onclick=()=>goView('room');
/* radio */
const rp=$('radioPanel');
rp.querySelector('.st').innerHTML=STATIONS.map(s=>`<button type="button" data-id="${s.id}"><b>${s.name}</b><small>${s.sub}</small></button>`).join('');
function playStation(st){initAudio();room.play(st)}
room.onState=(st,how)=>{rp.querySelectorAll('.st button').forEach(b=>b.classList.toggle('on',!!st&&b.dataset.id===st.id));$('rNow').textContent=st?`${how==='error'?'can\'t reach ':how==='buffering'?'tuning ':'on air · '}${st.name}`:'off';boomLight.intensity=st?.25:0};
rp.querySelector('.st').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const st=STATIONS.find(s=>s.id===b.dataset.id);if(room.current&&room.current.id===st.id){room.stop();return}playStation(st)});
$('rForm').addEventListener('submit',e=>{e.preventDefault();const u=$('rUrl').value.trim();if(!/^https?:\/\//.test(u)){$('rNow').textContent='Paste a full link that starts with https://';return}playStation({id:'url',name:u.replace(/^https?:\/\//,'').slice(0,40),sub:'your link',url:u})});
$('rOff').onclick=()=>room.stop();$('rVol').oninput=e=>room.setVol(e.target.value/100);
const boomLight=new THREE.PointLight(0x7affc0,0,1.2,2);boomLight.position.set(2.62,1.45,-.78);scene.add(boomLight);
/* type n0ise anywhere */
let typed='';addEventListener('keydown',e=>{if(e.target.matches&&e.target.matches('input,textarea'))return;typed=(typed+e.key).slice(-5).toLowerCase();if(typed==='n0ise'||typed==='noise'){typed='';party()}});
const lavaColor=W.lavaL.color.clone();let partyT=0;function party(){partyT=6;toast('you are the noise.');sfx.secret()}
/* ---------- UI wiring ---------- */
function panelOpen(){return document.querySelector('.panel.on')}
function closePanels(){document.querySelectorAll('.panel.on').forEach(p=>p.classList.remove('on'))}
function toggle(id){const p=$(id),on=!p.classList.contains('on');closePanels();p.classList.toggle('on',on)}
$('dock').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sfx.click();
 const act=()=>{const v=b.dataset.v;if(v){goView(state===v?'room':v);return}
 if(b.id==='bHoop'){enterHoop();return}
 if(b.id==='bRadio'){toggle('radioPanel');return}
 if(b.id==='bRoom')goView('room');if(b.id==='bSpray'){if(state!=='wall')goView('wall');spray.active=true;toggle('sprayPanel');if(!$('sprayPanel').classList.contains('on'))spray.active=false}
 if(b.id==='bTime')toggle('time')};
 // Explicit navigation waits for the handoff animation instead of losing the requested view.
 if(state==='inspect'){putDown(act);return}act()});
$('sprayPanel').addEventListener('click',e=>{if(e.target.id==='spOk'){spray.active=false;closePanels()}});
const setMute=m=>{muted=m;room.setMuted(m);if(master)master.gain.value=muted?0:.6;$('mute').textContent=muted?'sound off':'sound on'};$('mute').onclick=()=>setMute(!muted);
$('reset').onclick=resetPosters;$('skx').onclick=exitSkate;function restartLine(){
  skate.reset();skateCam.reset();resetSkateInput();
  score.style.opacity=0;scoreT=0;
}
$('retryLine').onclick=restartLine;
$('streetGo').onclick=()=>enterSkate('free');
$('megaGo').onclick=()=>{enterSkate('free');skate.reset('mega');score.innerHTML='Mega ramp<small>Push once · coast through the lip</small>'};
$('parkGo').onclick=()=>{sfx.click();enterSkate()};
$('crtTop').onclick=()=>{screenUI.setCRT(!screenUI.crtOn);$('crtTop').textContent=screenUI.crtOn?'CRT on':'CRT off'};$('crtTop').textContent=screenUI.crtOn?'CRT on':'CRT off';
/* time of day */
let manualHour=qs.has('hour')?+qs.get('hour'):null;const slider=$('hourS'),live=$('hourLive'),lab=$('hourL');
const fmt=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0');
let reflectionHour=-1;
function updateLighting(){
 const p=roomLightingProfile({day:sky.day,quality,lamp:lampOn,ceiling:ex.ceilOn});
 fillLight.intensity=p.fill;fillLight.groundColor.copy(bounceNeutral).lerp(bounceWarm,p.warmFraction);
 renderer.toneMappingExposure=p.exposure;scene.environmentIntensity=quality==='high'&&envKind==='provisional'?Math.min(.18,p.environment):p.environment;
}
function applyHour(h){
 if(Math.abs(h-reflectionHour)>=.1){reflectionHour=h;envDirty=true}
 sky.setHour(h);updateLighting();lab.textContent=fmt(h)+(manualHour==null?' (your time)':' (preview)');slider.value=h;
 ex.nightLights(sky.nightk||0);ex.setDust(sky.day);room.update({day:sky.day});W.glow.intensity=power?W.glow.intensity:0;}
// image-based light captured from the room itself (so reflections and bounce match the time of day)
let envDirty=true,envT=0,envRT=null,envKind='none';
function refreshEnv(){
 const old=scene.environment,visible=sky.group.visible;
 // Capture authored, directly illuminated room surfaces (not recursive IBL).
 // Keep the previous probe if capture fails, and restore visibility even on failure.
 scene.environment=null;sky.group.visible=true;envDirty=false;
 try{
  const rt=pmrem.fromScene(scene,.08,.05,1200,{position:new THREE.Vector3(0,1.35,-.8),size:256});
  if(envRT)envRT.dispose();envRT=rt;scene.environment=rt.texture;envKind='room';updateLighting();
 }catch(e){scene.environment=old;console.warn('Room reflection capture unavailable',e);}
 finally{sky.group.visible=visible;}
}
slider.oninput=()=>{manualHour=+slider.value;applyHour(manualHour)};live.onclick=()=>{manualHour=null;applyHour(localHour())};
applyHour(manualHour??localHour());let hourT=0;
/* ---------- props loading + splash ---------- */
const bar=$('bar').firstElementChild,brand=$('brandsub');
let propsOn=false;const startProps=()=>{if(propsOn)return;propsOn=true;W.props.start((n,t)=>{if(n===t)envDirty=true;bar.style.width=Math.round(n/t*100)+'%';brand.textContent=n<t?`dressing the room ${n}/${t}`:(W.props.failed?`room ready · ${W.props.failed} props offline, stand-ins used`:'room ready')})};
const splash=$('splash');$('load').textContent='room ready';$('splash').classList.add('ready');
const remember=$('sRemember');remember.checked=!!entryPref;
let shF=0,shL=[];function shadowTick(){shF++;if(shF%90===1){shL=[];renderer.shadowMap.autoUpdate=false;scene.traverse(o=>{if(o.isLight&&o.castShadow){o.shadow.autoUpdate=false;shL.push(o)}})}
 const per=quality==='high'?(state==='skate'?1:2):(state==='skate'?3:8);shL.forEach((l,i)=>{if(l.intensity>.01&&l.visible&&(shF+i)%per===0)l.shadow.needsUpdate=true});renderer.shadowMap.needsUpdate=true}
const setQ=q=>{
 quality=q==='high'?'high':'low';
 if(quality==='high'){prepareHigh();envDirty=true}
 try{localStorage.setItem('n0ise-quality',quality)}catch(e){}
 scene.environment=quality==='high'?envRT?.texture:null;updateLighting();
 sky.moonL.castShadow=quality==='high'&&!mobile;
 renderer.shadowMap.type=quality==='high'||!mobile?THREE.PCFShadowMap:THREE.BasicShadowMap;
 renderer.setPixelRatio(budget().max);onResize();
 document.querySelectorAll('#sQual button,#roomQual button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q===quality));
};setQ(quality);
for(const group of document.querySelectorAll('#sQual,#roomQual'))group.addEventListener('click',e=>{const b=e.target.closest('button[data-q]');if(b)setQ(b.dataset.q)});
$('sSound').onclick=()=>{setMute(!muted);$('sSound').setAttribute('aria-pressed',!muted);$('sSound').textContent=muted?'Sound off':'Sound on'};
if(window.__n0boot&&window.__n0boot.muted){setMute(true);$('sSound').setAttribute('aria-pressed','false');$('sSound').textContent='Sound off'}
const clockS=()=>{const h=localHour();$('sTime').textContent=`${fmt(h)} · ${h>=20||h<6?'night':h<8?'dawn':h<17?'day':'dusk'} outside`};clockS();
function enterRoom(){startProps();initAudio();setMute(muted);if(!qs.has("skip"))if(remember.checked)try{localStorage.setItem('n0ise-entry','room')}catch(e){}else try{localStorage.removeItem('n0ise-entry')}catch(e){}
 splash.classList.add('out');setTimeout(()=>splash.remove(),1100);tween(VIEWS.room(),qs.has('skip') ? .15 : .85,()=>{});setState('room');hint()}
$('sEnter').onclick=enterRoom;
if($('roomDesktop'))$('roomDesktop').onclick=()=>{if(state==='room'||state==='seat'){enterMonitor();return}if(state==='park'||state==='wall'||state==='posters'||state==='window'||state==='tv'){goView('room');onTw(enterMonitor);}};
$('sApps').onclick=()=>{try{remember.checked?localStorage.setItem('n0ise-entry','apps'):localStorage.removeItem('n0ise-entry')}catch(e){}location.href='desktop.html'};
if(qs.has('skip')||entryPref==='room'&&qs.has('room')||window.__n0boot&&window.__n0boot.enter)enterRoom();
/* props (the 1k Poly Haven models, a few MB) are not needed to see the splash: they load on Enter, or when the page has been idle for a while on a good connection */
{const c=navigator.connection||{},slow=c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType||'');if(!slow)(window.requestIdleCallback||setTimeout)(()=>setTimeout(startProps,2500),{timeout:8000})}
/* ---------- loop ---------- */
let _l=performance.now(),_t=0;const clock={getDelta(){const n=performance.now(),d=(n-_l)/1000;_l=n;_t+=Math.min(d,.05);return d},get elapsedTime(){return _t}};let lastScr=0,lastRender=0;const tmpTo=new THREE.Vector3();
$('crt').addEventListener('transitionend',()=>{});
function drawScreen(g,w,h,t){if(t<.4){g.fillStyle='#000';g.fillRect(0,0,w,h);const k=t/.4,lh=Math.max(2,h*Math.pow(k,3));g.fillStyle='#e8f4ff';g.fillRect(w*(.5-.5*Math.min(1,k*2.5)),h/2-lh/2,w*Math.min(1,k*2.5),lh)}
 else{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#b8c4ff';g.font='18px monospace';const L=['Orchard BIOS v2.0.03  (c) 2003','','Memory test: 262144K OK','Mounting /static .......... ok','Loading Orchard OS'],n=Math.floor((t-.4)/.3);L.slice(0,n).forEach((l,i)=>g.fillText(l,24,40+i*26));if(t>2.2){g.fillStyle='#c6ff00';g.fillText('[ Orchard OS ]',24,200)}}
 g.fillStyle='rgba(0,0,0,.22)';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);W.scrTex.needsUpdate=true}
let rs=null,rsBusy=false,rsFrame=0,anim=null,ao=null;const rsApp={renderer,pr:1.5,frameId:0};
const viewMatrix=new THREE.Matrix4(),viewFrustum=new THREE.Frustum();
const windowBounds=new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(WIN.x,WIN.y,WIN.z),new THREE.Vector3(WIN.w+.1,WIN.h+.1,.2));
let sampleTime=0,sampleFrames=0,goodSamples=0;
function frame(){
 const elapsed=clock.getDelta(),dt=Math.min(elapsed,.05),t=clock.elapsedTime;
 if(!document.hidden&&state!=='site'&&state!=='booting'){
   sampleTime+=Math.min(.5,elapsed);sampleFrames++;
   if(sampleTime>=1.5){
     const fps=sampleFrames/sampleTime,pr=renderer.getPixelRatio();
     const scaled=roomScale({current:pr,fps,goodSamples,budget:budget()});goodSamples=scaled.goodSamples;const next=scaled.ratio;
     if(Math.abs(next-pr)>.001){renderer.setPixelRatio(next);onResize()}
     sampleTime=sampleFrames=0;
   }
 }
 if(tw){tw.t+=dt/tw.dur;const k=ease(Math.min(1,tw.t));camPos.lerpVectors(tw.fp,tw.to.pos,k);camLook.lerpVectors(tw.fl,tw.to.look,k);camera.fov=tw.ff+((tw.to.fov||50)-tw.ff)*k;camera.updateProjectionMatrix();if(tw.t>=1){const d=tw.done;tw=null;d&&d()}}
 else if(FREE[state]||state==='intro'){const v=VIEWS[state==='intro'?'room':state](),m=state==='intro'?.6:state==='seat'?14:3,lk=state==='room'||state==='intro'?1:.35;
  tmpTo.copy(v.pos).add(new THREE.Vector3(nx*.1+Math.sin(t*.4)*.01,-ny*.05+Math.sin(t*.7)*.006,0));const r=1-Math.exp(-dt*m);camPos.lerp(tmpTo,r);
  tmpTo.copy(v.look).add(new THREE.Vector3(nx*(state==='window'?5.8:1.9*lk),-ny*(state==='window'?(ny>0?7.2:2.1):.7*lk),0));camLook.lerp(tmpTo,r);if(Math.abs(camera.fov-v.fov)>.05){camera.fov+=(v.fov-camera.fov)*r;camera.updateProjectionMatrix()}}
 else if(state==='skate'){readInput(dt);if(state==='skate'){skate.update(dt,SKI);
 const line=Math.round(Math.abs(skate.speed)*3.6)+' km/h  ·  '+(skate.P.recovery?({fall:'BAIL',rise:'GETTING UP',walk:'BOARD RECOVERY',mount:'REMOUNT'}[skate.P.recovery]||'RECOVERY'):skate.P.grind?'GRIND':skate.P.manual?'MANUAL':skate.P.sliding&&!skate.inAir?'SLIDE':skate.P.fakie?'FAKIE':'REG')+'  ·  BEST '+skate.best;
 if($('run').textContent!==line)$('run').textContent=line;
 $('run').style.setProperty('--load',(skate.P.jumpHeld?skate.P.charge/.35*100:0)+'%');skateCamUpdate(dt);if(Math.abs(camera.fov-fovT)>.05){camera.fov+=(fovT-camera.fov)*(1-Math.exp(-dt*8));camera.updateProjectionMatrix()}}}
 camera.position.copy(camPos);camera.lookAt(camLook);
 if(state==='skate'){
   const p=skate.P;
   camera.rotateZ(-.036*p.carve*Math.min(1,Math.abs(p.sp)/10)*(p.air?0:1));
   camera.rotateX(-.012*Math.sin(Math.PI*Math.max(0,Math.min(.25,p.landT||0))/.25));
 }
 if(anim){anim.set_targets(blindsUp,ex.drawerOpen,ex.kbUp);anim.step(t,dt);ao=view(anim.out_ptr(),anim.out_len());W.blobs.forEach((b,i)=>{const o=5+i*4;b.position.set(ao[o],ao[o+1],ao[o+2]);b.scale.y=ao[o+3]});W.lavaL.intensity=ao[3]}
 else{W.blobs.forEach(b=>{const u=b.userData;b.position.set(Math.sin(t*.6+u.ph)*.012,.12+(Math.sin(t*u.sp+u.ph)*.5+.5)*.13,Math.cos(t*.5+u.ph)*.01);b.scale.y=1+Math.sin(t*1.3+u.ph)*.25});W.lavaL.intensity=.8+Math.sin(t*1.7)*.15}
 if(power){const prevPowerT=powerT;powerT+=dt;if(prevPowerT<2.4&&powerT>=2.4)desktopPreview.redraw();if(powerT<2.4&&t-lastScr>1/20){drawScreen(W.scrC.getContext('2d'),640,480,powerT);lastScr=t}W.glow.intensity=(powerT<.4?powerT*.2:state==='site'?.03:.12)+Math.sin(t*90)*.004}
 hourT+=dt;if(hourT>1&&manualHour==null){hourT=0;applyHour(localHour())}
 sky.tick(t,dt);basketball.tick(dt);if(state==='hoop')hoopStatus();spray.tick(dt);ex.tick(dt,t);ghost.tick(dt,t,{night:(sky.nightk||0)>.5,state});
 blindsK=anim?ao[0]:blindsK+((blindsUp?1:0)-blindsK)*Math.min(1,dt*3);W.blinds.visible=state!=='window';W.blinds.scale.y=blindsUp?.11:1-blindsK*.88;W.blinds.children.forEach((c,i)=>{c.rotation.x=.25+blindsK*.6});room.update({blinds:.3+.7*blindsK,power:power&&state!=='site'});
 if(partyT>0){partyT-=dt;const k=Math.sin(t*14)>0;W.spot.intensity=k?14:0;W.lavaL.color.setHSL((t*.5)%1,1,.5);if(partyT<=0){W.spot.intensity=lampOn?3.8:0;W.lavaL.color.copy(lavaColor);envDirty=true}}
 envT+=dt;if(envDirty&&envT>1.2&&!tw&&!document.hidden&&partyT<=0&&state!=='site'&&state!=='skate'&&state!=='zoom'&&quality==='high'){envT=0;refreshEnv()}
 const lv=room.level;if(lv&&W.blobs)boomLight.intensity=.12+lv*.3;
 if(scoreT>0){scoreT-=dt;if(scoreT<.5)score.style.opacity=Math.max(0,scoreT*2)}
 // when the DOM screen covers the view, render the 3D bezel at a lower rate
 if(state==='site'&&t-lastRender<(screenUI.covered?1:1/10)){requestAnimationFrame(frame);return}lastRender=t;
 if(bloom){bloom.strength=state==='window'?0:.075-.045*sky.day;bloom.threshold=1.05+.6*sky.day}
 camera.updateMatrixWorld();
 viewFrustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 sky.group.visible=state==='window'||viewFrustum.intersectsBox(windowBounds);
 shadowTick();
 if((state==='room'||state==='tv')&&t>.5)tv.preview(renderer,t,camLook,quality==='low'&&state!=='tv');
 rsApp.frameId=++rsFrame;if(quality==='low'||(rs&&rs.f))renderer.render(scene,camera);else composer.render();if(snapNext){snapNext=false;try{ex.setPhoto(renderer.domElement.toDataURL('image/jpeg',.85))}catch(e){}}tv.setVisible(state!=='site'&&state!=='skate'&&state!=='booting'&&state!=='zoom');tv.render(camera);requestAnimationFrame(frame)}
frame();
function onResize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();const cap=budget().max;if(renderer.getPixelRatio()>cap)renderer.setPixelRatio(cap);renderer.setSize(innerWidth,innerHeight);if(composer&&quality==='high'){composer.setSize(innerWidth,innerHeight);composer.setPixelRatio(renderer.getPixelRatio());const size=renderer.getDrawingBufferSize(new THREE.Vector2());fxaa.uniforms.resolution.value.set(1/size.x,1/size.y);}tv&&tv.resize();
 if(state==='site'){const z=zoomPose();camPos.copy(z.pos);camLook.copy(z.look)}if(state==='hoop'){const v=basketball.viewPose();camPos.copy(v.pos);camLook.copy(v.look)}screenUI.layout()}
addEventListener('resize',onResize);
window.N0ISE_ROOM={monitorXY:()=>{camera.updateMatrixWorld(true);tmpV.copy(SC).project(camera);return [(tmpV.x+1)/2*innerWidth,(1-tmpV.y)/2*innerHeight]},ex,tv,room,inspect,putDown,setBlinds,setPoster:(i,u)=>setPoster(i,u,true),resetPosters,setHour:h=>{manualHour=h;applyHour(h)},state:()=>state,lighting:()=>({quality,probe:quality==='high'?envKind:'none',dirty:envDirty,exposure:renderer.toneMappingExposure,environmentIntensity:scene.environmentIntensity,pixelRatio:renderer.getPixelRatio()}),scene,camera,skate,spray,screenUI,basketball,desktopPreview,goView,enterMonitor,enterSkate,props:W.props};
/* ---------- Rust engine: ambient kernels (once idle) and the wgpu renderer (opt in, beta) ---------- */
{
const g=$('sGpu');
async function startGpu(){
 if(rs||rsBusy)return;rsBusy=true;
 try{await loadRust(true);if(rr.gpu!=='ready')throw new Error(rr.gpuError||'WebGPU module not ready');
  const {RsRender}=await import('../core/rsrender.js');rsApp.pr=renderer.getPixelRatio();
  rs=await RsRender.start(rsApp,{gpuState:'ready',mod:rr.gpuMod,gpuError:rr.gpuError});if(g)g.setAttribute('aria-pressed','true');
 }catch(e){rr.gpuError=String(e&&e.message||e);rs=null;if(g)g.setAttribute('aria-pressed','false');try{localStorage.removeItem('n0ise-gpu')}catch(_){}toast('Rust GPU renderer unavailable here, staying on WebGL')}
 rsBusy=false}
function stopGpu(){if(rs){rs.stop();rs=null}if(g)g.setAttribute('aria-pressed','false')}
if(g)g.onclick=()=>{const on=!rs;try{on?localStorage.setItem('n0ise-gpu','1'):localStorage.removeItem('n0ise-gpu')}catch(e){}on?startGpu():stopGpu()};
(window.requestIdleCallback||setTimeout)(async()=>{
 await loadRust(false);
 if(rr.state==='ready'){pickAmb=makeAmbient(1,1,[0,0,0],[1,1,1],0,1);ex.useRust();
  const a=makeAnim(W.blobs.map(b=>b.userData.ph),W.blobs.map(b=>b.userData.sp));
  if(a){a.set_targets(blindsUp,ex.drawerOpen,ex.kbUp);a.step(0,0);anim=a;ex.setRustAnim(()=>{const o=view(a.out_ptr(),3);return [o[1],o[2]]})}}
 webgpuUsable(wantsGpu()?40000:8000).then(ok=>{if(!ok){rr.gpu='unavailable';return}if(g)g.hidden=false;if(wantsGpu())startGpu()});
},{timeout:3000});
/* test hook: the same hit test with and without the Rust broad phase must agree */
window.N0ISE_ROOM.pickCheck=(x,y)=>{const e={clientX:x,clientY:y},a=pick(e),keep=pickAmb;pickAmb=null;const b=pick(e);pickAmb=keep;return [a&&a.action||null,b&&b.action||null]};
window.N0ISE_ROOM.rust=()=>({engine:rr.state,engineMs:Math.round(rr.ms),ambient:!!pickAmb,anim:!!anim,gpu:rr.gpu,gpuRender:!!(rs&&rs.f),gpuError:rr.gpuError,error:rr.error});
}
}
