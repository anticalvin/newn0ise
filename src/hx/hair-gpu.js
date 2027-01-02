/* Strand hair. Real strands, grown from the scalp, simulated, and drawn on the GPU.

   groom   a few hundred guide hairs are combed out of the scalp from the style data in hairgen.js (lengths by region, flow, part, lift, curl, ties, braids). They lie over the skull and the
           shoulders in layers, crown over nape, and never through the face. This shape already contains gravity, so an upright head shows exactly the style that was picked.
   solve   every guide is an inextensible chain in head space. Only the head's acceleration, a tilt beyond idle sway, wind and air drag reach it; an implicit, near critically damped spring
           pulls it back to the style, so it cannot ring at any frame rate; contact with skull, neck, shoulders and chest has no bounce. A settled groom sleeps. Tied hair is pinned to the tie.
   draw    guides live in a float texture. Each strand is one instance that blends three guides on its own side of the part, then adds clumping, curl, frizz or a braid's plies in the vertex
           shader. Tens of thousands of strands cost the CPU nothing. Shading is a three-lobe hair model (surface shine, light through the strand, internal bounce) with self-shadowing.

   Limits: strands do not collide with each other, and braids follow one guide each. The card hair stays loaded but hidden: GLB export and Core use it. */
import {specFor,BEARD_BY_ID,faceDensityAt,lenAt,fadeLine,shapedBeard,beardLipRoot,beardLengthAt,beardDirectionAt} from '../hairgen.js';
import {lineOf,hairGeometryRootAt} from './hairline.js';

export const HAIRFX={density:1,volume:1,curl:1,frizz:.25,clump:.3,thickness:1,stiffness:.5,gravity:1,wind:0,wet:0,shine:1,line:'Natural',lineH:0,sideburn:0};
/* eyebrows: strands grown inside the shape of the fitted brow's own texture, so every brow style keeps its silhouette */
export const BROWFX={density:1,thickness:1,length:1};
const BROW={id:'brow',len:.8,lift:0,grav:0,flow:'brow',wave:'straight'};
export {specFor};

const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const K=18;

/* signed distance field of a cloud of surface points with normals: nearest point swept through a grid. ~20 ms for a head. */
function makeSDF(P,N,ids,lo,hi,h){
  const nx=Math.ceil((hi[0]-lo[0])/h)+1,ny=Math.ceil((hi[1]-lo[1])/h)+1,nz=Math.ceil((hi[2]-lo[2])/h)+1,n=nx*ny*nz,near=new Int32Array(n).fill(-1),d2=new Float32Array(n).fill(1e9),D=new Float32Array(n);
  const test=(c,x,y,z,v)=>{if(v<0)return;const dx=lo[0]+x*h-P[v*3],dy=lo[1]+y*h-P[v*3+1],dz=lo[2]+z*h-P[v*3+2],d=dx*dx+dy*dy+dz*dz;if(d<d2[c]){d2[c]=d;near[c]=v;}};
  for(const v of ids){const x=Math.round((P[v*3]-lo[0])/h),y=Math.round((P[v*3+1]-lo[1])/h),z=Math.round((P[v*3+2]-lo[2])/h);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;test((Z*ny+Y)*nx+X,X,Y,Z,v);}}
  for(let pass=0;pass<2;pass++){
    for(let z=0;z<nz;z++)for(let y=0;y<ny;y++){for(let x=0;x<nx;x++){const c=(z*ny+y)*nx+x;if(x)test(c,x,y,z,near[c-1]);if(y)test(c,x,y,z,near[c-nx]);if(z)test(c,x,y,z,near[c-nx*ny]);}for(let x=nx-2;x>=0;x--){const c=(z*ny+y)*nx+x;test(c,x,y,z,near[c+1]);}}
    for(let z=nz-1;z>=0;z--)for(let y=ny-1;y>=0;y--){for(let x=nx-1;x>=0;x--){const c=(z*ny+y)*nx+x;if(x<nx-1)test(c,x,y,z,near[c+1]);if(y<ny-1)test(c,x,y,z,near[c+nx]);if(z<nz-1)test(c,x,y,z,near[c+nx*ny]);}for(let x=1;x<nx;x++){const c=(z*ny+y)*nx+x;test(c,x,y,z,near[c-1]);}}
  }
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const c=(z*ny+y)*nx+x,v=near[c];if(v<0){D[c]=1;continue;}const s=(lo[0]+x*h-P[v*3])*N[v*3]+(lo[1]+y*h-P[v*3+1])*N[v*3+1]+(lo[2]+z*h-P[v*3+2])*N[v*3+2],e=Math.sqrt(d2[c]);D[c]=e<h*1.5?s:s<0?-e:e;}
  const g=[0,0,0],X=nx,XY=nx*ny;
  /* trilinear distance; the gradient lands in g */
  function at(x,y,z){const fx=(x-lo[0])/h,fy=(y-lo[1])/h,fz=(z-lo[2])/h;if(!(fx>=0&&fy>=0&&fz>=0&&fx<nx-1&&fy<ny-1&&fz<nz-1))return 1;const ix=fx|0,iy=fy|0,iz=fz|0,u=fx-ix,v=fy-iy,w=fz-iz,c=(iz*ny+iy)*nx+ix;
    const a=D[c],b=D[c+1],d=D[c+X],e=D[c+X+1],f=D[c+XY],i=D[c+XY+1],j=D[c+XY+X],k=D[c+XY+X+1];
    const x00=a+(b-a)*u,x10=d+(e-d)*u,x01=f+(i-f)*u,x11=j+(k-j)*u,y0=x00+(x10-x00)*v,y1=x01+(x11-x01)*v;
    g[0]=((b-a)*(1-v)+(e-d)*v)*(1-w)+((i-f)*(1-v)+(k-j)*v)*w;g[1]=(x10-x00)*(1-w)+(x11-x01)*w;g[2]=y1-y0;const l=Math.sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2])||1;g[0]/=l;g[1]/=l;g[2]/=l;return y0+(y1-y0)*w;}
  return {at,g};
}

/* curl length in cm along the strand: never tighter than the strand can be drawn */
const perOf=(sp,L)=>Math.max(sp.per||4,L*100/((sp.wave==='wavy')?5:9));
const VERT=`
attribute vec4 aG;attribute vec4 aO;attribute vec4 aR;attribute vec4 aF;attribute vec4 aS;attribute vec2 aT;
uniform highp sampler2D uGuides;uniform mat3 uHead;uniform mat4 uHM;uniform vec3 uHC;uniform vec2 uRes;uniform vec4 uCurl;uniform vec4 uFx;uniform float uFar,uClip,uThick,uWidth,uMinPx,uTime,uShift,uVol,uGrey,uHlAmt,uWet,uTipAmt;uniform vec3 uRoot,uMid,uTip,uHl,uKeyDir;uniform vec4 uHat;uniform float uHatH,uHatZ;float gHat=-1.;
varying vec3 vTan;varying vec3 vHC;varying vec4 vH;varying float vCov;
float hh(float n){return fract(sin(n*91.3458)*47453.5453);}
vec4 gN(float g,float i){return texelFetch(uGuides,ivec2(int(clamp(i,0.,${K-1}.)),int(g)),0);}
vec4 gAt(float g,float t,out vec3 d){float f=t*${K-1}.,i=min(floor(f),${K-2}.),u=f-i;vec4 a=gN(g,i-1.),b=gN(g,i),c=gN(g,i+1.),e=gN(g,i+2.);if(i<.5)a=2.*b-c;if(i>${K-3}.5)e=2.*c-b;
 vec4 m=(c-a)*.5,n=(e-b)*.5;float u2=u*u,u3=u2*u;d=((6.*u2-6.*u)*b+(3.*u2-4.*u+1.)*m+(6.*u-6.*u2)*c+(3.*u2-2.*u)*n).xyz;return (2.*u3-3.*u2+1.)*b+(u3-2.*u2+u)*m+(3.*u2-2.*u3)*c+(u3-u2)*n;}
vec3 strand(float u,out vec3 T,out float s,out float t){
 t=mix(aT.x,aT.y,u);vec3 w=vec3(aG.w,aO.w,0.);w.z=1.-w.x-w.y;float cl=uFx.x*smoothstep(mix(.08,.0,step(.5,uFx.z)),mix(.85,.4,step(.5,uFx.z)),u)*smoothstep(.008,.045,aT.y*gN(aG.x,17.).w);w=mix(w,vec3(1.,0.,0.),cl);
 vec3 d0,d1,d2;vec4 p0=gAt(aG.x,t,d0);vec4 p=p0*w.x;vec3 d=d0*w.x;
 if(aS.x<.5){p+=gAt(aG.y,t,d1)*w.y+gAt(aG.z,t,d2)*w.z;d+=d1*w.y+d2*w.z;}
 T=normalize(d+vec3(0.,-1e-6,0.));s=p.w;vec3 q=p.xyz;
 vec3 ref=aF.xyz;vec3 U=normalize(ref-T*dot(ref,T)+vec3(1e-6,0.,0.)),W=cross(T,U);
 vec3 off=aO.xyz;float ph=aR.w*6.2832,gph=hh(aG.x+3.)*6.2832;if(uFx.z>.01){/* waves run through neighbouring locks together; curls only loosely */vec3 g0=gN(aG.x,0.).xyz;gph=gph*mix(.16,.5,step(.5,uFx.z))+dot(g0,vec3(38.,52.,44.));}
 if(aS.x>.5){ /* braid, rope and wrapped sections: the strand rides one guide */
  float ds=max(0.,p.w-gN(aG.x,aT.x*${K-1}.).w),j=smoothstep(0.,.022,ds),R=aS.w*(1.-.55*smoothstep(.55,1.,u));vec2 c;
  if(aS.x<4.5){float f=6.2832*(s/(R*5.4)+(aS.x-1.)/3.);c=vec2(sin(f)*.56,sin(f*2.)*.3)*R+aS.yz*R*.46;}
  else if(aS.x<5.5){float f=s/(R*2.6);c=mat2(cos(f),sin(f),-sin(f),cos(f))*aS.yz*R;c*=1.+.12*sin(s/R*1.7+gph);}
  else c=aS.yz*R;
  q+=mix(off,U*c.x+W*c.y,j);
 }else{
  // For tied tails the guides meet at node 7. Root offsets/curl must meet there too,
  // otherwise a diffuse bundle hangs beside its elastic instead of passing through it.
  float tie=aS.w>0.?smoothstep(.20,.40,t)*(1.-smoothstep(.46,.67,t)):0.;
  float keep=mix(1.,mix(.55,.13,uFx.z),cl);q+=off*keep*mix(1.,.12,tie);
  float grow=smoothstep(0.,uCurl.z*.14+.0015,s);q+=aR.xyz*uVol*grow*mix(1.,.22,tie);
  float am=uCurl.x*(.75+.5*hh(aG.x+5.))*smoothstep(0.,uCurl.z,s),f=6.2832*s/uCurl.y*mix(1.,.82+.36*hh(aG.x+9.),mix(.35,1.,step(.5,uFx.z)))+gph+(aR.w-.5)*uCurl.w;q+=(U*cos(f)+W*sin(f))*am*mix(1.,.12,tie);
 }
 float fz=uFx.y*(aR.w>.985?1.9:1.)*smoothstep(0.,.03,s);q+=(U*sin(s*170.*(.6+aR.w)+ph*7.)+W*cos(s*143.*(1.3-aR.w*.6)+ph*5.))*fz*.0007;q+=(U*sin(s*41.+ph*3.)+W*sin(s*33.+ph*11.))*fz*.0028;
 if(uHat.w<50.){/* under a hat: gone above the rim, pressed to the head just below it */gHat=dot(uHat.xyz,q)-uHat.w;float below=-gHat;gHat=min(gHat,uHatH-gHat);if(uHatH<5.){/* a headband holds the fringe back: what grows in front of the ears and above the band does not hang over the face in stubs */vec3 rt=gN(aG.x,0.).xyz;if(rt.z>uHatZ&&dot(uHat.xyz,rt)>uHat.w)gHat=max(gHat,below);}}
 T=uHead*T;return (uHM*vec4(q,1.)).xyz;}
`;
const VMAIN=`
 vec3 hT0;float hs,ht;float hu=position.x;vec3 hP=strand(hu,hT0,hs,ht);vec3 hTx;float h1,h2;float he=hu>.97?-.03:.03;vec3 hP2=strand(hu+he,hTx,h1,h2);vec3 hT=normalize((hP2-hP)*sign(he)+hT0*1e-6);
 vec3 hOut=hP-uHC;hOut.y*=mix(1.,.25,smoothstep(.02,-.1,hOut.y));hOut=normalize(hOut);`;
