/* Tattoos and living arms on the skin shader.
   A tattoo is a place on the body, not a pixel of a texture: every one is a projection (a flat stencil, or a wrap round a limb that bends at the elbow or knee) worked out per pixel from the
   unposed skin, so lines stay sharp close up and move with the arm. The pictures of one person share an atlas. The same projection in JS (`inkAt`) prints them into the map for files.
   Veins, tendons and the hollows between the muscles come from one relief chart of the arm and the back of the hand, mirrored for the other side. */
import {INKART,inkCanvas,inkId} from './inkart.js';
export const INK_MAX=8,INK_KEY='ink2';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
/* arm, hand, leg and joint for every vertex, from the skin weights alone: a joint is where two neighbours share the skin */
export function limbWeights(bones,I,W,n){const kind=bones.map(b=>{const m=b.name;return /^(upperarm|lowerarm)/.test(m)?1:/^(wrist|metacarpal|finger)/.test(m)?2:/^(upperleg|lowerleg|foot|toe)/.test(m)?3:0;}),seg=bones.map(b=>/^finger\d-\d/.test(b.name)?b.name.slice(0,9)+b.name.slice(-1):/^metacarpal/.test(b.name)?'mc'+b.name.slice(-1):/^upperarm/.test(b.name)?'ua':/^lowerarm/.test(b.name)?'la':/^upperleg/.test(b.name)?'ul':/^lowerleg/.test(b.name)?'ll':'');
  const o=new Float32Array(n*4);for(let i=0;i<n;i++){let a=0,h=0,l=0,T=0;const by={};for(let k=0;k<4;k++){const w=W[i*4+k],b=I[i*4+k],q=kind[b];T+=w;if(q===1)a+=w;else if(q===2){a+=w;h+=w;}else if(q===3)l+=w;if(seg[b])by[seg[b]]=(by[seg[b]]||0)+w;}T=T||1;const v=Object.values(by).sort((x,y)=>y-x);o[i*4]=a/T;o[i*4+1]=h/T;o[i*4+2]=l/T;o[i*4+3]=v.length>1?Math.min(1,4*v[0]*v[1]/(T*T)):0;}return o;}

