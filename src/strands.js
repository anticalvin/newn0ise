import {headFrameOf,buildFollicles,defaultHairIdentity} from './hx/groom.js';
/* Strand hair and strand brows for the Character editor. Every hair is its own thin camera-facing ribbon, grown from a point on the scalp, bent along the library hairstyle,
   skinned to the same skeleton, and shaded with an anisotropic (Kajiya-Kay style) highlight. No card textures are drawn while strands are on.

   How a style becomes strands (no scan data, nothing downloaded): the library hairstyles are alpha-textured card shells. We use the shell only as a *shape guide*:
   1. sample points on the shell, keeping only where its texture is opaque (the silhouette: parting, fringe, nape, length),
   2. give each sample a GROWTH direction from a field, not from gravity: a crown whorl (the hair spirals out of one point near the back of the top of the head), flow
      that sweeps outward and forward from it along the scalp, and, for styles that have one, a parting line that sends hair to either side. Gravity is only blended in
      as a strand gets longer (weight 0 near the root, up to .95 at the tip for long styles; short styles barely feel it),
   3. pick roots on the real scalp (area weighted), lift each root to the shell and trace the strand along the field, stopping when the shell ends or at the style's length,
   4. hairline: root density falls off smoothly with the shell coverage, and the thin edge gets short fine "baby hairs"; about 40% of roots also grow a shorter, darker
      INNER strand so the scalp never shows through; very short styles (short03, 14 mm) are shorter and denser, and fade shorter toward the sides and nape,
   5. add per-style waviness / coils, lock-like clumping from a shared cell offset, and a per-strand lateral wander, so strands do not lie in parallel like a texture.
   Rendering: a ribbon is only about .2 mm half-wide in the data, which is far below a pixel, so the vertex shader widens it to a minimum pixel width and puts the lost
   width into alpha; alpha-to-coverage (MSAA) turns that into soft, anti-aliased fibres with tapered tips instead of shimmering stair-steps. One camera-facing ribbon per
   strand (not two crossed ones) keeps 50k+ strands to about a million triangles. Strands do not cast shadows (their centre line has no width for the depth pass).
   Phones and Low use the cards (heavy feature off there, unless the user picks Strands on a phone). Brows: 400-600 hairs per brow, 4 points, 5-9 mm, .06-.1 mm wide.
   Strands are built once per hairstyle / body change (debounced), not every frame. Pose changes are free: they are skinned.
   Limits: hair does not simulate (no swing or collision); brow strands follow bones but not expression morphs until the next rebuild; the shell sets the style, so
   a style can only be as good as its card shell's silhouette. Headless software-GL checked only. */