const VPROJ=`
 vec4 mvPosition=modelViewMatrix*vec4(hP,1.);gl_Position=projectionMatrix*mvPosition;
 {vec4 c2=projectionMatrix*modelViewMatrix*vec4(hP+hT*.002,1.);vec2 sd=(c2.xy/c2.w-gl_Position.xy/gl_Position.w)*uRes;sd=length(sd)<1e-5?vec2(0.,1.):normalize(sd);
  float px=projectionMatrix[1][1]*uRes.y*.5/gl_Position.w,hw=uWidth*aF.w*(1.-.8*smoothstep(.72,1.,hu))*px;float pony=step(.5,aS.w)*(1.-step(.5,aS.x))*smoothstep(.38,.51,ht)*(1.-.8*smoothstep(.83,1.,hu));hw*=1.+.75*pony;vCov=mix(1.,clamp(hw/uMinPx*1.5,.3,1.),max(uFx.w,smoothstep(.55,1.,hu)));vCov=max(vCov,.85*pony);vCov*=1.-smoothstep(-.0015,.0015,gHat);/* a clipped hair is far finer than a pixel: let the skin show through it, or a fade turns into pepper */vCov*=mix(1.,mix(.42,1.,smoothstep(.004,.02,gN(aG.x,17.).w*aT.y)),uClip);vCov=max(vCov,uFar);hw=max(hw,uMinPx*(1.-.45*smoothstep(.8,1.,hu))*(1.+.45*pony))*uThick;gl_Position.xy+=vec2(-sd.y,sd.x)*position.y*hw/uRes*gl_Position.w;}
`;
const FRAG=`
varying vec3 vTan;varying vec3 vHC;varying vec4 vH;varying float vCov;uniform float uShine,uWet,uSky;
#define HP 3.14159265
float hG(float b,float t){return exp(-.5*t*t/(b*b))/(2.50663*b);}
float hF(float c){return .0465+.9535*pow(1.-saturate(c),5.);}
vec3 hairBsdf(vec3 L,vec3 V,vec3 T,vec3 N,vec3 C,float rough,float vis,float back){
 float sL=clamp(dot(T,L),-1.,1.),sV=clamp(dot(T,V),-1.,1.),cD=cos(.5*abs(asin(sV)-asin(sL)));
 vec3 Lp=L-sL*T,Vp=V-sV*T;float cP=dot(Lp,Vp)/sqrt(dot(Lp,Lp)*dot(Vp,Vp)+1e-4),cHP=sqrt(saturate(.5+.5*cP));
 float n1=1.19/cD+.36*cD,B=rough*rough,sh=.05;vec3 o=vec3(0.);
 {float M=hG(B*1.41*max(cHP,.35),sL+sV+2.*sh);float N0=.25*cHP;o+=M*N0*hF(sqrt(saturate(.5+.5*dot(V,L))))*uShine*1.2;}
 {float M=hG(B*.5+.05,sL+sV-sh);float a=1./n1,h=cHP*(1.+a*(.6-.8*cP)),f=hF(cD*sqrt(saturate(1.-h*h)));vec3 Tp=pow(C,vec3(.5*sqrt(1.-min(h*a*h*a,.98))/cD));float rimE=1.-saturate(abs(dot(N,V)));o+=M*exp(-3.65*cP-3.98)*(1.-f)*(1.-f)*Tp*back*1.4*rimE*rimE;}
 {float M=hG(B*2.+.06,sL+sV-4.*sh);float f=hF(cD*.5);vec3 Tp=pow(C,vec3(.8/cD));o+=M*exp(17.*cP-16.78)*(1.-f)*(1.-f)*f*Tp*uShine*2.6;}
 {float kd=1.-abs(sL);vec3 fn=normalize(V-T*sV+N*.55);float w=saturate((dot(fn,L)+1.)*.25);float ds=mix(w,kd,.33);float lum=dot(C,vec3(.3,.59,.11));vec3 tint=pow(max(C/max(lum,.001),0.),vec3(1.-vis))*.9;o+=sqrt(C)*sqrt(C)*tint*ds*.62;}
 return max(o,0.);}
void hD(const in IncidentLight l,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){
 float wrap=saturate((dot(N,l.direction)+.55)/1.55);r.directDiffuse+=l.color*hairBsdf(l.direction,V,normalize(vTan),N,vHC,mix(.36,.22,uWet),1.,1.)*mix(.35,1.,wrap)*vH.x*3.14159/3.14159;}
#if NUM_RECT_AREA_LIGHTS > 0
void hRA(const in RectAreaLight a,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){
 vec3 d=a.position-P;float d2=dot(d,d);vec3 L=d/sqrt(d2);vec3 an=normalize(cross(a.halfWidth,a.halfHeight));float A=4.*length(a.halfWidth)*length(a.halfHeight),e=A*abs(dot(an,L))/max(d2,.1);
 float wrap=saturate((dot(N,L)+.45)/1.45);r.directDiffuse+=a.color*e*hairBsdf(L,V,normalize(vTan),N,vHC,mix(.44,.28,uWet),1.,.5)*wrap*vH.x;}
#endif
void hID(const in vec3 irr,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){r.indirectDiffuse+=irr*vHC*.42*vH.x*vH.x;/* open sky glances off every strand, so even black hair in the shade has shape */float sT=sqrt(saturate(1.-pow2(dot(normalize(vTan),V)))),up=saturate(.5+.5*dot(N,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));r.indirectSpecular+=irr*uSky*(.016*uShine+.16*vHC)*sT*sT*mix(.25,1.,up)*vH.x*vH.x;}
void hIS(const in vec3 rad,const in vec3 irr,const in vec3 crad,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){vec3 T=normalize(vTan);float s=sqrt(saturate(1.-pow2(dot(T,V))));r.indirectSpecular+=rad*(.012*uShine+.05*vHC)*s*vH.x;}
#undef RE_Direct
#define RE_Direct hD
#undef RE_Direct_RectArea
#define RE_Direct_RectArea hRA
#undef RE_IndirectDiffuse
#define RE_IndirectDiffuse hID
#undef RE_IndirectSpecular
#define RE_IndirectSpecular hIS
`;

