/* A light "rig" for the static human model: no skeleton, so the body is posed in the vertex shader. The model is in an A-pose, up is Z,
   and it faces -Y (the node transform turns that into +Z in the world). Regions are picked by position, measured from the mesh:
   legs are x within 18 and z under 56 (they join the hips above that), arms hang from the shoulders at (+-26, 122) down to the hands
   at (+-57, 80) with the elbow near (+-45, 100). set(phase, amount, play): phase advances with distance travelled, amount is 0
   standing and 1 running, play is 1 while the player is walking about (arms come in from the A-pose, body leans into the run). */
const GLSL=`
uniform float uPh,uAmt,uPlay,uTime;
vec2 rot2(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(d.x*c-d.y*s,d.x*s+d.y*c);}
vec3 rigPose(vec3 p){
  float side=p.x>=0.?1.:-1.;
  float ph=uPh+(side>0.?0.:3.14159);
  float sw=sin(ph);
  vec3 q=p;
  /* legs: shin folds at the knee while the foot trails, then the whole leg swings from the hip */
  float lw=smoothstep(72.,58.,p.z)*(1.-smoothstep(54.,60.,p.z)*(1.-smoothstep(1.5,5.,abs(p.x))))*step(abs(p.x),30.);
  float ks=lw*smoothstep(48.,26.,p.z);
  float kf=smoothstep(-.1,1.,sw)*.8*uAmt;
  vec2 k=rot2(vec2(q.y-2.,q.z-37.),kf*ks);q.y=k.x+2.;q.z=k.y+37.;
  vec2 h=rot2(vec2(q.y-2.,q.z-64.),sw*.58*uAmt*lw);q.y=h.x+2.;q.z=h.y+64.;
  /* arms: weight grows with distance from the torso, fades toward the neck */
  float ax=abs(p.x);
  float aw=smoothstep(19.,30.,ax)*smoothstep(140.,126.,p.z)*smoothstep(58.,74.,p.z);
  vec2 g=vec2(ax-26.,p.z-122.);
  float al=dot(g,vec2(.57,-.82));
  float fe=smoothstep(32.,44.,al)*aw;
  float bend=(.28+.32*(.5+.5*sin(ph+1.2)))*uAmt+.16*uPlay+.04*sin(uTime*1.3+side)*uPlay*(1.-uAmt);
  float ex=q.y,ez=q.z;
  vec2 e=rot2(vec2(ex-3.,ez-100.),-bend*fe);q.y=e.x+3.;q.z=e.y+100.;
  float c=(.5*uPlay+.18*uAmt)*aw+.03*sin(uTime*1.1+side*2.)*uPlay*(1.-uAmt)*aw;
  float cx=cos(c),sx=sin(c);
  float gx=(ax-26.)*cx+(q.z-122.)*sx,gz=-(ax-26.)*sx+(q.z-122.)*cx;
  q.x=side*(gx+26.);q.z=gz+122.;
  vec2 s=rot2(vec2(q.y-3.,q.z-124.),-sw*.5*uAmt*aw);q.y=s.x+3.;q.z=s.y+124.;
  /* the body leans into a run */
  float lean=smoothstep(58.,82.,p.z)*.14*uAmt;
  vec2 l=rot2(vec2(q.y-2.,q.z-64.),lean);q.y=l.x+2.;q.z=l.y+64.;
  /* hips: the pelvis turns and rolls with each stride and the shoulders turn against it, so the torso is never one stiff block */
  float tw=sin(uPh)*.2*uAmt+sin(uTime*.8)*.012*uPlay*(1.-uAmt);
  float wT=smoothstep(40.,64.,p.z)-1.5*smoothstep(86.,116.,p.z)+.7*smoothstep(134.,150.,p.z);
  vec2 tz=rot2(vec2(q.x,q.y-2.),tw*wT);q.x=tz.x;q.y=tz.y+2.;
  float wR=smoothstep(50.,68.,p.z)*(1.-.8*smoothstep(100.,140.,p.z));
  float roll=cos(uPh)*.06*uAmt;
  vec2 rz=rot2(vec2(q.x,q.z-64.),roll*wR);q.x=rz.x;q.z=rz.y+64.;
  q.x+=sin(uPh)*1.6*uAmt*smoothstep(50.,68.,p.z);
  float br=sin(uTime*1.6)*.6*uPlay*(1.-uAmt)*smoothstep(100.,125.,p.z)*(1.-smoothstep(135.,150.,p.z));q.z+=br;
  return q;
}`;
export function rigHuman(THREE,root){
  const U={uPh:{value:0},uAmt:{value:0},uPlay:{value:0},uTime:{value:0}},mats=[];
  root.traverse(n=>{
    if(!n.isMesh||!n.material)return;
    (Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{
      if(m.userData.rigged)return;m.userData.rigged=true;
      const prev=m.onBeforeCompile;
      m.onBeforeCompile=(sh,r)=>{
        if(prev)prev(sh,r);
        sh.uniforms.uPh=U.uPh;sh.uniforms.uAmt=U.uAmt;sh.uniforms.uPlay=U.uPlay;sh.uniforms.uTime=U.uTime;
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+GLSL);
        sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=rigPose(position);');
      };
      m.needsUpdate=true;mats.push(m);
    });
    /* The look mask and the shadow are drawn with other materials, so they need the same pose or they show a standing statue where the character is running. */
    const apply=sh=>{sh.uniforms.uPh=U.uPh;sh.uniforms.uAmt=U.uAmt;sh.uniforms.uPlay=U.uPlay;sh.uniforms.uTime=U.uTime;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+GLSL).replace('#include <begin_vertex>','vec3 transformed=rigPose(position);');};
    const patch=m=>{m.onBeforeCompile=apply;m.customProgramCacheKey=()=>'rigpose';return m;};
    const sel=patch(new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide})),blk=patch(new THREE.MeshBasicMaterial({color:0x000000,side:THREE.DoubleSide}));
    n.userData.maskMat={sel,blk};
    n.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}));
  });
  return {set(ph,amt,play){U.uTime.value=performance.now()/1000;U.uPh.value=ph;U.uAmt.value=amt;U.uPlay.value=play==null?(amt>0?1:U.uPlay.value):play;}};
}

