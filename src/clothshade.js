/* Cloth, drawn per pixel. A garment's texture has about one texel per millimetre, far too coarse for thread, so the thread is computed in the shader from the garment's own UVs
   (scaled to real millimetres once per garment) and fades out before it can shimmer. From further away what makes cloth read as cloth is left: soft folds, a slightly uneven dye,
   and the light caught by loose fibres at a grazing angle. Our own code, no assets. */
export const CLOTH_PATTERNS={none:0,weave:1,twill:2,knit:3,rib:4,linen:5,cable:6};
/* how many millimetres one unit of UV covers (median over the triangles; islands of one garment share a scale closely enough) */
export function uvMillimetres(geo){
  const p=geo.attributes.position.array,u=geo.attributes.uv.array,I=geo.index.array,r=[];
  for(let t=0;t<I.length;t+=3*Math.max(1,Math.floor(I.length/3/700))){const a=I[t],b=I[t+1],c=I[t+2],x1=p[b*3]-p[a*3],y1=p[b*3+1]-p[a*3+1],z1=p[b*3+2]-p[a*3+2],x2=p[c*3]-p[a*3],y2=p[c*3+1]-p[a*3+1],z2=p[c*3+2]-p[a*3+2],
      A=Math.hypot(y1*z2-z1*y2,z1*x2-x1*z2,x1*y2-y1*x2),B=Math.abs((u[b*2]-u[a*2])*(u[c*2+1]-u[a*2+1])-(u[c*2]-u[a*2])*(u[b*2+1]-u[a*2+1]));if(A>1e-9&&B>1e-9)r.push(Math.sqrt(A/B));}
  r.sort((a,b)=>a-b);return r.length?r[r.length>>1]*1000:1000;
}
/* which way is up on this garment's pattern: some are laid out sideways, and a palm tree should stand. Returns the 2x2 (quarter turns and mirroring only) that takes UV to (right, up) as worn */
export function uvUpright(geo){
  const p=geo.attributes.position.array,u=geo.attributes.uv.array,I=geo.index.array;let xu=0,xv=0,yu=0,yv=0;
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],e1=[0,1,2].map(k=>p[b*3+k]-p[a*3+k]),e2=[0,1,2].map(k=>p[c*3+k]-p[a*3+k]),nz=e1[0]*e2[1]-e1[1]*e2[0],n=Math.hypot(e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],nz);if(nz<n*.5||!n)continue;
    const u1=u[b*2]-u[a*2],v1=u[b*2+1]-u[a*2+1],u2=u[c*2]-u[a*2],v2=u[c*2+1]-u[a*2+1],d=u1*v2-u2*v1;if(Math.abs(d)<1e-12)continue;const w=n/d*Math.sign(d)*Math.sign(d);
    xu+=w*(e1[0]*v2-e2[0]*v1);xv+=w*(e2[0]*u1-e1[0]*u2);yu+=w*(e1[1]*v2-e2[1]*v1);yv+=w*(e2[1]*u1-e1[1]*u2);}
  return Math.abs(yv)+Math.abs(xu)>=Math.abs(yu)+Math.abs(xv)?[Math.sign(xu)||1,0,0,Math.sign(yv)||1]:[0,Math.sign(xv)||1,Math.sign(yu)||1,0];
}
export const clothUniforms=THREE=>({clPat:{value:0},clMM:{value:1000},clSize:{value:1},clFold:{value:1},clFuzz:{value:1},clUp:{value:new THREE.Vector4(1,0,0,1)},clHero:{value:0},clHem:{value:0},clPit:{value:new THREE.Vector4(0,0,0,0)},clElb:{value:new THREE.Vector3()},clKne:{value:new THREE.Vector3()},clAnk:{value:new THREE.Vector4()},clPrint:{value:0},clPrintT:{value:null},clBlk:{value:0},clBlkC:{value:new THREE.Color()},clWet:{value:0},clLift:{value:1}});
/* how light a garment's own picture is where the garment uses it (linear, 0..1). A third of the library is painted nearly black, and dye on black is black: knowing this, the shader can give back the colour that was asked for */
const lums=new WeakMap();
export function pictureLight(img,geo){if(!img||!(img.naturalWidth||img.width))return null;let v=lums.get(img);if(v!=null)return v;const Z=96,c=document.createElement('canvas');c.width=c.height=Z;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,Z,Z);const D=g.getImageData(0,0,Z,Z).data,u=geo.attributes.uv.array,l=[],f=q=>Math.pow(q/255,2.2);
  /* by area of cloth, so a chain or a row of buttons does not speak for the whole garment */
  const p=geo.attributes.position.array,I=geo.index.array;let sum=0;for(let t=0;t<I.length;t+=3*Math.max(1,Math.floor(I.length/3/2500))){const [i,j,k]=[I[t],I[t+1],I[t+2]],e=[0,1,2].map(q=>p[j*3+q]-p[i*3+q]),h=[0,1,2].map(q=>p[k*3+q]-p[i*3+q]),A=Math.hypot(e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]),U=(u[i*2]+u[j*2]+u[k*2])/3,V=(u[i*2+1]+u[j*2+1]+u[k*2+1])/3,x=Math.min(Z-1,Math.floor((U%1+1)%1*Z)),y=Math.min(Z-1,Math.floor((1-(V%1+1)%1)*Z)),o=(Math.max(0,y)*Z+Math.max(0,x))*4;l.push([.2126*f(D[o])+.7152*f(D[o+1])+.0722*f(D[o+2]),A]);sum+=A;}
  l.sort((a,b)=>a[0]-b[0]);let c2=0;v=.5;for(const [q,A] of l){c2+=A;if(c2>=sum/2){v=q;break;}}lums.set(img,v);return v;}
