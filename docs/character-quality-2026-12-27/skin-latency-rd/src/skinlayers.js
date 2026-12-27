/* Skin layers: everything painted on the body is evaluated in 3D (eye-distance head coordinates, bone frames) and baked into the skin's UV texture and roughness map.
   Our own code. Why 3D first: a freckle, a scar, a tattoo or a lip colour belongs to a place on the body, not to a pixel of one particular UV atlas, so it keeps its
   place when the body is reshaped, the base texture changes or the resolution changes.
   Bake: texel -> triangle map (once per body shape) -> for every texel of the body shader chain (tone fit, mottling, freckles, moles, veins, body hair, wrinkles, scars,
   blemishes, makeup, nails, tattoos) -> dilate across UV seams -> canvas texture (sRGB) plus a roughness map (green channel; lips and makeup are glossier, the T-zone oilier).
   The chain only runs the layers that are switched on. 1024 px (High) or 2048 px (Cinematic), chunked so the editor stays responsive.
   Tattoos: placement presets (chest, back, ribs, shoulders, arms, hands, thighs, calves, neck, cheek, full torso and full limbs), planar or cylindrical wrap, rotation, scale,
   opacity, colour, mirror, built-in designs drawn here, text, or a local image (resized to 256 px, ink mask from luminance or full colour).
   Limits: tattoos are colour only (no skin relief), no UV-space painting, veins and wrinkles are procedural line fields (not scanned), body hair is albedo shading (real
   fur cards are not generated for the body). */
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const h3=(x,y,z)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
function n3(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);
  const a=lerp(lerp(h3(ix,iy,iz),h3(ix+1,iy,iz),u),lerp(h3(ix,iy+1,iz),h3(ix+1,iy+1,iz),u),v),b=lerp(lerp(h3(ix,iy,iz+1),h3(ix+1,iy,iz+1),u),lerp(h3(ix,iy+1,iz+1),h3(ix+1,iy+1,iz+1),u),v);return lerp(a,b,w);}
import {hairlineAt,STYLE_BY_ID,BEARD_BY_ID,faceDensityAt} from './hairgen.js';
import {lipWeights,lipMask} from './hx/lip-mask.js';

/* separable box blur on an RGBA byte image (RGB only), running sums, edge clamped; r in texels, a few passes approximate a gaussian */
function boxBlur(src,N,r,passes=2){const a=new Float32Array(N*N*3),b=new Float32Array(N*N*3);for(let i=0,j=0;i<N*N;i++,j+=3){a[j]=src[i*4];a[j+1]=src[i*4+1];a[j+2]=src[i*4+2];}
  const w=2*r+1;
  for(let p=0;p<passes;p++){
    for(let y=0;y<N;y++){const o=y*N*3;for(let c=0;c<3;c++){let s=0;for(let k=-r;k<=r;k++)s+=a[o+Math.min(N-1,Math.max(0,k))*3+c];for(let x=0;x<N;x++){b[o+x*3+c]=s/w;s+=a[o+Math.min(N-1,x+r+1)*3+c]-a[o+Math.max(0,x-r)*3+c];}}}
    for(let x=0;x<N;x++){for(let c=0;c<3;c++){let s=0;for(let k=-r;k<=r;k++)s+=b[Math.min(N-1,Math.max(0,k))*N*3+x*3+c];for(let y=0;y<N;y++){a[y*N*3+x*3+c]=s/w;s+=b[Math.min(N-1,y+r+1)*N*3+x*3+c]-b[Math.max(0,y-r)*N*3+x*3+c];}}}
  }
  return a;}
/* Photographic albedos carry blotches (lit patches, stains, baked shadow) that read as dirty, plastic skin once the tone is fitted. Keep the pore-scale detail, flatten the patches:
   out = blur(coarse) + (src - blur(fine)) * keep. amount 0 = untouched, 1 = patches fully flattened. The face structure (sockets, lips, nasal folds, cheeks) is painted back by the shader chain.
   (done in body space, see soften() below: a blur across the UV atlas bled one island into the next and drew a line down the cheek) */
const FM_em_y=f=>f.em.y;
const hexRGB=h=>{h=String(h||'#000').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16)||0;return[n>>16&255,n>>8&255,n&255];};

