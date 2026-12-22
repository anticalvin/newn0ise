/* Anatomical joint semantics for the canonical n0ise skeleton (src/human.js).
   H.setBoneEuler(bone,x,y,z) takes an Euler XYZ in REST-WORLD axes, relative to the parent's posed frame (local = Lr * Rr^-1 * q * Rr).
   The character faces +Z, its left is +X, up is +Y. Signs below were derived from the shipped POSES (Walk, Run, Sit, T-pose, Power) and the rotation math:
     hip flexion (thigh forward) = -X, knee flexion = +X, shoulder flexion (arm forward) = -X, elbow flexion (forearm forward) = -X,
     abduction of the left limbs = +Z (right limbs mirror Y and Z), spine/neck flexion (forward) = +X, trunk rotation to the left = +Y, ankle dorsiflexion = -X.
   Axial rotation (twist) is about the bone's own rest axis (H.frames().Yax), not a world axis. Forearm pronation is distributed over lowerarm01, lowerarm02 and wrist;
   spine and neck DOFs are distributed over their segments. Limits are typical adult active ranges in degrees (approximate, game use, not clinical). Values count from the rig's A-pose rest, not from arms-at-sides, so shoulder adduction reaches -60 (the arms come all the way down). */

/* elbow.bend is the true hinge: square to the forearm, so 90 is a right angle whatever the arm is doing (flex, the older DOF, turns about world X and never closes the arm fully). shoulder.rot aims it. */
const D=Math.PI/180;
/* each DOF: axis 'x'|'y'|'z'|'twist', sign (mirrored by side for y, z and twist when mirror is true), [min,max] in degrees */
const L=(bone,dofs,extra={})=>({bone,dofs,...extra});
export const JOINTS={
  shoulder:L('upperarm01',{flex:{axis:'x',sign:-1,lim:[-50,170]},abd:{axis:'z',sign:1,mirror:true,lim:[-60,170]},rot:{axis:'twist',sign:1,mirror:true,lim:[-95,90]}},{sided:true,twist:[['upperarm01',.4],['upperarm02',.6]]}),
  clavicle:L('clavicle',{elev:{axis:'z',sign:1,mirror:true,lim:[-10,40]},protract:{axis:'y',sign:-1,mirror:true,lim:[-15,25]}},{sided:true}),
  elbow:L('lowerarm01',{flex:{axis:'x',sign:-1,lim:[0,150]},bend:{axis:'hinge',sign:1,lim:[0,150]}},{sided:true}),
  forearm:L(null,{pron:{axis:'twist',sign:1,mirror:true,lim:[-80,85]}},{sided:true,chain:[['lowerarm01',.25],['lowerarm02',.35],['wrist',.4]]}),
  wrist:L('wrist',{flex:{axis:'z',sign:-1,mirror:true,lim:[-70,80]},dev:{axis:'x',sign:1,lim:[-20,35]}},{sided:true}),
  hip:L('upperleg01',{flex:{axis:'x',sign:-1,lim:[-20,125]},abd:{axis:'z',sign:1,mirror:true,lim:[-25,45]},rot:{axis:'twist',sign:1,mirror:true,lim:[-40,45]}},{sided:true,twist:[['upperleg01',.5],['upperleg02',.5]]}),
  knee:L('lowerleg01',{flex:{axis:'x',sign:1,lim:[0,140]}},{sided:true}),
  ankle:L('foot',{dorsi:{axis:'x',sign:-1,lim:[-50,20]},evert:{axis:'z',sign:1,mirror:true,lim:[-35,20]}},{sided:true}),
  spine:L(null,{flex:{axis:'x',sign:1,lim:[-30,80]},lat:{axis:'z',sign:-1,lim:[-35,35]},rot:{axis:'y',sign:1,lim:[-40,40]}},{chain:[['spine05',.15],['spine04',.2],['spine03',.25],['spine02',.2],['spine01',.2]]}),
  neck:L(null,{flex:{axis:'x',sign:1,lim:[-60,50]},lat:{axis:'z',sign:-1,lim:[-40,40]},rot:{axis:'y',sign:1,lim:[-70,70]}},{chain:[['neck01',.35],['neck02',.35],['neck03',.3]]}),
  head:L('head',{flex:{axis:'x',sign:1,lim:[-20,25]},lat:{axis:'z',sign:-1,lim:[-10,10]},rot:{axis:'y',sign:1,lim:[-15,15]}})
};

export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* parse 'elbow.L' -> {def,side} */
export function jointOf(key){const [n,side]=key.split('.');const def=JOINTS[n];if(!def)return null;if(def.sided&&side!=='L'&&side!=='R')return null;return {name:n,def,side:def.sided?side:null};}
/* clamp named DOF values (degrees) to the joint's limits; unknown DOFs are dropped */
export function clampDofs(key,v){const j=jointOf(key);if(!j)return {};const o={};for(const k in v)if(j.def.dofs[k])o[k]=clamp(+v[k]||0,...j.def.dofs[k].lim);return o;}
/* clamp an Euler (radians, rest-world axes) for the joint whose bone this is, by reading it back through the DOF table (x,y,z DOFs only; twist is left alone) */
export function clampEuler(key,e){const j=jointOf(key);if(!j)return e.slice();const s=j.side==='R'?-1:1,o=e.slice();const ix={x:0,y:1,z:2};
  for(const d of Object.values(j.def.dofs)){if(d.axis==='twist'||d.axis==='hinge')continue;const sg=d.sign*(d.mirror?s:1),i=ix[d.axis];o[i]=sg*clamp(o[i]*sg/D,...d.lim)*D;}return o;}

