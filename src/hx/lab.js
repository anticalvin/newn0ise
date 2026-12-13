import {portraitBackground} from '../portrait-background.js';
/* HUMAN laboratory: the shared human runtime on the real character. One persistent person: groom (follicles + length field) with v2 strand dynamics
   and a dedicated anisotropic hair material, a living standing pose (contrapposto, breathing from the physiology model, postural sway), gaze with
   saccades and blinks from gaze.js, FACS face from face.js, muscle and joint correctives from deform.js, wind and gravity from env.js. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createStrands} from '../strands.js';
import {createWear} from '../wear.js';
import {createHuman} from '../human.js';
import {scalpField,defaultHairIdentity,headFrameOf,buildFollicles,createGroom,applyCut,HAIRCUTS,BEARDS,grow,restCurve,HAIR_TYPES,pigmentRGB,serializeGroom,deserializeGroom} from './groom.js';
import {createStrandSim,setGuides,stepStrands,bindFollowers,followerPoints} from './strands.js';
import {createEnvironment} from './env.js';
import {anatomicalPose} from './joints.js';
import {createGaze,stepGaze} from './gaze.js';
import {createFaceDriver} from './face.js';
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

const state=JSON.parse(localStorage.getItem('n0.human')||'null')||{base:'female',cut:'ponytail',type:'wavy',beard:'clean',wind:0,gravity:1,wet:0,view:'portrait'};
const env=createEnvironment({seed:3,wind:{dir:[1,0,-.35],speed:0,gust:.6,turbulence:.35}});
let H,F=null,Fb=null,hid,groom,beard,sim,B,Bb,hair=null,face,gaze,deform,physio,headFrame,hi,lastShape=-1;
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),1800);};

/* ---------------- hair material: Kajiya-Kay diffuse + Marschner-style R (white, shifted to the root), TRT (tinted, shifted to the tip, sparkly),
   TT transmission when backlit, root occlusion. Ribbons are expanded on the GPU to face the camera and taper to the tip. ---------------- */
const hairMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,
  uniforms:{uVerts:{value:mobile?24:46},uL1:{value:new THREE.Vector3()},uC1:{value:new THREE.Color()},uL2:{value:new THREE.Vector3()},uC2:{value:new THREE.Color()},uAmb:{value:new THREE.Color('#3a3328')},uWet:{value:0},uW:{value:1}},
  vertexShader:`uniform float uVerts;uniform float uWet;attribute vec3 aTan;attribute float aSide;attribute float aT;attribute vec3 aCol;attribute float aW;varying vec3 vT;varying vec3 vP;varying float vt;varying vec3 vCol;varying float vId;uniform float uW;
  void main(){vec3 V=normalize(cameraPosition-position);vec3 T=normalize(aTan+1e-6);vec3 S=normalize(cross(T,V)+1e-6);// Expand each simulated lock into a stable cross-section of individual fibres.
    float id=float(gl_InstanceID);
    float seed=fract(float(gl_VertexID/int(uVerts))*.75487766+id*.618034);
    float phase=seed*6.283185;
    float stray=step(.94,seed);
    vec3 axis=normalize(cross(T,vec3(.35,.2,.91))+1e-6);
    vec3 binormal=cross(T,axis);
    float angle=phase+(.56+stray*1.3)*sin(aT*8.+phase);
    float spread=(.00035+.0027*fract(seed*13.17))*(1.-uWet*.55);
    spread+=stray*.009*sin(aT*3.14159);
    vec3 p=position+(axis*cos(angle)+binormal*sin(angle))*spread;
    // Keep the root attached. Loose fibres stray gradually away from the lock.
    p=mix(position,p,smoothstep(0.,.038,aT));
    float taper=smoothstep(.018,.20,aT)*(.95-.65*smoothstep(.56,1.,aT));
    float w=aW*(.035+taper)*mix(.78,1.2,seed)*(1.-stray*.55);
    p+=S*aSide*w;
    vT=T;vP=p;vt=aT;vCol=aCol*(.52+seed*.85);vId=seed;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform vec3 uL1;uniform vec3 uC1;uniform vec3 uL2;uniform vec3 uC2;uniform vec3 uAmb;uniform float uWet;varying vec3 vT;varying vec3 vP;varying float vt;varying vec3 vCol;varying float vId;
  float spec(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(max(0.,sqrt(max(0.,1.-d*d))),e);}
  vec3 lite(vec3 T,vec3 V,vec3 L,vec3 C,vec3 col){vec3 H=normalize(L+V);vec3 N=normalize(cross(cross(T,V),T));
    float d=sqrt(max(0.,1.-dot(T,L)*dot(T,L)));float wrap=clamp(dot(N,L)*.5+.5,0.,1.);
    vec3 T1=normalize(T+N*(-.08)),T2=normalize(T+N*(.12));float g=mix(1.,3.,uWet);
    vec3 R=vec3(1.,.87,.7)*spec(T1,H,mix(140.,360.,uWet))*.22*g;vec3 TRT=col*spec(T2,H,30.)*.2*(.5+vId);vec3 TT=col*col*pow(max(0.,dot(-L,V)),6.)*.6;
    return C*(col*d*wrap*.38+R+TRT)+C*TT;}
  void main(){vec3 T=normalize(vT),V=normalize(cameraPosition-vP);vec3 col=vCol*mix(.42,1.,smoothstep(0.,.35,vt))*mix(1.,.55,uWet);
    vec3 c=lite(T,V,normalize(uL1),uC1,col)+lite(T,V,normalize(uL2),uC2,col)+uAmb*col*mix(.35,1.,vt);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});

function buildHairGeometry(K,m){
  const g=new THREE.InstancedBufferGeometry(),nv=K*m*2;
  const pos=new Float32Array(nv*3),tan=new Float32Array(nv*3),side=new Float32Array(nv),tt=new Float32Array(nv),col=new Float32Array(nv*3),w=new Float32Array(nv);
  for(let s=0;s<K;s++)for(let k=0;k<m;k++)for(let q=0;q<2;q++){const v=(s*m+k)*2+q;side[v]=q?1:-1;tt[v]=k/(m-1);}
  const ix=new Uint32Array(K*(m-1)*6);let o=0;for(let s=0;s<K;s++)for(let k=0;k<m-1;k++){const a=(s*m+k)*2;ix[o++]=a;ix[o++]=a+1;ix[o++]=a+2;ix[o++]=a+1;ix[o++]=a+3;ix[o++]=a+2;}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aTan',new THREE.BufferAttribute(tan,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSide',new THREE.BufferAttribute(side,1));g.setAttribute('aT',new THREE.BufferAttribute(tt,1));g.setAttribute('aCol',new THREE.BufferAttribute(col,3));g.setAttribute('aW',new THREE.BufferAttribute(w,1));
  g.setIndex(new THREE.BufferAttribute(ix,1));const mat=m===6?hairMat.clone():hairMat;
  if(m===6)mat.uniforms={...hairMat.uniforms,uVerts:{value:12}};
  const mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=2;
  g.instanceCount=m===6?3:mobile?6:9;
  return mesh;
}
/* per-follicle colour: pigment, natural variation, grey selection, slightly lighter sun-bleached tips. Static until the identity changes. */
function paint(mesh,F,id,m,map,pig){const c=mesh.geometry.getAttribute('aCol').array,w=mesh.geometry.getAttribute('aW').array,b0=pigmentRGB(pig.eu,pig.pheo),lum=b0[0]*.3+b0[1]*.59+b0[2]*.11,base=b0.map(x=>(lum+(x-lum)*.5)*.9);
  for(let s=0;s<map.length;s++){const i=map[s],v=F.trait[i*4+1],grey=F.trait[i*4+2]<pig.grey;const cc=grey?[.62,.6,.56]:base.map(x=>x*(.8+.4*v));const th=(F.kind==='beard'?.00032:(mobile?.00057:.00031))*v*(.28+.72*F.edge[i]);
    for(let k=0;k<m;k++){const tip=k/(m-1);for(let q=0;q<2;q++){const o=(s*m+k)*2+q;for(let ch=0;ch<3;ch++)c[o*3+ch]=cc[ch]*(1+tip*.12);w[o]=th;}}}
  mesh.geometry.getAttribute('aCol').needsUpdate=true;mesh.geometry.getAttribute('aW').needsUpdate=true;}

/* ---------------- groom setup on the current body ---------------- */
const M=12,RENDER_M=mobile?M:2*M-1,GUIDES=mobile?72:128,FOLL=mobile?1300:2600,BEARD_N=mobile?700:1400;
const Mh=new THREE.Matrix4(),hp=new THREE.Vector3(),hq=new THREE.Quaternion(),hs=new THREE.Vector3(),T={p:[0,0,0],q:[0,0,0,1]};
function headT(){Mh.multiplyMatrices(H.bones[hi].matrixWorld,H.skeleton.boneInverses[hi]);Mh.decompose(hp,hq,hs);T.p[0]=hp.x;T.p[1]=hp.y;T.p[2]=hp.z;T.q[0]=hq.x;T.q[1]=hq.y;T.q[2]=hq.z;T.q[3]=hq.w;return T;}
function guideList(){const out=[];for(let i=0;i<GUIDES;i++){const rest=new Float32Array(M*3),r=restCurve(F,i,hid,groom,M,rest);out.push({rest,pinned:r.pinned,length:r.length});}return out;}
function setupHair(){
  const g=H.body.geometry,pos=g.attributes.position.array,ref={pos,idx:g.index.array};headFrame=headFrameOf(pos);
  hid=defaultHairIdentity({seed:H.S.seed||4,type:state.type,eu:state.base==='male'?7.3:6.3,pheo:state.base==='male'?.35:.48,grey:0,temple:state.base==='male'?.55:.2,recession:state.base==='male'?.12:0});
  F=buildFollicles(ref,headFrame,hid,'scalp',FOLL);Fb=state.base==='male'?buildFollicles(ref,headFrame,hid,'beard',BEARD_N):null;
  const saved=state.groom&&state.groom.n===F.N?deserializeGroom(state.groom):null;
  groom=saved||createGroom(hid,F,{length:.05});if(!saved)applyCut(groom,F,hid,HAIRCUTS[state.cut]||HAIRCUTS.bun);
  beard=Fb?createGroom(hid,Fb,{length:0}):null;if(beard)applyCut(beard,Fb,hid,BEARDS[state.beard]||BEARDS.stubble);
  sim=createStrandSim(M,{simMin:.05});setGuides(sim,guideList(),headT());
  const gi=[...Array(GUIDES).keys()];B=bindFollowers(F,gi,FOLL);Bb=Fb?bindFollowers(Fb,[...Array(Math.min(48,Fb.N)).keys()],BEARD_N):null;
  if(hair){scene.remove(hair.mesh);hair.mesh.geometry.dispose();if(hair.bm){scene.remove(hair.bm);hair.bm.geometry.dispose();hair.bm.material.dispose();}}
  hair={mesh:buildHairGeometry(B.n,RENDER_M),smooth:mobile?null:new Float32Array(B.n*RENDER_M*3),out:new Float32Array(B.n*M*3),roots:new Float32Array(B.n*3),map:new Int32Array(B.n)};scene.add(hair.mesh);
  if(Fb){hair.bm=buildHairGeometry(Bb.n,6);hair.bout=new Float32Array(Bb.n*6*3);hair.broots=new Float32Array(Bb.n*3);hair.bmap=new Int32Array(Bb.n);scene.add(hair.bm);
    /* beard guides are kinematic (short); its own tiny sim keeps the code path shared */
    hair.bsim=createStrandSim(6,{simMin:1});const bl=[];for(let i=0;i<Math.min(48,Fb.N);i++){const rest=new Float32Array(18),r=restCurve(Fb,i,hid,beard,6,rest);bl.push({rest,pinned:r.pinned,length:r.length});}setGuides(hair.bsim,bl,headT());}
  hair.painted=false;lastShape=H.measure.version;scalpTint();
}
function scalpTint(){
  // Match the visible root density to the actual cut around the temples.
  const {hc,R}=headFrame,g=H.body.geometry,z=g.attributes.skinZone,P=g.attributes.position;
  if(z){
    for(let i=0;i<P.count;i++){
      const u=[P.getX(i)-hc[0],P.getY(i)-hc[1],P.getZ(i)-hc[2]];
      const density=u[1]<-.12?0:scalpField(u,hid,R).d;
      z.setW(i,density);
    }
    z.needsUpdate=true;
  }
  let m=0;for(let i=0;i<F.N;i++)m+=Math.min(1,groom.lengths[i]/.01);m/=F.N;const U=H.portrait.uniforms;U.uScalp.value=m;const c=pigmentRGB(hid.pigment.eu,hid.pigment.pheo);U.uScalpCol.value.setRGB(c[0]*.5,c[1]*.5,c[2]*.5);}
function refreshGuides(){scalpTint();setGuides(sim,guideList(),headT());hair.painted=false;save();}
const v3=[0,0,0];
function xf(T,x,y,z,o,i){const q=T.q,ix=q[3]*x+q[1]*z-q[2]*y,iy=q[3]*y+q[2]*x-q[0]*z,iz=q[3]*z+q[0]*y-q[1]*x,iw=-q[0]*x-q[1]*y-q[2]*z;
  o[i]=ix*q[3]+iw*-q[0]+iy*-q[2]-iz*-q[1]+T.p[0];o[i+1]=iy*q[3]+iw*-q[1]+iz*-q[0]-ix*-q[2]+T.p[1];o[i+2]=iz*q[3]+iw*-q[2]+ix*-q[1]-iy*-q[0]+T.p[2];}
// Subdivide the simulated polyline without increasing constraint count.
function smoothLocks(src,dst,n){
  for(let j=0;j<n;j++)for(let k=0;k<M;k++){
    const i=(j*M+k)*3,o=(j*(M*2-1)+2*k)*3;
    for(let c=0;c<3;c++){
      const a=i+c;
      dst[o+c]=src[a];
      if(k<M-1)dst[o+3+c]=(9*(src[a]+src[a+3])-src[k?a-3:a]-src[k<M-2?a+6:a+3])/16;
    }
  }
}
function drawRibbons(mesh,out,n,m){const P=mesh.geometry.getAttribute('position'),Tn=mesh.geometry.getAttribute('aTan'),pa=P.array,ta=Tn.array;
  for(let s=0;s<n;s++)for(let k=0;k<m;k++){const i=(s*m+k)*3,a=(s*m+Math.max(0,k-1))*3,b=(s*m+Math.min(m-1,k+1))*3,v=(s*m+k)*6;
    const tx=out[b]-out[a],ty=out[b+1]-out[a+1],tz=out[b+2]-out[a+2];pa[v]=pa[v+3]=out[i];pa[v+1]=pa[v+4]=out[i+1];pa[v+2]=pa[v+5]=out[i+2];ta[v]=ta[v+3]=tx;ta[v+1]=ta[v+4]=ty;ta[v+2]=ta[v+5]=tz;}
  P.needsUpdate=Tn.needsUpdate=true;mesh.geometry.setDrawRange(0,n*(m-1)*6);}
const hcW=[0,0,0];
function colliders(){const hc=headFrame.hc;xf(T,hc[0],hc[1],hc[2],hcW,0);const w=n=>{const b=H.bones.find(x=>x.name===n);b.getWorldPosition(tv);return [tv.x,tv.y,tv.z];};
  const n2=w('neck02'),cl=w('clavicle.L'),cr=w('clavicle.R'),s3=w('spine03'),sl=w('shoulder01.L'),sr=w('shoulder01.R');
  return {spheres:[[hcW[0],hcW[1],hcW[2],headFrame.R*1.0],[n2[0],n2[1],n2[2],.058]],
    capsules:[[sl[0],sl[1]-.01,sl[2]-.01,sr[0],sr[1]-.01,sr[2]-.01,.07],[cl[0],cl[1]-.05,cl[2]-.03,cr[0],cr[1]-.05,cr[2]-.03,.09],[s3[0]-.08,s3[1],s3[2]-.02,s3[0]+.08,s3[1],s3[2]-.02,.13]]};}
const tv=new THREE.Vector3(),grav=[0,-9.81,0];let hairMs=0;
function stepHair(dt){if(!hair)return;const t0=performance.now();headT();
  grav[1]=-9.81*state.gravity;groom.wet=state.wet;
  stepStrands(sim,T,colliders(),dt,{wind:(x,y,z,o)=>env.sampleWind(x,y,z,env.t,o),gravity:grav,wet:state.wet});
  for(let i=0;i<B.n;i++)xf(T,F.ref[i*3],F.ref[i*3+1],F.ref[i*3+2],hair.roots,i*3);
  const ty=HAIR_TYPES[hid.type],n=followerPoints(sim,B,F,groom.lengths,hair.roots,hair.out,M,{type:ty,clump:.35,wet:state.wet,head:[hcW[0],hcW[1],hcW[2],headFrame.R*.985],thick:hair.map});
  if(!hair.painted)paint(hair.mesh,F,hid,RENDER_M,hair.map.subarray(0,n),hid.pigment);if(hair.smooth)smoothLocks(hair.out,hair.smooth,n);
  drawRibbons(hair.mesh,hair.smooth||hair.out,n,RENDER_M);
  if(hair.bm){stepStrands(hair.bsim,T,{},dt,{});for(let i=0;i<Bb.n;i++)xf(T,Fb.ref[i*3],Fb.ref[i*3+1],Fb.ref[i*3+2],hair.broots,i*3);
    const nb=followerPoints(hair.bsim,Bb,Fb,beard.lengths,hair.broots,hair.bout,6,{type:HAIR_TYPES.curly,clump:.1,thick:hair.bmap});if(!hair.painted)paint(hair.bm,Fb,hid,6,hair.bmap.subarray(0,nb),{eu:hid.pigment.eu*.9,pheo:hid.pigment.pheo+.3,grey:0});drawRibbons(hair.bm,hair.bout,nb,6);}
  hair.painted=true;hairMs=hairMs*.9+(performance.now()-t0)*.1;}

/* ---------------- living stance: contrapposto with weight on the right leg, relaxed arms, breathing from physiology, slow postural sway.
   All angles in anatomical degrees through joints.js (clamped to joint limits). Sway frequencies are those of quiet standing (~0.1-0.4 Hz). ---------------- */
let t=0,shift=0,shiftT=8;
function stance(dt,gz){t+=dt;if(window.__nostance)return;const br=physio.breath,bp=(br-.5)*2;
  shiftT-=dt;if(shiftT<0){shiftT=7+Math.random()*9;shift=shift>.5?0:1;}stance.w=(stance.w??0)+((shift?-1:1)*.0-(stance.w??0))*0;
  const ws=stance.ws=(stance.ws??0)+((shift?1:-1)-(stance.ws??0))*Math.min(1,dt*.6); /* weight side, eased over ~2 s */
  const sw=Math.sin(t*.47)*.6+Math.sin(t*.23+1)*.4,sf=Math.sin(t*.31+2);
  const load=ws>0?'R':'L',free=load==='R'?'L':'R',a=Math.abs(ws);
  const P={};
  P['hip.'+load]={flex:-2,abd:-3*a,rot:0};P['hip.'+free]={flex:10*a,abd:5*a,rot:-8*a};P['knee.'+load]={flex:2};P['knee.'+free]={flex:19*a};
  P['ankle.'+load]={dorsi:1,evert:2*a};P['ankle.'+free]={dorsi:-5*a,evert:-2};
  P.spine={flex:2+bp*1.1+sf*.4,lat:-ws*3.2+sw*.5,rot:ws*2.5+sw*.6};
  const yaw=gz?gz.head.yaw*57.3:0,pitch=gz?gz.head.pitch*57.3:0;
  P.neck={flex:6-pitch*.6+bp*.3,lat:ws*2.2,rot:-yaw*.6};P.head={flex:-pitch*.4-2,lat:ws*1.6+sw*.4,rot:-yaw*.4};
  for(const s of ['L','R']){const k=s==='L'?1:-1;P['shoulder.'+s]={flex:4+sw*.6*k,abd:window.__abd??-19,rot:8};P['clavicle.'+s]={elev:bp*1.2-4,protract:2};P['elbow.'+s]={flex:(window.__el??8)+bp*.6+(s===load?2:0)};P['forearm.'+s]={pron:window.__pron??62};P['wrist.'+s]={flex:window.__wf??5,dev:window.__wd??0};}
  for(const k of (window.__only||null)?Object.keys(P):[])if(!window.__only.includes(k.split('.')[0]))delete P[k];
  anatomicalPose(H,P);
  /* lightly curled fingers (relaxed hand): each phalanx a few degrees more than the one before, thumb less. Rest-world X, sign checked on the render. */
  for(const s of ['L','R'])for(let f=1;f<=5;f++)for(let j=1;j<=3;j++){const c=(f===1?.06:.1+f*.012)*(j===1?1:j===2?1.5:1.1)*(window.__curl??1);H.setBoneEuler(`finger${f}-${j}.${s}`,c*(window.__cs??1),0,0);}
  /* pelvis: drop on the free side, shift over the support foot (root bone, rest-world radians) */
  if(!window.__only)H.setBoneEuler('root',0,ws*.05,-ws*.06);
}

/* ---------------- boot ---------------- */
async function boot(){
  H=await createHuman({THREE,onTex:()=>{}});hi=H.bones.findIndex(b=>b.name==='head');
  const S=H.S;H.setBase(state.base);S.ident=state.base==='male'?'Strong':'Defined';S.identK=.58;S.asym=.22;S.race={african:.23,asian:.30,caucasian:.47};S.tone=.56;S.age=.46;S.iris=1.11;S.seed=4;
  S.hair={style:'none',color:'#2a1a10'};S.brows={style:'eyebrow007',color:state.base==='male'?'#1c140e':'#2a1a10'};S.skin=state.base==='male'?'#a9785c':'#b98b70';S.eye='#4a2c18';
  S.top={style:'polo',color:'#97351d'};S.bottom={style:'trousers',color:'#2b2a26'};S.suit={style:'none',color:'#ffffff'};S.shoes={style:H.lib&&H.lib.shoes?'shoes05':'none',color:'#1a1a1a'};S.pose='A-pose';
  await H.apply();await H.outfit();H.setTier(mobile?'High':'Cinematic');scene.add(H.root);H.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  // Fit in bind pose, settle against the initial stance, then follow the skeleton.
  const wardrobe=createWear({THREE,H,bump:()=>{}});
  S.wear={on:true,crewNeck:true,ease:'Fitted',fabric:{preset:'jersey',color:'#a6341b',relief:.32,sheen:.12}};
  physio=createPhysiology(3);
  try{stance(0,null);H.root.updateMatrixWorld(true);await wardrobe.fitNow();}catch(error){
    console.warn('Falling back to fitted top',error);
    S.wear.on=false;wardrobe.refresh();
  }
  createStrands({THREE,H,bump:()=>{}}).refresh();
  gaze=createGaze(5);face=createFaceDriver({H});face.setAU('AU25',.18);face.setAU('AU12',.06);
  try{deform=createDeformer({THREE,H});H.root.traverse(o=>{if(o.isSkinnedMesh&&o!==H.body&&o.material&&!o.material.isShaderMaterial)deform.patch(o.material);});}catch(e){console.warn('deformer',e);}
  H.root.updateMatrixWorld(true);setupHair();ui();setView(state.view,true);$('#load').classList.add('off');loop();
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
  hairMat.uniforms.uL1.value.copy(key.position).sub(h).normalize();hairMat.uniforms.uC1.value.copy(key.color).multiplyScalar(1.15);hairMat.uniforms.uL2.value.copy(rim.position).sub(h).normalize();hairMat.uniforms.uC2.value.copy(rim.color).multiplyScalar(.9);hairMat.uniforms.uWet.value=state.wet;}

/* ---------------- frame loop ---------------- */
let last=performance.now(),fps=60,frameMs=0;const eL=new THREE.Vector3(),eR=new THREE.Vector3(),hf=new THREE.Vector3();
function loop(){requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;const f0=now;
  env.step(dt);env.wind.speed=state.wind;stepPhysiology(physio,dt,{speed:0,temperature:env.temperature});
  H.bones.find(b=>b.name==='eye.L').getWorldPosition(eL);H.bones.find(b=>b.name==='eye.R').getWorldPosition(eR);
  H.bones[hi].getWorldDirection(hf);
  const gz=stepGaze(gaze,dt,{target:[camera.position.x,camera.position.y,camera.position.z],eyeL:[eL.x,eL.y,eL.z],eyeR:[eR.x,eR.y,eR.z],headFwd:[0,0,1],luminance:180,exertion:physio.exertion});
  const p0=performance.now();stance(dt,gz);const p1=performance.now();face.update(dt,gz,physio);const p2=performance.now();H.root.updateMatrixWorld(true);const p3=performance.now();
  if(H.measure.version!==lastShape)setupHair();
  if(deform)deform.update(dt);const p4=performance.now();stepHair(dt);lights();const p5=performance.now();
  if(camAnim){camAnim.k=Math.min(1,camAnim.k+dt*2.2);const e=1-Math.pow(1-camAnim.k,3);camera.position.lerpVectors(camAnim.from,camAnim.to,e);controls.target.lerpVectors(camAnim.tf,camAnim.tt,e);if(camAnim.k>=1)camAnim=null;}
  controls.update();renderer.render(scene,camera);const p6=performance.now();const P=window.__prof||(window.__prof={});for(const [k,v] of [['stance',p1-p0],['face',p2-p1],['mw',p3-p2],['deform',p4-p3],['hair',p5-p4],['render',p6-p5]])P[k]=(P[k]||v)*.9+v*.1;frameMs=frameMs*.9+(performance.now()-f0)*.1;fps=fps*.95+(1/Math.max(dt,1e-3))*.05;
  if((t*4|0)!==(stats.k|0)){stats.k=t*4;$('#stats').textContent=`${fps.toFixed(0)} fps · frame ${frameMs.toFixed(1)} ms · hair ${hairMs.toFixed(1)} ms · ${sim.n} guides · ${B.n} strands · breath ${physio.breathRate.toFixed(0)}/min`;}}
const stats={k:0};
function size(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?34:24;camera.updateProjectionMatrix();}
addEventListener('resize',size);size();

/* ---------------- UI: every control drives the runtime ---------------- */
function save(){try{state.groom=groom?serializeGroom(groom):null;localStorage.setItem('n0.human',JSON.stringify(state));}catch(e){}}
function chips(el,items,cur,on){el.innerHTML='';for(const [k,l] of items){const b=document.createElement('button');b.textContent=l;b.dataset.k=k;b.className=k===cur?'on':'';b.onclick=()=>{el.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));on(k);};el.appendChild(b);}}
function ui(){
  chips($('#cuts'),Object.entries(HAIRCUTS).map(([k,v])=>[k,v.label]),state.cut,k=>{state.cut=k;applyCut(groom,F,hid,HAIRCUTS[k]);refreshGuides();toast(HAIRCUTS[k].label+' · same hairline, same hair');});
  chips($('#types'),Object.keys(HAIR_TYPES).map(k=>[k,k[0].toUpperCase()+k.slice(1)]),state.type,k=>{state.type=k;hid.type=k;refreshGuides();});
  chips($('#base'),[['female','Female'],['male','Male']],state.base,async k=>{state.base=k;state.groom=null;state.cut=k==='male'?'crew':'bun';/* not save(): it re-serialises the live groom, so the new body reloaded the old (long) length field while the chip said Crew cut */try{localStorage.setItem('n0.human',JSON.stringify(state));}catch(e){}location.reload();});
  $('#beardRow').style.display=state.base==='male'?'':'none';
  chips($('#beards'),Object.entries(BEARDS).map(([k,v])=>[k,v.label]),state.beard,k=>{state.beard=k;if(beard){applyCut(beard,Fb,hid,BEARDS[k]);hair.painted=false;save();}});
  $('#grow').onclick=()=>{grow(groom,F,hid,30);if(beard)grow(beard,Fb,hid,30);refreshGuides();toast('+30 days of growth');};
  const sl=(id,k,f=v=>v)=>{const e=$(id);e.value=state[k];e.oninput=()=>{state[k]=f(+e.value);save();};};
  sl('#wind','wind');sl('#grav','gravity');sl('#wet','wet');
  $$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
  $('#flex').onclick=()=>{if(!deform)return;const on=!$('#flex').classList.contains('on');$('#flex').classList.toggle('on',on);deform.setActivation('biceps',on?1:0);deform.setActivation('pectoral',on?.6:0);};
  $('#panelT').onclick=()=>$('#panel').classList.toggle('min');
}
boot().catch(e=>{console.error(e);$('#load').textContent='Could not load the character: '+e.message;});
window.__hx={camera,controls,get H(){return H;},get sim(){return sim;},get groom(){return groom;},state,env};
