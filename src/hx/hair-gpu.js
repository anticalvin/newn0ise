/* Strand hair. Real strands, grown from the scalp, simulated, and drawn on the GPU.

   groom   a few hundred guide hairs are combed out of the scalp from the style data in hairgen.js (lengths by region, flow, part, lift, curl, ties, braids). They lie over the skull and the
           shoulders in layers, crown over nape, and never through the face. This shape already contains gravity, so an upright head shows exactly the style that was picked.
   solve   every guide is an inextensible chain in world space: inertia, the change in gravity as the head tilts, wind, a pull back to the style that fades toward the tips, and collision with
           the skull and with the neck, shoulders and chest as they move. Tied hair is pinned as far as the tie.
   draw    guides live in a float texture. Each strand is one instance that blends three guides on its own side of the part, then adds clumping, curl, frizz or a braid's plies in the vertex
           shader. Tens of thousands of strands cost the CPU nothing. Shading is a three-lobe hair model (surface shine, light through the strand, internal bounce) with self-shadowing.

   Limits: strands do not collide with each other, and braids follow one guide each. The card hair stays loaded but hidden: GLB export and Core use it. */
import {STYLE_BY_ID,BEARD_BY_ID,hairlineAt,faceDensityAt,lenAt} from '../hairgen.js';

export const HAIRFX={density:1,volume:1,curl:1,frizz:.3,clump:.3,thickness:1,stiffness:.5,gravity:1,wind:0,wet:0,shine:1};
const S=(id,o={})=>({...STYLE_BY_ID[id],...o});
/* library hairstyles, by the look on their thumbnail */
const LIB={bob01:S('bob'),bob02:S('bob',{top:17,side:15,back:14,nape:13,front:17}),braid01:S('long',{top:20,side:20,back:52,nape:52,flow:'back',special:'plait',tie:[0,-.75,-2.35]}),long01:S('longlayer',{amp:.2}),
  ponytail01:S('highpony',{tie:[0,.75,-2.55],back:36,nape:36}),short01:S('texcrop'),short02:S('quiff'),short03:S('crew'),short04:S('ivy'),afro01:S('afro'),
  elvs_adrienne_hair:S('beach',{amp:1.3}),elvs_ashley_may_hair:S('beach',{top:22,side:22,back:28,nape:28,amp:1.2,per:6}),elvs_braided_rows:S('cornrows',{back:9,nape:9}),elvs_daisy_hair:S('beach',{amp:.8}),
  elvs_grump_hair:S('slick',{top:14,front:14,back:12,nape:11}),elvs_hazel_hair:S('beach',{amp:.6}),elvs_inverted_curly_bob:S('curlylong',{top:14,side:15,back:10,nape:7,amp:.8,per:3}),elvs_island_princess_hair:S('longlayer',{amp:.6,per:7}),
  elvs_lady_hippy_hair:S('long',{amp:.4,wave:'wavy',per:7}),elvs_lara_hair:S('long',{top:22,side:22,back:62,nape:62,flow:'back',special:'plait',tie:[0,.2,-2.6]}),elvs_maxwell_hair:S('pomp'),elvs_micky_afro:S('afro',{top:9,side:8,back:8}),
  elvs_short_daisy_hair:S('lob',{amp:.4}),elvs_short_side_do:S('bob',{part:1.4,partSide:-1}),elvs_wavy_bob:S('lob',{amp:.8,per:5}),elvs_reverse_french_braid_bun:S('manbun',{tie:[0,1.6,-1.7]}),faydaen_hair_1:S('shag',{top:15,side:17}),
  o4saken_long01:S('wolf'),toigo_blunt_bob:S('bob',{top:19,side:17,back:15,nape:14,front:19}),toigo_blunt_bob_with_bangs:S('bangs',{top:17,side:17,back:15,nape:14}),toigo_curled_under_bob:S('bob',{top:18,side:16,back:14,nape:13,front:18}),
  toigo_curled_under_bob_with_bangs:S('bangs',{top:17,side:16,back:14,nape:13}),toigo_inverted_bob:S('bob',{top:18,side:18,back:12,nape:9,front:19}),toigo_inverted_bob_with_bangs:S('bangs',{top:17,side:18,back:12,nape:9}),o4saken_chinesebob01:S('bangs',{top:20,side:19,back:17,nape:15})};
export const specFor=id=>typeof id!=='string'||id==='none'?null:id.startsWith('g:')?STYLE_BY_ID[id.slice(2)]||null:LIB[id]||(STYLE_BY_ID.longlayer);

const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const K=18,STEP=1/90;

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

const VERT=`
attribute vec4 aG;attribute vec4 aO;attribute vec4 aR;attribute vec4 aF;attribute vec4 aS;attribute vec2 aT;
uniform highp sampler2D uGuides;uniform mat3 uHead;uniform vec3 uHC;uniform vec2 uRes;uniform vec4 uCurl;uniform vec4 uFx;uniform float uWidth,uMinPx,uTime,uShift,uVol,uGrey,uHlAmt,uWet,uTipAmt;uniform vec3 uRoot,uMid,uTip,uHl,uKeyDir;
varying vec3 vTan;varying vec3 vHC;varying vec4 vH;
float hh(float n){return fract(sin(n*91.3458)*47453.5453);}
vec4 gN(float g,float i){return texelFetch(uGuides,ivec2(int(clamp(i,0.,${K-1}.)),int(g)),0);}
vec4 gAt(float g,float t,out vec3 d){float f=t*${K-1}.,i=min(floor(f),${K-2}.),u=f-i;vec4 a=gN(g,i-1.),b=gN(g,i),c=gN(g,i+1.),e=gN(g,i+2.);if(i<.5)a=2.*b-c;if(i>${K-3}.5)e=2.*c-b;
 vec4 m=(c-a)*.5,n=(e-b)*.5;float u2=u*u,u3=u2*u;d=((6.*u2-6.*u)*b+(3.*u2-4.*u+1.)*m+(6.*u-6.*u2)*c+(3.*u2-2.*u)*n).xyz;return (2.*u3-3.*u2+1.)*b+(u3-2.*u2+u)*m+(3.*u2-2.*u3)*c+(u3-u2)*n;}
vec3 strand(float u,out vec3 T,out float s,out float t){
 t=mix(aT.x,aT.y,u);vec3 w=vec3(aG.w,aO.w,0.);w.z=1.-w.x-w.y;float cl=uFx.x*smoothstep(.08,.85,u);w=mix(w,vec3(1.,0.,0.),cl);
 vec3 d0,d1,d2;vec4 p0=gAt(aG.x,t,d0);vec4 p=p0*w.x;vec3 d=d0*w.x;
 if(aS.x<.5){p+=gAt(aG.y,t,d1)*w.y+gAt(aG.z,t,d2)*w.z;d+=d1*w.y+d2*w.z;}
 T=normalize(d+vec3(0.,-1e-6,0.));s=p.w;vec3 q=p.xyz;
 vec3 ref=uHead*aF.xyz;vec3 U=normalize(ref-T*dot(ref,T)+vec3(1e-6,0.,0.)),W=cross(T,U);
 vec3 off=uHead*aO.xyz;float ph=aR.w*6.2832,gph=hh(aG.x+3.)*6.2832;
 if(aS.x>.5){ /* braid, rope and wrapped sections: the strand rides one guide */
  float ds=max(0.,p.w-gN(aG.x,aT.x*${K-1}.).w),j=smoothstep(0.,.022,ds),R=aS.w*(1.-.55*smoothstep(.55,1.,u));vec2 c;
  if(aS.x<4.5){float f=6.2832*(s/(R*5.4)+(aS.x-1.)/3.);c=vec2(sin(f)*.56,sin(f*2.)*.3)*R+aS.yz*R*.46;}
  else if(aS.x<5.5){float f=s/(R*2.6);c=mat2(cos(f),sin(f),-sin(f),cos(f))*aS.yz*R;c*=1.+.12*sin(s/R*1.7+gph);}
  else c=aS.yz*R;
  q+=mix(off,U*c.x+W*c.y,j);
 }else{
  float keep=mix(1.,.55,cl);q+=off*keep;
  float grow=smoothstep(0.,.16,u);q+=uHead*aR.xyz*uVol*grow;
  float am=uCurl.x*smoothstep(0.,uCurl.z,s),f=6.2832*s/uCurl.y+gph+(aR.w-.5)*uCurl.w;q+=(U*cos(f)+W*sin(f))*am;
 }
 float fz=uFx.y*(aR.w>.965?3.2:1.)*smoothstep(0.,.03,s);q+=(U*sin(s*170.*(.6+aR.w)+ph*7.)+W*cos(s*143.*(1.3-aR.w*.6)+ph*5.))*fz*.0011;q+=(U*sin(s*41.+ph*3.)+W*sin(s*33.+ph*11.))*fz*.0028;
 return q;}
`;
const VMAIN=`
 vec3 hT0;float hs,ht;float hu=position.x;vec3 hP=strand(hu,hT0,hs,ht);vec3 hTx;float h1,h2;float he=hu>.97?-.03:.03;vec3 hP2=strand(hu+he,hTx,h1,h2);vec3 hT=normalize((hP2-hP)*sign(he)+hT0*1e-6);
 vec3 hOut=hP-uHC;hOut.y*=mix(1.,.25,smoothstep(.02,-.1,hOut.y));hOut=normalize(hOut);`;
