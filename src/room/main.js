// n0ise home: the room. A late-night (or daytime) bedroom whose CRT monitor opens the real n0ise apps.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {createExtras,SECRETS} from './extras.js';
import {createAudio,STATIONS} from './audio.js';
import {createTV} from './tv.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {buildWorld,drawPoster,WIN} from './world.js';
import {createSky,localHour} from './sky.js';
import {createSpray} from './spray.js';
import {createSkate} from './skate.js';
import {createScreen} from './crt.js';
let entryPref=null;try{entryPref=localStorage.getItem('n0ise-entry')}catch(e){}
if(self!==top){location.replace('hub.html')}
else if(entryPref==='apps'&&!/[?&](room|skip)/.test(location.search)){location.replace('hub.html')}
else{
const $=id=>document.getElementById(id);
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
let quality=mobile?'low':'high';try{quality=localStorage.getItem('n0ise-quality')||quality}catch(e){}
const qs=new URLSearchParams(location.search);
const canvas=$('gl');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'})}catch(e){$('load').textContent='WebGL is not available here, so the room cannot render. Open the hub instead.';$('load').innerHTML+=' <a href="hub.html" style="color:#c6ff00">open hub</a>';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='high'?2:1.25));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05050a);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.02,1500);
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.3;
const size=new THREE.Vector2();renderer.getDrawingBufferSize(size);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(size.x,size.y,{type:THREE.HalfFloatType,samples:mobile?0:4}));
composer.addPass(new RenderPass(scene,camera));
const gtao=new GTAOPass(scene,camera,size.x,size.y);gtao.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.2,samples:12});gtao.blendIntensity=.85;composer.addPass(gtao);gtao.enabled=quality==='high';
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.35,.5,.9);composer.addPass(bloom);composer.addPass(new OutputPass());
// final grade: lens vignette, a touch of chromatic edge, fine film grain
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},vig:{value:.32},grain:{value:.035}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float t,vig,grain;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.006;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 c*=1.-vig*smoothstep(.1,.7,r*1.6);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;gl_FragColor=vec4(c,1.);}`});composer.addPass(grade);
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
const skate=createSkate(scene,{table:W.table,mobile,sfx,onTrick:(t,pts,total)=>{score.innerHTML=`${t}${pts?` +${pts}`:''}<small>score ${total}</small>`;score.style.opacity=1;scoreT=2.2}});
W.table.traverse(o=>{o.userData.action='park'});W.interactive.push(W.table);
skate.light.position.set(2.15-.56,.652+.16,.1+.38);
/* ---------- spray ---------- */
const spray=createSpray({paintCv:W.paintCv,paintTex:W.paintTex,paint:W.paint,camera,dom:canvas,panel:$('sprayPanel'),sfx,scene});
/* ---------- monitor screen (DOM glass over the 3D bezel) ---------- */
const SC=W.screenWorld,tmpV=new THREE.Vector3();
function zoomPose(){const vf=camera.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*camera.aspect);
 const d=Math.max(.235/Math.tan(hf/2),.215/Math.tan(vf/2))/.9;return {pos:SC.clone().add(new THREE.Vector3(0,0,d)),look:SC.clone()}}
function screenRect(){camera.position.copy(camPos);camera.lookAt(camLook);camera.updateMatrixWorld(true);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const sx of[-1,1])for(const sy of[-1,1]){tmpV.set(SC.x+sx*W.SW/2,SC.y+sy*W.SH/2,SC.z).project(camera);const px=(tmpV.x+1)/2*innerWidth,py=(1-tmpV.y)/2*innerHeight;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py)}
 return {x:x0,y:y0,w:x1-x0,h:y1-y0}}
const screenUI=createScreen({$,getRect:screenRect,onExit:()=>leaveSite(),sfx});
$('crt').classList.toggle('mob',mobile);
/* ---------- camera / state ---------- */
const camPos=new THREE.Vector3(.5,1.75,1.85),camLook=new THREE.Vector3(0,1,-2.3);
const asp=()=>camera.aspect,fitK=()=>asp()<1.3?1+(1.3-asp())*1.1:1;
const VIEWS={
 room(){const k=fitK();return {pos:new THREE.Vector3(.1,1.42,.25+(k-1)*1.4),look:new THREE.Vector3(0,1.05,-2.3),fov:50+(k-1)*14}},
 wall(){const k=fitK(),d=Math.min(3.6,2.3*k+.2);return {pos:new THREE.Vector3(-3+d,1.5,-.25),look:new THREE.Vector3(-3,1.5,-.25),fov:50}},
 park(){if(asp()<.9)return {pos:new THREE.Vector3(.35,1.15,.1),look:new THREE.Vector3(2.15,.66,.1),fov:70};return {pos:new THREE.Vector3(2.15-1.2,1.35,Math.min(1.75,.1+1.15*fitK())),look:new THREE.Vector3(2.15,.66,.1),fov:50}},
 site(){const z=zoomPose();return {...z,fov:50}},
 window(){return {pos:new THREE.Vector3(WIN.x+.12,1.72,-2.08),look:new THREE.Vector3(WIN.x-.4,-.6,-9),fov:asp()<1?75:58}},
 tv(){const v=tv.viewPose();if(asp()<1){v.pos.z+=.45;v.fov=62}return v}};
let state='intro',tw=null,nx=0,ny=0,fovT=50;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function tween(to,dur,done){tw={fp:camPos.clone(),fl:camLook.clone(),ff:camera.fov,to,t:0,dur,done}}
function setState(s){state=s;document.body.dataset.s=s;['btnWall','btnPark','btnRoom2'].forEach(()=>{});$('dock').querySelectorAll('button[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===s))}
function goView(name,dur=1.3){if(state==='site'||state==='booting'||state==='zoom'||state==='leaving'||state==='skate'||state==='inspect')return;closePanels();spray.active=false;
 if(name==='window')setBlinds(true);tween(VIEWS[name](),dur);setState(name);hint();
 if(name==='wall'){spray.active=true;$('sprayPanel').classList.add('on')}if(name==='tv')$('tvPanel').classList.add('on')}
const FREE={room:1,window:1,tv:1};
const HINTS={room:'click the <b>monitor</b> · pick things up · open things · find what\'s hidden',wall:'drag on the bricks to <b>spray</b> · hold still and it runs',park:'tap <b>play</b> to drop in and skate',window:'the street, three floors down · click the <b>glass</b> to go back',tv:'paste a link · the TV plays it',inspect:'drag to turn it · scroll to bring it closer',skate:''};
const hint=()=>{$('hint').innerHTML=HINTS[state]||''};
/* monitor flow */
let power=false,powerT=0;
function enterMonitor(){if(state!=='room')return;
 const go=()=>{setState('zoom');tween(VIEWS.site(),1.5,showSite)};
 if(!power){power=true;powerT=0;setState('booting');degauss();W.ledMat.color.set(0x4dff7a).multiplyScalar(2);
  const z=VIEWS.site();tween({pos:z.pos.clone().add(new THREE.Vector3(.02,.1,.8)),look:z.look,fov:50},1.6);setTimeout(go,2000)}
 else{sfx.click();go()}}
function showSite(){setState('site');screenUI.show();tw=null}
function leaveSite(){if(state!=='site')return;setState('leaving');sfx.click();screenUI.hide(()=>tween(VIEWS.room(),1.5,()=>{setState('room');hint()}))}
/* skate mode */
const SKI={steer:0,push:0,ollie:false,flip:false,shove:false,manual:false};const keys=new Set();let latchF=0,latchS=0,ollieEdge=false,gpPrev={};
function enterSkate(){if(state!=='park')return;skate.reset();closePanels();spray.active=false;setState('skate');camera.near=.008;camera.updateProjectionMatrix();$('touch').classList.toggle('on',mobile||matchMedia('(pointer:coarse)').matches);$('skx').style.display='block';$('hint').innerHTML=mobile?'':'<b>W/S</b> push·brake · <b>A/D</b> steer · <b>Space</b> ollie · <b>F</b> kickflip · <b>G</b> shove-it · hold <b>M</b> manual · ollie into rails and ledges to grind · <b>R</b> reset';
 skateCam.init=true;score.innerHTML='drop in<small>score 0</small>';score.style.opacity=1;scoreT=3;fovT=60}
function exitSkate(){if(state!=='skate')return;$('touch').classList.remove('on');$('skx').style.display='none';camera.near=.02;camera.updateProjectionMatrix();setState('park');tween(VIEWS.park(),1,()=>{});hint();sfx.roll&&sfx.roll(0,0);sfx.grind(false);score.style.opacity=0}
const skateCam={pos:new THREE.Vector3(),look:new THREE.Vector3(),h:0,init:true},sp=new THREE.Vector3();
function skateCamUpdate(dt){skate.cameraTarget(sp);const P=skate.P,hh=P.h;skateCam.h=skateCam.init?hh:skateCam.h+((a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a})(hh-skateCam.h))*Math.min(1,dt*3);
 const fx=Math.cos(skateCam.h),fz=Math.sin(skateCam.h),back=.26,up=.11;const tp=new THREE.Vector3(sp.x-fx*back,sp.y+up+Math.max(0,P.y)*.0,sp.z-fz*back),tl=new THREE.Vector3(sp.x+fx*.06,sp.y+.035,sp.z+fz*.06);
 if(skateCam.init){camPos.copy(tp);camLook.copy(tl);skateCam.init=false}else{const r=1-Math.exp(-dt*6);camPos.lerp(tp,r);camLook.lerp(tl,r)}
 camPos.y=Math.max(camPos.y,.67)}
function readInput(dt){
 const k=c=>keys.has(c);let steer=(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0),push=(k('KeyW')||k('ArrowUp')?1:0)-(k('KeyS')||k('ArrowDown')?1:0),manual=k('KeyM')||k('ShiftLeft')||k('ShiftRight');
 if(touch.on){steer=touch.x;push=touch.y<-.3?1:touch.y>.35?-1:0}
 manual=manual||touch.manual;
 const gp=(navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null);let gOllie=false;
 if(gp){const ax=gp.axes[0]||0,ay=gp.axes[1]||0;if(Math.abs(ax)>.15)steer=ax;if(ay<-.4)push=1;else if(ay>.4)push=-1;if(gp.buttons[12]?.pressed)push=1;if(gp.buttons[13]?.pressed)push=-1;if(gp.buttons[14]?.pressed)steer=-1;if(gp.buttons[15]?.pressed)steer=1;
  const b=i=>!!gp.buttons[i]?.pressed;if(b(0)&&!gpPrev[0])gOllie=true;if(b(2)&&!gpPrev[2]){gOllie=true;latchF=.3}if(b(1)&&!gpPrev[1]){gOllie=true;latchS=.3}if(b(3)&&!gpPrev[3])skate.reset();manual=manual||b(4)||b(5)||b(6)||b(7);if(b(9)&&!gpPrev[9])exitSkate();gpPrev=gp.buttons.map(x=>x.pressed)}
 latchF=Math.max(0,latchF-dt);latchS=Math.max(0,latchS-dt);
 SKI.steer=steer;SKI.push=push;SKI.manual=manual;SKI.flip=latchF>0;SKI.shove=latchS>0;SKI.ollie=ollieEdge||gOllie;ollieEdge=false}
addEventListener('keydown',e=>{if(e.target.matches&&e.target.matches('input,textarea'))return;
 if(e.code==='Escape'){if(state==='site')leaveSite();else if(state==='skate')exitSkate();else if(state==='inspect')putDown();else if(panelOpen())closePanels();else if(state==='wall'||state==='park'||state==='window'||state==='tv')goView('room');return}
 if(state==='room'&&e.code==='Enter')enterMonitor();
 if(state==='skate'){if(e.repeat){if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();return}keys.add(e.code);
  if(e.code==='Space')ollieEdge=true;if(e.code==='KeyF'){ollieEdge=true;latchF=.3}if(e.code==='KeyG'){ollieEdge=true;latchS=.3}if(e.code==='KeyR')skate.reset();
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
/* touch controls */
const touch={on:false,x:0,y:0,manual:false,id:null};
{const st=$('stick'),kn=st.firstElementChild;const set=e=>{const r=st.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}touch.x=Math.abs(dx)<.12?0:dx;touch.y=dy;kn.style.transform=`translate(${dx*40}px,${dy*40}px)`};
 st.addEventListener('pointerdown',e=>{touch.on=true;st.setPointerCapture(e.pointerId);set(e)});st.addEventListener('pointermove',e=>{if(touch.on)set(e)});
 const up=()=>{touch.on=false;touch.x=touch.y=0;kn.style.transform=''};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 $('aOllie').addEventListener('pointerdown',()=>ollieEdge=true);$('aFlip').addEventListener('pointerdown',()=>{ollieEdge=true;latchF=.3});$('aShove').addEventListener('pointerdown',()=>{ollieEdge=true;latchS=.3});
 const m=$('aMan');m.addEventListener('pointerdown',()=>touch.manual=true);['pointerup','pointercancel','pointerleave'].forEach(n=>m.addEventListener(n,()=>touch.manual=false));
 $('aPush').addEventListener('pointerdown',()=>{touch.on=true;touch.y=-1;touch.x=0});$('aPush').addEventListener('pointerup',()=>{touch.on=false;touch.y=0})}
/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),tip=$('tip'),file=$('file');let hover=null,downAt=null,posterIdx=0,lampOn=true;
function pick(e){ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ptr,camera);const h=ray.intersectObjects(W.interactive,true)[0];return h?h.object.userData:null}
const LABEL={monitor:()=>power?'enter n0ise':'power on',lamp:()=>lampOn?'lamp off':'lamp on',poster:()=>'swap poster art',wall:()=>'spray the wall',park:()=>'skate park',
 item:u=>'pick up · '+(ex.info(u.item)||{}).name,drawer:()=>'open drawer',keyboard:()=>'lift keyboard',switch:()=>ex.ceilOn?'ceiling light off':'ceiling light on',uv:()=>'blacklight',blinds:()=>blindsUp?'lower blinds':'raise blinds',
 window:()=>state==='window'?'back to the room':'look outside',tv:()=>'TV',radio:()=>'boombox',lava:()=>'lava lamp'};
const canHover=()=>state==='room'||state==='park'||state==='wall'||state==='window'||state==='tv';
canvas.addEventListener('pointermove',e=>{if(FREE[state]){nx=e.clientX/innerWidth*2-1;ny=e.clientY/innerHeight*2-1}
 if(state==='inspect'&&dragging){ex.rotateBy(e.clientX-dragging[0],e.clientY-dragging[1]);dragging=[e.clientX,e.clientY];return}
 if(!canHover()){tip.style.display='none';return}
 if(e.pointerType==='touch'||spray.active){tip.style.display='none';canvas.style.cursor=spray.active?'crosshair':'';return}
 hover=pick(e);const ok=hover&&hover.action&&(FREE[state]||hover.action==='park'||hover.action==='wall');
 if(ok&&LABEL[hover.action]){tip.style.display='block';tip.style.left=e.clientX+'px';tip.style.top=e.clientY+'px';tip.textContent=LABEL[hover.action](hover);canvas.style.cursor='pointer'}else{tip.style.display='none';canvas.style.cursor=''}});
let dragging=null;
canvas.addEventListener('pointerdown',e=>{downAt=[e.clientX,e.clientY];if(state==='inspect'){dragging=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('wheel',e=>{if(state==='inspect'){ex.zoom(e.deltaY*.0006);e.preventDefault()}},{passive:false});
canvas.addEventListener('pointerup',e=>{dragging=null;if(!downAt||Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])>8||spray.active)return;
 if(state==='inspect')return;const u=pick(e);if(!u)return;
 if(state==='window'){if(u.action==='window'||u.action==='blinds')goView('room');return}
 if(!FREE[state]){if(u.action==='park'&&state!=='park')goView('park');return}
 const a=u.action;
 if(a==='monitor')state==='room'?enterMonitor():goView('room');
 else if(a==='lamp'){lampOn=!lampOn;sfx.switch();W.spot.intensity=lampOn?9:0;W.warm.intensity=lampOn?.6:0;W.bulbMat.color.set(lampOn?0xffe2a8:0x333028);if(lampOn)W.bulbMat.color.multiplyScalar(3);ex.checkUV()}
 else if(a==='poster'){posterIdx=u.idx;file.value='';file.click()}else if(a==='park')goView('park');else if(a==='wall')goView('wall');
 else if(a==='item')inspect(u.item);
 else if(a==='drawer')toast(ex.toggleDrawer()?'Something\'s in here.':'');
 else if(a==='keyboard')ex.toggleKeyboard();
 else if(a==='switch')ex.toggleCeil();
 else if(a==='uv')ex.toggleUV();
 else if(a==='blinds')setBlinds(!blindsUp);
 else if(a==='window')goView('window');
 else if(a==='tv')goView('tv');
 else if(a==='radio')toggle('radioPanel');
 else if(a==='lava')ex.lavaClick()});
file.addEventListener('change',()=>{const f=file.files[0];if(!f)return;const r=new FileReader();r.onload=()=>setPoster(posterIdx,r.result,true);r.readAsDataURL(f)});
/* ---------- extras: pick up, inspect, secrets ---------- */
const toastEl=$('toast');let toastT=0;function toast(m){if(!m)return;toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),2600)}
const ex=createExtras({scene,camera,dom:canvas,W,sfx,toast,onUse(kind,v){
  if(kind==='spray'){spray.sel(v);toast('Colour loaded. Go paint.');putDown(()=>goView('wall'))}
  else if(kind==='skate'){putDown(()=>{goView('park',1);setTimeout(()=>state==='park'&&enterSkate(),1100)})}
  else if(kind==='tape'){putDown();playStation({id:'tape',name:'noise floor mix',sub:'the tape from the drawer',gen:'tape'})}}});
const updSecrets=()=>{$('secrets').textContent=`secrets ${ex.found()}/${ex.total}`};updSecrets();
const _secret=ex.secret;ex.secret=k=>{_secret(k);updSecrets()};
let afterDrop=null,prevState='room';
function inspect(obj){const info=ex.pickUp(obj);if(!info)return;updSecrets();prevState=state;setState('inspect');tip.style.display='none';closePanels();
 $('insName').textContent=info.name;$('insDesc').textContent=info.desc||'';const ub=$('insUse');ub.hidden=!info.use;if(info.use)ub.textContent=info.use.label;$('inspect').classList.add('on');$('inspect')._info=info;hint()}
function putDown(cb){if(state!=='inspect'){cb&&cb();return}afterDrop=cb||null;ex.putDown();$('inspect').classList.remove('on')}
ex.onDrop=()=>{setState(prevState);hint();const c=afterDrop;afterDrop=null;c&&c()};
$('insUse').onclick=()=>{const i=$('inspect')._info;i&&i.use&&i.use.fn()};$('insDrop').onclick=()=>putDown();
// boombox hit box (the Poly Haven model or its stand-in sits here)
{const hb=new THREE.Mesh(new THREE.BoxGeometry(.44,.24,.18),new THREE.MeshBasicMaterial({visible:false}));hb.position.set(2.8,1.42,-.9);hb.rotation.y=-.6;hb.userData.action='radio';scene.add(hb);W.interactive.push(hb)}
W.blobs[0].parent.traverse(o=>o.userData.action='lava');W.interactive.push(W.blobs[0].parent);
/* blinds */
let blindsUp=false,blindsK=0;function setBlinds(up){blindsUp=up;sfx.drawer()}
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
let partyT=0;function party(){partyT=6;toast('you are the noise.');sfx.secret()}
/* ---------- UI wiring ---------- */
function panelOpen(){return document.querySelector('.panel.on')}
function closePanels(){document.querySelectorAll('.panel.on').forEach(p=>p.classList.remove('on'))}
function toggle(id){const p=$(id),on=!p.classList.contains('on');closePanels();p.classList.toggle('on',on)}
$('dock').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sfx.click();
 const v=b.dataset.v;if(state==='inspect')putDown();if(v){goView(state===v?'room':v);return}
 if(b.id==='bRadio'){toggle('radioPanel');return}
 if(b.id==='bRoom')goView('room');if(b.id==='bSpray'){if(state!=='wall')goView('wall');spray.active=true;toggle('sprayPanel');if(!$('sprayPanel').classList.contains('on'))spray.active=false}
 if(b.id==='bPlay'){if(state==='park')enterSkate();else{goView('park',1);setTimeout(()=>state==='park'&&enterSkate(),1100)}}if(b.id==='bTime')toggle('time')});
$('sprayPanel').addEventListener('click',e=>{if(e.target.id==='spOk'){spray.active=false;closePanels()}});
const setMute=m=>{muted=m;room.setMuted(m);if(master)master.gain.value=muted?0:.6;$('mute').textContent=muted?'sound off':'sound on'};$('mute').onclick=()=>setMute(!muted);
$('reset').onclick=resetPosters;$('skx').onclick=exitSkate;
$('crtTop').onclick=()=>{screenUI.setCRT(!screenUI.crtOn);$('crtTop').textContent=screenUI.crtOn?'CRT on':'CRT off'};$('crtTop').textContent=screenUI.crtOn?'CRT on':'CRT off';
/* time of day */
let manualHour=qs.has('hour')?+qs.get('hour'):null;const slider=$('hourS'),live=$('hourLive'),lab=$('hourL');
const fmt=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0');
function applyHour(h){sky.setHour(h);renderer.toneMappingExposure=sky.exposure;lab.textContent=fmt(h)+(manualHour==null?' (your time)':' (preview)');slider.value=h;
 scene.environmentIntensity=.45+.85*sky.day;ex.setDust(sky.day);room.update({day:sky.day});W.glow.intensity=power?W.glow.intensity:0;envDirty=true}
// image-based light captured from the room itself (so reflections and bounce match the time of day)
let envDirty=true,envT=0,envRT=null;function refreshEnv(){envDirty=false;const was=[tv.group.visible];W.mon.visible=true;
 const rt=pmrem.fromScene(scene,.03,.05,1200,{position:new THREE.Vector3(0,1.35,-.8)});if(envRT)envRT.dispose();envRT=rt;scene.environment=rt.texture;void was}
slider.oninput=()=>{manualHour=+slider.value;applyHour(manualHour)};live.onclick=()=>{manualHour=null;applyHour(localHour())};
applyHour(manualHour??localHour());let hourT=0;
/* ---------- props loading + splash ---------- */
const bar=$('bar').firstElementChild,brand=$('brandsub');
W.props.start((n,t)=>{envDirty=true;bar.style.width=Math.round(n/t*100)+'%';brand.textContent=n<t?`dressing the room ${n}/${t}`:(W.props.failed?`room ready · ${W.props.failed} props offline, stand-ins used`:'room ready')});
const splash=$('splash');$('load').textContent='room ready';$('splash').classList.add('ready');
const remember=$('sRemember');remember.checked=!!entryPref;
const setQ=q=>{quality=q;try{localStorage.setItem('n0ise-quality',q)}catch(e){}gtao.enabled=q==='high';renderer.setPixelRatio(Math.min(devicePixelRatio,q==='high'?2:1.25));onResize();
 document.querySelectorAll('#sQual button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q===q))};setQ(quality);
$('sQual').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setQ(b.dataset.q)});
$('sSound').onclick=()=>{setMute(!muted);$('sSound').setAttribute('aria-pressed',!muted);$('sSound').textContent=muted?'Sound off':'Sound on'};
const clockS=()=>{const h=localHour();$('sTime').textContent=`${fmt(h)} · ${h>=20||h<6?'night':h<8?'dawn':h<17?'day':'dusk'} outside`};clockS();
function enterRoom(){initAudio();setMute(muted);if(remember.checked)try{localStorage.setItem('n0ise-entry','room')}catch(e){}else try{localStorage.removeItem('n0ise-entry')}catch(e){}
 splash.classList.add('out');setTimeout(()=>splash.remove(),1100);tween(VIEWS.room(),2.6,()=>{});setState('room');hint()}
$('sEnter').onclick=enterRoom;
$('sApps').onclick=()=>{try{remember.checked?localStorage.setItem('n0ise-entry','apps'):localStorage.removeItem('n0ise-entry')}catch(e){}location.href='hub.html'};
if(qs.has('skip')||entryPref==='room'&&qs.has('room'))enterRoom();
/* ---------- loop ---------- */
let _l=performance.now(),_t=0;const clock={getDelta(){const n=performance.now(),d=(n-_l)/1000;_l=n;_t+=Math.min(d,.05);return d},get elapsedTime(){return _t}};let lastScr=0,lastRender=0;const tmpTo=new THREE.Vector3();
$('crt').addEventListener('transitionend',()=>{});
function drawScreen(g,w,h,t){if(t<.4){g.fillStyle='#000';g.fillRect(0,0,w,h);const k=t/.4,lh=Math.max(2,h*Math.pow(k,3));g.fillStyle='#e8f4ff';g.fillRect(w*(.5-.5*Math.min(1,k*2.5)),h/2-lh/2,w*Math.min(1,k*2.5),lh)}
 else{g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#b8c4ff';g.font='18px monospace';const L=['n0ise BIOS v2.0.03  (c) 2003','','Memory test: 262144K OK','Mounting /static .......... ok','Loading n0ise.exe'],n=Math.floor((t-.4)/.3);L.slice(0,n).forEach((l,i)=>g.fillText(l,24,40+i*26));if(t>2.2){g.fillStyle='#c6ff00';g.fillText('[ desktop ]',24,200)}}
 g.fillStyle='rgba(0,0,0,.22)';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);W.scrTex.needsUpdate=true}
function frame(){
 const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
 if(tw){tw.t+=dt/tw.dur;const k=ease(Math.min(1,tw.t));camPos.lerpVectors(tw.fp,tw.to.pos,k);camLook.lerpVectors(tw.fl,tw.to.look,k);camera.fov=tw.ff+((tw.to.fov||50)-tw.ff)*k;camera.updateProjectionMatrix();if(tw.t>=1){const d=tw.done;tw=null;d&&d()}}
 else if(FREE[state]||state==='intro'){const v=VIEWS[state==='intro'?'room':state](),m=state==='intro'?.6:3,lk=state==='room'||state==='intro'?1:.35;
  tmpTo.copy(v.pos).add(new THREE.Vector3(nx*.1+Math.sin(t*.4)*.01,-ny*.05+Math.sin(t*.7)*.006,0));const r=1-Math.exp(-dt*m);camPos.lerp(tmpTo,r);
  tmpTo.copy(v.look).add(new THREE.Vector3(nx*1.9*lk,-ny*.7*lk,0));camLook.lerp(tmpTo,r);if(Math.abs(camera.fov-v.fov)>.05){camera.fov+=(v.fov-camera.fov)*r;camera.updateProjectionMatrix()}}
 else if(state==='skate'){readInput(dt);skate.update(dt,SKI);skateCamUpdate(dt);if(Math.abs(camera.fov-fovT)>.05){camera.fov+=(fovT-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix()}}
 camera.position.copy(camPos);camera.lookAt(camLook);
 W.blobs.forEach(b=>{const u=b.userData;b.position.set(Math.sin(t*.6+u.ph)*.012,.12+(Math.sin(t*u.sp+u.ph)*.5+.5)*.13,Math.cos(t*.5+u.ph)*.01);b.scale.y=1+Math.sin(t*1.3+u.ph)*.25});W.lavaL.intensity=.8+Math.sin(t*1.7)*.15;
 if(power){powerT+=dt;if(t-lastScr>1/20){drawScreen(W.scrC.getContext('2d'),640,480,powerT);lastScr=t}W.glow.intensity=(powerT<.4?powerT*.2:state==='site'?.03:.12)+Math.sin(t*90)*.004}
 hourT+=dt;if(hourT>1&&manualHour==null){hourT=0;applyHour(localHour())}
 sky.tick(t,dt);spray.tick(dt);ex.tick(dt,t);grade.uniforms.t.value=t%10;
 blindsK+=((blindsUp?1:0)-blindsK)*Math.min(1,dt*3);W.blinds.scale.y=1-blindsK*.88;W.blinds.children.forEach((c,i)=>{c.rotation.x=.25+blindsK*.6});room.update({blinds:.3+.7*blindsK,power:power&&state!=='site'});
 if(partyT>0){partyT-=dt;const k=Math.sin(t*14)>0;W.spot.intensity=k?14:0;W.lavaL.color.setHSL((t*.5)%1,1,.5);if(partyT<=0){W.spot.intensity=lampOn?9:0}}
 envT+=dt;if(envDirty&&envT>1.2&&state!=='site'){envT=0;refreshEnv()}
 const lv=room.level;if(lv&&W.blobs)boomLight.intensity=.12+lv*.3;
 if(scoreT>0){scoreT-=dt;if(scoreT<.5)score.style.opacity=Math.max(0,scoreT*2)}
 // when the DOM screen covers the view, render the 3D bezel at a lower rate
 if(state==='site'&&t-lastRender<1/24){requestAnimationFrame(frame);return}lastRender=t;
 bloom.strength=state==='site'?.12:.38;bloom.threshold=.9+.6*sky.day;composer.render();tv.setVisible(state!=='site'&&state!=='skate'&&state!=='booting'&&state!=='zoom');tv.render(camera);requestAnimationFrame(frame)}
frame();
function onResize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);tv&&tv.resize();
 if(state==='site'){const z=zoomPose();camPos.copy(z.pos);camLook.copy(z.look)}screenUI.layout()}
addEventListener('resize',onResize);
window.N0ISE_ROOM={ex,tv,room,inspect,putDown,setBlinds,setPoster:(i,u)=>setPoster(i,u,true),resetPosters,setHour:h=>{manualHour=h;applyHour(h)},state:()=>state,scene,camera,skate,spray,screenUI,goView,enterMonitor,enterSkate,props:W.props};
}
