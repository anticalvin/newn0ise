/* Portrait look for the Character editor: procedural, licence-free, scale-aware skin detail, a restrained subsurface approximation, and eyes with a wet cornea.
   Nothing here is downloaded and nothing is a second avatar system: it only changes how the existing body and eye materials are lit (human.js calls into it).
   Everything can be switched off (H.setPortraitLook(false)) so the old look is one click away for side-by-side comparison. See docs/FACE_SCULPT.md. */

import {HAIRLINE_GLSL,earSet} from './hx/hairline.js';
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

/* ---- Skin detail, phase 1 -------------------------------------------------------------------------------------------------------------------------------
   One RGBA tile (45 mm of skin): R = pore pits, G = micro-grain, B = skin lines (two crossing, patchy groove sets), A = pore cavity. Pores are placed by dart throwing on a
   torus (no grid), with clustering driven by low-frequency noise, log-normal sizes, slight elongation and depth variance. Each layer fades with its own pixel footprint in the shader.
   The tile is sampled in HEAD-LOCAL coordinates (the bind-pose position of the vertex, in metres), planar from the front and the side, not in UV space, so pore size is the same on the
   forehead and the jaw and does not depend on how the MakeHuman UVs are laid out. Per-vertex zone weights (below) switch it off on lips and lids, enlarge it on nose and cheeks,
   make it finer on the forehead, and add redness. Pure code, no assets. */
export const TILE_M=.07;
export const PORE_SPACING_MM=1.2; /* real facial pores are about .5-1 mm apart; this is deliberately a little coarse so they still read at portrait distance (documented as approximated) */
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
  /* grain, and skin lines: two crossing groove sets, broken up by noise so they read as creases, not a pattern */
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,o=y*N+x;
    G[o]=(vn(Lg1,N/2,u,v)*.6+vn(Lg2,N,u,v)*.4);
    const w=vn(Lw,16,u,v)*6.28318*1.5,fq=Math.round(N/70);
    const l1=Math.pow(1-Math.abs(Math.sin((u*3+v*0)*fq*.5*3.14159*2+w)),7),l2=Math.pow(1-Math.abs(Math.sin((u*.55+v*.84)*Math.round(fq*.9)*6.28318+w*1.2)),9),m=vn(Lp,6,u,v);
    B[o]=Math.min(1,l1*.9*Math.max(0,m*1.6-.35)+l2*.7*Math.max(0,(1-m)*1.5-.35));
  }
  /* R, G, B are .5 on flat skin and fall in pits / grooves, so the shader works with (value - .5); A is the pore cavity */
  const data=new Uint8Array(H*4),cl=v=>Math.max(0,Math.min(255,v));
  for(let i=0;i<H;i++){data[i*4]=cl((.5-Math.min(1,R[i])*.5)*255);data[i*4+1]=cl((.5+(G[i]-.5)*.5)*255);data[i*4+2]=cl((.5-B[i]*.5)*255);data[i*4+3]=cl((1-Math.exp(-A[i]*1.6))*255);}
  const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;t.name='skin-detail-'+N;
  t.needsUpdate=true;return t;
}

/* Per-vertex zone weights from head-local position (in inter-pupil units from the eye midpoint, so it follows any head). Attribute skinZone: x pore strength, y scale, z redness, w ear distance.
   Updated after every shape rebuild; the body below the neck keeps a weaker, plain detail (body skin is a later phase). */
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const box=(lo,hi,x,e=.18)=>sstep(lo-e,lo+e,x)*(1-sstep(hi-e,hi+e,x));
export function skinZones(THREE,geo,eyeL,eyeR,vmap){
  const ears=vmap?earSet(vmap):[];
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
      str*=(1-lips)*(1-.99*lid)*(1+.06*(nose+cheek))*(1-.3*neck);
      sc=1-.1*Math.min(1,nose+cheek)+.12*fore+.05*neck;
      red=Math.max(.42*lips,.55*nose*sstep(-1.25,-.9,y)*(1-sstep(-.9,-.55,y)),.3*cheek,.5*sstep(1.5,1.8,x)*box(-1.2,1.2,y,.3),.35*box(-.62,-.3,y,.08)*(1-sstep(.28,.5,Math.abs(x-.5))));
      /* w: distance to the ear's own surface, for the hairline round it */
      if(x>.75&&y>-1.6&&y<1.1){const px=P[i*3],py=P[i*3+1],pz=P[i*3+2];for(const e of ears){const dx=P[e*3]-px,dy=P[e*3+1]-py,dz=P[e*3+2]-pz,d=dx*dx+dy*dy+dz*dz;if(d<near)near=d;}near=near<9?Math.sqrt(near)/ip:9;}
    }
    if(y>=2.6)str=.8;
    o[i*4]=str;o[i*4+1]=sc;o[i*4+2]=red;o[i*4+3]=near;
  }
  Z.needsUpdate=true;face.needsUpdate=true;
}