/* colour blocking: which part of a garment takes the second colour, decided from the wearer's joints so it lands in the same place on every cut and body. The shader and the .glb baker share these shapes. */
export const BLOCKS={none:{label:'None'},sleeves:{label:'Sleeves',n:1,on:'top'},raglan:{label:'Raglan',n:2,on:'top'},band:{label:'Chest band',n:3,on:'top'},lower:{label:'Two-tone',n:4,on:'top'},side:{label:'Side stripes',n:5},split:{label:'Split',n:6},knee:{label:'Knee panels',n:7,on:'bottom'},hem:{label:'Cuffs',n:8,on:'bottom'}};
export function blockAt(n,x,y,z,pit,elb,kne,ank){const ax=Math.abs(x),leg=ank[3]>.5;if(n===6)return x>0;if(leg){if(n===7)return Math.abs(y-kne[1])<.085&&z>kne[2]-.01;if(n===8)return y<ank[1]+.075;if(n===5){const k=Math.max(0,Math.min(1,(y-ank[1])/Math.max(.01,pit[1]-ank[1]))),cx=ank[0]+(pit[0]-ank[0])*k,cz=ank[2]+(pit[2]-ank[2])*k,d=Math.abs(z-cz);return ax>cx&&d<.021&&!(d>.006&&d<.011);}return false;}
  const D=[elb[0]-pit[0],elb[1]-pit[1],elb[2]-pit[2]],l=Math.hypot(...D)||1,q=[ax-pit[0],y-pit[1],z-pit[2]],al=(q[0]*D[0]+q[1]*D[1]+q[2]*D[2])/l,pr=q.map((v,i)=>v-D[i]/l*al),pd=Math.hypot(...pr);
  const sx=q[0]-.012-.35*D[0]/l*Math.max(0,al),slv=sx>0&&pd<.17;if(n===1)return slv;if(n===2)return sx+Math.max(0,q[1])*.95>0&&(pd<.17||q[1]>0);if(n===3)return Math.abs(q[1]+.075)<.052&&!slv;if(n===4)return q[1]<-.10&&!slv;if(n===5){const d=Math.abs(pr[2]);return pr[1]>0&&al>-.16&&pd<.15&&d<.021&&!(d>.006&&d<.011);}return false;}