const LIMB={shoulder:['upperarm01','lowerarm01','wrist',.17],arm:['upperarm01','lowerarm01','wrist',.40],forearm:['upperarm01','lowerarm01','wrist',.76],fullArm:['upperarm01','lowerarm01','wrist',.5],thigh:['upperleg01','lowerleg01','foot',.27],calf:['upperleg01','lowerleg01','foot',.70],fullLeg:['upperleg01','lowerleg01','foot',.5]};
/* a tattoo's frame in the unposed body. pos(name): where a joint is; eye {em,ip} */
export function inkFrame(THREE,t,P,pos,eye){
  const V=THREE.Vector3,A=t.design==='img'?{ar:1}:INKART[inkId(t.design)],ar=A.ar||1,key=t.place.replace(/[LR]$/,''),sd=t.place.endsWith('R')?'R':'L',sg=sd==='L'?1:-1,size=(t.size||P.size)*.01*(t.scale||1),rot=(t.rot||0)*Math.PI/180;
  const f={ar,al:cl(t.opacity??.92),old:cl(t.old||0),mirror:!!t.mirror!==(sg<0&&!!LIMB[key]),rot,gate:[0,0,0,1]};
  if(LIMB[key]){const L=LIMB[key],a=pos(L[0]+'.'+sd),b=pos(L[1]+'.'+sd),c=pos(L[2]+'.'+sd);if(!a||!b||!c)return null;const leg=L[0]==='upperleg01',full=/^full/.test(key),l1=a.distanceTo(b),l2=b.distanceTo(c),T=l1+l2;
    f.mode=1;f.a=a;f.b=b;f.c=c;f.ref=new V(sg*(leg?.55:.62),leg?0:.35,leg?.83:.62).normalize();f.phi=(t.dx||0)*Math.PI;f.side=sg;f.leg=leg;f.wrap=full||!!A.wrap;
    if(full){f.s0=T*(leg?.10:-.13)+(t.dy||0)*.1;f.hl=T*(leg?.98:1.14)*(t.scale||1);if(!A.sleeve)f.hl=Math.min(f.hl,.30*ar);}
    else if(A.wrap){f.hl=(A.sleeve?T*(key==='shoulder'||key==='arm'?.52:.46):size*1.25*ar);f.s0=T*L[3]-f.hl/2-(t.dy||0)*.1;}
    else{f.w=size;f.hl=size*ar;f.s0=T*L[3]-f.hl/2-(t.dy||0)*.1;}
    f.gate=leg?[0,0,1,0]:[1,0,0,0];return f;}
  f.mode=0;let c,dir,up;
  if(key==='hand'){const w=pos('wrist.'+sd),m=pos('finger3-1.'+sd),i=pos('finger2-1.'+sd),p=pos('finger5-1.'+sd);if(!w||!m||!i||!p)return null;up=m.clone().sub(w).normalize();const ac=i.clone().sub(p);dir=new V().crossVectors(ac,up).normalize().multiplyScalar(sg);up.negate();c=w.clone().lerp(m,.62);f.gate=[0,1,0,0];}
  else if(key==='cheek'){c=eye.em.clone().add(new V(P.x*eye.ip,P.y*eye.ip,0));dir=new V(sg*.55,0,.83).normalize();up=new V(0,1,0);}
  else if(key==='neck'){const n=pos('neck02')||pos('neck01');dir=new V(t.back?0:.86,0,t.back?-1:.5).normalize();up=new V(0,1,0);c=n.clone();f.neck=1;}
  else{const b=pos(P.bone);if(!b)return null;dir=new V(...P.dir).normalize();up=new V(...P.up).normalize();c=b.clone().addScaledVector(up,P.dy||0);}
  const w=size*(A.wide?1.5:1),r=new V().crossVectors(up,dir).normalize();c.addScaledVector(up,(t.dy||0)*.1).addScaledVector(r,(t.dx||0)*.1);const C=Math.cos(rot),S=Math.sin(rot),x=r.clone().multiplyScalar(C).addScaledVector(up,S),y=up.clone().multiplyScalar(C).addScaledVector(r,-S);
  f.o=c;f.x=x.divideScalar(w);f.y=y.divideScalar(w*ar);f.dir=dir;return f;
}
const v3=()=>[0,0,0];
/* JS twin of ikUV below: where a point of the unposed skin lands on the picture, 0..1 from the top left, plus how much of it is on this limb. limb: [arm,hand,leg,joint] */
export function inkUV(f,p,n,limb,out){
  const tr=1-Math.min(1,limb[0]+limb[2]),g=f.gate,k0=limb[0]*g[0]+limb[1]*g[1]+limb[2]*g[2]+tr*g[3];let k=ss(.3,.62,k0);if(k<=0)return 0;let u,v;
  if(f.mode===0){const dx=p[0]-f.o.x,dy=p[1]-f.o.y,dz=p[2]-f.o.z;u=.5+dx*f.x.x+dy*f.x.y+dz*f.x.z;v=.5-(dx*f.y.x+dy*f.y.y+dz*f.y.z);k*=ss(.05,.32,n[0]*f.dir.x+n[1]*f.dir.y+n[2]*f.dir.z);if(Math.abs(dx*f.dir.x+dy*f.dir.y+dz*f.dir.z)>.2)return 0;}
  else{if(p[0]*f.side<=0)return 0;const {a,b,c}=f,ab=[b.x-a.x,b.y-a.y,b.z-a.z],bc=[c.x-b.x,c.y-b.y,c.z-b.z],l1=Math.hypot(...ab),l2=Math.hypot(...bc),e1=ab.map(q=>q/l1),e2=bc.map(q=>q/l2),d=[p[0]-b.x,p[1]-b.y,p[2]-b.z],h=ss(-.03,.03,(d[0]*(e1[0]+e2[0])+d[1]*(e1[1]+e2[1])+d[2]*(e1[2]+e2[2]))*.5),s1=d[0]*e1[0]+d[1]*e1[1]+d[2]*e1[2],s2=d[0]*e2[0]+d[1]*e2[1]+d[2]*e2[2],s=l1+s1+(s2-s1)*h;
    const e=v3();for(let i=0;i<3;i++)e[i]=e1[i]+(e2[i]-e1[i])*h;let el=Math.hypot(...e);for(let i=0;i<3;i++)e[i]/=el;const q=d[0]*e[0]+d[1]*e[1]+d[2]*e[2],r=[d[0]-e[0]*q,d[1]-e[1]*q,d[2]-e[2]*q],R=[f.ref.x,f.ref.y,f.ref.z],rq=R[0]*e[0]+R[1]*e[1]+R[2]*e[2],U=[R[0]-e[0]*rq,R[1]-e[1]*rq,R[2]-e[2]*rq];el=Math.hypot(...U);for(let i=0;i<3;i++)U[i]/=el;const W=[e[1]*U[2]-e[2]*U[1],e[2]*U[0]-e[0]*U[2],e[0]*U[1]-e[1]*U[0]];
    let ph=Math.atan2(r[0]*W[0]+r[1]*W[1]+r[2]*W[2],r[0]*U[0]+r[1]*U[1]+r[2]*U[2])-f.phi;ph=Math.atan2(Math.sin(ph),Math.cos(ph));v=(s-f.s0)/f.hl;
    if(f.wrap){u=ph/6.2831853+.5;if(f.ar>1.5)k*=ss(0,.02,v)*(1-ss(.985,1,v));}else{const x=ph*Math.hypot(...r)/f.w,y=(v-.5)*f.ar,C=Math.cos(f.rot),S=Math.sin(f.rot);u=.5+x*C+y*S;v=.5+(y*C-x*S)/f.ar;}}
  if(u<0||u>1||v<0||v>1)return 0;out[0]=f.mirror?1-u:u;out[1]=v;return k;
}

