/* Muscle-driven and joint-corrective skin deformation (runtime approximation, not a finite-element muscle simulation).
   Everything happens in BIND space before skinning (the body is bound with an identity bind matrix, so bind space = the rest mesh's space), in the vertex shader:
   - Muscles: each group is a capsule between two bone landmarks with its belly offset toward the side it sits on (biceps front, triceps back ...).
     Displacement along the bind normal = amplitude x activation x (0.4 + 0.6 x the identity's muscle macro) x belly profile along the axis x radial falloff.
     Contraction shifts the belly toward the origin (shortening), so a flexed biceps bunches up toward the shoulder.
   - Joint correctives (pose-space): for elbows, knees, shoulders, hips, wrists, ankles and the neck the bend angle and bend direction are measured every frame from
     the skinning matrices; vertices near the joint on the flexion side are pushed out (compressed flesh), the extensor side is pushed out a little less
     (compensates the volume loss of linear blend skinning). Zero at the rest pose.
   Activation: manual per group plus, when auto is on, derived from joint angles (elbow flexion -> biceps, knee flexion -> quadriceps, ...), critically damped.
   The JS function displacement() mirrors the shader exactly and is used by the node tests. */

export const MAX_M=24,MAX_J=14;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const D=Math.PI/180;

/* muscle groups. a/b: [bone, 'h'|'t', lerp] landmark specs (h = bone head, t = bone tail = child head); off: belly offset direction in bind axes (x mirrored per side),
   r radius (m), amp max displacement (m), peak: belly position along the axis 0..1 */
export const MUSCLES=[
  {id:'biceps',label:'Biceps',sided:1,a:['upperarm01'],b:['lowerarm01'],off:[0,0,1],r:.045,amp:.011,peak:.6},
  {id:'triceps',label:'Triceps',sided:1,a:['upperarm01'],b:['lowerarm01'],off:[0,0,-1],r:.045,amp:.008,peak:.45},
  {id:'deltoid',label:'Deltoid',sided:1,a:['shoulder01'],b:['upperarm01','lowerarm01',.4],off:[1,.35,0],r:.055,amp:.008,peak:.35},
  {id:'pectoral',label:'Pectoral',sided:1,a:['spine01','spine02',.5,[0,0,.06]],b:['upperarm01'],off:[0,0,1],r:.08,amp:.008,peak:.45},
  {id:'trapezius',label:'Trapezius',sided:1,a:['neck01'],b:['shoulder01'],off:[0,.5,-.7],r:.06,amp:.007,peak:.45},
  {id:'latissimus',label:'Latissimus',sided:1,a:['spine04','spine04',0,[.06,0,-.06]],b:['upperarm01'],off:[.4,0,-.9],r:.08,amp:.006,peak:.5},
  {id:'forearm',label:'Forearm',sided:1,a:['lowerarm01'],b:['wrist'],off:[0,0,0],r:.04,amp:.005,peak:.3},
  {id:'abdominals',label:'Abdominals',sided:0,a:['spine05','spine05',0,[0,0,.08]],b:['spine02','spine02',0,[0,0,.08]],off:[0,0,1],r:.09,amp:.006,peak:.5},
  {id:'gluteal',label:'Gluteal',sided:1,a:['pelvis'],b:['upperleg01','lowerleg01',.2],off:[0,0,-1],r:.09,amp:.01,peak:.45},
  {id:'quadriceps',label:'Quadriceps',sided:1,a:['upperleg01'],b:['lowerleg01'],off:[0,0,1],r:.07,amp:.01,peak:.6},
  {id:'hamstrings',label:'Hamstrings',sided:1,a:['upperleg01'],b:['lowerleg01'],off:[0,0,-1],r:.065,amp:.008,peak:.55},
  {id:'calf',label:'Calf',sided:1,a:['lowerleg01'],b:['foot'],off:[0,0,-1],r:.05,amp:.009,peak:.3}
];
/* joints for correctives and angle measurement: child bone, parent reference bone, radius of influence, kIn (flexion side), kOut (extensor side), m per radian */
export const JOINT_CORR=[
  {id:'elbow',sided:1,bone:'lowerarm01',ref:'upperarm02',r:.06,kIn:.012,kOut:.006},
  {id:'knee',sided:1,bone:'lowerleg01',ref:'upperleg02',r:.08,kIn:.014,kOut:.006},
  {id:'shoulder',sided:1,bone:'upperarm01',ref:'shoulder01',r:.08,kIn:.01,kOut:.006},
  {id:'hip',sided:1,bone:'upperleg01',ref:'pelvis',r:.1,kIn:.012,kOut:.006},
  {id:'wrist',sided:1,bone:'wrist',ref:'lowerarm02',r:.035,kIn:.004,kOut:.002},
  {id:'ankle',sided:1,bone:'foot',ref:'lowerleg02',r:.05,kIn:.005,kOut:.002},
  {id:'neck',sided:0,bone:'neck01',ref:'spine01',r:.07,kIn:.006,kOut:.003},
  {id:'spine',sided:0,bone:'spine02',tip:'spine01',ref:'spine05',r:.12,kIn:.004,kOut:.002}
];

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
/* belly profile along the axis with its peak moved toward the origin by contraction */
export function profile(t,peak,act){const p=clamp(peak-act*.12,.15,.85);if(t<0||t>1)return 0;const u=t<p?t/p*.5:.5+(t-p)/(1-p)*.5;return Math.sin(Math.PI*u);}
/* displacement (m, along the bind normal) of bind-space point p for packed muscles M and joints J (same packing as the shader uniforms):
   M[i]={A,B,O (offset vector, already scaled), r, amp (already x activation x macro), peak, act}; J[i]={C,d (child dir),b (bend dir),angle,r,kIn,kOut} */