export function patchCloth(mat,U){
  const before=Object.hasOwn(mat,'onBeforeCompile')?mat.onBeforeCompile:null;mat.clothBase=before;
  mat.onBeforeCompile=(sh,r)=>{
    before&&before.call(mat,sh,r);Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float clEdge;attribute vec3 clRest;varying vec2 clUv;varying vec3 clP;varying float clE;').replace('#include <begin_vertex>','#include <begin_vertex>\nclUv=uv;clP=dot(clRest,clRest)>0.?clRest:position;clE=clEdge;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 clUv;varying vec3 clP;varying float clE;uniform float clHem,clPat,clMM,clSize,clFold,clFuzz,clPrint,clHero,clBlk,clWet,clLift;uniform vec3 clBlkC;uniform sampler2D clPrintT;uniform vec4 clUp,clPit,clAnk;uniform vec3 clElb,clKne;
float clHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float clNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(clHash(i),clHash(i+vec3(1,0,0)),f.x),mix(clHash(i+vec3(0,1,0)),clHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(clHash(i+vec3(0,0,1)),clHash(i+vec3(1,0,1)),f.x),mix(clHash(i+vec3(0,1,1)),clHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
/* x thread height 0..1, y how much of the thread is in shadow */
vec2 clThread(vec2 m){
 if(clPat<1.5){vec2 q=m/.52,i=floor(q),f=fract(q)-.5;float o=mod(i.x+i.y,2.);float a=o<.5?f.x:f.y,b=o<.5?f.y:f.x;float h=sqrt(max(0.,1.-3.4*a*a))*(1.-1.1*b*b);return vec2(h,1.-h);}
 if(clPat<2.5){vec2 q=m/.62;float s=fract(q.x+q.y*.5)-.5,b=fract(q.y*2.)-.5;float h=sqrt(max(0.,1.-3.6*s*s))*(1.-.7*b*b);return vec2(h,1.-h);}
 if(clPat<3.5){vec2 q=m/vec2(.95,.72);float cx=fract(q.x)-.5,v=fract(q.y+abs(cx)*1.25)-.5;float h=sqrt(max(0.,1.-3.3*v*v))*smoothstep(.0,.1,abs(cx))*(1.-smoothstep(.36,.5,abs(cx))*.75);return vec2(h,1.-h);}
 if(clPat<4.5){float r=fract(m.x/2.6)-.5;vec2 q=m/vec2(1.3,.75);float v=fract(q.y+abs(fract(q.x)-.5))-.5;float h=sqrt(max(0.,1.-3.8*r*r))*.8+.2*(1.-3.*v*v);return vec2(h,1.-h);}
 vec2 q=m/vec2(.8,.74);q+=.22*vec2(clNoise(vec3(m*.35,1.)),clNoise(vec3(m*.35,7.)));vec2 i=floor(q),f=fract(q)-.5;float o=mod(i.x+i.y,2.),t=.6+.4*clNoise(vec3(o<.5?vec2(m.x*.1,i.y):vec2(i.x,m.y*.1),3.));float a=o<.5?f.y:f.x;float h=sqrt(max(0.,1.-3.6*a*a/t));return vec2(h*t,1.-h);}
/* cable knit: columns of crossing plaits with purl gutters between. x height 0..1, y shade */
vec2 clCable(vec2 m){float W=11.,x=m.x/W,c=fract(x)-.5,row=m.y/7.5+mod(floor(x),2.)*.5,s=sign(c),a=abs(c);float g=smoothstep(.40,.47,a);float v=fract(row-a*1.05)-.5;float br=sqrt(max(0.,1.-3.7*v*v))*sqrt(max(0.,1.-pow(a/.45,4.)))*(1.-.35*smoothstep(.10,.0,a)*0.-.35*(1.-smoothstep(.0,.07,a)));float purl=.22*(.5+.5*sin(m.y*3.6))*g;float h=max(br*(1.-g),purl);return vec2(h,1.-h);}
/* creases where a body pulls cloth, in the space the garment was fitted in. clPit: armpit xyz and how strong (0 off); clElb, clKne: joints; clAnk: ankle xyz, w 1 for trousers.
   A crease is a rounded ridge beside a narrow valley: 1-|2n-1| of a noise stretched along the pull. Returns height in 0..1 units, valleys low. */
float clRid(vec3 p){float n=2.*clNoise(p)-1.,r=1.-sqrt(n*n+.012);return r*r*r;}
float clCrease(vec3 P){vec3 p=vec3(abs(P.x),P.yz);float mid=smoothstep(.015,.075,p.x),h=0.;vec3 wb=vec3(clNoise(P*9.),clNoise(P*9.+4.),clNoise(P*9.+8.))-.5;
 if(clAnk.w<.5){
  vec3 d=p-clPit.xyz+wb*.035;float R=length(d);vec3 q=d/max(R,.001);
  float outer=1.-smoothstep(-.01,.05,d.x+max(d.y,0.)*.5);
  h+=.75*mid*outer*clRid(q*3.1+vec3(0.,0.,R*3.+P.x*2.))*exp(-R*R/.026)*smoothstep(.03,.12,R);
  float body=1.-smoothstep(clPit.x*.92,clPit.x*1.12,p.x),dn=smoothstep(.0,.30,clPit.y-p.y);
  h+=.50*body*dn*clRid(vec3(P.x*13.+wb.x*2.2,P.y*2.4+wb.y,P.z*10.));
  h+=.45*body*smoothstep(.16,.36,clPit.y-p.y)*clRid(vec3(P.x*4.,P.y*17.+wb.y*3.+sin(P.x*9.+1.)*1.3,P.z*6.+2.));
  vec3 ax=normalize(clElb-clPit.xyz),e=p-clElb;float al=dot(e,ax),ar=1.-body;vec3 pr=e-ax*al;
  h+=ar*.85*clRid(vec3(al*24.+wb.x*3.+dot(pr,vec3(9.)),pr.y*8.+P.x*3.,pr.z*10.))*exp(-al*al/.012);
  h+=ar*.40*clRid(vec3(al*12.+dot(pr,vec3(14.))+wb.y*2.,pr.z*9.,P.x*4.));
 }else{
  float hy=clPit.y-p.y;h+=.60*mid*clRid(vec3(P.x*7.+wb.x,(p.y-p.x*.75)*19.+wb.y*2.,P.z*8.))*exp(-pow((hy-.05)/.085,2.));
  float k=p.y-clKne.y;h+=.70*clRid(vec3(P.x*8.,k*21.+wb.y*3.+P.x*9.,P.z*9.))*exp(-k*k/.012);
  float an=p.y-clAnk.y;h+=.95*clRid(vec3(P.x*9.,an*24.+wb.x*3.+P.z*11.,P.z*8.+P.x*5.))*exp(-pow(max(an-.03,0.)/.10,2.));
  h+=.30*clRid(vec3(P.x*17.+wb.x*2.,P.y*3.2,P.z*14.))*smoothstep(.02,.2,hy);
 }
 return h;}
float clS(float d){return smoothstep(-1.,1.,d/max(fwidth(d),1e-6)*2.);}
float clTwo(float d){return clS(.021-d)*(1.-clS(d-.006)*clS(.011-d));}
float clBlock(vec3 P){float ax=abs(P.x);if(clBlk>5.5&&clBlk<6.5)return clS(P.x);
 if(clAnk.w>.5){if(clBlk>7.5)return clS(clAnk.y+.075-P.y);if(clBlk>6.5)return clS(.085-abs(P.y-clKne.y))*step(clKne.z-.01,P.z);if(clBlk>4.5){vec3 c=mix(clAnk.xyz,clPit.xyz,clamp((P.y-clAnk.y)/max(.01,clPit.y-clAnk.y),0.,1.));return step(c.x,ax)*clTwo(abs(P.z-c.z));}return 0.;}
 vec3 D=normalize(clElb-clPit.xyz),q=vec3(ax,P.yz)-clPit.xyz;float al=dot(q,D);vec3 pr=q-D*al;float pd=length(pr),sx=q.x-.012-.35*D.x*max(0.,al),slv=clS(sx)*step(pd,.17);
 if(clBlk<1.5)return slv;if(clBlk<2.5)return clS(sx+max(0.,q.y)*.95)*max(step(pd,.17),step(0.,q.y));if(clBlk<3.5)return clS(.052-abs(q.y+.075))*(1.-slv);if(clBlk<4.5)return clS(-.10-q.y)*(1.-slv);return step(0.,pr.y)*step(-.16,al)*step(pd,.15)*clTwo(abs(pr.z));}
vec3 clPerturb(vec3 sp,vec3 sn,vec2 dh,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 R1=cross(sy,sn),R2=cross(sn,sx);float det=dot(sx,R1)*fd;vec3 g=sign(det)*(dh.x*R1+dh.y*R2);return normalize(abs(det)*sn-g);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
 vec2 clW=vec2(dot(clUp.xy,clUv),dot(clUp.zw,clUv))*clMM,clM=clW/max(clSize,.05);float clPx=max(length(dFdx(clM)),length(dFdy(clM))),clNear=clPat>.5?1.-smoothstep(.09,.24,clPx):0.,clMid=clPat>.5?1.-smoothstep(.5,1.8,clPx):0.,clCab=clPat>5.5?1.-smoothstep(1.6,4.2,clPx):0.;
 vec2 clC=clCab>.002?clCable(clM):vec2(.6,.4);
 if(clLift>1.01){vec3 df=max(diffuse,vec3(.002)),tx=diffuseColor.rgb/df;float tl=dot(tx,vec3(.2126,.7152,.0722));tx=mix(tx,vec3(tl),mix(.7,1.,smoothstep(3.,20.,clLift)))*clLift;diffuseColor.rgb=diffuse*min(tx,vec3(1.));}
 if(clPrint>.5){vec3 pr=texture2D(clPrintT,clW/clPrint).rgb;float sh=dot(diffuseColor.rgb,vec3(.3,.59,.11))/max(dot(diffuse,vec3(.3,.59,.11)),.004);diffuseColor.rgb=pr*clamp(sh,0.,1.15);}
 if(clBlk>.5){float sh=clPrint>.5?1.:dot(diffuseColor.rgb,vec3(.3,.59,.11))/max(dot(diffuse,vec3(.3,.59,.11)),.004);diffuseColor.rgb=mix(diffuseColor.rgb,clBlkC*clamp(sh,.35,1.1),clBlock(clP));}
 vec2 clT=clNear>.002?clThread(clM):vec2(.7,.3);
 float clSlub=clNoise(vec3(clM*vec2(.9,.12),2.))*.5+clNoise(vec3(clM*vec2(.11,.8),5.))*.5-.5,clDye=clNoise(clP*38.)-.5;
 if(clPat>5.5)diffuseColor.rgb*=mix(1.,1.14-.62*clC.y*clC.y,clCab);
 if(clPat>.5){diffuseColor.rgb*=1.+clSlub*.16*clMid+clDye*.05;diffuseColor.rgb*=mix(1.,1.10-.42*clT.y,clNear);}
 float clPxM=max(length(dFdx(clP)),length(dFdy(clP))),clCrs=clPit.w*(1.-smoothstep(.004,.011,clPxM)),clCr=clCrs>.01&&clPat>.5?clCrease(clP):0.;
 diffuseColor.rgb*=1.-.10*clCrs+.10*clCrs*smoothstep(.0,.5,clCr);
 /* a tee's collar is a ribbed band; its hems are turned up and sewn with two rows. clE: 80 mm less the distance to the nearest edge you can see, so 0 is anywhere else */
 float clD=80.-clE,clHm=clHem*step(.5,clE)*(1.-smoothstep(.0012,.0035,clPxM)),clCol=smoothstep(.03,.05,clP.y-clPit.y)*(1.-smoothstep(clPit.x*.7,clPit.x*.85,abs(clP.x))),clBand=clHm*clCol*(1.-smoothstep(18.,19.5,clD)),clAng=atan(clP.x,clP.z-clPit.z+.01),clRb=.5+.5*cos(clAng*150.);
 float clWd=max(.9,clPxM*1500.),clSt=clHm*(1.-clCol)*max(1.-smoothstep(.3*clWd,clWd,abs(clD-20.)),1.-smoothstep(.3*clWd,clWd,abs(clD-26.)))/clWd*(1.-smoothstep(.0009,.0022,clPxM))+clHm*clCol*(1.-smoothstep(.4,1.4,abs(clD-19.5)));
 diffuseColor.rgb*=1.-.06*clBand-.26*clBand*(1.-clRb)-.26*clSt;
 if(clWet>.01){float wt=clWet*(.72+.28*smoothstep(.35,.62,clNoise(clP*6.)));diffuseColor.rgb*=1.-.45*wt;}
 /* even a white shirt gives back only some of the light; brighter than that and its folds burn out */
 {float cl=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb*=mix(1.,.62,smoothstep(.25,.85,cl));}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(clPat>.5){float hf=0.;if(clFold>.01){vec3 q=clP*vec3(17.,9.,17.);q+=1.6*vec3(clNoise(clP*7.),clNoise(clP*7.+9.),clNoise(clP*7.+5.));float w=clNoise(q),z=clNoise(q*2.1+3.);hf=(w*w*.0042+z*z*.0012)*clFold*(1.-.55*clCrs)+clCr*clCrs*.0085*clFold;}
  float th=clT.x*.00016*clNear+clC.x*.0013*clCab+clSlub*.00009*clMid+clBand*(.0012+clRb*.0007)-clSt*.0007*(1.-smoothstep(.0004,.0009,clPxM));vec2 dh=vec2(dFdx(hf)+dFdx(th),dFdy(hf)+dFdy(th));normal=clPerturb(-vViewPosition,normal,dh,faceDirection);}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(clWet>.01)roughnessFactor=mix(roughnessFactor,.42,clWet*.85*smoothstep(.2,.6,clNoise(clP*6.)+clWet*.3));')
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
 if(clHero>.001)reflectedLight.indirectDiffuse*=1.+clHero*(.3+.7*saturate(dot(normal,normalize(vViewPosition))));
 if(clPat>.5){float nv=saturate(dot(normal,normalize(vViewPosition)));float fz=pow(1.-nv,3.)*clFuzz*(1.-clWet);vec3 lit=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;reflectedLight.indirectDiffuse+=lit*fz*.55+vec3(dot(lit,vec3(.33)))*fz*.05;reflectedLight.directSpecular*=mix(.55,.85,clWet);reflectedLight.indirectSpecular*=mix(.6,.75,clWet);}`);
  };
  mat.customProgramCacheKey=()=>'n0cloth-15'+(before?before.toString().length:0);
}