/* A loose, procedural walk and run for any humanoid skeleton (the mannequin, a Character page export, a Mixamo or VRM style rig).
   Bones are found by name (left/right, upper arm, forearm, thigh, shin, foot, spine, head, hips); the model is assumed to face +Z with +Y up and its
   left on +X, as glTF does. Every motion is a rotation about a model-space axis on top of the rest pose, so a T-pose or an A-pose rig both work: the arms
   are first turned to hang by the sides, then swing against the legs with loose elbows; the pelvis twists, rolls and sways while the shoulders turn
   against it. Returns null when the skeleton has no legs to walk with. The same set(phase, amount, play) as rigHuman. */
export function rigSkeleton(THREE,root){
  const bones=[];root.traverse(n=>{if(n.isBone)bones.push(n);});
  if(bones.length<6)return null;
  const side=n=>{const s=n.name;if(/(^|[^a-z])(l|left)($|[^a-z])|\.l$|_l$|left/i.test(s)&&!/right/i.test(s))return 1;if(/(^|[^a-z])(r|right)($|[^a-z])|\.r$|_r$|right/i.test(s))return -1;return 0;};
  const find=(re,not,sd)=>bones.find(b=>re.test(b.name)&&!(not&&not.test(b.name))&&(sd==null||side(b)===sd));
  const HAND=/hand|wrist|finger|thumb|index|middle|ring|pinky/i,TWIST=/twist|roll|helper|corrective|pole|ik/i;
  const pick=(re,not,sd)=>find(re,new RegExp((not?not.source+'|':'')+TWIST.source,'i'),sd);
  const part={hips:pick(/(^|[^a-z])(hips|pelvis)($|[^a-z0-9])|^(mixamorig[:_]?)?hips$|^root_hips/i,/leg|thigh/i),head:pick(/head/i,/headtop|end$/i),neck:pick(/neck/i)};
  const spine=bones.filter(b=>/spine|chest/i.test(b.name)&&!TWIST.test(b.name)&&!/shoulder|clav/i.test(b.name));
  const lim={};for(const sd of [1,-1]){
    lim[sd]={arm:pick(/upper.?arm|arm0?1?($|[^a-z])|^(mixamorig[:_]?)?(left|right)?arm$/i,/fore|lower|clav|shoulder/i,sd),fore:pick(/fore.?arm|lower.?arm|arm02/i,null,sd),
      thigh:pick(/thigh|up.?leg|upper.?leg|upleg/i,null,sd),shin:pick(/calf|shin|lower.?leg|(^|[^a-z])leg02|^(mixamorig[:_]?)?(left|right)leg$/i,/up|thigh/i,sd),foot:pick(/foot|ankle/i,/toe/i,sd)};
    if(lim[sd].fore&&HAND.test(lim[sd].fore.name))lim[sd].fore=null;
  }
  if(!lim[1].thigh||!lim[-1].thigh)return null;
  root.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
  const modelM=b=>new THREE.Matrix4().multiplyMatrices(inv,b.matrixWorld);
  const info=new Map();
  for(const b of bones){const m=modelM(b),p=V(),q=Q(),s=V();m.decompose(p,q,s);info.set(b,{rq:b.quaternion.clone(),rp:b.position.clone(),wq:q,wp:p,ws:s,par:b.parent&&b.parent.isBone?b.parent:null,dq:null});}
  const box=new THREE.Box3().setFromObject(root),H=Math.max(.5,box.max.y-box.min.y);
  const rotX=a=>Q().setFromAxisAngle(new THREE.Vector3(1,0,0),a),rotY=a=>Q().setFromAxisAngle(new THREE.Vector3(0,1,0),a),rotZ=a=>Q().setFromAxisAngle(new THREE.Vector3(0,0,1),a);
  const dirOf=(a,b)=>V().subVectors(info.get(b).wp,info.get(a).wp).normalize();
  /* the rest turn that lets each arm hang beside the body, whatever the rest pose (T, A or already down) */
  const hang={};
  for(const sd of [1,-1]){const L=lim[sd];if(L.arm&&L.fore){const d=dirOf(L.arm,L.fore),t=V(sd*.14,-1,0).normalize();hang[sd]=Q().setFromUnitVectors(d,t);}}
  const order=bones.slice();
  const dqOf=new Map(),tot=new Map(),nowW=new Map();
  const U=new THREE.Vector3(),I=Q();
  function set(ph,amt,play){
    const t=performance.now()/1000,pl=play==null?1:play,a=Math.min(1,Math.max(0,amt));
    dqOf.clear();
    const idle=1-a,ps=[Math.sin(ph),Math.sin(ph+Math.PI)];
    const tw=Math.sin(ph)*.2*a,roll=Math.cos(ph)*.055*a,lean=.12*a+.02*Math.sin(t*1.5)*idle;
    if(part.hips)dqOf.set(part.hips,Q().copy(rotY(tw)).multiply(rotZ(roll)).multiply(rotX(lean*.4)));
    spine.forEach((b,k)=>{const f=1/Math.max(1,spine.length);dqOf.set(b,rotY(-tw*.7*f*1.6).multiply(rotX(lean*.6*f*1.6+Math.sin(t*1.6+k)*.006*idle)).multiply(rotZ(-roll*.7*f*1.6)));});
    if(part.neck)dqOf.set(part.neck,rotY(tw*.5));
    if(part.head&&part.head!==part.neck)dqOf.set(part.head,rotY(tw*.4).multiply(rotX(-lean*.5)));
    for(const sd of [1,-1]){
      const L=lim[sd],sw=ps[sd===1?0:1];
      L.thigh&&dqOf.set(L.thigh,rotX(-sw*.6*a));
      L.shin&&dqOf.set(L.shin,rotX((Math.max(0,sw)*.9+.07)*a+.02));
      L.foot&&dqOf.set(L.foot,rotX((sw*.6*a)*.7-(Math.max(0,sw)*.9*a)*.3));
      if(L.arm){const h=hang[sd]||I;dqOf.set(L.arm,rotX(sw*.55*a).multiply(rotZ(-sd*.04*pl+Math.sin(t*1.2+sd)*.025*idle)).multiply(h));}
      if(L.fore)dqOf.set(L.fore,rotX(-((.2+.35*Math.max(0,-sw))*a+.14*pl+Math.sin(t*1.3+sd)*.04*idle)));
    }
    for(const b of order){
      const i=info.get(b),own=dqOf.get(b)||I,pt=i.par?tot.get(i.par):I,total=Q().copy(pt).multiply(own);tot.set(b,total);
      const newW=Q().copy(total).multiply(i.wq);nowW.set(b,newW);
      const parW=i.par?nowW.get(i.par):rootFrame(b);
      b.quaternion.copy(Q().copy(parW).invert().multiply(newW));
    }
    if(part.hips){const i=info.get(part.hips),off=V(Math.sin(ph)*H*.012*a,Math.cos(ph*2)*H*.012*a-a*H*.012+Math.sin(t*1.6)*H*.0015*idle,0);
      const pq=i.par?info.get(i.par).wq:rootFrame(part.hips),ps2=i.par?info.get(i.par).ws:rootScale(part.hips);
      off.applyQuaternion(Q().copy(pq).invert());off.divide(ps2);part.hips.position.copy(i.rp).add(off);}
  }
  function rootScale(b){const p=b.parent;if(!p)return V().set(1,1,1);const m=new THREE.Matrix4().multiplyMatrices(inv,p.matrixWorld),q=Q(),pp=V(),ss=V();m.decompose(pp,q,ss);return ss;}
  function rootFrame(b){const p=b.parent;if(!p)return I;const m=new THREE.Matrix4().multiplyMatrices(inv,p.matrixWorld),q=Q(),pp=V(),ss=V();m.decompose(pp,q,ss);return q;}
  const rest=()=>{for(const b of bones){const i=info.get(b);b.quaternion.copy(i.rq);b.position.copy(i.rp);}};
  return {set,rest,skeleton:true,bones:part,limbs:lim};
}
