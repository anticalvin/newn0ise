/* Hair on the arms, chest, belly and legs: real strands standing on the skin, skinned with it, thinner than a pixel most of the time and drawn as such.
   Where it grows and which way it lies is decided in the coordinates of the unshaped body, so it fits every build. Nothing grows under clothes. */
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);},g2=(x,s)=>Math.exp(-x*x/(s*s));
export function fuzzMaterial(THREE){const m=new THREE.MeshLambertMaterial({color:'#2a1b12',transparent:true,depthWrite:false});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 along;attribute vec2 wide;varying float vHa;').replace('#include <project_vertex>',`
 vec3 hT=along;
 #ifdef USE_SKINNING
 {vec4 q=bindMatrix*vec4(along,0.);q=boneMatX*q*skinWeight.x+boneMatY*q*skinWeight.y+boneMatZ*q*skinWeight.z+boneMatW*q*skinWeight.w;hT=(bindMatrixInverse*q).xyz;}
 #endif
 vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);vec3 hV=mat3(modelViewMatrix)*hT,hS=cross(hV,mvPosition.xyz);float hl=length(hS);hS=hl>1e-9?hS/hl:vec3(1.,0.,0.);
 float hp=-mvPosition.z*2./(projectionMatrix[1][1]*1500.),hw=abs(wide.x),hd=max(hw,hp*.62);vHa=min(1.,hw/hd)*wide.y;mvPosition.xyz+=hS*hd*sign(wide.x);gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHa;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vHa;');};
  m.customProgramCacheKey=()=>'n0fuzz-1';return m;}

/* density per square centimetre, length in mm and lie of the hair at a place. c: unshaped body, L: [arm,hand,leg,joint], n: normal, F: limb frames */
function grow(c,L,p,n,F,o){const ax=Math.abs(c[0]),sg=c[0]<0?-1:1;let d=0,len=10,x=0,y=-1,z=0;
  if(L[0]>.5){const A=F[sg>0?0:1],e=A.e2,q=(p[0]-A.b[0])*e[0]+(p[1]-A.b[1])*e[1]+(p[2]-A.b[2])*e[2],t=q/A.l2;x=e[0];y=e[1];z=e[2];
    const out=n[0]*A.d[0]+n[1]*A.d[1]+n[2]*A.d[2];
    if(L[1]>.5){const k=ss(.15,.6,out);d=t<1.32?5*k*ss(1.32,1.05,t):9*k*g2(t-1.62,.13);len=t<1.32?7:5;}
    else if(t>-.12){d=(5+15*ss(-.35,.55,out))*ss(-.12,.22,t)*(1-.45*ss(.86,1.02,t));len=13;x-=A.d[0]*.05;const s=[A.d[1]*e[2]-A.d[2]*e[1],A.d[2]*e[0]-A.d[0]*e[2],A.d[0]*e[1]-A.d[1]*e[0]];x+=s[0]*.5*sg;y+=s[1]*.5*sg;z+=s[2]*.5*sg;}
    else{d=3.2*ss(-.2,.7,out);len=8;}}
  else if(L[2]>.5){const t=-c[1],fr=n[2];if(t>12&&t<26){const sh=ss(18.6,20,t)*(1-ss(24.2,25.6,t));d=(6*ss(12.4,14.5,t)*(1-.7*g2(t-18.6,1))+13*sh)*(.55+.45*ss(-.4,.5,fr+Math.abs(n[0])*.4));len=11;}else if(t>=26&&n[1]>.5){d=1.5;len=5;}}
  else if(n[2]>-.1&&c[1]<-2.95){const t=-c[1],f=ss(0,.45,n[2]);
    const pec=(.35+.65*g2(ax-1.0,.62))*ss(2.95,4.2,t)*(1-ss(5.5,6.2,t))*(1-ss(1.65,2.1,ax)),mid=g2(ax,.42)*ss(3.2,4.4,t)*(1-ss(6.2,7,t)),trail=g2(ax,.16+.12*ss(8.4,11,t))*ss(6,8.2,t),low=.5*g2(ax,.9)*ss(8.8,11,t);
    d=f*(11*Math.max(pec,mid)+17*trail+7*low+1.0*(1-ss(1.2,1.9,ax)));len=15;x=-sg*(t<6.2?.85*ss(.12,.8,ax):.6);y=t<6.2?(t<4.8?.25:-.45):-.75;}
  const pit=g2(ax-2.42,.26)*g2(c[1]+4.35,.34)*(n[1]<.2?1:0);if(pit>.25&&L[0]<.9){d=Math.max(d,42*pit);len=24;x=sg*.3;y=-1;z=.1;}
  o[0]=d;o[1]=len;o[2]=x;o[3]=y;o[4]=z;return d;}

