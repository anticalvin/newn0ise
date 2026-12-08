// Deterministic node tests for the HUMAN motor and face layer: joints, gaze, face, deform math. Run: node tools/hx-test-motor.mjs
import assert from 'node:assert/strict';
import {JOINTS,clampDofs,clampEuler,jointBones,anatomicalPose,boneRotation,qFromEuler,eulerFromQ,qMul,qAxis,qAngle,describe} from '../src/hx/joints.js';
import {createGaze,stepGaze,mainSequenceMs,moonSpencer} from '../src/hx/gaze.js';
import {createFaceState,setAU,stepFace,morphWeights,PRESETS,createFaceDriver} from '../src/hx/face.js';
import {displacement,profile,MUSCLES,JOINT_CORR} from '../src/hx/deform.js';
let ok=0;const t=(n,f)=>{try{f();console.log('  ok  ',n);ok++;}catch(e){console.log('  FAIL',n,'→',e.message);process.exitCode=1;}};
const D=Math.PI/180,near=(a,b,e=1e-6)=>Math.abs(a-b)<e;

t('joints: DOF values clamp to anatomical limits, unknown DOFs drop, sides are required', ()=>{
  assert.deepEqual(clampDofs('elbow.L',{flex:200,spin:5}),{flex:150});assert.deepEqual(clampDofs('knee.R',{flex:-30}),{flex:0});
  assert.deepEqual(clampDofs('elbow',{flex:10}),{});assert.equal(clampDofs('spine',{rot:90}).rot,40);
  const e=clampEuler('knee.L',[3,0,0]);assert.ok(near(e[0],140*D),'knee x '+e[0]);const e2=clampEuler('elbow.R',[1,0,0]);assert.ok(near(e2[0],0),'elbow cannot hyperextend');});

t('joints: Euler <-> quaternion round trip and boneRotation matches the shipped pose conventions', ()=>{
  for(const e of [[.3,-.2,.5],[1.2,.4,-.9],[-.5,.1,.05]]){const r=eulerFromQ(qFromEuler(...e));e.forEach((x,i)=>assert.ok(near(x,r[i],1e-9)));}
  /* hip flexion 30 deg is -X like the Walk pose's forward leg; right-side abduction mirrors Z */
  assert.ok(near(boneRotation(JOINTS.hip,'L',{flex:30})[0],-30*D,1e-9));assert.ok(near(boneRotation(JOINTS.knee,'L',{flex:90})[0],90*D,1e-9));
  assert.ok(near(boneRotation(JOINTS.hip,'R',{abd:20})[2],-20*D,1e-9));assert.ok(near(boneRotation(JOINTS.hip,'L',{abd:20})[2],20*D,1e-9));});

t('joints: forearm twist and spine shares sum to the requested motion', ()=>{
  for(const k of ['forearm.L','spine','neck']){const s=jointBones(k).reduce((a,[,w])=>a+w,0);assert.ok(near(s,1,1e-9),k+' shares '+s);}
  /* chained twist about one axis composes to the total */
  let q=[0,0,0,1];for(const [,w] of jointBones('forearm.L'))q=qMul(q,qFromEuler(...boneRotation(JOINTS.forearm,'L',{pron:80},w,[0,-1,0])));
  assert.ok(near(qAngle(q),80*D,1e-6),'total '+qAngle(q)/D);
  /* anatomicalPose against a mock H: clamps, composes two entries on one bone, calls setBoneEuler once per bone */
  const calls={},bones=['lowerarm01.L','lowerarm02.L','wrist.L','spine05','spine04','spine03','spine02','spine01'].map(name=>({name}));
  const H={bones,setBoneEuler:(b,x,y,z)=>{calls[b]=(calls[b]||0)+1;}};
  const ap=anatomicalPose(H,{'elbow.L':{flex:400},'forearm.L':{pron:30},'spine':{rot:10}});assert.equal(ap['elbow.L'].flex,150);assert.equal(calls['lowerarm01.L'],1);assert.equal(calls['spine03'],1);
  assert.ok(describe().length>15);});

const runGaze=(seed,secs,opt)=>{const g=createGaze(seed);const o=[];for(let i=0;i<secs*60;i++)o.push(stepGaze(g,1/60,typeof opt==='function'?opt(i/60):opt));return {g,o};};
t('gaze: deterministic per seed, blink rate ~15/min at rest and higher with exertion', ()=>{
  const a=runGaze(7,20,{target:[.3,1.6,1.5]}),b=runGaze(7,20,{target:[.3,1.6,1.5]});assert.deepEqual(a.o.at(-1),b.o.at(-1));
  const rest=runGaze(3,60,{target:[0,1.6,2]}).g.blinks,ex=runGaze(3,60,{target:[0,1.6,2],exertion:1}).g.blinks;
  assert.ok(rest>=8&&rest<=26,'rest blinks/min '+rest);assert.ok(ex>rest,'exertion '+ex+' vs '+rest);});

