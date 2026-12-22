/* Motion on the character you are editing, so its own hair and clothes react: springy blends between poses, and looping performances in place.
   Everything is joint values in degrees through the same anatomical solver as the pose library (joints.js). Feet stay on the floor by measuring the soles, not by fixed heights.
   Order per frame: begin() puts the base pose or the performance on the bones, the living layer adds breath and balance, end() blends from whatever was on screen. */
import {NORMAL} from './poses.js';

const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/* closed curve through evenly spaced keys (degrees over one stride), Catmull-Rom */
const loop=(k,p)=>{const n=k.length,x=((p%1)+1)%1*n,i=Math.floor(x),u=x-i,a=k[(i+n-1)%n],b=k[i%n],c=k[(i+1)%n],d=k[(i+2)%n];return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));};
/* sagittal gait curves, percent of stride from heel strike: 0 12 25 37 50 62 75 87 (shape after published normal gait data, rounded) */
const WALK={hip:[27,22,11,0,-10,-1,22,30],knee:[4,17,11,5,8,38,60,24],ankle:[1,-6,4,9,5,-17,-2,2]},RUN={hip:[34,26,8,-10,-19,2,42,50],knee:[16,36,28,16,22,82,108,58],ankle:[4,14,18,2,-24,-18,-4,4]};
const spec=(j,root,hand,extra={})=>({j,root,hand,...extra});
function gait(c,p,o){
  const L=p,R=p+.5,sw=sin(TAU*p),j={};
  for(const [s,q,m] of [['L',L,1],['R',R,-1]]){
    j['hip.'+s]={flex:loop(c.hip,q)*o.stride+(o.hip0||0),abd:(o.abd??-2)+1.5*sin(TAU*q+.6),rot:-6};j['knee.'+s]={flex:Math.max(0,loop(c.knee,q))};j['ankle.'+s]={dorsi:loop(c.ankle,q),evert:0};
    const a=cos(TAU*(q+.5)-.25);j['shoulder.'+s]={flex:(o.arm0??-10)+a*o.arm,abd:-25+(o.elbow>40?5:0)+2*sin(TAU*q),rot:o.elbow>40?14:6};j['elbow.'+s]={flex:0,bend:o.elbow+Math.max(-6,a*o.elbowSwing)};j['forearm.'+s]={pron:22};j['wrist.'+s]={flex:3+3*sin(TAU*q-.8),dev:0};j['clavicle.'+s]={elev:-4,protract:a*4};}
  const tw=cos(TAU*p);
  j.spine={flex:o.lean*.6+1.2*cos(TAU*2*p),lat:o.sway*sin(TAU*p+.35),rot:-tw*o.twist*1.7};j.neck={flex:2-o.lean*.4,lat:-o.sway*.5*sin(TAU*p+.35),rot:tw*o.twist*.55};j.head={flex:-3,lat:0,rot:tw*o.twist*.25};
  return spec(j,[o.lean*.0085,tw*o.twist*.0175,-o.sway*.012*sin(TAU*p+.35)],o.hand,{lift:o.air?o.air*Math.max(0,sin(TAU*(2*p-.32))):0});
}
const B=()=>structuredClone(NORMAL.j);
export const MOTIONS={
  Walk:t=>gait(WALK,t*.92,{stride:1,arm:21,elbow:16,elbowSwing:9,lean:2,twist:5,sway:2.4,hand:'relaxed'}),
  Runway:t=>gait(WALK,t*.84,{stride:1.06,arm:17,arm0:-15,elbow:12,elbowSwing:6,lean:-2.5,twist:10,sway:6.5,abd:-7.5,hand:'grace'}),
  Run:t=>gait(RUN,t*1.38,{stride:1,arm:42,arm0:-6,elbow:88,elbowSwing:12,lean:9,twist:7,sway:1.5,air:.075,hand:'grip'}),
  Spin:t=>{const j=B(),k=ss(0,.8,t),w=sin(t*2.1);j['shoulder.L']={flex:4,abd:16*k-20+3*w,rot:0};j['shoulder.R']={flex:4,abd:16*k-20-3*w,rot:0};j['elbow.L']={flex:0,bend:18};j['elbow.R']={flex:0,bend:18};j['hip.R']={flex:6,abd:-3,rot:-4};j['knee.R']={flex:12};j['ankle.R']={dorsi:-12};j['ankle.L']={dorsi:-12};j['knee.L']={flex:3};
    const T=t-.4+.4*Math.exp(-Math.max(0,t)*2.5);return spec(j,[0,T*3.7,.012*w],'grace');},
  Dance:t=>{const j=B(),b=t*1.85,p=sin(TAU*b/2),q=sin(TAU*b/4),bob=.5-.5*cos(TAU*b),sw=sin(TAU*b/2+.5);
    for(const [s,m] of [['L',1],['R',-1]]){const u=Math.max(0,p*m);j['hip.'+s]={flex:14+bob*9+u*13,abd:7-p*m*7,rot:-13};j['knee.'+s]={flex:24+bob*17+u*24};j['ankle.'+s]={dorsi:9+bob*7-u*22,evert:0};
      const lift=.5+.5*sin(TAU*b/8+(m>0?0:Math.PI));j['shoulder.'+s]={flex:22+16*lift+9*sin(TAU*b/2+m),abd:-12+70*lift,rot:-30*lift+18};j['elbow.'+s]={flex:0,bend:66+20*sin(TAU*b/2+m*.8)};j['forearm.'+s]={pron:10};j['wrist.'+s]={flex:-8+15*sin(TAU*b+m),dev:0};j['clavicle.'+s]={elev:4+10*lift+4*p*m,protract:5*p*m};}
    j.spine={flex:4+4*bob,lat:-11*sw,rot:10*q};j.neck={flex:4*sin(TAU*b-.6),lat:7*sw,rot:-9*q};j.head={flex:5*sin(TAU*b-1.1),lat:4*sw,rot:-4*q};return spec(j,[.02,.16*q,.1*sw],'soft');},
  Jump:t=>{const c=2.3,u=(t%c)/c,dip=ss(.05,.24,u)*(1-ss(.27,.34,u))+.72*ss(.62,.68,u)*(1-ss(.7,.92,u)),air=u>.33&&u<.64?(u-.33)/.31:0,h=air?4*air*(1-air):0,up=ss(.26,.4,u)*(1-ss(.5,.68,u)),j=B();
    for(const s of ['L','R']){const m=s==='L'?1:.86;j['hip.'+s]={flex:62*dip+34*h*m,abd:6+5*h,rot:-9};j['knee.'+s]={flex:84*dip+58*h*m+3};j['ankle.'+s]={dorsi:18*dip-34*Math.max(up,h),evert:0};j['shoulder.'+s]={flex:-11-34*dip+120*up,abd:-24+24*up,rot:6};j['elbow.'+s]={flex:0,bend:14+38*dip+16*up};j['forearm.'+s]={pron:20};j['clavicle.'+s]={elev:-4+24*up,protract:2};}
    j.spine={flex:30*dip-9*up,lat:0,rot:0};j.neck={flex:-15*dip-6*up,lat:0,rot:0};j.head={flex:-6*dip,lat:0,rot:0};return spec(j,[.26*dip,0,0],up>.4?'open':'relaxed',{lift:.36*h});},
  'Hair flip':t=>{const c=3.4,u=(t%c)/c,d=ss(.1,.36,u)*(1-ss(.42,.52,u)),bk=ss(.45,.54,u)*(1-ss(.62,.86,u)),r=sin(TAU*u),j=B();
    for(const s of ['L','R']){j['hip.'+s]={flex:50*d,abd:6,rot:-10};j['knee.'+s]={flex:22*d+4};j['ankle.'+s]={dorsi:6*d,evert:0};j['shoulder.'+s]={flex:-11+52*d-8*bk,abd:-26,rot:8};j['elbow.'+s]={flex:0,bend:14+18*d};}
    j.spine={flex:46*d-14*bk,lat:4*r,rot:8*r};j.neck={flex:26*d-22*bk,lat:0,rot:10*r*d};j.head={flex:18*d-16*bk,lat:0,rot:6*r};return spec(j,[.34*d-.03*bk,.08*r,0],'relaxed');},
  Box:t=>{const u=t%2.6,hit=(a,w)=>{const x=(u-a)/w;return x<0||x>1?0:x<.32?ss(0,.32,x):1-ss(.38,1,x);},jab=Math.max(hit(.3,.42),hit(.72,.4)),cr=hit(1.12,.5),hk=hit(1.66,.56),b=sin(TAU*t*1.6),j=B();
    j['shoulder.L']={flex:44+42*jab+34*hk,abd:-32+2*jab+60*hk,rot:36+34*hk};j['elbow.L']={flex:0,bend:116-108*jab-26*hk};j['forearm.L']={pron:30+46*jab};j['shoulder.R']={flex:30+56*cr,abd:-34,rot:38};j['elbow.R']={flex:0,bend:128-122*cr};j['forearm.R']={pron:20+56*cr};
    j['clavicle.L']={elev:10,protract:8+14*jab};j['clavicle.R']={elev:10,protract:6+16*cr};j['hip.L']={flex:30+3*b,abd:8,rot:-6};j['knee.L']={flex:32+6*b};j['ankle.L']={dorsi:6+3*b,evert:0};j['hip.R']={flex:2-10*cr,abd:14,rot:-28};j['knee.R']={flex:28+6*b};j['ankle.R']={dorsi:-8-10*cr+3*b,evert:0};
    const tw=-14-8*jab+44*cr-34*hk;j.spine={flex:12,lat:2*b,rot:tw};j.neck={flex:2,lat:0,rot:-tw*.8+12};j.head={flex:6,lat:0,rot:8};return spec(j,[.03,-.4+.3*cr-.22*hk,0],'fist');}
};