/* geometry for one body. amount 0..1, most: a cap on how many hairs */
export function growBody(THREE,geo,{amount=.4,most=16000,seed=5,frames,female=false}){
  const P=geo.attributes.position.array,N=geo.attributes.normal.array,C=geo.attributes.faceBase.array,L=geo.attributes.limb.array,SI=geo.attributes.skinIndex.array,SW=geo.attributes.skinWeight.array,tk=geo.attributes.skTuck.array,cu=geo.attributes.clothUnder?.array,I=geo.index.array;
  let s=seed>>>0;const R=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const T=[],o=[0,0,0,0,0];let tot=0;const mid=(A,a,b,c,k,st=3)=>(A[a*st+k]+A[b*st+k]+A[c*st+k])/3;
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],cy=C[a*3+1];if(cy>-2.9||tk[a]+tk[b]+tk[c]>0||cu&&cu[a]+cu[b]+cu[c]>0)continue;const cc=[0,1,2].map(k=>mid(C,a,b,c,k)),l=[0,1,2,3].map(k=>mid(L,a,b,c,k,4)),n=[0,1,2].map(k=>mid(N,a,b,c,k)),p=[0,1,2].map(k=>mid(P,a,b,c,k));
    if(!(grow(cc,l,p,n,frames,o)>.01))continue;if(female&&!(l[0]>.5&&l[1]<.5||l[2]>.5))continue;const u=[P[b*3]-P[a*3],P[b*3+1]-P[a*3+1],P[b*3+2]-P[a*3+2]],v=[P[c*3]-P[a*3],P[c*3+1]-P[a*3+1],P[c*3+2]-P[a*3+2]],ar=.5e4*Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);const w=o[0]*ar*(female?.4:1);tot+=w;T.push([t,w,...o]);}
  const dens=(.25+1.15*amount)*Math.min(1,amount*6),want=Math.min(most,Math.round(tot*dens));if(want<20)return null;const k=want/tot,H=[];
  for(const q of T){let n=q[1]*k;n=Math.floor(n)+(R()<n%1?1:0);for(let i=0;i<n;i++)H.push(q);}
  const n=H.length,V=5,pos=new Float32Array(n*V*3),nrm=new Float32Array(n*V*3),al=new Float32Array(n*V*3),wd=new Float32Array(n*V*2),si=new Uint16Array(n*V*4),sw=new Float32Array(n*V*4),ix=new Uint32Array(n*9);
  H.forEach((q,h)=>{const t=q[0],id=[I[t],I[t+1],I[t+2]];let u=R(),v=R();if(u+v>1){u=1-u;v=1-v;}const w=[1-u-v,u,v],m=w.indexOf(Math.max(...w)),j=id[m],at=(A,k)=>A[id[0]*3+k]*w[0]+A[id[1]*3+k]*w[1]+A[id[2]*3+k]*w[2];
    const r=[at(P,0),at(P,1),at(P,2)],N0=[at(N,0),at(N,1),at(N,2)];const l0=Math.hypot(...N0)||1;for(let i=0;i<3;i++)N0[i]/=l0;
    let D=[q[4]+(R()-.5)*.75,q[5]+(R()-.5)*.55,q[6]+(R()-.5)*.75];const dn=D[0]*N0[0]+D[1]*N0[1]+D[2]*N0[2];D=D.map((x,i)=>x-N0[i]*dn);const dl=Math.hypot(...D)||1;D=D.map(x=>x/dl);const S=[N0[1]*D[2]-N0[2]*D[1],N0[2]*D[0]-N0[0]*D[2],N0[0]*D[1]-N0[1]*D[0]];
    const len=q[3]*.001*(.45+.85*R())*(female?.55:.75+.45*amount),lift=.22+.42*R(),curl=(R()-.5)*1.5,W=(female?.000022:.000034)*(.7+.6*R()),pt=t=>[0,1,2].map(i=>r[i]+len*(D[i]*t*(1-.12*t)+N0[i]*(lift*t*(1-.62*t)+.0)+S[i]*curl*t*t*.5));
    const p0=pt(0),p1=pt(.52),p2=pt(1),tg=[[0,1,2].map(i=>p1[i]-p0[i]),[0,1,2].map(i=>p2[i]-p0[i]),[0,1,2].map(i=>p2[i]-p1[i])];
    [[p0,tg[0],W,.95],[p0,tg[0],-W,.95],[p1,tg[1],W*.85,.9],[p1,tg[1],-W*.85,.9],[p2,tg[2],W*.12,.25]].forEach(([p,g,b,a],i)=>{const o=h*V+i;for(let c=0;c<3;c++){pos[o*3+c]=p[c];nrm[o*3+c]=N0[c];al[o*3+c]=g[c]*100;}wd[o*2]=b;wd[o*2+1]=a;for(let c=0;c<4;c++){si[o*4+c]=SI[j*4+c];sw[o*4+c]=SW[j*4+c];}});
    const o=h*V;ix.set([o,o+1,o+2,o+2,o+1,o+3,o+2,o+3,o+4],h*9);});
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(nrm,3));G.setAttribute('along',new THREE.BufferAttribute(al,3));G.setAttribute('wide',new THREE.BufferAttribute(wd,2));G.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));G.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));G.setIndex(new THREE.BufferAttribute(ix,1));return G;}
/* forearms, for the lie of the hair: elbow, axis, length, and the way the back of the arm faces */
export function armFrames(pos){return ['L','R'].map(s=>{const b=pos('lowerarm01.'+s),c=pos('wrist.'+s),i=pos('finger2-1.'+s),k=pos('finger5-1.'+s),m=pos('finger3-1.'+s),e=c.clone().sub(b),l2=e.length();e.divideScalar(l2);const up=m.clone().sub(c).normalize(),d=i.clone().sub(k).cross(up).normalize().multiplyScalar(s==='L'?1:-1);return{b:b.toArray(),e2:e.toArray(),l2,d:d.toArray()};});}