/* Subsurface approximation (wrapped diffuse, red shift, scaled by the skin's own colour; specular untouched) plus the detail layers above. Uniforms:
   uDetail 0/1, uTile (1/m), uDepth (m), uTexN, uSp (pore spacing in texels), uDet (texture), uSss, uScalp, uScalpCol. */
export function patchSkinShader(THREE,mat,U){
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 faceCoord;attribute vec4 skinZone;attribute float skCav;attribute float clothUnder;varying float vCav;varying float vUnder;varying vec3 vFaceCoord;varying vec4 vZone;varying vec3 vSP;varying vec3 vSN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFaceCoord=faceCoord;vZone=skinZone;vSP=position;vSN=normal;vCav=skCav;transformed-=objectNormal*clothUnder;vUnder=clothUnder;');
    const pars=`#include <common>
uniform float uCav;uniform float uDetail,uTile,uDepth,uTexN,uSp,uScalp;uniform vec2 uPart;uniform vec3 uFade;uniform vec3 uScalpCol;uniform sampler2D uDet;varying float vCav;varying float vUnder;varying vec3 vFaceCoord;varying vec4 vZone;varying vec3 vSP;varying vec3 vSN;
${HAIRLINE_GLSL}
float skHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float skNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(skHash(i),skHash(i+vec3(1,0,0)),f.x),mix(skHash(i+vec3(0,1,0)),skHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(skHash(i+vec3(0,0,1)),skHash(i+vec3(1,0,1)),f.x),mix(skHash(i+vec3(0,1,1)),skHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 skFade(vec2 c){float fp=max(length(dFdx(c)),length(dFdy(c)))*uTexN;return vec3(1.-smoothstep(.4*uSp,.95*uSp,fp),1.-smoothstep(.7,2.2,fp),1.-smoothstep(9.,36.,fp));}
float skH(vec2 c){vec4 t=texture2D(uDet,c);vec3 f=skFade(c);return (t.r-.5)*f.x*.62+(t.g-.5)*f.y*.30+(t.b-.5)*f.z*.26;}
vec3 skPerturb(vec3 sp,vec3 sn,vec2 dh,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 R1=cross(sy,sn),R2=cross(sn,sx);float det=dot(sx,R1)*fd;vec3 g=sign(det)*(dh.x*R1+dh.y*R2);return normalize(abs(det)*sn-g);}`;
    const colorBlock=`#include <color_fragment>
float skM=mix(.62,1.,smoothstep(.3,.7,skNoise(vSP*70.)*.65+skNoise(vSP*190.)*.35));float skStr=vZone.x*uDetail*skM,skCav=0.;vec3 skN=normalize(vSN);vec2 skCF=vSP.xy*uTile*vZone.y,skCS=vSP.zy*uTile*vZone.y;
float skWF=pow(abs(skN.z),9.)+.0001,skWS=pow(abs(skN.x),9.)+.0001;float skWsum=skWF+skWS;skWF/=skWsum;skWS/=skWsum;
float skinOil=0.;
if(uDetail>.5){vec4 tF=texture2D(uDet,skCF),tS=texture2D(uDet,skCS);// Fade micro-relief before it aliases. Keep pigment anchored in bind space.
 skCav=clamp(.5-(tF.g*skWF+tS.g*skWS),0.,.4)*skFade(skCF).y+(tF.a*skWF+tS.a*skWS)*skFade(skCF).x*.3;
 // Eye-relative pigment and oil masks stay attached during facial animation.
 vec3 f=vec3(abs(vFaceCoord.x),vFaceCoord.yz);
 float front=smoothstep(-.55,.05,f.z);
 vec2 orbit=(f.xy-vec2(.5,.036))*vec2(2.35,3.5);
 float socket=exp(-dot(orbit,orbit))*front;
 float cheek=exp(-dot((f.xy-vec2(.68,-.44))*vec2(2.7,3.2),(f.xy-vec2(.68,-.44))*vec2(2.7,3.2)))*front;
 float bridge=exp(-10.*f.x*f.x-2.8*(f.y+.35)*(f.y+.35))*front;
 skinOil=clamp(bridge+.45*cheek,0.,1.)*(1.-.8*socket);
 diffuseColor.rgb*=1.-socket*vec3(.1,.15,.16);
 diffuseColor.rgb*=1.+cheek*vec3(.03,-.045,-.035);
 // Warm perfusion and fine tonal variation across face and body in bind space.
 float flush=(skNoise(vSP*31.)-.5)*.65+(skNoise(vSP*87.)-.5)*.35;
 diffuseColor.rgb*=1.+vec3(.03,-.03,-.034)*flush;
 float lip=exp(-pow(abs(f.y+1.12)*11.,2.)-pow(abs(f.x)*3.1,4.))*front;
 skinOil=max(skinOil,.7*lip);{float lw=exp(-pow(abs(f.y+1.14)*5.6,4.)-pow(abs(f.x)*2.5,4.))*front;skStr*=1.-.95*lw;skCav*=1.-lw;/* lips have fine vertical creases, not pores */diffuseColor.rgb*=1.-.2*lip*smoothstep(.45,.8,skNoise(vec3(vSP.x*1500.,vSP.y*170.,3.)))*(1.-smoothstep(.0003,.0011,length(fwidth(vSP))));}
 diffuseColor.rgb*=1.+vec3(.065,-.115,-.085)*lip;
 float pigment=skNoise(vSP*107.)-.5;
 float pores=skNoise(vSP*640.);
 float detailFade=1.-smoothstep(.00045,.0015,length(fwidth(vSP)));
 float spots=0.;{vec3 q=vSP*330.,c=floor(q);/* a few faint round spots, no two alike */for(int k=0;k<4;k++){vec3 o=vec3(float(k&1),float(k>>1),0.)-vec3(.5,.5,0.);vec3 cc=floor(q+o);float h=skHash(cc+7.);if(h>.9){vec2 ctr=cc.xy+.5+.3*(vec2(skHash(cc+1.),skHash(cc+3.))-.5);float r=.1+.16*skHash(cc+5.);spots=max(spots,(1.-smoothstep(r*.45,r,length(q.xy-ctr)))*(.3+.5*skHash(cc+9.)));}}spots*=detailFade*max(cheek,bridge)*.8;}
 diffuseColor.rgb*=1.-spots*vec3(.23,.34,.4);
 diffuseColor.rgb*=1.+(pores-.5)*.13*detailFade*skStr;
 diffuseColor.rgb*=1.+vec3(.045,.082,.095)*pigment*skStr;
 diffuseColor.rgb*=1.-vec3(.3,.42,.46)*skCav*skStr;
 // camera-neutral skin: the source photographs are lit warm
 {float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.83)*vec3(.9,.905,.915);}
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,.88,.85),clamp(vZone.z,0.,1.)*.6);}
float rootCover=0.;if(uScalp>.01&&vZone.w>.001){float hz=skHair(vFaceCoord,vZone.w);/* roots: dots close up, their average from further away, never flat paint */
 float rf=1.-smoothstep(.0003,.0011,length(fwidth(vSP))),dots=smoothstep(.5,.78,skNoise(vSP*1500.));float st=skNoise(vec3(vSP.x*620.,vSP.y*620.,vSP.z*90.));// Dark, dense root fibres form a continuous base only inside the actual hairline. A few lighter follicles
 // remain, rather than 70% bright bare skin showing between every sub-pixel strand in close-up.
 float full=smoothstep(.01,.98,hz);
 hz=full*mix(.93+.055*st,.88+.105*dots,rf);
 if(uPart.y<-.5)hz*=1.-smoothstep(.32,.5,abs(vFaceCoord.x)); // deliberately bare sides of a mohawk
 if(uPart.y>.5){float pw=(vFaceCoord.x-uPart.x+.012*sin(vFaceCoord.z*9.))/.03;hz*=1.-.75*exp(-pw*pw)*smoothstep(.95,1.2,vFaceCoord.y)*smoothstep(-1.9,-1.4,vFaceCoord.z);}
 float cut=hz*uScalp*mix(uFade.z,1.,pow(smoothstep(uFade.x,uFade.y,vFaceCoord.y+.28*(1.-smoothstep(-1.9,-1.15,vFaceCoord.z))),1.35));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(.96,.98,1.02),(1.-uFade.z)*(.22*skHair(vFaceCoord,vZone.w)+.42*smoothstep(0.,.2,cut)));rootCover=clamp(cut,0.,.975);diffuseColor.rgb=mix(diffuseColor.rgb,uScalpCol,rootCover);}
diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.64,.58),clamp(vCav*uCav,0.,1.));`;
    const rough=`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor*(1.-.32*skinOil)*(1.-.13*vZone.z*uDetail)*(1.+skCav*skStr*.9)*(1.+uDetail*.39*(skNoise(vSP*38.)-.5)),0.,1.);
roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.88),rootCover); // roots are matte, not the glossy skin underneath`;
    const nrm=`#include <normal_fragment_maps>
if(uDetail>.5){float hF=skH(skCF),hS=skH(skCS);vec2 dF=vec2(skH(skCF+dFdx(skCF))-hF,skH(skCF+dFdy(skCF))-hF),dS=vec2(skH(skCS+dFdx(skCS))-hS,skH(skCS+dFdy(skCS))-hS);
 vec2 dh=(dF*skWF+dS*skWS)*uDepth*1.6*skStr;normal=skPerturb(-vViewPosition,normal,dh,faceDirection);}`;
    const chunk=THREE.ShaderChunk.lights_physical_pars_fragment.replace('void RE_Direct_Physical(','uniform float uSss;\nvoid RE_Direct_Physical(').replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
      `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	{ float wrapW = uSss * 0.5; float rawNL = dot( geometryNormal, directLight.direction );
	  float wrapNL = saturate( ( rawNL + wrapW ) / ( 1.0 + wrapW ) ); float scat = max( wrapNL - dotNL, 0.0 );
	  vec3 sc = material.diffuseContribution * vec3( 1.12, 0.46, 0.33 );
	  reflectedLight.directDiffuse += directLight.color * scat * BRDF_Lambert( sc ) * uSss * ( 1.0 - F ); }`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',pars).replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n\tmaterial.specularF90*=(1.-skCav*skStr*.7)*(1.-.85*smoothstep(.2,.9,rootCover));material.specularColor*=(1.-skCav*skStr*.55)*mix(.4,1.,smoothstep(.03,.36,dot(diffuseColor.rgb,vec3(.3,.59,.11))));\n#ifdef USE_SHEEN\n\tmaterial.sheenColor*=clamp(diffuseColor.rgb*2.4,0.,1.)*(1.-.9*smoothstep(.2,.9,rootCover));\n#endif').replace('#include <color_fragment>',colorBlock).replace('#include <roughnessmap_fragment>',rough).replace('#include <normal_fragment_maps>',nrm).replace('#include <lights_physical_pars_fragment>',chunk).replace('#include <aomap_fragment>','#include <aomap_fragment>\n\t{float cv=clamp(vCav*uCav,0.,1.);reflectedLight.indirectDiffuse*=1.-cv*.9;reflectedLight.indirectSpecular*=1.-cv*.9;reflectedLight.directDiffuse*=1.-cv*.5;reflectedLight.directSpecular*=1.-cv*.7;}');
  };
  mat.customProgramCacheKey=()=>'n0skin-p21';
}

