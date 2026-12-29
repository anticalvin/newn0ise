/* Portrait look for the Character editor: procedural, licence-free, scale-aware skin detail, a restrained subsurface approximation, and eyes with a wet cornea.
   Nothing here is downloaded and nothing is a second avatar system: it only changes how the existing body and eye materials are lit (human.js calls into it).
   Everything can be switched off (H.setPortraitLook(false)) so the old look is one click away for side-by-side comparison. See docs/FACE_SCULPT.md. */

import {inkUniforms,INK_GLSL,INK_COLOR} from './ink.js';
import {HAIRLINE_GLSL,earSet} from './hx/hairline.js';
import {FACE_GLSL,FACE_MM,MOUTH_Y} from './skinshade.js';
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

/* ---- Skin detail, phase 1 -------------------------------------------------------------------------------------------------------------------------------
   One RGBA tile (45 mm of skin): R = pore pits, G = the fine plates the skin surface is broken into (furrows of a jittered Voronoi, .8 mm) with grain, B = skin lines (two crossing, patchy groove sets), A = pore cavity. Pores are placed by dart throwing on a
   torus (no grid), with clustering driven by low-frequency noise, log-normal sizes, slight elongation and depth variance. Each layer fades with its own pixel footprint in the shader.
   The tile is sampled in HEAD-LOCAL coordinates (the bind-pose position of the vertex, in metres), planar from the front and the side, not in UV space, so pore size is the same on the
   forehead and the jaw and does not depend on how the MakeHuman UVs are laid out. Per-vertex zone weights (below) switch it off on lips and lids, enlarge it on nose and cheeks,
   make it finer on the forehead, and add redness. Pure code, no assets. */
export const TILE_M=.045;
export const PORE_SPACING_MM=1.05; /* real facial pores are about .5 to 1 mm apart */
const wrap=(v,n)=>((v%n)+n)%n;
export function skinDetailTex(THREE,N=512){
  const r=mulberry(7),H=N*N,R=new Float32Array(H),G=new Float32Array(H),B=new Float32Array(H),A=new Float32Array(H);
  const lat=(n,seed)=>{const q=mulberry(seed),a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=q();return a;};
  const vn=(L,n,u,v)=>{const x=u*n,y=v*n,x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const a=L[wrap(y0,n)*n+wrap(x0,n)],b=L[wrap(y0,n)*n+wrap(x0+1,n)],c=L[wrap(y0+1,n)*n+wrap(x0,n)],d=L[wrap(y0+1,n)*n+wrap(x0+1,n)];return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;};
  const Lc=lat(8,5),Lg1=lat(N/2,23),Lg2=lat(N,31),Lw=lat(16,9),Lp=lat(6,13);
  /* pores: dart throwing with a clustering density field */
  const sp=N/(TILE_M*1000/PORE_SPACING_MM),r0=sp*.62,cs=Math.max(2,Math.ceil(N/r0)),cell=N/cs,grid=Array.from({length:cs*cs},()=>[]),P=[];
  const want=Math.round((N/sp)*(N/sp)*.95);
  for(let tries=0;tries<want*30&&P.length<want;tries++){
    const x=r()*N,y=r()*N;if(r()<.04)continue; /* uniform density: no low-frequency clustering (it read as patches on the skin) */
    const gx=Math.floor(x/cell),gy=Math.floor(y/cell);let bad=false;
    for(let j=-1;j<=1&&!bad;j++)for(let i=-1;i<=1&&!bad;i++){for(const q of grid[wrap(gy+j,cs)*cs+wrap(gx+i,cs)]){let dx=Math.abs(q[0]-x),dy=Math.abs(q[1]-y);if(dx>N/2)dx=N-dx;if(dy>N/2)dy=N-dy;if(dx*dx+dy*dy<r0*r0){bad=true;break;}}}
    if(bad)continue;
    const rad=sp*.2*Math.exp((r()-.5)*.9),el=1+r()*.5,ang=(r()-.5)*.7,depth=.45+.55*r();
    P.push([x,y,rad,el,ang,depth]);grid[gy*cs+gx].push(P[P.length-1]);
  }
  for(const [x,y,rad,el,ang,dp] of P){const ex=rad*el,ey=rad/Math.sqrt(el),reach=Math.ceil(Math.max(ex,ey)*2.4),ca=Math.cos(ang),sa=Math.sin(ang);
    for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){const px=Math.round(x)+i,py=Math.round(y)+j,dx=px-x,dy=py-y,u=(dx*ca+dy*sa)/ex,v=(-dx*sa+dy*ca)/ey,d2=u*u+v*v;if(d2>5.8)continue;
      const f=Math.exp(-d2*1.6)*dp,o=wrap(py,N)*N+wrap(px,N);R[o]+=f;A[o]+=f;}}
  /* plates: every texel's distance to the furrow between its two nearest plate centres */
  const pc=Math.round(TILE_M*1000/.8),cx=new Float32Array(pc*pc),cy=new Float32Array(pc*pc),F=new Float32Array(H);for(let i=0;i<cx.length;i++){cx[i]=.12+.76*r();cy[i]=.12+.76*r();}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*pc,v=y/N*pc,iu=Math.floor(u),iv=Math.floor(v);let a=9,b=9;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const k=wrap(iv+j,pc)*pc+wrap(iu+i,pc),dx=iu+i+cx[k]-u,dy=iv+j+cy[k]-v,d=dx*dx+dy*dy;if(d<a){b=a;a=d;}else if(d<b)b=d;}
    F[y*N+x]=Math.min(1,(Math.sqrt(b)-Math.sqrt(a))/.42);}
  /* grain, and skin lines: two crossing groove sets, broken up by noise so they read as creases, not a pattern */
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,o=y*N+x;
    G[o]=.5+.5*F[o]*(2-F[o])-.5+(vn(Lg1,N/2,u,v)-.5)*.22;
    const w=vn(Lw,16,u,v)*6.28318*1.5,fq=Math.round(N/70);
    const l1=Math.pow(1-Math.abs(Math.sin((u*3+v*0)*fq*.5*3.14159*2+w)),7),l2=Math.pow(1-Math.abs(Math.sin((u*.55+v*.84)*Math.round(fq*.9)*6.28318+w*1.2)),9),m=vn(Lp,6,u,v);
    B[o]=Math.min(1,l1*.9*Math.max(0,m*1.6-.35)+l2*.7*Math.max(0,(1-m)*1.5-.35));
  }
  /* R, G, B are .5 on flat skin and fall in pits / grooves, so the shader works with (value - .5), G is .25 in a furrow and .75 on a plate; A is the pore cavity */
  const data=new Uint8Array(H*4),cl=v=>Math.max(0,Math.min(255,v));
  for(let i=0;i<H;i++){data[i*4]=cl((.5-Math.min(1,R[i])*.5)*255);data[i*4+1]=cl((.25+G[i]*.5)*255);data[i*4+2]=cl((.5-B[i]*.5)*255);data[i*4+3]=cl((1-Math.exp(-A[i]*1.6))*255);}
  const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;t.name='skin-detail-'+N;
  t.needsUpdate=true;return t;
}