/* `game`: the character is somebody else's to draw. {hide(on)} puts its card hair away, and strands are cut coarser because the head is rarely close */
export function createGpuHair({THREE,H,scene,mobile=false,game=null}){
  const V=THREE.Vector3,fxOf=()=>{const f={...HAIRFX,...((H.S.hair&&H.S.hair.fx)||{})};f.wind+=gust;return f;};let gust=0;
  let hair=null,beard=null,brow=null,wkey='',fields=null,fieldVer=-1,key='',bkey='',tier='High',time=0,hiddenCards=[],enabled=true,lod=1,colKey='';
  const stats={strands:0,guides:0,ms:0,build:0},I4=new THREE.Matrix4(),hb=()=>H.bones.findIndex(b=>b.name==='head'),tb=()=>H.bones.findIndex(b=>b.name==='spine01');
  const hex=h=>new THREE.Color(h);
  const below=(y0,f)=>({g:f.g,at:(x,y,z)=>y>y0?9:f.at(x,y,z)});
  function ensureFields(){
    if(fields&&fieldVer===H.measure.version)return;fieldVer=H.measure.version;
    const g=H.body.geometry,P=g.attributes.position.array,I=H.fullIndex?H.fullIndex():g.index.array,n=P.length/3,N=new Float32Array(n*3);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const v of [a,b,c]){N[v]+=nx;N[v+1]+=ny;N[v+2]+=nz;}}
    for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l;}
    const eb=nm=>new V().setFromMatrixPosition(H.skeleton.boneInverses[H.bones.findIndex(b=>b.name===nm)].clone().invert()),L=eb('eye.L'),R=eb('eye.R'),em=L.clone().add(R).multiplyScalar(.5),ip=L.distanceTo(R)||.062,hc=new V(em.x,em.y+.03,em.z-.075),used=new Uint8Array(n);for(const i of I)used[i]=1;
    const head=[],body=[];for(let i=0;i<n;i++){if(!used[i])continue;const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(Math.abs(x-em.x)>.27||y<em.y-.62)continue;const out=(x-hc.x)*N[i*3]+(y-hc.y)*N[i*3+1]+(z-hc.z)*N[i*3+2];
      if(y>em.y-.17){if(Math.abs(x-em.x)<.13&&(out>.02||y<em.y-.1))head.push(i);}if(y<em.y-.1)body.push(i);}
    /* the field must know the skin between vertices too: scalp triangles are over a centimetre wide, and a point in the middle of one used to read as buried, which threw tufts of hair up */
    const dense=ids=>{const on=new Uint8Array(n);for(const i of ids)on[i]=1;const PP=[],NN=[],add=(...v)=>{let x=0,y=0,z=0,a=0,b=0,c=0;for(const i of v){x+=P[i*3];y+=P[i*3+1];z+=P[i*3+2];a+=N[i*3];b+=N[i*3+1];c+=N[i*3+2];}const k=v.length,l=Math.hypot(a,b,c)||1;PP.push(x/k,y/k,z/k);NN.push(a/l,b/l,c/l);};
      for(const i of ids)add(i);for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(!on[a]||!on[b]||!on[c])continue;const e=(u,v)=>(P[u*3]-P[v*3])**2+(P[u*3+1]-P[v*3+1])**2+(P[u*3+2]-P[v*3+2])**2,m=Math.max(e(a,b),e(b,c),e(c,a));if(m<2.5e-5)continue;add(a,b,c);add(a,b);add(b,c);add(c,a);if(m>9e-5){add(a,a,b,c);add(a,b,b,c);add(a,b,c,c);add(a,a,b);add(a,b,b);add(b,b,c);add(b,c,c);add(c,c,a);add(c,a,a);}}
      return [Float32Array.from(PP),Float32Array.from(NN),Array.from({length:PP.length/3},(_,i)=>i)];};
    fields={P,N,I,em,ip,hc,head:makeSDF(...dense(head),[em.x-.17,em.y-.2,em.z-.28],[em.x+.17,em.y+.22,em.z+.11],.0068),body:below(em.y-.075,makeSDF(...dense(body),[em.x-.27,em.y-.6,em.z-.3],[em.x+.27,em.y-.06,em.z+.16],.0115))};
  }

  /* ---- eyebrows: random roots on the fitted brow card, accepted where its artwork has hair ---- */
  const browMesh=()=>{let m=null;H.root.traverse(c=>{if(c.isMesh&&c.userData.kind==='eyebrows')m=c;});return m;};
  const browArt=new Map();
  function browAlpha(im,key){if(browArt.has(key))return browArt.get(key);const n=256,cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,n,n);const d=g.getImageData(0,0,n,n).data,a=new Float32Array(n*n);
    /* fill the gaps between painted hairs: what is wanted is the outline */
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,c=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=n||Y>=n||i*i+j*j>10)continue;const w=1/(1+.35*(i*i+j*j));s+=w*d[(Y*n+X)*4+3];c+=w;}a[y*n+x]=s/c/255;}
    browArt.set(key,a);return a;}
  function browSampler(o,r,q){
    const bm=o.mesh,g=bm.geometry,P=g.attributes.position.array,UV=g.attributes.uv.array,I=g.index.array,A=browAlpha(bm.material.map.image,bm.name),flip=bm.material.map.flipY,{em,ip,hc,head}=fields,cum=[];let tot=0;
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];tot+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;cum.push(tot);}
    const th=.34-.2*Math.min(1.6,o.bfx.thickness-1+.35),pick=()=>{for(let k=0;k<90;k++){const x=r()*tot;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<x)lo=m+1;else hi=m;}let u=r(),v=r();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,i=[I[lo*3],I[lo*3+1],I[lo*3+2]],U=w*UV[i[0]*2]+u*UV[i[1]*2]+v*UV[i[2]*2],Vv=w*UV[i[0]*2+1]+u*UV[i[1]*2+1]+v*UV[i[2]*2+1];
        const al=A[Math.min(255,Math.max(0,Math.floor((flip?1-Vv:Vv)*256)))*256+Math.min(255,Math.max(0,Math.floor(U*256)))];if(al<th*(.5+r()))continue;
        const p=new V();for(const [j,f] of [[0,w],[1,u],[2,v]])p.set(p.x+P[i[j]*3]*f,p.y+P[i[j]*3+1]*f,p.z+P[i[j]*3+2]*f);return {p,al};}return null;};
    /* middle line of the brow, so hairs above it sweep down onto it and hairs below sweep up */
    const mid=[...Array(16)].map(()=>[0,0]);let lo=9,hi=0;for(let k=0;k<500;k++){const s=pick();if(!s)break;const Q=q(s.p),ax=Math.abs(Q[0]);lo=Math.min(lo,ax);hi=Math.max(hi,ax);const b=mid[Math.min(15,Math.floor(ax*12))];b[0]+=Q[1];b[1]++;}
    o.midAt=ax=>{const b=mid[Math.min(15,Math.floor(ax*12))];return b[1]?b[0]/b[1]:.4;};o.span=[lo,hi];
    const {N:BN,P:BP}=fields,near=[];for(let i=0;i<BP.length/3;i++){const y=(BP[i*3+1]-em.y)/ip,z=(BP[i*3+2]-em.z)/ip;if(y>.05&&y<.95&&z>-.4)near.push(i);}
    return()=>{const s=pick();if(!s)return null;const p=s.p;for(let k=0;k<3;k++){const d=head.at(p.x,p.y,p.z);p.x-=head.g[0]*d;p.y-=head.g[1]*d;p.z-=head.g[2]*d;}
      const b=[[1e9,0],[1e9,0],[1e9,0]];for(const i of near){const d=(BP[i*3]-p.x)**2+(BP[i*3+1]-p.y)**2+(BP[i*3+2]-p.z)**2;if(d<b[2][0]){b[2]=[d,i];b.sort((x,y)=>x[0]-y[0]);}}
      let ws=0;const w3=b.map(x=>{const w=1/(x[0]+1e-7);ws+=w;return w;}).map(w=>w/ws),n=new V();b.forEach(([,i],j)=>n.set(n.x+BN[i*3]*w3[j],n.y+BN[i*3+1]*w3[j],n.z+BN[i*3+2]*w3[j]));
      const Q=q(p),t=(Math.abs(Q[0])-lo)/Math.max(.1,hi-lo),L=(.0062+.0034*ss(0,.35,t)-.0036*ss(.6,1,t))*(.7+.55*r())*o.bfx.length;return {p,n:n.normalize(),q:Q,d:1,L,v3:b.map(x=>x[1]),w3,t};};
  }

  /* ---- grooming ---- */
  function groom(spec,o,seed){
    const {P,N,I,em,ip,hc,head,body}=fields,r=rng(seed*977+7),q=p=>[(p.x-em.x)/ip,(p.y-em.y)/ip,(p.z-em.z)/ip],beardy=!!o.beard,sp=spec.special||'',vol=o.fx.volume,LS=o.length||1;
    const shaped=beardy&&!o.brow&&shapedBeard(spec);
    const part=(spec.partSide||1)*(o.fx.part!=null?o.fx.part:(spec.part>=.9?.55:spec.part>=.3?.18:0)),whorl=new V(em.x+.008,em.y+ip*1.75,em.z-ip*1.95);
    const isFringe0=Q=>!beardy&&spec.fcut!=null&&Q[2]>-.42&&Q[1]>.95&&Math.abs(Q[0])<.86;
    const tris=[],cum=[];let tot=0;const E4=H.body.geometry.attributes.skinZone,earAt=v=>E4?E4.array[v*4+3]:9,FB=beardy&&!o.brow&&H.body.geometry.attributes.faceBase?H.body.geometry.attributes.faceBase.array:null,/* a beard is laid out on the face it was measured on, so its border keeps to the lips and jaw of every face */can=v=>[FB[v],FB[v+1],FB[v+2]],dens=beardy?(x,y,z,e)=>faceDensityAt(spec,x,y,z,e):(x,y,z,e)=>hairGeometryRootAt(x,y,z,spec,e);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(P[a]+P[b]+P[c])/3,cy=(P[a+1]+P[b+1]+P[c+1])/3,cz=(P[a+2]+P[b+2]+P[c+2])/3;if(cy<em.y-(beardy?ip*2.7:ip*2.3)||Math.abs(cx-em.x)>ip*1.7)continue;
      const out=(cx-hc.x)*N[a]+(cy-hc.y)*N[a+1]+(cz-hc.z)*N[a+2];if(out<(beardy?.0:.03))continue;const Q=[(cx-em.x)/ip,(cy-em.y)/ip,(cz-em.z)/ip];
      const ea=earAt(a/3),eb=earAt(b/3),ec=earAt(c/3);if(ea+eb+ec===0)continue;let m=FB?dens((FB[a]+FB[b]+FB[c])/3,(FB[a+1]+FB[b+1]+FB[c+1])/3,(FB[a+2]+FB[b+2]+FB[c+2])/3,(ea+eb+ec)/3):dens(...Q,(ea+eb+ec)/3);for(const [v,e] of [[a,ea],[b,eb],[c,ec]])m=Math.max(m,FB?dens(...can(v),e):dens((P[v]-em.x)/ip,(P[v+1]-em.y)/ip,(P[v+2]-em.z)/ip,e));if(m<=0)continue;
      /* more, finer roots where a photograph shows the scalp first: the front edge, the temples, round the ear and along the part */
      let wgt=1;if(isFringe0(Q))wgt+=2.2;if(spec.loose&&Q[2]>-.6&&Q[2]<-.05&&Math.abs(Q[0])>.72&&Q[1]<1.35&&Q[1]>.75)wgt+=1.2;if(!beardy&&!sp){const ax=Math.abs(Q[0]);wgt+=1.1*ss(-.75,-.2,Q[2])*(1-ss(1.35,1.75,Q[1]))+.9*ss(.8,1,ax)*(1-ss(.35,.8,Q[1]))*ss(-1.7,-1.4,Q[2]);if(spec.flow==='side'||spec.flow==='back'||spec.part)wgt+=1.3*(1-ss(.12,.5,Math.abs(Q[0]-part)))*ss(1,1.4,Q[1]);if(spec.fade&&spec.fade[0]<2.5)wgt+=1.5*(1-ss(.2,1,Q[1]-fadeLine(spec,Q[2])));wgt+=.8*(1-ss(.25,.6,Math.hypot(Q[0]-(whorl.x-em.x)/ip,Q[2]-(whorl.z-em.z)/ip)));}
      const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];tot+=wgt*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;cum.push(tot);tris.push(t);}
    if(!tris.length&&!o.brow)return null;
    const clip=!beardy&&spec.fade&&spec.fade[0]<2.5&&!sp; /* clipped styles: volume grows with length, so the short sides stay on the head */
    const sample=o.brow?browSampler(o,r,q):()=>{for(let g=0;g<40;g++){const x=r()*tot;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<x)lo=m+1;else hi=m;}const t=tris[lo];let u=r(),v=r();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
        const p=new V(w*P[a]+u*P[b]+v*P[c],w*P[a+1]+u*P[b+1]+v*P[c+1],w*P[a+2]+u*P[b+2]+v*P[c+2]),Q=FB?[0,1,2].map(k=>w*FB[a+k]+u*FB[b+k]+v*FB[c+k]):q(p),d=dens(...Q,w*earAt(a/3)+u*earAt(b/3)+v*earAt(c/3));if(d<=0||r()>(beardy?d*1.15:Math.pow(d,(spec.ln&&spec.ln[3]<.5)?1:2.1)*1.05))continue;const lipz=beardy&&Q[1]>-1.1&&Math.abs(Q[0])<.95&&Q[2]>-.6;const L=shaped?beardLengthAt(spec,Q,d,r(),LS):beardy?(lipz?(spec.jaw?Math.min(spec.len,.55+.1*spec.len):spec.len):spec.len)*.01*(.75+.5*r())*(.35+.65*d)*(lipz?1:spec.len>.6?.32+.68*ss(-.35,-1.45,Q[1]+.25*(1-ss(.5,1,Math.abs(Q[0])))):1)*LS:lenAt(...Q,spec,()=>.5)*.01*LS*edgeLen(Q,d,r)*(clip&&spec.lift<=5?.68+.64*r():1);if(beardy?L<(shaped?.00025:.0008):r()>ss(.0002,.0012,L))continue;
        return {p,n:new V(w*N[a]+u*N[b]+v*N[c],w*N[a+1]+u*N[b+1]+v*N[c+1],w*N[a+2]+u*N[b+2]+v*N[c+2]).normalize(),q:Q,d,L,v3:[a/3,b/3,c/3],w3:[w,u,v]};}return null;};
    const spread=(n,from=n*14)=>{const c=[];for(let i=0;i<from;i++){const s=sample();if(s)c.push(s);}const out=[],md=new Float32Array(c.length).fill(1e9);let cur=0;for(let k=0;k<Math.min(n,c.length);k++){out.push(c[cur]);let far=-1,fi=0;for(let i=0;i<c.length;i++){const d=c[i].p.distanceToSquared(c[cur].p);if(d<md[i])md[i]=d;if(md[i]>far){far=md[i];fi=i;}}cur=fi;}return out;};
    /* baby hair: at the front edge and the sideburns growth is shorter and finer than behind it */
    function edgeLen(Q,d,r){const f=ss(-.95,-.6,Q[2]);return d>.92||!f?1:1-f*(1-d)*(.35+.6*r());}
    /* where the hair is tied, in head space */
    const at=(x,y,z,out=.006)=>{const p=new V(em.x+x*ip,em.y+y*ip,em.z+z*ip),d=p.clone().sub(hc).normalize();p.copy(hc);for(let i=0;i<70;i++){p.addScaledVector(d,.003);if(head.at(p.x,p.y,p.z)>out)break;}return {p,n:d};};
    let ties=[];
    if(sp==='pony'||sp==='plait')ties=[at(...(spec.tie||[0,1.2,-2]))];else if(sp==='knot')ties=[at(...(spec.tie||[0,1.9,-1.5]))];
    else if(sp==='buns')ties=[at(1.15,2.0,-1.25),at(-1.15,2.0,-1.25)];else if(sp==='pigtails')ties=[at(1.35,-.1,-1.9),at(-1.35,-.1,-1.9)];
    else if(sp==='knots')ties=spread(26,900).filter(s=>s.d>.7).map(s=>({p:s.p.clone().addScaledVector(s.n,.007),n:s.n}));
    const inLoose=Q=>Q[2]>-.55&&Q[2]<-.12&&Math.abs(Q[0])>.78&&Q[1]<1.3&&Q[1]>.82;
    const tieFor=s=>{if(!ties.length||spec.loose&&inLoose(s.q))return -1;let b=0,bd=1e9;ties.forEach((t,i)=>{const d=ties.length===2?(Math.sign(t.p.x-em.x)===Math.sign(s.p.x-em.x)?0:1):s.p.distanceToSquared(t.p);if(d<bd){bd=d;b=i;}});return b;};
    let mode='',free=false;const isFringe=isFringe0;
    const flow=(p,Q,n)=>{let f;if(o.brow){const sg=Q[0]>=0?1:-1,ax=Math.abs(Q[0]),t=(ax-o.span[0])/Math.max(.1,o.span[1]-o.span[0]),rel=Q[1]-o.midAt(ax);f=new V(sg*lerp(.3,1,ss(-.02,.3,t)),lerp(1,-.38,ss(0,.8,t))-rel*7*ss(.05,.3,t),0);f.addScaledVector(n,-f.dot(n));return f.normalize();}if(beardy){const lz=Q[1]>-1.02&&Math.abs(Q[0])<.8;f=lz?new V((Q[0]>=0?1:-1)*Math.min(1,.3+Math.abs(Q[0])*(spec.jaw?1.6:spec.id==='handlebar'?4:1.1)),spec.id==='handlebar'?lerp(-.75,.35,ss(.35,.75,Math.abs(Q[0]))):spec.jaw?-.8:-1,.1):new V(-Math.sign(Q[0])*.12*ss(.6,1.2,Math.abs(Q[0])),-1,.28);f.addScaledVector(n,-f.dot(n));return f.lengthSq()<1e-7?f.set(0,-1,0):f.normalize();}const x=Q[0]-part,sg=x>=0?1:-1;if(mode==='fringe'){f=new V((p.x-em.x)*3.2,-.35,1);f.addScaledVector(n,-f.dot(n));return f.normalize();}if(mode==='loose'){f=new V((Q[0]>=0?1:-1)*.3,-1,.12*ss(1.3,.9,Q[1]));f.addScaledVector(n,-f.dot(n));return f.normalize();}
      switch(spec.flow){case'back':{const bk=ss(-1.0,-1.95,Q[2]);f=new V((p.x-em.x)*2.2*(1-bk),lerp(.1,-1.1,bk),lerp(-1,-.15,bk));break;} /* over the crown and then down: nothing on the back of a head can lie backwards */
        case'forward':f=new V(p.x-whorl.x,0,p.z-whorl.z).normalize();f.z+=.75;f.y-=.25;f.x+=sg*(spec.part||0)*.35;{const bk=ss(-1.05,-1.75,Q[2]);f.multiplyScalar(1-.85*bk);f.y-=bk;}break;
        case'side':{const front=ss(-.9,.9,Q[2]);const bk=ss(-2.1,-.9,Q[2]);f=new V(sg*lerp(.12,1-.25*front,bk),lerp(-1,-.35,bk),lerp(-.3,spec.top>8?-.34:.02,front));break;}
        case'up':{if(spec.lift>5){const u=ss(.5,1.9,Q[1]);return f=n.clone().multiplyScalar(1-.8*u).add(new V(0,u*1.4-.25*(1-u),0)).normalize();}const mid=spec.lift<=5?ss(.35,-.75,Q[2]):0;f=new V((p.x-em.x)*1.5,lerp(1,.15,mid),lerp(.55,-1,mid));if(spec.lift<=5){const bk=ss(-1.0,-1.8,Q[2]),sd=ss(.75,1.1,Math.abs(Q[0]))*(1-ss(1.15,1.6,Q[1]))*(1-bk);f.multiplyScalar(1-Math.max(bk,sd));f.y-=bk*1.1+sd*.7;f.z-=bk*.25+sd*.55;}break;}default:if(spec.lift>5){f=p.clone().sub(hc).normalize();return f.addScaledVector(n,.6).normalize();}f=new V(p.x-whorl.x,-.2,p.z-whorl.z+.004);}
      f.addScaledVector(n,-f.dot(n));if(f.lengthSq()<1e-7)f.set(0,-1,0).addScaledVector(n,n.y);return f.normalize();};
    const down=new V(0,-1,0),fwd=spec.flow==='forward'||spec.flow==='crown'&&spec.top<14,face=!beardy,g=head.g,bg=body.g;
    /* keep strands out of the skull, the shoulders and (unless there is a fringe) the face */
    const wears=k=>H.S[k]&&H.S[k].style&&H.S[k].style!=='none',room=wears('outer')?.022:wears('top')||wears('suit')?.012:0;
    const clear=(p,floor,reach=1)=>{let d=head.at(p.x,p.y,p.z);if(d<floor){const f=Math.min(floor-d,.004);p.x+=g[0]*f;p.y+=g[1]*f;p.z+=g[2]*f;}
      if(beardy&&spec.len<3||reach<.035)return; /* hair too short to reach a collar: the neck it grows from must not push it out */d=body.at(p.x,p.y,p.z);const bf=.006+floor*.6+room*ss(-2.4,-3.1,(p.y-em.y)/ip);if(d<bf){p.x+=bg[0]*(bf-d);p.y+=bg[1]*(bf-d);p.z+=bg[2]*(bf-d);}
      if(face&&!free){const y=(p.y-em.y)/ip,z=(p.z-em.z)/ip;if(y<1.25&&z>-.6){const w=ip*(1.16+.1*ss(.9,-1.2,y))*ss(1.35,.75,y),x=p.x-em.x;if(Math.abs(x)<w)p.x=em.x+(x>=0?1:-1)*lerp(Math.abs(x),w,(mode==='loose'?.3:.8)*ss(-.6,-.25,z));}
        /* and behind the cheekbone, so in profile the face stays open */
        if(mode!=='loose'){const zl=-.5-.22*ss(.7,-.3,y)+.3*ss(-1.2,-2.2,y);if(y<1&&z>zl)p.z-=ip*Math.min(.09,(z-zl)*.45)*ss(1,.6,y);}}};
    const em0=0,top=Q=>ss(-1.7,1.9,Q[1]);
    function march(s,tie,hang){
      const fr=isFringe(s.q);free=fr||fwd&&(s.q[2]>-.62&&Math.abs(s.q[0])<.8&&s.q[1]>.9);const lash=.3+.3*r();mode=fr?'fringe':spec.loose&&!tie&&s.q[1]>.7?'loose':'';const cut=fr?spec.fcut+.03*Math.abs(s.q[0]):spec.cut!=null?spec.cut+(spec.slope||0)*(s.q[2]+1):null;if(cut!=null)s.L=cut<-1.9?.5:.36;
      const L=s.L,M=Math.max(8,Math.min(cut!=null?84:64,Math.round(L/.006))),h=L/M,pts=[s.p.clone()],lift=(spec.lift||0)*.01*vol*(clip?Math.min(1,Math.pow(L*100/Math.max(1,spec.top*.75),1.3)):1),layer=.0016+(.002+.0085*top(s.q)*ss(.03,.16,L))*vol,n=s.n.clone(),p=s.p.clone(),d=new V();let split=0;
      const short=1-ss(.02,.07,L);
      if(shaped){
        // The scalp solver pulls all regions below the eyes straight down.
        // Facial growth needs its own directions and a softer, rounded jaw.
        const normal=n.toArray();
        for(let i=1;i<=M;i++){
          const t=(i-.5)/M;
          d.fromArray(beardDirectionAt(spec,s.q,normal,t));
          p.addScaledVector(d,h);clear(p,.0008+Math.min(.002,L*.10)*ss(0,.40,t),s.L);
          pts.push(p.clone());
        }
        return {pts,split:0,pin:0};
      }
      if(tie){ /* comb over the skull to the tie, then let go */
        const T=tie.p,lay=.0025+.0045*r();d.copy(n).multiplyScalar(.5);let len=0;for(let i=0;i<120;i++){const to=T.clone().sub(p),dist=to.length();if(dist<.008)break;to.multiplyScalar(1/dist);head.at(p.x,p.y,p.z);const m=new V(...g);if(dist>.03)to.addScaledVector(m,-to.dot(m)*.9);d.lerp(to.normalize(),.42).normalize();p.addScaledVector(d,Math.min(.0055,dist));clear(p,lay*ss(0,.012,len)*ss(.004,.03,dist)+.0012);len+=.0055;pts.push(p.clone());}
        if(hang!=='bun'&&p.distanceTo(T)<.025)pts.push(T.clone());
        split=pts.length-1;const e1=new V().crossVectors(tie.n,down).normalize(),e2=new V().crossVectors(tie.n,e1),a=r()*6.283,rr=Math.sqrt(r()),ox=Math.cos(a)*rr,oy=Math.sin(a)*rr;
        if(hang==='bun'){const Rb=(sp==='knots'?.0105:sp==='buns'?.027:.031)*Math.sqrt(vol),turn=(r()<.5?1:1)*(1.6+r()*.8),a0=r()*6.283,c=T.clone().addScaledVector(tie.n,Rb*.62),phi=r()*6.283;for(let i=1;i<=36;i++){const u=i/36,A=a0+turn*6.283*u,f=phi+u*3.2,rad=Rb*(.56+.44*Math.cos(f)*(.75+.25*rr))*ss(0,.12,u),ht=Rb*.6*Math.sin(f)*(.75+.25*rr);pts.push(c.clone().addScaledVector(e1,Math.cos(A)*rad).addScaledVector(e2,Math.sin(A)*rad).addScaledVector(tie.n,ht-(1-ss(0,.12,u))*Rb*.6));}return {pts,split:pts.length-1,pin:1};}
        /* tail: one shared centre path, each guide keeps its place in the bundle */
        const TL=L*(sp==='plait'?.92:.9+.14*r()),mm=44,st=TL/mm,c=T.clone(),dir=tie.n.clone().multiplyScalar(1).addScaledVector(down,-.12).normalize();
        for(let i=1;i<=mm;i++){const u=i/mm,s2=i*st;dir.lerp(down,1-Math.exp(-st/.035)).normalize();c.addScaledVector(dir,st);let w=(.0075+.021*ss(0,.09,s2)*(1-.55*ss(.55,1,u)))*Math.sqrt(vol);const bd=body.at(c.x,c.y,c.z),bf=.012+w*.7;if(bd<bf){c.x+=bg[0]*(bf-bd);c.y+=bg[1]*(bf-bd);c.z+=bg[2]*(bf-bd);}const hd=head.at(c.x,c.y,c.z);if(hd<w*.8){const k=(w*.8-hd)*.5;c.x+=g[0]*k;c.y+=g[1]*k;c.z+=g[2]*k;}
          if(sp==='plait')w*=0;const X=new V(1,0,0),Z=new V().crossVectors(X,dir).normalize();pts.push(c.clone().addScaledVector(X,ox*w*1.15).addScaledVector(Z,oy*w*.8));}
        return {pts,split,pin:1};}
      const f0=flow(p,s.q,n);const cb=clip&&spec.lift<=5?ss(-.9,-1.7,s.q[2]):0;d.copy(n).multiplyScalar(o.brow?.3:(.45+Math.min(1.6,lift*32)+short*.2)*(1-.6*cb)).addScaledVector(f0,.75).normalize();
      for(let i=1;i<=M;i++){const t=i/M,sl=i*h,Q=q(p),hd=head.at(p.x,p.y,p.z),m=new V(...g),near=1-ss(.02,.06,hd);let f=flow(p,Q,m);
        const G=Math.min(.97,spec.grav*ss(.0,.09,sl)*(1.05-.35*short)),below=ss(.1,-1.2,Q[1]);
        const tgt=f.multiplyScalar((1-G)*(1-below)*(spec.flow==='up'?lerp(1,.35,t):1)).addScaledVector(down,G+below*.8).addScaledVector(m,lift*26*Math.pow(1-t,1.2)*(1-G*.6)+(spec.grav<.05?.8:0)*(1-cb));if(cb)tgt.addScaledVector(down,cb*.7);
        if(spec.flow==='up'&&cb<.5)tgt.z-=1.5*t*t*(1-.4*ss(0,1,Q[2])); /* quiffs and pompadours roll back at the ends */
        tgt.addScaledVector(m,-.12*near*G);d.lerp(tgt.normalize(),1-Math.exp(-h/(.008+.006*L/.3)));d.normalize();
        /* below the ears hair hangs close to the neck instead of standing out like a tent */
        if(Q[1]<.3&&L>.09){const ox=p.x-em.x,oz=p.z-(em.z-.07),l=Math.hypot(ox,oz)||1,k=.34*ss(-1.75,-1.1,Q[2])*ss(.3,-.9,Q[1])*(1-ss(-2.0,-2.8,Q[1]))*ss(.074,.1,l);d.x-=ox/l*k;d.z-=oz/l*k;d.normalize();}
        /* on top of a shoulder a lock slides off to the front or the back, never out along the arm */
        if(Q[1]<-1.6){const bd=body.at(p.x,p.y,p.z);if(bd<.05&&bg[1]>.2){const fr=s.q[2]>-.95?1:-1,k=.55*(1-ss(.02,.05,bd));d.z+=fr*k;d.x-=Math.sign(p.x-em.x)*k*.55;d.normalize();}}
        const prev=p.clone();p.addScaledVector(d,h);clear(p,layer*ss(0,.03,sl)+lift*.35*ss(0,.05,sl)*(1-below)+.0009,s.L);const e=p.clone().sub(prev).normalize();p.copy(prev).addScaledVector(e,h);d.lerp(e,.6).normalize();pts.push(p.clone());
        if(free&&!fr&&i>4&&(p.y-em.y)/ip<lash&&p.z>em.z-.55*ip){s.L=i*h;break;}
        if(cut!=null&&i>4&&(p.y-em.y)/ip<em0+cut){s.L=i*h;break;}}
      /* hair has no corners: ease out what the coarse collision field put in */
      for(let it=0;it<(L>.06?6:2);it++)for(let i=2;i<pts.length-1;i++)pts[i].multiplyScalar(.5).addScaledVector(pts[i-1],.25).addScaledVector(pts[i+1],.25);
      return {pts,split:0,pin:0};}
    /* ---- guides ---- */
    const sectioned=['cornrows','box','locs'].includes(sp)||sp==='plait',G=[],secR=sp==='box'?.0043:sp==='locs'?.0052*Math.sqrt(vol):.006;
    if(sp==='cornrows'){const lanes=spec.lanes||11;for(let k=0;k<lanes;k++){const ph=(k/(lanes-1)-.5)*2*1.02,row=[];for(let th=.35;th<3.75;th+=.045){const dir=new V(Math.sin(ph),Math.cos(ph)*Math.sin(th),Math.cos(ph)*Math.cos(th)),p=hc.clone();let ok=0;for(let i=0;i<80;i++){p.addScaledVector(dir,.002);if(head.at(p.x,p.y,p.z)>.0035){ok=1;break;}}if(!ok)continue;const Q=q(p);if(hairGeometryRootAt(...Q,spec)<.5){if(row.length)break;continue;}row.push(p.clone());}
        if(row.length<6)continue;if(spec.gather){/* the rows of each half run together behind the ear; the middle one carries on as the plait */
          const sg=ph>=0?1:-1,[gx1,gy1,gz1]=spec.gather,T=at(sg*gx1,gy1,gz1,.009).p,main=k===(sg>0?lanes-2:1),n0=row.length,A=row[n0-1].clone(),dirA=A.clone().sub(row[Math.max(0,n0-4)]).normalize().multiplyScalar(A.distanceTo(T)*.5);for(let i=1;i<=16;i++){const u=i/16,p=A.clone().addScaledVector(dirA,u*(1-u)*1.6).lerp(T,u*u*(3-2*u));clear(p,.0045);row.push(p);}
          const split=row.length-1,p=T.clone(),d=new V(sg*.35,-1,.1).normalize(),TL=main?(spec.back||30)*.01*LS:.012;for(let i=0;i<34;i++){const Q=q(p);d.lerp(new V(sg*.12*(1-ss(-1.2,-2.6,Q[1])),-1,Q[1]<-1.5?.75*(1-ss(-.2,.7,Q[2])):.35),.3).normalize();p.addScaledVector(d,TL/34);clear(p,.011);row.push(p.clone());}G.push({root:row[0],q:q(row[0]),pts:row,split,pin:1,L:TL,row:1});continue;}
        const split=row.length-1,s={L:(spec.back||12)*.01*LS,p:row[split],q:q(row[split])};const p=row[split].clone(),d=row[split].clone().sub(row[split-1]).normalize();for(let i=0;i<26;i++){d.lerp(down,.3).normalize();p.addScaledVector(d,s.L/26);clear(p,.005);row.push(p.clone());}G.push({root:row[0],q:q(row[0]),pts:row,split,pin:1,L:s.L,row:1});}}
    else{const nG=o.brow?150:beardy?(mobile?110:230):sp==='box'?150:sp==='locs'?110:mobile?170:['curly','coily','afro'].includes(spec.wave)?460:340;
      const seeds=spread(nG);
      /* a row of guides on each side of the part, so hair leaves it cleanly in both directions */
      if(!beardy&&!sp&&spec.flow==='side'){for(let i=0,k=0;i<(mobile?2500:6000)&&k<(mobile?24:56);i++){const s=sample();if(!s)break;const dx=Math.abs(s.q[0]-part);if(s.q[1]<1.05||dx>.09||seeds.some((e,j)=>j>=nG-5&&e.p.distanceToSquared(s.p)<3e-5&&(e.q[0]-part)*(s.q[0]-part)>0))continue;seeds.push(s);k++;}}
      for(const s of seeds){const ti=tieFor(s),m=march(ti<0&&spec.loose?Object.assign(s,{L:spec.loose*.01*LS*(.7+.5*r())}):s,ti>=0?ties[ti]:null,['knot','buns','knots'].includes(sp)?'bun':'tail');G.push({root:s.p,n:s.n,q:s.q,L:s.L,tie:ti,v3:s.v3,w3:s.w3,...m});}}
    const rowsN=G.length;
    if(sp==='cornrows'&&rowsN){ /* between the rows hair is combed flat into the nearest braid, a little ahead of where it grows */
      for(const s of spread(mobile?150:320)){let bd=1e9,br=0,bi=0;for(let a=0;a<rowsN;a++){const R=G[a].pts,m=G[a].split;for(let i=0;i<=m;i++){const d=R[i].distanceToSquared(s.p);if(d<bd){bd=d;br=a;bi=i;}}}
        const R=G[br],T=R.pts[Math.min(R.split,bi+3+Math.round(Math.sqrt(bd)/.0022))],pts=[s.p.clone()],p=new V();const D0=s.p.distanceTo(T);if(D0<.003||D0>.085)continue;for(let i=1;i<=10;i++){p.copy(s.p).lerp(T,i/10);clear(p,.0009+.0008*r());pts.push(p.clone());}G.push({root:s.p,q:s.q,pts,split:pts.length-1,pin:1,L:D0,feed:br+1});}}
    if(!G.length)return null;
    /* resample to K nodes; tied hair keeps enough nodes for both halves */
    const nG=G.length,rest=new Float32Array(nG*K*3),arc=new Float32Array(nG*K),pin=new Uint8Array(nG);
    G.forEach((e,gi)=>{const c=[0];for(let i=1;i<e.pts.length;i++)c.push(c[i-1]+e.pts[i].distanceTo(e.pts[i-1]));const Lt=c[c.length-1]||1e-4,Ls=e.split?c[e.split]:0,bun=e.pin&&e.split===e.pts.length-1,ns=e.pin&&!bun?7:0,set=beardy&&spec.len<2.6;pin[gi]=bun||set||e.feed?K-1:ns;let j=1;
      for(let k=0;k<K;k++){const s=ns?(k<=ns?Ls*k/ns:Ls+(Lt-Ls)*(k-ns)/(K-1-ns)):Lt*Math.pow(k/(K-1),Lt>.1?1.35:1);while(j<c.length-1&&c[j]<s)j++;const u=Math.min(1,Math.max(0,(s-c[j-1])/((c[j]-c[j-1])||1)));const p=e.pts[j-1].clone().lerp(e.pts[j],u);rest[(gi*K+k)*3]=p.x;rest[(gi*K+k)*3+1]=p.y;rest[(gi*K+k)*3+2]=p.z;arc[gi*K+k]=s;}});
    const tipGap=(a,b)=>{const i=(a*K+K-1)*3,j=(b*K+K-1)*3,k=(a*K+(K>>1))*3,l=(b*K+(K>>1))*3;return Math.max(Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2]),1.4*Math.hypot(rest[k]-rest[l],rest[k+1]-rest[l+1],rest[k+2]-rest[l+2]));};
    const sideOf=e=>spec.flow==='side'||(sp==='bangs')?(e.q[0]-part>=0?1:-1):0,grp=e=>shaped?(beardLipRoot(e.q)?(e.q[0]<0?10:11):12):isFringe(e.q)?9:(e.tie>=0&&e.tie!=null?20+e.tie:sideOf(e)*(e.q[1]>.9?1:0));
    const gr=G.map(grp),same=(a,b)=>a===b||(a<9&&b<9&&a>-2&&b>-2&&(a===0||b===0));
    /* neighbours comb together */
    if(!sectioned&&!beardy)for(let it=0;it<2;it++){const cp=rest.slice();for(let a=0;a<nG;a++){if(pin[a]===K-1)continue;const nb=[];for(let b=0;b<nG;b++)if(b!==a&&gr[a]===gr[b]){const d=G[a].root.distanceToSquared(G[b].root);nb.push([d,b]);}nb.sort((x,y)=>x[0]-y[0]);const l=nb.slice(0,5).filter(x=>x[0]<.0011&&tipGap(a,x[1])<.05+.1*G[a].L);if(!l.length)continue;
      for(let k=1;k<K;k++)for(let c=0;c<3;c++){let m=0;for(const [,b] of l)m+=cp[(b*K+k)*3+c]-cp[b*K*3+c];const w=.5*ss(0,.35,k/K),i=(a*K+k)*3+c;rest[i]=cp[i]*(1-w)+(cp[a*K*3+c]+m/l.length)*w;}}}
    const v=new V();for(let i=0;i<nG*K;i++){if(i%K===0||pin[i/K|0]===K-1)continue;v.fromArray(rest,i*3);free=!!(fwd||isFringe(G[i/K|0].q));clear(v,.0012,G[i/K|0].L);v.toArray(rest,i*3);}
    for(let a=0;a<nG;a++){let s=0;for(let k=1;k<K;k++){const i=(a*K+k)*3;s+=Math.hypot(rest[i]-rest[i-3],rest[i+1]-rest[i-2],rest[i+2]-rest[i-1]);arc[a*K+k]=s;}}
    /* ---- strands ---- */
    const n=o.count,A={G:new Float32Array(n*4),O:new Float32Array(n*4),R:new Float32Array(n*4),F:new Float32Array(n*4),S:new Float32Array(n*4),T:new Float32Array(n*2)},cv=[];
    const refs=G.map((e,a)=>{const x=rest[(a*K+K-1)*3]-rest[a*K*3],y=rest[(a*K+K-1)*3+1]-rest[a*K*3+1],z=rest[(a*K+K-1)*3+2]-rest[a*K*3+2],m=new V(x,y,z).normalize(),R=Math.abs(m.z)<.75?new V(0,0,1):new V(1,0,0);return e.row||sp==='plait'?(e.row?new V(1,0,0):new V(1,0,0)):R.addScaledVector(m,-R.dot(m)).normalize();});
    const Lx=Math.max(...G.map(e=>e.L));const gx=new Float32Array(nG*3);G.forEach((e,i)=>e.root.toArray(gx,i*3));let m=0;const tubes=sp==='plait';
    for(let i=0;i<n;i++){const s=sample();if(!s)continue;const x=s.p.x,y=s.p.y,z=s.p.z,e={q:s.q,tie:tieFor(s)},eg=grp(e);let b0=-1,b1=-1,b2=-1,d0=1e9,d1=1e9,d2=1e9,t0=0;
      let feed=0;if(sp==='cornrows'){let e2=1e9;for(let a=0;a<rowsN;a++){const was=b0,wd=d0;for(let k=0;k<=pin[a];k++){const j=(a*K+k)*3,d=(rest[j]-x)**2+(rest[j+1]-y)**2+(rest[j+2]-z)**2;if(d<d0){d0=d;b0=a;t0=k/(K-1);}if(a!==b0||was<0){}if(d<e2&&b0!==a)e2=d;}if(b0===a&&was>=0)e2=Math.min(e2,wd);}
        if(d0>.00007&&Math.sqrt(e2)-Math.sqrt(d0)<.0032&&y>em.y+ip*.4)continue; /* the parting between two rows stays clean */
        if(d0>.00007&&rowsN<nG||i%6<1){feed=b0+1;d0=1e9;b0=-1;for(let a=rowsN;a<nG;a++){if(G[a].feed!==feed)continue;const d=(gx[a*3]-x)**2+(gx[a*3+1]-y)**2+(gx[a*3+2]-z)**2;if(d<d0){b2=b1;d2=d1;b1=b0;d1=d0;b0=a;d0=d;}else if(d<d1){b2=b1;d2=d1;b1=a;d1=d;}}if(b0<0||d0>.0009)continue;t0=0;}}
      else for(let a=0;a<nG;a++){if(!same(gr[a],eg))continue;const d=(gx[a*3]-x)**2+(gx[a*3+1]-y)**2+(gx[a*3+2]-z)**2;if(d<d0){b2=b1;d2=d1;b1=b0;d1=d0;b0=a;d0=d;}else if(d<d1){b2=b1;d2=d1;b1=a;d1=d;}else if(d<d2){b2=a;d2=d;}}
      if(b0<0)continue;if(b1<0)b1=b0;if(b2<0)b2=b0;{const lim=.022+.16*s.L;if(tipGap(b0,b1)>lim)b1=b0;if(tipGap(b0,b2)>lim)b2=b0;}
      if(!beardy&&!fwd&&!spec.loose&&!isFringe(s.q)&&s.q[2]>-.7&&!sp){let bad=0;for(const k of [4,6,8,10,12]){const c=j=>rest[(b0*K+k)*3+j]-gx[b0*3+j]+s.p.getComponent(j);const Q=[(c(0)-em.x)/ip,(c(1)-em.y)/ip,(c(2)-em.z)/ip];if(Q[2]>-.32&&Q[1]<.98&&Q[1]>-1.5&&Math.abs(Q[0])<.98)bad=1;}if(bad)continue;}
      const sec=!feed&&(sp==='cornrows'||sp==='box'||sp==='locs'),w0=1/(d0+4e-6),w1=1/(d1+4e-6),w2=1/(d2+4e-6),ws=w0+w1+w2,W0=sec?1:w0/ws,W1=sec?0:w1/ws,W2=1-W0-W1,k0=Math.round(t0*(K-1)),j=(a,c)=>rest[(a*K+k0)*3+c];
      A.G.set([b0,b1,b2,W0],m*4);A.O.set([x-(j(b0,0)*W0+j(b1,0)*W1+j(b2,0)*W2),y-(j(b0,1)*W0+j(b1,1)*W1+j(b2,1)*W2),z-(j(b0,2)*W0+j(b1,2)*W1+j(b2,2)*W2),W1],m*4);
      let sx,sy,sz;do{sx=r()*2-1;sy=r()*2-1;sz=r()*2-1;}while(sx*sx+sy*sy+sz*sz>1);if(!o.brow&&!beardy&&!sp){const k=Math.min(1,s.L/.03);sx*=k;sy*=k;sz*=k;} /* room between hairs grows with their length: stubble has none */A.R.set([sx,sy,sz,r()],m*4);
      /* a strand copies the shape of guides rooted beside it. On a curved skull that shape can dip under the skin (it did along every part): lift the strand by what it sinks */
      if(!sec&&!o.brow){const ox=A.O[m*4],oy=A.O[m*4+1],oz=A.O[m*4+2],vv=Math.min(.0085,Lx*.09)*(o.vol0||1)*(beardy?.4:1)||.001;let nd=0,gx0=0,gy0=0,gz0=0;for(const k of [1,2,3,4,6,8]){const at=c=>rest[(b0*K+k)*3+c]*W0+rest[(b1*K+k)*3+c]*W1+rest[(b2*K+k)*3+c]*W2;const dd=.0011+.0016*r()-head.at(at(0)+ox,at(1)+oy,at(2)+oz);if(dd>nd){nd=dd;gx0=head.g[0];gy0=head.g[1];gz0=head.g[2];}}
        if(nd>0){const f=Math.min(nd,beardy?.0012:.0006+.3*Math.min(.038,s.L))/vv;sx=sx*.35+gx0*f;sy=sy*.35+gy0*f;sz=sz*.35+gz0*f;A.R.set([sx,sy,sz,A.R[m*4+3]],m*4);}}
      /* a lock of long hair that falls in front of the shoulder is carried by few strands: they are cut fuller so it hangs as a lock, not as threads */
      const front=!beardy&&!o.brow&&!sp&&s.L>.12?ss(-.75,-.35,(rest[(b0*K+K-1)*3+2]-em.z)/ip):0;
      refs[b0].toArray(A.F,m*4);A.F[m*4+3]=(.75+.5*r())*(.45+.55*Math.min(1,s.d))*(beardy||o.brow?1:.62+.38*ss(.002,.02,s.L))*(1+.9*front);
      if(feed)for(let c=0;c<3;c++)A.R[m*4+c]*=.12;
      const a=r()*6.283,rr=Math.sqrt(r());let mode=0,R=0;if(feed)mode=0;else if(sp==='cornrows'||sp==='box'){mode=1+Math.floor(r()*3);R=sp==='box'?secR:spec.rowR||.0068;}else if(sp==='locs'){mode=5;R=secR;}else if((sp==='pony'||sp==='pigtails')&&e.tie>=0)R=1; // mode 0: tie convergence marker, not a braid radius
      A.S.set([mode,Math.cos(a)*rr,Math.sin(a)*rr,R],m*4);
      const tip=sec?1-.06*r():spec.cut!=null||spec.fcut!=null?1-.05*r():1-.16*r()*r()-(s.d<.6?.35*r():0);A.T.set(feed?[0,1]:sp==='cornrows'?[t0,Math.min(1,t0+(r()<.55?1:.4))]:[0,tip],m*2);
      if(!feed&&!sp&&!o.brow&&spec.cut==null&&spec.fcut==null&&!spec.loose){const gL=arc[b0*K+K-1]*W0+arc[b1*K+K-1]*W1+arc[b2*K+K-1]*W2,q1=s.L*(.94+.12*r())/gL;if(q1<1)A.T[m*2+1]=Math.min(A.T[m*2+1],Math.pow(q1,gL>.1?1/1.35:1));}
      m++;}
    let N2=m;
    if(tubes){ /* the plait: strands that ride the tail's centre guide from the tie down */
      const c=G.findIndex(e=>e.pin),kT=pin[c],e0=Math.floor(m*.42);let t=0;
      for(let i=0;i<e0;i++){const k=Math.floor(r()*m);A.G.set([c,c,c,1],k*4);A.O.set([0,0,0,0],k*4);refs[c].toArray(A.F,k*4);const a=r()*6.283,rr=Math.sqrt(r());A.S.set([1+Math.floor(r()*3),Math.cos(a)*rr,Math.sin(a)*rr,.019*Math.sqrt(vol)],k*4);const s0=kT/(K-1)+(r()*.55)*(1-kT/(K-1));A.T.set([s0,Math.min(1,s0+.45*(1-kT/(K-1))+.02)],k*2);t++;}
      for(let i=0;i<m;i++)if(A.S[i*4]===0)A.T[i*2+1]=Math.min(A.T[i*2+1],(kT+.4)/(K-1));}
    return {partX:part,room,rest,arc,pin,G,nG,A,n:N2,ties,sp,spec,Lmax:Math.max(...G.map(e=>e.L)),swing:G.reduce((a,e)=>a+ss(.03,.12,e.L),0)/nG};
  }

  /* ---- draw ---- */
  function build(spec,o,name){
    const t0=performance.now();ensureFields();const g=groom(spec,o,(H.S.seed|0)||1);if(!g||!g.n)return null;
    /* a curl needs about eight pieces per turn; with fewer it draws as zigzag static. Curly heads get fewer, finer cut and slightly thicker strands instead */
    const turns=spec.wave&&spec.wave!=='straight'?g.Lmax*100/perOf(spec,g.Lmax):0;
    const seg=g.sp==='cornrows'||g.sp==='box'||g.sp==='plait'||g.sp==='locs'?(mobile?26:44):Math.max(3,Math.min(mobile?(turns?30:12):(turns>2.5?56:turns?36:22),Math.round(3+g.Lmax*(mobile?26:60)+turns*(mobile?5:6.5))));
    const geo=new THREE.InstancedBufferGeometry(),pos=new Float32Array((seg+1)*6),idx=[];for(let i=0;i<=seg;i++){pos.set([i/seg,-1,0,i/seg,1,0],i*6);if(i<seg)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
    /* the same strand again in long steps, for a head that is small on screen: only the index changes */
    const fine=idx.length,step=Math.max(1,Math.round(seg/10));if(game&&step>1)for(let i=0;i<seg;i+=step){const j=Math.min(seg,i+step);idx.push(i*2,i*2+1,j*2,i*2+1,j*2+1,j*2);}
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(pos.length).fill(1),3));geo.setIndex(idx);for(const [k,s] of [['G',4],['O',4],['R',4],['F',4],['S',4],['T',2]])geo.setAttribute('a'+k,new THREE.InstancedBufferAttribute(g.A[k].subarray(0,g.n*s),s));geo.instanceCount=g.n;
    /* triangle budget: long, finely cut strands trade number for a little width */
    {const cap=Math.round((mobile?3.2e5:tier==='Cinematic'?1.15e6:8.5e5)/seg);g.thick=g.n>cap?Math.min(1.35,Math.sqrt(g.n/cap)):1;g.n=Math.min(g.n,cap);geo.instanceCount=g.n;}
    const data=new Float32Array(g.nG*K*4),tex=new THREE.DataTexture(data,K,g.nG,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
    const U={uHat:{value:new THREE.Vector4(0,1,0,99)},uHatH:{value:9},uHatZ:{value:9},uGuides:{value:tex},uHead:{value:new THREE.Matrix3()},uHM:{value:new THREE.Matrix4()},uHC:{value:new V()},uRes:{value:new THREE.Vector2(1,1)},uCurl:{value:new THREE.Vector4(0,.05,.05,1)},uFx:{value:new THREE.Vector4(.4,.4,0,0)},uWidth:{value:.00006},uMinPx:{value:.5},uTime:{value:0},uShift:{value:0},uVol:{value:.005},uGrey:{value:0},uHlAmt:{value:0},uWet:{value:0},uTipAmt:{value:0},uThick:{value:1},uClip:{value:0},uShine:{value:1},uSky:{value:game?1:0},uFar:{value:0},
      uRoot:{value:hex('#1a120d')},uMid:{value:hex('#3b2417')},uTip:{value:hex('#3b2417')},uHl:{value:hex('#d9b27a')},uKeyDir:{value:new V(0,1,0)}};
    const mat=new THREE.MeshStandardMaterial({roughness:.5,metalness:0,side:THREE.DoubleSide,envMapIntensity:1,alphaToCoverage:true});
    mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <beginnormal_vertex>',VMAIN+'\nvec3 objectNormal=hOut;').replace('#include <begin_vertex>','vec3 transformed=hP;').replace('#include <project_vertex>',VPROJ)
        .replace('#include <worldpos_vertex>',`vec4 worldPosition=modelMatrix*vec4(hP,1.);worldPosition.xyz+=uKeyDir*.0045;
 vTan=normalize((viewMatrix*vec4(hT,0.)).xyz);float hr=aR.w;vec3 hC=mix(uRoot,uMid,smoothstep(0.,.3,hu));hC=mix(hC,uTip,smoothstep(.4,1.,hu)*uTipAmt);if(hh(hr*77.+1.)<uHlAmt*(.35+.65*hh(aG.x*3.7)))hC=mix(hC,uHl,.85*smoothstep(.02,.3,hu));{float gh=hh(hr*31.+5.);if(gh<uGrey)hC=mix(hC,vec3(.34,.335,.33)*(.7+.6*hh(hr*53.+2.)),mix(.55,.96,smoothstep(.1,.8,uGrey))*(.7+.3*hh(hr*19.)));}
 {float sl=gN(aG.x,17.).w*aT.y,st=(1.-smoothstep(.004,.022,sl))*uClip;hC=mix(hC,vec3(dot(hC,vec3(.3,.59,.11)))*vec3(.95,.97,1.04),st*.65);} hC*=.78+.44*hh(hr*13.);hC*=mix(1.,.7+.55*hh(aG.x+21.),step(.01,uFx.z)*.8);hC*=mix(1.,.55,uWet);vHC=hC;float lay=dot(uHead*aR.xyz,hOut);vH=vec4(mix(.58,1.,smoothstep(0.,.16,hu))*clamp(.78+.34*min(lay,1.),.3,1.1),hu,hr,0.);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+FRAG).replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection=1.;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=vCov;');};
    mat.customProgramCacheKey=()=>'n0gpuhair-12';
    const dep=new THREE.MeshDepthMaterial({side:THREE.DoubleSide}),DU={...U,uRes:{value:new THREE.Vector2(1024,1024)},uMinPx:{value:.62}};dep.onBeforeCompile=sh=>{Object.assign(sh.uniforms,DU);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <begin_vertex>',VMAIN+'\nvec3 transformed=hP;').replace('#include <project_vertex>',VPROJ);};dep.customProgramCacheKey=()=>'n0gpuhair-d7';
    const m=new THREE.Mesh(geo,mat);m.name=name;m.frustumCulled=false;m.castShadow=!game;m.receiveShadow=true;m.customDepthMaterial=dep;m.userData.noExport=true;
    const sizeV=new THREE.Vector2(),at0=new V();
    m.onBeforeRender=(re,sc,cam)=>{re.getDrawingBufferSize(sizeV);const rt=re.getRenderTarget();if(rt)sizeV.set(rt.width,rt.height);U.uRes.value.copy(sizeV);
      /* fewer strands when the head is small on screen: each one is already at its minimum width there */
      const px=sizeV.y*.24/Math.max(.2,2*Math.tan(cam.fov*.00872665)*(game?at0.setFromMatrixPosition(cam.matrixWorld).distanceTo(U.uHC.value.clone().add(m.position)):cam.position.distanceTo(U.uHC.value))),k=Math.min(1,Math.max(game?.07:.16,px/(mobile?620:760)))*lod;geo.instanceCount=Math.max(1,Math.round(g.n*k));if(game&&idx.length>fine){U.uFar.value=px<150?1:0;if(px<150)geo.setDrawRange(fine,idx.length-fine);else geo.setDrawRange(0,fine);}/* fewer strands, each a little wider: the head keeps its cover */U.uThick.value=Math.min(game?2.6:1.9,1/Math.sqrt(Math.max(.2,k)));};
    m.onBeforeShadow=()=>{const s=lights&&lights.key&&lights.key.shadow.mapSize;if(s)DU.uRes.value.set(s.x,s.y);geo.instanceCount=Math.round(g.n*(mobile?.22:.3)*lod);};
    scene.add(m);
    const bands=[];if(g.ties.length&&['pony','plait','pigtails','knot','buns'].includes(g.sp))for(const t of g.ties){const tail=g.sp==='pony'||g.sp==='pigtails',b=new THREE.Mesh(new THREE.TorusGeometry(tail?.0065:.0105,tail?.0026:.0042,10,28),new THREE.MeshStandardMaterial({color:0x151313,roughness:.85}));b.matrixAutoUpdate=false;b.castShadow=true;b.userData.local=new THREE.Matrix4().compose(t.p,new THREE.Quaternion().setFromUnitVectors(new V(0,0,1),t.n),new V(1,1,1));scene.add(b);bands.push(b);}
    const N=g.nG*K,h={...g,name,m,mat,dep,U,tex,data,bands,o,x:new Float32Array(N*3),p:new Float32Array(N*3),floor:new Float32Array(N),fresh:true,seg,quiet:0,heavy:['box','locs','cornrows','plait','knots'].includes(g.sp)};
    for(let i=0;i<N;i++)h.floor[i]=Math.max(.0008,Math.min(.03,fields.head.at(g.rest[i*3],g.rest[i*3+1],g.rest[i*3+2])*.8));
    stats.build=performance.now()-t0;return h;
  }
  function drop(h){if(!h)return;h.m.removeFromParent();h.m.geometry.dispose();h.mat.dispose();h.dep.dispose();h.tex.dispose();for(const b of h.bands){b.removeFromParent();b.geometry.dispose();b.material.dispose();}}
  /* roots on the face move with the expression: the same morph deltas the skin gets, read at the skin points each guide grows from */
  function follow(h){
    const inf=H.body.morphTargetInfluences,mp=H.body.geometry.morphAttributes.position;if(!inf||!mp||!h.G[0].v3)return;let sum=0;for(let i=0;i<inf.length;i++)sum+=inf[i]*(i+1.37);if(h.exprSum===sum)return;h.exprSum=sum;
    if(!h.rest0)h.rest0=h.rest.slice();const act=[];for(let i=0;i<inf.length;i++)if(inf[i]>.002)act.push([inf[i],mp[i].array]);
    for(let a=0;a<h.nG;a++){const {v3,w3}=h.G[a];let x=0,y=0,z=0;for(const [k,A] of act)for(let j=0;j<3;j++){const w=k*w3[j],v=v3[j]*3;x+=A[v]*w;y+=A[v+1]*w;z+=A[v+2]*w;}for(let k=0;k<K;k++){const i=(a*K+k)*3;h.rest[i]=h.rest0[i]+x;h.rest[i+1]=h.rest0[i+1]+y;h.rest[i+2]=h.rest0[i+2]+z;}}h.restDirty=true;
  }
  let lights=null;const Mh=new THREE.Matrix4(),Mb=new THREE.Matrix4(),Mbi=new THREE.Matrix4(),Mhi=new THREE.Matrix4(),R3=new THREE.Matrix3();
  /* The solver works in head space. Three things follow from that and together keep hair calm: a still head means exactly zero force, the strands are drawn with the head's current
     matrix so they can never lag a frame, and only acceleration (not position) of the head reaches the hair. The pull to the style is an implicit, near critically damped spring,
     so it cannot ring at any frame rate, and a groom that has settled goes to sleep until something moves it. */
  const Mr=new THREE.Matrix4(),Mc=new THREE.Matrix4(),Mci=new THREE.Matrix4(),A0=new Float64Array(12);
  const soft=(v,d,m)=>{const l=Math.hypot(v[0],v[1],v[2]),k=l<=d?0:Math.min(m,l-d)/l;v[0]*=k;v[1]*=k;v[2]*=k;return v;};
  function upload(h){const D=h.data,x=h.x,N=h.nG*K;for(let i=0;i<N;i++){D[i*4]=x[i*3];D[i*4+1]=x[i*3+1];D[i*4+2]=x[i*3+2];D[i*4+3]=h.arc[i];}h.tex.needsUpdate=true;}
  function sim(h,dt,fx){
    const {rest,x,p:vel,nG,pin,arc,floor}=h,N=nG*K,e=Mh.elements;
    if(!h.Mp){h.Mp=Mh.clone();h.F=new Float64Array(12);h.Fp=new Float64Array(12);h.C=new Float64Array(16);h.clr=new Float32Array(N);h.asleep=false;h.still=0;for(let i=0;i<N;i++){const u=(i%K)/(K-1),fl=.009+(h.room||0)*(u>.25?1:u*4);h.clr[i]=Math.min(fl,Math.max(.002,fields.body.at(rest[i*3],rest[i*3+1],rest[i*3+2])*.92));}}
    /* brows and short beards are too stiff to swing: they are simply part of the face */
    if(h.Lmax<(h===hair?.022:.05)){if(h.fresh||h.restDirty){x.set(rest);upload(h);h.fresh=h.restDirty=false;}return;}
    if(dt<=0&&!h.fresh)return;dt=Math.min(.05,Math.max(dt,1/240));
    /* velocity field of the still world as the head sees it, low-passed; its change is what throws the hair */
    Mr.copy(Mhi).multiply(h.Mp);const m=Mr.elements;h.Mp.copy(Mh);const F=h.F,Fp=h.Fp;
    for(let c=0;c<4;c++)for(let r=0;r<3;r++)A0[c*3+r]=(m[c*4+r]-(c===r?1:0))/dt;
    const hc=fields.hc,sp0=Math.hypot(A0[0]*hc.x+A0[3]*hc.y+A0[6]*hc.z+A0[9],A0[1]*hc.x+A0[4]*hc.y+A0[7]*hc.z+A0[10],A0[2]*hc.x+A0[5]*hc.y+A0[8]*hc.z+A0[11]);
    if(h.fresh||sp0>7){for(let i=0;i<12;i++)F[i]=Fp[i]=0;if(h.fresh){x.set(rest);vel.fill(0);h.fresh=false;h.asleep=false;h.still=0;}}
    else if((h.hold=(h.hold||0)+dt)<.35){for(let i=0;i<12;i++)F[i]=Fp[i]=A0[i];}
    else{const lp=1-Math.exp(-dt/.045);for(let i=0;i<12;i++){Fp[i]=F[i];F[i]+=(A0[i]-F[i])*lp;}}
    const B=A0;for(let i=0;i<12;i++)B[i]=(F[i]-Fp[i])/dt;
    /* gravity is already in the style; only what a tilted head adds is left, and a few degrees of idle sway add nothing */
    const gv=soft([-9.81*e[1],-9.81*e[5]+9.81,-9.81*e[9]],.9,18),G=fx.gravity,w0=fx.wind,W=[Mhi.elements[0],Mhi.elements[1],Mhi.elements[2]],U=[e[1],e[5],e[9]];
    if(G!==1)gv[1]-=9.81*(G-1)*.35;
    Mc.copy(Mbi).multiply(Mh);Mci.copy(Mc).invert();const c=Mc.elements,ci=Mci.elements;let turn=0;for(let i=0;i<16;i++)turn=Math.max(turn,Math.abs(c[i]-h.C[i]));
    const at=[0,0,0],probe=(X,Y,Z)=>soft([B[0]*X+B[3]*Y+B[6]*Z+B[9],B[1]*X+B[4]*Y+B[7]*Z+B[10],B[2]*X+B[5]*Y+B[8]*Z+B[11]],1.1,26);
    const q0=probe(hc.x,hc.y,hc.z),q1=probe(hc.x,hc.y-.25,hc.z-.1),gl=Math.hypot(...gv),busy=Math.hypot(...q0)+Math.hypot(...q1)>0||w0>.01||turn>.0025||h.restDirty||h.gl==null||Math.abs(gl-h.gl)>.15;
    if(busy){h.asleep=false;h.still=0;}else if(h.asleep)return;
    h.restDirty=false;h.gl=gl;h.C.set(c);
    const n=mobile||game?1:2,hs=dt/n,st0=fx.stiffness,heavy=h.heavy,tx=h.room||0;let vmax=0;
    for(let s=0;s<n;s++)for(let a=0;a<nG;a++){
      const L=h.G[a].L,np=pin[a],short=1-ss(.03,.14,L),wt=Math.sqrt(9.81/Math.max(.05,L))*(.8+1.1*st0)*(heavy?1.15:1),a0=arc[a*K+np],R0=a*K*3,bodyHit=L>.09||np;
      /* one gust crosses the whole head, so neighbours move together */
      const ph=time*1.6-rest[R0]*7-rest[R0+2]*5,g0=w0*(3.4+2.6*Math.sin(ph)+1.1*Math.sin(time*3.7-rest[R0]*11+1)),wx=g0*W[0],wy=g0*W[1],wz=g0*W[2];
      for(let k=0;k<K;k++){const i=a*K+k,o=i*3;if(k===0||k<=np){for(let j=0;j<3;j++){x[o+j]=rest[o+j];vel[o+j]=0;}continue;}
        const u=(k-np)/(K-1-np),q=o-3,om=wt+34*(1-u)*(1-u)*(1-u)+26*short,o2=om*om,cd=2*(heavy?.85:.66)*om+1.2+3*fx.wet,ox=x[o],oy=x[o+1],oz=x[o+2];
        at[0]=B[0]*ox+B[3]*oy+B[6]*oz+B[9];at[1]=B[1]*ox+B[4]*oy+B[7]*oz+B[10];at[2]=B[2]*ox+B[5]*oy+B[8]*oz+B[11];soft(at,1.1,26);
        /* air: running or spinning streams the hair behind */
        const dg=heavy?.35:.9,ax=at[0]+gv[0]+wx*u+dg*(F[0]*ox+F[3]*oy+F[6]*oz+F[9]),ay=at[1]+gv[1]+wy*u+dg*(F[1]*ox+F[4]*oy+F[7]*oz+F[10]),az=at[2]+gv[2]+wz*u+dg*(F[2]*ox+F[5]*oy+F[8]*oz+F[11]);
        /* target: half the style's place on the head, half its shape relative to the node above */
        const t0=rest[o]+.55*(x[q]-rest[q]),t1=rest[o+1]+.55*(x[q+1]-rest[q+1]),t2=rest[o+2]+.55*(x[q+2]-rest[q+2]),iv=1/(1+hs*cd+hs*hs*o2);
        let vx=(vel[o]+hs*(ax+o2*(t0-ox)))*iv,vy=(vel[o+1]+hs*(ay+o2*(t1-oy)))*iv,vz=(vel[o+2]+hs*(az+o2*(t2-oz)))*iv;
        let X=ox+vx*hs,Y=oy+vy*hs,Z=oz+vz*hs;const l=arc[i]-arc[i-1];let dx=X-x[q],dy=Y-x[q+1],dz=Z-x[q+2],d=l/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9);X=x[q]+dx*d;Y=x[q+1]+dy*d;Z=x[q+2]+dz*d;
        /* a lock may lift a little, never stand up: height over the style, measured along the world's up */
        {const up=(X-rest[o])*U[0]+(Y-rest[o+1])*U[1]+(Z-rest[o+2])*U[2],mx=(arc[i]-a0)*(.02+(.1+.22*Math.min(1,w0))*u)*(heavy?.6:1);if(up>mx&&U[1]>.5){const f=up-mx;X-=U[0]*f;Y-=U[1]*f;Z-=U[2]*f;}}
        vx=(X-ox)/hs;vy=(Y-oy)/hs;vz=(Z-oz)/hs;
        let sd=fields.head.at(X,Y,Z),nx=0,ny=0,nz=0;
        if(sd<floor[i]){const g=fields.head.g,f=Math.min(.02,floor[i]-sd);X+=g[0]*f;Y+=g[1]*f;Z+=g[2]*f;nx=g[0];ny=g[1];nz=g[2];}
        if(bodyHit){sd=fields.body.at(c[0]*X+c[4]*Y+c[8]*Z+c[12],c[1]*X+c[5]*Y+c[9]*Z+c[13],c[2]*X+c[6]*Y+c[10]*Z+c[14]);const fl=h.clr[i];
          if(sd<fl){const g=fields.body.g,f=Math.min(.02,fl-sd),bx=ci[0]*g[0]+ci[4]*g[1]+ci[8]*g[2],by=ci[1]*g[0]+ci[5]*g[1]+ci[9]*g[2],bz=ci[2]*g[0]+ci[6]*g[1]+ci[10]*g[2];X+=bx*f;Y+=by*f;Z+=bz*f;nx=bx;ny=by;nz=bz;}}
        /* contact: no bounce, and cloth or skin holds the hair a little */
        if(nx||ny||nz){const vn=Math.min(0,vx*nx+vy*ny+vz*nz);vx=(vx-nx*vn)*.7;vy=(vy-ny*vn)*.7;vz=(vz-nz*vn)*.7;}
        const v2=vx*vx+vy*vy+vz*vz;if(v2>vmax)vmax=v2;
        x[o]=X;x[o+1]=Y;x[o+2]=Z;vel[o]=vx;vel[o+1]=vy;vel[o+2]=vz;}}
    if(!isFinite(x[N*3-1]+x[4])){x.set(rest);vel.fill(0);}
    if(vmax<6e-5){if((h.still+=dt)>.25&&!busy){h.asleep=true;vel.fill(0);}}else h.still=0;
    upload(h);
  }
  function colours(h,c,fx,isBeard){
    const base=hex(!c.color||c.color==='#ffffff'?'#3b2417':c.color),U=h.U;if(isBeard)base.multiplyScalar(.72);/* hair pigment absorbs along the strand: what you pick is the lit colour, the fibre itself is deeper */
    U.uMid.value.copy(base);U.uRoot.value.copy(c.root?hex(c.root):base.clone().multiplyScalar(.62));U.uTipAmt.value=c.tip?1:0;if(c.tip)U.uTip.value.copy(hex(c.tip));U.uHl.value.copy(hex(c.hl||'#d9b27a'));U.uHlAmt.value=c.hlAmt||0;U.uGrey.value=c.grey||0;
    const sp=h.spec,wavy=!isBeard&&sp.wave&&sp.wave!=='straight'?1:0,amp=(wavy?(sp.amp||0):0)*.01*fx.curl+(!wavy&&fx.curl>1?(fx.curl-1)*.006:0),per=(wavy?perOf(sp,h.Lmax):4)*.01*(fx.curl>1?1/(1+(fx.curl-1)*.35):1),tight=sp.wave==='coily'||sp.wave==='afro';
    U.uCurl.value.set(amp*(1-.6*fx.wet)*(sp.special==='pony'?1:1),Math.max(.006,per),h.ties&&h.ties.length&&sp.special==='pony'?.24:Math.max(.012,Math.min(.09,h.Lmax*.45)),tight?2.6:sp.wave==='curly'?.6:.3);
    U.uFx.value.set(Math.min(1,fx.clump*(tight?.8:sp.wave==='curly'?2.1:amp>0?2.3:1)*Math.min(1,h.Lmax/.05)+fx.wet*.5)*(isBeard?.6:h.ties&&h.ties.length?.22:mobile?.7:1),(isBeard?.4:fx.frizz*(h.heavy?.35:tight?.9:wavy?.3:.6))*(1-.85*fx.wet)*Math.min(1,h.Lmax/.05),isBeard||!wavy?0:tight||sp.wave==='curly'?1:.3,0);U.uWidth.value=(isBeard?.000055:.000077)*fx.thickness*(mobile?1.5:h.thick||1)*(tight||sp.wave==='curly'?1.35:1);U.uMinPx.value=isBeard?(mobile?.7:.5):(mobile?.78:.60);
    if(isBeard&&h!==brow&&h.Lmax>.009){
      /* beard hair is coarse and never straight: it kinks, and it gathers in small locks. It follows the head: coily hair, coily beard */
      const hs=specFor(H.S.hair&&H.S.hair.style)||{},co=hs.wave==='coily'||hs.wave==='afro'?1:hs.wave==='curly'?.7:.3,k=Math.min(1,h.Lmax/.03);
      U.uCurl.value.set((.0007+.0010*co)*(.5+.5*k)*Math.max(.3,fx.curl),lerp(.016,.0075,co),.006,2.4);U.uFx.value.x=.34*k;U.uFx.value.y=(.5+.35*co)*(1-.85*fx.wet)*k;U.uFx.value.z=.3;U.uVol.value*=1.9;U.uShine.value*=1.35;
    }
    if(isBeard&&shapedBeard(sp)&&sp.len<.5){
      // Stubble reads as short fine fibres, not a painted slab at minimum screen width.
      U.uWidth.value*=.70;U.uMinPx.value=mobile?.48:.34;
    }
    U.uClip.value=!isBeard&&sp.fade&&sp.fade[0]<2.5?1:0;U.uVol.value=Math.min(.0085,h.Lmax*.09)*fx.volume*(1-.6*fx.wet)*(isBeard?.4:1);U.uShine.value=(isBeard?.4:1)*fx.shine*(1+1.4*fx.wet);U.uWet.value=fx.wet;}
  function hideCards(on){if(game){game.hide(on,{hair:!!hair,beard:!!beard,brow:!!brow});return;}for(const m of hiddenCards)m.layers.enable(0);hiddenCards=[];if(!on)return;const id=H.S.hair.style;H.root.traverse(c=>{if(c.isMesh&&(hair&&(c.name===id||c.name==='StrandHair')||c.name==='HairGroom'||c.name==='HairCap'||c.name==='BeardGroom'||brow&&c.userData.kind==='eyebrows')){c.layers.disable(0);hiddenCards.push(c);}});}
  /* where the fitted brow sits. On a new body the brow is refitted a moment after the head: strands wait for it, and regrow if it moves by more than an expression does */
  const browAt=m=>{const P=m.geometry.attributes.position.array;let y=0,z=0,n=0;for(let i=0;i<P.length;i+=9){y+=P[i+1];z+=P[i+2];n++;}return [y/n,z/n];};
  const eyeAt=()=>{const i=H.bones.findIndex(b=>b.name==='Eye.L')||0;return i<0?null:new THREE.Vector3().setFromMatrixPosition(H.skeleton.boneInverses[i].clone().invert());};
  const setLine=sp=>{const U=H.portrait&&H.portrait.uniforms;if(!U||!U.uLine)return;U.uLine.value.set(sp.ln[0],sp.ln[1],sp.ln[2],sp.ln[3]);U.uLine2.value.set(sp.ln[4],-.28-.5*(sp.sb||0));};
  const rim=()=>H.body.userData.hat||null,covered=()=>H.S.head&&H.S.head.style!=='none'&&!['headband'].includes(H.S.head.style)&&!rim();
  function update(dt,L){
    if(!(dt>=0))dt=0;
    lights=L;const on=enabled&&tier!=='Low'&&H.S.hair&&H.S.hair.render!=='cards'&&!H.S.liveHair;let spec=on&&!covered()?specFor(H.S.hair.style):null;const none0=0,bs=on&&H.S.beard&&typeof H.S.beard.style==='string'&&H.S.beard.style.startsWith('b:')?BEARD_BY_ID[H.S.beard.style.slice(2)]:null,fx=fxOf(),c=H.S.hair||{},bm=on&&H.S.brows&&H.S.brows.style!=='none'?browMesh():null,bi0=bm&&bm.material.map&&bm.material.map.image,bfx={...BROWFX,...((H.S.brows&&H.S.brows.fx)||{})};
    const k=spec?[H.S.hair.style,H.measure.version,H.S.seed,c.length||1,c.density||1,fx.density,fx.volume,fx.part,fx.line,fx.lineH,fx.sideburn,H.S.base,H.S.outer&&H.S.outer.style!=='none'?2:H.S.top&&H.S.top.style!=='none'?1:0,tier].join('/'):'',bk=bs?[H.S.beard.style,H.measure.version,H.S.beard.length||1,H.S.beard.density||1,tier].join('/'):'';
    if(k!==key){key=k;drop(hair);hair=null;if(spec){const ln=[...lineOf(fx.line,H.S.base)];ln[0]+=fx.lineH*.18;spec={...spec,ln,sb:Math.max(spec.sb||0,fx.sideburn)};setLine(spec);const N=(mobile?14000:tier==='Cinematic'?82000:62000)*(spec.top<=3&&!spec.special?1.35:1)*(spec.dens?Math.min(1.2,.75+.25*spec.dens):1)*(['curly','coily','afro'].includes(spec.wave)?.62:(spec.amp||0)>.35&&Math.max(spec.top,spec.back)>12?.78:1);hair=build(spec,{fx,vol0:fx.volume,length:c.length||1,count:Math.round(N*fx.density*(c.density||1))},'GpuHair');colKey='';}hideCards(true);}
    if(bk!==bkey){bkey=bk;drop(beard);beard=null;if(bs){beard=build(bs,{fx:{...fx,volume:.6},vol0:fx.volume,beard:true,length:H.S.beard.length||1,count:Math.round((mobile?7000:22000)*(H.S.beard.density||1)*(bs.len<.5?1:1.3))},'GpuBeard');colKey='';}hideCards(true);}
    let ba=null;if(bm&&bi0&&bi0.width){const a=browAt(bm),e=eyeAt();if(!e||Math.abs(a[0]-e.y-.015)<.04&&Math.abs(a[1]-e.z)<.06)ba=a;}
    const wk=ba&&(bi0.complete!==false)?[Math.round(ba[0]*90),Math.round(ba[1]*90),bm.name,H.measure.version,H.S.seed,bfx.density,bfx.thickness,bfx.length,tier].join('/'):'';
    if(wk!==wkey){wkey=wk;drop(brow);brow=null;if(wk){brow=build(BROW,{fx:{...fx,volume:.2},beard:true,brow:true,mesh:bm,bfx,length:1,count:Math.round((mobile?620:900)*bfx.density)},'GpuBrow');colKey='';}hideCards(true);}
    if(!hair&&!beard&&!brow){hideCards(!!on&&!covered());return false;} /* while strands are on, a groom card is never what should show, even in the moment after its strands were taken away */
    hideCards(true); /* every frame: a card groom that finishes loading later must never flash over the strands */
    const t0=performance.now(),ck=JSON.stringify([c,H.S.beard,H.S.brows,fx]);if(ck!==colKey){colKey=ck;if(hair)colours(hair,c,fx,false);if(beard)colours(beard,{...H.S.beard,grey:H.S.beard.grey??(c.grey||0)*.85},fx,true);if(brow){const bc=H.S.brows.color;colours(brow,{color:!bc||bc==='#ffffff'?c.color:bc},{...fx,curl:1,clump:.12,wet:0,thickness:.72*bfx.thickness},true);brow.U.uFx.value.x=.1;brow.U.uFx.value.w=.85;}}
    if(hair){const p=rim();if(p){hair.U.uHat.value.set(p[0],p[1],p[2],p[3]);hair.U.uHatH.value=p[4]||9;hair.U.uHatZ.value=p[5]??9;}else hair.U.uHat.value.set(0,1,0,99);}
    for(const h of [beard,brow])if(h)follow(h);
    const bi=hb(),ti=tb();Mh.multiplyMatrices(H.skeleton.bones[bi].matrixWorld,H.skeleton.boneInverses[bi]);Mhi.copy(Mh).invert();Mb.multiplyMatrices(H.skeleton.bones[ti].matrixWorld,H.skeleton.boneInverses[ti]);Mbi.copy(Mb).invert();R3.setFromMatrix4(Mh);
    time+=Math.min(dt,.05);
    for(const h of [hair,beard,brow])if(h){sim(h,dt,h!==hair?{...fx,wind:fx.wind*.3,gravity:1}:fx);h.U.uHead.value.copy(R3);h.U.uHM.value.copy(Mh);h.U.uHC.value.copy(fields.hc).applyMatrix4(Mh);
      /* in a world kilometres wide a strand cannot be placed to a tenth of a millimetre in world numbers: draw it round the head instead */
      if(game){const o=h.m.position.copy(h.U.uHC.value),e=h.U.uHM.value.elements;e[12]-=o.x;e[13]-=o.y;e[14]-=o.z;h.U.uHC.value.set(0,0,0);}h.U.uTime.value=time;if(L&&L.key)h.U.uKeyDir.value.copy(L.key.position).sub(L.key.target.position).normalize();for(const b of h.bands){b.matrix.multiplyMatrices(Mh,b.userData.local);b.matrixWorldNeedsUpdate=true;}}
    {const U=H.portrait&&H.portrait.uniforms;if(U&&hair){const L=hair.spec,row=hair.sp==='cornrows'||hair.sp==='box'||hair.sp==='knots';U.uScalp.value=row?.3:1;{const f=L.fade;if(f&&f[0]<2.5&&!row)U.uFade.value.set(f[1]-.6-(L.lift>5?.1:0),f[1]+(L.lift>5?.1:.6),Math.max(.3,.62*ss(.1,1.8,f[0])));else U.uFade.value.set(0,1,1);}U.uPart.value.set(hair.partX,hair.sp==='mohawk'?-1:L.flow==='side'&&!hair.sp&&L.top>4?1:0);U.uScalpCol.value.copy(hair.U.uRoot.value).multiplyScalar(.73); /* actual root dye under the crown; the regional fade above exposes skin only where the haircut is clipped */}}
    stats.strands=(hair?hair.n:0)+(beard?beard.n:0)+(brow?brow.n:0);stats.guides=(hair?hair.nG:0)+(beard?beard.nG:0);stats.ms+=(performance.now()-t0-stats.ms)*.1;return true;
  }
  return {update,stats,set gust(v){gust=v;},setTier(t){tier=t;},setLod(v){lod=v;},reset(){for(const h of [hair,beard,brow])if(h)h.fresh=true;},get hair(){return hair;},get beard(){return beard;},get brow(){return brow;},get active(){return !!hair;},
    cardsNow(fn){const vis=[hair,beard,brow].filter(Boolean);for(const h of vis)h.m.visible=false;for(const m of hiddenCards)m.layers.enable(0);try{return fn();}finally{for(const h of vis)h.m.visible=true;hideCards(true);}},
    async asCards(fn){enabled=false;const vis=[hair,beard,brow].filter(Boolean);for(const h of vis){h.m.visible=false;}for(const m of hiddenCards)m.layers.enable(0);try{return await fn();}finally{enabled=true;for(const h of vis)h.m.visible=true;hideCards(true);}},
    dispose(){hideCards(false);drop(hair);drop(beard);drop(brow);hair=beard=brow=null;key=bkey=wkey='';}};
}