/* Eye shader: the iris is refracted through the cornea and sits behind it (parallax), the pupil follows uEye.z (the editor sets it from the light level). uEye = (iris radius px, base pupil radius px, pupil scale). */
export function patchEyeShader(THREE,mat,U){
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uEye=U.uEye;sh.uniforms.uPar=U.uPar;sh.uniforms.uSz=U.uSz;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vEP;varying vec3 vEC;varying vec3 vEW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEP=position;vEC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vEW=normalize(mat3(modelMatrix)*normal);');
    /* eyOcc: the socket and lids shade the eyeball. The upper lid casts a soft shadow over the top third, the lower lid a little, and the sclera falls off toward
       the corners. Without it the whites are lit like a bare sphere and read as glowing stickers. */
    const map=`float eyOcc=1.;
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
 float scl=max(smoothstep(Ri*1.02,Ri*1.25,rl),1.-msk);diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.515,.51),clamp(scl,0.,1.))*mix(.16,1.,eyOcc);
 /* light bends through the cornea: the side of the iris away from the lid glows, the side under it is dark */
 {float ir=(1.-clamp(scl,0.,1.))*smoothstep(pn,pn*1.3,rl);float v=dd.y/Ri;diffuseColor.rgb*=1.+ir*(-.55*v-.12);float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l),ir*.18);}
#endif`;
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEP;varying vec3 vEC;uniform vec3 uEye;uniform float uPar;uniform vec2 uSz;').replace('#include <map_fragment>',map)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\n\treflectedLight.indirectDiffuse*=eyOcc;reflectedLight.indirectSpecular*=eyOcc*eyOcc;reflectedLight.directSpecular*=eyOcc;')
      // Camera-side bounce card reflected in the convex eye. Filter at a distance.
      .replace('#include <opaque_fragment>',`
        vec3 eyeReflection=reflect(-normalize(vViewPosition),normal);
        float cardDist=length(eyeReflection.xy-vec2(-.28,.26));
        float footprint=max(fwidth(cardDist),.015);
        float catchlight=(1.-smoothstep(.045,.095+footprint*.5,cardDist))*min(1.,.12/footprint);
        outgoingLight+=vec3(1.6,1.45,1.28)*catchlight*smoothstep(.5,.8,eyeReflection.z)*eyOcc;
        #include <opaque_fragment>`)
      .replace('varying vec3 vEP;varying vec3 vEC;uniform vec3 uEye','varying vec3 vEP;varying vec3 vEC;varying vec3 vEW;uniform vec3 uEye');
  };
  mat.customProgramCacheKey=()=>'n0eye-p9';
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