export function displacement(p,M,J){let s=0;
  for(const m of M){if(m.amp<=0)continue;const ab=sub(m.B,m.A),l2=dot(ab,ab)||1e-9,t=dot(sub(p,m.A),ab)/l2,tc=clamp(t,0,1);
    const axis=[m.A[0]+ab[0]*tc+m.O[0],m.A[1]+ab[1]*tc+m.O[1],m.A[2]+ab[2]*tc+m.O[2]],dist=len(sub(p,axis));
    s+=m.amp*profile(t,m.peak,m.act)*(1-smooth(m.r*.5,m.r*1.6,dist));}
  for(const j of J){if(j.angle<=1e-4)continue;const q=sub(p,j.C),dist=len(q);if(dist>=j.r)continue;const w=1-smooth(0,j.r,dist),side=dot(nrm(q),j.b);
    s+=j.angle*w*(side>0?j.kIn*side:j.kOut*(-side));}
  return s;}

const GLSL_DECL=`
#define HX_M ${MAX_M}
#define HX_J ${MAX_J}
uniform vec4 hxMA[HX_M];uniform vec4 hxMB[HX_M];uniform vec4 hxMO[HX_M];uniform vec4 hxJC[HX_J];uniform vec4 hxJB[HX_J];uniform vec4 hxJK[HX_J];uniform float hxOn;
float hxProfile(float t,float peak){if(t<0.0||t>1.0)return 0.0;float u=t<peak?t/peak*0.5:0.5+(t-peak)/(1.0-peak)*0.5;return sin(3.14159265*u);}
float hxDisp(vec3 p){float s=0.0;
  for(int i=0;i<HX_M;i++){float amp=hxMO[i].w;if(amp<=0.0)continue;vec3 A=hxMA[i].xyz,B=hxMB[i].xyz,ab=B-A;float t=dot(p-A,ab)/max(dot(ab,ab),1e-9);
    vec3 ax=A+ab*clamp(t,0.0,1.0)+hxMO[i].xyz;float r=hxMA[i].w;s+=amp*hxProfile(t,hxMB[i].w)*(1.0-smoothstep(r*0.5,r*1.6,length(p-ax)));}
  for(int j=0;j<HX_J;j++){float ang=hxJK[j].x;if(ang<=1e-4)continue;vec3 q=p-hxJC[j].xyz;float d=length(q),r=hxJC[j].w;if(d>=r)continue;
    float w=1.0-smoothstep(0.0,r,d),side=dot(q/max(d,1e-6),hxJB[j].xyz);s+=ang*w*(side>0.0?hxJK[j].y*side:hxJK[j].z*(-side));}
  return s*hxOn;}
`;
const GLSL_BODY=`
transformed+=normalize(normal)*hxDisp(position);
`;

