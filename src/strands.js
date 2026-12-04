/* Strand hair and strand brows for the Character editor. Every hair is its own thin ribbon pair, grown from a point on the scalp, bent along the library hairstyle,
   skinned to the same skeleton, and shaded with an anisotropic (Kajiya-Kay style) highlight. No card textures are drawn while strands are on.

   How a style becomes strands (no scan data, nothing downloaded): the library hairstyles are alpha-textured card shells. We use the shell only as a *shape guide*:
   1. sample points on the shell, keeping only where its texture is opaque (the silhouette: parting, fringe, nape, length),
   2. give each sample a flow direction: gravity projected onto the shell, blended outward from the head, with a radial fall-back at the crown,
   3. pick roots on the real scalp (weighted by how much shell is near, so the hairline is soft), lift each root to the shell and trace the strand along the flow,
      stopping when the shell ends or at the style's length,
   4. add per-style waviness / coils, lock-like clumping from a shared cell offset, and a per-strand lateral wander, so strands do not lie in parallel like a texture.
   Strands are built once per hairstyle / body change (debounced), not every frame. Pose changes are free: they are skinned.
   Limits: hair does not simulate (no swing or collision); brow strands follow bones but not expression morphs until the next rebuild; the shell sets the style, so
   a style can only be as good as its card shell's silhouette. Headless software-GL checked only. */

const LEN={afro01:.07,bob01:.2,bob02:.21,braid01:1,long01:1,ponytail01:1,short01:.075,short02:.09,short03:.014,short04:.065};
const CURL={afro01:{amp:.0065,per:.018},braid01:{amp:.0032,per:.045},ponytail01:{amp:.0018,per:.07},long01:{amp:.0022,per:.08},bob01:{amp:.0015,per:.06},bob02:{amp:.0015,per:.06}};
const CELL=.02,SR=.02,RR=.042;

function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

class Grid{
  constructor(cell){this.c=cell;this.m=new Map();}
  key(x,y,z){return((Math.floor(x/this.c)+512)*1024+(Math.floor(y/this.c)+512))*1024+(Math.floor(z/this.c)+512);}
  add(i,x,y,z){const k=this.key(x,y,z);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(i);}
  each(x,y,z,r,fn){const c=this.c,n=Math.ceil(r/c);const cx=Math.floor(x/c),cy=Math.floor(y/c),cz=Math.floor(z/c);
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(let k=-n;k<=n;k++){const a=this.m.get(((cx+i+512)*1024+(cy+j+512))*1024+(cz+k+512));if(a)for(let q=0;q<a.length;q++)fn(a[q]);}}
}