/* Per-vertex zone weights from head-local position (in inter-pupil units from the eye midpoint, so it follows any head). Attribute skinZone: x pore strength, y scale, z redness, w ear distance.
   Updated after every shape rebuild; the body below the neck keeps a weaker, plain detail (body skin is a later phase). */
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const box=(lo,hi,x,e=.18)=>sstep(lo-e,lo+e,x)*(1-sstep(hi-e,hi+e,x));
export function skinZones(THREE,geo,eyeL,eyeR,vmap,FB){
  const ears=vmap?earSet(vmap,FB):[];
  const P=geo.attributes.position.array,n=P.length/3;let Z=geo.attributes.skinZone;
  if(!Z||Z.count!==n){Z=new THREE.BufferAttribute(new Float32Array(n*4),4);Z.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('skinZone',Z);}
  let face=geo.attributes.faceCoord;
  if(!face||face.count!==n){
    face=new THREE.BufferAttribute(new Float32Array(n*3),3);
    geo.setAttribute('faceCoord',face);
  }
  const mx=(eyeL.x+eyeR.x)/2,my=(eyeL.y+eyeR.y)/2,mz=(eyeL.z+eyeR.z)/2,ip=eyeL.distanceTo(eyeR)||.058,o=Z.array;
  for(let i=0;i<n;i++){
    const x=Math.abs(P[i*3]-mx)/ip,y=(P[i*3+1]-my)/ip,z=(P[i*3+2]-mz)/ip;
    face.setXYZ(i,(P[i*3]-mx)/ip,y,z);
    let str=.5,sc=1,red=0,near=9;
    if(y>-3.7&&y<2.6){
      str=1;
      const lips=box(-2.2,-1.45,y,.34)*(1-sstep(.5,1.3,x))*sstep(-.4,.2,z); /* wide soft edges: no hard pore band against the lips */
      const lid=box(-.4,.46,y,.1)*(1-sstep(.38,.62,Math.abs(x-.5)))*sstep(-.5,.1,z);
      const fore=sstep(.5,.85,y)*(1-sstep(1.6,2.0,y));
      const nose=box(-1.35,-.45,y,.15)*(1-sstep(.28,.45,x))*sstep(.0,.5,z);
      const cheek=sstep(.3,.55,x)*(1-sstep(1.4,1.7,x))*box(-1.75,-.35,y,.2)*sstep(-.6,.2,z);
      const neck=1-sstep(-3.0,-2.6,y);
      str*=(1-.0*lips)*(1-.9*lid)*(1+.06*(nose+cheek))*(1-.3*neck);
      sc=1-.1*Math.min(1,nose+cheek)+.12*fore+.05*neck;
      red=.5*sstep(1.5,1.8,x)*box(-1.2,1.2,y,.3);
      /* w: distance to the ear's own surface, for the hairline round it */
      if(x>.75&&y>-1.6&&y<1.1){const px=P[i*3],py=P[i*3+1],pz=P[i*3+2];for(const e of ears){const dx=P[e*3]-px,dy=P[e*3+1]-py,dz=P[e*3+2]-pz,d=dx*dx+dy*dy+dz*dz;if(d<near)near=d;}near=near<9?Math.sqrt(near)/ip:9;}
    }
    if(y>=2.6)str=.8;
    o[i*4]=str;o[i*4+1]=sc;o[i*4+2]=red;o[i*4+3]=near;
  }
  Z.needsUpdate=true;face.needsUpdate=true;
}

/* Skin. Pigment and relief are evaluated per pixel in canonical face coordinates (skinshade.js), so lips, freckles, moles, pores and beard shadow stay sharp at any distance and
   any texture size; the baked map underneath only carries the slow colour. Light: wrapped diffuse with a red penumbra, a broad lobe and a tight oily lobe that both follow the relief.
   Uniforms: uDetail 0/1, uTile (1/m), uDepth (m), uTexN, uSp (pore spacing in texels), uDet (texture), uSss, uScalp, uScalpCol; uLipCol + uLip (natural amount, makeup amount,
   gloss, 0), uFreckCol + uFreck, uMole[10] (canonical centre, radius mm) + uMoleN, uBeardCol + uBeardK (shadow, follicles). */
export const skinUniforms=THREE=>({uLipCol:{value:new THREE.Color('#b2605f')},uLip:{value:new THREE.Vector4(.5,0,0,0)},uFreckCol:{value:new THREE.Color('#8a4a2a')},uFreck:{value:0},
  uMole:{value:Array.from({length:10},()=>new THREE.Vector4(0,99,0,1))},uMoleN:{value:0},uBeardCol:{value:new THREE.Color('#20140e')},uBeardK:{value:new THREE.Vector2()},uLife:{value:new THREE.Vector4()},uMove:{value:new THREE.Vector4()},uHero:{value:0},...inkUniforms(THREE)});
