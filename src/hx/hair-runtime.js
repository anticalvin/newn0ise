import * as THREE from 'three';
import {scalpField,defaultHairIdentity,headFrameOf,buildFollicles,createGroom,applyCut,HAIRCUTS,BEARDS,grow,restCurve,HAIR_TYPES,pigmentRGB,serializeGroom,deserializeGroom} from './groom.js';
import {createStrandSim,setGuides,stepStrands,bindFollowers,followerPoints} from './strands.js';

export function createHairRuntime({H,scene,mobile,state,env,save=()=>{}}){
const hi=H.bones.findIndex(b=>b.name==='head');
let F,Fb,hid,groom,beard,sim,B,Bb,hair,headFrame,lastShape=-1;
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
    float taper=smoothstep(.006,.13,aT)*(.95-.65*smoothstep(.56,1.,aT));
    float w=aW*(.075+taper)*mix(.78,1.2,seed)*(1.-stray*.55);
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
  g.instanceCount=m===6?3:mobile?7:11;
  return mesh;
}
/* per-follicle colour: pigment, natural variation, grey selection, slightly lighter sun-bleached tips. Static until the identity changes. */
function paint(mesh,F,id,m,map,pig){const c=mesh.geometry.getAttribute('aCol').array,w=mesh.geometry.getAttribute('aW').array,b0=pigmentRGB(pig.eu,pig.pheo),lum=b0[0]*.3+b0[1]*.59+b0[2]*.11,base=state.tint?new THREE.Color(state.tint).toArray():b0.map(x=>(lum+(x-lum)*.5)*.9);
  for(let s=0;s<map.length;s++){const i=map[s],v=F.trait[i*4+1],grey=F.trait[i*4+2]<pig.grey;const cc=grey?[.62,.6,.56]:base.map(x=>x*(.8+.4*v));const th=(F.kind==='beard'?.00032:(mobile?.00057:.00031))*v*(.28+.72*F.edge[i]);
    for(let k=0;k<m;k++){const tip=k/(m-1);for(let q=0;q<2;q++){const o=(s*m+k)*2+q;for(let ch=0;ch<3;ch++)c[o*3+ch]=cc[ch]*(1+tip*.12);w[o]=th;}}}
  mesh.geometry.getAttribute('aCol').needsUpdate=true;mesh.geometry.getAttribute('aW').needsUpdate=true;}

