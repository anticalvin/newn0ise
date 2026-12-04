/* Portrait look for the Character editor: procedural, licence-free, scale-aware skin detail, a restrained subsurface approximation, and eyes with a wet cornea.
   Nothing here is downloaded and nothing is a second avatar system: it only changes how the existing body and eye materials are lit (human.js calls into it).
   Everything can be switched off (H.setPortraitLook(false)) so the old look is one click away for side-by-side comparison. See docs/FACE_SCULPT.md. */

const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

/* A tileable height field: pores (periodic Worley dips), fine value-noise grain and a few soft directional creases. 512 px tile = TILE_M metres of skin. */
export const TILE_M=.045;
export function skinDetailMaps(THREE,N=512){
  const r=mulberry(7),G=[];const cells=26;
  for(let y=0;y<cells;y++)for(let x=0;x<cells;x++)G.push([x+.2+.6*r(),y+.2+.6*r()]);
  const wrap=(v,n)=>((v%n)+n)%n;
  const h=new Float32Array(N*N);
  /* periodic value noise */
  const lat=(n,seed)=>{const q=mulberry(seed),a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=q();return a;};
  const L1=lat(64,11),L2=lat(128,23),L3=lat(256,31);
  const vn=(L,n,u,v)=>{const x=u*n,y=v*n,x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const a=L[wrap(y0,n)*n+wrap(x0,n)],b=L[wrap(y0,n)*n+wrap(x0+1,n)],c=L[wrap(y0+1,n)*n+wrap(x0,n)],d=L[wrap(y0+1,n)*n+wrap(x0+1,n)];return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N;let f1=9;const cx=Math.floor(u*cells),cy=Math.floor(v*cells);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const gx=wrap(cx+i,cells),gy=wrap(cy+j,cells),p=G[gy*cells+gx];let px=p[0]+(cx+i-gx),py=p[1]+(cy+j-gy);const dx=u*cells-px,dy=v*cells-py,d=Math.sqrt(dx*dx+dy*dy);if(d<f1)f1=d;}
    const pore=Math.max(0,1-f1/.22);               /* soft pits */
    const cell=Math.min(1,f1/.62);                 /* low ridges between pores */
    const grain=vn(L2,128,u,v)*.5+vn(L3,256,u,v)*.35;
    const crease=Math.abs(vn(L1,64,u*1.0,v*0.35)-.5)*2;   /* long soft lines */
    h[y*N+x]=-pore*pore*1.0+cell*.28+grain*.22-crease*.10;
  }
  const nrm=new Uint8ClampedArray(N*N*4),rgh=new Uint8ClampedArray(N*N*4),S=3.2;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const a=h[y*N+wrap(x-1,N)],b=h[y*N+wrap(x+1,N)],c=h[wrap(y-1,N)*N+x],d=h[wrap(y+1,N)*N+x];
    let nx=(a-b)*S,ny=(c-d)*S,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    const o=(y*N+x)*4;nrm[o]=(nx*.5+.5)*255;nrm[o+1]=(ny*.5+.5)*255;nrm[o+2]=(nz*.5+.5)*255;nrm[o+3]=255;
    /* pores and creases hold oil differently: slightly glossier on the ridges, rougher in pits; mean stays near 0.9 so the material roughness is what you set */
    const g=Math.max(.62,Math.min(1.05,.92+h[y*N+x]*.16));rgh[o]=rgh[o+1]=rgh[o+2]=g*255;rgh[o+3]=255;
  }
  const mk=(data,name)=>{const cv=document.createElement('canvas');cv.width=cv.height=N;cv.getContext('2d').putImageData(new ImageData(data,N,N),0,0);
    const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.name=name;return t;};
  return {normal:mk(nrm,'skin-detail-normal'),rough:mk(rgh,'skin-detail-roughness')};
}

/* Metres of skin per UV unit around the face, measured on the live mesh, so the detail tile keeps a real-world size (TILE_M) on every body. */
export function faceMetresPerUV(geo,eyeY){
  const P=geo.attributes.position.array,U=geo.attributes.uv.array,I=geo.index.array;let s=0,n=0;
  for(let t=0;t<I.length&&n<4000;t+=3){const a=I[t],b=I[t+1];const y=P[a*3+1];if(y<eyeY-.12||y>eyeY+.1||Math.abs(P[a*3])>.1||P[a*3+2]<-.02)continue;
    const dw=Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]),du=Math.hypot(U[a*2]-U[b*2],U[a*2+1]-U[b*2+1]);if(du>1e-6&&dw>1e-5){s+=dw/du;n++;}}
  return n>30?s/n:1.6;
}

/* Subsurface approximation: wrap the diffuse term past the terminator and tint the wrapped part toward red, scaled by the skin's own colour so dark skin
   scatters less visibly than pale skin. One uniform (uSss) turns it off; it never touches specular. */
export function patchSkinShader(THREE,mat,uniforms){
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uSss=uniforms.uSss;
    const chunk=THREE.ShaderChunk.lights_physical_pars_fragment.replace('void RE_Direct_Physical(','uniform float uSss;\nvoid RE_Direct_Physical(').replace('reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
      `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	{ float wrapW = uSss * 0.5; float rawNL = dot( geometryNormal, directLight.direction );
	  float wrapNL = saturate( ( rawNL + wrapW ) / ( 1.0 + wrapW ) ); float scat = max( wrapNL - dotNL, 0.0 );
	  vec3 sc = material.diffuseContribution * vec3( 1.35, 0.5, 0.34 );
	  reflectedLight.directDiffuse += directLight.color * scat * BRDF_Lambert( sc ) * uSss * ( 1.0 - F ); }`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_pars_fragment>',chunk);
  };
  mat.customProgramCacheKey=()=>'n0skin-sss1';
}