export function patchSkinShader(THREE,mat,U){
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 faceCoord;attribute vec3 faceBase;attribute float beardMask;attribute vec4 skinZone;attribute float skCav;attribute float clothUnder;attribute float skTuck;attribute vec4 limb;varying vec4 vLimb;varying float vCav;varying float vUnder;varying float vBeard;varying vec3 vFaceCoord;varying vec3 vFB;varying vec4 vZone;varying vec3 vSP;varying vec3 vSN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFaceCoord=faceCoord;vFB=faceBase;vBeard=beardMask;vZone=skinZone;vSP=position;vSN=normal;vCav=skCav;vLimb=limb;transformed-=objectNormal*(clothUnder+skTuck);vUnder=clothUnder;');
    const pars=`#include <common>
uniform float uCav;uniform float uDetail,uTile,uDepth,uTexN,uSp,uScalp,uFreck;uniform vec2 uPart,uBeardK;uniform vec3 uFade;uniform vec3 uScalpCol,uLipCol,uFreckCol,uBeardCol;uniform float uHero;uniform vec4 uLife,uMove;uniform vec4 uLip,uMole[10];uniform int uMoleN;uniform sampler2D uDet;varying float vCav;varying float vUnder;varying float vBeard;varying vec3 vFaceCoord;varying vec3 vFB;varying vec4 vZone;varying vec3 vSP;varying vec3 vSN;
${HAIRLINE_GLSL}${FACE_GLSL}${INK_GLSL}
vec3 skFade(vec2 c){float fp=max(length(dFdx(c)),length(dFdy(c)))*${(TILE_M*1000).toFixed(1)};return vec3(1.-smoothstep(.36,.95,fp),1.-smoothstep(.2,.52,fp),1.-smoothstep(.5,1.6,fp));}
float skH(vec2 c,vec3 f){vec4 t=texture2D(uDet,c);return (t.r-.5)*f.x*.62+(t.g-.5)*f.y*.34+(t.b-.5)*f.z*.22;}
vec3 skPerturb(vec3 sp,vec3 sn,vec2 dh,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 R1=cross(sy,sn),R2=cross(sn,sx);float det=dot(sx,R1)*fd;vec3 g=sign(det)*(dh.x*R1+dh.y*R2);return normalize(abs(det)*sn-g);}`;
    const colorBlock=`#include <color_fragment>
float skStr=vZone.x*uDetail*mix(.7,1.,smoothstep(.3,.7,skNoise(vSP*85.))),skCav=0.,skHt=0.,skLip=0.,skWet=0.,skinOil=0.,skDark=0.,skSweat=0.;
vec3 skN=normalize(vSN);vec2 skCF=vSP.xy*uTile*vZone.y,skCS=vSP.zy*uTile*vZone.y,skCT=vSP.xz*uTile*vZone.y;vec3 skW=pow(abs(skN.zxy),vec3(7.))+.0001;skW/=skW.x+skW.y+skW.z;
if(uDetail>.5){
 float px=length(fwidth(vSP))*1000.; // millimetres of skin under one pixel
 vec3 base=max(diffuseColor.rgb,vec3(.002)),c=vFB,mm=c*${FACE_MM.toFixed(1)};
 // the source photographs are lit warm: pull them to neutral first, then lay the living colour on top
 {float l=dot(base,vec3(.3,.59,.11));base=mix(vec3(l),base,.86)*vec3(.955,.92,.93);}
 float L0=dot(base,vec3(.3,.59,.11)),dark=1.-smoothstep(.03,.22,L0),ax=abs(c.x),front=smoothstep(-.6,0.,c.z)*step(-2.4,c.y);
 vec3 ff=skFade(skCF);vec4 tx=texture2D(uDet,skCF)*skW.x+texture2D(uDet,skCS)*skW.y+texture2D(uDet,skCT)*skW.z;
 skCav=clamp(.5-tx.g,0.,.3)*ff.y*.7+tx.a*ff.x*.62;
 // blood and oil. Nose, cheeks and chin are redder, the forehead yellower, the sockets thin and cool; all of it broken up, none of it a clean patch
 float mott=skNoise(vSP*62.)*.6+skNoise(vSP*170.)*.4,slow=skNoise(vSP*24.);
 float noseR=exp(-pow(ax/.3,2.)-pow((c.y+.74)/.22,2.))*front,cheekR=exp(-pow((ax-.74)/.38,2.)-pow((c.y+.58)/.34,2.))*front,chinR=exp(-pow(ax/.34,2.)-pow((c.y+1.62)/.18,2.))*front,brow=exp(-pow(ax/.8,2.)-pow((c.y-.85)/.35,2.))*front;
 float socket=exp(-pow((ax-.5)/.4,2.)-pow((c.y+.12)/.2,2.))*front,bridge=exp(-pow(ax/.2,2.)-pow((c.y+.35)/.5,2.))*front;
 float blood=(noseR*.9+cheekR*.8+chinR*.45)*(.35+1.1*mott)+(mott-.5)*.5;
 base*=1.+vec3(.05,-.105,-.10)*blood*mix(1.,.55,dark);
 base*=1.+vec3(.012,.004,-.05)*brow+vec3(-.075,-.10,-.065)*socket*mix(1.,.6,dark);
 base*=1.+vec3(.05,.055,.05)*(slow-.5)+vec3(.05,.07,.08)*(mott-.5);
 skinOil=clamp(bridge+.75*brow+.55*noseR+.35*cheekR+.3*chinR,0.,1.);
 // pores and furrows: a little darker and redder down inside
 base*=1.-vec3(.42,.56,.6)*clamp(skCav,0.,1.)*skStr;
 // broad skin texture that breaks the highlight up before single pores can be seen
 float big=1.-smoothstep(.9,2.6,px);skHt+=((skNoise(vSP*270.)-.5)*.00010+(skNoise(vSP*640.)-.5)*.00006*(1.-smoothstep(.4,1.,px)))*skStr*big;
 // freckles, three sizes; every mark has its own strength, and the colour is the skin's own, deepened
 if(uFreck>.005&&c.y>-11.){float D=frDensity(c,uFreck)*(.55+.9*skNoise(c*3.1+4.));if(D>.02){
  float near=1.-smoothstep(.5,1.6,px),k=skMarks(mm,1.7,.30,.62,D,.5)*.62;k=max(k,skMarks(mm+31.,2.9,.5,1.15,D*.95,.42)*.9);k=max(k,skMarks(mm+77.,6.2,.9,1.9,D*.6,.34)*.85);
  k*=.75+.5*skNoise(mm*2.6);k=mix(D*.3,k,near);vec3 fc=min(mix(uFreckCol,base*vec3(.5,.34,.24),.45),base*vec3(.72,.55,.46));base=mix(base,fc,clamp(k*(.55+.45*uFreck),0.,.88));}}
 // moles: flat brown or slightly raised, soft edged, never a perfect circle
 for(int i=0;i<uMoleN;i++){vec3 d=(c-uMole[i].xyz)*${FACE_MM.toFixed(1)};float r=uMole[i].w,l=length(d);if(l<r*1.6){float e=l+(skNoise(mm*1.7+float(i)*9.)-.5)*r*.6,k=1.-smoothstep(r*.62,r*1.08,e);base=mix(base,base*vec3(.2,.13,.1)*(.8+.5*skNoise(mm*5.)),k*.9);skHt+=.00035*r*k*(1.-.5*e/r)*fract(float(i)*.37+.4);}}
${INK_COLOR}
 // the shadow of a beard on the skin: soft under the hair, single follicles close up
 if(uBeardK.x>.001&&vBeard>.004){float b=vBeard*vBeard*(3.-2.*vBeard),nr=1.-smoothstep(.12,.42,px),dt=nr>.01?skMarks(mm,.85,.07,.17,.92*b,.35):0.;
  base=mix(base,mix(base,uBeardCol,.94),clamp(b*uBeardK.x*(.82+.36*mott),0.,.96));base=mix(base,uBeardCol,mix(b*uBeardK.y*.34,dt*uBeardK.y,nr));skinOil*=1.-.7*b;}
 // a lived-in face: creases (x: depth in metres, y: how dark), sun, sweat
 if(uLife.x+uMove.x+uMove.y+uMove.z>.01&&c.y>-4.6&&vUnder<.0005){vec2 cr=skCrease(c,uLife.x,uMove)*(1.-.75*vBeard);float cw=1.-smoothstep(1.1,3.4,px);skHt-=cr.x*mix(.35,1.,cw);base*=1.-vec3(.40,.55,.58)*clamp(cr.y,0.,1.)*mix(.6,1.,cw);skCav=max(skCav,cr.y*.5);
  // old skin is leathery: fine crossing lines everywhere, and the colour goes uneven
  float hide=uLife.x*uLife.x*(1.-smoothstep(.35,1.3,px));if(hide>.01){float g=abs(skNoise(vec3(mm.x*.85+mm.y*.4,mm.y*1.1,mm.z*.6))*2.-1.)*.6+abs(skNoise(vec3(mm.x*1.5-mm.y*.7,mm.y*1.7,mm.z)+9.)*2.-1.)*.4;skHt+=.00016*hide*smoothstep(0.,.5,g)*front;}
  base*=1.+vec3(.10,.0,-.06)*uLife.x*(slow-.55);}
 if(uLife.y>.01){ // sun: burnt where a face sticks out and where a collar is open, and the brown spots that stay
  float nk=exp(-pow(ax/.9,2.))*smoothstep(-6.6,-4.6,c.y)*(1.-smoothstep(-2.6,-1.9,c.y)),bu=clamp(max(max(noseR,cheekR*.9),max(brow*.95,.5*front))+nk*.9,0.,1.)*(.55+.75*mott);
  if(c.y<-6.)bu=.35*(.5+.8*mott);base*=mix(vec3(1.),mix(vec3(.98,.68,.62),vec3(.90,.74,.68),dark),clamp(bu*uLife.y*.55,0.,1.));
  float sp=skMarks(mm+53.,8.5,.8,2.6,.30*uLife.y,.45)*(1.-smoothstep(1.2,4.,px));base*=1.-vec3(.22,.36,.44)*sp;
  float th=1.-smoothstep(0.,.10,abs(skNoise(vec3(c.xy*9.,c.z*6.)+3.)*2.-1.));base*=1.-vec3(.0,.22,.20)*th*(noseR+cheekR*.6)*uLife.y*(1.-smoothstep(.3,1.,px));}
 if(uLife.z>.01){ // sweat: a wet film first, then beads that hold their own highlight
  float zn=clamp(max(max(brow*1.1,noseR),max(cheekR*.65,socket*.6))+.45*(1.-front)+.35*front,0.,1.),fl=zn*(.55+.9*slow);skSweat=clamp(uLife.z*fl*1.25,0.,1.);
  float nr=1.-smoothstep(.25,.9,px),D=clamp((uLife.z-.35)*1.3,0.,1.)*zn;if(nr>.01&&D>.02){float b=max(skMarks(mm+11.,1.9,.22,.62,D*.8,.25),skMarks(mm+5.,4.2,.45,1.15,D*.5,.22));skHt+=.00042*sqrt(clamp(b,0.,1.))*nr;skSweat=max(skSweat,b*nr);}
  base*=1.-.10*skSweat;}
 // lips
 float sd=lipSD(c)+(skNoise(vec3(c.xy*21.,1.))-.5)*.02+(skNoise(vec3(c.xy*70.,4.))-.5)*.010;
 if(ax<.56&&sd>-.12&&c.z>-.4){
  float lf=smoothstep(-.35,-.1,c.z),red=smoothstep(-.014,.026,sd)*lf,low=smoothstep(-.02,.03,${(-MOUTH_Y).toFixed(3)}*-1.-c.y),nr=1.-smoothstep(.16,.6,px);
  float warp=(skNoise(vec3(c.xy*8.,5.))-.5)*1.7,g1=1.-smoothstep(0.,.42,abs(skNoise(vec3(c.x*36.+warp,c.y*4.5,2.))*2.-1.)),g2=1.-smoothstep(0.,.5,abs(skNoise(vec3(c.x*83.+warp*2.,c.y*11.,8.))*2.-1.));
  float body=smoothstep(.0,.11,sd),seam=exp(-pow((c.y+${(-MOUTH_Y).toFixed(3)})/.017,2.))*(1.-smoothstep(.38,.44,ax))*lf;
  vec3 nat=base*mix(mix(vec3(.80,.47,.50),vec3(.90,.52,.545),low),mix(vec3(.60,.50,.58),vec3(.98,.70,.80),low),dark);
  nat=mix(base,nat,clamp(.5+.62*uLip.x,0.,1.))*(1.+.16*(skNoise(vec3(c.xy*17.,9.))-.5));
  vec3 paint=uLipCol*(.93+.14*skNoise(vec3(c.x*60.,c.y*9.,3.)));vec3 lc=mix(nat,paint,clamp(uLip.y,0.,1.)*.94);
  lc*=1.-(.20*g1+.10*g2)*body*nr*(1.-.5*uLip.y);
  base=mix(base,lc,red);
  base*=1.+vec3(.05,.045,.04)*smoothstep(-.075,-.03,sd)*(1.-smoothstep(-.03,.004,sd))*lf; // the pale roll that frames the red
  base*=1.-vec3(.50,.62,.60)*seam;
  skHt=mix(skHt,-(g1*.00016+g2*.00006)*body*nr,red)+.00022*smoothstep(-.05,.02,sd)*lf;
  skLip=red;skWet=red*body*(.55+.45*low)*(1.-.35*g1);skStr*=1.-smoothstep(-.04,.01,sd)*lf;skCav*=1.-red;
 }
 /* deep skin holds its warmth in brown, not in red */
 {float dl=dot(base,vec3(.3,.59,.11));skDark=1.-smoothstep(.05,.26,dl);base=mix(base,dl*vec3(1.42,.93,.66),.5*skDark*(1.-.7*skLip)*(1.-inkA));}
 diffuseColor.rgb=mix(base,base*vec3(1.05,.9,.87),clamp(vZone.z,0.,1.)*.45*(1.-skLip));
}
float rootCover=0.;if(uScalp>.01&&vZone.w>.001){float hz=skHair(vFaceCoord,vZone.w);/* roots: dots close up, their average from further away, never flat paint */
 float rf=1.-smoothstep(.0003,.0011,length(fwidth(vSP))),dots=smoothstep(.5,.78,skNoise(vSP*1500.));float st=skNoise(vec3(vSP.x*620.,vSP.y*620.,vSP.z*90.));// Dark, dense root fibres form a continuous base only inside the actual hairline. A few lighter follicles
 // remain, rather than 70% bright bare skin showing between every sub-pixel strand in close-up.
 float full=smoothstep(.01,.98,hz);
 hz=full*mix(.93+.055*st,.88+.105*dots,rf);
 if(uPart.y<-.5)hz*=1.-smoothstep(.32,.5,abs(vFaceCoord.x)); // deliberately bare sides of a mohawk
 if(uPart.y>.5){float pw=(vFaceCoord.x-uPart.x+.012*sin(vFaceCoord.z*9.))/.03;hz*=1.-.75*exp(-pw*pw)*smoothstep(.95,1.2,vFaceCoord.y)*smoothstep(-1.9,-1.4,vFaceCoord.z);}
 float cut=hz*uScalp*mix(uFade.z,1.,pow(smoothstep(uFade.x,uFade.y,vFaceCoord.y+.28*(1.-smoothstep(-1.9,-1.15,vFaceCoord.z))),1.35));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(.93,.92,.94),(1.-uFade.z)*(.05*skHair(vFaceCoord,vZone.w)+.26*smoothstep(0.,.3,cut)));rootCover=clamp(cut,0.,.975);diffuseColor.rgb=mix(diffuseColor.rgb,uScalpCol,rootCover);}
diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.64,.58),clamp(vCav*uCav,0.,1.));`;
    const rough=`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor*(1.-.24*skinOil)*(1.+clamp(skCav,0.,1.)*skStr*.8)*(1.+uDetail*.34*(skNoise(vSP*46.)-.5)),0.,1.);
roughnessFactor=mix(roughnessFactor,mix(.44,.2,max(uLip.z,0.))*(1.+.25*(1.-skWet)),skLip*uDetail);
roughnessFactor=mix(roughnessFactor,.30,skSweat*.72);
roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.88),rootCover); // roots are matte, not the glossy skin underneath`;
    const nrm=`#include <normal_fragment_maps>
if(uDetail>.5){vec2 dh=vec2(0.);vec3 sf=skFade(skCF);
 if(sf.x>.001&&skStr>.01){vec2 dF=vec2(0.),dS=vec2(0.),dT=vec2(0.);
  if(skW.x>.02){float h=skH(skCF,sf);dF=vec2(skH(skCF+dFdx(skCF),sf)-h,skH(skCF+dFdy(skCF),sf)-h);}
  if(skW.y>.02){float h=skH(skCS,sf);dS=vec2(skH(skCS+dFdx(skCS),sf)-h,skH(skCS+dFdy(skCS),sf)-h);}
  if(skW.z>.02){float h=skH(skCT,sf);dT=vec2(skH(skCT+dFdx(skCT),sf)-h,skH(skCT+dFdy(skCT),sf)-h);}
  dh=(dF*skW.x+dS*skW.y+dT*skW.z)*uDepth*skStr*(1.-rootCover);}
 dh+=vec2(dFdx(skHt),dFdy(skHt));
 normal=skPerturb(-vViewPosition,normal,dh,faceDirection);}`;
    const chunk=THREE.ShaderChunk.lights_physical_pars_fragment.replace('void RE_Direct_Physical(','uniform float uSss;\nvoid RE_Direct_Physical(').replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
      `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	{ float wrapW = uSss * 0.42; float rawNL = dot( geometryNormal, directLight.direction );
	  float wrapNL = saturate( ( rawNL + wrapW ) / ( 1.0 + wrapW ) ); float scat = max( wrapNL - dotNL, 0.0 );
	  vec3 sc = material.diffuseContribution * mix( vec3( 1.05, 0.36, 0.22 ), vec3( 0.82, 0.5, 0.36 ), 1.0 - smoothstep( 0.05, 0.26, dot( material.diffuseContribution, vec3( .3, .59, .11 ) ) ) );
	  reflectedLight.directDiffuse += directLight.color * scat * BRDF_Lambert( sc ) * uSss * ( 1.0 - F ); }`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',pars).replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\n if(uDetail>.5)clearcoatNormal=normalize(mix(clearcoatNormal,normal,.8));\n#endif').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n\tmaterial.specularF90*=(1.-clamp(skCav,0.,1.)*skStr*.7)*(1.-.85*smoothstep(.2,.9,rootCover));material.specularColor*=(1.-clamp(skCav,0.,1.)*skStr*.6)*mix(.55,1.,smoothstep(.03,.36,dot(diffuseColor.rgb,vec3(.3,.59,.11))));\n#ifdef USE_CLEARCOAT\n\tif(uDetail>.5){material.clearcoat*=mix(1.,.5,skDark)*(.35+1.1*skinOil+2.4*skWet*(1.+2.*uLip.z))*(1.-clamp(skCav,0.,1.)*skStr)*(1.-rootCover);material.clearcoat=max(material.clearcoat,skSweat*.62*(1.-rootCover));material.clearcoatRoughness=mix(material.clearcoatRoughness,.16,max(skWet*.5,skSweat));}\n#endif\nmaterial.roughness=min(1.,material.roughness+.07*skDark*(1.-skWet));\n#ifdef USE_SHEEN\n\tmaterial.sheenColor*=clamp(diffuseColor.rgb*2.4,0.,1.)*(1.-.9*smoothstep(.2,.9,rootCover));\n#endif').replace('#include <color_fragment>',colorBlock).replace('#include <roughnessmap_fragment>',rough).replace('#include <normal_fragment_maps>',nrm).replace('#include <lights_physical_pars_fragment>',chunk).replace('#include <aomap_fragment>','#include <aomap_fragment>\n\t/* out in a world a face turned from the sun still has to read: lift what the surroundings give it, most where it faces the viewer, more for deep skin */\n\tif(uHero>.001){float hv=saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse*=1.+uHero*(.45+.85*hv)*(1.+.9*skDark);reflectedLight.indirectSpecular*=1.+uHero*(.5+.9*skDark);}\n\t{float cv=clamp(vCav*uCav,0.,1.);reflectedLight.indirectDiffuse*=1.-cv*.9;reflectedLight.indirectSpecular*=1.-cv*.9;reflectedLight.directDiffuse*=1.-cv*.5;reflectedLight.directSpecular*=1.-cv*.7;}');
  };
  mat.skinU=U;mat.customProgramCacheKey=()=>'n0skin-p35';
}