export function createStrands({THREE,H,bump}){
  const V=THREE.Vector3;
  let hairMesh=null,browMesh=null,hidden=[],timer=0,tries=0,tier=(localStorage.getItem('n0.figtier')||'cinematic').toLowerCase(),mode=localStorage.getItem('n0.hairmode')||'strands',stats={strands:0,tris:0,ms:0,brows:0},mat=null,alphaCache=new WeakMap();
  const touch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  const COUNT=()=>tier==='low'?0:Math.round((tier==='cinematic'?16000:8000)*(touch&&tier!=='cinematic'?.6:1));
  const headBone=()=>H.skeleton.bones.findIndex(b=>b.name==='head');
  const headJoint=()=>{const hi=headBone();return new V().setFromMatrixPosition(H.skeleton.boneInverses[hi].clone().invert());};

  function material(){
    if(mat)return mat;
    mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.45,side:THREE.DoubleSide});
    mat.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 stan;\nvarying vec3 vTan;').replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvTan=normalize(normalMatrix*(skinMatrix*vec4(stan,0.)).xyz);');
      const chunk=THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
        `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	{ vec3 T = normalize( vTan ); vec3 Lh = directLight.direction; vec3 Hh = normalize( Lh + geometryViewDir ); float nl = dot( geometryNormal, Lh );
	  float wrap = saturate( ( nl + 0.4 ) / 1.4 ); reflectedLight.directDiffuse += directLight.color * material.diffuseContribution * 0.318 * max( wrap - dotNL, 0.0 );
	  vec3 T1 = normalize( T - geometryNormal * 0.12 ); vec3 T2 = normalize( T + geometryNormal * 0.28 );
	  float s1 = sqrt( max( 0.0, 1.0 - pow( dot( T1, Hh ), 2.0 ) ) ); float s2 = sqrt( max( 0.0, 1.0 - pow( dot( T2, Hh ), 2.0 ) ) );
	  float lit = saturate( nl * 3.0 + 0.15 );
	  reflectedLight.directSpecular += directLight.color * lit * ( vec3( 0.9 ) * pow( s1, 220.0 ) * 0.07 + material.diffuseContribution * 1.4 * pow( s2, 70.0 ) * 0.14 ); }`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTan;').replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n\tmaterial.specularColor = vec3( 0.0 ); material.specularF90 = 0.0;').replace('#include <lights_physical_pars_fragment>',chunk);
    };
    return mat;
  }

  /* alpha of a card texture as a Uint8 grid (null if the image is not decoded yet) */
  function alphaOf(tex){
    if(!tex)return {w:1,h:1,a:new Uint8Array([255])};
    const im=tex.image;if(!im||!(im.width>0))return null;if(alphaCache.has(im))return alphaCache.get(im);
    const w=Math.min(im.width,512),h=Math.min(im.height,512),cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);
    const d=g.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];const r={w,h,a};alphaCache.set(im,r);return r;
  }
  const alphaAt=(A,u,v)=>{u=u-Math.floor(u);v=v-Math.floor(v);return A.a[Math.min(A.h-1,Math.round((1-v)*(A.h-1)))*A.w+Math.min(A.w-1,Math.round(u*(A.w-1)))]/255;};

  function cardMeshes(){const r={hair:null,brows:null};H.root.traverse(c=>{if(!c.isSkinnedMesh||!c.userData||!c.userData.kind)return;if(c.userData.kind==='hair')r.hair=c;if(c.userData.kind==='eyebrows')r.brows=c;});return r;}

  /* sample points on a card mesh where its texture is opaque; returns positions, outward normals, tex alpha */
  function sampleShell(mesh,count,rnd,centre,A){
    const g=mesh.geometry,P=g.attributes.position.array,UV=g.attributes.uv.array,I=g.index.array,nt=I.length/3,area=new Float32Array(nt);let tot=0;
    const a=new V(),b=new V(),c=new V(),e1=new V(),e2=new V();
    for(let t=0;t<nt;t++){a.fromArray(P,I[t*3]*3);b.fromArray(P,I[t*3+1]*3);c.fromArray(P,I[t*3+2]*3);area[t]=e1.subVectors(b,a).cross(e2.subVectors(c,a)).length()*.5;tot+=area[t];}
    const S={x:[],y:[],z:[],nx:[],ny:[],nz:[],a:[],tri:[]},dens=count/Math.max(tot,1e-9),n=new V();
    for(let t=0;t<nt;t++){let k=area[t]*dens;k=Math.floor(k)+(rnd()<k-Math.floor(k)?1:0);if(!k)continue;
      a.fromArray(P,I[t*3]*3);b.fromArray(P,I[t*3+1]*3);c.fromArray(P,I[t*3+2]*3);n.subVectors(b,a).cross(e2.subVectors(c,a)).normalize();
      for(let s=0;s<k;s++){let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}const w0=1-r1-r2;
        const u=w0*UV[I[t*3]*2]+r1*UV[I[t*3+1]*2]+r2*UV[I[t*3+2]*2],v=w0*UV[I[t*3]*2+1]+r1*UV[I[t*3+1]*2+1]+r2*UV[I[t*3+2]*2+1],al=A?alphaAt(A,u,v):1;
        if(al<.4)continue;const x=w0*a.x+r1*b.x+r2*c.x,y=w0*a.y+r1*b.y+r2*c.y,z=w0*a.z+r1*b.z+r2*c.z;
        let nx=n.x,ny=n.y,nz=n.z;if(nx*(x-centre.x)+ny*(y-centre.y)+nz*(z-centre.z)<0){nx=-nx;ny=-ny;nz=-nz;}
        S.x.push(x);S.y.push(y);S.z.push(z);S.nx.push(nx);S.ny.push(ny);S.nz.push(nz);S.a.push(al);S.tri.push(t);}}
    return S;
  }

  function hairPass(){
    const {hair}=cardMeshes();if(!hair||tier==='low'||mode!=='strands'||H.S.hair.style==='none')return null;
    const A=alphaOf(hair.material.map);if(!A){return 'wait';}
    const rnd=mulberry((H.S.seed||1)*7919+13),j=headJoint(),centre=new V(j.x,j.y+.09,j.z),id=H.S.hair.style,Lmax=LEN[id]??1,N=COUNT();
    const S=sampleShell(hair,7500,rnd,centre,A),ns=S.x.length;if(ns<200)return null;
    const grid=new Grid(CELL);for(let i=0;i<ns;i++)grid.add(i,S.x[i],S.y[i],S.z[i]);
    /* flow per sample: gravity (and some outward) projected on the shell, radial at the crown */
    const fx=new Float32Array(ns),fy=new Float32Array(ns),fz=new Float32Array(ns),outW=Lmax<.2?.7:.45;
    for(let i=0;i<ns;i++){let rx=S.x[i]-centre.x,rz=S.z[i]-centre.z;const rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;
      let gx=rx*outW,gy=-1,gz=rz*outW;const dn=gx*S.nx[i]+gy*S.ny[i]+gz*S.nz[i];let tx=gx-dn*S.nx[i],ty=gy-dn*S.ny[i],tz=gz-dn*S.nz[i],tl=Math.hypot(tx,ty,tz);
      if(tl<.35){const ox=S.x[i]-centre.x,oy=S.y[i]-centre.y+.02,oz=S.z[i]-centre.z,dd=ox*S.nx[i]+oy*S.ny[i]+oz*S.nz[i];tx=ox-dd*S.nx[i];ty=oy-dd*S.ny[i];tz=oz-dd*S.nz[i];tl=Math.hypot(tx,ty,tz)||1;}
      fx[i]=tx/tl;fy[i]=ty/tl;fz[i]=tz/tl;}
    /* neighbourhood: weighted shell position / normal / flow, and how close the nearest sample is */
    const q={x:0,y:0,z:0,nx:0,ny:0,nz:0,fx:0,fy:0,fz:0,d:1e9,w:0};
    const surf=(x,y,z,r)=>{q.x=q.y=q.z=q.nx=q.ny=q.nz=q.fx=q.fy=q.fz=q.w=0;q.d=1e9;
      grid.each(x,y,z,r,i=>{const dx=S.x[i]-x,dy=S.y[i]-y,dz=S.z[i]-z,d2=dx*dx+dy*dy+dz*dz;if(d2>r*r)return;const d=Math.sqrt(d2);if(d<q.d)q.d=d;const w=(1-d/r)*(1-d/r)*S.a[i];
        q.x+=S.x[i]*w;q.y+=S.y[i]*w;q.z+=S.z[i]*w;q.nx+=S.nx[i]*w;q.ny+=S.ny[i]*w;q.nz+=S.nz[i]*w;q.fx+=fx[i]*w;q.fy+=fy[i]*w;q.fz+=fz[i]*w;q.w+=w;});
      if(q.w<1e-6)return false;const iw=1/q.w;q.x*=iw;q.y*=iw;q.z*=iw;const nl=Math.hypot(q.nx,q.ny,q.nz)||1;q.nx/=nl;q.ny/=nl;q.nz/=nl;const fl=Math.hypot(q.fx,q.fy,q.fz)||1;q.fx/=fl;q.fy/=fl;q.fz/=fl;return true;};
    /* full coverage = median neighbourhood weight over a few samples, so density changes do not move the hairline */
    let W0=0;{const ws=[];for(let k=0;k<80;k++){const i=Math.floor(rnd()*ns);if(surf(S.x[i],S.y[i],S.z[i],RR))ws.push(q.w);}ws.sort((a,b)=>a-b);W0=ws[Math.floor(ws.length*.6)]||1;}
    /* scalp: body triangles near the shell, area-weighted; the local shell density gives a soft hairline */
    const bg=H.body.geometry,BP=bg.attributes.position.array,BN=bg.attributes.normal.array,BI=bg.index.array,cand=[];let totA=0;const cum=[];
    const ok=new Map(),near=v=>{if(ok.has(v))return ok.get(v);const x=BP[v*3],y=BP[v*3+1],z=BP[v*3+2];let r=0;if(y>j.y+.03&&Math.abs(x)<.12&&surf(x+BN[v*3]*.004,y+BN[v*3+1]*.004,z+BN[v*3+2]*.004,RR)&&q.d<.036&&(q.x-x)*BN[v*3]+(q.y-y)*BN[v*3+1]+(q.z-z)*BN[v*3+2]>-.004)r=Math.min(1,q.w/W0);ok.set(v,r);return r;};
    const e1=new V(),e2=new V(),pa=new V(),pb=new V(),pc=new V();
    for(let t=0;t<BI.length;t+=3){const ra=near(BI[t]),rb=near(BI[t+1]),rc=near(BI[t+2]);if(ra+rb+rc<.3)continue;pa.fromArray(BP,BI[t]*3);pb.fromArray(BP,BI[t+1]*3);pc.fromArray(BP,BI[t+2]*3);
      const ar=e1.subVectors(pb,pa).cross(e2.subVectors(pc,pa)).length()*.5;totA+=ar;cum.push(totA);cand.push(t);}
    if(cand.length<8)return null;
    const strands=[];let guard=0;
    const pickTri=()=>{const r=rnd()*totA;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m;}return cand[lo];};
    const cur=CURL[id]||{amp:.001,per:.07};
    while(strands.length<N&&guard++<N*3){
      const t=pickTri();let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}const w0=1-r1-r2,v0=BI[t],v1=BI[t+1],v2=BI[t+2];
      const bx=w0*BP[v0*3]+r1*BP[v1*3]+r2*BP[v2*3],by=w0*BP[v0*3+1]+r1*BP[v1*3+1]+r2*BP[v2*3+1],bz=w0*BP[v0*3+2]+r1*BP[v1*3+2]+r2*BP[v2*3+2];
      let nx=w0*BN[v0*3]+r1*BN[v1*3]+r2*BN[v2*3],ny=w0*BN[v0*3+1]+r1*BN[v1*3+1]+r2*BN[v2*3+1],nz=w0*BN[v0*3+2]+r1*BN[v1*3+2]+r2*BN[v2*3+2];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      if(!surf(bx+nx*.004,by+ny*.004,bz+nz*.004,RR)||q.d>.04)continue;
      /* hairline: thin out where the shell is sparse */
      const cov=Math.min(1,q.w/W0);if(rnd()>cov*cov*(3-2*cov)+.04)continue;
      const L=Lmax*(.82+.3*rnd()),depth=-.0012+.0045*rnd(),pts=[bx,by,bz],nrm=[nx,ny,nz];
      let px=q.x+q.nx*depth,py=q.y+q.ny*depth,pz=q.z+q.nz*depth,dx=q.fx,dy=q.fy,dz=q.fz,len=Math.hypot(px-bx,py-by,pz-bz);
      pts.push(px,py,pz);nrm.push(q.nx,q.ny,q.nz);
      const step=Math.max(.004,Math.min(.014,L/7));let n=0;
      while(len<L&&n++<60){if(!surf(px,py,pz,SR)||q.d>.02)break;
        dx=dx*.62+q.fx*.38;dy=dy*.62+q.fy*.38;dz=dz*.62+q.fz*.38;const dl=Math.hypot(dx,dy,dz)||1;dx/=dl;dy/=dl;dz/=dl;
        let tx=px+dx*step,ty=py+dy*step,tz=pz+dz*step;if(!surf(tx,ty,tz,SR))break;
        tx+=(q.x+q.nx*depth-tx)*.5;ty+=(q.y+q.ny*depth-ty)*.5;tz+=(q.z+q.nz*depth-tz)*.5;
        len+=step;px=tx;py=ty;pz=tz;pts.push(px,py,pz);nrm.push(q.nx,q.ny,q.nz);}
      if(pts.length<9)continue;
      strands.push({pts,nrm,len,rootCell:Math.floor(bx/.025)*73856093^Math.floor(by/.025)*19349663^Math.floor(bz/.025)*83492791});
    }
    return {strands,hair,surf:null,centre,Lmax,cur};
  }

  /* resample, add waves, build ribbon pairs */
  function buildMesh(list,opts){
    const rnd=mulberry((H.S.seed||1)*104729+opts.salt),Hn=new V();
    const baseCol=new THREE.Color(opts.color),hsl={};baseCol.getHSL(hsl);
    let nv=0,ni=0;const prep=[];
    for(const s of list){const np=s.pts.length/3;let S=Math.max(3,Math.min(opts.maxS,Math.round(s.len/opts.seg)+1));prep.push(S);nv+=S*4;ni+=(S-1)*12;}
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),tan=new Float32Array(nv*3),col=new Float32Array(nv*3),sk=new Uint16Array(nv*4),sw=new Float32Array(nv*4),idx=new Uint32Array(ni);
    /* skin comes from the nearest card vertex */
    const cg=opts.mesh.geometry,CP=cg.attributes.position.array,CI=cg.attributes.skinIndex.array,CW=cg.attributes.skinWeight.array,vg=new Grid(.03);for(let i=0;i<CP.length/3;i++)vg.add(i,CP[i*3],CP[i*3+1],CP[i*3+2]);
    const hb=headBone();
    const nearestSkin=(x,y,z)=>{let best=-1,bd=1e9;for(const r of [.03,.06]){vg.each(x,y,z,r,i=>{const d=(CP[i*3]-x)**2+(CP[i*3+1]-y)**2+(CP[i*3+2]-z)**2;if(d<bd){bd=d;best=i;}});if(best>=0)break;}return best;};
    let vo=0,io=0,tris=0;const T=new V(),Nn=new V(),B=new V(),Bb=new V();
    list.forEach((s,si)=>{
      const S=prep[si],np=s.pts.length/3,cum=[0];for(let i=1;i<np;i++)cum.push(cum[i-1]+Math.hypot(s.pts[i*3]-s.pts[i*3-3],s.pts[i*3+1]-s.pts[i*3-2],s.pts[i*3+2]-s.pts[i*3-1]));
      const tot=cum[np-1]||1e-6,R=[],Nr=[];let k=1;
      for(let i=0;i<S;i++){const d=tot*i/(S-1);while(k<np-1&&cum[k]<d)k++;const a=Math.max(0,k-1),f=(d-cum[a])/Math.max(1e-9,cum[k]-cum[a]);
        R.push([s.pts[a*3]+(s.pts[k*3]-s.pts[a*3])*f,s.pts[a*3+1]+(s.pts[k*3+1]-s.pts[a*3+1])*f,s.pts[a*3+2]+(s.pts[k*3+2]-s.pts[a*3+2])*f]);
        Nr.push([s.nrm[a*3]+(s.nrm[k*3]-s.nrm[a*3])*f,s.nrm[a*3+1]+(s.nrm[k*3+1]-s.nrm[a*3+1])*f,s.nrm[a*3+2]+(s.nrm[k*3+2]-s.nrm[a*3+2])*f]);}
      /* tangents of the traced curve, then waves / coils / clumps in the plane across it */
      const tg=R.map((p,i)=>{const a=R[Math.max(0,i-1)],b=R[Math.min(S-1,i+1)];T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();return [T.x,T.y,T.z];});
      const cl=opts.curl,ph1=rnd()*6.28,ph2=rnd()*6.28,fq=.8+rnd()*.8,cellR=mulberry(s.rootCell>>>0),cph=cellR()*6.28,camp=cellR()*opts.clump,amp=cl.amp*(.6+rnd()*.8);
      const coil=cl.amp>.004,per=cl.per*(.8+rnd()*.4),psi=rnd()*Math.PI;
      for(let i=0;i<S;i++){const u=i/(S-1),f=Math.min(1,u*5);T.set(...tg[i]);Nn.set(...Nr[i]);B.crossVectors(T,Nn);if(B.lengthSq()<1e-8)B.set(0,0,1).cross(T);B.normalize();Bb.crossVectors(T,B).normalize();
        let o1,o2;if(coil){const th=tot*u/per*6.283+ph1;o1=Math.cos(th)*amp;o2=Math.sin(th)*amp;}else{o1=Math.sin((u*fq*tot/Math.max(per*1.2,.04)+ph1/6.28)*6.283)*amp+Math.sin(u*tot*30+cph)*camp*.5;o2=Math.sin((u*fq*1.37*tot/Math.max(per*1.2,.04)+ph2/6.28)*6.283)*amp*.6;}
        const lift=opts.lift?opts.lift*u:0;
        R[i][0]+=(B.x*o1+Bb.x*o2+Nn.x*lift)*f;R[i][1]+=(B.y*o1+Bb.y*o2+Nn.y*lift)*f;R[i][2]+=(B.z*o1+Bb.z*o2+Nn.z*lift)*f;}
      /* colour: root darker, tip a little lighter, per strand value, a few sun-lit light strands */
      const val=1+(rnd()-.5)*.28,streak=rnd()<.09?1.32:1,hueJ=(rnd()-.5)*.012,lc=new THREE.Color().setHSL((hsl.h+hueJ+1)%1,Math.min(1,hsl.s*.78*(streak>1?.85:1)),Math.min(.95,hsl.l*.62*val*streak));
      const wr=opts.width*(.75+rnd()*.5);
      const near=nearestSkin(R[1][0],R[1][1],R[1][2]),ang=rnd()*Math.PI;
      for(let i=0;i<S;i++){const u=i/(S-1),T0=new V(...tg[i]),N0=new V(...Nr[i]);let b=new V().crossVectors(T0,N0);if(b.lengthSq()<1e-8)b.set(1,0,0);b.normalize();
        const sc=nearestSkin(R[i][0],R[i][1],R[i][2]),src=sc>=0?sc:near;
        const half=wr*(u>.9?(1-u)/.1*.9+.1:1-u*.45),tint=(.62+.38*Math.min(1,u*3.5))*(1+.1*u);
        for(let r=0;r<2;r++){const a=ang+r*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
          const c2=new V().crossVectors(T0,b),w=new V().copy(b).multiplyScalar(ca).addScaledVector(c2,sa);
          for(let sd=0;sd<2;sd++){const sg=sd?1:-1,v=vo+i*4+r*2+sd,o=v*3;
            pos[o]=R[i][0]+w.x*half*sg;pos[o+1]=R[i][1]+w.y*half*sg;pos[o+2]=R[i][2]+w.z*half*sg;
            const nn=new V(N0.x,N0.y,N0.z).multiplyScalar(.9).addScaledVector(new V().crossVectors(T0,w),.1).normalize();nor[o]=nn.x;nor[o+1]=nn.y;nor[o+2]=nn.z;tan[o]=T0.x;tan[o+1]=T0.y;tan[o+2]=T0.z;
            col[o]=lc.r*tint;col[o+1]=lc.g*tint;col[o+2]=lc.b*tint;
            if(src>=0){for(let q2=0;q2<4;q2++){sk[v*4+q2]=CI[src*4+q2];sw[v*4+q2]=CW[src*4+q2];}}else{sk[v*4]=hb;sw[v*4]=1;}}}}
      for(let i=0;i<S-1;i++)for(let r=0;r<2;r++){const a=vo+i*4+r*2,b2=vo+(i+1)*4+r*2;idx[io++]=a;idx[io++]=a+1;idx[io++]=b2;idx[io++]=a+1;idx[io++]=b2+1;idx[io++]=b2;tris+=2;}
      vo+=S*4;
    });
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('stan',new THREE.BufferAttribute(tan,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(sk,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));g.setIndex(new THREE.BufferAttribute(io>65000*3?idx:idx,1));
    const m=new THREE.SkinnedMesh(g,material());m.name=opts.name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=false;m.bind(H.skeleton,new THREE.Matrix4());return {m,tris};
  }

  /* brows: roots on the opaque part of the brow card, hairs lie along the brow (inner: up and out, outer: out and down) */
  function browPass(){
    const {brows}=cardMeshes();if(!brows||tier==='low'||mode!=='strands')return null;const A=alphaOf(brows.material.map);if(!A)return 'wait';
    const rnd=mulberry((H.S.seed||1)*31+5),j=headJoint(),centre=new V(j.x,j.y+.09,j.z),S=sampleShell(brows,tier==='cinematic'?5200:2800,rnd,centre,A),list=[];
    let mx=1e-6;for(let i=0;i<S.x.length;i++)mx=Math.max(mx,Math.abs(S.x[i]));
    for(let i=0;i<S.x.length;i++){const sx=Math.sign(S.x[i])||1,t=Math.min(1,Math.abs(S.x[i])/mx),nn=new V(S.nx[i],S.ny[i],S.nz[i]);
      let d=new V(sx*(.55+.6*t),.95-1.5*t,0);d.sub(nn.clone().multiplyScalar(d.dot(nn))).normalize();
      const len=.0075+.006*rnd()+.004*(1-t),a=[S.x[i]-nn.x*.0004,S.y[i]-nn.y*.0004,S.z[i]-nn.z*.0004],b=[a[0]+d.x*len*.5+nn.x*.0007,a[1]+d.y*len*.5+nn.y*.0007,a[2]+d.z*len*.5+nn.z*.0007],c=[a[0]+d.x*len+nn.x*.0014,a[1]+d.y*len+nn.y*.0014,a[2]+d.z*len+nn.z*.0014];
      list.push({pts:[...a,...b,...c],nrm:[S.nx[i],S.ny[i],S.nz[i],S.nx[i],S.ny[i],S.nz[i],S.nx[i],S.ny[i],S.nz[i]],len,rootCell:i});}
    return {strands:list,brows};
  }

  function clear(){for(const k of ['hairMesh','browMesh']){const m=k==='hairMesh'?hairMesh:browMesh;if(m){m.parent&&m.parent.remove(m);m.geometry.dispose();}}hairMesh=browMesh=null;
    hidden.forEach(c=>{c.visible=true;});hidden=[];stats={strands:0,tris:0,ms:0,brows:0};}
  function build(){
    const t0=performance.now();clear();
    if(tier==='low'||mode!=='strands'){bump();return;}
    const hp=hairPass(),bp=browPass();
    if(hp==='wait'||bp==='wait'){if(tries++<40)timer=setTimeout(build,300);return;}tries=0;
    if(hp&&hp.strands.length>100){const col=(H.S.hair.color&&H.S.hair.color!=='#ffffff')?H.S.hair.color:'#3b2417',touchScale=touch&&tier!=='cinematic'?1:1;
      const r=buildMesh(hp.strands,{mesh:hp.hair,color:col,width:tier==='cinematic'?.00085:.0011,seg:hp.Lmax<.2?.016:.028,maxS:14,curl:hp.cur,clump:.0028,salt:1,name:'StrandHair'});
      hairMesh=r.m;H.root.add(hairMesh);hp.hair.visible=false;hidden.push(hp.hair);stats.strands=hp.strands.length;stats.tris+=r.tris;}
    if(bp&&bp.strands.length>50){const col=H.S.brows.color&&H.S.brows.color!=='#ffffff'?H.S.brows.color:'#3b2417';
      const r=buildMesh(bp.strands,{mesh:bp.brows,color:col,width:.00032,seg:.005,maxS:3,curl:{amp:.0002,per:.02},clump:.0004,lift:.0008,salt:2,name:'StrandBrows'});
      browMesh=r.m;H.root.add(browMesh);bp.brows.visible=false;hidden.push(bp.brows);stats.brows=bp.strands.length;stats.tris+=r.tris;}
    stats.ms=Math.round(performance.now()-t0);bump();
  }
  const later=(ms=450)=>{clearTimeout(timer);tries=0;timer=setTimeout(()=>{try{build();}catch(e){console.error('strand hair',e);clear();}},ms);};
  return {
    get stats(){return stats;},get mode(){return mode;},get tier(){return tier;},get hair(){return hairMesh;},get brows(){return browMesh;},
    setMode(m){mode=m==='cards'?'cards':'strands';localStorage.setItem('n0.hairmode',mode);later(30);},
    setTier(t){tier=String(t).toLowerCase();later(30);},
    /* hooks: hairstyle or body rebuilt */
    onOutfit(){if(mode==='strands'&&tier!=='low'){const c=cardMeshes();for(const m of [c.hair,c.brows])if(m&&m.visible){m.visible=false;hidden.push(m);}}later(500);},onBody(){later(600);},
    /* the cards must not come back for a moment after an outfit rebuild: hide them as soon as the hook fires */
    refresh(){later(30);},
    /* GLB export and Core hand-off use the cards (strands are a viewport look): run fn with cards visible and strands hidden */
    async asCards(fn){const keep=[hairMesh,browMesh].map(m=>m&&m.visible);[hairMesh,browMesh].forEach(m=>m&&(m.visible=false));hidden.forEach(c=>{c.visible=true;});
      try{return await fn();}finally{hidden.forEach(c=>{c.visible=false;});[hairMesh,browMesh].forEach((m,i)=>m&&(m.visible=keep[i]));}},
    hideCards(){hidden.forEach(c=>{c.visible=false;});},
    dispose(){clearTimeout(timer);clear();}
  };
}