export function createMotion({THREE,H}){
  const V=THREE.Vector3,n=H.bones.length,cap=()=>H.bones.map(b=>b.quaternion.clone());
  let base=cap(),baseY=H.root.position.y,shown=cap(),shownY=baseY,from=null,fromY=0,k=1,dur=.6,active=null,t=0,speed=1,soles=null,ver=-1,mute=false;const q=new THREE.Quaternion(),v=new V();
  /* two sole points per foot (heel and ball), rigid with the foot bone */
  function measure(){ver=H.measure.version;const P=H.body.geometry.attributes.position.array,SI=H.body.geometry.attributes.skinIndex.array,SW=H.body.geometry.attributes.skinWeight.array;soles=[];
    for(const s of ['L','R']){const i=H.bones.findIndex(b=>b.name==='foot.'+s),j=new V().setFromMatrixPosition(H.skeleton.boneInverses[i].clone().invert());let heel=null,ball=null,lo=1e9;const c=[];
      for(let a=0;a<P.length/3;a++){const x=P[a*3],y=P[a*3+1],z=P[a*3+2];if(Math.sign(x)!==Math.sign(j.x)||y>j.y)continue;c.push([x,y,z]);lo=Math.min(lo,y);}
      for(const p of c){if(p[1]>lo+.012)continue;if(!heel||p[2]<heel[2])heel=p;if(!ball||p[2]>ball[2])ball=p;}
      if(heel&&ball)soles.push([i,new V(heel[0],lo,heel[2]+.01)],[i,new V(ball[0],lo,ball[2]-.045)]);}}
  function floor(){if(!soles||ver!==H.measure.version)measure();const y=H.root.position.y;let m=1e9;H.root.updateMatrixWorld(true);for(const [i,p] of soles){v.copy(p).applyMatrix4(H.skeleton.boneInverses[i]).applyMatrix4(H.bones[i].matrixWorld);m=Math.min(m,v.y);}return m<1e8?y-m:y;}
  function blend(d=.6){from=shown.map(x=>x.clone());fromY=shownY;k=0;dur=d;}
  return {
    names:Object.keys(MOTIONS),get active(){return active;},get busy(){return !!active||k<1;},get speed(){return speed;},set speed(x){speed=x;},get time(){return t;},
    /* H.hooks.pose: a pose was just written to the bones */
    onPose(){if(mute)return;base=cap();baseY=H.root.position.y;blend(.62);},
    quiet(fn){mute=true;try{return fn();}finally{mute=false;}},
    /* no blend: exports, thumbnails and tests need the pose now */
    snap(){k=1;from=null;H.bones.forEach((b,i)=>b.quaternion.copy(base[i]));H.root.position.y=baseY;shown=cap();shownY=baseY;},
    /* thumbnails borrowed the skeleton: put back exactly what was on screen */
    snapBack(){H.bones.forEach((b,i)=>b.quaternion.copy(shown[i]));H.root.position.y=shownY;H.root.updateMatrixWorld(true);},
    play(name){if(name&&!MOTIONS[name])return;if(name===active)return;active=name||null;t=0;blend(name==='Spin'?.8:.55);},
    begin(dt){if(active){t+=dt*speed;const s=MOTIONS[active](t);H.applySpec(s);H.applyPoseQ();H.root.position.y=0;H.root.position.y=floor()+(s.lift||0);}
      else{for(let i=0;i<n;i++)H.bones[i].quaternion.copy(base[i]);H.root.position.y=baseY;}},
    end(dt){if(k<1){k=Math.min(1,k+dt/dur);/* fast start, a touch of overshoot, soft landing */const e=1-Math.exp(-6.2*k)*cos(k*4.4)*(1-ss(.8,1,k)),yb=H.root.position.y;for(let i=0;i<n;i++){q.copy(H.bones[i].quaternion);H.bones[i].quaternion.slerpQuaternions(from[i],q,Math.min(1.03,e));}H.root.position.y=fromY+(yb-fromY)*Math.min(1,e);}
      for(let i=0;i<n;i++)shown[i].copy(H.bones[i].quaternion);shownY=H.root.position.y;H.root.updateMatrixWorld(true);}
  };
}