/* Eye shader: the iris is refracted through the cornea and sits behind it (parallax), the pupil follows uEye.z (the editor sets it from the light level). uEye = (iris radius px, base pupil radius px, pupil scale). */
export function patchEyeShader(THREE,mat,U){
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uEye=U.uEye;sh.uniforms.uPar=U.uPar;sh.uniforms.uSz=U.uSz;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vEP;varying vec3 vEC;varying vec3 vEW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEP=position;vEC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vEW=normalize(mat3(modelMatrix)*normal);');
    /* eyOcc: the socket and lids shade the eyeball. The upper lid casts a soft shadow over the top third, the lower lid a little, and the sclera falls off toward
       the corners. Without it the whites are lit like a bare sphere and read as glowing stickers. */
    const map=`float eyOcc=1.,eyIris=0.;
#ifdef USE_MAP
 vec3 pe=normalize(vEP);vec3 vd=normalize(vEC-vEP);vec3 rr=refract(-vd,pe,1./1.34);
 float depthI=.26;float tt=depthI/max(.15,-dot(rr,pe));vec3 qq=normalize(pe+rr*tt*uPar);
 float ang=acos(clamp(pe.z,-1.,1.));float msk=1.-smoothstep(.56,.72,ang);
 vec2 uv0=vMapUv,uv1=vec2(fract(atan(qq.z,-qq.x)/6.28318530718),1.-acos(clamp(qq.y,-1.,1.))/3.14159265359);
 vec2 uvE=mix(uv0,uv1,msk);
 vec2 dd=(uvE-vec2(.25,.5))*uSz;float rl=length(dd);float Ri=uEye.x,pb=uEye.y,pn=uEye.y*uEye.z;
 if(rl<Ri&&rl>.001){float rs=rl<pn?rl*pb/pn:pb+(rl-pn)*(Ri-pb)/max(.5,Ri-pn);uvE=vec2(.25,.5)+dd/rl*rs/uSz;}
 vec4 sampledDiffuseColor=texture2D(map,uvE);diffuseColor*=sampledDiffuseColor;
 vec3 ew=normalize(vEW);eyOcc=(1.-.93*smoothstep(-.02,.33,ew.y))*(1.-.25*smoothstep(.2,.7,-ew.y))*mix(1.,.5,smoothstep(.3,1.05,ang));
 float scl=max(smoothstep(Ri*1.02,Ri*1.25,rl),1.-msk);eyIris=1.-clamp(scl,0.,1.);diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.462,.452),clamp(scl,0.,1.))*mix(.16,1.,eyOcc);
 /* light bends through the cornea: the side of the iris away from the lid glows, the side under it is dark */
 {float ir=(1.-clamp(scl,0.,1.))*smoothstep(pn,pn*1.3,rl);float v=dd.y/Ri;diffuseColor.rgb*=1.+ir*(-.55*v-.12);float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l),ir*.34)*(1.-.24*ir);}
#endif`;
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEP;varying vec3 vEC;uniform vec3 uEye;uniform float uPar;uniform vec2 uSz;').replace('#include <map_fragment>',map)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\n\treflectedLight.indirectDiffuse*=eyOcc;/* the cornea in front does the reflecting; a second sky on the iris itself washes its colour to grey */reflectedLight.indirectSpecular*=eyOcc*eyOcc*(1.-.88*eyIris);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=eyOcc*(1.-.85*eyIris);\n#endif\nreflectedLight.directSpecular*=eyOcc;')
      // Camera-side bounce card reflected in the convex eye. Filter at a distance.
      .replace('#include <opaque_fragment>',`
        vec3 eyeReflection=reflect(-normalize(vViewPosition),normal);
        float cardDist=length(eyeReflection.xy-vec2(-.28,.26));
        float footprint=max(fwidth(cardDist),.015);
        float catchlight=(1.-smoothstep(.022,.05+footprint*.5,cardDist))*min(1.,.07/footprint)+.10*(1.-smoothstep(.0,.05,abs(length(eyeReflection.xy-vec2(.2,-.3))-.12)))*min(1.,.06/footprint);
        outgoingLight+=vec3(1.6,1.45,1.28)*catchlight*smoothstep(.5,.8,eyeReflection.z)*eyOcc;
        #include <opaque_fragment>`)
      .replace('varying vec3 vEP;varying vec3 vEC;uniform vec3 uEye','varying vec3 vEP;varying vec3 vEC;varying vec3 vEW;uniform vec3 uEye');
  };
  mat.eyeU=U;mat.customProgramCacheKey=()=>'n0eye-p12';
}