/* tattoo placements: bone axis (a to b), mode (cyl wraps around the axis, plane projects along a direction), where on the axis (t), facing angle (0 = front, +z) */
export const PLACEMENTS={
  chest:{label:'Chest',mode:'plane',bone:'spine03',dir:[0,0,1],up:[0,1,0],size:28,dy:.14},
  back:{label:'Upper back',mode:'plane',bone:'spine03',dir:[0,0,-1],up:[0,1,0],size:30,dy:.14},
  abdomen:{label:'Abdomen',mode:'plane',bone:'spine04',dir:[0,0,1],up:[0,1,0],size:22},
  lowback:{label:'Lower back',mode:'plane',bone:'spine05',dir:[0,0,-1],up:[0,1,0],size:22},
  ribsL:{label:'Ribs left',mode:'plane',bone:'spine04',dir:[1,0,0],up:[0,1,0],size:20,dy:.04},
  ribsR:{label:'Ribs right',mode:'plane',bone:'spine04',dir:[-1,0,0],up:[0,1,0],size:20,dy:.04},
  shoulderL:{label:'Shoulder left',mode:'cyl',a:'upperarm01.L',b:'upperarm02.L',t:.15,size:18},
  shoulderR:{label:'Shoulder right',mode:'cyl',a:'upperarm01.R',b:'upperarm02.R',t:.15,size:18},
  armL:{label:'Upper arm left',mode:'cyl',a:'upperarm01.L',b:'lowerarm01.L',t:.45,size:20},
  armR:{label:'Upper arm right',mode:'cyl',a:'upperarm01.R',b:'lowerarm01.R',t:.45,size:20},
  forearmL:{label:'Forearm left',mode:'cyl',a:'lowerarm01.L',b:'wrist.L',t:.45,size:18},
  forearmR:{label:'Forearm right',mode:'cyl',a:'lowerarm01.R',b:'wrist.R',t:.45,size:18},
  handL:{label:'Hand left',mode:'plane',bone:'wrist.L',dir:[0,0,-1],up:[1,0,0],size:9,dy:0,hand:1},
  handR:{label:'Hand right',mode:'plane',bone:'wrist.R',dir:[0,0,-1],up:[-1,0,0],size:9,dy:0,hand:1},
  thighL:{label:'Thigh left',mode:'cyl',a:'upperleg01.L',b:'lowerleg01.L',t:.45,size:26},
  thighR:{label:'Thigh right',mode:'cyl',a:'upperleg01.R',b:'lowerleg01.R',t:.45,size:26},
  calfL:{label:'Calf left',mode:'cyl',a:'lowerleg01.L',b:'foot.L',t:.4,size:22},
  calfR:{label:'Calf right',mode:'cyl',a:'lowerleg01.R',b:'foot.R',t:.4,size:22},
  neck:{label:'Neck',mode:'cyl',a:'neck01',b:'neck03',t:.5,size:10},
  cheekL:{label:'Cheek left',mode:'face',x:1.1,y:-.9,size:6},
  cheekR:{label:'Cheek right',mode:'face',x:-1.1,y:-.9,size:6},
  torso:{label:'Full torso',mode:'plane',bone:'spine03',dir:[0,0,1],up:[0,1,0],size:62,dy:-.08,full:1},
  fullArmL:{label:'Full arm left',mode:'cyl',a:'upperarm01.L',b:'wrist.L',t:.5,size:58,full:1},
  fullArmR:{label:'Full arm right',mode:'cyl',a:'upperarm01.R',b:'wrist.R',t:.5,size:58,full:1},
  fullLegL:{label:'Full leg left',mode:'cyl',a:'upperleg01.L',b:'foot.L',t:.5,size:95,full:1},
  fullLegR:{label:'Full leg right',mode:'cyl',a:'upperleg01.R',b:'foot.R',t:.5,size:95,full:1},
};
export const DESIGNS=['band','star','mandala','wings','moon','sun','arrows','rose','lines','geo','koi','tribal','text'];
/* draw a built-in design into a 256 px canvas as black ink on transparent (colour comes from the layer) */
export function drawDesign(id,text){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.clearRect(0,0,256,256);g.strokeStyle='#000';g.fillStyle='#000';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';
  const P=(f)=>{g.beginPath();f();};
  switch(id){
  case'band':for(let i=0;i<3;i++){g.lineWidth=i===1?10:4;P(()=>{g.moveTo(8,96+i*32);g.lineTo(248,96+i*32);g.stroke();});}for(let x=12;x<250;x+=16)P(()=>{g.moveTo(x,70);g.lineTo(x+8,82);g.lineTo(x+16,70);g.stroke();});break;
  case'star':P(()=>{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?44:110;g.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r);}g.closePath();g.stroke();});P(()=>g.arc(128,128,122,0,6.283));g.stroke();break;
  case'mandala':for(let k=0;k<3;k++){const n=8+k*4,r0=30+k*34;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;P(()=>{g.ellipse(128+Math.cos(a)*r0,128+Math.sin(a)*r0,16+k*4,7+k*2,a,0,6.283);g.stroke();});}}P(()=>g.arc(128,128,10,0,6.283));g.fill();break;
  case'wings':for(const s of[-1,1])for(let i=0;i<6;i++){P(()=>{g.moveTo(128,140);g.quadraticCurveTo(128+s*(40+i*12),120-i*14,128+s*(100-i*4),130-i*18);g.quadraticCurveTo(128+s*(60+i*10),140-i*8,128,150);g.stroke();});}break;
  case'moon':P(()=>{g.arc(128,128,100,.7,5.6);g.arc(160,120,86,5.2,.9,true);g.closePath();g.fill();});for(const [x,y,r]of[[190,60,6],[210,100,4],[170,40,4]])P(()=>g.arc(x,y,r,0,6.283)),g.fill();break;
  case'sun':P(()=>g.arc(128,128,40,0,6.283));g.stroke();for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r1=56,r2=i%2?96:116;P(()=>{g.moveTo(128+Math.cos(a)*r1,128+Math.sin(a)*r1);g.lineTo(128+Math.cos(a)*r2,128+Math.sin(a)*r2);g.stroke();});}break;
  case'arrows':P(()=>{g.moveTo(20,236);g.lineTo(236,20);g.stroke();});P(()=>{g.moveTo(236,20);g.lineTo(200,24);g.moveTo(236,20);g.lineTo(232,56);g.stroke();});P(()=>{g.moveTo(20,236);g.lineTo(26,200);g.moveTo(20,236);g.lineTo(56,230);g.stroke();});break;
  case'rose':for(let i=0;i<5;i++){const r=14+i*20;P(()=>{g.arc(128,128,r,i*1.1,i*1.1+4.9);g.stroke();});}for(const s of[-1,1])P(()=>{g.moveTo(128,170);g.quadraticCurveTo(128+s*60,200,128+s*90,250);g.stroke();});break;
  case'lines':for(let i=0;i<9;i++){g.lineWidth=2+(i%3)*2;P(()=>{g.moveTo(10,20+i*26);g.bezierCurveTo(90,i*26-20,170,60+i*26,246,20+i*26);g.stroke();});}break;
  case'geo':P(()=>{for(let i=0;i<6;i++){const a=i/6*Math.PI*2;g.lineTo(128+Math.cos(a)*110,128+Math.sin(a)*110);}g.closePath();g.stroke();});P(()=>{for(let i=0;i<3;i++){const a=i/3*Math.PI*2-Math.PI/2;g.lineTo(128+Math.cos(a)*74,128+Math.sin(a)*74);}g.closePath();g.stroke();});P(()=>g.arc(128,128,30,0,6.283));g.stroke();break;
  case'koi':P(()=>{g.moveTo(40,128);g.bezierCurveTo(70,40,170,40,210,110);g.bezierCurveTo(230,130,236,150,246,170);g.bezierCurveTo(220,160,210,170,200,190);g.bezierCurveTo(150,230,70,210,40,128);g.stroke();});P(()=>g.arc(70,120,6,0,6.283));g.fill();for(let i=0;i<5;i++)P(()=>{g.arc(110+i*18,128,16,3.4,6.0);g.stroke();});break;
  case'tribal':g.lineWidth=12;for(let i=0;i<6;i++){P(()=>{g.moveTo(20,40+i*34);g.bezierCurveTo(80,i*34,120,90+i*34,236,30+i*34);g.stroke();});}for(let i=0;i<8;i++)P(()=>{g.moveTo(30+i*28,10);g.lineTo(44+i*28,40);g.lineTo(58+i*28,10);g.fill();});break;
  case'text':g.font='700 64px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText((text||'n0ise').slice(0,12),128,128,244);break;
  }
  return c;
}
const designCache=new Map(),imgCache=new Map();
function inkOf(t,imgs){ /* {w,h,a:Uint8Array alpha, rgb:Uint8Array|null} for a tattoo */
  const key=t.design==='img'?'img:'+t.imgId:t.design+(t.design==='text'?':'+t.text:'');
  if(designCache.has(key))return designCache.get(key);
  let r=null;
  if(t.design==='img'){const im=imgCache.get(t.imgId)||(imgs&&imgs[t.imgId]&&loadImg(t.imgId,imgs[t.imgId]));if(!im||!im.ready)return null;
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});const k=Math.min(256/im.img.width,256/im.img.height);g.drawImage(im.img,(256-im.img.width*k)/2,(256-im.img.height*k)/2,im.img.width*k,im.img.height*k);
    const d=g.getImageData(0,0,256,256).data,a=new Uint8Array(65536),rgb=new Uint8Array(65536*3);
    for(let i=0;i<65536;i++){const lum=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;a[i]=t.ink==='color'?d[i*4+3]:Math.round(d[i*4+3]*clamp((1-lum)*1.35,0,1));rgb[i*3]=d[i*4];rgb[i*3+1]=d[i*4+1];rgb[i*3+2]=d[i*4+2];}
    r={w:256,h:256,a,rgb:t.ink==='color'?rgb:null};
  }else{const c=drawDesign(t.design,t.text),g=c.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,256,256).data,a=new Uint8Array(65536);for(let i=0;i<65536;i++)a[i]=d[i*4+3];r={w:256,h:256,a,rgb:null};}
  designCache.set(key,r);return r;
}
let onImg=null;
function loadImg(id,url){const o={img:new Image(),ready:false};o.img.onload=()=>{o.ready=true;designCache.delete('img:'+id);onImg&&onImg();};o.img.src=url;imgCache.set(id,o);return o;}

