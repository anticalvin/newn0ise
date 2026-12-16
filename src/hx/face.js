/* FACS-style facial action layer over the 16 expression morph targets the MakeHuman asset ships (human.json expr).
   Action units are inspired by FACS (Ekman and Friesen); the asset has no sided mouth targets, so mouth AUs are bilateral (their L and R values are averaged),
   while brow and lid AUs are fully sided. Each AU side is a critically damped spring, so expressions blend instead of snapping. Morph contributions are summed,
   antagonists (brow up versus down, lid open versus closed) cancel, and results are clamped to 0..1. Breathing adds a subtle mouth opening under exertion and a
   small nose compression (approximating nostril flare: there is no dedicated flare target). Blink and lid following come from gaze.js. */

import {simpleControlsFromAU} from './riglogic-face.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* AU -> [[morph (with {s} for side), weight], ...]; sided:true when the morphs are per side */
export const AUS={
  AU1:{label:'Inner brow raiser',sided:true,m:[['eyebrows-{s}-inner-up',1]]},
  AU2:{label:'Outer brow raiser',sided:true,m:[['eyebrows-{s}-up',1]]},
  AU4:{label:'Brow lowerer',sided:true,m:[['eyebrows-{s}-down',1]]},
  AU5:{label:'Upper lid raiser',sided:true,m:[['eye-{s}-opened-up',1]]},
  AU6:{label:'Cheek raiser',sided:true,m:[['eye-{s}-closure',.22],['mouth-elevation',.25]]},
  AU9:{label:'Nose wrinkler',m:[['nose-compression',1],['mouth-elevation',.2]]},
  AU10:{label:'Upper lip raiser',m:[['mouth-elevation',.7]]},
  AU12:{label:'Lip corner puller',m:[['mouth-corner-puller',1]]},
  AU15:{label:'Lip corner depressor',m:[['mouth-depression',1]]},
  AU18:{label:'Lip pucker',m:[['mouth-pursing',1]]},
  AU25:{label:'Lips part',m:[['mouth-open',.25]]},
  AU26:{label:'Jaw drop',m:[['mouth-open',1]]},
  AU43:{label:'Eyes closed',sided:true,m:[['eye-{s}-closure',1]]}
};
export const MORPHS=['eye-left-closure','eye-right-closure','eyebrows-left-up','eyebrows-right-up','eyebrows-left-down','eyebrows-right-down','eyebrows-left-inner-up','eyebrows-right-inner-up','mouth-open','mouth-corner-puller','mouth-depression','mouth-pursing','mouth-elevation','nose-compression','eye-left-opened-up','eye-right-opened-up'];
export const PRESETS={
  neutral:{},smile:{AU6:.6,AU12:1,AU25:.2},grin:{AU6:.9,AU12:1,AU25:.5,AU26:.2},frown:{AU4:.8,AU15:.7},surprise:{AU1:1,AU2:1,AU5:.8,AU26:.7},
  fear:{AU1:.8,AU2:.5,AU4:.5,AU5:1,AU25:.6},anger:{AU4:1,AU5:.5,AU9:.3,AU15:.2},disgust:{AU9:1,AU10:.7,AU15:.4},sad:{AU1:.9,AU4:.4,AU15:.7},
  smirk:{AU12:.4,AU2:{L:.6,R:0},AU6:{L:.4,R:0}},kiss:{AU18:1},squint:{AU6:.5,AU4:.4},sleepy:{AU43:.55,AU1:.2}
};
const sideName={L:'left',R:'right'};
/* relaxed resting lid: the upper lid covers the top of the iris (a wide-open stare reads as startled) */
const REST_LID=.08;

export function createFaceState(){const s={};for(const k in AUS)s[k]={L:{x:0,v:0,t:0},R:{x:0,v:0,t:0}};return s;}
export function setAU(st,id,v,side){const a=st[id];if(!a)return;v=clamp(+v||0,0,1);if(side==='L'||side==='R')a[side].t=v;else{a.L.t=v;a.R.t=v;}}
/* critically damped spring, sub-stepped for stability at any frame rate */
export function stepFace(st,dt,w=18){const n=Math.max(1,Math.ceil(dt*w/0.5));const h=Math.min(dt,.25)/n;
  for(let i=0;i<n;i++)for(const k in st)for(const s of ['L','R']){const c=st[k][s];c.v+=(w*w*(c.t-c.x)-2*w*c.v)*h;c.x+=c.v*h;}}