/* ---- tiny quaternion helpers ([x,y,z,w]) so this module runs in node without three ---- */
export const qAxis=(ax,a)=>{const l=Math.hypot(ax[0],ax[1],ax[2])||1,s=Math.sin(a/2)/l;return [ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(a/2)];};
export const qMul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export function qFromEuler(x,y,z){/* XYZ order, same as THREE.Euler 'XYZ' */return qMul(qMul(qAxis([1,0,0],x),qAxis([0,1,0],y)),qAxis([0,0,1],z));}
export function eulerFromQ(q){const [x,y,z,w]=q,m11=1-2*(y*y+z*z),m12=2*(x*y-z*w),m13=2*(x*z+y*w),m22=1-2*(x*x+z*z),m23=2*(y*z-x*w),m32=2*(y*z+x*w),m33=1-2*(x*x+y*y);
  const ey=Math.asin(clamp(m13,-1,1));return Math.abs(m13)<.9999999?[Math.atan2(-m23,m33),ey,Math.atan2(-m12,m11)]:[Math.atan2(m32,m22),ey,0];}
export const qAngle=q=>2*Math.acos(clamp(Math.abs(q[3]),0,1));

/* rotation for one bone from DOF values (degrees, already clamped, already scaled by the chain share): swing (x,z world axes) after twist about the rest bone axis,
   with y-axis DOFs folded into the Euler. Returns an Euler XYZ in rest-world axes. */
export function boneRotation(def,side,vals,share=1,restAxis=[0,1,0]){
  const s=side==='R'?-1:1,e=[0,0,0];let tw=0,hg=0;const ix={x:0,y:1,z:2};
  for(const [k,d] of Object.entries(def.dofs)){const v=(vals[k]||0)*share*D*d.sign*(d.mirror?s:1);if(d.axis==='twist')tw+=v;else if(d.axis==='hinge')hg+=v;else e[ix[d.axis]]+=v;}
  let q=qFromEuler(e[0],e[1],e[2]);if(tw)q=qMul(q,qAxis(restAxis,tw));if(hg)q=qMul(q,qAxis([restAxis[1],-restAxis[0],0],hg));return eulerFromQ(q);
}
/* the bones a joint touches with their share of the motion; shares of a chain sum to 1. def.twist spreads only the axial turn along the limb, as skin and muscle do, so a turned arm is not wrung at the shoulder */
export function jointBones(key){const j=jointOf(key);if(!j)return [];const sfx=j.side?'.'+j.side:'';return j.def.chain?j.def.chain.map(([b,w])=>[b+sfx,w]):[[j.def.bone+sfx,1]];}

/* apply anatomical values: anatomicalPose(H,{'elbow.L':{flex:90},'forearm.L':{pron:60},'spine':{rot:20}}). Values are clamped to the limits.
   A bone driven by two entries (e.g. lowerarm01 by elbow and forearm) composes both. Returns the clamped values actually applied. */
export function anatomicalPose(H,spec){
  const fr=H.frames?H.frames():null,idx=n=>H.bones.findIndex(b=>b.name===n),per=new Map(),applied={};
  for(const [key,raw] of Object.entries(spec)){const j=jointOf(key);if(!j)continue;const v=clampDofs(key,raw);applied[key]=v;
    const tw=j.def.twist,parts=tw?tw.map(([b,w],k)=>[b+'.'+j.side,1,Object.fromEntries(Object.entries(v).map(([d,x])=>[d,j.def.dofs[d].axis==='twist'?x*w:k?0:x]))]):jointBones(key);
    for(const [bone,w,own] of parts){const i=idx(bone);if(i<0)continue;const ax=fr&&fr.Yax&&fr.Yax[i]?[fr.Yax[i].x,fr.Yax[i].y,fr.Yax[i].z]:[0,1,0];
      const q=qFromEuler(...boneRotation(j.def,j.side,own||v,w,ax));per.set(bone,per.has(bone)?qMul(per.get(bone),q):q);}}
  for(const [bone,q] of per){const e=eulerFromQ(q);H.setBoneEuler(bone,e[0],e[1],e[2]);}
  return applied;
}
/* UI description: one entry per joint key with its DOFs and limits */
export function describe(){const out=[];for(const [n,d] of Object.entries(JOINTS))for(const side of d.sided?['L','R']:[null]){const key=side?n+'.'+side:n;
  out.push({key,label:(side?(side==='L'?'Left ':'Right '):'')+n,dofs:Object.entries(d.dofs).map(([k,x])=>({id:k,min:x.lim[0],max:x.lim[1],axis:x.axis}))});}return out;}