t('gaze: saccades follow the main sequence, near targets converge the eyes, head takes large angles', ()=>{
  const {g}=runGaze(5,6,tt=>({target:tt<2?[0,1.6,2]:tt<4?[1.2,1.6,2]:[-.8,1.9,2]}));const big=g.log.filter(s=>s.amp>3);assert.ok(big.length>=2,'saccades '+big.length);
  for(const s of big)assert.ok(near(s.dur*1000,mainSequenceMs(s.amp),1e-6)&&s.dur*1000>21);
  const v=d=>Math.abs(runGaze(2,2,{target:[0,1.6,.08+d],eyeL:[.032,1.6,.08],eyeR:[-.032,1.6,.08]}).o.at(-1).vergence);assert.ok(v(.25)>v(2)*3,'vergence near '+v(.25)+' far '+v(2));
  const far=runGaze(2,3,{target:[2,1.6,.5]}).o.at(-1);assert.ok(far.head.yaw>20*D,'head yaw '+far.head.yaw/D);assert.ok(Math.abs(far.eyeL.yaw)<=40*D+1e-9);});

t('gaze: pupil is smaller in bright light (Moon–Spencer) and constricts faster than it dilates', ()=>{
  assert.ok(moonSpencer(10000)<moonSpencer(.1));const br=runGaze(1,3,{luminance:5000}).o.at(-1).pupilMm,dk=runGaze(1,3,{luminance:.05}).o.at(-1).pupilMm;assert.ok(br<3.5&&dk>5.5,br+' '+dk);
  const g=createGaze(1);for(let i=0;i<300;i++)stepGaze(g,1/60,{luminance:.05});const d0=g.pupil;for(let i=0;i<18;i++)stepGaze(g,1/60,{luminance:5000});const con=d0-g.pupil;
  const h=createGaze(1);for(let i=0;i<300;i++)stepGaze(h,1/60,{luminance:5000});const c0=h.pupil;for(let i=0;i<18;i++)stepGaze(h,1/60,{luminance:.05});const dil=h.pupil-c0;assert.ok(con>dil*2,'constrict '+con+' dilate '+dil);});

t('face: AU springs settle without overshoot, antagonists cancel, weights stay in 0..1', ()=>{
  const st=createFaceState();setAU(st,'AU12',1);setAU(st,'AU26',1);let mx=0;for(let i=0;i<120;i++){stepFace(st,1/60);mx=Math.max(mx,st.AU12.L.x);}
  assert.ok(near(st.AU12.L.x,1,1e-3)&&mx<=1.0005,'settle '+st.AU12.L.x+' max '+mx);
  setAU(st,'AU2',1,'L');setAU(st,'AU4',.4,'L');setAU(st,'AU25',1);for(let i=0;i<120;i++)stepFace(st,1/60);
  const w=morphWeights(st,{blink:1,lid:.3},{exertion:1,breath:1});for(const v of Object.values(w))assert.ok(v>=0&&v<=1);
  assert.ok(near(w['eyebrows-left-up'],.6,1e-2)&&w['eyebrows-left-down']===0);assert.equal(w['eyebrows-right-up'],0);assert.equal(w['eye-left-closure'],1);
  /* a large frame step stays stable */const s2=createFaceState();setAU(s2,'AU1',1);stepFace(s2,.25);assert.ok(isFinite(s2.AU1.L.x)&&s2.AU1.L.x<=1.05);
  const exprs=[];const H={S:{expr:{a:1}},expr:()=>exprs.push(1),setBoneEuler:()=>{}};const f=createFaceDriver({H});assert.ok(f.preset('smile'));for(let i=0;i<60;i++)f.update(1/60);
  assert.ok(H.S.expr['mouth-corner-puller']>.9);f.release();assert.deepEqual(H.S.expr,{a:1});assert.ok(Object.keys(PRESETS).length>=10);});

const mus=(act,amp=.01)=>[{A:[0,0,0],B:[0,-.3,0],O:[0,0,.025],r:.045,amp:amp*act,peak:.6,act}];
t('deform: zero activation and straight joints give zero displacement; activation increases the bulge', ()=>{
  const p=[0,-.17,.05];assert.equal(displacement(p,mus(0),[]),0);
  const jz=[{C:[0,-.3,0],b:[0,0,1],angle:0,r:.06,kIn:.012,kOut:.006}];assert.equal(displacement([0,-.3,.04],[],jz),0);
  const a=displacement(p,mus(.3),[]),b=displacement(p,mus(1),[]);assert.ok(b>a&&a>0,a+' '+b);assert.ok(b<=.0101);
  /* the belly side bulges more than the opposite side */assert.ok(displacement([0,-.17,.05],mus(1),[])>displacement([0,-.17,-.05],mus(1),[])*1.5);
  /* contraction moves the peak toward the origin */assert.ok(profile(.45,.6,1)>profile(.45,.6,0));
  const jb=[{...jz[0],angle:1.2}];assert.ok(displacement([0,-.3,.03],[],jb)>displacement([0,-.3,-.03],[],jb));assert.equal(displacement([0,0,.5],[],jb),0);
  assert.ok(MUSCLES.length>=12&&JOINT_CORR.length>=7);});

console.log('hx-motor: '+ok+' ok');