export function createDeformer({THREE,H}){
  const V=THREE.Vector3,M4=THREE.Matrix4,bi=n=>H.bones.findIndex(b=>b.name===n);
  const U={hxMA:{value:Array.from({length:MAX_M},()=>new THREE.Vector4())},hxMB:{value:Array.from({length:MAX_M},()=>new THREE.Vector4())},hxMO:{value:Array.from({length:MAX_M},()=>new THREE.Vector4())},
    hxJC:{value:Array.from({length:MAX_J},()=>new THREE.Vector4())},hxJB:{value:Array.from({length:MAX_J},()=>new THREE.Vector4())},hxJK:{value:Array.from({length:MAX_J},()=>new THREE.Vector4())},hxOn:{value:1}};
  const muscles=[],joints=[];
  for(const d of MUSCLES)for(const s of d.sided?['L','R']:[null])muscles.push({id:d.id+(s?'.'+s:''),label:(s?(s==='L'?'Left ':'Right '):'')+d.label.toLowerCase(),side:s,def:d,manual:0,auto:0,activation:0,vel:0,A:[0,0,0],B:[0,0,0],O:[0,0,0]});
  for(const d of JOINT_CORR)for(const s of d.sided?['L','R']:[null])joints.push({id:d.id+(s?'.'+s:''),side:s,def:d,angle:0,C:[0,0,0],d:[0,1,0],b:[0,0,1],dirW:[0,0,0]});
  /* bind-space bone heads from the inverse bind matrices; tails = first child head */
  const m4=new M4(),v=new V();let ver=-1;
  const head=n=>{const i=bi(n);if(i<0)return null;m4.copy(H.skeleton.boneInverses[i]).invert();v.setFromMatrixPosition(m4);return [v.x,v.y,v.z];};
  const nm=(n,s)=>n.includes('spine')||n.includes('neck')||n==='head'||n==='root'?n:n+'.'+s;
  function land(spec,s){const [b1,b2,t=0,off=[0,0,0]]=spec;const a=head(nm(b1,s||'L')),b=b2?head(nm(b2,s||'L')):a;if(!a||!b)return null;const sx=s==='R'?-1:1;
    return [a[0]+(b[0]-a[0])*t+off[0]*sx,a[1]+(b[1]-a[1])*t+off[1],a[2]+(b[2]-a[2])*t+off[2]];}
  function rebuild(){ver=H.measure?H.measure.version:0;
    muscles.forEach((m,i)=>{const d=m.def,A=land(d.a,m.side),B=land(d.b,m.side);if(!A||!B){m.ok=false;return;}m.ok=true;m.A=A;m.B=B;const sx=m.side==='R'?-1:1,o=nrm([d.off[0]*sx,d.off[1],d.off[2]]),k=len(d.off)?d.r*.55:0;m.O=[o[0]*k,o[1]*k,o[2]*k];
      U.hxMA.value[i].set(A[0],A[1],A[2],d.r);U.hxMB.value[i].set(B[0],B[1],B[2],d.peak);});
    joints.forEach((j,i)=>{const c=head(nm(j.def.bone,j.side)),r=head(nm(j.def.ref,j.side));if(!c||!r){j.ok=false;return;}j.ok=true;j.C=c;
      /* rest direction of the child bone: toward its first child's head */
      const ci=bi(nm(j.def.bone,j.side)),kid=j.def.tip?H.bones[bi(j.def.tip)]:H.bones[ci].children.find(x=>x.isBone&&!/breast/.test(x.name));const t=kid?head(kid.name):null;j.d=t?nrm(sub(t,c)):nrm(sub(c,r));
      U.hxJC.value[i].set(c[0],c[1],c[2],j.def.r);});}
  /* bend of each joint: rotation of child relative to its reference, from skinning matrices (bind -> world), compared with rest (identity) */
  const Mc=new M4(),Mp=new M4(),Rl=new M4(),dv=new V();
  function measure(){for(const j of joints){if(!j.ok)continue;const ci=bi(nm(j.def.bone,j.side)),pi=bi(nm(j.def.ref,j.side));
    Mc.multiplyMatrices(H.bones[ci].matrixWorld,H.skeleton.boneInverses[ci]);Mp.multiplyMatrices(H.bones[pi].matrixWorld,H.skeleton.boneInverses[pi]);Rl.copy(Mp).invert().multiply(Mc);
    dv.set(j.d[0],j.d[1],j.d[2]).transformDirection(Rl);const dd=[dv.x,dv.y,dv.z],c=clamp(dot(dd,j.d),-1,1);j.angle=Math.acos(c);j.dirW=dd;
    const perp=sub(dd,j.d.map(x=>x*c));j.b=len(perp)>1e-5?nrm(perp):[0,0,1];}}
  const J=id=>joints.find(j=>j.id===id)||{angle:0,dirW:[0,0,0],d:[0,1,0]};
  /* auto activation from joint angles (documented mapping, deliberately simple) */
  function autoAct(m){const s=m.side?'.'+m.side:'',el=J('elbow'+s),sh=J('shoulder'+s),kn=J('knee'+s),hp=J('hip'+s),wr=J('wrist'+s),an=J('ankle'+s),dz=o=>o.dirW[2]-o.d[2];
    switch(m.def.id){
      case 'biceps':return smooth(15*D,110*D,el.angle);
      case 'forearm':return clamp(.5*smooth(30*D,120*D,el.angle)+.6*smooth(10*D,60*D,wr.angle),0,1);
      case 'deltoid':return smooth(20*D,90*D,sh.angle);
      case 'trapezius':return .8*smooth(70*D,150*D,sh.angle);
      case 'pectoral':return .8*smooth(.15,.8,dz(sh));
      case 'latissimus':return .7*smooth(.1,.6,-dz(sh));
      case 'triceps':return .5*smooth(.1,.6,-dz(sh));
      case 'abdominals':{const sp=J('spine');return .5*smooth(.1,.5,dz(sp));}
      case 'gluteal':return clamp(.8*smooth(.1,.5,-dz(hp))+.3*smooth(30*D,90*D,kn.angle),0,1);
      case 'quadriceps':return .8*smooth(20*D,100*D,kn.angle);
      case 'hamstrings':return clamp(.4*smooth(10*D,70*D,kn.angle)+.3*smooth(.3,.8,dz(hp)),0,1);
      case 'calf':return .9*smooth(.05,.4,an.d[1]-an.dirW[1]);
    }return 0;}
  const patched=new Set();
  const api={muscles,joints,auto:true,enabled:true,correctives:true,strength:1,uniforms:U,
    setActivation(id,v){const m=muscles.filter(x=>x.id===id||x.def.id===id);for(const x of m)x.manual=clamp(+v||0,0,1);return m.length;},
    update(dt=1/60){const t0=globalThis.performance?performance.now():0;if((H.measure?H.measure.version:0)!==ver)rebuild();H.root&&H.root.updateMatrixWorld(true);measure();
      const macro=clamp(H.S&&H.S.muscle!=null?H.S.muscle:.5,0,1),scale=(.4+.6*macro)*api.strength;dt=Math.min(Math.max(dt,0),.1);
      muscles.forEach((m,i)=>{m.auto=api.auto?autoAct(m):0;const tgt=clamp(m.manual+m.auto,0,1),w=tgt>m.activation?14:7;m.vel+=(w*w*(tgt-m.activation)-2*w*m.vel)*dt;m.activation=clamp(m.activation+m.vel*dt,0,1);
        const amp=m.ok?m.def.amp*m.activation*scale:0;
        /* contraction moves the belly peak toward the origin; the shader reads the shifted peak from hxMB.w */
        U.hxMB.value[i].w=clamp(m.def.peak-m.activation*.12,.15,.85);U.hxMO.value[i].set(m.O[0],m.O[1],m.O[2],amp);});
      joints.forEach((j,i)=>{U.hxJB.value[i].set(j.b[0],j.b[1],j.b[2],0);U.hxJK.value[i].set(api.correctives&&j.ok?j.angle:0,j.def.kIn,j.def.kOut,0);});
      U.hxOn.value=api.enabled?1:0;api.lastMs=globalThis.performance?performance.now()-t0:0;return api;},
    patch(mat){if(!mat||patched.has(mat))return;patched.add(mat);const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
      mat.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);Object.assign(sh.uniforms,U);
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+GLSL_DECL).replace('#include <begin_vertex>','#include <begin_vertex>\n'+GLSL_BODY);};
      mat.customProgramCacheKey=function(){return (prevKey?prevKey.call(this):'')+'|hxdeform1';};mat.needsUpdate=true;},
    /* JS evaluation of the current state at a bind-space point (debug, tests in a browser) */
    displacementAt(p){return displacement(p,muscles.filter(m=>m.ok).map((m,i)=>({A:m.A,B:m.B,O:m.O,r:m.def.r,amp:U.hxMO.value[muscles.indexOf(m)].w,peak:m.def.peak,act:m.activation})),
      joints.filter(j=>j.ok&&api.correctives).map(j=>({C:j.C,b:j.b,angle:j.angle,r:j.def.r,kIn:j.def.kIn,kOut:j.def.kOut})))*(api.enabled?1:0);},
    stats(){return {muscles:muscles.length,active:muscles.filter(m=>m.activation>.05).length,joints:joints.length,bent:joints.filter(j=>j.angle>5*D).length,ms:api.lastMs||0,
      angles:Object.fromEntries(joints.map(j=>[j.id,+(j.angle/D).toFixed(1)])),activation:Object.fromEntries(muscles.map(m=>[m.id,+m.activation.toFixed(3)]))};},
    dispose(){U.hxOn.value=0;}
  };
  rebuild();api.patch(H.body.material);return api;
}