/* morph weights from AU state, gaze (blink, lid) and physiology (exertion 0..1, breath 0..1 inhale) */
export function morphWeights(st,gz=null,ph=null){const w=Object.fromEntries(MORPHS.map(m=>[m,0]));
  for(const [id,a] of Object.entries(AUS))for(const [m,k] of a.m){if(a.sided&&m.includes('{s}'))for(const s of ['L','R'])w[m.replace('{s}',sideName[s])]+=k*Math.max(0,st[id][s].x);
    else w[m]+=k*Math.max(0,a.sided?Math.max(st[id].L.x,st[id].R.x):(st[id].L.x+st[id].R.x)/2);}
  if(gz){for(const s of ['left','right']){w[`eye-${s}-closure`]=Math.max(w[`eye-${s}-closure`],gz.blink||0)+Math.max(0,gz.lid||0)+REST_LID*(1-Math.min(1,gz.blink||0));w[`eye-${s}-opened-up`]+=Math.max(0,-(gz.lid||0));}}
  if(ph){const e=clamp(ph.exertion||0,0,1),b=clamp(ph.breath??.5,0,1);w['mouth-open']+=Math.max(0,e-.45)*.55*b;w['nose-compression']+=.1*e*b;}
  /* antagonists cancel */
  for(const s of ['left','right']){const up=w[`eyebrows-${s}-up`],dn=w[`eyebrows-${s}-down`];w[`eyebrows-${s}-up`]=Math.max(0,up-dn);w[`eyebrows-${s}-down`]=Math.max(0,dn-up);
    const c=w[`eye-${s}-closure`],o=w[`eye-${s}-opened-up`];w[`eye-${s}-opened-up`]=Math.max(0,o-c);}
  for(const m in w)w[m]=clamp(w[m],0,1);return w;}

/* live driver for a createHuman() instance. Call update() after any H.pose() in the frame: it writes H.S.expr, calls H.expr(), and turns the eye bones.
   head yaw and pitch (from gaze) are exposed; applyHead() distributes them over neck01..03 and head if the caller wants it. */
/* opts.rigBridge: optional createRigFaceBridge() result. When it is ready, the mapped morphs (smile, blink, brows, jaw) come from the RigLogic rig instead of
   the AU maths; any failure or a missing rig leaves the AU weights untouched (the default and the fallback). */
export function createFaceDriver({H,rigBridge=null}){
  const st=createFaceState();let last={eyeL:{yaw:0,pitch:0},eyeR:{yaw:0,pitch:0},head:{yaw:0,pitch:0}},saved=null;
  const api={state:st,AUS,PRESETS,weights:null,rigBridge,rigSource:false,
    setAU:(id,v,side)=>setAU(st,id,v,side),
    preset(name,amount=1){const p=PRESETS[name];if(!p)return false;for(const k in AUS)setAU(st,k,0);for(const [k,v] of Object.entries(p)){if(typeof v==='object'){setAU(st,k,v.L*amount,'L');setAU(st,k,v.R*amount,'R');}else setAU(st,k,v*amount);}return true;},
    update(dt,gz=null,ph=null){if(!saved)saved={...H.S.expr};stepFace(st,dt);const w=morphWeights(st,gz,ph);
      const rw=api.rigBridge&&api.rigBridge.ready?api.rigBridge.evaluate(simpleControlsFromAU(st,gz)):null;if(rw)for(const m in rw)w[m]=rw[m];api.rigSource=!!rw;api.weights=w;
      const ex={};for(const [k,v] of Object.entries(w))if(v>.001)ex[k]=+v.toFixed(4);H.S.expr=ex;H.expr&&H.expr();
      if(gz){last=gz;/* eye bones: rest-world Euler, yaw about +Y (toward +X, the character's left), pitch up = -X */
        H.setBoneEuler('eye.L',-gz.eyeL.pitch,gz.eyeL.yaw,0);H.setBoneEuler('eye.R',-gz.eyeR.pitch,gz.eyeR.yaw,0);}
      return w;},
    get head(){return last.head||{yaw:0,pitch:0};},
    applyHead(yaw=api.head.yaw,pitch=api.head.pitch){const sh=[['neck01',.2],['neck02',.2],['neck03',.2],['head',.4]];for(const [b,k] of sh)H.setBoneEuler(b,-pitch*k,yaw*k,0);},
    /* restore the look's own expression (the driver overwrote S.expr) */
    release(){if(saved){H.S.expr=saved;H.expr&&H.expr();saved=null;}for(const k in AUS)setAU(st,k,0);}
  };
  return api;
}