/* ---------------- groom setup on the current body ---------------- */
const M=12,RENDER_M=mobile?M:2*M-1,GUIDES=mobile?72:128,FOLL=mobile?1300:2600,BEARD_N=mobile?700:1400;
const Mh=new THREE.Matrix4(),hp=new THREE.Vector3(),hq=new THREE.Quaternion(),hs=new THREE.Vector3(),T={p:[0,0,0],q:[0,0,0,1]};
function headT(){Mh.multiplyMatrices(H.bones[hi].matrixWorld,H.skeleton.boneInverses[hi]);Mh.decompose(hp,hq,hs);T.p[0]=hp.x;T.p[1]=hp.y;T.p[2]=hp.z;T.q[0]=hq.x;T.q[1]=hq.y;T.q[2]=hq.z;T.q[3]=hq.w;return T;}
function guideList(){const out=[];for(let i=0;i<GUIDES;i++){const rest=new Float32Array(M*3),r=restCurve(F,i,hid,groom,M,rest);out.push({rest,pinned:r.pinned,length:r.length});}return out;}
// Fine, shorter locks at the temples. Start at actual mesh follicles and
// interpolate in head space before applying the moving head transform.
function faceLocks(){
  const result=[],{hc,R}=headFrame;
  for(const side of [-1,1]){
    const candidates=[];
    for(let i=0;i<F.N;i++){
      const x=F.ref[3*i]*side,y=F.ref[3*i+1]-hc[1],z=F.ref[3*i+2]-hc[2];
      if(x>.46*R&&y>.16*R&&z>.3*R)candidates.push({i,score:Math.abs(x-.68*R)+Math.abs(y-.4*R)+F.edge[i]*.004});
    }
    candidates.sort((a,b)=>a.score-b.score);
    for(const {i} of candidates.slice(0,14))result.push(i);
  }
  return result;
}
function drawFringe(){
  const {fringe,rootsAt,curves,world}=hair;
  if(!fringe)return;
  const amount=state.wisps??.65;
  fringe.visible=amount>0&&!!groom.style.tie;
  if(!fringe.visible)return;
  for(let j=0;j<rootsAt.length;j++){
    const i=rootsAt[j],phase=F.trait[i*4+3],x=F.ref[3*i],y=F.ref[3*i+1],z=F.ref[3*i+2],s=Math.sign(x);
    const length=Math.min(groom.lengths[i],(.035+.036*(.5+.5*Math.sin(phase)))*(s<0?1.22:.8))*amount;
    for(let k=0;k<RENDER_M;k++){
      const t=k/(RENDER_M-1),o=(j*RENDER_M+k)*3;
      const bend=Math.sin(t*5+phase*.45)*.004*t;
      curves[o]=x+s*(.012*Math.sin(t*2.3)+bend)+.002*t*Math.sin(env.t*2+phase)*state.wind;
      curves[o+1]=y-length*t;
      curves[o+2]=z+.012*Math.sin(t*2.5)+.005*t*Math.cos(t*6+phase);
      xf(T,curves[o],curves[o+1],curves[o+2],world,o);
    }
  }
  drawRibbons(fringe,world,rootsAt.length,RENDER_M);
}
function setupHair(){
  const g=H.body.geometry,pos=g.attributes.position.array,ref={pos,idx:g.index.array};headFrame=headFrameOf(pos);
  hid=defaultHairIdentity({seed:H.S.seed||4,type:state.type,eu:state.base==='male'?7.3:6.3,pheo:state.base==='male'?.35:.48,grey:0,recession:state.recession??(state.base==='male'?.12:0),temple:state.base==='male'?.55:.2});
  F=buildFollicles(ref,headFrame,hid,'scalp',FOLL);Fb=state.base==='male'?buildFollicles(ref,headFrame,hid,'beard',BEARD_N):null;
  const saved=state.groom&&state.groom.n===F.N?deserializeGroom(state.groom):null;
  groom=saved||createGroom(hid,F,{length:.05});if(!saved)applyCut(groom,F,hid,HAIRCUTS[state.cut]||HAIRCUTS.bun);
  if(!saved && state.length)for(let i=0;i<F.N;i++)groom.lengths[i]*=state.length;
  beard=Fb?createGroom(hid,Fb,{length:0}):null;if(beard)applyCut(beard,Fb,hid,BEARDS[state.beard]||BEARDS.stubble);
  sim=createStrandSim(M,{simMin:.05});setGuides(sim,guideList(),headT());
  const gi=[...Array(GUIDES).keys()];B=bindFollowers(F,gi,FOLL);Bb=Fb?bindFollowers(Fb,[...Array(Math.min(48,Fb.N)).keys()],BEARD_N):null;
  if(hair){if(hair.fringe){scene.remove(hair.fringe);hair.fringe.geometry.dispose();}scene.remove(hair.mesh);hair.mesh.geometry.dispose();if(hair.bm){scene.remove(hair.bm);hair.bm.geometry.dispose();hair.bm.material.dispose();}}
  hair={mesh:buildHairGeometry(B.n,RENDER_M),smooth:mobile?null:new Float32Array(B.n*RENDER_M*3),out:new Float32Array(B.n*M*3),roots:new Float32Array(B.n*3),map:new Int32Array(B.n)};scene.add(hair.mesh);
  hair.rootsAt=faceLocks();
  if(hair.rootsAt.length){
    hair.fringe=buildHairGeometry(hair.rootsAt.length,RENDER_M);
    hair.fringe.geometry.instanceCount=3;
    hair.curves=new Float32Array(hair.rootsAt.length*RENDER_M*3);
    hair.world=new Float32Array(hair.curves.length);
    paint(hair.fringe,F,hid,RENDER_M,hair.rootsAt,hid.pigment);
    const w=hair.fringe.geometry.attributes.aW.array;
    for(let i=0;i<w.length;i++)w[i]*=.46;
    scene.add(hair.fringe);
  }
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
  const ty=HAIR_TYPES[hid.type],n=followerPoints(sim,B,F,groom.lengths,hair.roots,hair.out,M,{type:ty,clump:state.clump??.35,wet:state.wet,head:[hcW[0],hcW[1],hcW[2],headFrame.R*.985],thick:hair.map});
  if(!hair.painted)paint(hair.mesh,F,hid,RENDER_M,hair.map.subarray(0,n),hid.pigment);if(hair.smooth)smoothLocks(hair.out,hair.smooth,n);
  drawRibbons(hair.mesh,hair.smooth||hair.out,n,RENDER_M);
  if(hair.bm){stepStrands(hair.bsim,T,{},dt,{});for(let i=0;i<Bb.n;i++)xf(T,Fb.ref[i*3],Fb.ref[i*3+1],Fb.ref[i*3+2],hair.broots,i*3);
    const nb=followerPoints(hair.bsim,Bb,Fb,beard.lengths,hair.broots,hair.bout,6,{type:HAIR_TYPES.curly,clump:.1,thick:hair.bmap});if(!hair.painted)paint(hair.bm,Fb,hid,6,hair.bmap.subarray(0,nb),{eu:hid.pigment.eu*.9,pheo:hid.pigment.pheo+.3,grey:0});drawRibbons(hair.bm,hair.bout,nb,6);}
  drawFringe();hair.painted=true;hairMs=hairMs*.9+(performance.now()-t0)*.1;}

function light(key,rim,h){
  hairMat.uniforms.uL1.value.copy(key.position).sub(h).normalize();hairMat.uniforms.uC1.value.copy(key.color).multiplyScalar(1.15);hairMat.uniforms.uL2.value.copy(rim.position).sub(h).normalize();hairMat.uniforms.uC2.value.copy(rim.color).multiplyScalar(.9);hairMat.uniforms.uWet.value=state.wet;}

function dispose(){
  if(hair)for(const mesh of [hair.mesh,hair.bm,hair.fringe])if(mesh){
    scene.remove(mesh);mesh.geometry.dispose();if(mesh.material!==hairMat)mesh.material.dispose();
  }
  hairMat.dispose();hair=null;
}
return {setupHair,stepHair,light,refreshGuides,dispose,
 get data(){return {F,Fb,hid,groom,beard,sim,B,hairMs,lastShape}}};
}