export function createSkinLayers({THREE,H,onChange=()=>{},onStart=null}){
  let texTri=null,texN=0,baked={map:null,rough:null},timer=0,busy=false,pend=false,revision=0,due=0,prepared=null;
  let stats={ms:0,texels:0,n:0},started=0,completed=0,aborted=0,cacheHits=0;const waiters=[];
  // Only the fields the skin bake reads; don't serialize large imported image bytes on every edit.
  const paintKey=S=>{const {imgs,...x}=S.skinx||{},h=S.hair||{};return JSON.stringify([S.skin,S.skinFit,S.gender,S.age,S.seed,x,S.tattoos,S.beard,[h.style,h.color,h.render],Object.keys(imgs||{}),H.portrait.on]);};
  const baseStamp=b=>b?[b.currentSrc||b.src||'',b.width,b.height].join('|'):'';
  const resolution=()=>H.portrait.tier==='Cinematic'?2048:1024;
  const nextTick=()=>new Promise(r=>setTimeout(r,0));
  const boneIdx=new Map(H.skeleton.bones.map((b,i)=>[b.name,i]));
  const bonePos=n=>{const i=boneIdx.get(n);if(i==null)return null;const v=new THREE.Vector3().setFromMatrixPosition(H.skeleton.boneInverses[i].clone().invert());return v;};
  onImg=()=>schedule(60);
  /* texel -> triangle map for the current UV layout (shape independent: UV never changes) */
  const fullIdx=()=>(H.fullIndex&&H.fullIndex())||H.body.geometry.index.array;
  function raster(N){
    if(texTri&&texN===N)return;texN=N;texTri=new Int32Array(N*N).fill(-1);
    const g=H.body.geometry,UV=g.attributes.uv.array,I=fullIdx();/* always the full triangle list: bodyHide() swaps the live index under garments, and a texel map built from a hidden-triangle list pointed at the wrong triangles (blocky skin patches) */
    for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];
      const ax=UV[a*2]*N,ay=(1-UV[a*2+1])*N,bx=UV[b*2]*N,by=(1-UV[b*2+1])*N,cx=UV[c*2]*N,cy=(1-UV[c*2+1])*N;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(N-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(N-1,Math.ceil(Math.max(ay,by,cy)));
      const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-9)continue;
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,l1=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/den,l2=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/den,l3=1-l1-l2;
        if(l1>=-.02&&l2>=-.02&&l3>=-.02)texTri[y*N+x]=t/3;}
    }
  }
  /* eyes in the REST pose, where the body is measured. The posed eyes move with every breath and head turn, which used to slide the painted sockets and blush across the face. */
  function frame(){const a=bonePos('eye.L'),b=bonePos('eye.R');return {em:a.clone().add(b).multiplyScalar(.5),ip:a.distanceTo(b)||.06};}
  const lum=(r,g,b)=>r*.3+g*.59+b*.11;
  /* the shader chain for one texel. p: character space (m); q: eye-distance coords; n: normal. out: [r,g,b,rough] mutated. */
  function makeShader(S,Fm,imgs,N){
    const X=S.skinx||{},ageY=H.meta.ageYears(),male=S.gender>.5,sd=(S.seed||1)*13+7;
    const R=rng(sd);
    const on=(k)=>X[k]!=null&&X[k]!==0&&X[k]!==false;
    const fk=X.freckles||0,fcol=hexRGB(X.freckleColor||'#8a4a2a'),mk=X.moles||0,rd=X.redness||0,bl=X.blemish||0,vn=X.veins??.3,pg=X.pigment??.5,hairAmt=X.bodyHair||0,lipAmt=X.lips??.5,wr=X.wrinkles==null?'auto':X.wrinkles;
    const wrk=wr==='auto'?ss(32,72,ageY):wr;
    const mu=X.makeup||{};
    const bones={};const need=['spine03','spine04','upperarm01.L','upperarm02.L','lowerarm01.L','wrist.L','upperarm01.R','upperarm02.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','upperleg01.R','lowerleg01.R','foot.R','neck01','neck03','spine05'];
    for(const n of need)bones[n]=bonePos(n);
    /* moles: fixed set of body points from the seed, placed on the visible body by stochastic acceptance during the bake */
    const gp=H.body.geometry.attributes.position.array,gnv=gp.length/3,moleList=[];
    for(let i=0,tries=0;i<Math.round(mk*14)&&tries<200;tries++){const v=Math.floor(R()*gnv);const y=gp[v*3+1];if(y<FM_em_y(Fm)-.55||y>FM_em_y(Fm)+.08)continue;if(Math.abs(gp[v*3])>.3&&R()<.6)continue;moleList.push({x:gp[v*3],y,z:gp[v*3+2],r:.0016+R()*.0022,s:.5+R()*.5});i++;}
    const sc=(X.scars||[]).map(s=>({...s}));
    const tats=(S.tattoos||[]).filter(t=>t&&t.on!==false);
    const tt=tats.map(t=>{const P=PLACEMENTS[t.place];if(!P)return null;const ink=inkOf(t,S.skinx&&S.skinx.imgs);if(!ink)return null;
      const col=hexRGB(t.color||'#15171c'),size=(t.size||P.size)*.01*(t.scale||1)/2,rot=(t.rot||0)*Math.PI/180,al=clamp(t.opacity??.9,0,1),mirror=!!t.mirror;
      let o={t,P,ink,col,size,rot,al,mirror};
      if(P.mode==='plane'){const b=bones[P.bone]||bonePos(P.bone);if(!b)return null;const dir=new THREE.Vector3(...P.dir).normalize(),up=new THREE.Vector3(...P.up).normalize(),right=new THREE.Vector3().crossVectors(up,dir).normalize();
        o.c=b.clone().add(up.clone().multiplyScalar((P.dy||0)+(t.dy||0)*.1)).add(right.clone().multiplyScalar((t.dx||0)*.1));o.dir=dir;o.up=up;o.right=right;o.rad=size*1.5+.04;}
      else if(P.mode==='cyl'){const a=bones[P.a]||bonePos(P.a),b=bones[P.b]||bonePos(P.b);if(!a||!b)return null;const ax=b.clone().sub(a),len=ax.length();ax.normalize();
        o.a=a;o.ax=ax;o.len=len;o.t0=clamp((P.t||.5)+(t.dy||0)*.25,0,1);const ref=Math.abs(ax.z)<.9?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0);o.u=new THREE.Vector3().crossVectors(ax,ref).normalize();o.v=new THREE.Vector3().crossVectors(o.u,ax).normalize();
        o.phi0=(t.dx||0)*Math.PI+(P.mode==='cyl'?(P.b.endsWith('.R')?Math.PI/2:-Math.PI/2)*0:0);o.c=a.clone().addScaledVector(ax,len*o.t0);o.rad=Math.max(size*1.6,.05)+(P.full?len*.55:0);}
      else{o.c=null;}
      return o;}).filter(Boolean);
    const FM=Fm,photo=!!H.baseSkinImage?.()?.width;
    const hs=S.hair||{},hid=hs.style&&hs.style.startsWith('g:')?STYLE_BY_ID[hs.style.slice(2)]:null;
    let scalp=null;if(hid&&(!H.portrait.on||hs.render==='cards')){/* the shader draws roots under strand hair at pixel resolution */const L=Math.max(hid.top,hid.side||0);const c=hexRGB(hs.color||'#3b2417');scalp={spec:hid,k:L<2?.78:.9,c:[c[0]*.28,c[1]*.28,c[2]*.28]};}
    const bs=S.beard||{},bid=bs.style&&bs.style.startsWith('b:')?BEARD_BY_ID[bs.style.slice(2)]:null;
    let stub=null;if(bid){const c=hexRGB(bs.color||'#3b2417');stub={spec:bid,k:bid.len<.6?.08:.11,c:[c[0]*.3,c[1]*.3,c[2]*.3]};}
    return function shade(px,py,pz,nx,ny,nz,out,u,v){
      const q0=(px-FM.em.x)/FM.ip,q1=(py-FM.em.y)/FM.ip,q2=(pz-FM.em.z)/FM.ip,ax=Math.abs(q0);
      let r=out[0],g=out[1],b=out[2],rough=1;
      /* head zone mask in eye distance units: face 1 inside, falls off to the neck and scalp */
      const head=ss(-2.5,-1.95,q1)*(1-ss(2.1,2.4,q1));
      const face=ss(-.6,-.1,q2)*(1-ss(1.55,1.9,ax))*ss(-2.05,-1.8,q1)*(1-ss(1.25,1.5,q1));
      /* large-scale pigment mottling */
      if(pg>0){const m=n3(px*18,py*18,pz*18)*.6+n3(px*55,py*55,pz*55)*.4,k=1+(m-.5)*.14*pg,warm=(n3(px*9+7,py*9,pz*9)-.5)*pg;r*=k*(1+.05*warm);g*=k*(1-.015*warm);b*=k*(1-.06*warm);}
      /* extremities and joints are redder and a little darker (knuckles, knees, elbows, ears, nose) */
      const redZone=Math.max(ss(1.3,1.5,ax)*(1-ss(.4,.7,Math.abs(q1+.2)))*(q2<-.8?1:0),(1-ss(.3,.55,ax))*(1-ss(.0,.28,Math.abs(q1+.75)))*ss(.1,.4,q2)*.8);
      if(redZone>0){r*=1+.05*redZone;g*=1-.06*redZone;b*=1-.05*redZone;}
      /* lips: colour, gloss */
      const [upLip,lowLip]=lipWeights(u,v),lipM=Math.max(upLip,lowLip);
      if(lipM>0){
        // Preserve a photographed person's own lip colouring. On flat/custom
        // skins derive the natural pigment from the selected skin, not #pink.
        const k=clamp(lipAmt,0,1)*lipM*(photo?.35:1),upper=upLip*.045;
        r*=1+.055*k-upper;g*=1-.24*k-upper;b*=1-.10*k-upper;
        if(mu.lip){
          const lc=hexRGB(mu.lip),mk=lipM*clamp(mu.lipAmt??.65,0,1)*.85;
          r=lerp(r,lc[0]*.78+r*.22,mk);g=lerp(g,lc[1]*.78+g*.22,mk);b=lerp(b,lc[2]*.78+b*.22,mk);
        }
        rough=lerp(rough,.62,lipM*(.25+(mu.lipGloss||0)*.55));
      }
      /* eye sockets, nasal folds, brow shadow: soft darkening that gives the face structure */
      if(face>0){const socket=(1-ss(.25,.75,Math.hypot(ax-.5,(q1-.02)*1.5)))*.22+(1-ss(.2,.6,Math.hypot(ax-.55,(q1+.38)*1.6)))*.1*(1+wrk);
        r*=1-socket*.55;g*=1-socket*.7;b*=1-socket*.55;
        const nf=(1-ss(.0,.12,Math.abs(ax-(.32+(-q1-.6)*.5))))*ss(-1.2,-1.05,q1)*(1-ss(-.7,-.55,q1))*.09*(1+wrk);r*=1-nf;g*=1-nf*1.1;b*=1-nf;}
      /* blush */
      if(mu.blush){const bc=hexRGB(mu.blush),bk=(mu.blushAmt??.35)*(1-ss(.2,.62,Math.hypot(ax-.98,q1+.62)))*face;if(bk>0){r=lerp(r,bc[0],bk*.6);g=lerp(g,bc[1],bk*.5);b=lerp(b,bc[2],bk*.5);}}
      else if(X.blush){const bk=X.blush*.32*(1-ss(.2,.62,Math.hypot(ax-.98,q1+.62)))*face;if(bk>0){r*=1+.06*bk*3;g*=1-.08*bk*3;b*=1-.07*bk*3;}}
      /* eye shadow and liner */
      if(mu.shadow){const sc2=hexRGB(mu.shadow),lid=(1-ss(.3,.45,Math.abs(ax-.5)))*(1-ss(.1,.22,Math.abs(q1-.2)))*ss(-.2,.2,q2)*(mu.shadowAmt??.5);r=lerp(r,sc2[0],lid*.85);g=lerp(g,sc2[1],lid*.85);b=lerp(b,sc2[2],lid*.85);rough=Math.min(rough,lerp(1,.8,lid));}
      if(mu.liner){const lw=mu.linerW??1,lid=(1-ss(.03*lw,.07*lw,Math.abs(q1-(.06+Math.max(0,ax-.8)*(mu.wing?.7:0)))))*(1-ss(.27,.35,Math.max(Math.abs(ax-.52),mu.wing?Math.min(Math.abs(ax-.52),ax<.9?9:.0):9)))*ss(-.2,.2,q2)*(mu.linerAmt??.9);const lc=hexRGB(mu.linerColor||'#101012');r=lerp(r,lc[0],lid);g=lerp(g,lc[1],lid);b=lerp(b,lc[2],lid);}
      /* scalp and stubble: the skin under hair is dark with root colour, matte; stubble and fades read as a shadow of hair on the skin */
      if(scalp&&q2>-3.3){const d=hairlineAt(q0,q1,q2,scalp.spec);if(d>0){const k=d*scalp.k;r=lerp(r,scalp.c[0],k);g=lerp(g,scalp.c[1],k);b=lerp(b,scalp.c[2],k);rough=Math.min(1,Math.max(rough,lerp(rough,1,d)));}}
      if(stub){const d=faceDensityAt(stub.spec,q0,q1,q2);if(d>0){const k=d*d*stub.k*(1-lipM); /* the actual follicles give the texture; a low-resolution mottled paint field was masquerading as stubble */r=lerp(r,stub.c[0],k);g=lerp(g,stub.c[1],k);b=lerp(b,stub.c[2],k);}}
      /* freckles: clusters over cheeks and nose bridge, spreading to shoulders and arms at high settings */
      if(fk>0){const reg=face*ss(-.2,.5,q2)*(1-ss(1.1,1.4,ax))*ss(-1.0,-.7,q1)*(1-ss(.1,.4,q1))+(fk>.5?(1-ss(0,.4,head))*.45*ss(.0,1.2,py-.2)*(1-ss(1.4,1.6,py))*(fk-.5)*2*ss(.8,.2,Math.abs(ny)*0):0);
        const cell=n3(px*140,py*140,pz*140);const dots=ss(.62,.8,cell)*(.6+.4*n3(px*30,py*30,pz*30));const k=dots*reg*clamp(fk*1.3,0,1);if(k>0){r=lerp(r,fcol[0],k*.7);g=lerp(g,fcol[1],k*.7);b=lerp(b,fcol[2],k*.7);}}
      /* moles */
      for(const m of moleList){const dx=px-m.x,dy=py-m.y,dz=pz-m.z,d2=dx*dx+dy*dy+dz*dz;if(d2>m.r*m.r*4)continue;const k=(1-ss(m.r*.55,m.r*1.1,Math.sqrt(d2)))*m.s;if(k>0){r=lerp(r,60,k*.85);g=lerp(g,38,k*.85);b=lerp(b,28,k*.85);}}
      /* veins: bluish-green branching lines on forearms, back of hands, temples, inner wrists, feet; stronger on pale skin */
      if(vn>0){const arm=Math.max(ss(.12,.22,Math.abs(px))*ss(.2,.0,py-(bones['wrist.L']?bones['wrist.L'].y:1.1)+.28)*ss(-.05,.15,py-(bones['wrist.L']?bones['wrist.L'].y:1.1)+.28)*0,0);void arm;
        const hand=ss(.2,.0,(bones['wrist.L']?Math.abs(py-bones['wrist.L'].y):1))*0;void hand;
        const wL=bones['wrist.L'],lL=bones['lowerarm01.L'];let zone=0;
        const side=px>0?'L':'R',wr2=bones['wrist.'+side],la=bones['lowerarm01.'+side];
        if(wr2&&la){const t=((px-la.x)*(wr2.x-la.x)+(py-la.y)*(wr2.y-la.y))/(((wr2.x-la.x)**2+(wr2.y-la.y)**2)||1);zone=Math.max(zone,ss(.1,.35,t)*(1-ss(1.15,1.5,t))*(ny>.2||nz<-.2?1:.3));}
        void wL;void lL;
        const temple=ss(1.0,1.2,ax)*(1-ss(1.45,1.7,ax))*ss(.0,.2,q1)*(1-ss(.5,.8,q1))*ss(-.8,-.3,q2)*(1-ss(.1,.4,q2))*.8;
        const f=Math.abs(n3(px*70,py*70,pz*70)-.5),ridge=1-ss(.0,.045,f),fine=1-ss(0,.03,Math.abs(n3(px*130+9,py*130,pz*130)-.5));
        const k=(zone*.9+temple)*Math.max(ridge,fine*.6)*vn*(1-lum(r,g,b)/330*.0);
        if(k>0){r=lerp(r,r*.72,k*.5);g=lerp(g,g*.82+10,k*.5);b=lerp(b,b*.9+14,k*.5);}}
      /* wrinkles: forehead lines, crow's feet, nasolabial folds, neck rings, with age */
      if(wrk>.02){const fh=ss(.65,.85,q1)*(1-ss(1.2,1.4,q1))*(1-ss(.95,1.2,ax))*face;const lines=1-ss(0,.12,Math.abs(((q1*4.2+n3(px*30,py*30,pz*30)*.5)%1+1)%1-.5)*2-.0);
        const fk2=fh*lines*wrk*.14,crow=(1-ss(.08,.2,Math.abs(ax-1.45)))*ss(-.2,.3,q1)*(1-ss(.3,.5,q1))*.0;void crow;
        const neck=ss(-3.0,-3.4,q1)*ss(-5,-3.6,q1)*0+(1-ss(-2.6,-3.2,q1))*ss(-5.2,-4.2,q1)*(1-ss(.6,.9,0))*(1-0)*((Math.sin(q1*17)*.5+.5)>.82?1:0)*.0;
        const k=fk2;r*=1-k*.8;g*=1-k;b*=1-k;
        const eyebag=(1-ss(.2,.4,Math.abs(ax-.5)))*(1-ss(.06,.16,Math.abs(q1+.3)))*ss(-.1,.3,q2)*wrk*.25;r*=1-eyebag*.4;g*=1-eyebag*.55;b*=1-eyebag*.4;}
      /* redness and blemishes */
      if(rd>0){const k=rd*face*(.4+.6*n3(px*25,py*25,pz*25))*.28;r*=1+k*.4;g*=1-k*.6;b*=1-k*.5;}
      if(bl>0){const c1=n3(px*110,py*110,pz*110),spot=ss(.8,.9,c1)*bl*face*ss(-.3,.2,q2)*(1-ss(1.4,1.7,ax));if(spot>0){r*=1+.12*spot;g*=1-.28*spot;b*=1-.22*spot;}}
      /* body hair as albedo shading (chest, abdomen, arms, legs; male default amount comes from the slider) */
      if(hairAmt>0){const hz=Math.max(ss(.7,.2,Math.abs(q0*.0+px)*10)*ss(-.1,.2,pz)*(py>FM.em.y-.62&&py<FM.em.y-.2?1:0)*.9,(ny<.6&&ny>-.6?1:.5)*Math.max(ss(.15,.4,Math.abs(bones['upperarm01.L']?bones['upperarm01.L'].x:.2)),0)*.0,0);void hz;
        const lowerLeg=ss(.9,.5,py)*ss(.0,.35,py)*.0;void lowerLeg;
        const chest=(py>bones.spine03.y-.12&&py<bones.spine03.y+.14&&pz>bones.spine03.z-.02&&Math.abs(px)<.17)?1:0,belly=(py>bones.spine04.y-.16&&py<bones.spine04.y+.04&&Math.abs(px)<.04&&pz>0)?1:0;
        let arm=0;for(const sd2 of['L','R']){const a=bones['lowerarm01.'+sd2],bb=bones['wrist.'+sd2];if(a&&bb){const ex=bb.x-a.x,ey=bb.y-a.y,t=((px-a.x)*ex+(py-a.y)*ey)/(ex*ex+ey*ey||1);if(t>-.1&&t<1.0)arm=Math.max(arm,.7);}}
        let leg=0;for(const sd2 of['L','R']){const a=bones['upperleg01.'+sd2],bb=bones['foot.'+sd2];if(a&&bb&&Math.abs(px)>.02&&py<a.y&&py>bb.y+.06)leg=.8;}
        const z=Math.max(chest*(male?.9:.0),belly*(male?.9:0),arm*(male?.7:.25),leg*(male?.85:.3));
        const f=ss(.62,.8,n3(px*320,py*320,pz*320))*(.5+.5*n3(px*40,py*40,pz*40)),k=z*hairAmt*f*.32;if(k>0){const hc=hexRGB(X.bodyHairColor||'#2a1b12');r=lerp(r,hc[0]*.8+r*.2,k);g=lerp(g,hc[1]*.8+g*.2,k);b=lerp(b,hc[2]*.8+b*.2,k);}}
      /* scars: {x,y,z} anchor in eye distance coords, length cm, rotation, kind */
      for(const s of sc){const dx=(q0-s.x)*FM.ip*100,dy=(q1-s.y)*FM.ip*100,dz=(q2-s.z)*FM.ip*100;if(dx*dx+dy*dy+dz*dz>(s.len||3)*(s.len||3)*1.2)continue;
        const ca=Math.cos((s.rot||0)*Math.PI/180),sa=Math.sin((s.rot||0)*Math.PI/180),u=dx*ca+dy*sa,v=-dx*sa+dy*ca,half=(s.len||3)/2;if(Math.abs(u)>half)continue;
        const w=(s.kind==='burn'?.9:s.kind==='stitch'?.22:.16)*(1+.4*Math.sin(u*3.2)),k=1-ss(w*.6,w*1.6,Math.abs(v)),tip=1-ss(half*.7,half,Math.abs(u));
        if(k>0){const a=k*tip*(s.op??.9);if(s.kind==='burn'){r=lerp(r,r*1.1+15,a*.6);g=lerp(g,g*.75,a*.6);b=lerp(b,b*.8,a*.6);}else{r=lerp(r,Math.min(255,r*1.08+22),a*.8);g=lerp(g,Math.min(255,g*1.04+18),a*.8);b=lerp(b,Math.min(255,b*1.0+16),a*.8);if(s.kind==='stitch'&&Math.abs(((u*3.2)%1+1)%1-.5)<.1&&Math.abs(v)<.5){r*=.55;g*=.5;b*=.5;}}}}
      /* nails: fingertips and toes, a gloss lacquer or natural */
      if(X.nails){const nl=nailMask(px,py,pz,nx,ny,nz);if(nl>0){const nc=hexRGB(X.nails.color||'#e8a7a7');const k=nl*clamp(X.nails.amt??.85,0,1);r=lerp(r,nc[0]*.9+r*.1,k);g=lerp(g,nc[1]*.9+g*.1,k);b=lerp(b,nc[2]*.9+b*.1,k);rough=Math.min(rough,lerp(1,.38,k));}}
      /* tattoos */
      for(const T of tt){
        let u,v,ok=false;
        if(T.P.mode==='plane'){const dx=px-T.c.x,dy=py-T.c.y,dz=pz-T.c.z;if(dx*dx+dy*dy+dz*dz>T.rad*T.rad)continue;const nd=nx*T.dir.x+ny*T.dir.y+nz*T.dir.z;if(nd<.15)continue;
          if(T.P.hand){/* back of the hand: only the hand mesh near the wrist/finger line */}
          const du=dx*T.right.x+dy*T.right.y+dz*T.right.z,dv=dx*T.up.x+dy*T.up.y+dz*T.up.z;const c=Math.cos(T.rot),s=Math.sin(T.rot);u=(du*c+dv*s)/T.size;v=(-du*s+dv*c)/T.size;ok=true;}
        else if(T.P.mode==='cyl'){const dx=px-T.a.x,dy=py-T.a.y,dz=pz-T.a.z,along=dx*T.ax.x+dy*T.ax.y+dz*T.ax.z;const rx=dx-T.ax.x*along,ry=dy-T.ax.y*along,rz=dz-T.ax.z*along;const rl=Math.hypot(rx,ry,rz);if(rl>.16||rl<.008)continue;
          const al=along-T.len*T.t0;if(Math.abs(al)>T.rad)continue;const cu=(rx*T.u.x+ry*T.u.y+rz*T.u.z),cv=(rx*T.v.x+ry*T.v.y+rz*T.v.z);let phi=Math.atan2(cv,cu)-T.phi0;phi=Math.atan2(Math.sin(phi),Math.cos(phi));
          const arc=phi*rl,c=Math.cos(T.rot),s=Math.sin(T.rot);u=(arc*c+al*s)/T.size;v=(-arc*s+al*c)/T.size;ok=true;}
        else{ // face: cheek patch in eye coords
          const dx=(q0-(T.P.x))*FM.ip,dy=(q1-T.P.y)*FM.ip;if(q2<0||dx*dx+dy*dy>T.rad*T.rad*.2)continue;const c=Math.cos(T.rot),s=Math.sin(T.rot);u=(dx*c+dy*s)/T.size;v=(-dx*s+dy*c)/T.size;ok=true;}
        if(!ok||u<-1||u>1||v<-1||v>1)continue;
        let uu=(T.mirror&&((T.P.mode==='cyl')?false:px<0))?-u:u;if(T.mirror&&T.P.mode==='cyl'&&px<0)uu=-u;
        const ix=Math.floor((uu*.5+.5)*255),iy=Math.floor((.5-v*.5)*255),ii=iy*256+ix,a0=T.ink.a[ii]/255;if(a0<=.01)continue;
        const edge=ss(0,.06,1-Math.abs(u))*ss(0,.06,1-Math.abs(v)),a=a0*T.al*edge;
        let cr=T.col[0],cg=T.col[1],cb=T.col[2];if(T.ink.rgb){cr=T.ink.rgb[ii*3];cg=T.ink.rgb[ii*3+1];cb=T.ink.rgb[ii*3+2];}
        /* ink sits in the skin: the skin texture still shows through, ink is slightly darker and cooler than its swatch */
        r=lerp(r,cr*.82+r*.1,a);g=lerp(g,cg*.82+g*.1,a);b=lerp(b,cb*.84+b*.1,a);rough=Math.min(rough,lerp(1,.92,a));}
      out[0]=clamp(r,0,255);out[1]=clamp(g,0,255);out[2]=clamp(b,0,255);out[3]=rough;
    };
    function nailMask(px,py,pz,nx,ny,nz){ /* fingertip proxies: the last 12 mm of every finger bone's tail on the back side, toes likewise */
      let best=0;for(const [name,pt] of tips){const dx=px-pt.x,dy=py-pt.y,dz=pz-pt.z,d2=dx*dx+dy*dy+dz*dz;if(d2<.0001){const d=Math.sqrt(d2),side=nx*pt.nx+ny*pt.ny+nz*pt.nz;void name;if(side>.2)best=Math.max(best,1-ss(.007,.0095,d));}}return best;}
  }
  /* photographic albedo without its patches. The slow part of the colour is measured on a 3 cm grid through the BODY, so it is continuous over every UV seam, and pulled toward the
     head's or the body's own average; the pore-scale detail is kept as it is. Returns a per-texel function. */
  function evenTone(D,N,P,I,UV,amount){
    if(!(amount>0))return null;const cs=.03,X=40,Y=80,Z=24,g=new Float32Array(X*Y*Z*4),mean=[[0,0,0,0],[0,0,0,0]],neck=(bonePos('neck02')||bonePos('head')).y,em=frame().em,red=i=>D[i]-D[i+1]>78&&D[i+1]<120;
    for(let y=0;y<N;y+=3)for(let x=0;x<N;x+=3){const t=texTri[y*N+x];if(t<0)continue;const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,px=(P[a]+P[b]+P[c])/3,py=(P[a+1]+P[b+1]+P[c+1])/3,pz=(P[a+2]+P[b+2]+P[c+2])/3,i=(y*N+x)*4,m=mean[py>neck?1:0];
      if(D[i]+D[i+1]+D[i+2]<90||red(i))continue;const hair=py>neck&&(pz<em.z-.055||py>em.y+.07),fx=clamp(px/cs+X/2,0,X-1.001),fy=clamp(py/cs+Y/2,0,Y-1.001),fz=clamp(pz/cs+Z/2,0,Z-1.001),k=((Math.round(fz)*Y+Math.round(fy))*X+Math.round(fx))*4;for(let q=0;q<3;q++){g[k+q]+=D[i+q];if(!hair)m[q]+=D[i+q];}g[k+3]++;if(!hair)m[3]++;}
    for(const m of mean)for(let q=0;q<3;q++)m[q]/=m[3]||1;
    /* fine blur of an atlas whose empty border has been filled, for the detail layer */
    const E=new Uint8ClampedArray(D),f=new Uint8Array(N*N);for(let i=0;i<N*N;i++)f[i]=texTri[i]>=0?1:0;for(let it=0;it<5;it++){const s=f.slice();for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(s[i])continue;const k=s[i-1]?i-1:s[i+1]?i+1:s[i-N]?i-N:s[i+N]?i+N:-1;if(k>=0){E[i*4]=E[k*4];E[i*4+1]=E[k*4+1];E[i*4+2]=E[k*4+2];f[i]=1;}}}
    const fine=boxBlur(E,N,Math.max(1,Math.round(N/340)),1),o=[0,0,0];
    return (i4,wx,wy,wz,keep=1)=>{if(red(i4)||keep<=0)return;const fx=clamp(wx/cs+X/2,0,X-1.001),fy=clamp(wy/cs+Y/2,0,Y-1.001),fz=clamp(wz/cs+Z/2,0,Z-1.001),ix=fx|0,iy=fy|0,iz=fz|0,u=fx-ix,v=fy-iy,w=fz-iz;let n=0;o[0]=o[1]=o[2]=0;
      for(let c=0;c<8;c++){const k=(((iz+(c>>2))*Y+iy+((c>>1)&1))*X+ix+(c&1))*4,W=(c&1?u:1-u)*((c>>1)&1?v:1-v)*(c>>2?w:1-w);if(!g[k+3])continue;const q=W*g[k+3];n+=q;o[0]+=g[k]*W;o[1]+=g[k+1]*W;o[2]+=g[k+2]*W;}
      const h=ss(neck-.05,neck+.05,wy),flat=lerp(.72,1,h*Math.max(ss(em.z-.03,em.z-.075,wz),ss(em.y+.05,em.y+.085,wy))),j=i4/4*3;for(let q=0;q<3;q++){const M=lerp(mean[0][q],mean[1][q],h*.8),lo=n?lerp(o[q]/n,M,flat):M,d=clamp(E[i4+q]-fine[j+q],-26,26);D[i4+q]=clamp(lerp(D[i4+q],lo+d,amount*keep),0,255);}};
  }
  let tips=[];
  function computeTips(){tips=[];for(const b of H.skeleton.bones){if(!/^(finger\d-3|toe\d-2)\./.test(b.name)&&!/^metatarsal/.test(b.name)){}
      if(/^finger\d-3\.[LR]$/.test(b.name)){const i=H.skeleton.bones.indexOf(b),h=new THREE.Vector3().setFromMatrixPosition(H.skeleton.boneInverses[i].clone().invert());
        const mats=b.children;void mats;const ax=new THREE.Vector3(0,-1,0);const par=b.parent;const ph=new THREE.Vector3().setFromMatrixPosition(H.skeleton.boneInverses[H.skeleton.bones.indexOf(par)].clone().invert());const dir=h.clone().sub(ph).normalize();void ax;
        const p=h.clone().addScaledVector(dir,.016);p.nx=0;p.ny=0;p.nz=0;tips.push([b.name,Object.assign(p,{nx:0,ny:1,nz:0})]);}}
    /* nails cover the back of the hand side: in A-pose the palms face forward, the nail faces outward/backward; accept any normal for fingertips */
    for(const [,p] of tips){p.nx=0;p.ny=0;p.nz=0;}}
  function needBake(S){const X=S.skinx||{};const b=H.baseSkinImage&&H.baseSkinImage();return !!(Object.keys(X).length||S.skinFit||(S.tattoos&&S.tattoos.length)||b&&b.width); /* a photographic base always gets its patches evened out */}
  async function render(id){
    started++;const S=H.S,N=resolution(),t0=performance.now(),key=paintKey(S),base=H.baseSkinImage&&H.baseSkinImage(),stamp=baseStamp(base),imgs=S.skinx?.imgs;
    const geo=H.body.geometry,position=geo.attributes.position,version=position.version,measured=H.measure?.version,I=fullIdx(),UV=geo.attributes.uv.array;
    const outdated=()=>id!==revision||resolution()!==N||H.body.geometry!==geo||position!==geo.attributes.position||position.version!==version||H.measure?.version!==measured||(H.baseSkinImage&&H.baseSkinImage())!==base||baseStamp(base)!==stamp;
    const abandon=()=>{aborted++;if(id===revision)schedule(0);return false;};
    if(!needBake(S)){prepared=null;baked.map?.dispose();baked.rough?.dispose();baked={map:null,rough:null};completed++;onChange(null);return true;}
    onStart&&onStart();
    raster(N);computeTips();
    const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true});
    const smooth=S.skinx?.smooth??.85,baseColour=(!base||S.skinFit)?S.skin:null;
    // Keep exactly one immutable photograph/flat-tone atlas AFTER the original tone and
    // body-space smoothing stage and BEFORE cosmetic shading/seam dilation. It is only
    // reusable for the same image, geometry revision, source indices, UVs and resolution.
    const hit=prepared&&prepared.N===N&&prepared.base===base&&prepared.stamp===stamp&&prepared.position===position&&prepared.version===version&&prepared.measured===measured&&prepared.I===I&&prepared.UV===UV&&prepared.smooth===smooth&&prepared.fit===!!S.skinFit&&prepared.colour===baseColour;
    if(hit)cacheHits++;
    if(!hit){prepared=null;if(base&&base.width)g.drawImage(base,0,0,N,N);else{g.fillStyle=S.skin;g.fillRect(0,0,N,N);}}
    const img=hit?new ImageData(new Uint8ClampedArray(prepared.pixels),N,N):g.getImageData(0,0,N,N),D=img.data;
    /* tone fit: scale the base texture so its mean colour reaches the chosen skin colour (so every tone works from one photographic base) */
    if(!hit&&S.skinFit&&base&&base.width){let sr=0,sg=0,sb=0,n=0;for(let i=0;i<D.length;i+=4*97){if(D[i]+D[i+1]+D[i+2]>60){sr+=D[i];sg+=D[i+1];sb+=D[i+2];n++;}}
      if(n){const tg=hexRGB(S.skin),kr=tg[0]/(sr/n),kg=tg[1]/(sg/n),kb=tg[2]/(sb/n);for(let i=0;i<D.length;i+=4){D[i]=Math.min(255,D[i]*kr);D[i+1]=Math.min(255,D[i+1]*kg);D[i+2]=Math.min(255,D[i+2]*kb);}}}
    const shade=makeShader(S,frame(),(S.skinx||{}).imgs,N);
    const P=position.array.slice(),Nn=geo.attributes.normal.array.slice(); /* the shape can change during the chunked bake */
    const sum=a=>{let t=0;for(let i=0;i<a.length;i+=61)t+=a[i]*(1+(i%7));return t;},sum0=sum(P);
    const soften=!hit&&base&&base.width?evenTone(D,N,P,I,UV,smooth):null;
    const saved=hit?null:new Uint8ClampedArray(D);
    const rough=new Uint8ClampedArray(N*N*4);for(let i=0;i<N*N;i++){rough[i*4]=255;rough[i*4+1]=255;rough[i*4+2]=255;rough[i*4+3]=255;}
    const out=[0,0,0,1];let cnt=0,nanTex=0,sliceStart=performance.now(),maxChunk=0;
    const filled=new Uint8Array(N*N);
    for(let y=0;y<N;y++){
      for(let x=0;x<N;x++){const t=texTri[y*N+x];if(t<0)continue;const a=I[t*3],b=I[t*3+1],c=I[t*3+2];
        const ax=UV[a*2]*N,ay=(1-UV[a*2+1])*N,bx=UV[b*2]*N,by=(1-UV[b*2+1])*N,cx=UV[c*2]*N,cy=(1-UV[c*2+1])*N,den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-9)continue;
        const px=x+.5,py=y+.5;let l1=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/den,l2=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/den,l3=1-l1-l2;l1=clamp(l1,0,1);l2=clamp(l2,0,1);l3=clamp(l3,0,1);const s=l1+l2+l3;l1/=s;l2/=s;l3/=s;
        const wx=l1*P[a*3]+l2*P[b*3]+l3*P[c*3],wy=l1*P[a*3+1]+l2*P[b*3+1]+l3*P[c*3+1],wz=l1*P[a*3+2]+l2*P[b*3+2]+l3*P[c*3+2];
        let nx=l1*Nn[a*3]+l2*Nn[b*3]+l3*Nn[c*3],ny=l1*Nn[a*3+1]+l2*Nn[b*3+1]+l3*Nn[c*3+1],nz=l1*Nn[a*3+2]+l2*Nn[b*3+2]+l3*Nn[c*3+2];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
        const i4=(y*N+x)*4,u=(x+.5)/N,v=1-(y+.5)/N;if(soften){soften(i4,wx,wy,wz,1-.93*lipMask(u,v));saved[i4]=D[i4];saved[i4+1]=D[i4+1];saved[i4+2]=D[i4+2];}const o0=D[i4],o1=D[i4+1],o2=D[i4+2];out[0]=o0;out[1]=o1;out[2]=o2;out[3]=1;shade(wx,wy,wz,nx,ny,nz,out,u,v);if(!(Math.abs(out[0])<1e4&&Math.abs(out[1])<1e4&&Math.abs(out[2])<1e4&&Math.abs(out[3])<1e4)){nanTex++;out[0]=o0;out[1]=o1;out[2]=o2;out[3]=1;}D[i4]=out[0];D[i4+1]=out[1];D[i4+2]=out[2];const rv=Math.round(clamp(out[3],0,1)*255);rough[i4+1]=rv;filled[y*N+x]=1;cnt++;}
      if((y&7)===7&&performance.now()-sliceStart>=12){maxChunk=Math.max(maxChunk,performance.now()-sliceStart);await nextTick();if(outdated())return abandon();sliceStart=performance.now();}
    }
    /* dilate across seams so mip levels and bilinear taps never pick up empty texels */
    for(let it=0;it<3;it++){const snap=filled.slice();for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(snap[i])continue;let k=-1;if(snap[i-1])k=i-1;else if(snap[i+1])k=i+1;else if(snap[i-N])k=i-N;else if(snap[i+N])k=i+N;if(k>=0){D[i*4]=D[k*4];D[i*4+1]=D[k*4+1];D[i*4+2]=D[k*4+2];rough[i*4+1]=rough[k*4+1];filled[i]=1;}}}
    // Revisions are invalidated as soon as a makeup/tattoo/appearance edit is requested,
    // not only when its debounce timer starts. Never publish stale work.
    if(outdated()||key!==paintKey(H.S)||imgs!==H.S.skinx?.imgs||Math.abs(sum(position.array)-sum0)>1e-6)return abandon();
    if(saved)prepared={N,base,stamp,position,version,measured,I,UV,smooth,fit:!!S.skinFit,colour:baseColour,pixels:saved};
    g.putImageData(img,0,0);
    const old=baked;const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
    const rc=document.createElement('canvas');rc.width=rc.height=N;rc.getContext('2d').putImageData(new ImageData(rough,N,N),0,0);const rt=new THREE.CanvasTexture(rc);rt.colorSpace=THREE.NoColorSpace;rt.anisotropy=4;rt.generateMipmaps=true;rt.minFilter=THREE.LinearMipmapLinearFilter;
    baked={map,rough:rt};if(old.map)old.map.dispose();if(old.rough)old.rough.dispose();
    completed++;stats={ms:Math.round(performance.now()-t0),texels:cnt,n:N,nan:nanTex,cacheHit:!!hit,maxChunkMs:Math.round(maxChunk)};if(nanTex)console.warn('skin bake: '+nanTex+' texels had no valid colour and kept the base albedo');onChange(baked);return true;
  }
  function arm(){clearTimeout(timer);timer=setTimeout(pump,Math.max(0,due-performance.now()));}
  function schedule(ms=450){revision++;pend=true;due=performance.now()+Math.max(0,ms);arm();return revision;}
  function settle(id,error=null){for(let i=waiters.length-1;i>=0;i--){const w=waiters[i];if(w.id>id)continue;waiters.splice(i,1);if(error)w.reject(error);else w.resolve(baked);}}
  async function pump(){
    if(busy||!pend)return;if(performance.now()<due){arm();return;}busy=true;pend=false;const id=revision;
    try{if(await render(id)&&id===revision)settle(id);}catch(e){if(id===revision)settle(id,e);console.warn('skin bake failed',e);}finally{busy=false;if(pend)arm();}
  }
  // Direct callers await the newest successful bake, never a competing concurrent bake.
  const bake=()=>new Promise((resolve,reject)=>waiters.push({id:schedule(0),resolve,reject}));
  return {schedule,bake,get baked(){return baked;},stats:()=>({...stats,started,completed,aborted,cacheHits,busy,pending:pend}),invalidate(){texTri=null;prepared=null;schedule(0);},placements:PLACEMENTS,designs:DESIGNS,needBake};
}