/* pack every picture into one square, the same picture only once; shrink all of them until they fit */
export const inkSlot=t=>[t.design==='img'?'img'+t.imgId:inkId(t.design),t.design==='text'?t.text||'':'',t.ink==='color'?1:0,t.seed||0,tint(t)].join('|');
const tint=t=>{const c=String(t.color||'').replace('#','');if(c.length!==6||t.ink==='color')return'';const n=parseInt(c,16),l=(n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11;return l>44?'#'+c:'';};
export function inkAtlas(list,N,img){
  const pad=6,keys=list.map(inkSlot),items=[...new Set(keys)].map(k=>{const t=list[keys.indexOf(k)],A=t.design==='img'?{ar:1}:INKART[inkId(t.design)],ar=A.ar||1;return{k,t,ar,wrap:!!A.wrap,w:A.sleeve||A.wide||A.wrap?.5:.4};}).sort((a,b)=>b.ar*b.w-a.ar*a.w),slots=new Map();let k=items.length===1&&items[0].ar<=1?2:1;
  for(let q=0;q<24;q++,k*=.9){let free=[[0,0,N,N]];slots.clear();for(const it of items){const w=Math.floor(it.w*k*N),h=Math.floor(w*it.ar);let best=-1,sc=1e9;free.forEach((f,i)=>{if(f[2]>=w&&f[3]>=h){const s=Math.min(f[2]-w,f[3]-h);if(s<sc){sc=s;best=i;}}});if(best<0)break;const f=free.splice(best,1)[0];slots.set(it.k,[f[0],f[1],w,h]);if(f[2]-w>f[3]-h)free.push([f[0]+w,f[1],f[2]-w,f[3]],[f[0],f[1]+h,w,f[3]-h]);else free.push([f[0]+w,f[1],f[2]-w,h],[f[0],f[1]+h,f[2],f[3]-h]);}if(slots.size===items.length)break;}
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.imageSmoothingQuality='high';if(slots.size!==items.length)return{canvas:c,rects:[]};
  for(const it of items){const [x,y,w,h]=slots.get(it.k),W=w-pad*2,H=h-pad*2,t=it.t,s=t.design==='img'?img&&img(t):inkCanvas(t.design,Math.min(1536,Math.max(256,Math.ceil(W/128)*128)),{color:t.ink==='color',text:t.text,seed:t.seed||7});if(!s)continue;
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();if(it.wrap){g.drawImage(s,x+pad-W,y+pad,W,H);g.drawImage(s,x+pad+W,y+pad,W,H);}g.drawImage(s,x+pad,y+pad,W,H);const q=tint(t);if(q){g.globalCompositeOperation='source-atop';g.fillStyle=q;g.fillRect(x,y,w,h);}g.restore();}
  return{canvas:c,rects:keys.map(k=>{const [x,y,w,h]=slots.get(k);return[(x+pad)/N,(y+pad)/N,(w-pad*2)/N,(h-pad*2)/N];})};
}

/* ---- the arm chart: left half the arm (across: angle, down: shoulder to wrist), top right the back of the hand (across: little finger to thumb, down: wrist to knuckles).
   red: veins, green: tendons and muscle bellies, blue: creases */
export function armChart(THREE){const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,N,N);g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';let s=11;const R=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  const soft=(P,w,col,a)=>{for(const [m,q]of[[1.9,.12],[1.45,.16],[1.05,.2],[.68,.24],[.34,.28]]){g.globalAlpha=a*q;g.strokeStyle=col;g.lineWidth=w*m;g.beginPath();P.forEach((p,i)=>{if(!i)g.moveTo(p[0],p[1]);else{const o=P[i-1];g.quadraticCurveTo(o[0],o[1],(o[0]+p[0])/2,(o[1]+p[1])/2);}});g.stroke();}g.globalAlpha=1;};
  const walk=(x,y,x2,y2,w,j,n=16)=>{const P=[];for(let i=0;i<=n;i++){const t=i/n;P.push([x+(x2-x)*t+(R()-.5)*j*Math.sin(Math.PI*t)*2,y+(y2-y)*t]);}soft(P,w,'#f00',1);return P;};
  const arm=f=>{for(const o of[-512,0,512]){g.save();g.beginPath();g.rect(0,0,512,N);g.clip();g.translate(o,0);const k=s;f();s=k;g.restore();}s+=999;};
  /* arm: the long vein over the biceps, two down the forearm, bridges between them */
  arm(()=>{walk(300,250,330,560,11,26);const a=walk(330,540,250,1020,12,34,20),b=walk(180,600,170,1020,10,40,18),d=walk(400,600,420,980,8,36,18);walk(330,560,180,640,8,14,8);walk(330,560,400,640,8,14,8);
    for(const [p,q,i,j]of[[a,b,6,8],[a,b,12,13],[a,d,8,9],[a,d,14,14],[b,a,9,14]])soft([p[i],[(p[i][0]+q[j][0])/2+8,(p[i][1]+q[j][1])/2+10],q[j]],7,'#f00',.8);for(let i=0;i<14;i++){const p=[a,b,d][i%3],m=p[3+Math.floor(R()*12)];soft([m,[m[0]+(R()-.5)*50,m[1]+26],[m[0]+(R()-.5)*90,m[1]+60]],4.5,'#f00',.55);}});
  arm(()=>{soft([[250,90],[262,200],[250,300]],80,'#0f0',.45);soft([[360,240],[350,340],[340,440]],70,'#0f0',.5);soft([[110,250],[120,350],[130,430]],64,'#0f0',.42);soft([[250,600],[256,690],[240,790]],78,'#0f0',.5);soft([[390,600],[384,680],[360,780]],70,'#0f0',.45);for(const x of[200,226])soft([[x,850],[x-6,930],[x-4,1020]],12,'#0f0',.5);});
  /* hand */
  g.save();g.beginPath();g.rect(512,0,512,512);g.clip();const kx=[604,688,776,862];for(let i=0;i<4;i++){soft([[742+(i-1.5)*18,20],[(742+kx[i])/2,220],[kx[i],420],[kx[i],470]],22,'#0f0',.85);soft([[kx[i]-2,440],[kx[i]+2,470]],74,'#0f0',.55);for(let j=0;j<3;j++)soft([[kx[i]-24,452+j*12],[kx[i],456+j*12+(R()-.5)*8],[kx[i]+24,452+j*12]],4,'#00f',.6);}
  soft([[640,420],[652,300],[700,190],[690,60],[700,0]],15,'#f00',1);soft([[732,430],[730,320],[700,190]],13,'#f00',.95);soft([[820,430],[812,320],[768,230],[776,110],[800,0]],14,'#f00',1);soft([[730,320],[768,230]],11,'#f00',.8);soft([[900,330],[850,210],[800,120]],11,'#f00',.8);for(let i=0;i<9;i++){const x=600+R()*280,y=130+R()*250;soft([[x,y],[x+(R()-.5)*50,y+36],[x+(R()-.5)*80,y+70]],5,'#f00',.5);}g.restore();
  /* torso, half of it (the other is its mirror), in the coordinates of the unshaped body: front on the left, back on the right. red: hollows, green: what stands out */
  const body=(ox,f)=>{g.save();g.beginPath();g.rect(ox,512,256,512);g.clip();g.translate(ox,512);f((P,w,col,a=1)=>soft(P.map(([x,y])=>[x/3*256,(-2-y)/10*512]),w,col,a));g.restore();};
  body(512,L=>{L([[.1,-2.85],[.9,-2.86],[1.7,-2.72],[2.5,-2.55]],20,'#0f0',.9);L([[.2,-3.1],[1.1,-3.12],[2,-3.0]],22,'#f00',.45);L([[0,-3.1],[0,-4.4],[0,-5.9]],20,'#f00',.8);L([[.1,-5.75],[.6,-6.0],[1.2,-6.02],[1.75,-5.75],[2.1,-5.1],[2.3,-4.5]],20,'#f00',1);L([[.55,-4.5],[1.1,-5.0],[1.6,-4.6]],110,'#0f0',.5);L([[1.7,-3.2],[2.1,-3.8],[2.35,-4.4]],18,'#f00',.6);
    L([[0,-6.1],[0,-8],[0,-9.9]],16,'#f00',.95);L([[.98,-6.3],[1.08,-7.4],[1.05,-8.7],[.7,-10.6]],20,'#f00',.9);for(const y of[-6.95,-7.8,-8.62]){L([[.08,y],[.5,y+.05],[.95,y+.12]],13,'#f00',.8);}for(const y of[-6.52,-7.37,-8.2,-9.2])L([[.35,y],[.68,y+.04]],46,'#0f0',.55);
    for(let i=0;i<4;i++){const y=-5.75-i*.62;L([[1.95,y+.1],[1.6,y-.28],[1.32,y-.52]],14,'#f00',.7);L([[2.0,y-.22],[1.66,y-.56]],30,'#0f0',.4);}L([[2.05,-9.0],[1.55,-10.1],[1.0,-11.0],[.6,-11.7]],22,'#f00',.9);L([[1.75,-8.2],[1.6,-9.2]],70,'#0f0',.4);});
  body(768,L=>{L([[0,-2.4],[0,-5],[0,-9.7]],24,'#f00',1);L([[.38,-5.8],[.4,-7.4],[.36,-9.2]],46,'#0f0',.75);L([[.82,-3.1],[.92,-4.0],[1.02,-4.8]],18,'#f00',.8);L([[1.02,-4.85],[1.5,-4.75],[1.95,-4.2]],18,'#f00',.75);L([[1.0,-3.2],[1.9,-2.85],[2.6,-2.7]],20,'#0f0',.6);L([[1.3,-3.5],[1.6,-4.2]],80,'#0f0',.5);L([[.12,-6.6],[.5,-5.6],[.8,-4.9]],16,'#f00',.6);L([[1.0,-8.6],[1.45,-7.4],[1.9,-6.0]],22,'#f00',.6);L([[1.5,-5.6],[1.35,-6.6]],100,'#0f0',.45);L([[.45,-9.6],[.52,-9.75]],20,'#f00',.8);});
  /* smooth, signed and in half floats: a height drawn in 256 steps shows as terraces on skin */
  const D=g.getImageData(0,0,N,N).data,F=[0,1,2].map(q=>{const a=new Float32Array(N*N);for(let i=0;i<a.length;i++)a[i]=D[i*4+q]/255;return a;}),T=new Float32Array(N*N);
  const blur=(a,x0,y0,w,h,R)=>{for(let k=0;k<3;k++)for(const [st,ln,n,m]of[[1,N,w,h],[N,1,h,w]])for(let j=0;j<m;j++){const o=y0*N+x0+j*ln;let v=0;const at=i=>a[o+Math.max(0,Math.min(n-1,i))*st];for(let i=-R;i<=R;i++)v+=at(i);for(let i=0;i<n;i++){T[i]=v/(2*R+1);v+=at(i+R+1)-at(i-R);}for(let i=0;i<n;i++)a[o+i*st]=T[i];}};
  blur(F[0],0,0,512,N,2);blur(F[1],0,0,512,N,5);blur(F[0],512,0,512,512,3);blur(F[1],512,0,512,512,5);blur(F[2],512,0,512,512,1);for(const x of[512,768])for(const q of[0,1])blur(F[q],x,512,256,512,4);
  const H=new Uint16Array(N*N*4),half=THREE.DataUtils.toHalfFloat;for(let i=0;i<N*N;i++)for(let q=0;q<3;q++)H[i*4+q]=half(F[q][i]);
  const t=new THREE.DataTexture(H,N,N,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}

export const INK_GLSL=`
uniform sampler2D uInk,uArmTex;uniform int uInkN;uniform vec4 uInkA[${INK_MAX}],uInkB[${INK_MAX}],uInkC[${INK_MAX}],uInkD[${INK_MAX}],uInkR[${INK_MAX}],uInkG[${INK_MAX}],uInkP[${INK_MAX}];uniform vec4 uArm[6];uniform vec4 uBody;varying vec4 vLimb;
/* round a limb that bends once: angle, distance along, radius */
vec3 ikLimb(vec3 p,vec3 a,vec3 b,vec3 c,vec3 ref,out vec3 e,out vec3 tn){vec3 e1=b-a,e2=c-b;float l1=length(e1),l2=length(e2);e1/=l1;e2/=l2;vec3 d=p-b;float h=smoothstep(-.03,.03,dot(d,e1+e2)*.5);float s=l1+mix(dot(d,e1),dot(d,e2),h);e=normalize(mix(e1,e2,h));vec3 r=d-e*dot(d,e),u=normalize(ref-e*dot(ref,e)),w=cross(e,u);float R=max(length(r),.004);tn=cross(e,r)/(R*R);return vec3(atan(dot(r,w),dot(r,u)),s,R);}
vec3 inkOver(vec3 base,vec3 p,vec3 n,vec4 limb,vec3 px,vec3 py,out float cover){cover=0.;
 for(int i=0;i<uInkN;i++){vec4 A=uInkA[i],B=uInkB[i],C=uInkC[i],D=uInkD[i],R=uInkR[i],P=uInkP[i];
  float k=smoothstep(.3,.62,dot(vec4(limb.xyz,1.-min(1.,limb.x+limb.z)),uInkG[i]));if(k<=0.)continue;vec2 q,gx,gy;
  if(A.w<.5){vec3 d=p-A.xyz;q=vec2(.5+dot(d,B.xyz),.5-dot(d,C.xyz));gx=vec2(dot(px,B.xyz),-dot(px,C.xyz));gy=vec2(dot(py,B.xyz),-dot(py,C.xyz));k*=smoothstep(.05,.32,dot(n,D.xyz))*step(abs(dot(d,D.xyz)),.2);}
  else{if(p.x*(A.w-2.)<=0.)continue;vec3 e,tn;vec3 L=ikLimb(p,A.xyz,B.xyz,C.xyz,D.xyz,e,tn);gx=vec2(dot(px,tn),dot(px,e)/P.y);gy=vec2(dot(py,tn),dot(py,e)/P.y);float ph=L.x-B.w;ph=atan(sin(ph),cos(ph));float v=(L.y-P.x)/P.y;if(C.w<=0.){q=vec2(ph/6.2831853+.5,v);gx.x/=6.2831853;gy.x/=6.2831853;if(P.w>1.5)k*=smoothstep(0.,.02,v)*(1.-smoothstep(.985,1.,v));}else{vec2 x=vec2(ph*L.z/C.w,(v-.5)*P.w);float cs=cos(P.z),sn=sin(P.z);q=vec2(.5+x.x*cs+x.y*sn,.5+(x.y*cs-x.x*sn)/P.w);vec2 m=vec2(L.z/C.w,P.w);gx*=m;gy*=m;gx=vec2(gx.x*cs+gx.y*sn,(gx.y*cs-gx.x*sn)/P.w);gy=vec2(gy.x*cs+gy.y*sn,(gy.y*cs-gy.x*sn)/P.w);}}
  if(q.y<0.||q.y>1.||q.x<0.||q.x>1.)continue;
  if(uInkR[i].z<0.){q.x=1.-q.x;gx.x=-gx.x;gy.x=-gy.x;}vec2 sz=vec2(abs(R.z),R.w);gx=clamp(gx,-.06,.06);gy=clamp(gy,-.06,.06);
  vec4 t=textureGrad(uInk,R.xy+q*sz,gx*sz,gy*sz);float a=t.a;if(a<.004)continue;vec3 ic=pow(clamp(t.rgb/a,0.,1.),vec3(2.2));float old=D.w;
  /* ink lies under the skin: never quite black, a little of the skin over it, softer and greener with the years */
  float br=.97+.06*(skNoise(p*900.)-.5)-.35*old*skNoise(p*210.);vec3 c=ic*.80+base*mix(.02,.14,old)+vec3(.004,.008,.010)*(1.+2.*old);a=1.-pow(1.-a,1.7);a=clamp(a*k*A_OP*br,0.,.985);base=mix(base,c,a);cover=max(cover,a);}
 return base;}
`.replace('A_OP','uInkP2[i]').replace('uniform vec4 uArm[6]',`uniform float uInkP2[${INK_MAX}];uniform vec4 uArm[6]`);
/* runs inside the skin colour block, after the tone and before lips */
export const INK_COLOR=`
 vec3 ddx3=dFdx(vSP),ddy3=dFdy(vSP);
 {vec4 lb=vLimb;
 /* knuckles, elbows and knees are darker and redder, palms and nail beds pink */
 float jn=lb.w*smoothstep(.2,.7,lb.x+lb.z)*(.55+.8*mott);base*=1.-vec3(.10,.24,.25)*jn*mix(1.,1.25,dark)*uBody.w;
 /* nobody is one colour: forearms, neck and shins have seen sun, the belly has not; the chest flushes, the shoulders freckle, and there is always a mole somewhere */
 {float bd=smoothstep(-2.,-2.8,c.y),mm2=skNoise(vSP*9.),tan=bd*clamp(lb.x*smoothstep(-3.6,-6.2,c.y)*.95+lb.z*smoothstep(-15.,-20.,c.y)*.5+(1.-lb.x-lb.z)*(1.-smoothstep(.0,1.5,ax+(-2.-c.y)*.42))*.7,0.,1.);
  base*=mix(vec3(1.),vec3(.86,.755,.665),tan*mix(.8,.35,dark));base*=1.+bd*(mm2-.5)*vec3(.05,.15,.16)*mix(1.,.6,dark);
  float fl=bd*(1.-lb.x-lb.z)*smoothstep(-.1,.4,skN.z)*exp(-pow(ax/1.1,2.)-pow((c.y+3.9)/1.2,2.));base*=1.-vec3(-.01,.11,.09)*fl*(.4+mott);
  float mo=bd*(1.-lb.y)*(1.-smoothstep(1.2,4.5,px));if(mo>.01){float q=skMarks(vSP*1000.+7.,62.,.7,1.7,.42,.5);base*=1.-vec3(.45,.60,.66)*q*mo;float w=skMarks(vSP*1000.+91.,9.,.4,1.0,.16+.5*uFreck,.5)*smoothstep(-7.5,-3.,c.y+lb.x*2.);base*=1.-vec3(.14,.27,.34)*w*mo*(1.-.7*dark);}}
 {float hb=lb.y*(.5+.7*slow);base*=1.+vec3(.035,-.06,-.045)*hb;}
 {float lm=max(lb.x,lb.z)*(1.-lb.y);base*=1.+vec3(.03,.0,-.035)*lm*(slow-.5)*2.;/* small old marks */float sp=skMarks(vSP*1000.+19.,17.,.35,.95,.34,.5)*lm*(1.-smoothstep(.8,3.,px));base*=1.-vec3(.18,.30,.36)*sp;}
 if(lb.x>.02&&uBody.x+uBody.y>.01){vec3 ap=vec3(abs(vSP.x),vSP.yz),an=vec3(skN.x*sign(vSP.x),skN.yz);vec4 hv=vec4(0.);
  vec3 e,tn,dx=ddx3*vec3(sign(vSP.x),1.,1.),dy=ddy3*vec3(sign(vSP.x),1.,1.);vec3 L=ikLimb(ap,uArm[0].xyz,uArm[1].xyz,uArm[2].xyz,uArm[5].xyz,e,tn);float T=uArm[0].w;vec2 q=vec2(L.x/6.2831853+.5,L.y/T);vec2 gx=vec2(dot(dx,tn)/6.2831853,dot(dx,e)/T),gy=vec2(dot(dy,tn)/6.2831853,dot(dy,e)/T);
  float wa=(1.-smoothstep(.0,.6,lb.y))*smoothstep(.35,.9,lb.x)*step(q.y,.995)*step(0.,q.y);if(wa>.01)hv=textureGrad(uArmTex,vec2(clamp(q.x,.004,.996)*.5,q.y),gx*vec2(.5,1.),gy*vec2(.5,1.))*wa;
  vec3 hd=ap-uArm[2].xyz;vec2 h=vec2(dot(hd,uArm[3].xyz)*uArm[3].w+.5,dot(hd,uArm[4].xyz)*uArm[4].w);float bk=smoothstep(.1,.5,dot(an,normalize(cross(uArm[3].xyz,uArm[4].xyz))))*smoothstep(.4,.9,lb.y);vec2 hx=vec2(dot(dx,uArm[3].xyz)*uArm[3].w,dot(dx,uArm[4].xyz)*uArm[4].w),hy=vec2(dot(dy,uArm[3].xyz)*uArm[3].w,dot(dy,uArm[4].xyz)*uArm[4].w);if(bk>.01&&h.x>.01&&h.x<.99&&h.y>.005&&h.y<.99)hv+=textureGrad(uArmTex,vec2(.5+h.x*.5,h.y*.5),hx*.5,hy*.5)*bk*smoothstep(0.,.08,h.x)*(1.-smoothstep(.9,.99,h.x))*(1.-smoothstep(.93,.99,h.y));
  float near=1.-smoothstep(1.2,5.,px);skHt+=(.00105*uBody.x*hv.r+.0016*uBody.y*hv.g-.0005*hv.b)*mix(.4,1.,near);
  base*=1.-vec3(.20,.09,.02)*clamp(hv.r,0.,1.)*uBody.x*mix(1.,.45,dark);base*=1.-vec3(.12,.2,.2)*hv.b;}
 {float tw=(1.-smoothstep(.0,.8,lb.x+lb.z))*smoothstep(-1.7,-2.5,c.y);if(tw>.01&&uBody.y>.02){float cx=abs(c.x),sg=sign(c.x);vec2 q=vec2(max(cx/3.,.022),(-2.-c.y)*.1),gx=vec2(dFdx(vFB.x)*sg/3.,-dFdx(vFB.y)*.1),gy=vec2(dFdy(vFB.x)*sg/3.,-dFdy(vFB.y)*.1);
  if(q.x<.99&&q.y>0.&&q.y<.995){vec2 sc=vec2(.25,.5);float fr=smoothstep(-.12,.2,skN.z);vec4 hv=mix(textureGrad(uArmTex,vec2(.75,.5)+q*sc,gx*sc,gy*sc),textureGrad(uArmTex,vec2(.5)+q*sc,gx*sc,gy*sc),fr);
   float ch=mix(1.,uBody.z,fr*smoothstep(-6.3,-5.9,c.y)*smoothstep(-3.1,-3.6,c.y));float r=(hv.g-hv.r*1.25)*tw*ch*uBody.y;skHt+=.0042*r;base*=1.-vec3(.10,.16,.17)*max(-r,0.);}}}
 }
 float inkA=0.;if(uInkN>0)base=inkOver(base,vSP,skN,vLimb,ddx3,ddy3,inkA);`;

export const inkUniforms=THREE=>{const A=()=>({value:Array.from({length:INK_MAX},()=>new THREE.Vector4())});return{uInk:{value:null},uArmTex:{value:null},uInkN:{value:0},uInkA:A(),uInkB:A(),uInkC:A(),uInkD:A(),uInkR:A(),uInkG:A(),uInkP:A(),uInkP2:{value:new Array(INK_MAX).fill(0)},uArm:{value:Array.from({length:6},()=>new THREE.Vector4())},uBody:{value:new THREE.Vector4(0,0,0,1)}};};
/* hand the frames to the shader */
export function inkApply(U,frames,rects){let n=0;frames.forEach((f,i)=>{const r=rects[i];if(!f||!r||n>=INK_MAX)return;const g=k=>U[k].value[n];
    if(f.mode===0){g('uInkA').set(f.o.x,f.o.y,f.o.z,0);g('uInkB').set(f.x.x,f.x.y,f.x.z,0);g('uInkC').set(f.y.x,f.y.y,f.y.z,0);g('uInkD').set(f.dir.x,f.dir.y,f.dir.z,f.old);g('uInkP').set(0,1,0,f.ar);}
    else{g('uInkA').set(f.a.x,f.a.y,f.a.z,2+f.side);g('uInkB').set(f.b.x,f.b.y,f.b.z,f.phi);g('uInkC').set(f.c.x,f.c.y,f.c.z,f.wrap?0:f.w);g('uInkD').set(f.ref.x,f.ref.y,f.ref.z,f.old);g('uInkP').set(f.s0,f.hl,f.rot,f.ar);}
    g('uInkR').set(r[0],r[1],f.mirror?-r[2]:r[2],r[3]);g('uInkG').set(...f.gate);U.uInkP2.value[n]=f.al;n++;});U.uInkN.value=n;}
export function armFrame(THREE,U,pos){const a=pos('upperarm01.L'),b=pos('lowerarm01.L'),c=pos('wrist.L'),k=pos('finger3-1.L'),i=pos('finger2-1.L'),p=pos('finger5-1.L'),A=U.uArm.value;if(!a||!b||!c||!k)return;
  const up=k.clone().sub(c),l=up.length();up.divideScalar(l);const ac=i.clone().sub(p);ac.addScaledVector(up,-ac.dot(up)).normalize();
  A[0].set(a.x,a.y,a.z,a.distanceTo(b)+b.distanceTo(c));A[1].set(b.x,b.y,b.z,0);A[2].set(c.x,c.y,c.z,0);A[3].set(ac.x,ac.y,ac.z,1/.098);A[4].set(up.x,up.y,up.z,1/(l*1.13));A[5].set(.62,.35,.62,0).normalize();}