/* tear line and wet edge for the cornea shell: a thin, very glossy, faintly bright band along the lower lid margin (v runs bottom to top on the sphere) */
export function tearMaps(THREE){
  const W=512,H=256,mk=fn=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');fn(g);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t;};
  const y=128+36,band=(g,col,a)=>{const gr=g.createLinearGradient(0,y-7,0,y+7);gr.addColorStop(0,col.replace('A','0'));gr.addColorStop(.5,col.replace('A',a));gr.addColorStop(1,col.replace('A','0'));g.fillStyle=gr;g.fillRect(64,y-7,128,14);};
  const rough=mk(g=>{g.fillStyle='rgb(40,40,40)';g.fillRect(0,0,W,H);g.fillStyle='rgb(0,0,0)';g.fillRect(64,y-4,128,8);});
  return {rough};
}
/* The eye, painted into the front of the eye texture (iris at u=.25,v=.5). Iris: pigment bands (pattern), ~700 radial stroma fibres, crypts, a zig-zag collarette, a
   pupil border, a soft limbal ring. Sclera: warm, vessels (more when red is up), darker toward the rear, a pink caruncle and plica at the nasal corner, upper-lid shadow.
   No highlight is baked in: the catchlight comes from the wet cornea shell, so it stays put in the world when the eye turns.
   o: {col, col2 (rim / second pigment), pat: solid|two|central|sector, iris, pupil, limbal 0..1, red 0..1, crypts 0..1, nasal +1|-1, seed} */
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=c=>Math.max(0,Math.min(255,Math.round(c*k)));return `rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`;};
/* iris radius on a 256 px wide eye map: 19.4 px is 12.3 mm across on this 27 mm eyeball, as on a person */
export const IRIS_R=19.4;
export function paintEye(g,W,Hh,o){
  if(typeof o==='string')o={col:o};
  const col=o.col||'#4a3020',col2=o.col2||shade(col,1.25).replace(/rgb\((\d+),(\d+),(\d+)\)/,(m,r,gg,b)=>'#'+[r,gg,b].map(v=>(+v).toString(16).padStart(2,'0')).join('')),pat=o.pat||'two',limbal=o.limbal??.7,red=o.red??.15,crypts=o.crypts??.5,nasal=o.nasal||1;
  const k=W/256,rnd=mulberry(o.seed||3),cx=64*k,cy=64*k,R=IRIS_R*k*Math.max(.6,Math.min(1.4,o.iris??1)),pu=Math.max(.15,Math.min(.6,o.pupil??.36));
  g.clearRect(0,0,W,Hh);g.fillStyle='#d2cbc6';g.fillRect(0,0,W,Hh);
  /* sclera: darker and redder toward the rear and the corners, faint blue-grey under the lid, vessels */
  const sg=g.createRadialGradient(cx,cy,R,cx,cy,R*4.4);sg.addColorStop(0,'rgba(255,250,244,0)');sg.addColorStop(.3,'rgba(196,150,138,.1)');sg.addColorStop(.62,'rgba(150,104,96,.34)');sg.addColorStop(1,'rgba(104,68,64,.55)');g.fillStyle=sg;g.fillRect(0,0,W,Hh);
  const bg=g.createLinearGradient(0,cy-R*2.8,0,cy-R*1.1);bg.addColorStop(0,'rgba(120,130,150,.22)');bg.addColorStop(1,'rgba(120,130,150,0)');g.fillStyle=bg;g.fillRect(0,cy-R*2.8,W,R*1.7);
  g.lineCap='round';const nv=Math.round(34+red*120);
  for(let i=0;i<nv;i++){const a=rnd()*6.283,r0=R*(1.7+rnd()*.7),r1=r0+R*(.7+rnd()*1.6);const bias=Math.cos(a)*nasal>0?1.4:1;
    g.strokeStyle='rgba(176,58,52,'+Math.min(.5,(.05+rnd()*.1+red*.22)*bias).toFixed(3)+')';g.lineWidth=(.35+rnd()*.5)*k;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);
    const m=(r0+r1)/2,wob=.3*(rnd()-.5);g.bezierCurveTo(cx+Math.cos(a+wob)*m,cy+Math.sin(a+wob)*m,cx+Math.cos(a-wob)*m*1.02,cy+Math.sin(a-wob)*m*1.02,cx+Math.cos(a+.12)*r1,cy+Math.sin(a+.12)*r1);g.stroke();}
  /* caruncle and plica at the nasal corner */
  {const ex=cx+nasal*R*2.55,ey=cy+R*.12;const cg=g.createRadialGradient(ex,ey,0,ex,ey,R*.62);cg.addColorStop(0,'rgba(196,92,92,.95)');cg.addColorStop(.55,'rgba(180,96,92,.7)');cg.addColorStop(1,'rgba(180,110,100,0)');g.fillStyle=cg;g.beginPath();g.ellipse(ex,ey,R*.62,R*.5,0,0,7);g.fill();
    const pg=g.createRadialGradient(ex-nasal*R*.4,ey,0,ex-nasal*R*.4,ey,R*.45);pg.addColorStop(0,'rgba(200,120,115,.55)');pg.addColorStop(1,'rgba(200,120,115,0)');g.fillStyle=pg;g.beginPath();g.ellipse(ex-nasal*R*.4,ey,R*.38,R*.55,0,0,7);g.fill();
    g.fillStyle='rgba(255,230,225,.35)';g.beginPath();g.ellipse(ex+nasal*R*.05,ey-R*.12,R*.12,R*.07,0,0,7);g.fill();}
  /* iris: pigment base by pattern */
  const rimC=col2,base=g.createRadialGradient(cx,cy,R*pu*.9,cx,cy,R);
  if(pat==='solid'){base.addColorStop(0,shade(col,.45));base.addColorStop(.1,col);base.addColorStop(.85,shade(col,.7));base.addColorStop(1,shade(col,.25));}
  else if(pat==='central'){base.addColorStop(0,col2);base.addColorStop(.38,col2);base.addColorStop(.5,col);base.addColorStop(.9,shade(col,.7));base.addColorStop(1,shade(col,.25));}
  else if(pat==='sector'){base.addColorStop(0,shade(col,.5));base.addColorStop(.1,col);base.addColorStop(.88,shade(col,.7));base.addColorStop(1,shade(col,.25));}
  else{base.addColorStop(0,shade(col,.45));base.addColorStop(.1,col);base.addColorStop(.62,col);base.addColorStop(.86,rimC);base.addColorStop(.97,shade(col,.45));base.addColorStop(1,'rgba(20,16,12,0)');}
  g.fillStyle=base;g.beginPath();g.arc(cx,cy,R*1.02,0,7);g.fill();
  g.save();g.beginPath();g.arc(cx,cy,R*.985,0,7);g.clip();
  if(pat==='sector'){const a0=rnd()*6.283;g.fillStyle=col2;g.globalAlpha=.75;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,a0,a0+.9+rnd()*.6);g.closePath();g.fill();g.globalAlpha=1;}
  /* stroma fibres: radial, tapered, light and dark, a few tinted with the second pigment */
  for(let i=0;i<1500;i++){const a=rnd()*6.283,r0=R*(pu*.8+rnd()*.14),r1=R*(.5+rnd()*.5),t=rnd();const st=t<.4?'rgba(255,255,255,'+(.02+rnd()*.07).toFixed(3)+')':t<.8?'rgba(0,0,0,'+(.05+rnd()*.13).toFixed(3)+')':col2.replace('#','').length===6?'rgba('+[1,3,5].map(q=>parseInt(col2.slice(q,q+2),16)).join(',')+','+(.12+rnd()*.2).toFixed(3)+')':'rgba(255,255,255,.1)';
    g.strokeStyle=st;g.lineWidth=(.25+rnd()*.6)*k*.6;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.quadraticCurveTo(cx+Math.cos(a+(rnd()-.5)*.1)*(r0+r1)/2,cy+Math.sin(a+(rnd()-.5)*.1)*(r0+r1)/2,cx+Math.cos(a+(rnd()-.5)*.14)*r1,cy+Math.sin(a+(rnd()-.5)*.14)*r1);g.stroke();}
  /* crypts: dark irregular pits between collarette and limbus */
  for(let i=0;i<Math.round(6+crypts*22);i++){const a=rnd()*6.283,r=R*(.5+rnd()*.32);g.fillStyle='rgba(10,6,4,'+(.12+rnd()*.2*crypts).toFixed(3)+')';g.beginPath();g.ellipse(cx+Math.cos(a)*r,cy+Math.sin(a)*r,R*(.03+rnd()*.05),R*(.012+rnd()*.03),a,0,7);g.fill();}
  /* collarette: the zig-zag ridge around the pupil zone */
  g.strokeStyle='rgba(255,236,205,.28)';g.lineWidth=1.3*k*.7;g.beginPath();for(let i=0;i<=72;i++){const a=i/72*6.283,r=R*(.4+.035*Math.sin(i*2.1)+(rnd()-.5)*.02);i?g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r):g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}g.stroke();
  const wr=g.createRadialGradient(cx,cy,R*pu,cx,cy,R*.45);wr.addColorStop(0,'rgba(255,235,200,0)');wr.addColorStop(.7,'rgba(255,230,190,.14)');wr.addColorStop(1,'rgba(255,230,190,0)');g.fillStyle=wr;g.fillRect(0,0,W,Hh);
  g.restore();
  /* limbal ring and pupil with a darker border */
  const lr=g.createRadialGradient(cx,cy,R*(.9-.14*limbal),cx,cy,R*1.12);lr.addColorStop(0,'rgba(8,6,5,0)');lr.addColorStop(.72,'rgba(8,6,5,'+(.25+.6*limbal).toFixed(2)+')');lr.addColorStop(1,'rgba(8,6,5,0)');g.fillStyle=lr;g.beginPath();g.arc(cx,cy,R*1.13,0,7);g.fill();
  const pb=g.createRadialGradient(cx,cy,R*pu*.78,cx,cy,R*pu*1.18);pb.addColorStop(0,'rgba(0,0,0,1)');pb.addColorStop(.6,'rgba(0,0,0,.85)');pb.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=pb;g.beginPath();g.arc(cx,cy,R*pu*1.2,0,7);g.fill();
  g.fillStyle='#010101';g.beginPath();g.arc(cx,cy,R*pu*.9,0,7);g.fill();
  /* soft occlusion under the upper lid and above the lower lid */
  const up=g.createLinearGradient(0,cy-R*2.6,0,cy-R*.95);up.addColorStop(0,'rgba(20,10,8,.8)');up.addColorStop(.5,'rgba(20,10,8,.42)');up.addColorStop(.85,'rgba(20,10,8,.12)');up.addColorStop(1,'rgba(20,10,8,0)');g.fillStyle=up;g.fillRect(0,cy-R*2.8,W,R*1.85);
  const lo=g.createLinearGradient(0,cy+R*1.2,0,cy+R*2.4);lo.addColorStop(0,'rgba(20,10,8,0)');lo.addColorStop(1,'rgba(20,10,8,.42)');g.fillStyle=lo;g.fillRect(0,cy+R*1.2,W,R*1.3);
}
/* eye colour looks: primary pigment, second pigment (rim or centre), pattern. Natural ones first. */
export const EYE_LOOKS={
  'Dark brown':{col:'#3a2314',col2:'#5a3a1c',pat:'two'},Brown:{col:'#5e3b1d',col2:'#8a5a2b',pat:'two'},Hazel:{col:'#7b5a2a',col2:'#4f7a3b',pat:'central'},Amber:{col:'#b9832f',col2:'#e0b050',pat:'two'},
  Green:{col:'#3f7a45',col2:'#7da05a',pat:'central'},Blue:{col:'#3d6fa8',col2:'#8fb4d6',pat:'two'},Grey:{col:'#7d8791',col2:'#b6bfc6',pat:'two'},Ice:{col:'#9cc2dc',col2:'#d9eef8',pat:'two'},
  Violet:{col:'#6a4d9a',col2:'#a58ad0',pat:'two'},Black:{col:'#14100e',col2:'#241c18',pat:'solid'},Gold:{col:'#c79a2a',col2:'#f0d070',pat:'central'}
};
/* wet cornea: black, additive, glossy. It adds only reflections (key light, softbox, environment), so the catchlight is physically placed and moves with the light, not the eye */
export function corneaMaterial(THREE){return new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.1,metalness:0,ior:1.376,specularIntensity:.17,envMapIntensity:.4,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});}