const LEN={afro01:.07,bob01:.2,bob02:.21,braid01:1,long01:1,ponytail01:1,short01:.075,short02:.09,short03:.014,short04:.065};
const CURL={afro01:{amp:.0065,per:.018},braid01:{amp:.0032,per:.045},ponytail01:{amp:.0018,per:.07},long01:{amp:.0022,per:.08},bob01:{amp:.0015,per:.06},bob02:{amp:.0015,per:.06}};
const CELL=.02,SR=.02,RR=.042;
/* styles that have a parting (how strongly the hair is sent left/right of a line from the front hairline to the crown) */
const PARTED={bob01:1,bob02:1,long01:1,short01:.5,short02:.3};
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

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
  let noHair=false,hairMesh=null,browMesh=null,hidden=[],timer=0,tries=0,mats={},tier=(localStorage.getItem('n0.figtier')||'cinematic').toLowerCase(),mode=(()=>{try{const v=localStorage.getItem('n0.hairmode2');return v==='strands'?'strands':'cards';}catch(e){return 'cards';}})() /* authored cards are the default; the old key (n0.hairmode) is ignored so a stored 'strands' from before cannot switch the visible hair */,stats={strands:0,tris:0,ms:0,brows:0},mat=null,alphaCache=new WeakMap();
  const touch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  /* phones default to the cards (a strand head is about a million triangles); choosing Strands there is still allowed */
  const userMode=()=>{try{return localStorage.getItem('n0.hairmode2');}catch(e){return null;}};
  const strandsOn=()=>mode==='strands'&&!(touch&&userMode()!=='strands');
  /* roots per head: High 55k, Cinematic 90k (desktop); very short styles get more (they are cheap, 3 points), long ones fewer (14 points); forced strands on a phone: 30% */
  const COUNT=L=>tier==='low'?0:Math.round((tier==='cinematic'?90000:55000)*(L<.03?1.5:L<.1?1:L<.4?.9:.75)*(touch?.3:1));
  const VH={value:900};
  /* the card hair stays in the scene as a darkened, pushed-back inner layer: at a distance the thin strands cover less than a pixel each, and without it the scalp and the backdrop show through as speckle */
  const ulMats=new WeakMap();
  function underlay(c){if(!c.userData.ulOrig){c.userData.ulOrig=c.material;let m=ulMats.get(c.material);if(!m){m=c.material.clone();m.color.multiplyScalar(.5);m.polygonOffset=true;m.polygonOffsetFactor=3;m.polygonOffsetUnits=3;m.alphaTest=Math.max(m.alphaTest||0,.5);m.transparent=false;m.depthWrite=true;ulMats.set(c.material,m);}c.material=m;}hidden.push(c);}
  const headBone=()=>H.skeleton.bones.findIndex(b=>b.name==='head');
  const headJoint=()=>{const hi=headBone();return new V().setFromMatrixPosition(H.skeleton.boneInverses[hi].clone().invert());};

  function material(covK=1.3){
    if(mats[covK])return mats[covK];
    const mat=mats[covK]=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,envMapIntensity:.45,side:THREE.DoubleSide,alphaToCoverage:true});
    mat.onBeforeCompile=sh=>{
      sh.uniforms.uVH=VH;sh.uniforms.uCovK={value:covK};
      /* shw = (side, half-width in m). The vertex shader builds the ribbon facing the camera, widens it to a minimum pixel width and keeps the lost width as coverage (vCov). */
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 stan;attribute vec2 shw;uniform float uVH,uCovK;varying vec3 vTan;varying float vCov;')
        .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvec3 sTan=normalize((skinMatrix*vec4(stan,0.)).xyz);vTan=normalize(normalMatrix*sTan);')
        .replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
{ vec3 tv=normalize((modelViewMatrix*vec4(sTan,0.)).xyz);vec3 off=cross(tv,normalize(-mvPosition.xyz));float ol=length(off);off=ol>1e-4?off/ol:vec3(1.,0.,0.);
  float pxw=2.*(-mvPosition.z)/(uVH*projectionMatrix[1][1]);float hw=shw.y,eh=max(hw,pxw*.7);vCov=min(1.,pow(hw/eh,.5)*uCovK);mvPosition.xyz+=off*eh*shw.x; }
gl_Position=projectionMatrix*mvPosition;`);
      const chunk=THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
        `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	{ vec3 T = normalize( vTan ); vec3 Lh = directLight.direction; vec3 Hh = normalize( Lh + geometryViewDir ); float nl = dot( geometryNormal, Lh );
	  float wrap = saturate( ( nl + 0.4 ) / 1.4 ); reflectedLight.directDiffuse += directLight.color * material.diffuseContribution * 0.318 * max( wrap - dotNL, 0.0 );
	  vec3 T1 = normalize( T - geometryNormal * 0.12 ); vec3 T2 = normalize( T + geometryNormal * 0.28 );
	  float s1 = sqrt( max( 0.0, 1.0 - dot(T1,Hh)*dot(T1,Hh) ) ); float s2 = sqrt( max( 0.0, 1.0 - dot(T2,Hh)*dot(T2,Hh) ) );
	  float lit = saturate( nl * 3.0 + 0.15 );
	  reflectedLight.directSpecular += directLight.color * lit * ( vec3( 0.9 ) * pow( s1, 220.0 ) * 0.045 + material.diffuseContribution * 1.4 * pow( s2, 70.0 ) * 0.1 ); }`);
      /* colour is stored as sqrt in 8 bits (dark hair would band in linear 8 bit); squared here. Coverage noise decorrelates the MSAA masks of overlapping hairs. */
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTan;varying float vCov;').replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')
        .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vColor.rgb;{ float ig=fract(sin(dot(gl_FragCoord.xyz,vec3(12.9898,78.233,37.719)))*43758.5453);diffuseColor.a=vCov>.999?1.:clamp(vCov+(ig-.5)*.5,0.,1.); }')
        .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n\tmaterial.specularColor = vec3( 0.0 ); material.specularF90 = 0.0;').replace('#include <lights_physical_pars_fragment>',chunk);
      // A complete fitted base needs no dither to fill gaps between fibres.
      if(covK===1.05)sh.fragmentShader=sh.fragmentShader.replace('vCov+(ig-.5)*.5','vCov');
    };
    mat.customProgramCacheKey=()=>'n0strand-p0-'+covK;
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

  /* Buzz / fade cuts (short03, 14 mm) do not use the card shell at all: the shell of that style is a one-sided patch, so a head grown from it is bald on one side.
     Roots are taken from the whole scalp zone (skinZone.w, the same mask that tints the skin under hair), hairs are short 4-point tufts that stand about 55 degrees off the
     scalp and lean along the growth field, and the length fades from 2 mm at the nape and temples to the full 14 mm on top. */
  /* a short hair standing off the scalp and leaning along the growth field (whorl W): used for buzz cuts and as the undercoat where the card shell has no hair */
  function tuft(x,y,z,nx,ny,nz,L,W,lean0,lift0){
    let vx=x-W.x,vy=y-W.y,vz=z-W.z;const vl=Math.hypot(vx,vy,vz)||1e-6,dn=vx*nx+vy*ny+vz*nz;let tx=vx-dn*nx,ty=vy-dn*ny,tz=vz-dn*nz,tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;
    const th=W.hand*1.15*Math.exp(-vl/.035),c=Math.cos(th),sn=Math.sin(th);{const kx=ny*tz-nz*ty,ky=nz*tx-nx*tz,kz=nx*ty-ny*tx;tx=tx*c+kx*sn;ty=ty*c+ky*sn;tz=tz*c+kz*sn;}
    const pts=[],nrm=[];for(let k=0;k<4;k++){const sg=L*k/3,lean=lean0*sg,up=.0003+sg*lift0*(1-.3*k/3);pts.push(x+tx*lean+nx*(up-.0006),y+ty*lean+ny*(up-.0006),z+tz*lean+nz*(up-.0006));nrm.push(nx,ny,nz);}
    return {pts,nrm,len:L,rootCell:Math.floor(x/.025)*73856093^Math.floor(y/.025)*19349663^Math.floor(z/.025)*83492791,hw:1,tint:.85,inner:0};}
  function buzzPass(hair,rnd,j,centre,N){
    const bg=H.body.geometry,BP=bg.attributes.position.array,BN=bg.attributes.normal.array,BI=bg.index.array,Z=bg.attributes.skinZone;if(!Z)return null;
    const zw=v=>Z.array[v*4+3]*(BP[v*3+1]>j.y+.03?1:0),cand=[],cum=[];let totA=0;const e1=new V(),e2=new V(),pa=new V(),pb=new V(),pc=new V();
    for(let t=0;t<BI.length;t+=3){const w=zw(BI[t])+zw(BI[t+1])+zw(BI[t+2]);if(w<.3)continue;pa.fromArray(BP,BI[t]*3);pb.fromArray(BP,BI[t+1]*3);pc.fromArray(BP,BI[t+2]*3);
      totA+=e1.subVectors(pb,pa).cross(e2.subVectors(pc,pa)).length()*.5;cum.push(totA);cand.push(t);}
    if(cand.length<8)return null;
    let top=-1e9;for(const t of cand)top=Math.max(top,BP[BI[t]*3+1]);
    const hand=rnd()<.5?1:-1,wx=centre.x+hand*.006,wy=top,wz=centre.z-.028,strands=[];
    for(let g=0;strands.length<N&&g<N*2;g++){
      const r=rnd()*totA;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m;}const t=cand[lo];
      let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}const w0=1-r1-r2,v0=BI[t],v1=BI[t+1],v2=BI[t+2],mix=(a,b,c,o)=>w0*a[v0*3+o]+r1*b[v1*3+o]+r2*c[v2*3+o];
      const x=mix(BP,BP,BP,0),y=mix(BP,BP,BP,1),z=mix(BP,BP,BP,2);let nx=mix(BN,BN,BN,0),ny=mix(BN,BN,BN,1),nz=mix(BN,BN,BN,2);const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      const zwt=w0*Z.array[v0*4+3]+r1*Z.array[v1*4+3]+r2*Z.array[v2*4+3];if(rnd()>ss(.2,.9,zwt))continue;
      const fade=.14+.86*ss(centre.y+.0,centre.y+.08,y),L=.014*(.8+.3*rnd())*fade,st=tuft(x,y,z,nx,ny,nz,L,{x:wx,y:wy,z:wz,hand},.62,.8);st.tint=.85+.2*rnd();strands.push(st);
    }
    return {strands,hair,centre,Lmax:.014,cur:{amp:.0002,per:.02},babies:0,inner:0};
  }

  /* hairPass and buildMesh are generators: they yield when their time slice is used up, and build() runs them a few milliseconds at a time so input and rendering stay live */
  let deadline=1e18;const BUDGET=6;
  // A swept style grown on Lab's actual follicle distribution. Follow the
  // scalp around its sides to the tie, then fan into loose wavy locks.
  function* sweptPass(hair,rnd){
    const geo=H.body.geometry,pos=geo.attributes.position.array,frame=headFrameOf(pos);
    const hid=defaultHairIdentity({seed:H.S.seed||4,temple:.2,recession:0});
    const roots=buildFollicles({pos,idx:geo.index.array},frame,hid,'scalp',1200);
    const [cx,cy,cz]=frame.hc,R=frame.R,rx=frame.width+.006;
    const strands=[];let babies=0;
    for(let i=0;i<roots.N;i++){
      if((i&7)===0&&performance.now()>deadline)yield;
      const x=roots.ref[i*3]-cx,y=roots.ref[i*3+1]-cy,z=roots.ref[i*3+2]-cz;
      const edge=roots.edge[i];
      if(edge<.01)continue;
      const phase=roots.trait[i*4+3],count=Math.ceil((touch?8:24)*Math.sqrt(edge));
      for(let j=0;j<count;j++){
        const pts=[],nrm=[],baby=edge<.65&&rnd()<.6,fly=rnd()<.045;
        if(baby)babies++;
        const span=baby?.04+rnd()*.17:1;
        const da=(rnd()-.5)*.12,dh=(rnd()-.5)*.10;
        const phi=Math.atan2(y/R,x/rx)+da,theta=Math.acos(Math.max(-1,Math.min(1,-z/Math.hypot(x*R/rx,y,z))))+dh;
        const reach=.14+.11*rnd(),th=phase+rnd()*.32,volume=.005+rnd()*.007;
        let len=0;
        function point(px,py,pz,nx,ny,nz){
          const l=pts.length;
          if(l)len+=Math.hypot(px-pts[l-3],py-pts[l-2],pz-pts[l-1]);
          pts.push(px,py,pz);nrm.push(nx,ny,nz);
        }
        for(let k=0;k<=10;k++){
          // Follow a meridian towards the tie, including over the crown.
          const t=k*span/10,b=theta*(1-t),h=phi+.045*Math.sin(t*5+th);
          const nx=Math.cos(h)*Math.sin(b),ny=Math.sin(h)*Math.sin(b),nz=-Math.cos(b);
          const lift=volume+(fly?.009:.002)*Math.sin(t*6+th);
          const f=Math.min(1,t*6);
          point(cx+(x+da*.12)*(1-f)+nx*(rx+lift)*f,cy+(y+dh*.12)*(1-f)+ny*(R+lift)*f,cz+z*(1-f)+nz*(R+lift)*f,nx,ny,nz);
        }
        if(!baby)for(let k=1;k<=7;k++){
          const t=k/7;
          point(cx+(.008+t*.026)*Math.cos(th)+.008*Math.sin(t*7+th),cy-t*reach,cz-R-.012-.039*Math.sin(t*2)+.017*t*Math.sin(th),Math.cos(th),0,Math.sin(th));
        }
        strands.push({pts,nrm,len,rootCell:i,hw:baby?.33:Math.min(1,.22+edge*.8),tint:.8+rnd()*.4});
      }
    }
    return {hair,strands,babies,inner:0,Lmax:.47,cur:{amp:.00065,per:.06},swept:true};
  }
  // Short arcs follow each card's texture direction. Keep the authored
  // silhouette underneath and use the same spring chains as the cards.
  function* accents(hair,A,rnd,centre){
    if(noHair)return null; /* the GPU strand hair (hx/hair-gpu.js) is drawing this head */
    const budget=touch?2200:tier==='cinematic'?10500:5800;
    const S=sampleShell(hair,budget,rnd,centre,A),strands=[];
    const g=hair.geometry,I=g.index.array,{position:p,uv}=g.attributes;
    const a=new V(),b=new V(),d=new V(),n=new V(),side=new V();
    const tied=H.S.hair.style==='ponytail01';
    const braid=/braid/.test(H.S.hair.style),bob=/bob/.test(H.S.hair.style);
    let babies=0;
    // Find the fitted frontal edge in narrow strips across the forehead.
    const edge=new Map();
    for(let i=0;tied&&i<S.x.length;i++){
      if(S.z[i]<centre.z+.049||S.y[i]<centre.y||Math.abs(S.x[i])>.079)continue;
      const bin=Math.round(S.x[i]*500),old=edge.get(bin);
      if(old===undefined||S.y[i]<S.y[old])edge.set(bin,i);
    }
    for(const i of edge.values()){
      for(let k=0;k<(touch?3:10);k++){
        const x=S.x[i]+(rnd()-.5)*.003,y=S.y[i],z=S.z[i];
        const sign=x<0?-1:1,temple=Math.abs(x)>.055;
        const reach=(.002+rnd()*.006)*(temple?1.8:1);
        const pts=[],nrm=[],sweep=sign*(.002+.007*rnd());
        for(let j=0;j<=5;j++){
          const t=j/5;
          pts.push(x+sweep*t,y-reach*t+.003*t*t,z+.002*Math.sin(t*Math.PI)+.001*t);
          nrm.push(x*7,.28,1);
        }
        strands.push({pts,nrm,len:reach+.005,rootCell:i,hw:.45+rnd()*.32,tint:1.1+rnd()*.7});
        babies++;
      }
    }
    for(let i=0;i<S.x.length;i++){
      if(!(i%128)&&performance.now()>deadline)yield;
      const k=3*S.tri[i],u=I[k],v=I[k+1],w=I[k+2];
      a.fromBufferAttribute(p,u);
      b.fromBufferAttribute(p,v).sub(a);
      d.fromBufferAttribute(p,w).sub(a).multiplyScalar(uv.getX(v)-uv.getX(u))
        .addScaledVector(b,uv.getX(u)-uv.getX(w));
      if(d.lengthSq()<1e-15)continue;
      d.normalize();
      n.set(S.nx[i],S.ny[i],S.nz[i]);
      const x=S.x[i],y=S.y[i],z=S.z[i],crown=y>centre.y+.045;
      if((crown||tied&&y>centre.y?d.z:d.y)>0)d.negate();
      side.crossVectors(n,d);
      // Limit the tangent excursion by local curvature and the style.
      // Braid cards often run across a plait, so long traces become spikes.
      const fine=S.a[i]<.75,loose=!braid&&!fine&&rnd()<(bob?.003:.009);
      const len=(.004+.008*rnd())*(braid?.36:loose?1.35:fine?.45:bob?.72:1);
      const lift=loose?.001+rnd()*.0018:braid?.00022:.00021+rnd()*.00047;
      const bend=(rnd()-.5)*(loose?.004:.00065),pts=[],nrm=[];
      for(let j=0;j<=4;j++){
        const t=j/4,h=Math.sin(Math.PI*t)*lift+(loose?.0008:-.001)*t*t;
        a.set(x,y,z).addScaledVector(d,t*len).addScaledVector(n,h).addScaledVector(side,bend*t*t);
        pts.push(a.x,a.y-(loose?.003:0)*t*t,a.z);
        nrm.push(n.x,n.y,n.z);
      }
      strands.push({pts,nrm,len,rootCell:k,hw:fine?.28:.48,tint:.98+rnd()*.45});
    }
    return {hair,strands,babies,inner:0,accent:true,Lmax:.05,cur:{amp:.000045,per:.026}};
  }
  function* hairPass(){
    const {hair}=cardMeshes();if(H.S.liveHair)return null;if(!hair||tier==='low'||H.S.hair.style==='none')return null;
    const A=alphaOf(hair.material.map);if(!A){return 'wait';}
    const rnd=mulberry((H.S.seed||1)*7919+13),j=headJoint(),centre=new V(j.x,j.y+.09,j.z),id=H.S.hair.style,Lmax=LEN[id]??1,N=COUNT(Lmax);
    if(noHair)return null;
    if(!strandsOn()||id.startsWith('elvs_'))return yield* accents(hair,A,rnd,centre);
    if(id==='ponytail01'&&H.S.hair.swept)return yield* sweptPass(hair,rnd);
    if(Lmax<.03)return buzzPass(hair,rnd,j,centre,N);
    const S=sampleShell(hair,tier==='cinematic'?11000:8000,rnd,centre,A),ns=S.x.length;if(ns<200)return null;
    const grid=new Grid(CELL);for(let i=0;i<ns;i++)grid.add(i,S.x[i],S.y[i],S.z[i]);
    if(performance.now()>deadline)yield;
    /* ---- growth field ---------------------------------------------------------------------------------------------------------------------------------
       Whorl near the back of the crown (hand and parting side come from the seed). Growth = away from the whorl along the scalp, twisted around it near its centre,
       plus a lateral push either side of the parting line over the top and front. Gravity is a second, separate direction per sample, blended in along the strand. */
    let top=-1e9;for(let i=0;i<ns;i++)if(S.y[i]>top)top=S.y[i];
    const hand=rnd()<.5?1:-1,wx=centre.x+hand*.006,wy=top,wz=centre.z-.028,partSide=rnd()<.5?-1:1,partX=centre.x+partSide*.03,partW=PARTED[id]||0;
    const fx=new Float32Array(ns),fy=new Float32Array(ns),fz=new Float32Array(ns),gx=new Float32Array(ns),gy=new Float32Array(ns),gz=new Float32Array(ns),outW=Lmax<.2?.7:.45;
    for(let i=0;i<ns;i++){if((i&511)===0&&performance.now()>deadline)yield;const nx=S.nx[i],ny=S.ny[i],nz=S.nz[i];
      let vx=S.x[i]-wx,vy=S.y[i]-wy,vz=S.z[i]-wz;const vl=Math.hypot(vx,vy,vz)||1e-6;let dn=vx*nx+vy*ny+vz*nz;
      let tx=vx-dn*nx,ty=vy-dn*ny,tz=vz-dn*nz,tl=Math.hypot(tx,ty,tz);if(tl<1e-5){tx=1;ty=0;tz=0;tl=1;}tx/=tl;ty/=tl;tz/=tl;
      /* twist about the normal, strongest at the whorl */
      const th=hand*1.15*Math.exp(-vl/.035),c=Math.cos(th),sn=Math.sin(th),kx=ny*tz-nz*ty,ky=nz*tx-nx*tz,kz=nx*ty-ny*tx;
      tx=tx*c+kx*sn;ty=ty*c+ky*sn;tz=tz*c+kz*sn;
      if(partW>0){const fw=ss(centre.z-.03,centre.z+.06,S.z[i])*ss(centre.y-.01,centre.y+.05,S.y[i]);tx+=Math.tanh((S.x[i]-partX)/.006)*partW*fw*1.3;}
      dn=tx*nx+ty*ny+tz*nz;tx-=dn*nx;ty-=dn*ny;tz-=dn*nz;tl=Math.hypot(tx,ty,tz)||1;fx[i]=tx/tl;fy[i]=ty/tl;fz[i]=tz/tl;
      /* gravity projected on the shell (radial fall-back where the shell faces up or down) */
      let rx=S.x[i]-centre.x,rz=S.z[i]-centre.z;const rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;
      let ax=rx*outW,ay=-1,az=rz*outW;dn=ax*nx+ay*ny+az*nz;ax-=dn*nx;ay-=dn*ny;az-=dn*nz;let al=Math.hypot(ax,ay,az);
      if(al<.35){const ox=S.x[i]-centre.x,oy=S.y[i]-centre.y+.02,oz=S.z[i]-centre.z,dd=ox*nx+oy*ny+oz*nz;ax=ox-dd*nx;ay=oy-dd*ny;az=oz-dd*nz;al=Math.hypot(ax,ay,az)||1;}
      gx[i]=ax/al;gy[i]=ay/al;gz[i]=az/al;}
    /* neighbourhood: weighted shell position / normal / growth / gravity, and how close the nearest sample is */
    const q={x:0,y:0,z:0,nx:0,ny:0,nz:0,fx:0,fy:0,fz:0,gx:0,gy:0,gz:0,d:1e9,w:0};
    const surf=(x,y,z,r)=>{q.x=q.y=q.z=q.nx=q.ny=q.nz=q.fx=q.fy=q.fz=q.gx=q.gy=q.gz=q.w=0;q.d=1e9;
      grid.each(x,y,z,r,i=>{const dx=S.x[i]-x,dy=S.y[i]-y,dz=S.z[i]-z,d2=dx*dx+dy*dy+dz*dz;if(d2>r*r)return;const d=Math.sqrt(d2);if(d<q.d)q.d=d;const w=(1-d/r)*(1-d/r)*S.a[i];
        q.x+=S.x[i]*w;q.y+=S.y[i]*w;q.z+=S.z[i]*w;q.nx+=S.nx[i]*w;q.ny+=S.ny[i]*w;q.nz+=S.nz[i]*w;q.fx+=fx[i]*w;q.fy+=fy[i]*w;q.fz+=fz[i]*w;q.gx+=gx[i]*w;q.gy+=gy[i]*w;q.gz+=gz[i]*w;q.w+=w;});
      if(q.w<1e-6)return false;const iw=1/q.w;q.x*=iw;q.y*=iw;q.z*=iw;const nl=Math.hypot(q.nx,q.ny,q.nz)||1;q.nx/=nl;q.ny/=nl;q.nz/=nl;
      const fl=Math.hypot(q.fx,q.fy,q.fz)||1;q.fx/=fl;q.fy/=fl;q.fz/=fl;const gl=Math.hypot(q.gx,q.gy,q.gz)||1;q.gx/=gl;q.gy/=gl;q.gz/=gl;return true;};
    /* root query: shell within 4 cm (normal hair), else within 8.5 cm ("standoff": a bob or ponytail stands well off the scalp at the back; the hair then grows out of the scalp to the shell) */
    let far=false;const rootSurf=(x,y,z,zw)=>{far=false;if(surf(x,y,z,RR)&&q.d<=.04&&(zw<=.8||q.w/W0>.3))return true;if(zw>.8&&surf(x,y,z,.09)&&q.d<.085){far=true;return true;}return false;};
    /* full coverage = median neighbourhood weight over a few samples, so density changes do not move the hairline */
    let W0=0;{const ws=[];for(let k=0;k<80;k++){const i=Math.floor(rnd()*ns);if(surf(S.x[i],S.y[i],S.z[i],RR))ws.push(q.w);}ws.sort((a,b)=>a-b);W0=ws[Math.floor(ws.length*.6)]||1;}
    /* scalp: body triangles near the shell, area-weighted; the local shell density gives a soft hairline */
    const bg=H.body.geometry,BP=bg.attributes.position.array,BN=bg.attributes.normal.array,BI=bg.index.array,cand=[],BZ=bg.attributes.skinZone&&bg.attributes.skinZone.array;let totA=0;const cum=[];
    const ok=new Map(),near=v=>{if(ok.has(v))return ok.get(v);const x=BP[v*3],y=BP[v*3+1],z=BP[v*3+2];let r=0;if(y>j.y+(Lmax>.1?-.05:.03)&&Math.abs(x)<.12&&rootSurf(x+BN[v*3]*.004,y+BN[v*3+1]*.004,z+BN[v*3+2]*.004,BZ?BZ[v*4+3]:0)&&(q.x-x)*BN[v*3]+(q.y-y)*BN[v*3+1]+(q.z-z)*BN[v*3+2]>-.004)r=far?1:Math.min(1,q.w/W0);
      if(r===0&&BZ&&BZ[v*4+3]>.8&&y>j.y+.02&&Math.abs(x)<.07)r=.5; /* scalp zone without shell: undercoat roots */
      ok.set(v,r);return r;};
    const e1=new V(),e2=new V(),pa=new V(),pb=new V(),pc=new V();
    if(performance.now()>deadline)yield;
    for(let t=0;t<BI.length;t+=3){if((t&4095)===0&&performance.now()>deadline)yield;const ra=near(BI[t]),rb=near(BI[t+1]),rc=near(BI[t+2]);if(ra+rb+rc<.15)continue;pa.fromArray(BP,BI[t]*3);pb.fromArray(BP,BI[t+1]*3);pc.fromArray(BP,BI[t+2]*3);
      const ar=e1.subVectors(pb,pa).cross(e2.subVectors(pc,pa)).length()*.5;totA+=ar;cum.push(totA);cand.push(t);}
    if(cand.length<8)return null;
    const strands=[];let guard=0,babies=0,inner=0,tufts=0;const ZA=bg.attributes.skinZone,WH={x:wx,y:wy,z:wz,hand};
    const pickTri=()=>{const r=rnd()*totA;let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]<r)lo=m+1;else hi=m;}return cand[lo];};
    const cur=CURL[id]||{amp:.001,per:.07},Wg=Math.max(0,Math.min(.95,(Lmax-.02)/.14)),fadeMin=id==='short03'?.22:Lmax<.1?.8:1;
    /* trace one strand from a root: growth near the root, gravity weighted in as the length grows */
    const trace=(bx,by,bz,nx,ny,nz,L,depth)=>{
      const pts=[bx,by,bz],nrm=[nx,ny,nz];
      let px=q.x+q.nx*depth,py=q.y+q.ny*depth,pz=q.z+q.nz*depth,dx=q.fx,dy=q.fy,dz=q.fz,len=Math.hypot(px-bx,py-by,pz-bz);
      pts.push(px,py,pz);nrm.push(q.nx,q.ny,q.nz);
      const step=Math.max(.004,Math.min(.014,L/7));let n=0;
      while(len<L&&n++<60){if(!surf(px,py,pz,SR)||q.d>.02)break;
        const wg=Wg*ss(.02,.45,len/L),mx=q.fx*(1-wg)+q.gx*wg,my=q.fy*(1-wg)+q.gy*wg,mz=q.fz*(1-wg)+q.gz*wg;
        dx=dx*.62+mx*.38;dy=dy*.62+my*.38;dz=dz*.62+mz*.38;const dl=Math.hypot(dx,dy,dz)||1;dx/=dl;dy/=dl;dz/=dl;
        let tx=px+dx*step,ty=py+dy*step,tz=pz+dz*step;if(!surf(tx,ty,tz,SR))break;
        tx+=(q.x+q.nx*depth-tx)*.5;ty+=(q.y+q.ny*depth-ty)*.5;tz+=(q.z+q.nz*depth-tz)*.5;
        len+=step;px=tx;py=ty;pz=tz;pts.push(px,py,pz);nrm.push(q.nx,q.ny,q.nz);}
      return pts.length<9?null:{pts,nrm,len};};
    while(strands.length<N&&guard++<N*3){
      if((guard&31)===0&&performance.now()>deadline)yield;
      const t=pickTri();let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}const w0=1-r1-r2,v0=BI[t],v1=BI[t+1],v2=BI[t+2];
      const bx=w0*BP[v0*3]+r1*BP[v1*3]+r2*BP[v2*3],by=w0*BP[v0*3+1]+r1*BP[v1*3+1]+r2*BP[v2*3+1],bz=w0*BP[v0*3+2]+r1*BP[v1*3+2]+r2*BP[v2*3+2];
      let nx=w0*BN[v0*3]+r1*BN[v1*3]+r2*BN[v2*3],ny=w0*BN[v0*3+1]+r1*BN[v1*3+1]+r2*BN[v2*3+1],nz=w0*BN[v0*3+2]+r1*BN[v1*3+2]+r2*BN[v2*3+2];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      const zwt=ZA?w0*ZA.array[v0*4+3]+r1*ZA.array[v1*4+3]+r2*ZA.array[v2*4+3]:0;
      if(!rootSurf(bx+nx*.004,by+ny*.004,bz+nz*.004,zwt)){
        /* no card shell here (a hole at the crown or back of the head): grow a short undercoat so the scalp never shows through */
        if(zwt>.8&&by>j.y+.02&&Math.abs(bx)<.07&&rnd()<.5){const t2=tuft(bx,by,bz,nx,ny,nz,.014+.014*rnd(),WH,.7,.45);t2.tint=.5;t2.inner=1;strands.push(t2);tufts++;}
        continue;}
      /* hairline: density falls off smoothly with the shell coverage (cov 1 = full head of hair); the thin edge keeps a few short, fine baby hairs */
      const cov=far?1:Math.min(1,q.w/W0),dens=ss(.04,.85,cov);if(rnd()>dens*dens+(cov<.45?.05:0))continue;
      const hl=1-ss(.3,.85,cov),baby=hl>.3,fade=fadeMin+(1-fadeMin)*ss(centre.y+.01,centre.y+.085,by);
      const L=baby?.003+.004*rnd()+.004*(1-hl):Lmax*(.82+.3*rnd())*fade,depth=-.0012+.0045*rnd();
      const root=Math.floor(bx/.025)*73856093^Math.floor(by/.025)*19349663^Math.floor(bz/.025)*83492791,sv={x:q.x,y:q.y,z:q.z,nx:q.nx,ny:q.ny,nz:q.nz,fx:q.fx,fy:q.fy,fz:q.fz,gx:q.gx,gy:q.gy,gz:q.gz};
      let a=trace(bx,by,bz,nx,ny,nz,L,depth);
      /* the shell ended right at the root (cowlick hole, crown): a short undercoat hair instead of a bald spot */
      if(!a||(a.len<.3*L&&zwt>.8&&Lmax>.05)){if(zwt>.8&&by>j.y+.02&&Math.abs(bx)<.07){const t2=tuft(bx,by,bz,nx,ny,nz,.014+.014*rnd(),WH,.7,.45);t2.tint=.5;t2.inner=1;strands.push(t2);tufts++;}continue;}a.rootCell=root;a.hw=baby?.5+.3*rnd():1;a.tint=baby?.92:1;a.inner=0;strands.push(a);if(baby)babies++;
      /* inner layer: shorter, darker, closer to the scalp, so the scalp is always covered from a distance */
      if(!baby&&rnd()<.4){Object.assign(q,sv);q.d=0;const b2=trace(bx,by,bz,nx,ny,nz,L*(.5+.2*rnd()),-.0025+.0015*rnd());if(b2){b2.rootCell=root;b2.hw=1;b2.tint=.5;b2.inner=1;strands.push(b2);inner++;}}
    }
    return {strands,hair,centre,Lmax,cur,babies,inner,tufts};
  }

  /* resample, add waves, build one camera-facing ribbon per strand (position = centre line; the vertex shader builds the width from shw = side, half-width) */
  function* buildMesh(list,opts){
    const rnd=mulberry((H.S.seed||1)*104729+opts.salt),Hn=new V();
    const baseCol=new THREE.Color(opts.color),hsl={};baseCol.getHSL(hsl);
    let nv=0,ni=0;const prep=[];
    for(const s of list){let S=Math.max(3,Math.min(opts.maxS,Math.round(s.len/opts.seg)+1));if(s.pts.length/3<=3)S=Math.min(S,opts.maxS);prep.push(S);nv+=S*2;ni+=(S-1)*6;}
    const pos=new Float32Array(nv*3),nor=new Int8Array(nv*3),tan=new Int8Array(nv*3),col=new Uint8Array(nv*3),shw=new Float32Array(nv*2),sk=new Uint8Array(nv*4),sw=new Uint8Array(nv*4),idx=new Uint32Array(ni);
    const q8=v=>Math.max(-127,Math.min(127,Math.round(v*127)));
    /* skin comes from the nearest card vertex */
    const cg=opts.mesh.geometry,CP=cg.attributes.position.array,CI=(opts.mesh.userData.hairLiveOrig||{index:cg.attributes.skinIndex}).index.array,CW=(opts.mesh.userData.hairLiveOrig||{weight:cg.attributes.skinWeight}).weight.array,vg=new Grid(.03);for(let i=0;i<CP.length/3;i++)vg.add(i,CP[i*3],CP[i*3+1],CP[i*3+2]);
    if(performance.now()>deadline)yield;
    const hb=headBone();
    const nearestSkin=(x,y,z)=>{let best=-1,bd=1e9;for(const r of [.03,.06]){vg.each(x,y,z,r,i=>{const d=(CP[i*3]-x)**2+(CP[i*3+1]-y)**2+(CP[i*3+2]-z)**2;if(d<bd){bd=d;best=i;}});if(best>=0)break;}return best;};
    if(performance.now()>deadline)yield;
    let vo=0,io=0,tris=0,maxHalf=0;const T=new V(),Nn=new V(),B=new V(),Bb=new V();
    for(let si=0;si<list.length;si++){const s=list[si];
      if((si&31)===0&&performance.now()>deadline)yield;
      const S=prep[si],np=s.pts.length/3,cum=[0];for(let i=1;i<np;i++)cum.push(cum[i-1]+Math.hypot(s.pts[i*3]-s.pts[i*3-3],s.pts[i*3+1]-s.pts[i*3-2],s.pts[i*3+2]-s.pts[i*3-1]));
      const tot=cum[np-1]||1e-6,R=[],Nr=[];let k=1;
      for(let i=0;i<S;i++){const d=tot*i/(S-1);while(k<np-1&&cum[k]<d)k++;const a=Math.max(0,k-1),f=(d-cum[a])/Math.max(1e-9,cum[k]-cum[a]);
        R.push([s.pts[a*3]+(s.pts[k*3]-s.pts[a*3])*f,s.pts[a*3+1]+(s.pts[k*3+1]-s.pts[a*3+1])*f,s.pts[a*3+2]+(s.pts[k*3+2]-s.pts[a*3+2])*f]);
        Nr.push([s.nrm[a*3]+(s.nrm[k*3]-s.nrm[a*3])*f,s.nrm[a*3+1]+(s.nrm[k*3+1]-s.nrm[a*3+1])*f,s.nrm[a*3+2]+(s.nrm[k*3+2]-s.nrm[a*3+2])*f]);}
      /* tangents of the traced curve, then waves / coils / clumps in the plane across it */
      let tg=R.map((p,i)=>{const a=R[Math.max(0,i-1)],b=R[Math.min(S-1,i+1)];T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();return [T.x,T.y,T.z];});
      const cl=opts.curl,ph1=rnd()*6.28,ph2=rnd()*6.28,fq=.8+rnd()*.8,cellR=mulberry(s.rootCell>>>0),cph=cellR()*6.28,camp=cellR()*opts.clump,amp=cl.amp*(.6+rnd()*.8);
      const coil=cl.amp>.004,per=cl.per*(.8+rnd()*.4),psi=rnd()*Math.PI;
      for(let i=0;i<S;i++){const u=i/(S-1),f=Math.min(1,u*5);T.set(...tg[i]);Nn.set(...Nr[i]);B.crossVectors(T,Nn);if(B.lengthSq()<1e-8)B.set(0,0,1).cross(T);B.normalize();Bb.crossVectors(T,B).normalize();
        let o1,o2;if(coil){const th=tot*u/per*6.283+ph1;o1=Math.cos(th)*amp;o2=Math.sin(th)*amp;}else{o1=Math.sin((u*fq*tot/Math.max(per*1.2,.04)+ph1/6.28)*6.283)*amp+Math.sin(u*tot*30+cph)*camp*.5;o2=Math.sin((u*fq*1.37*tot/Math.max(per*1.2,.04)+ph2/6.28)*6.283)*amp*.6;}
        const lift=opts.lift?opts.lift*u:0;
        R[i][0]+=(B.x*o1+Bb.x*o2+Nn.x*lift)*f;R[i][1]+=(B.y*o1+Bb.y*o2+Nn.y*lift)*f;R[i][2]+=(B.z*o1+Bb.z*o2+Nn.z*lift)*f;}
      tg=R.map((p,i)=>{const a=R[Math.max(0,i-1)],b=R[Math.min(S-1,i+1)];T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();return [T.x,T.y,T.z];});
      /* colour: root darker, tip a little lighter, per strand value, a few sun-lit light strands; inner strands darker (hair interior) */
      const val=1+(rnd()-.5)*.28,streak=!s.inner&&rnd()<.09?1.32:1,hueJ=(rnd()-.5)*.012,lc=new THREE.Color().setHSL((hsl.h+hueJ+1)%1,Math.min(1,hsl.s*.78*(streak>1?.85:1)),Math.min(.95,hsl.l*.62*val*streak*(s.tint||1)));
      const wr=opts.width*(.8+rnd()*.4)*(s.hw||1);
      const near=nearestSkin(R[1][0],R[1][1],R[1][2]);
      for(let i=0;i<S;i++){const u=i/(S-1),T0=tg[i],N0=Nr[i],nl=Math.hypot(N0[0],N0[1],N0[2])||1;
        const sc=opts.rootSkin?-1:nearestSkin(R[i][0],R[i][1],R[i][2]),src=sc>=0?sc:near; /* brows: one skin per hair (root), so a hair never stretches between two bones */
        /* taper: full width over the first 60%, then to a fine tip */
        const half=wr*(opts.rootSkin?1:.38+.62*ss(0,.18,u))*(u<.6?1-.25*u:Math.max(opts.tip,.85*(1-Math.pow((u-.6)/.4,1.25)))),tint=(.5+.5*Math.min(1,u*3.5))*(1+.1*u);maxHalf=Math.max(maxHalf,half);
        for(let sd=0;sd<2;sd++){const v=vo+i*2+sd,o=v*3;
          pos[o]=R[i][0];pos[o+1]=R[i][1];pos[o+2]=R[i][2];nor[o]=q8(N0[0]/nl);nor[o+1]=q8(N0[1]/nl);nor[o+2]=q8(N0[2]/nl);tan[o]=q8(T0[0]);tan[o+1]=q8(T0[1]);tan[o+2]=q8(T0[2]);
          col[o]=Math.min(255,Math.round(Math.sqrt(Math.min(1,lc.r*tint))*255));col[o+1]=Math.min(255,Math.round(Math.sqrt(Math.min(1,lc.g*tint))*255));col[o+2]=Math.min(255,Math.round(Math.sqrt(Math.min(1,lc.b*tint))*255));
          shw[v*2]=sd?1:-1;shw[v*2+1]=half;
          if(src>=0&&!opts.headOnly){for(let q2=0;q2<4;q2++){sk[v*4+q2]=CI[src*4+q2];sw[v*4+q2]=Math.round(CW[src*4+q2]*255);}}else{sk[v*4]=hb;sw[v*4]=255;}}}
      for(let i=0;i<S-1;i++){const a=vo+i*2,b2=vo+(i+1)*2;idx[io++]=a;idx[io++]=a+1;idx[io++]=b2;idx[io++]=a+1;idx[io++]=b2+1;idx[io++]=b2;tris+=2;}
      vo+=S*2;
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3,true));g.setAttribute('stan',new THREE.BufferAttribute(tan,3,true));g.setAttribute('color',new THREE.BufferAttribute(col,3,true));
    g.setAttribute('shw',new THREE.BufferAttribute(shw,2));g.setAttribute('skinIndex',new THREE.BufferAttribute(sk,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));g.setIndex(new THREE.BufferAttribute(idx,1));
    const m=new THREE.SkinnedMesh(g,material(opts.covK));m.name=opts.name;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;m.bind(H.skeleton,new THREE.Matrix4());
    m.onBeforeRender=r=>{r.getDrawingBufferSize(DB);VH.value=DB.y;};
    return {m,tris,maxHalf};
  }
  const DB=new THREE.Vector2();

  /* brows: 400-600 hairs per brow, each a 4-point curved, tapered hair 5-9 mm long and .06-.1 mm wide. Three direction zones along the brow (inner: up, arch: up and out,
     tail: down and out), density falling off toward the edges of the brow shape. Roots come from the opaque part of the brow card. */
  function browPass(){
    const {brows}=cardMeshes();if(!brows||tier==='low'||!strandsOn())return null;const A=alphaOf(brows.material.map);if(!A)return 'wait';
    const rnd=mulberry((H.S.seed||1)*31+5),j=headJoint(),centre=new V(j.x,j.y+.09,j.z),list=[],per=[0,0],want=tier==='cinematic'?560:500;
    const key=(t,k)=>{for(let i=1;i<k.length;i++)if(t<=k[i][0]){const a=k[i-1],b=k[i],f=ss(0,1,(t-a[0])/(b[0]-a[0]));return a[1]+(b[1]-a[1])*f;}return k[k.length-1][1];};
    const ANG=[[0,52],[.25,28],[.5,8],[.75,-12],[1,-30]]; /* degrees, measured from horizontal-outward: inner hairs stand up, the arch sweeps up and out, the tail turns down and out */
    for(const side of [-1,1]){
      let cand=[],cnt=9000;
      for(let tries=0;tries<4&&cand.length<want*1.25;tries++,cnt*=1.8){
        const S=sampleShell(brows,cnt,rnd,centre,A);cand=[];let mn=1e9,mx=-1e9;
        for(let i=0;i<S.x.length;i++)if(Math.sign(S.x[i]||1)===side){const ax=Math.abs(S.x[i]);mn=Math.min(mn,ax);mx=Math.max(mx,ax);}
        /* authored brow shape: the card gives the position and arch (a centre line per bin along the brow); the width profile is ours: a soft, feathered inner edge, a full body,
           a distinct arch and a tapered tail, so the brow reads as a brow and not as the card's block */
        const NB=24,ys=Array.from({length:NB},()=>[]),bin=t=>Math.max(0,Math.min(NB-1,Math.floor(t*NB)));
        for(let i=0;i<S.x.length;i++){if(Math.sign(S.x[i]||1)!==side||S.a[i]<.5)continue;ys[bin((Math.abs(S.x[i])-mn)/Math.max(1e-6,mx-mn))].push(S.y[i]);}
        const dense=a=>{a.sort((x,y)=>x-y);let bi=0,bn=0,j=0;for(let i=0;i<a.length;i++){while(a[i]-a[j]>.0085)j++;if(i-j+1>bn){bn=i-j+1;bi=j;}}return a.slice(bi,bi+bn);}; /* the densest 8.5 mm band: a card with a second patch above the brow must not pull the brow apart */
        const pc=(a,q)=>{if(!a.length)return NaN;a=dense(a);return a[Math.min(a.length-1,Math.floor(q*a.length))];};
        const lo=Float32Array.from(ys,a=>pc(a,.07)),hi=Float32Array.from(ys,a=>pc(a,.93)); /* percentiles, not min and max: a few stray samples must not stretch the brow */
        const smooth=a=>{const o=Float32Array.from(a);for(let b=0;b<NB;b++){let t=0,n=0;for(let k=-2;k<=2;k++){const v=a[b+k];if(v!==undefined&&!isNaN(v)){t+=v;n++;}}o[b]=n?t/n:a[b];}return o;};
        const mid=smooth(Float32Array.from(lo,(v,b)=>(v+hi[b])/2)),hh=smooth(Float32Array.from(lo,(v,b)=>(hi[b]-v)/2));
        for(let i=0;i<S.x.length;i++){if(Math.sign(S.x[i]||1)!==side)continue;const t=(Math.abs(S.x[i])-mn)/Math.max(1e-6,mx-mn),b=bin(t);if(!(hh[b]>0))continue;
          const prof=Math.min(.92,Math.max(.12,ss(0,.2,t)*(.6+.4*ss(.12,.3,t))*(1-.8*ss(.5,1,t))));
          const dy=Math.abs(S.y[i]-mid[b])/(hh[b]*prof+1e-6);
          if(dy>1.05||rnd()>Math.pow(S.a[i],1.4)*(1-ss(.55,1.05,dy))*(.45+.55*ss(0,.1,t)))continue;cand.push({i,t,S});}
      }
      /* trim to the target count (random subset) */
      while(cand.length>want){const k=Math.floor(rnd()*cand.length);cand[k]=cand[cand.length-1];cand.pop();}
      for(const {i,t,S} of cand){
        const nn=new V(S.nx[i],S.ny[i],S.nz[i]),len=(.0048+.0032*Math.min(1,rnd()*rnd()*1.4+.3*rnd()))*(1-.3*ss(.7,1,t))*(1-.25*Math.max(0,Math.sin(Math.max(-1,Math.min(1,(key(t,ANG))*Math.PI/180))))),phi0=(key(t,ANG)+(rnd()-.5)*15)*Math.PI/180,kap=(.16+.2*rnd())*(phi0>0?1:.7); /* shorter, tighter hairs following the region direction: no long stray strokes */
        const pts=[],nrm=[],root=new V(S.x[i]-nn.x*.0003,S.y[i]-nn.y*.0003,S.z[i]-nn.z*.0003);let c=root.clone(),phi=phi0;
        for(let k=0;k<4;k++){pts.push(c.x,c.y,c.z);nrm.push(nn.x,nn.y,nn.z);
          let d=new V(side*Math.cos(phi),Math.sin(phi),0);d.sub(nn.clone().multiplyScalar(d.dot(nn))).normalize();
          c=c.clone().addScaledVector(d,len/3).addScaledVector(nn,.00032*(k===0?1:.8));phi-=kap;}
        list.push({pts,nrm,len,rootCell:i,hw:1,tint:1,inner:0});per[side<0?0:1]++;}
    }
    return {strands:list,brows,per};
  }

  function clear(){for(const k of ['hairMesh','browMesh']){const m=k==='hairMesh'?hairMesh:browMesh;if(m){m.parent&&m.parent.remove(m);m.geometry.dispose();}}hairMesh=browMesh=null;
    hidden.forEach(c=>{c.visible=true;if(c.userData.ulOrig){c.material=c.userData.ulOrig;c.userData.ulOrig=null;}});hidden=[];stats={strands:0,tris:0,ms:0,brows:0,maxSliceMs:0};if(H.scalpDark)H.scalpDark(.45);}
  /* run a generator in slices; a newer build() bumps the token, and a stale run stops at its next slice and its result is dropped */
  let token=0;
  const MC=typeof MessageChannel!=='undefined'?new MessageChannel():null,waiters=[];if(MC)MC.port1.onmessage=()=>{const w=waiters.shift();w&&w();};
  const slice=()=>new Promise(r=>{if(MC){waiters.push(r);MC.port2.postMessage(0);}else setTimeout(r,0);}); /* no 4 ms timer clamp, and the browser still gets to run input and rendering between slices */
  async function drive(gen,tok){for(;;){const t=performance.now();deadline=t+BUDGET;const n=gen.next();stats.maxSliceMs=Math.max(stats.maxSliceMs||0,Math.round(performance.now()-t));if(n.done)return n.value;if(tok!==token)return undefined;await slice();if(tok!==token)return undefined;}}
  async function build(){
    const tok=++token,t0=performance.now();clear();
    if(tier==='low'){bump();return;}
    const tp=performance.now();let hp,bp;
    try{hp=await drive(hairPass(),tok);if(tok!==token)return;bp=await drive((function*(){return browPass();})(),tok);if(tok!==token)return;}finally{deadline=1e18;}
    stats.passMs=Math.round(performance.now()-tp);
    if(hp==='wait'||bp==='wait'){if(tries++<40)timer=setTimeout(build,300);return;}tries=0;
    if(hp&&hp.strands.length>100){const col=(H.S.hair.color&&H.S.hair.color!=='#ffffff')?H.S.hair.color:'#3b2417';
      const tm=performance.now();const r=await drive(buildMesh(hp.strands,{mesh:hp.hair,color:col,width:hp.swept?.00014:.00015,tip:.09,seg:hp.accent?.004:hp.swept?.024:hp.Lmax<.2?.016:.05,maxS:hp.swept?18:hp.Lmax<.03?3:hp.Lmax<.2?8:10,curl:hp.cur,clump:hp.accent?0:.0028,salt:1,name:'StrandHair',covK:hp.accent?1.05:1.3}),tok);if(tok!==token||!r){deadline=1e18;return;}
      stats.meshMs=Math.round(performance.now()-tm);hairMesh=r.m;H.root.add(hairMesh);if(!hp.accent)underlay(hp.hair);stats.strands=hp.strands.length;stats.tris+=r.tris;stats.babies=hp.babies;stats.inner=hp.inner;stats.tufts=hp.tufts||0;stats.maxWidthMm=+(r.maxHalf*2000).toFixed(3);
      if(!hp.accent&&H.portrait&&H.scalpDark)H.scalpDark(.3);}
    if(bp&&bp.strands.length>50){const col=H.S.brows.color&&H.S.brows.color!=='#ffffff'?H.S.brows.color:'#3b2417';
      const r=await drive(buildMesh(bp.strands,{mesh:bp.brows,color:col,width:.00004,tip:.25,seg:.002,maxS:4,curl:{amp:.00004,per:.02},clump:.0001,salt:2,name:'StrandBrows',covK:2.4,rootSkin:true,headOnly:true /* brows ride the head bone only: hairs bound to the face bones were displaced from their roots (a floating clump above the arch) */}),tok);if(tok!==token||!r){deadline=1e18;return;}
      browMesh=r.m;H.root.add(browMesh);bp.brows.visible=false;hidden.push(bp.brows);stats.brows=bp.strands.length;stats.browsPerSide=bp.per.slice();stats.browMaxWidthMm=+(r.maxHalf*2000).toFixed(3);stats.tris+=r.tris;}
    deadline=1e18;stats.ms=Math.round(performance.now()-t0);bump();
  }
  const later=(ms=450)=>{clearTimeout(timer);token++;tries=0;timer=setTimeout(()=>{build().catch(e=>{console.error('strand hair',e);clear();});},ms);}; /* token++: an edit cancels a build in flight at its next slice; only the latest edit builds */
  return {
    get stats(){return stats;},get mode(){return mode;},get tier(){return tier;},get hair(){return hairMesh;},get brows(){return browMesh;},
    get active(){return strandsOn();},setMode(m){mode=m==='cards'?'cards':'strands';localStorage.setItem('n0.hairmode2',mode);later(30);},
    setTier(t){tier=String(t).toLowerCase();later(30);},
    /* true while another renderer draws the scalp hair: only brows are built here */
    skipHair(v){if(v===noHair)return;noHair=v;later(30);},
    /* hooks: hairstyle or body rebuilt */
    onOutfit(){if(strandsOn()&&tier!=='low'){const c=cardMeshes();{if(c.hair&&c.hair.visible&&!H.S.liveHair&&!H.S.hair.style.startsWith('elvs_'))underlay(c.hair);if(c.brows&&c.brows.visible){c.brows.visible=false;hidden.push(c.brows);}}}later(160);},onBody(){later(600);},
    /* the cards must not come back for a moment after an outfit rebuild: hide them as soon as the hook fires */
    refresh(){later(30);},
    /* GLB export and Core hand-off use the cards (strands are a viewport look): run fn with cards visible and strands hidden */
    async asCards(fn){const keep=[hairMesh,browMesh].map(m=>m&&m.visible);[hairMesh,browMesh].forEach(m=>m&&(m.visible=false));const ul=hidden.filter(c=>c.userData.ulOrig).map(c=>[c,c.material]);hidden.forEach(c=>{c.visible=true;if(c.userData.ulOrig)c.material=c.userData.ulOrig;});
      try{return await fn();}finally{ul.forEach(([c,m])=>{c.material=m;});hidden.forEach(c=>{c.visible=!!c.userData.ulOrig;});[hairMesh,browMesh].forEach((m,i)=>m&&(m.visible=keep[i]));}},
    hideCards(){hidden.forEach(c=>{c.visible=c.userData.ulOrig?true:false;});},
    dispose(){clearTimeout(timer);token++;clear();}
  };
}