const VPROJ=`
 vec4 mvPosition=modelViewMatrix*vec4(hP,1.);gl_Position=projectionMatrix*mvPosition;
 {vec4 c2=projectionMatrix*modelViewMatrix*vec4(hP+hT*.002,1.);vec2 sd=(c2.xy/c2.w-gl_Position.xy/gl_Position.w)*uRes;sd=length(sd)<1e-5?vec2(0.,1.):normalize(sd);
  float px=projectionMatrix[1][1]*uRes.y*.5/gl_Position.w,hw=uWidth*aF.w*(1.-.8*smoothstep(.72,1.,hu))*px;hw=max(hw,uMinPx*(1.-.45*smoothstep(.8,1.,hu)));gl_Position.xy+=vec2(-sd.y,sd.x)*position.y*hw/uRes*gl_Position.w;}
`;
const FRAG=`
varying vec3 vTan;varying vec3 vHC;varying vec4 vH;uniform float uShine,uWet;
#define HP 3.14159265
float hG(float b,float t){return exp(-.5*t*t/(b*b))/(2.50663*b);}
float hF(float c){return .0465+.9535*pow(1.-saturate(c),5.);}
vec3 hairBsdf(vec3 L,vec3 V,vec3 T,vec3 N,vec3 C,float rough,float vis,float back){
 float sL=clamp(dot(T,L),-1.,1.),sV=clamp(dot(T,V),-1.,1.),cD=cos(.5*abs(asin(sV)-asin(sL)));
 vec3 Lp=L-sL*T,Vp=V-sV*T;float cP=dot(Lp,Vp)/sqrt(dot(Lp,Lp)*dot(Vp,Vp)+1e-4),cHP=sqrt(saturate(.5+.5*cP));
 float n1=1.19/cD+.36*cD,B=rough*rough,sh=.05;vec3 o=vec3(0.);
 {float M=hG(B*1.41*max(cHP,.35),sL+sV+2.*sh);float N0=.25*cHP;o+=M*N0*hF(sqrt(saturate(.5+.5*dot(V,L))))*uShine*1.6;}
 {float M=hG(B*.5+.05,sL+sV-sh);float a=1./n1,h=cHP*(1.+a*(.6-.8*cP)),f=hF(cD*sqrt(saturate(1.-h*h)));vec3 Tp=pow(C,vec3(.5*sqrt(1.-min(h*a*h*a,.98))/cD));o+=M*exp(-3.65*cP-3.98)*(1.-f)*(1.-f)*Tp*back*1.4;}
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
void hID(const in vec3 irr,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){r.indirectDiffuse+=irr*vHC*.42*vH.x*vH.x;}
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

export function createGpuHair({THREE,H,scene,mobile=false}){
  const V=THREE.Vector3,fxOf=()=>{const f={...HAIRFX,...((H.S.hair&&H.S.hair.fx)||{})};f.wind+=gust;return f;};let gust=0;
  let hair=null,beard=null,fields=null,fieldVer=-1,key='',bkey='',tier='High',acc=0,time=0,hiddenCards=[],enabled=true,lod=1,colKey='';
  const stats={strands:0,guides:0,ms:0,build:0},I4=new THREE.Matrix4(),hb=()=>H.bones.findIndex(b=>b.name==='head'),tb=()=>H.bones.findIndex(b=>b.name==='spine01');
  const hex=h=>new THREE.Color(h);
  function ensureFields(){
    if(fields&&fieldVer===H.measure.version)return;fieldVer=H.measure.version;
    const g=H.body.geometry,P=g.attributes.position.array,I=H.fullIndex?H.fullIndex():g.index.array,n=P.length/3,N=new Float32Array(n*3);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const v of [a,b,c]){N[v]+=nx;N[v+1]+=ny;N[v+2]+=nz;}}
    for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l;}
    const eb=nm=>new V().setFromMatrixPosition(H.skeleton.boneInverses[H.bones.findIndex(b=>b.name===nm)].clone().invert()),L=eb('eye.L'),R=eb('eye.R'),em=L.clone().add(R).multiplyScalar(.5),ip=L.distanceTo(R)||.062,hc=new V(em.x,em.y+.03,em.z-.075),used=new Uint8Array(n);for(const i of I)used[i]=1;
    const head=[],body=[];for(let i=0;i<n;i++){if(!used[i])continue;const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(Math.abs(x-em.x)>.27||y<em.y-.62)continue;const out=(x-hc.x)*N[i*3]+(y-hc.y)*N[i*3+1]+(z-hc.z)*N[i*3+2];
      if(y>em.y-.17){if(Math.abs(x-em.x)<.13&&(out>.02||y<em.y-.1))head.push(i);}if(y<em.y-.1)body.push(i);}
    fields={P,N,I,em,ip,hc,head:makeSDF(P,N,head,[em.x-.17,em.y-.2,em.z-.28],[em.x+.17,em.y+.22,em.z+.11],.0068),body:makeSDF(P,N,body,[em.x-.27,em.y-.6,em.z-.3],[em.x+.27,em.y-.06,em.z+.16],.0115)};
  }

  /* ---- grooming ---- */
  function groom(spec,o,seed){
    const {P,N,I,em,ip,hc,head,body}=fields,r=rng(seed*977+7),q=p=>[(p.x-em.x)/ip,(p.y-em.y)/ip,(p.z-em.z)/ip],beardy=!!o.beard,sp=spec.special||'',vol=o.fx.volume,LS=o.length||1;
    const part=(spec.partSide||1)*(o.fx.part!=null?o.fx.part:(spec.part>=.9?.55:spec.part>=.3?.18:0)),whorl=new V(em.x+.008,em.y+ip*1.75,em.z-ip*1.95);
    const tris=[],cum=[];let tot=0;const dens=beardy?(x,y,z)=>faceDensityAt(spec,x,y,z):(x,y,z)=>hairlineAt(x,y,z,spec);
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(P[a]+P[b]+P[c])/3,cy=(P[a+1]+P[b+1]+P[c+1])/3,cz=(P[a+2]+P[b+2]+P[c+2])/3;if(cy<em.y-(beardy?ip*2.7:ip*2.3)||Math.abs(cx-em.x)>ip*1.7)continue;
      const out=(cx-hc.x)*N[a]+(cy-hc.y)*N[a+1]+(cz-hc.z)*N[a+2];if(out<(beardy?.0:.03))continue;const Q=[(cx-em.x)/ip,(cy-em.y)/ip,(cz-em.z)/ip];
      let m=dens(...Q);for(const v of [a,b,c])m=Math.max(m,dens((P[v]-em.x)/ip,(P[v+1]-em.y)/ip,(P[v+2]-em.z)/ip));if(m<=0)continue;
      const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];tot+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;cum.push(tot);tris.push(t);}
    if(!tris.length)return null;
    const sample=()=>{for(let g=0;g<40;g++){const x=r()*tot;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<x)lo=m+1;else hi=m;}const t=tris[lo];let u=r(),v=r();if(u+v>1){u=1-u;v=1-v;}const w=1-u-v,a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
        const p=new V(w*P[a]+u*P[b]+v*P[c],w*P[a+1]+u*P[b+1]+v*P[c+1],w*P[a+2]+u*P[b+2]+v*P[c+2]),Q=q(p),d=dens(...Q);if(d<=0||r()>d*1.15)continue;const lipz=beardy&&Q[1]>-1.1&&Math.abs(Q[0])<.95&&Q[2]>-.6;const L=beardy?(lipz?Math.min(spec.len,.55+.1*spec.len):spec.len)*.01*(.75+.5*r())*(.35+.65*d)*LS:lenAt(...Q,spec,()=>.5)*.01*LS;if(L<.0012)continue;
        return {p,n:new V(w*N[a]+u*N[b]+v*N[c],w*N[a+1]+u*N[b+1]+v*N[c+1],w*N[a+2]+u*N[b+2]+v*N[c+2]).normalize(),q:Q,d,L};}return null;};
    const spread=(n,from=n*14)=>{const c=[];for(let i=0;i<from;i++){const s=sample();if(s)c.push(s);}const out=[],md=new Float32Array(c.length).fill(1e9);let cur=0;for(let k=0;k<Math.min(n,c.length);k++){out.push(c[cur]);let far=-1,fi=0;for(let i=0;i<c.length;i++){const d=c[i].p.distanceToSquared(c[cur].p);if(d<md[i])md[i]=d;if(md[i]>far){far=md[i];fi=i;}}cur=fi;}return out;};
    /* where the hair is tied, in head space */
    const at=(x,y,z,out=.006)=>{const p=new V(em.x+x*ip,em.y+y*ip,em.z+z*ip),d=p.clone().sub(hc).normalize();p.copy(hc);for(let i=0;i<70;i++){p.addScaledVector(d,.003);if(head.at(p.x,p.y,p.z)>out)break;}return {p,n:d};};
    let ties=[];
    if(sp==='pony'||sp==='plait')ties=[at(...(spec.tie||[0,1.2,-2]))];else if(sp==='knot')ties=[at(...(spec.tie||[0,1.9,-1.5]))];
    else if(sp==='buns')ties=[at(1.15,2.0,-1.25),at(-1.15,2.0,-1.25)];else if(sp==='pigtails')ties=[at(1.35,-.1,-1.9),at(-1.35,-.1,-1.9)];
    else if(sp==='knots')ties=spread(26,900).filter(s=>s.d>.7).map(s=>({p:s.p.clone().addScaledVector(s.n,.007),n:s.n}));
    const tieFor=s=>{if(!ties.length)return -1;let b=0,bd=1e9;ties.forEach((t,i)=>{const d=ties.length===2?(Math.sign(t.p.x-em.x)===Math.sign(s.p.x-em.x)?0:1):s.p.distanceToSquared(t.p);if(d<bd){bd=d;b=i;}});return b;};
    const flow=(p,Q,n)=>{let f;if(beardy){const lz=Q[1]>-1.02&&Math.abs(Q[0])<.8;f=lz?new V((Q[0]>=0?1:-1)*Math.min(1,.35+Math.abs(Q[0])*1.6),-.8,.1):new V(-Math.sign(Q[0])*.12*ss(.6,1.2,Math.abs(Q[0])),-1,.28);f.addScaledVector(n,-f.dot(n));return f.lengthSq()<1e-7?f.set(0,-1,0):f.normalize();}const x=Q[0]-part,sg=x>=0?1:-1;
      switch(spec.flow){case'back':f=new V((p.x-em.x)*2.2,.1,-1);break;
        case'forward':f=new V(p.x-whorl.x,0,p.z-whorl.z).normalize();f.z+=.75;f.y-=.25;f.x+=sg*(spec.part||0)*.35;break;
        case'side':{const front=ss(-.9,.9,Q[2]);const bk=ss(-2.1,-.9,Q[2]);f=new V(sg*lerp(.12,1-.25*front,bk),lerp(-1,-.35,bk),lerp(-.3,.12,front));break;}
        case'up':f=new V((p.x-em.x)*1.5,1,.55);break;default:f=new V(p.x-whorl.x,-.2,p.z-whorl.z+.004);}
      f.addScaledVector(n,-f.dot(n));if(f.lengthSq()<1e-7)f.set(0,-1,0).addScaledVector(n,n.y);return f.normalize();};
    const down=new V(0,-1,0),face=!(beardy||sp==='bangs'||(spec.flow==='forward'&&spec.front!=null)||spec.flow==='crown'&&spec.top<14),g=head.g,bg=body.g;
    /* keep strands out of the skull, the shoulders and (unless there is a fringe) the face */
    const clear=(p,floor)=>{let d=head.at(p.x,p.y,p.z);if(d<floor){p.x+=g[0]*(floor-d);p.y+=g[1]*(floor-d);p.z+=g[2]*(floor-d);}
      if(beardy&&spec.len<3)return;d=body.at(p.x,p.y,p.z);const bf=.006+floor*.6;if(d<bf){p.x+=bg[0]*(bf-d);p.y+=bg[1]*(bf-d);p.z+=bg[2]*(bf-d);}
      if(face){const y=(p.y-em.y)/ip,z=(p.z-em.z)/ip;if(y<1.25&&z>-.75){const w=ip*(1.16+.1*ss(.9,-1.2,y))*ss(1.35,.75,y),x=p.x-em.x;if(Math.abs(x)<w)p.x=em.x+(x>=0?1:-1)*lerp(Math.abs(x),w,.55);}}};
    const top=Q=>ss(-1.7,1.9,Q[1]);
    function march(s,tie,hang){
      const L=s.L,M=Math.max(8,Math.min(64,Math.round(L/.006))),h=L/M,pts=[s.p.clone()],lift=(spec.lift||0)*.01*vol,layer=.0016+(.002+.0085*top(s.q)*ss(.03,.16,L))*vol,n=s.n.clone(),p=s.p.clone(),d=new V();let split=0;
      const short=1-ss(.02,.07,L);
      if(tie){ /* comb over the skull to the tie, then let go */
        const T=tie.p,lay=.0025+.0045*r();d.copy(n).multiplyScalar(.5);let len=0;for(let i=0;i<120;i++){const to=T.clone().sub(p),dist=to.length();if(dist<.008)break;to.multiplyScalar(1/dist);head.at(p.x,p.y,p.z);const m=new V(...g);if(dist>.03)to.addScaledVector(m,-to.dot(m)*.9);d.lerp(to.normalize(),.42).normalize();p.addScaledVector(d,Math.min(.0055,dist));clear(p,lay*ss(0,.012,len)*ss(.004,.03,dist)+.0012);len+=.0055;pts.push(p.clone());}
        split=pts.length-1;const e1=new V().crossVectors(tie.n,down).normalize(),e2=new V().crossVectors(tie.n,e1),a=r()*6.283,rr=Math.sqrt(r()),ox=Math.cos(a)*rr,oy=Math.sin(a)*rr;
        if(hang==='bun'){const Rb=(sp==='knots'?.0105:sp==='buns'?.027:.031)*Math.sqrt(vol),turn=(r()<.5?1:1)*(1.6+r()*.8),a0=r()*6.283,c=T.clone().addScaledVector(tie.n,Rb*.62),phi=r()*6.283;for(let i=1;i<=36;i++){const u=i/36,A=a0+turn*6.283*u,f=phi+u*3.2,rad=Rb*(.56+.44*Math.cos(f)*(.75+.25*rr))*ss(0,.12,u),ht=Rb*.6*Math.sin(f)*(.75+.25*rr);pts.push(c.clone().addScaledVector(e1,Math.cos(A)*rad).addScaledVector(e2,Math.sin(A)*rad).addScaledVector(tie.n,ht-(1-ss(0,.12,u))*Rb*.6));}return {pts,split:pts.length-1,pin:1};}
        /* tail: one shared centre path, each guide keeps its place in the bundle */
        const TL=L*(sp==='plait'?.92:.9+.14*r()),mm=44,st=TL/mm,c=T.clone(),dir=tie.n.clone().multiplyScalar(1).addScaledVector(down,-.12).normalize();
        for(let i=1;i<=mm;i++){const u=i/mm,s2=i*st;dir.lerp(down,1-Math.exp(-st/.035)).normalize();c.addScaledVector(dir,st);let w=(.0075+.021*ss(0,.09,s2)*(1-.55*ss(.55,1,u)))*Math.sqrt(vol);const bd=body.at(c.x,c.y,c.z),bf=.012+w*.7;if(bd<bf){c.x+=bg[0]*(bf-bd);c.y+=bg[1]*(bf-bd);c.z+=bg[2]*(bf-bd);}const hd=head.at(c.x,c.y,c.z);if(hd<w*.8){const k=(w*.8-hd)*.5;c.x+=g[0]*k;c.y+=g[1]*k;c.z+=g[2]*k;}
          if(sp==='plait')w*=0;const X=new V(1,0,0),Z=new V().crossVectors(X,dir).normalize();pts.push(c.clone().addScaledVector(X,ox*w*1.15).addScaledVector(Z,oy*w*.8));}
        return {pts,split,pin:1};}
      const f0=flow(p,s.q,n);d.copy(n).multiplyScalar(.45+Math.min(1.6,lift*32)+short*.2).addScaledVector(f0,.75).normalize();
      for(let i=1;i<=M;i++){const t=i/M,sl=i*h,Q=q(p),hd=head.at(p.x,p.y,p.z),m=new V(...g),near=1-ss(.02,.06,hd);let f=flow(p,Q,m);
        const G=Math.min(.97,spec.grav*ss(.0,.09,sl)*(1.05-.35*short)),below=ss(.1,-1.2,Q[1]);
        const tgt=f.multiplyScalar((1-G)*(1-below)*(spec.flow==='up'?lerp(1,.35,t):1)).addScaledVector(down,G+below*.8).addScaledVector(m,lift*26*Math.pow(1-t,1.2)*(1-G*.6)+(spec.grav<.05?.8:0));
        if(spec.flow==='up')tgt.z-=1.5*t*t*(1-.4*ss(0,1,Q[2])); /* quiffs and pompadours roll back at the ends */
        tgt.addScaledVector(m,-.12*near*G);d.lerp(tgt.normalize(),1-Math.exp(-h/(.008+.006*L/.3)));d.normalize();
        /* below the ears hair hangs close to the neck instead of standing out like a tent */
        if(Q[1]<.3&&L>.09){const ox=p.x-em.x,oz=p.z-(em.z-.07),l=Math.hypot(ox,oz)||1,k=.34*ss(.3,-.9,Q[1])*(1-ss(-2.0,-2.8,Q[1]))*ss(.074,.1,l);d.x-=ox/l*k;d.z-=oz/l*k;d.normalize();}
        const prev=p.clone();p.addScaledVector(d,h);clear(p,layer*ss(0,.03,sl)+lift*.35*ss(0,.05,sl)*(1-below)+.0009);const e=p.clone().sub(prev).normalize();p.copy(prev).addScaledVector(e,h);d.lerp(e,.6).normalize();pts.push(p.clone());}
      return {pts,split:0,pin:0};}
    /* ---- guides ---- */
    const sectioned=['cornrows','box','locs'].includes(sp)||sp==='plait',G=[],secR=sp==='box'?.0043:sp==='locs'?.0052*Math.sqrt(vol):.006;
    if(sp==='cornrows'){const lanes=11;for(let k=0;k<lanes;k++){const ph=(k/(lanes-1)-.5)*2*1.02,row=[];for(let th=.35;th<3.75;th+=.045){const dir=new V(Math.sin(ph),Math.cos(ph)*Math.sin(th),Math.cos(ph)*Math.cos(th)),p=hc.clone();let ok=0;for(let i=0;i<80;i++){p.addScaledVector(dir,.002);if(head.at(p.x,p.y,p.z)>.0035){ok=1;break;}}if(!ok)continue;const Q=q(p);if(hairlineAt(...Q,spec)<.5){if(row.length)break;continue;}row.push(p.clone());}
        if(row.length<6)continue;const split=row.length-1,s={L:(spec.back||12)*.01*LS,p:row[split],q:q(row[split])};const p=row[split].clone(),d=row[split].clone().sub(row[split-1]).normalize();for(let i=0;i<26;i++){d.lerp(down,.3).normalize();p.addScaledVector(d,s.L/26);clear(p,.005);row.push(p.clone());}G.push({root:row[0],q:q(row[0]),pts:row,split,pin:1,L:s.L,row:1});}}
    else{const nG=beardy?(mobile?110:230):sp==='box'?150:sp==='locs'?110:mobile?170:340;
      for(const s of spread(nG)){const ti=tieFor(s),m=march(s,ti>=0?ties[ti]:null,['knot','buns','knots'].includes(sp)?'bun':'tail');G.push({root:s.p,n:s.n,q:s.q,L:s.L,tie:ti,...m});}}
    if(!G.length)return null;
    /* resample to K nodes; tied hair keeps enough nodes for both halves */
    const nG=G.length,rest=new Float32Array(nG*K*3),arc=new Float32Array(nG*K),pin=new Uint8Array(nG);
    G.forEach((e,gi)=>{const c=[0];for(let i=1;i<e.pts.length;i++)c.push(c[i-1]+e.pts[i].distanceTo(e.pts[i-1]));const Lt=c[c.length-1]||1e-4,Ls=e.split?c[e.split]:0,bun=e.pin&&e.split===e.pts.length-1,ns=e.pin&&!bun?7:0,set=beardy&&spec.len<2.6;pin[gi]=bun||set?K-1:ns;let j=1;
      for(let k=0;k<K;k++){const s=ns?(k<=ns?Ls*k/ns:Ls+(Lt-Ls)*(k-ns)/(K-1-ns)):Lt*k/(K-1);while(j<c.length-1&&c[j]<s)j++;const u=Math.min(1,Math.max(0,(s-c[j-1])/((c[j]-c[j-1])||1)));const p=e.pts[j-1].clone().lerp(e.pts[j],u);rest[(gi*K+k)*3]=p.x;rest[(gi*K+k)*3+1]=p.y;rest[(gi*K+k)*3+2]=p.z;arc[gi*K+k]=s;}});
    const tipGap=(a,b)=>{const i=(a*K+K-1)*3,j=(b*K+K-1)*3,k=(a*K+(K>>1))*3,l=(b*K+(K>>1))*3;return Math.max(Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2]),1.4*Math.hypot(rest[k]-rest[l],rest[k+1]-rest[l+1],rest[k+2]-rest[l+2]));};
    const sideOf=e=>spec.flow==='side'||(sp==='bangs')?(e.q[0]-part>=0?1:-1):0,grp=e=>sp==='bangs'&&e.q[2]>.35&&e.q[1]>.9?9:(e.tie>=0&&e.tie!=null?20+e.tie:sideOf(e)*(e.q[1]>.9?1:0));
    const gr=G.map(grp),same=(a,b)=>a===b||(a<9&&b<9&&(a===0||b===0));
    /* neighbours comb together */
    if(!sectioned&&!beardy)for(let it=0;it<2;it++){const cp=rest.slice();for(let a=0;a<nG;a++){if(pin[a]===K-1)continue;const nb=[];for(let b=0;b<nG;b++)if(b!==a&&gr[a]===gr[b]){const d=G[a].root.distanceToSquared(G[b].root);nb.push([d,b]);}nb.sort((x,y)=>x[0]-y[0]);const l=nb.slice(0,5).filter(x=>x[0]<.0011&&tipGap(a,x[1])<.05+.1*G[a].L);if(!l.length)continue;
      for(let k=1;k<K;k++)for(let c=0;c<3;c++){let m=0;for(const [,b] of l)m+=cp[(b*K+k)*3+c]-cp[b*K*3+c];const w=.5*ss(0,.35,k/K),i=(a*K+k)*3+c;rest[i]=cp[i]*(1-w)+(cp[a*K*3+c]+m/l.length)*w;}}}
    const v=new V();for(let i=0;i<nG*K;i++){if(i%K===0||pin[i/K|0]===K-1)continue;v.fromArray(rest,i*3);clear(v,.0012);v.toArray(rest,i*3);}
    for(let a=0;a<nG;a++){let s=0;for(let k=1;k<K;k++){const i=(a*K+k)*3;s+=Math.hypot(rest[i]-rest[i-3],rest[i+1]-rest[i-2],rest[i+2]-rest[i-1]);arc[a*K+k]=s;}}
    /* ---- strands ---- */
    const n=o.count,A={G:new Float32Array(n*4),O:new Float32Array(n*4),R:new Float32Array(n*4),F:new Float32Array(n*4),S:new Float32Array(n*4),T:new Float32Array(n*2)},cv=[];
    const refs=G.map((e,a)=>{const x=rest[(a*K+K-1)*3]-rest[a*K*3],y=rest[(a*K+K-1)*3+1]-rest[a*K*3+1],z=rest[(a*K+K-1)*3+2]-rest[a*K*3+2],m=new V(x,y,z).normalize(),R=Math.abs(m.z)<.75?new V(0,0,1):new V(1,0,0);return e.row||sp==='plait'?(e.row?new V(1,0,0):new V(1,0,0)):R.addScaledVector(m,-R.dot(m)).normalize();});
    const gx=new Float32Array(nG*3);G.forEach((e,i)=>e.root.toArray(gx,i*3));let m=0;const tubes=sp==='plait';
    for(let i=0;i<n;i++){const s=sample();if(!s)continue;const x=s.p.x,y=s.p.y,z=s.p.z,e={q:s.q,tie:tieFor(s)},eg=grp(e);let b0=-1,b1=-1,b2=-1,d0=1e9,d1=1e9,d2=1e9,t0=0;
      if(sp==='cornrows'){for(let a=0;a<nG;a++)for(let k=0;k<=pin[a];k++){const j=(a*K+k)*3,d=(rest[j]-x)**2+(rest[j+1]-y)**2+(rest[j+2]-z)**2;if(d<d0){d0=d;b0=a;t0=k/(K-1);}}if(d0>.00022)continue;}
      else for(let a=0;a<nG;a++){if(!same(gr[a],eg))continue;const d=(gx[a*3]-x)**2+(gx[a*3+1]-y)**2+(gx[a*3+2]-z)**2;if(d<d0){b2=b1;d2=d1;b1=b0;d1=d0;b0=a;d0=d;}else if(d<d1){b2=b1;d2=d1;b1=a;d1=d;}else if(d<d2){b2=a;d2=d;}}
      if(b0<0)continue;if(b1<0)b1=b0;if(b2<0)b2=b0;{const lim=.022+.16*s.L;if(tipGap(b0,b1)>lim)b1=b0;if(tipGap(b0,b2)>lim)b2=b0;}
      const sec=sp==='cornrows'||sp==='box'||sp==='locs',w0=1/(d0+4e-6),w1=1/(d1+4e-6),w2=1/(d2+4e-6),ws=w0+w1+w2,W0=sec?1:w0/ws,W1=sec?0:w1/ws,W2=1-W0-W1,k0=Math.round(t0*(K-1)),j=(a,c)=>rest[(a*K+k0)*3+c];
      A.G.set([b0,b1,b2,W0],m*4);A.O.set([x-(j(b0,0)*W0+j(b1,0)*W1+j(b2,0)*W2),y-(j(b0,1)*W0+j(b1,1)*W1+j(b2,1)*W2),z-(j(b0,2)*W0+j(b1,2)*W1+j(b2,2)*W2),W1],m*4);
      let sx,sy,sz;do{sx=r()*2-1;sy=r()*2-1;sz=r()*2-1;}while(sx*sx+sy*sy+sz*sz>1);A.R.set([sx,sy,sz,r()],m*4);
      refs[b0].toArray(A.F,m*4);A.F[m*4+3]=(.75+.5*r())*(.45+.55*Math.min(1,s.d));
      const a=r()*6.283,rr=Math.sqrt(r());let mode=0,R=0;if(sp==='cornrows'||sp==='box'){mode=1+Math.floor(r()*3);R=sp==='box'?secR:.0062;}else if(sp==='locs'){mode=5;R=secR;}
      A.S.set([mode,Math.cos(a)*rr,Math.sin(a)*rr,R],m*4);
      const tip=sec?1-.06*r():1-.16*r()*r()-(s.d<.6?.35*r():0);A.T.set(sp==='cornrows'?[t0,Math.min(1,t0+(r()<.55?1:.4))]:[0,tip],m*2);m++;}
    let N2=m;
    if(tubes){ /* the plait: strands that ride the tail's centre guide from the tie down */
      const c=G.findIndex(e=>e.pin),kT=pin[c],e0=Math.floor(m*.42);let t=0;
      for(let i=0;i<e0;i++){const k=Math.floor(r()*m);A.G.set([c,c,c,1],k*4);A.O.set([0,0,0,0],k*4);refs[c].toArray(A.F,k*4);const a=r()*6.283,rr=Math.sqrt(r());A.S.set([1+Math.floor(r()*3),Math.cos(a)*rr,Math.sin(a)*rr,.019*Math.sqrt(vol)],k*4);const s0=kT/(K-1)+(r()*.55)*(1-kT/(K-1));A.T.set([s0,Math.min(1,s0+.45*(1-kT/(K-1))+.02)],k*2);t++;}
      for(let i=0;i<m;i++)if(A.S[i*4]===0)A.T[i*2+1]=Math.min(A.T[i*2+1],(kT+.4)/(K-1));}
    return {rest,arc,pin,G,nG,A,n:N2,ties,sp,spec,Lmax:Math.max(...G.map(e=>e.L)),swing:G.reduce((a,e)=>a+ss(.03,.12,e.L),0)/nG};
  }

  /* ---- draw ---- */
  function build(spec,o,name){
    const t0=performance.now();ensureFields();const g=groom(spec,o,(H.S.seed|0)||1);if(!g||!g.n)return null;
    const seg=g.sp==='cornrows'||g.sp==='box'||g.sp==='plait'||g.sp==='locs'?(mobile?26:44):Math.max(3,Math.min(mobile?12:26,Math.round(3+g.Lmax*(mobile?26:60)+(spec.amp||0)*(spec.wave==='straight'?0:g.Lmax*100/(spec.per||3))*(mobile?1:2.4))));
    const geo=new THREE.InstancedBufferGeometry(),pos=new Float32Array((seg+1)*6),idx=[];for(let i=0;i<=seg;i++){pos.set([i/seg,-1,0,i/seg,1,0],i*6);if(i<seg)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(pos.length).fill(1),3));geo.setIndex(idx);for(const [k,s] of [['G',4],['O',4],['R',4],['F',4],['S',4],['T',2]])geo.setAttribute('a'+k,new THREE.InstancedBufferAttribute(g.A[k].subarray(0,g.n*s),s));geo.instanceCount=g.n;
    const data=new Float32Array(g.nG*K*4),tex=new THREE.DataTexture(data,K,g.nG,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
    const U={uGuides:{value:tex},uHead:{value:new THREE.Matrix3()},uHC:{value:new V()},uRes:{value:new THREE.Vector2(1,1)},uCurl:{value:new THREE.Vector4(0,.05,.05,1)},uFx:{value:new THREE.Vector4(.4,.4,0,0)},uWidth:{value:.00006},uMinPx:{value:.5},uTime:{value:0},uShift:{value:0},uVol:{value:.005},uGrey:{value:0},uHlAmt:{value:0},uWet:{value:0},uTipAmt:{value:0},uShine:{value:1},
      uRoot:{value:hex('#1a120d')},uMid:{value:hex('#3b2417')},uTip:{value:hex('#3b2417')},uHl:{value:hex('#d9b27a')},uKeyDir:{value:new V(0,1,0)}};
    const mat=new THREE.MeshStandardMaterial({roughness:.5,metalness:0,side:THREE.DoubleSide,envMapIntensity:1});
    mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <beginnormal_vertex>',VMAIN+'\nvec3 objectNormal=hOut;').replace('#include <begin_vertex>','vec3 transformed=hP;').replace('#include <project_vertex>',VPROJ)
        .replace('#include <worldpos_vertex>',`vec4 worldPosition=vec4(hP+uKeyDir*.0045,1.);
 vTan=normalize((viewMatrix*vec4(hT,0.)).xyz);float hr=aR.w;vec3 hC=mix(uRoot,uMid,smoothstep(0.,.3,hu));hC=mix(hC,uTip,smoothstep(.4,1.,hu)*uTipAmt);if(hh(hr*77.+1.)<uHlAmt*(.35+.65*hh(aG.x*3.7)))hC=mix(hC,uHl,.85*smoothstep(.02,.3,hu));if(hh(hr*31.+5.)<uGrey)hC=vec3(.52,.52,.53);
 hC*=.78+.44*hh(hr*13.);hC*=mix(1.,.55,uWet);vHC=hC;float lay=dot(uHead*aR.xyz,hOut);vH=vec4(mix(.42,1.,smoothstep(0.,.2,hu))*clamp(.78+.34*lay,.3,1.1),hu,hr,0.);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+FRAG).replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection=1.;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};
    mat.customProgramCacheKey=()=>'n0gpuhair-1';
    const dep=new THREE.MeshDepthMaterial({side:THREE.DoubleSide}),DU={...U,uRes:{value:new THREE.Vector2(1024,1024)},uMinPx:{value:.62}};dep.onBeforeCompile=sh=>{Object.assign(sh.uniforms,DU);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VERT).replace('#include <begin_vertex>',VMAIN+'\nvec3 transformed=hP;').replace('#include <project_vertex>',VPROJ);};dep.customProgramCacheKey=()=>'n0gpuhair-d1';
    const m=new THREE.Mesh(geo,mat);m.name=name;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.customDepthMaterial=dep;m.userData.noExport=true;
    const sizeV=new THREE.Vector2();
    m.onBeforeRender=(re,sc,cam)=>{re.getDrawingBufferSize(sizeV);const rt=re.getRenderTarget();if(rt)sizeV.set(rt.width,rt.height);U.uRes.value.copy(sizeV);
      /* fewer strands when the head is small on screen: each one is already at its minimum width there */
      const px=sizeV.y*.24/Math.max(.2,2*Math.tan(cam.fov*.00872665)*cam.position.distanceTo(U.uHC.value)),k=Math.min(1,Math.max(.16,px/(mobile?620:760)))*lod;geo.instanceCount=Math.max(1,Math.round(g.n*k));};
    m.onBeforeShadow=()=>{const s=lights&&lights.key&&lights.key.shadow.mapSize;if(s)DU.uRes.value.set(s.x,s.y);geo.instanceCount=Math.round(g.n*(mobile?.22:.3)*lod);};
    scene.add(m);
    const bands=[];if(g.ties.length&&['pony','plait','pigtails','knot','buns'].includes(g.sp))for(const t of g.ties){const b=new THREE.Mesh(new THREE.TorusGeometry(.0105,.0042,10,28),new THREE.MeshStandardMaterial({color:0x151313,roughness:.85}));b.matrixAutoUpdate=false;b.castShadow=true;b.userData.local=new THREE.Matrix4().compose(t.p,new THREE.Quaternion().setFromUnitVectors(new V(0,0,1),t.n),new V(1,1,1));scene.add(b);bands.push(b);}
    const N=g.nG*K,h={...g,name,m,mat,dep,U,tex,data,bands,o,x:new Float32Array(N*3),p:new Float32Array(N*3),w:new Float32Array(N*3),wp:new Float32Array(N*3),floor:new Float32Array(N),fresh:true,seg,quiet:0,heavy:['box','locs','cornrows','plait','knots'].includes(g.sp)};
    for(let i=0;i<N;i++)h.floor[i]=Math.max(.0008,Math.min(.03,fields.head.at(g.rest[i*3],g.rest[i*3+1],g.rest[i*3+2])*.8));
    stats.build=performance.now()-t0;return h;
  }
  function drop(h){if(!h)return;h.m.removeFromParent();h.m.geometry.dispose();h.mat.dispose();h.dep.dispose();h.tex.dispose();for(const b of h.bands){b.removeFromParent();b.geometry.dispose();b.material.dispose();}}
  let lights=null;const Mh=new THREE.Matrix4(),Mb=new THREE.Matrix4(),Mbi=new THREE.Matrix4(),Mhi=new THREE.Matrix4(),R3=new THREE.Matrix3();
  function sim(h,dt,steps,fx){
    const {rest,x,p,w,wp,nG,pin,arc,floor}=h,e=Mh.elements,N=nG*K;wp.set(w);
    for(let i=0;i<N;i++){const a=rest[i*3],b=rest[i*3+1],c=rest[i*3+2];w[i*3]=e[0]*a+e[4]*b+e[8]*c+e[12];w[i*3+1]=e[1]*a+e[5]*b+e[9]*c+e[13];w[i*3+2]=e[2]*a+e[6]*b+e[10]*c+e[14];}
    let mv=0;for(let i=0;i<N;i+=37)mv=Math.max(mv,Math.abs(w[i*3]-wp[i*3])+Math.abs(w[i*3+1]-wp[i*3+1])+Math.abs(w[i*3+2]-wp[i*3+2]));
    h.el=(h.el||0)+dt;const span=Math.max(h.el,1/240);h.el=0;
    if(h.fresh||mv>1.2){x.set(w);p.set(w);wp.set(w);h.fresh=false;}
    else{/* only the motion that really happened in the simulated time may throw the hair: on slow frames, and for snaps faster than a person moves, the rest carries it along rigidly */
      const cy=Math.min(1,Math.max(h.heavy?.55:.3,1-steps*STEP/span,1-2.6*span/Math.max(mv,1e-6)));for(let i=0;i<N*3;i++){const d=(w[i]-wp[i])*cy;x[i]+=d;p[i]+=d;wp[i]+=d;}}
    const hh=STEP*STEP,sf=(.35+1.5*fx.stiffness)*(h.heavy?1.5:1),gx=-9.81*(-e[4])*1,G=fx.gravity;
    /* gravity as the style already knows it (down in head space) is taken out; what is left appears when the head tilts */
    const ax=9.81*e[4],ay=9.81*e[5]-9.81*G,az=9.81*e[6],hi=Mhi.elements,he=e,bi=Mbi.elements,be=Mb.elements,wnd=fx.wind,damp=h.heavy?.93:fx.wet>.3?.95:.968;
    for(let st=1;st<=steps;st++){const k=st/steps;
      for(let a=0;a<nG;a++){const L=h.G[a].L,short=1-ss(.02,.13,L),np=pin[a],gust=wnd*(4.5+3.5*Math.sin(time*1.7+a*.37)+2*Math.sin(time*5.1+a*1.3)),wx=gust*.95,wy=gust*.18*Math.sin(time*2.9+a),wz=gust*(-.4+.35*Math.sin(time*1.1+a*.21));
        for(let n=0;n<K;n++){const i=a*K+n,o=i*3,rx=wp[o]+(w[o]-wp[o])*k,ry=wp[o+1]+(w[o+1]-wp[o+1])*k,rz=wp[o+2]+(w[o+2]-wp[o+2])*k;
          if(n===0||n<=np){x[o]=p[o]=rx;x[o+1]=p[o+1]=ry;x[o+2]=p[o+2]=rz;continue;}
          const u=(n-np)/(K-1-np),vx=(x[o]-p[o])*damp,vy=(x[o+1]-p[o+1])*damp,vz=(x[o+2]-p[o+2])*damp;p[o]=x[o];p[o+1]=x[o+1];p[o+2]=x[o+2];
          const kg=Math.min(.9,(.0035+.09*(1-u)*(1-u)*(1-u)+.22*short*(1-.5*u))*sf),kl=Math.min(.6,(.02+.3*short)*sf),q=o-3;
          let X=x[o]+vx+(ax+wx*u)*hh,Y=x[o+1]+vy+(ay+wy*u)*hh,Z=x[o+2]+vz+(az+wz*u)*hh;
          X+=(rx-X)*kg;Y+=(ry-Y)*kg;Z+=(rz-Z)*kg;
          const sx=rx-(wp[q]+(w[q]-wp[q])*k),sy=ry-(wp[q+1]+(w[q+1]-wp[q+1])*k),sz=rz-(wp[q+2]+(w[q+2]-wp[q+2])*k);
          X+=(x[q]+sx-X)*kl;Y+=(x[q+1]+sy-Y)*kl;Z+=(x[q+2]+sz-Z)*kl;
          const l=arc[i]-arc[i-1];let dx=X-x[q],dy=Y-x[q+1],dz=Z-x[q+2],d=l/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9);let nx=x[q]+dx*d,ny=x[q+1]+dy*d,nz=x[q+2]+dz*d;
          /* hair can lift, but a lock never ends up standing on its root */
          {const up=ry+(arc[i]-arc[a*K+np])*(.1+.42*u)*(h.heavy?.6:1);if(ny>up){ny=up;}}
          /* skull */
          let lx=hi[0]*nx+hi[4]*ny+hi[8]*nz+hi[12],ly=hi[1]*nx+hi[5]*ny+hi[9]*nz+hi[13],lz=hi[2]*nx+hi[6]*ny+hi[10]*nz+hi[14],s=fields.head.at(lx,ly,lz),hit=0;
          if(s<floor[i]){const g=fields.head.g,c=Math.min(.02,floor[i]-s);nx+=(he[0]*g[0]+he[4]*g[1]+he[8]*g[2])*c;ny+=(he[1]*g[0]+he[5]*g[1]+he[9]*g[2])*c;nz+=(he[2]*g[0]+he[6]*g[1]+he[10]*g[2])*c;hit=1;}
          /* neck, shoulders, chest, with room for clothes */
          if(L>.09||np){lx=bi[0]*nx+bi[4]*ny+bi[8]*nz+bi[12];ly=bi[1]*nx+bi[5]*ny+bi[9]*nz+bi[13];lz=bi[2]*nx+bi[6]*ny+bi[10]*nz+bi[14];s=fields.body.at(lx,ly,lz);const fl=.009;if(s<fl){const g=fields.body.g,c=Math.min(.02,fl-s);nx+=(be[0]*g[0]+be[4]*g[1]+be[8]*g[2])*c;ny+=(be[1]*g[0]+be[5]*g[1]+be[9]*g[2])*c;nz+=(be[2]*g[0]+be[6]*g[1]+be[10]*g[2])*c;hit=1;}}
          x[o]=nx;x[o+1]=ny;x[o+2]=nz;if(hit){p[o]+=(nx-p[o])*.35;p[o+1]+=(ny-p[o+1])*.35;p[o+2]+=(nz-p[o+2])*.35;}
          /* follow-the-leader steals momentum from the parent; give part of it back (Mueller 2012) */
          if(n-1>np){const c=.82;p[q]-=0;p[q]+=(nx-X)*0;x[q]+=0;p[o]+=(nx-X)*(1-c);p[o+1]+=(ny-Y)*(1-c);p[o+2]+=(nz-Z)*(1-c);}}}}
    if(!isFinite(x[N*3-1]+x[4])){x.set(w);p.set(w);}
    const D=h.data;for(let i=0;i<N;i++){D[i*4]=x[i*3];D[i*4+1]=x[i*3+1];D[i*4+2]=x[i*3+2];D[i*4+3]=arc[i];}h.tex.needsUpdate=true;
  }
  function colours(h,c,fx,isBeard){
    const base=hex(!c.color||c.color==='#ffffff'?'#3b2417':c.color),U=h.U;/* hair pigment absorbs along the strand: what you pick is the lit colour, the fibre itself is deeper */
    U.uMid.value.copy(base);U.uRoot.value.copy(c.root?hex(c.root):base.clone().multiplyScalar(.62));U.uTipAmt.value=c.tip?1:0;if(c.tip)U.uTip.value.copy(hex(c.tip));U.uHl.value.copy(hex(c.hl||'#d9b27a'));U.uHlAmt.value=c.hlAmt||0;U.uGrey.value=c.grey||0;
    const sp=h.spec,wavy=!isBeard&&sp.wave&&sp.wave!=='straight'?1:0,amp=(wavy?(sp.amp||0):0)*.01*fx.curl+(!wavy&&fx.curl>1?(fx.curl-1)*.006:0),per=(wavy?sp.per:4)*.01*(fx.curl>1?1/(1+(fx.curl-1)*.35):1),tight=sp.wave==='coily'||sp.wave==='afro';
    U.uCurl.value.set(amp*(1-.6*fx.wet)*(sp.special==='pony'?1:1),Math.max(.006,per),Math.max(.012,Math.min(.09,h.Lmax*.45)),tight?5:sp.wave==='curly'?1.6:1.1);
    U.uFx.value.set(Math.min(1,fx.clump*(tight?.5:1)*Math.min(1,h.Lmax/.05)+fx.wet*.5)*(isBeard?.6:h.ties&&h.ties.length?.22:mobile?.7:1),(isBeard?.4:fx.frizz*(tight?2:1))*(1-.85*fx.wet)*Math.min(1,h.Lmax/.05),0,0);U.uWidth.value=(isBeard?.000055:.000062)*fx.thickness*(h.n<20000?1.5:1);U.uMinPx.value=mobile?.7:.5;
    U.uVol.value=Math.min(.0085,h.Lmax*.09)*fx.volume*(1-.6*fx.wet)*(isBeard?.4:1);U.uShine.value=fx.shine*(1+1.4*fx.wet);U.uWet.value=fx.wet;}
  function hideCards(on){for(const m of hiddenCards)m.layers.enable(0);hiddenCards=[];if(!on)return;const id=H.S.hair.style;H.root.traverse(c=>{if(c.isMesh&&(hair&&(c.name===id||c.name==='HairGroom'||c.name==='StrandHair')||beard&&c.name==='BeardGroom')){c.layers.disable(0);hiddenCards.push(c);}});}
  const covered=()=>H.S.head&&H.S.head.style!=='none'&&!['headband'].includes(H.S.head.style);
  let hideT=0;
  function update(dt,L){
    if(!(dt>=0))dt=0;
    lights=L;const on=enabled&&tier!=='Low'&&H.S.hair&&H.S.hair.render!=='cards'&&!H.S.liveHair,spec=on&&!covered()?specFor(H.S.hair.style):null,bs=on&&H.S.beard&&typeof H.S.beard.style==='string'&&H.S.beard.style.startsWith('b:')?BEARD_BY_ID[H.S.beard.style.slice(2)]:null,fx=fxOf(),c=H.S.hair||{};
    const k=spec?[H.S.hair.style,H.measure.version,H.S.seed,c.length||1,c.density||1,fx.density,fx.volume,fx.part,tier].join('/'):'',bk=bs?[H.S.beard.style,H.measure.version,H.S.beard.length||1,H.S.beard.density||1,tier].join('/'):'';
    if(k!==key){key=k;drop(hair);hair=null;if(spec){const N=(mobile?11000:tier==='Cinematic'?62000:46000)*(spec.top<=3&&!spec.special?1.35:1)*(spec.dens?Math.min(1.2,.75+.25*spec.dens):1);hair=build(spec,{fx,length:c.length||1,count:Math.round(N*fx.density*(c.density||1))},'GpuHair');colKey='';}hideCards(true);hideT=0;}
    if(bk!==bkey){bkey=bk;drop(beard);beard=null;if(bs){beard=build(bs,{fx:{...fx,volume:.6},beard:true,length:H.S.beard.length||1,count:Math.round((mobile?7000:22000)*(H.S.beard.density||1)*(bs.len<.5?1:1.3))},'GpuBeard');colKey='';}hideCards(true);}
    if(!hair&&!beard){if(hiddenCards.length)hideCards(false);return false;}
    if((hideT=(hideT+1)%20)===0)hideCards(true);
    const t0=performance.now(),ck=JSON.stringify([c,H.S.beard,fx]);if(ck!==colKey){colKey=ck;if(hair)colours(hair,c,fx,false);if(beard)colours(beard,H.S.beard,fx,true);}
    const bi=hb(),ti=tb();Mh.multiplyMatrices(H.skeleton.bones[bi].matrixWorld,H.skeleton.boneInverses[bi]);Mhi.copy(Mh).invert();Mb.multiplyMatrices(H.skeleton.bones[ti].matrixWorld,H.skeleton.boneInverses[ti]);Mbi.copy(Mb).invert();R3.setFromMatrix4(Mh);
    acc+=Math.min(dt,.05);const steps=Math.min(mobile?3:4,Math.floor(acc/STEP));acc-=steps*STEP;if(acc>STEP)acc=0;time+=dt;
    for(const h of [hair,beard])if(h){if(steps||h.fresh)sim(h,dt,Math.max(1,steps),h===beard?{...fx,wind:fx.wind*.3,gravity:1}:fx);h.U.uHead.value.copy(R3);h.U.uHC.value.copy(fields.hc).applyMatrix4(Mh);h.U.uTime.value=time;if(L&&L.key)h.U.uKeyDir.value.copy(L.key.position).sub(L.key.target.position).normalize();for(const b of h.bands){b.matrix.multiplyMatrices(Mh,b.userData.local);b.matrixWorldNeedsUpdate=true;}}
    {const U=H.portrait&&H.portrait.uniforms;if(U&&hair){const L=hair.spec,row=hair.sp==='cornrows'||hair.sp==='box'||hair.sp==='knots';U.uScalp.value=row?.12:L.fade&&L.fade[0]<.5?.62:.85;U.uScalpCol.value.copy(hair.U.uRoot.value).multiplyScalar(.55);}}
    stats.strands=(hair?hair.n:0)+(beard?beard.n:0);stats.guides=(hair?hair.nG:0)+(beard?beard.nG:0);stats.ms+=(performance.now()-t0-stats.ms)*.1;return true;
  }
  return {update,stats,set gust(v){gust=v;},setTier(t){tier=t;},setLod(v){lod=v;},reset(){for(const h of [hair,beard])if(h)h.fresh=true;},get hair(){return hair;},get beard(){return beard;},get active(){return !!hair;},
    cardsNow(fn){const vis=[hair,beard].filter(Boolean);for(const h of vis)h.m.visible=false;for(const m of hiddenCards)m.layers.enable(0);try{return fn();}finally{for(const h of vis)h.m.visible=true;hideCards(true);}},
    async asCards(fn){enabled=false;const vis=[hair,beard].filter(Boolean);for(const h of vis){h.m.visible=false;}for(const m of hiddenCards)m.layers.enable(0);try{return await fn();}finally{enabled=true;for(const h of vis)h.m.visible=true;hideCards(true);}},
    dispose(){hideCards(false);drop(hair);drop(beard);hair=beard=null;key=bkey='';}};
}