/* The eye: iris fibres, collarette, limbal ring, veined sclera and a soft shadow under the upper lid, painted into the front of the existing eye texture.
   No highlight is baked in: the catchlight comes from the wet cornea shell, so it stays put in the world when the eye turns. */
export function paintEye(g,W,Hh,col,iris=1,pupil=.36){
  const k=W/256,rnd=mulberry(3),cx=64*k,cy=64*k,R=24*k*Math.max(.6,Math.min(1.4,iris)),pu=Math.max(.15,Math.min(.6,pupil));
  g.fillStyle='#d6cdc3';g.fillRect(0,0,W,Hh);
  /* sclera: warmer and a little darker toward the rear and the corners, a few fine vessels */
  const sg=g.createRadialGradient(cx,cy,R,cx,cy,R*4.2);sg.addColorStop(0,'rgba(255,250,244,.0)');sg.addColorStop(.55,'rgba(205,160,150,.16)');sg.addColorStop(1,'rgba(150,100,95,.34)');g.fillStyle=sg;g.fillRect(0,0,W,Hh);
  g.lineCap='round';for(let i=0;i<26;i++){const a=rnd()*6.283,r0=R*(1.9+rnd()*.5),r1=r0+R*(.8+rnd()*1.4);g.strokeStyle='rgba(170,60,55,'+(.05+rnd()*.08).toFixed(3)+')';g.lineWidth=.5*k+rnd()*.4*k;g.beginPath();
    g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.quadraticCurveTo(cx+Math.cos(a+.25)*(r0+r1)/2,cy+Math.sin(a+.25)*(r0+r1)/2,cx+Math.cos(a+.1)*r1,cy+Math.sin(a+.1)*r1);g.stroke();}
  /* iris base: a darker rim, a lighter mid ring, the chosen colour toward the pupil */
  const base=g.createRadialGradient(cx,cy,R*pu*.9,cx,cy,R);base.addColorStop(0,'#020202');base.addColorStop(.06,col);base.addColorStop(.55,col);base.addColorStop(.92,'#1a1410');base.addColorStop(1,'rgba(20,16,12,0)');
  g.fillStyle=base;g.beginPath();g.arc(cx,cy,R*1.02,0,7);g.fill();
  /* fibres: radial strokes, light and dark */
  g.save();g.beginPath();g.arc(cx,cy,R*.985,0,7);g.clip();
  for(let i=0;i<260;i++){const a=rnd()*6.283,r0=R*(pu*.85+rnd()*.12),r1=R*(.55+rnd()*.42);const light=rnd()>.45;g.strokeStyle=light?'rgba(255,255,255,'+(.05+rnd()*.12).toFixed(3)+')':'rgba(0,0,0,'+(.10+rnd()*.2).toFixed(3)+')';g.lineWidth=(.5+rnd()*1.1)*k*.7;g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a+(rnd()-.5)*.12)*r1,cy+Math.sin(a+(rnd()-.5)*.12)*r1);g.stroke();}
  const col2=g.createRadialGradient(cx,cy,R*pu,cx,cy,R*.62);col2.addColorStop(0,'rgba(255,230,190,.0)');col2.addColorStop(.6,'rgba(255,225,185,.16)');col2.addColorStop(1,'rgba(255,225,185,0)');g.fillStyle=col2;g.fillRect(0,0,W,Hh);
  g.restore();
  /* limbal ring and pupil */
  const lr=g.createRadialGradient(cx,cy,R*.78,cx,cy,R*1.03);lr.addColorStop(0,'rgba(8,6,5,0)');lr.addColorStop(.7,'rgba(8,6,5,.7)');lr.addColorStop(1,'rgba(8,6,5,.0)');g.fillStyle=lr;g.beginPath();g.arc(cx,cy,R*1.05,0,7);g.fill();
  g.fillStyle='#010101';g.beginPath();g.arc(cx,cy,R*pu*.92,0,7);g.fill();
  /* soft occlusion under the upper lid and above the lower lid (v runs down the texture) */
  const up=g.createLinearGradient(0,cy-R*2.6,0,cy-R*.95);up.addColorStop(0,'rgba(20,10,8,.62)');up.addColorStop(.55,'rgba(20,10,8,.22)');up.addColorStop(1,'rgba(20,10,8,0)');g.fillStyle=up;g.fillRect(0,cy-R*2.8,W,R*1.85);
  const lo=g.createLinearGradient(0,cy+R*1.2,0,cy+R*2.4);lo.addColorStop(0,'rgba(20,10,8,0)');lo.addColorStop(1,'rgba(20,10,8,.3)');g.fillStyle=lo;g.fillRect(0,cy+R*1.2,W,R*1.3);
}
/* wet cornea: black, additive, glossy. It adds only reflections (key light, softbox, environment), so the catchlight is physically placed and moves with the light, not the eye */
export function corneaMaterial(THREE){return new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.03,metalness:0,specularIntensity:1,envMapIntensity:1.6,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});}
